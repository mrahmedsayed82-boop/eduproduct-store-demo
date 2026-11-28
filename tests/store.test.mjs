import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRODUCTS, CURRENCIES } from '../products.js';
import {
  filterProducts,
  calculateCart,
  formatMoney,
  checkoutAdapter,
} from '../app.js';

const root = new URL('../', import.meta.url);

async function source(name) {
  return readFile(new URL(name, root), 'utf8');
}

test('catalog exposes exactly the three real educational products', () => {
  assert.equal(PRODUCTS.length, 3);
  assert.deepEqual(
    PRODUCTS.map((product) => product.title),
    [
      'حزمة 120 برومبتًا عمليًا للمعلمين',
      'حزمة تخطيط الدروس التفاعلية بنموذج 5E',
      'متابع أداء الطلاب الذكي',
    ],
  );
  for (const [index, product] of PRODUCTS.entries()) {
    const number = String(index + 1).padStart(2, '0');
    assert.equal(product.cover, `previews/product-${number}-cover.png`);
    assert.equal(product.previewPdf, `previews/product-${number}-preview.pdf`);
    assert.ok(product.priceAED > 0);
    assert.ok(product.includes.length >= 3);
    assert.ok(product.audience.length > 10);
  }
});

test('search and category filtering use Arabic catalog content', () => {
  assert.deepEqual(filterProducts(PRODUCTS, '5E', 'all').map((p) => p.id), ['lesson-5e']);
  assert.deepEqual(filterProducts(PRODUCTS, 'الطلاب', 'all').map((p) => p.id), ['student-tracker']);
  assert.deepEqual(filterProducts(PRODUCTS, '', 'ذكاء اصطناعي').map((p) => p.id), ['teacher-prompts']);
});

test('cart totals use fixed documented approximate conversion rates', () => {
  const cart = [
    { id: PRODUCTS[0].id, quantity: 2 },
    { id: PRODUCTS[2].id, quantity: 1 },
  ];
  const subtotalAED = PRODUCTS[0].priceAED * 2 + PRODUCTS[2].priceAED;
  assert.deepEqual(calculateCart(cart, PRODUCTS, 'AED'), {
    itemCount: 3,
    subtotalAED,
    total: subtotalAED,
    currency: 'AED',
  });
  assert.equal(calculateCart(cart, PRODUCTS, 'USD').total, Math.round(subtotalAED * CURRENCIES.USD.rate));
  assert.match(formatMoney(49, 'AED'), /49/);
});

test('checkout adapter is explicitly test-only and never requests personal or card data', async () => {
  assert.equal(checkoutAdapter.mode, 'test');
  assert.equal(checkoutAdapter.enabled, false);
  const order = await checkoutAdapter.createTestOrder({
    items: [{ productId: PRODUCTS[0].id, quantity: 1 }],
    currency: 'AED',
    total: PRODUCTS[0].priceAED,
  });
  assert.match(order.id, /^DEMO-/);
  assert.equal(order.status, 'test_success');
  assert.equal('email' in order, false);
  assert.equal('name' in order, false);
  assert.equal('card' in order, false);
  await assert.rejects(() => checkoutAdapter.createCheckoutSession(), /غير مفعّل/);
});

test('static GitHub Pages contract has no CDN framework or sensitive payment fields', async () => {
  const [html, css, app, readme] = await Promise.all([
    source('index.html'),
    source('styles.css'),
    source('app.js'),
    source('README.md'),
  ]);
  assert.match(html, /dir="rtl"/);
  assert.match(html, /styles\.css/);
  assert.match(html, /products\.js/);
  assert.match(html, /app\.js/);
  assert.doesNotMatch(html, /tailwindcss|alpinejs|type="password"|type="email"|cardNumber|cvv/i);
  assert.doesNotMatch(app, /sk_(live|test)|pk_(live|test)|checkout\.sessions|api\/checkout/i);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(readme, /GitHub Pages/);
  assert.match(readme, /تقريبية/);
});

test('private product build directories are excluded from the public repository', async () => {
  const gitignore = await source('.gitignore');
  assert.match(gitignore, /^products\/$/m);
  assert.doesNotMatch(gitignore, /^previews\/$/m);
});
