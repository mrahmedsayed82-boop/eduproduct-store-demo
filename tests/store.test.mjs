import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { PRODUCTS, CURRENCIES } from '../products.js';
import { filterProducts, sortProducts, calculateCart, checkoutAdapter, escapeHtml, exportCatalog } from '../app.js';
const root = new URL('../', import.meta.url);
const source = (name) => readFile(new URL(name, root), 'utf8');

test('catalog remains exactly the three real EduProduct products', () => {
  assert.equal(PRODUCTS.length, 3);
  assert.deepEqual(PRODUCTS.map((p) => p.id), ['teacher-prompts','lesson-5e','student-tracker']);
  assert.deepEqual(PRODUCTS.map((p) => p.priceAED), [79,99,89]);
  for (const [index, product] of PRODUCTS.entries()) {
    const number=String(index+1).padStart(2,'0');
    assert.equal(product.availability,'ready');
    assert.equal(product.cover,`previews/product-${number}-cover.png`);
    assert.equal(product.previewPdf,`previews/product-${number}-preview.pdf`);
    assert.ok(product.titleAr && product.titleEn);
  }
});

test('bilingual search, category filtering, and sorting work', () => {
  assert.deepEqual(filterProducts(PRODUCTS,'5E','all').map((p)=>p.id),['lesson-5e']);
  assert.deepEqual(filterProducts(PRODUCTS,'students','all').map((p)=>p.id),['student-tracker']);
  assert.deepEqual(filterProducts(PRODUCTS,'','ai').map((p)=>p.id),['teacher-prompts']);
  assert.deepEqual(sortProducts(PRODUCTS,'price-asc').map((p)=>p.priceAED),[79,89,99]);
  assert.deepEqual(sortProducts(PRODUCTS,'price-desc').map((p)=>p.priceAED),[99,89,79]);
});

test('cart and test checkout remain PII-free and local-only', async () => {
  const cart=[{id:PRODUCTS[0].id,quantity:1}];
  assert.equal(calculateCart(cart,PRODUCTS,'AED').total,79);
  const order=await checkoutAdapter.createTestOrder({items:[{productId:PRODUCTS[0].id,quantity:1}],currency:'AED',total:79,discountPercent:10});
  assert.match(order.id,/^DEMO-/);
  assert.equal(order.status,'test_success');
  assert.equal(order.discountPercent,10);
  assert.equal(order.total,71);
  assert.equal('name' in order,false); assert.equal('email' in order,false); assert.equal('card' in order,false);
});

test('catalog export is read-only, PII-free, and escapes dynamic content', () => {
  assert.equal(escapeHtml('<img onerror=alert(1)>'),'&lt;img onerror=alert(1)&gt;');
  const data=exportCatalog(PRODUCTS);
  assert.equal(data.products.length,3);
  assert.deepEqual(data.customers,[]); assert.deepEqual(data.orders,[]);
  assert.doesNotMatch(JSON.stringify(data),/full_name|email|cardNumber|sales_count|rating/i);
});

test('static app has no runtime framework CDN, PII fields, or embedded base64', async () => {
  const [html,css,app,readme,gitignore]=await Promise.all([source('index.html'),source('styles.css'),source('app.js'),source('README.md'),source('.gitignore')]);
  assert.match(html,/dir="rtl"/); assert.doesNotMatch(html,/tailwindcss|unpkg\.com|cdn\.jsdelivr|type="email"|type="password"|autocomplete="cc-/i);
  assert.doesNotMatch(html+css+app,/data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]{50000}/);
  assert.match(css,/prefers-reduced-motion:\s*reduce/);
  assert.match(readme,/لم يتم خصم أموال/); assert.match(readme,/SQLite.*لا يعمل|SQLite.*not live/is);
  assert.match(gitignore,/^products\/$/m); assert.match(gitignore,/\*\.zip/m);
  let bytes=0; for(const file of ['index.html','styles.css','app.js','products.js']) bytes+=(await stat(new URL(file,root))).size;
  assert.ok(bytes<500_000);
});

test('approximate currency rates remain documented',()=>{assert.equal(CURRENCIES.AED.rate,1);assert.ok(CURRENCIES.USD.rate>0&&CURRENCIES.USD.rate<1);});
