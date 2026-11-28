import { PRODUCTS, CURRENCIES } from './products.js';

const CART_KEY = 'eduproduct-demo-cart-v2';
const ORDER_KEY = 'eduproduct-demo-last-order-v2';

export function filterProducts(products, query = '', category = 'all') {
  const normalizedQuery = query.trim().toLocaleLowerCase('ar');
  return products.filter((product) => {
    const haystack = [
      product.title,
      product.shortTitle,
      product.category,
      product.description,
      product.audience,
      ...product.includes,
    ].join(' ').toLocaleLowerCase('ar');
    const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
    const matchesCategory = category === 'all' || product.category === category;
    return matchesQuery && matchesCategory;
  });
}

export function calculateCart(cart, products = PRODUCTS, currency = 'AED') {
  const subtotalAED = cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + (product ? product.priceAED * Math.max(0, item.quantity || 0) : 0);
  }, 0);
  const itemCount = cart.reduce((sum, item) => sum + Math.max(0, item.quantity || 0), 0);
  const rate = CURRENCIES[currency]?.rate ?? 1;
  return {
    itemCount,
    subtotalAED,
    total: Math.round(subtotalAED * rate),
    currency: CURRENCIES[currency] ? currency : 'AED',
  };
}

export function formatMoney(amount, currency = 'AED') {
  const safeCurrency = CURRENCIES[currency] ? currency : 'AED';
  return new Intl.NumberFormat('ar-AE', {
    style: 'currency',
    currency: safeCurrency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const checkoutAdapter = Object.freeze({
  mode: 'test',
  enabled: false,

  async createTestOrder({ items, currency, total }) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('أضف منتجًا واحدًا على الأقل قبل إنشاء الطلب التجريبي.');
    }
    const stamp = Date.now().toString(36).toUpperCase();
    const order = {
      id: `DEMO-${stamp}`,
      status: 'test_success',
      mode: 'test',
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      currency,
      total,
      createdAt: new Date().toISOString(),
      paymentCaptured: false,
    };
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    }
    return order;
  },

  async createCheckoutSession() {
    throw new Error('الدفع الحقيقي غير مفعّل. يلزم ربط خادم آمن ببوابة الدفع أولًا.');
  },
});

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((item) => PRODUCTS.some((product) => product.id === item.id))
      .map((item) => ({ id: item.id, quantity: Math.max(1, Number(item.quantity) || 1) }));
  } catch {
    return [];
  }
}

function initializeStore() {
  const elements = {
    grid: document.querySelector('#product-grid'),
    empty: document.querySelector('#empty-state'),
    results: document.querySelector('#results-status'),
    search: document.querySelector('#search-input'),
    filter: document.querySelector('#category-filter'),
    cartDrawer: document.querySelector('#cart-drawer'),
    cartBackdrop: document.querySelector('.drawer-backdrop'),
    cartItems: document.querySelector('#cart-items'),
    cartEmpty: document.querySelector('#cart-empty'),
    cartCount: document.querySelector('[data-testid="cart-count"]'),
    cartTotal: document.querySelector('[data-testid="cart-total"]'),
    currency: document.querySelector('#currency-select'),
    rateNote: document.querySelector('#rate-note'),
    checkout: document.querySelector('[data-testid="test-checkout"]'),
    checkoutError: document.querySelector('#checkout-error'),
    preview: document.querySelector('#preview-dialog'),
    previewContent: document.querySelector('#preview-content'),
    toast: document.querySelector('#toast'),
    success: document.querySelector('#test-success'),
    successOrder: document.querySelector('#success-order-id'),
    successTotal: document.querySelector('#success-total'),
    menuToggle: document.querySelector('[data-testid="menu-toggle"]'),
    mobileMenu: document.querySelector('#mobile-menu'),
  };

  let cart = loadCart();
  let currency = 'AED';
  let toastTimer;
  let lastFocusedElement = null;

  function persistCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add('is-visible');
    toastTimer = setTimeout(() => elements.toast.classList.remove('is-visible'), 2400);
  }

  function cardTemplate(product) {
    const includes = product.includes.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    return `
      <article class="product-card reveal" data-testid="product-card" data-product-id="${product.id}">
        <div class="product-cover">
          <img data-cover="${product.cover}" alt="غلاف ${escapeHtml(product.title)}">
          <div class="cover-fallback ${product.accent}" aria-hidden="true">
            <small>EDUPRODUCT / ${product.number}</small>
            <b>${escapeHtml(product.shortTitle)}</b>
            <span>${escapeHtml(product.label)}</span>
          </div>
        </div>
        <div class="product-body">
          <div class="product-meta"><span class="category-tag">${escapeHtml(product.category)}</span><span class="product-price">${formatMoney(product.priceAED, 'AED')}</span></div>
          <h3>${escapeHtml(product.title)}</h3>
          <p class="product-description">${escapeHtml(product.description)}</p>
          <div class="product-info"><h4>يتضمن</h4><ul>${includes}</ul></div>
          <p class="audience"><b>يناسب:</b> ${escapeHtml(product.audience)}</p>
          <div class="card-actions">
            <button class="button quick-preview" type="button" data-testid="preview-${product.id}" data-action="preview" data-product-id="${product.id}">معاينة سريعة</button>
            <button class="button primary" type="button" data-testid="add-${product.id}" data-action="add" data-product-id="${product.id}">أضف إلى السلة</button>
          </div>
        </div>
      </article>`;
  }

  function prepareCoverFallbacks(scope = document) {
    scope.querySelectorAll('img[data-cover]').forEach((image) => {
      image.addEventListener('error', () => { image.hidden = true; }, { once: true });
      image.src = image.dataset.cover;
    });
  }

  function revealVisible(scope = document) {
    const items = scope.querySelectorAll('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px' });
    items.forEach((item) => observer.observe(item));
  }

  function renderProducts() {
    const filtered = filterProducts(PRODUCTS, elements.search.value, elements.filter.value);
    elements.grid.innerHTML = filtered.map(cardTemplate).join('');
    elements.empty.hidden = filtered.length !== 0;
    elements.results.textContent = filtered.length === PRODUCTS.length
      ? 'نعرض المنتجات الثلاثة المتاحة.'
      : `عدد النتائج: ${filtered.length}`;
    prepareCoverFallbacks(elements.grid);
    revealVisible(elements.grid);
  }

  function cartItemTemplate(item) {
    const product = PRODUCTS.find((entry) => entry.id === item.id);
    if (!product) return '';
    return `
      <article class="cart-item">
        <div><h3>${escapeHtml(product.shortTitle)}</h3><p>${item.quantity} × ${formatMoney(Math.round(product.priceAED * CURRENCIES[currency].rate), currency)}</p></div>
        <button class="remove-item" type="button" data-testid="remove-${product.id}" data-action="remove" data-product-id="${product.id}" aria-label="إزالة ${escapeHtml(product.shortTitle)}">إزالة</button>
      </article>`;
  }

  function renderCart() {
    const totals = calculateCart(cart, PRODUCTS, currency);
    elements.cartItems.innerHTML = cart.map(cartItemTemplate).join('');
    elements.cartEmpty.hidden = cart.length > 0;
    elements.cartCount.textContent = String(totals.itemCount);
    elements.cartTotal.textContent = formatMoney(totals.total, currency);
    elements.checkout.disabled = cart.length === 0;
    const currencyInfo = CURRENCIES[currency];
    elements.rateNote.textContent = currency === 'AED'
      ? 'السعر الأساسي بالدرهم الإماراتي.'
      : `عرض تقريبي ثابت: 1 AED × ${currencyInfo.rate} = ${currencyInfo.symbol}. ليس سعر صرف لحظيًا.`;
    persistCart();
  }

  function openCart() {
    lastFocusedElement = document.activeElement;
    elements.cartDrawer.classList.add('is-open');
    elements.cartDrawer.setAttribute('aria-hidden', 'false');
    elements.cartBackdrop.hidden = false;
    document.querySelectorAll('[data-action="open-cart"]').forEach((button) => button.setAttribute('aria-expanded', 'true'));
    elements.cartDrawer.querySelector('.icon-button').focus();
  }

  function closeCart({ restoreFocus = true } = {}) {
    elements.cartDrawer.classList.remove('is-open');
    elements.cartDrawer.setAttribute('aria-hidden', 'true');
    elements.cartBackdrop.hidden = true;
    document.querySelectorAll('[data-action="open-cart"]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
    if (restoreFocus && lastFocusedElement instanceof HTMLElement) lastFocusedElement.focus();
  }

  function addToCart(productId) {
    const existing = cart.find((item) => item.id === productId);
    if (existing) existing.quantity += 1;
    else cart.push({ id: productId, quantity: 1 });
    renderCart();
    openCart();
    showToast('أُضيف المنتج إلى السلة التجريبية.');
  }

  function removeFromCart(productId) {
    cart = cart.filter((item) => item.id !== productId);
    renderCart();
    showToast('أُزيل المنتج من السلة.');
  }

  function openPreview(productId) {
    const product = PRODUCTS.find((entry) => entry.id === productId);
    if (!product) return;
    elements.previewContent.innerHTML = `
      <div class="preview-visual ${product.accent}">
        <small>PREVIEW / ${product.number}</small>
        <h2 id="preview-title">${escapeHtml(product.title)}</h2>
      </div>
      <div class="preview-copy">
        <h3>لقطة من طريقة العمل</h3>
        <p>${escapeHtml(product.previewHook)}</p>
        <p class="preview-note">المعاينة تكشف البنية والأسلوب فقط، ولا تحتوي الملفات النهائية الكاملة.</p>
        <a class="button secondary" data-testid="preview-pdf-link" href="${product.previewPdf}" target="_blank" rel="noopener">فتح معاينة PDF</a>
      </div>`;
    elements.preview.showModal();
  }

  async function completeTestCheckout() {
    elements.checkoutError.hidden = true;
    const totals = calculateCart(cart, PRODUCTS, currency);
    elements.checkout.disabled = true;
    elements.checkout.textContent = 'جارٍ إنشاء الطلب التجريبي…';
    try {
      const order = await checkoutAdapter.createTestOrder({
        items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
        currency,
        total: totals.total,
      });
      closeCart({ restoreFocus: false });
      elements.successOrder.textContent = order.id;
      elements.successTotal.textContent = formatMoney(order.total, order.currency);
      elements.success.hidden = false;
      elements.success.querySelector('button').focus();
      cart = [];
      renderCart();
    } catch (error) {
      elements.checkoutError.textContent = error instanceof Error ? error.message : 'تعذر إنشاء الطلب التجريبي.';
      elements.checkoutError.hidden = false;
    } finally {
      elements.checkout.textContent = 'تجربة الدفع — بلا بطاقة';
      elements.checkout.disabled = cart.length === 0;
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { action, productId } = target.dataset;
    if (action === 'open-cart') openCart();
    if (action === 'close-cart') closeCart();
    if (action === 'add') addToCart(productId);
    if (action === 'remove') removeFromCart(productId);
    if (action === 'preview') openPreview(productId);
    if (action === 'close-preview') elements.preview.close();
    if (action === 'return-store') {
      elements.success.hidden = true;
      document.querySelector('#products').focus({ preventScroll: true });
      document.querySelector('#products').scrollIntoView();
    }
  });

  elements.search.addEventListener('input', renderProducts);
  elements.filter.addEventListener('change', renderProducts);
  elements.currency.addEventListener('change', () => {
    currency = elements.currency.value;
    renderCart();
  });
  elements.checkout.addEventListener('click', completeTestCheckout);
  elements.menuToggle.addEventListener('click', () => {
    const isOpen = elements.menuToggle.getAttribute('aria-expanded') === 'true';
    elements.menuToggle.setAttribute('aria-expanded', String(!isOpen));
    elements.menuToggle.setAttribute('aria-label', isOpen ? 'فتح القائمة' : 'إغلاق القائمة');
    elements.mobileMenu.hidden = isOpen;
  });
  elements.mobileMenu.addEventListener('click', (event) => {
    if (event.target.matches('a')) {
      elements.mobileMenu.hidden = true;
      elements.menuToggle.setAttribute('aria-expanded', 'false');
      elements.menuToggle.setAttribute('aria-label', 'فتح القائمة');
    }
  });
  elements.preview.addEventListener('click', (event) => {
    if (event.target === elements.preview) elements.preview.close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && elements.cartDrawer.classList.contains('is-open')) closeCart();
  });

  renderProducts();
  renderCart();
  revealVisible();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeStore);
  else initializeStore();
}
