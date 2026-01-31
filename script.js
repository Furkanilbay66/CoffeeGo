// =============== UTIL ===============
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const storage = {
  get(key, def) {
    try { return JSON.parse(localStorage.getItem(key)) ?? def } catch { return def }
  },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)) },
  del(key) { localStorage.removeItem(key) }
};

// =============== AUTH FLOW ===============
const USERS_KEY = 'kahveci_users';
const SESSION_KEY = 'kahveci_session';

const authGate = $('#authGate');
const appRoot = $('#app');

function isLoggedIn() {
  return !!storage.get(SESSION_KEY, null);
}
function openApp() {
  authGate.classList.add('hidden');
  appRoot.classList.remove('hidden');
  $('#yil').textContent = new Date().getFullYear();
  const toggle = $('#nav-toggle');
  if (toggle) toggle.checked = false;
}
function openAuth() {
  appRoot.classList.add('hidden');
  authGate.classList.remove('hidden');
}

// Sayfa açılışında kontrol et
if (isLoggedIn()) openApp(); else openAuth();

// Sekme geçişleri
$$('.auth-tab', authGate).forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.auth-tab', authGate).forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.getAttribute('data-target');
    $$('.auth-form', authGate).forEach(f => f.classList.add('hidden'));
    $(target, authGate).classList.remove('hidden');
  });
});

// Kayıt (AUTO-LOGIN)
const regForm = $('#registerForm');
if (regForm) {
  regForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const user = {
      firstName: (fd.get('firstName') || '').trim(),
      lastName: (fd.get('lastName') || '').trim(),
      email: (fd.get('email') || '').trim().toLowerCase(),
      password: fd.get('password') || ''
    };
    const msgEl = $('#registerMsg');

    if (user.password.length < 6) {
      msgEl.textContent = 'Şifre en az 6 karakter olmalı.';
      return;
    }

    const users = storage.get(USERS_KEY, []);
    if (users.find(u => u.email === user.email)) {
      msgEl.textContent = 'Bu e-posta zaten kayıtlı. Giriş yapmayı deneyin.';
      return;
    }

    users.push(user);
    storage.set(USERS_KEY, users);

    // Kayıt sonrası otomatik giriş
    storage.set(SESSION_KEY, { email: user.email, name: user.firstName });
    openApp();
  });
}

// Giriş
const loginForm = $('#loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = (fd.get('email') || '').trim().toLowerCase();
    const pass = fd.get('password') || '';
    const users = storage.get(USERS_KEY, []);
    const found = users.find(u => u.email === email && u.password === pass);

    if (!found) {
      $('#loginMsg').textContent = 'E-posta veya şifre hatalı.';
      return;
    }
    storage.set(SESSION_KEY, { email, name: found.firstName });
    openApp();
  });
}

// Misafir Mod
const guestBtn = $('#continueGuest');
if (guestBtn) {
  guestBtn.addEventListener('click', (e) => {
    e.preventDefault();
    storage.set(SESSION_KEY, { guest: true, name: 'Misafir' });
    openApp();
  });
}

// Çıkış
$('#logoutBtn')?.addEventListener('click', () => {
  storage.del(SESSION_KEY);
  openAuth();
});

// =============== NAV SCROLL ===============
$$('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length > 1) {
      e.preventDefault();
      document.querySelector(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
      const toggle = $('#nav-toggle');
      if (toggle) toggle.checked = false;
    }
  });
});

// =============== CART ===============
const cartBtn = $('#cartBtn');
const cartCountEl = $('#cartCount');
let cart = storage.get('kahveci_cart', []);
syncCart();

function syncCart() {
  cartCountEl.textContent = cart.reduce((sum, it) => sum + it.qty, 0);
  storage.set('kahveci_cart', cart);
}

$$('.add').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.dataset.item;
    const price = Number(btn.dataset.price);
    const existing = cart.find(i => i.name === item);
    if (existing) existing.qty++;
    else cart.push({ name: item, price, qty: 1 });
    syncCart();
    btn.textContent = 'Eklendi!';
    setTimeout(() => btn.textContent = 'Sepete Ekle', 900);
  });
});

// Sepet modal
const modal = document.createElement('div');
modal.className = 'cart-modal';
modal.innerHTML = `
  <div class="cart-box">
    <h3>Sepet</h3>
    <ul class="cart-list" id="cartList"></ul>
    <div class="cart-total">
      <span>Toplam:</span>
      <span id="cartTotal">₺0</span>
    </div>
    <div style="display:flex; gap:8px; margin-top:12px">
      <button id="closeCart" class="btn ghost">Kapat</button>
      <button id="checkoutBtn" class="btn primary">Ödeme Yap (Demo)</button>
    </div>
  </div>`;
document.body.appendChild(modal);

function renderCart() {
  const list = $('#cartList');
  list.innerHTML = '';
  let total = 0;
  cart.forEach((it, idx) => {
    total += it.price * it.qty;
    const li = document.createElement('li');
    li.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid #ffffff12">
        <div><b>${it.name}</b> x ${it.qty}</div>
        <div style="display:flex; align-items:center; gap:6px">
          <button class="btn-sm outline" data-act="dec" data-i="${idx}">–</button>
          <button class="btn-sm outline" data-act="inc" data-i="${idx}">+</button>
          <span>₺${it.price * it.qty}</span>
        </div>
      </div>`;
    list.appendChild(li);
  });
  $('#cartTotal').textContent = `₺${total}`;
  $$('#cartList button').forEach(b => {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.i);
      if (b.dataset.act === 'inc') cart[i].qty++;
      if (b.dataset.act === 'dec') {
        cart[i].qty--;
        if (cart[i].qty <= 0) cart.splice(i, 1);
      }
      syncCart();
      renderCart();
    });
  });
}

cartBtn?.addEventListener('click', () => {
  renderCart();
  modal.classList.add('open');
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('open');
});
$('#closeCart')?.addEventListener('click', () => modal.classList.remove('open'));
$('#checkoutBtn')?.addEventListener('click', () => {
  alert('Demo ödeme: Bu sadece örnektir. Gerçek ödeme entegrasyonu eklenebilir.');
});

// =============== CONTACT FORM ===============
const form = $('#contactForm');
const info = $('#formInfo');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  info.textContent = 'Teşekkürler! En kısa sürede dönüş yapacağız.';
  form.reset();
});
