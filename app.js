import { PRODUCTS, CURRENCIES } from './products.js';

const CART_KEY = 'eduproduct-demo-cart-v3';
const LIBRARY_KEY = 'eduproduct-demo-library-v1';
const LANG_KEY = 'eduproduct-lang-v1';

export function escapeHtml(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
}

function field(product, base, lang) {
  if (lang === 'en') return product[`${base}En`] || product[base];
  return product[`${base}Ar`] || product[base];
}

export function filterProducts(products, query = '', category = 'all') {
  const needle = query.trim().toLocaleLowerCase();
  return products.filter((product) => {
    const haystack = [product.titleAr,product.titleEn,product.shortTitleAr,product.shortTitleEn,product.categoryAr,product.categoryEn,product.description,product.descriptionEn,product.audience,product.audienceEn,...product.includes,...product.includesEn].join(' ').toLocaleLowerCase();
    const matchesQuery = !needle || haystack.includes(needle) || (needle.endsWith('s') && haystack.includes(needle.slice(0,-1)));
    return matchesQuery && (category === 'all' || product.categoryId === category);
  });
}

export function sortProducts(products, sort = 'featured', lang = 'ar') {
  const result = [...products];
  if (sort === 'price-asc') return result.sort((a,b) => a.priceAED-b.priceAED);
  if (sort === 'price-desc') return result.sort((a,b) => b.priceAED-a.priceAED);
  if (sort === 'title') return result.sort((a,b) => field(a,'title',lang).localeCompare(field(b,'title',lang),lang));
  return result;
}

export function calculateCart(cart, products = PRODUCTS, currency = 'AED') {
  const valid = cart.filter((item) => products.some((product) => product.id === item.id && product.availability === 'ready'));
  const subtotalAED = valid.reduce((sum,item) => sum + products.find((product)=>product.id===item.id).priceAED*Math.max(0,item.quantity||0),0);
  return { itemCount:valid.reduce((sum,item)=>sum+Math.max(0,item.quantity||0),0),subtotalAED,total:Math.round(subtotalAED*(CURRENCIES[currency]?.rate??1)),currency:CURRENCIES[currency]?currency:'AED' };
}

export function formatMoney(amount, currency = 'AED', lang = 'ar') {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-AE' : 'en-AE',{style:'currency',currency:CURRENCIES[currency]?currency:'AED',maximumFractionDigits:0}).format(amount);
}

export function exportCatalog(products = PRODUCTS) {
  return { generatedAt:new Date().toISOString(),mode:'static_demo',products:products.map((product)=>({id:product.id,title_ar:product.titleAr,title_en:product.titleEn,category:product.categoryId,price_aed:product.priceAED,availability:product.availability,cover_url:product.cover,preview_url:product.previewPdf})),customers:[],orders:[],order_items:[] };
}

export const checkoutAdapter = Object.freeze({
  mode:'test',enabled:false,
  async createTestOrder({items,currency,total,discountPercent=0}) {
    if (!Array.isArray(items) || !items.length) throw new Error('أضف منتجًا واحدًا على الأقل قبل إنشاء الطلب التجريبي.');
    const safeDiscount=[0,10,15,20].includes(discountPercent)?discountPercent:0;
    return { id:`DEMO-${Date.now().toString(36).toUpperCase()}`,status:'test_success',mode:'test',items:items.map(({productId,quantity})=>({productId,quantity})),currency,subtotal:total,discountPercent:safeDiscount,total:Math.round(total*(1-safeDiscount/100)),createdAt:new Date().toISOString(),paymentCaptured:false };
  },
  async createCheckoutSession(){ throw new Error('الدفع الحقيقي غير مفعّل. يلزم خادم آمن أولًا.'); },
});

function safeLoad(key) { try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)?value:[]; } catch { return []; } }
function safeSave(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* local demo still works without persistence */ } }

function initializeStore() {
  const elements = {
    grid:document.querySelector('#product-grid'),empty:document.querySelector('#empty-state'),results:document.querySelector('#results-status'),search:document.querySelector('#search-input'),filter:document.querySelector('#category-filter'),sort:document.querySelector('#sort-select'),cartDrawer:document.querySelector('#cart-drawer'),backdrop:document.querySelector('.drawer-backdrop'),cartItems:document.querySelector('#cart-items'),cartEmpty:document.querySelector('#cart-empty'),cartCount:document.querySelector('[data-testid="cart-count"]'),cartTotal:document.querySelector('[data-testid="cart-total"]'),currency:document.querySelector('#currency-select'),rateNote:document.querySelector('#rate-note'),checkout:document.querySelector('[data-testid="test-checkout"]'),checkoutError:document.querySelector('#checkout-error'),preview:document.querySelector('#preview-dialog'),previewContent:document.querySelector('#preview-content'),toast:document.querySelector('#toast'),success:document.querySelector('#test-success'),successOrder:document.querySelector('#success-order-id'),successTotal:document.querySelector('#success-total'),menuToggle:document.querySelector('[data-testid="menu-toggle"]'),mobileMenu:document.querySelector('#mobile-menu'),library:document.querySelector('#library-panel'),libraryItems:document.querySelector('#library-items'),owner:document.querySelector('#owner-panel'),ownerOrderCount:document.querySelector('#owner-order-count'),mysteryResult:document.querySelector('[data-testid="mystery-result"]'),language:document.querySelector('[data-testid="language-toggle"]'),
  };
  let cart=safeLoad(CART_KEY).filter((item)=>PRODUCTS.some((product)=>product.id===item.id));
  let library=safeLoad(LIBRARY_KEY);
  let currency='AED'; let lang=localStorage.getItem(LANG_KEY)==='en'?'en':'ar'; let discountPercent=0; let toastTimer; let lastFocusedElement=null;

  const ui = {
    ar:{banner:'نسخة عرض آمنة: لا تجمع بيانات بطاقات ولا تنفذ أي دفع حقيقي.',library:'مكتبتي',owner:'لوحة التاجر',results:'نعرض المنتجات الثلاثة الحقيقية المتاحة.',includes:'يتضمن',audience:'يناسب:',preview:'معاينة سريعة',add:'أضف إلى السلة',remove:'إزالة',heroEyebrow:'ثلاثة منتجات رقمية حقيقية جاهزة للمعاينة',heroTitle:'أدوات تنقل عمل المعلم من التشتت إلى خطوات قابلة للتنفيذ.',heroLead:'برومبتات عملية، تخطيط تفاعلي بنموذج 5E، وملف Excel متكامل لمتابعة أداء الطلاب. افتح معاينات حقيقية وجرّب طلبًا بلا بيانات شخصية أو مالية.',mystery:'خصم تجريبي فقط',mysteryText:(n)=>`خصم تجريبي ${n}% سيظهر في مرجع الطلب. لا يتم خصم أموال.`,emptyLibrary:'لا توجد مراجع تجريبية محلية بعد.'},
    en:{banner:'Safe demo: no card data is collected and no real payment is processed.',library:'Library',owner:'Owner panel',results:'Showing the three real available products.',includes:'Includes',audience:'Best for:',preview:'Quick preview',add:'Add to cart',remove:'Remove',heroEyebrow:'Three real digital products ready to preview',heroTitle:'Tools that turn teaching work from scattered tasks into practical steps.',heroLead:'Practical prompts, interactive 5E planning, and an Excel student tracker. Open real previews and test the flow without personal or financial data.',mystery:'Test discount only',mysteryText:(n)=>`${n}% test discount will appear on the local reference. No money was charged.`,emptyLibrary:'No local test references yet.'},
  };

  const translations = [
    ['.desktop-nav a:nth-child(1)','المنتجات','Products'],['.desktop-nav a:nth-child(2)','كيف يعمل الاختبار؟','How does the test work?'],['.desktop-nav a:nth-child(3)','الأسئلة الشائعة','FAQ'],
    ['.hero-actions a.primary','استكشف المنتجات الثلاثة','Explore the three products'],['.hero-actions a.secondary','لماذا هذا اختبار آمن؟','Why is this test safe?'],['[data-action="mystery"]','صندوق المفاجأة','Mystery box'],
    ['.hero-assurances li:nth-child(1)','لا بطاقة','No card'],['.hero-assurances li:nth-child(2)','لا حساب','No account'],['.hero-assurances li:nth-child(3)','لا خصم مالي','No charge'],
    ['.trust-strip div:nth-child(1) span','منتجات محددة فقط','Only verified products'],['.trust-strip div:nth-child(2) span','معاينات منفصلة وآمنة','Separate safe previews'],['.trust-strip div:nth-child(3) span','بيانات شخصية مطلوبة','Personal data required'],
    ['#products .section-heading .eyebrow','اختر ما يحل مشكلتك الآن','Choose what solves your need'],['#products-title','منتجات عملية، لا كتالوج وهمي.','Practical products, not a fictional catalog.'],['#products .section-heading > p','كل بطاقة توضح المحتوى والجمهور المناسب. ملفات المعاينة فقط منشورة، أما الملفات الكاملة فتبقى خاصة.','Each card explains its contents and audience. Only previews are public; complete files remain private.'],
    ['.search-field span','ابحث في المنتجات','Search products'],['.filter-field:nth-child(2) span','التصنيف','Category'],['.filter-field:nth-child(3) span','الترتيب','Sort'],
    ['#category-filter option:nth-child(1)','كل التصنيفات','All categories'],['#category-filter option:nth-child(2)','ذكاء اصطناعي','Artificial Intelligence'],['#category-filter option:nth-child(3)','تخطيط الدروس','Lesson Planning'],['#category-filter option:nth-child(4)','متابعة وتقويم','Tracking & Assessment'],
    ['#sort-select option:nth-child(1)','الترتيب الأساسي','Default order'],['#sort-select option:nth-child(2)','السعر: الأقل أولًا','Price: low to high'],['#sort-select option:nth-child(3)','السعر: الأعلى أولًا','Price: high to low'],['#sort-select option:nth-child(4)','العنوان','Title'],
    ['#process-title','جرّب التجربة كاملة. لن نطلب وسيلة دفع.','Try the full flow. We will not ask for payment.'],['.process-intro > p:last-child','السلة والطلب التجريبي يعملان محليًا في متصفحك.','The cart and test order run locally in your browser.'],
    ['#policy-title','المعاينة الآن، والملفات النهائية بعد تفعيل الدفع.','Preview now; final files only after real payment is enabled.'],['.policy > p','هذه النسخة لا تمنح ملفات المنتجات الكاملة بعد الطلب التجريبي.','This version does not unlock complete product files after a test order.'],
    ['#faq-title','أسئلة واضحة وإجابات مباشرة.','Clear questions and direct answers.'],['.site-footer p','© EduProduct — لا مدفوعات حقيقية في هذه النسخة.','© EduProduct — no real payments in this version.'],
    ['#cart-title','سلة المشتريات','Shopping cart'],['.cart-summary > label','عملة العرض','Display currency'],['.checkout-button','تجربة الدفع — بلا بطاقة','Test checkout — no card'],['.secure-note','طلب المنتج هنا تجريبي فقط؛ لا نطلب اسمًا أو بريدًا أو أي بيانات مالية.','This order is test-only; we ask for no name, email, or financial data.'],
    ['#library-title','مكتبة الطلبات التجريبية','Test order library'],['#library-panel .panel-note','تعرض المراجع التجريبية فقط، ولا تمنح تنزيل الملفات الكاملة.','Shows local test references only and never unlocks complete files.'],['#owner-title','لوحة تاجر محلية','Local owner panel'],['#owner-panel > .panel-note','تقرأ الكتالوج الثابت فقط. SQLite لا يعمل مباشرة على GitHub Pages.','Reads the static catalog only. SQLite does not run live on GitHub Pages.'],
  ];

  function showToast(message){clearTimeout(toastTimer);elements.toast.textContent=message;elements.toast.classList.add('is-visible');toastTimer=setTimeout(()=>elements.toast.classList.remove('is-visible'),2200);}
  function persistCart(){safeSave(CART_KEY,cart);}
  function cardTemplate(product){const includes=(lang==='en'?product.includesEn:product.includes).map((item)=>`<li>${escapeHtml(item)}</li>`).join('');return `<article class="product-card reveal" data-testid="product-card" data-product-id="${escapeHtml(product.id)}"><div class="product-cover"><img data-cover="${escapeHtml(product.cover)}" alt="${escapeHtml(field(product,'title',lang))}"><div class="cover-fallback ${escapeHtml(product.accent)}" aria-hidden="true"><small>EDUPRODUCT / ${escapeHtml(product.number)}</small><b>${escapeHtml(field(product,'shortTitle',lang))}</b><span>${escapeHtml(lang==='en'?product.labelEn:product.label)}</span></div></div><div class="product-body"><div class="product-meta"><span class="category-tag">${escapeHtml(field(product,'category',lang))}</span><span class="product-price">${formatMoney(product.priceAED,'AED',lang)}</span></div><h3>${escapeHtml(field(product,'title',lang))}</h3><p class="product-description">${escapeHtml(lang==='en'?product.descriptionEn:product.description)}</p><div class="product-info"><h4>${ui[lang].includes}</h4><ul>${includes}</ul></div><p class="audience"><b>${ui[lang].audience}</b> ${escapeHtml(lang==='en'?product.audienceEn:product.audience)}</p><div class="card-actions"><button class="button quick-preview" type="button" data-testid="preview-${escapeHtml(product.id)}" data-action="preview" data-product-id="${escapeHtml(product.id)}">${ui[lang].preview}</button><button class="button primary" type="button" data-testid="add-${escapeHtml(product.id)}" data-action="add" data-product-id="${escapeHtml(product.id)}">${ui[lang].add}</button></div></div></article>`;}
  function prepareCovers(scope=document){scope.querySelectorAll('img[data-cover]').forEach((image)=>{image.addEventListener('error',()=>{image.hidden=true;},{once:true});image.src=image.dataset.cover;});}
  function revealVisible(scope=document){const items=scope.querySelectorAll('.reveal:not(.is-visible)');if(!('IntersectionObserver'in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){items.forEach((item)=>item.classList.add('is-visible'));return;}const observer=new IntersectionObserver((entries,current)=>entries.forEach((entry)=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');current.unobserve(entry.target);}}),{threshold:.12});items.forEach((item)=>observer.observe(item));}
  function renderProducts(){const products=sortProducts(filterProducts(PRODUCTS,elements.search.value,elements.filter.value),elements.sort.value,lang);elements.grid.innerHTML=products.map(cardTemplate).join('');elements.empty.hidden=products.length!==0;elements.results.textContent=products.length===PRODUCTS.length?ui[lang].results:(lang==='ar'?`عدد النتائج: ${products.length}`:`Results: ${products.length}`);prepareCovers(elements.grid);revealVisible(elements.grid);}
  function cartItemTemplate(item){const product=PRODUCTS.find((entry)=>entry.id===item.id);return `<article class="cart-item"><div><h3>${escapeHtml(field(product,'shortTitle',lang))}</h3><p>${item.quantity} × ${formatMoney(Math.round(product.priceAED*CURRENCIES[currency].rate),currency,lang)}</p></div><button class="remove-item" type="button" data-testid="remove-${escapeHtml(product.id)}" data-action="remove" data-product-id="${escapeHtml(product.id)}">${ui[lang].remove}</button></article>`;}
  function renderCart(){const totals=calculateCart(cart,PRODUCTS,currency);elements.cartItems.innerHTML=cart.map(cartItemTemplate).join('');elements.cartEmpty.hidden=cart.length>0;elements.cartCount.textContent=String(totals.itemCount);elements.cartTotal.textContent=formatMoney(Math.round(totals.total*(1-discountPercent/100)),currency,lang);elements.checkout.disabled=cart.length===0;elements.rateNote.textContent=discountPercent?(lang==='ar'?`يتضمن خصمًا تجريبيًا ${discountPercent}%. لا يوجد دفع حقيقي.`:`Includes a ${discountPercent}% test discount. No real payment.`):(lang==='ar'?'السعر الأساسي بالدرهم الإماراتي. التحويلات الأخرى تقريبية.':'Base price is AED. Other conversions are approximate.');persistCart();}
  function renderLibrary(){elements.ownerOrderCount.textContent=String(library.length);elements.libraryItems.innerHTML=library.length?library.map((order)=>`<article class="library-entry"><b>${escapeHtml(order.id)}</b><span>${formatMoney(order.total,order.currency,lang)}</span><small>${escapeHtml(order.createdAt.slice(0,10))}</small></article>`).join(''):`<p class="panel-note">${ui[lang].emptyLibrary}</p>`;}
  function openCart(){closePanels();lastFocusedElement=document.activeElement;elements.cartDrawer.classList.add('is-open');elements.cartDrawer.setAttribute('aria-hidden','false');elements.backdrop.hidden=false;elements.cartDrawer.querySelector('.icon-button').focus();}
  function closeCart(){elements.cartDrawer.classList.remove('is-open');elements.cartDrawer.setAttribute('aria-hidden','true');if(elements.library.hidden&&elements.owner.hidden)elements.backdrop.hidden=true;}
  function closePanels(){closeCart();elements.library.hidden=true;elements.owner.hidden=true;elements.backdrop.hidden=true;}
  function openPanel(panel){closePanels();panel.hidden=false;elements.backdrop.hidden=false;panel.querySelector('.icon-button').focus();}
  function addToCart(id){const existing=cart.find((item)=>item.id===id);if(existing)existing.quantity+=1;else cart.push({id,quantity:1});renderCart();openCart();showToast(lang==='ar'?'أُضيف المنتج إلى السلة التجريبية.':'Added to the test cart.');}
  function removeFromCart(id){cart=cart.filter((item)=>item.id!==id);renderCart();}
  function openPreview(id){const product=PRODUCTS.find((entry)=>entry.id===id);if(!product)return;elements.previewContent.innerHTML=`<div class="preview-visual ${escapeHtml(product.accent)}"><small>PREVIEW / ${escapeHtml(product.number)}</small><h2 id="preview-title">${escapeHtml(field(product,'title',lang))}</h2></div><div class="preview-copy"><h3>${lang==='ar'?'لقطة من طريقة العمل':'How it works'}</h3><p>${escapeHtml(lang==='en'?product.previewHookEn:product.previewHook)}</p><p class="preview-note">${lang==='ar'?'المعاينة تكشف البنية والأسلوب فقط، ولا تحتوي الملفات النهائية الكاملة.':'The preview shows structure and style only, not the complete final files.'}</p><a class="button secondary" data-testid="preview-pdf-link" href="${escapeHtml(product.previewPdf)}" target="_blank" rel="noopener">${lang==='ar'?'فتح معاينة PDF':'Open PDF preview'}</a></div>`;elements.preview.showModal();}
  function applyLanguage(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';elements.language.textContent=lang==='ar'?'EN':'ع';localStorage.setItem(LANG_KEY,lang);document.querySelector('[data-i18n="banner"]').textContent=ui[lang].banner;document.querySelector('[data-i18n="library"]').textContent=ui[lang].library;document.querySelector('[data-i18n="owner"]').textContent=ui[lang].owner;document.querySelector('.hero .eyebrow').textContent=ui[lang].heroEyebrow;document.querySelector('#hero-title').textContent=ui[lang].heroTitle;document.querySelector('.hero-lead').textContent=ui[lang].heroLead;translations.forEach(([selector,ar,en])=>{const node=document.querySelector(selector);if(node)node.textContent=lang==='ar'?ar:en;});elements.search.placeholder=lang==='ar'?'مثال: 5E أو الطلاب':'Example: 5E or students';renderProducts();renderCart();renderLibrary();}
  function download(filename,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=filename;link.click();URL.revokeObjectURL(url);}
  function exportSql(){const rows=PRODUCTS.map((p)=>`('${p.id.replaceAll("'","''")}','${p.categoryId}',${p.priceAED},'ready')`).join(',\n');return `-- EduProduct static catalog; no customers or payment orders.\nCREATE TABLE catalog_products (id TEXT, category_id TEXT, price_aed NUMERIC, availability TEXT);\nINSERT INTO catalog_products VALUES\n${rows};\n`;}
  async function completeCheckout(){const totals=calculateCart(cart,PRODUCTS,currency);try{const order=await checkoutAdapter.createTestOrder({items:cart.map((item)=>({productId:item.id,quantity:item.quantity})),currency,total:totals.total,discountPercent});library.push(order);safeSave(LIBRARY_KEY,library);closeCart();elements.successOrder.textContent=order.id;elements.successTotal.textContent=formatMoney(order.total,order.currency,lang);document.querySelector('#success-title').textContent=lang==='ar'?'المسار يعمل — لم يتم خصم أموال.':'The flow works — No money was charged.';elements.success.hidden=false;cart=[];discountPercent=0;renderCart();renderLibrary();}catch(error){elements.checkoutError.textContent=error.message;elements.checkoutError.hidden=false;}}

  document.addEventListener('click',(event)=>{const target=event.target.closest('[data-action]');if(!target)return;const {action,productId}=target.dataset;if(action==='open-cart')openCart();if(action==='close-cart')closeCart();if(action==='add')addToCart(productId);if(action==='remove')removeFromCart(productId);if(action==='preview')openPreview(productId);if(action==='close-preview')elements.preview.close();if(action==='open-library')openPanel(elements.library);if(action==='open-owner')openPanel(elements.owner);if(action==='close-panel')closePanels();if(action==='mystery'){discountPercent=[10,15,20][Math.floor(Math.random()*3)];elements.mysteryResult.hidden=false;elements.mysteryResult.textContent=ui[lang].mysteryText(discountPercent);renderCart();}if(action==='export-json')download('eduproduct-catalog.json',JSON.stringify(exportCatalog(),null,2),'application/json');if(action==='export-sql')download('eduproduct-catalog.sql',exportSql(),'text/sql');if(action==='return-store'){elements.success.hidden=true;document.querySelector('#products').scrollIntoView();}});
  elements.search.addEventListener('input',renderProducts);elements.filter.addEventListener('change',renderProducts);elements.sort.addEventListener('change',renderProducts);elements.currency.addEventListener('change',()=>{currency=elements.currency.value;renderCart();});elements.checkout.addEventListener('click',completeCheckout);elements.language.addEventListener('click',()=>{lang=lang==='ar'?'en':'ar';applyLanguage();});elements.backdrop.addEventListener('click',closePanels);elements.preview.addEventListener('click',(event)=>{if(event.target===elements.preview)elements.preview.close();});document.addEventListener('keydown',(event)=>{if(event.key==='Escape'){if(elements.preview.open)elements.preview.close();closePanels();}});
  elements.menuToggle.addEventListener('click',()=>{const open=elements.menuToggle.getAttribute('aria-expanded')==='true';elements.menuToggle.setAttribute('aria-expanded',String(!open));elements.mobileMenu.hidden=open;});
  applyLanguage();revealVisible();
}

if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeStore);else initializeStore();}
