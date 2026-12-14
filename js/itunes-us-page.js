/* lager.html 專用腳本：不載入 app.js（app.js 在無 hash 時會渲染首頁）。
   邏輯對照 js/app.js 的 boot / buildSideNav / bindSidebar / syncBadge / bindDetail / bindFold，
   購物車沿用 localStorage 鍵 uiduid_cart_v1 與相同欄位。 */
(function () {
'use strict';
var DB = window.SITE || { settings: {}, categories: [], products: [] };
var SLUG = "itunes-us";
function esc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function resolveImg(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '';
    if (/^https?:\/\//.test(u)) return u;
    if (u.indexOf('/assets/') === 0) return u.slice(1);
    if (u.indexOf('/storage/') === 0) return u.slice(1);
    if (u.indexOf('assets/') === 0) return u;
    if (u.indexOf('storage/') === 0) return u;
    return 'storage/' + u;
}
var S = DB.settings || {};
function setting(k, d) { return S[k] != null && S[k] !== '' ? S[k] : d; }
var siteName = setting('site_name', 'UidUid');
var logoUrl = resolveImg(setting('logo', '')) || 'assets/logo-wide.webp';
var products = DB.products || [];
var categories = DB.categories || [];
var product = products.filter(function (x) { return x.slug === SLUG; })[0];
var NEW_PRODUCT = {"id":42,"category_id":2,"slug":"itunes-us","name":"iTunes Gift Card 美國","image":"/assets/itunes-us.webp"};
if (!product) product = NEW_PRODUCT;

/* 購物車 */
var CART_KEY = 'uiduid_cart_v1';
function loadCart() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } }
function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); }
function cartCount() { return loadCart().reduce(function (a, l) { return a + l.qty; }, 0); }
function addCart(items) {
    var cart = loadCart();
    items.forEach(function (it) {
        var exist = cart.find(function (l) { return l.pid === it.pid && l.planId === it.planId; });
        if (exist) exist.qty = Math.min(99, exist.qty + it.qty);
        else cart.push({ pid: it.pid, planId: it.planId, denom: it.denom, price: it.price, qty: it.qty, name: it.name, image: it.image });
    });
    saveCart(cart);
    syncBadge();
}
function syncBadge() {
    var n = cartCount();
    [['#cartBadge', n], ['#tabBadge', n]].forEach(function (pair) {
        var el = document.querySelector(pair[0]);
        if (el) { el.textContent = pair[1]; el.style.display = pair[1] > 0 ? 'inline-flex' : 'none'; }
    });
}

/* 選面額 / 數量 / 加入購物車（同 app.js bindDetail） */
function bindDetail(p) {
    var cards = Array.from(document.querySelectorAll('#planList .plan-card'));
    var pills = document.getElementById('barPills'), kindsLabel = document.getElementById('kindsLabel'), qtyLabel = document.getElementById('qtyLabel'),
        qtyNum = document.getElementById('qtyNum'), totalPrice = document.getElementById('totalPrice'), btn = document.getElementById('btnAddCart'),
        minus = document.getElementById('qtyMinus'), plus = document.getElementById('qtyPlus'), form = document.getElementById('buyForm');
    var sel = {}, current = cards.length ? cards[0].dataset.planId : null;

    function meta(card) { return { id: card.dataset.planId, price: parseFloat(card.dataset.price) || 0, denom: card.dataset.denom }; }
    function render() {
        var kinds = 0, totalQty = 0, total = 0, picked = [];
        cards.forEach(function (card) {
            var m = meta(card), q = sel[m.id] || 0;
            card.classList.toggle('on', current === m.id);
            card.querySelector('.sel-check').style.display = q > 0 ? 'block' : 'none';
            if (q > 0) { kinds++; totalQty += q; total += m.price * q; picked.push({ denom: m.denom, q: q }); }
        });
        pills.innerHTML = picked.length ? picked.map(function (x) { return '<span class="bar-pill">' + esc(x.denom) + ' × ' + x.q + '</span>'; }).join('') : '<span class="bar-pill idle">未選擇面額</span>';
        kindsLabel.textContent = kinds; qtyLabel.textContent = totalQty;
        var curQ = current ? (sel[current] || 0) : 0; qtyNum.textContent = curQ; minus.disabled = curQ <= 0;
        var roundedTotal = Math.round(total * 100) / 100;
        var hasCents = Math.abs(roundedTotal - Math.round(roundedTotal)) > 1e-9;
        totalPrice.textContent = 'HK$' + roundedTotal.toLocaleString('en-US', hasCents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
        btn.disabled = totalQty === 0;
    }
    cards.forEach(function (card) { card.addEventListener('click', function () { var m = meta(card); current = m.id; if (!(sel[m.id] > 0)) sel[m.id] = 1; render(); }); });
    plus.addEventListener('click', function () { if (!current) return; var q = sel[current] || 0; if (q < 99) { sel[current] = q + 1; render(); } });
    minus.addEventListener('click', function () { if (!current) return; var q = sel[current] || 0; if (q > 1) sel[current] = q - 1; else if (q === 1) delete sel[current]; render(); });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var items = [];
        Object.keys(sel).forEach(function (pid) {
            var q = sel[pid]; if (q <= 0) return;
            var card = cards.find(function (c) { return c.dataset.planId === pid; });
            if (!card) return;
            var m = meta(card);
            items.push({ pid: String(p.id), planId: pid, denom: m.denom, price: m.price, qty: q, name: p.name, image: p.image });
        });
        if (items.length) { addCart(items); location.href = '/#/cart'; }
    });
    render();
}

function bindFold() {
    document.querySelectorAll('.fold-card').forEach(function (card) {
        var body = card.querySelector('.fold-body'), toggle = card.querySelector('.fold-toggle');
        if (!body || !toggle) return;
        if (body.scrollHeight <= body.clientHeight + 12) { toggle.hidden = true; return; }
        toggle.hidden = false; card.classList.add('collapsed');
        toggle.addEventListener('click', function () {
            var open = card.classList.toggle('open'); card.classList.toggle('collapsed', !open);
            toggle.textContent = open ? '收起' : '更多'; toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    });
}

function buildSideNav() {
    var links = [
        { href: '/#/', label: '首頁', icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>' },
        { href: 'products.html', label: '全部商品', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' }
    ];
    categories.forEach(function (c) {
        links.push({ href: 'products-' + encodeURIComponent(c.slug) + '.html', label: c.name, icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' });
    });
    links.push(
        { href: 'news.html', label: '公告與資訊', icon: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>' },
        { href: 'faq.html', label: '常見問題', icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7"/><circle cx="12" cy="16.8" r=".6" fill="currentColor" stroke="none"/>' },
        { href: 'policy.html', label: '隱私權政策', icon: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><rect x="9" y="10" width="6" height="5" rx="1"/><path d="M12 10v5"/>' },
        { href: 'terms.html', label: '使用條款', icon: '<path d="M7 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7"/><path d="M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2"/><path d="M9 8h7M9 12h7M9 16h4"/>' },
        { href: 'contact.html', label: '聯絡客服', icon: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/>' },
        { href: 'about.html', label: '關於我們', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".6" fill="currentColor" stroke="none"/>' }
    );
    document.getElementById('sideNav').innerHTML = links.map(function (l) {
        return '<a class="side-link" href="' + l.href + '"><svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + l.icon + '</svg>' + esc(l.label) + '</a>';
    }).join('');
}
function bindSidebar() {
    var body = document.body, bar = document.getElementById('sideBar'), mask = document.getElementById('sideMask');
    function openSide() { body.classList.add('side-open'); bar.style.right = '0'; mask.style.opacity = '1'; mask.style.visibility = 'visible'; }
    function closeSide() { body.classList.remove('side-open'); bar.style.right = '-280px'; mask.style.opacity = '0'; mask.style.visibility = 'hidden'; }
    document.getElementById('sideOpen').addEventListener('click', openSide);
    document.getElementById('sideClose').addEventListener('click', closeSide);
    mask.addEventListener('click', closeSide);
    document.getElementById('sideNav').addEventListener('click', function () { closeSide(); });
}

document.getElementById('sideLogo').textContent = siteName;
document.getElementById('siteLogo').src = logoUrl;
var year = new Date().getFullYear();
document.getElementById('footerDisclaimer').textContent = '© ' + year + ' HOGAME ONLINE ENTERTAINMENT LIMITED';
buildSideNav();
bindSidebar();
syncBadge();
if (product) bindDetail(product);
bindFold();
})();
