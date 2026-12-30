/**
 * Shreeji Saree Mahal — Interactions
 * - Sticky header + mobile nav
 * - Smooth anchor scrolling (with header offset)
 * - Category filter for the product grid
 * - Slide-out shopping cart with quantity controls
 * - WhatsApp deep links for direct orders, full cart orders & appointments
 * - Quick-view modal
 */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '919876543210'; // Replace with the shop's WhatsApp number (country code + number, no + or spaces)

  /* ------------------------------
   * Helpers
   * ------------------------------ */
  function byId(id) { return document.getElementById(id); }

  function formatINR(value) {
    return '₹' + Number(value).toLocaleString('en-IN');
  }

  function waLink(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function openExternal(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /* ------------------------------
   * Header
   * ------------------------------ */
  const header = byId('site-header');
  const toggle = byId('nav-toggle');
  const menu = byId('nav-menu');

  function syncHeader() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 20);
  }
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  function closeMenu() {
    if (!toggle || !menu) return;
    toggle.classList.remove('active');
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = !menu.classList.contains('open');
      toggle.classList.toggle('active', open);
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  document.addEventListener('click', function (e) {
    if (menu && menu.classList.contains('open') && header && !header.contains(e.target)) closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeMenu();
      closeCart();
      closeQuickView();
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 900) closeMenu();
  });

  // Smooth anchor scrolling with header offset
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    const offset = (header ? header.offsetHeight : 70) + 12;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
    history.pushState(null, '', href);
  });

  /* ------------------------------
   * Category filter
   * ------------------------------ */
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const productCards = Array.from(document.querySelectorAll('.product-card'));
  const productCount = byId('product-count');

  function applyFilter(category) {
    let visible = 0;
    productCards.forEach(function (card) {
      const match = category === 'all' || card.dataset.category === category;
      card.classList.toggle('hidden', !match);
      if (match) visible++;
    });
    if (productCount) productCount.textContent = String(visible);
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterButtons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      applyFilter(btn.dataset.filter);
    });
  });

  // Footer collection links also filter the catalog and scroll to it
  document.querySelectorAll('.footer-link-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const category = btn.dataset.filterLink;
      const targetBtn = filterButtons.find(function (b) { return b.dataset.filter === category; });
      if (targetBtn) {
        filterButtons.forEach(function (b) { b.classList.remove('active'); });
        targetBtn.classList.add('active');
        applyFilter(category);
      }
      const collections = byId('collections');
      if (collections) {
        const offset = (header ? header.offsetHeight : 70) + 12;
        window.scrollTo({
          top: collections.getBoundingClientRect().top + window.scrollY - offset,
          behavior: 'smooth'
        });
      }
    });
  });

  /* ------------------------------
   * Cart
   * ------------------------------ */
  const cart = []; // { id, name, price, fabric, image, qty }
  const cartOverlay = byId('cart-overlay');
  const cartItems = byId('cart-items');
  const cartCount = byId('cart-count');
  const cartSubtotal = byId('cart-subtotal');
  const cartCheckout = byId('cart-checkout');
  const cartTriggers = [byId('cart-trigger')];

  function saveCart() {
    try { localStorage.setItem('ssm-cart', JSON.stringify(cart)); } catch (e) { /* storage unavailable */ }
  }

  function loadCart() {
    try {
      const stored = JSON.parse(localStorage.getItem('ssm-cart') || '[]');
      if (Array.isArray(stored)) stored.forEach(function (item) { cart.push(item); });
    } catch (e) { /* ignore malformed storage */ }
  }

  function addToCart(product) {
    const existing = cart.find(function (item) { return item.id === product.id; });
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        fabric: product.fabric || '',
        image: product.image || '',
        qty: 1
      });
    }
    saveCart();
    renderCart();
    openCart();
    flashAddButton(product.id);
  }

  function changeQty(id, delta) {
    const item = cart.find(function (i) { return i.id === id; });
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      const index = cart.indexOf(item);
      if (index > -1) cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function removeItem(id) {
    const index = cart.findIndex(function (i) { return i.id === id; });
    if (index > -1) cart.splice(index, 1);
    saveCart();
    renderCart();
  }

  function renderCart() {
    if (!cartItems) return;

    const totalQty = cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
    const subtotal = cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);

    if (cartCount) cartCount.textContent = String(totalQty);
    if (cartSubtotal) cartSubtotal.textContent = formatINR(subtotal);
    if (cartCheckout) cartCheckout.classList.toggle('visible', cart.length > 0);

    if (cart.length === 0) {
      cartItems.innerHTML =
        '<div class="cart-empty">' +
          '<span class="cart-empty-icon" aria-hidden="true">' +
            '<svg width="34" height="34" viewBox="0 0 24 24" fill="none"><path d="M6 8V6a6 6 0 1 1 12 0v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M3 8h18l-1 13H4L3 8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
          '</span>' +
          '<p class="cart-empty-title">Your cart is empty</p>' +
          '<p class="cart-empty-text">Add a saree you love and we\'ll help you complete your order on WhatsApp.</p>' +
          '<a class="btn btn-primary" href="#collections" id="empty-cart-browse">Browse Sarees</a>' +
        '</div>';
      const browse = byId('empty-cart-browse');
      if (browse) browse.addEventListener('click', closeCart);
      return;
    }

    cartItems.innerHTML = cart.map(function (item) {
      return '' +
        '<div class="cart-item">' +
          '<img class="cart-item-img" src="' + item.image + '" alt="' + item.name + '" loading="lazy">' +
          '<div class="cart-item-info">' +
            '<p class="cart-item-name">' + item.name + '</p>' +
            (item.fabric ? '<p class="cart-item-fabric">' + item.fabric + '</p>' : '') +
            '<p class="cart-item-price">' + formatINR(item.price) + '</p>' +
            '<div class="cart-item-controls">' +
              '<div class="qty-control">' +
                '<button class="qty-btn" data-qty="' + item.id + '" data-delta="-1" aria-label="Decrease quantity of ' + item.name + '">&minus;</button>' +
                '<span class="qty-value">' + item.qty + '</span>' +
                '<button class="qty-btn" data-qty="' + item.id + '" data-delta="1" aria-label="Increase quantity of ' + item.name + '">+</button>' +
              '</div>' +
              '<button class="remove-btn" data-remove="' + item.id + '">Remove</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function openCart() {
    if (!cartOverlay) return;
    cartOverlay.classList.add('open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    const closeBtn = byId('cart-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeCart() {
    if (!cartOverlay || !cartOverlay.classList.contains('open')) return;
    cartOverlay.classList.remove('open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  cartTriggers.forEach(function (btn) {
    if (btn) btn.addEventListener('click', openCart);
  });

  const cartClose = byId('cart-close');
  if (cartClose) cartClose.addEventListener('click', closeCart);

  if (cartOverlay) {
    cartOverlay.addEventListener('click', function (e) {
      if (e.target === cartOverlay) closeCart();
    });
  }

  if (cartItems) {
    cartItems.addEventListener('click', function (e) {
      const qtyBtn = e.target.closest('[data-qty]');
      if (qtyBtn) {
        changeQty(qtyBtn.dataset.qty, Number(qtyBtn.dataset.delta));
        return;
      }
      const removeBtn = e.target.closest('[data-remove]');
      if (removeBtn) removeItem(removeBtn.dataset.remove);
    });
  }

  // Add-to-cart buttons on cards
  document.querySelectorAll('.add-to-cart-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      addToCart({
        id: btn.dataset.id,
        name: btn.dataset.name,
        price: btn.dataset.price,
        fabric: btn.dataset.fabric,
        image: btn.dataset.image
      });
    });
  });

  function flashAddButton(id) {
    const btn = document.querySelector('.add-to-cart-btn[data-id="' + id + '"]');
    if (!btn) return;
    const original = btn.innerHTML;
    btn.classList.add('added');
    btn.textContent = '✓ Added to Cart';
    window.setTimeout(function () {
      btn.classList.remove('added');
      btn.innerHTML = original;
    }, 1600);
  }

  /* ------------------------------
   * WhatsApp ordering
   * ------------------------------ */
  // Single product direct orders
  document.querySelectorAll('.btn-whatsapp-order').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const name = btn.dataset.product;
      const price = formatINR(Number(btn.dataset.price));
      const message = [
        'Namaste Shreeji Saree Mahal! I would like to order this saree:',
        '',
        '• ' + name,
        '• Price: ' + price,
        '',
        'Please share availability and next steps. Thank you!'
      ].join('\n');
      openExternal(waLink(message));
    });
  });

  // Full cart order
  const placeOrderBtn = byId('place-order-btn');
  const orderNote = byId('order-note');

  function showOrderNote(message, type) {
    if (!orderNote) return;
    orderNote.textContent = message;
    orderNote.className = 'form-note ' + (type || '');
  }

  if (placeOrderBtn) {
    placeOrderBtn.addEventListener('click', function () {
      if (cart.length === 0) {
        showOrderNote('Please add at least one saree to your cart first.', 'error');
        return;
      }

      const name = (byId('order-name').value || '').trim();
      const phone = (byId('order-phone').value || '').trim();
      const address = (byId('order-address').value || '').trim();

      if (!name || !phone || !address) {
        showOrderNote('Please enter your name, phone number, and delivery address.', 'error');
        return;
      }

      const lines = [];
      lines.push('Namaste Shreeji Saree Mahal! I would like to place an order.');
      lines.push('');
      lines.push('*Order Details:*');
      cart.forEach(function (item, index) {
        lines.push((index + 1) + '. ' + item.name + (item.fabric ? ' (' + item.fabric + ')' : ''));
        lines.push('   Qty: ' + item.qty + ' | Price: ' + formatINR(item.price) + ' each | Total: ' + formatINR(item.price * item.qty));
      });
      const subtotal = cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
      lines.push('');
      lines.push('*Subtotal: ' + formatINR(subtotal) + '*');
      lines.push('(Shipping & final amount to be confirmed)');
      lines.push('');
      lines.push('*Delivery Details:*');
      lines.push('Name: ' + name);
      lines.push('Phone: ' + phone);
      lines.push('Address: ' + address);

      openExternal(waLink(lines.join('\n')));
      showOrderNote('Opening WhatsApp with your order details. Please send the message there to confirm.', 'success');

      // Clear the form after a successful hand-off
      byId('order-name').value = '';
      byId('order-phone').value = '';
      byId('order-address').value = '';
    });
  }

  // Appointment form
  const apptForm = byId('appointment-form');
  const apptNote = byId('appt-note');

  function showApptNote(message, type) {
    if (!apptNote) return;
    apptNote.textContent = message;
    apptNote.className = 'form-note ' + (type || '');
  }

  if (apptForm) {
    apptForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const name = (byId('appt-name').value || '').trim();
      const phone = (byId('appt-phone').value || '').trim();
      const type = byId('appt-type').value;
      const date = byId('appt-date').value;
      const message = (byId('appt-message').value || '').trim();

      if (!name || !phone) {
        showApptNote('Please enter your name and phone number.', 'error');
        return;
      }

      const lines = [];
      lines.push('Namaste Shreeji Saree Mahal! I would like to book an appointment.');
      lines.push('');
      lines.push('Name: ' + name);
      lines.push('Phone: ' + phone);
      lines.push('Appointment type: ' + type);
      if (date) lines.push('Preferred date: ' + date);
      if (message) lines.push('Looking for: ' + message);
      lines.push('');
      lines.push('Please confirm the available time. Thank you!');

      openExternal(waLink(lines.join('\n')));
      showApptNote('Opening WhatsApp with your appointment request. Please send the message there to confirm.', 'success');
    });
  }

  /* ------------------------------
   * Quick view modal
   * ------------------------------ */
  const qvModal = byId('quick-view-modal');
  const qvImage = byId('qv-image');
  const qvName = byId('qv-name');
  const qvFabric = byId('qv-fabric');
  const qvPrice = byId('qv-price');
  const qvCategory = byId('qv-category');
  const qvAddBtn = byId('qv-add-btn');
  const qvWaBtn = byId('qv-wa-btn');
  let qvProduct = null;

  function openQuickView(card) {
    const btn = card.querySelector('.add-to-cart-btn');
    if (!btn) return;
    qvProduct = {
      id: btn.dataset.id,
      name: btn.dataset.name,
      price: Number(btn.dataset.price),
      fabric: btn.dataset.fabric,
      image: btn.dataset.image,
      category: card.querySelector('.product-category') ? card.querySelector('.product-category').textContent : ''
    };

    if (qvImage) {
      qvImage.src = qvProduct.image.replace('w=400&h=533', 'w=800&h=1067');
      qvImage.alt = qvProduct.name;
    }
    if (qvName) qvName.textContent = qvProduct.name;
    if (qvFabric) qvFabric.textContent = qvProduct.fabric;
    if (qvPrice) qvPrice.textContent = formatINR(qvProduct.price);
    if (qvCategory) qvCategory.textContent = qvProduct.category;

    qvModal.classList.add('open');
    qvModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    const closeBtn = byId('qv-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeQuickView() {
    if (!qvModal || !qvModal.classList.contains('open')) return;
    qvModal.classList.remove('open');
    qvModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('.product-quick').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = btn.closest('.product-card');
      if (card) openQuickView(card);
    });
  });

  const qvClose = byId('qv-close');
  if (qvClose) qvClose.addEventListener('click', closeQuickView);

  if (qvModal) {
    qvModal.addEventListener('click', function (e) {
      if (e.target === qvModal) closeQuickView();
    });
  }

  if (qvAddBtn) {
    qvAddBtn.addEventListener('click', function () {
      if (qvProduct) addToCart(qvProduct);
      closeQuickView();
    });
  }

  if (qvWaBtn) {
    qvWaBtn.addEventListener('click', function () {
      if (!qvProduct) return;
      const lines = [];
      lines.push('Namaste Shreeji Saree Mahal! I would like to order this saree:');
      lines.push('');
      lines.push('• ' + qvProduct.name);
      lines.push('• ' + qvProduct.fabric);
      lines.push('• Price: ' + formatINR(qvProduct.price));
      lines.push('');
      lines.push('Please share availability and next steps. Thank you!');
      openExternal(waLink(lines.join('\n')));
    });
  }

  /* ------------------------------
   * Footer year + init
   * ------------------------------ */
  const yearEl = byId('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  loadCart();
  renderCart();
})();
