/* UidUid 靜態站（由 Laravel 前台復刻，純前端，資料來自 js/data.js） */
(function () {
'use strict';

var DB = window.SITE || { settings: {}, categories: [], platforms: [], banners: [], products: [], news: [] };

/* ---------------- 工具 ---------------- */
function esc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function linkify(text) {
    return esc(text).replace(/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/g, function (m) {
        var href = /^https?:\/\//i.test(m) ? m : 'https://' + m;
        return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + m + '</a>';
    });
}
function money(n) { return 'HK$' + Math.round(Number(n) || 0).toLocaleString('en-US'); }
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
function resolveSettingImg(u) { return resolveImg(u); }

var T2S = {
    '禮':'礼','蘋':'苹','貝':'贝','殼':'壳','儲':'储','錢':'钱','幣':'币','點':'点','數':'数','據':'据',
    '遊':'游','戲':'戏','貢':'贡','贈':'赠','選':'选','擇':'择','務':'务','傳':'传','說':'说','購':'购',
    '貯':'贮','殘':'残','會':'会','員':'员','貨':'货','價':'价','優':'优','網':'网','頁':'页','訊':'讯',
    '電':'电','郵':'邮','碼':'码','寶':'宝','鑽':'钻','買':'买','賣':'卖','續':'续','費':'费','級':'级',
    '訂':'订','閱':'阅','備':'备','註':'注','冊':'册','帳':'帐','戶':'户','號':'号','聯':'联','絡':'络',
    '驗':'验','證':'证','發':'发','處':'处','爭':'争','議':'议','紀':'纪','錄':'录','憑':'凭','風':'风',
    '險':'险','騙':'骗','詐':'诈','違':'违','規':'规','權':'权','罰':'罚','餘':'余','額':'额','轉':'转',
    '匯':'汇','稅':'税','關':'关','廠':'厂','庫':'存','舊':'旧','現':'现','種':'种','類':'类','別':'别',
    '條':'条','細':'细','詳':'详','們':'们','隱':'隐','個':'个'
};
function normalize(v) {
    v = String(v == null ? '' : v).split('').map(function (c) { return T2S[c] || c; }).join('');
    v = v.toLowerCase();
    return v.replace(/[\s()（）「」$¥€£₺,，、.\-:：\/\[\]【】]/g, '');
}
function words(q) {
    return (q || '').split(/[\s,，、]+/).map(function (w) { return w.trim(); }).filter(Boolean);
}
function score(product, wds) {
    if (!wds.length) return 1;
    var name = normalize(product.name);
    var denom = normalize(product.plans.map(function (p) { return p.denom; }).join(' '));
    var cat = normalize((product.category && product.category.name) || '');
    var s = 0;
    wds.forEach(function (w) {
        var wn = normalize(w);
        if (!wn) return;
        if (name.indexOf(wn) !== -1) s += 3;
        else if (denom.indexOf(wn) !== -1) s += 2;
        else if (cat.indexOf(wn) !== -1) s += 1;
    });
    return s;
}
function highlight(text, q) {
    var wds = words(q);
    var out = esc(text);
    if (!wds.length) return out;
    var s2t = {};
    Object.keys(T2S).forEach(function (k) { s2t[T2S[k]] = k; });
    var variants = [];
    wds.forEach(function (w) { variants.push(w); variants.push(w.split('').map(function (c) { return s2t[c] || c; }).join('')); });
    variants = Array.from(new Set(variants.filter(Boolean)));
    variants.sort(function (a, b) { return b.length - a.length; });
    var parts = variants.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var re = new RegExp('(' + parts.join('|') + ')', 'iu');
    return out.replace(re, '<mark>$1</mark>');
}

var FB_MAP = [
    ['itunes','t-itunes'],['apple','t-apple'],['google','t-google'],['gp','t-google'],['steam','t-steam'],
    ['ps','t-ps'],['psn','t-ps'],['garena','t-garena'],['bitcash','t-bitcash'],['roblox','t-roblox'],
    ['mycard','t-mycard'],['funtown','t-funtown'],['lager','t-lager'],['gash','t-gash'],['razer','t-razer'],
    ['mhr','t-mhr'],['switch','t-switch'],['dmm','t-dmm'],['xbox','t-xbox'],['hok','t-hok'],
    ['dragon','t-dn'],['valorant','t-val'],['mico','t-mico'],['king','t-kingshot'],['whiteout','t-whiteout'],
    ['lord','t-lordrush'],['gta','t-gta6'],['wukong','t-wukong'],['phantom','t-phantom'],
    ['chatgpt','t-chatgpt'],['aqy','t-aqy'],['viu','t-viu']
];
function fbClass(type) {
    var t = String(type || '').toLowerCase();
    for (var i = 0; i < FB_MAP.length; i++) { if (t.indexOf(FB_MAP[i][0]) !== -1) return FB_MAP[i][1]; }
    return 't-itunes';
}

/* 資料索引 */
var categories = DB.categories || [];
var products = DB.products || [];
var news = DB.news || [];
var catById = {}, catBySlug = {};
categories.forEach(function (c) { catById[c.id] = c; catBySlug[c.slug] = c; });
products.forEach(function (p) { p.category = catById[p.category_id] || null; });
var productBySlug = {};
products.forEach(function (p) { productBySlug[p.slug] = p; });
var newsById = {};
news.forEach(function (n) { newsById[n.id] = n; });

var S = DB.settings || {};
function setting(k, d) { return S[k] != null && S[k] !== '' ? S[k] : d; }
var siteName = setting('site_name', 'UidUid');
var logoUrl = resolveSettingImg(setting('logo', '')) || 'assets/logo-wide.webp';
var qrUrl = resolveSettingImg(setting('wechat_qr', ''));
var waLink = setting('whatsapp_link', 'https://wa.me/' + setting('whatsapp', '85292099527'));
var wechat = setting('wechat', 'HOGAME');

/* ---------------- 購物車（localStorage） ---------------- */
var CART_KEY = 'uiduid_cart_v1';
function loadCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
}
function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); }
function cartCount() { return loadCart().reduce(function (a, l) { return a + l.qty; }, 0); }
function cartTotal() { return loadCart().reduce(function (a, l) { return a + l.price * l.qty; }, 0); }
function addCart(items) {
    var cart = loadCart();
    items.forEach(function (it) {
        var key = it.pid + ':' + it.planId;
        var exist = cart.find(function (l) { return l.pid === it.pid && l.planId === it.planId; });
        if (exist) exist.qty = Math.min(99, exist.qty + it.qty);
        else cart.push({ pid: it.pid, planId: it.planId, denom: it.denom, price: it.price, qty: it.qty, name: it.name, image: it.image });
    });
    saveCart(cart);
    syncBadge();
}
function setQty(pid, planId, qty) {
    var cart = loadCart();
    cart = cart.map(function (l) {
        if (l.pid === pid && l.planId === planId) l.qty = qty;
        return l;
    }).filter(function (l) { return l.qty > 0; });
    saveCart(cart); syncBadge();
}
function removeLine(pid, planId) {
    var cart = loadCart().filter(function (l) { return !(l.pid === pid && l.planId === planId); });
    saveCart(cart); syncBadge();
}
function clearCart() { saveCart([]); syncBadge(); }
function syncBadge() {
    var n = cartCount();
    [['#cartBadge', n], ['#tabBadge', n]].forEach(function (pair) {
        var el = document.querySelector(pair[0]);
        if (el) { el.textContent = pair[1]; el.style.display = pair[1] > 0 ? 'inline-flex' : 'none'; }
    });
}

/* ---------------- 路由 ---------------- */
function parseHash() {
    var raw = (location.hash || '#/').slice(1);
    if (!raw) raw = '/';
    var qi = raw.indexOf('?');
    var path = qi === -1 ? raw : raw.slice(0, qi);
    var qs = qi === -1 ? '' : raw.slice(qi + 1);
    var query = {};
    qs.split('&').forEach(function (p) {
        if (!p) return;
        var i = p.indexOf('=');
        if (i === -1) query[p] = ''; else query[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1));
    });
    var parts = path.split('/').filter(Boolean);
    return { parts: parts, query: query, path: path };
}
function go(hash) { location.hash = hash; }

function setMeta(title, desc) {
    document.title = title || siteName;
    var d = document.querySelector('meta[name="description"]');
    if (d && desc) d.setAttribute('content', desc);
}

/* ---------------- 商品卡 ---------------- */
function productCard(p, q) {
    var first = p.plans[0];
    var planCount = p.plans.length;
    var cls = p.image ? '' : fbClass(p.type);
    var initial = esc(p.name.charAt(0));
    var img = p.image ? '<img src="' + esc(resolveImg(p.image)) + '" alt="' + esc(p.name) + '" onerror="this.parentElement.classList.add(\'' + fbClass(p.type) + '\');this.remove()">' : '<span>' + initial + '</span>';
    var denom = planCount > 1 ? planCount + ' 種面額可選' : (first ? esc(first.denom) : '');
    var priceRow = first
        ? '<span class="price-now">' + money(first.price) + '</span>' + (first.old_price ? '<span class="price-old">' + money(first.old_price) + '</span>' : '')
        : '';
    var href = p.slug === 'bitcash' ? 'bitcash.html' : (p.slug === 'lager' ? 'lager.html' : (p.slug === 'last-war-survival' ? 'last-war-survival.html' : (p.slug === 'sword-of-justice' ? 'sword-of-justice.html' : (p.slug === 'petit-planet' ? 'petit-planet.html' : (p.slug === 'sangokushi-senkiban' ? 'sangokushi-senkiban.html' : (p.slug === 'sd-gundam-g-generation-eternal' ? 'sd-gundam-g-generation-eternal.html' : (p.slug === 'kaixin-dou-yifan' ? 'kaixin-dou-yifan.html' : '#/product/' + encodeURIComponent(p.slug))))))));
    return '<a href="' + href + '" class="card">' +
        '<div class="thumb ' + cls + '">' + img + '</div>' +
        '<div class="info"><div class="name">' + highlight(p.name, q) + '</div>' +
        '<div class="denom">' + denom + '</div>' +
        '<div class="price-row">' + priceRow + '</div></div></a>';
}

/* ---------------- 頁面渲染 ---------------- */
var main = document.getElementById('main');

function renderHome() {
    setMeta(setting('seo_home_title', siteName), setting('seo_home_desc', ''));
    var company = setting('company', '');
    var platforms = (DB.platforms || []).map(function (p) {
        var link = p.link || '#/products';
        link = link.replace(/^\//, '#/');
        var img = p.image ? '<img src="' + esc(resolveImg(p.image)) + '" alt="' + esc(p.name) + '" onerror="this.remove()">' : '';
        return '<a class="plat" href="' + esc(link) + '"><div class="plat-icon">' + img + '</div><div class="plat-name">' + esc(p.name) + '</div></a>';
    }).join('');

    var banners = (DB.banners || []).map(function (b, i) {
        return '<div class="slide ' + (i === 0 ? 'on' : '') + '"><img src="' + esc(resolveImg(b.image)) + '" alt="UidUid 推廣橫幅"></div>';
    }).join('');
    var dots = (DB.banners || []).map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('');
    var bannerSec = (DB.banners || []).length
        ? '<section class="banner-car"><div class="slides" id="bannerSlides">' + banners + '</div><div class="dots" id="bannerDots">' + dots + '</div></section>' : '';

    var chunks = [];
    for (var i = 0; i < products.length; i += 5) chunks.push(products.slice(i, i + 5));
    var scrollPages = chunks.map(function (ch) {
        return '<div class="page">' + ch.map(function (p) { return productCard(p, ''); }).join('') + '</div>';
    }).join('');
    var homeDots = chunks.length > 1 ? '<div class="page-dots" id="homeDots">' + chunks.map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '';
    var recSec = products.length ? '<section class="section"><div class="sec-head"><div class="sec-title">新品推薦 <span class="tag">NEW</span></div><a class="sec-more" href="#/products">全部(' + products.length + ')〉</a></div><div class="h-scroll" id="homeScroll">' + scrollPages + '</div>' + homeDots + '</section>' : '';

    var newsGrid = news.map(function (n, i) {
        var cover = n.image ? '<img src="' + esc(resolveImg(n.image)) + '" alt="' + esc(n.title) + '" onerror="this.remove()">' : '<img src="assets/news-' + ((i % 2) + 1) + '.webp" alt="' + esc(n.title) + '" onerror="this.remove()">';
        return '<a href="#/news/' + n.id + '" class="news ' + (i >= 4 ? 'news-extra' : '') + '"><div class="cover">' + cover + '</div><div class="body"><div class="n-title">' + esc(n.title) + '</div><div class="meta"><span class="pill">公告</span><span>' + esc(n.published_at || '—') + '</span></div></div></a>';
    }).join('');
    var newsSec = news.length ? '<section class="section"><div class="sec-head"><div class="sec-title">公告與資訊</div><a class="sec-more" href="#/news">全部〉</a></div><div class="news-grid" id="newsGrid">' + newsGrid + '</div>' + (news.length > 4 ? '<button type="button" class="news-more" id="newsMore">更多</button>' : '') + '</section>' : '';

    main.innerHTML =
        '<section class="search-sec">' +
            '<div class="search-tag-row"><span class="badge-green">7x24小時</span><span class="tag-store">課金商店</span><span class="tag-company">' + esc(company) + '</span></div>' +
            '<form class="search-box" id="homeSearch"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#98a2b3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input type="text" id="homeSearchInput" placeholder="搜索遊戲、點卡、平台…" inputmode="search" enterkeyhint="search" autocomplete="off">' +
            '<button type="button" class="search-clear" id="searchClear" aria-label="清除">×</button></form>' +
        '</section>' +
        '<section class="platforms">' + platforms + '</section>' +
        bannerSec + recSec + newsSec +
        '<section class="section">' +
            '<div class="feature"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg></div><div><div class="feat-t">100% 交易安全</div><div class="feat-d">人工核對，訂單全程可追溯</div></div></div>' +
            '<div class="feature"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/><path d="M9 11h6M9 14h4"/></svg></div><div><div class="feat-t">24/7 客戶服務</div><div class="feat-d">WhatsApp / WeChat(微信) 隨時為你解答</div></div></div>' +
            '<div class="feature"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg></div><div><div class="feat-t">即買即發</div><div class="feat-d">付款後盡快交付帳密或儲值</div></div></div>' +
        '</section>' +
        '<section class="section"><div class="sec-head"><div class="sec-title">付款方式</div></div><div class="pay-grid">' +
            '<div class="pay-card"><div class="p-ico"><img src="assets/pay-fps.webp" alt="轉數快 FPS" onerror="this.remove()"></div><div class="p-name">轉數快 FPS</div></div>' +
            '<div class="pay-card"><div class="p-ico"><img src="assets/pay-wechat.webp" alt="WeChat Pay" onerror="this.remove()"></div><div class="p-name">WeChat Pay</div></div>' +
            '<div class="pay-card"><div class="p-ico"><img src="assets/pay-alipay.webp" alt="AlipayHK" onerror="this.remove()"></div><div class="p-name">AlipayHK</div></div>' +
            '<div class="pay-card"><div class="p-ico"><img src="assets/pay-boc.webp" alt="澳門中銀" onerror="this.remove()"></div><div class="p-name">澳門中銀</div></div>' +
        '</div></section>';

    bindHomeInteractions();
}

function renderList(query) {
    var q = (query.q || '').trim();
    var catSlug = query.category || '';
    var activeCat = catBySlug[catSlug] || null;
    var catName = activeCat ? activeCat.name : '全部商品';
    setMeta(catName + setting('seo_products_title_suffix', ' · UidUid 點卡商店'),
        setting('seo_products_desc', '').replace('{name}', catName));

    var list = products.slice();
    if (catSlug) list = list.filter(function (p) { return p.category && p.category.slug === catSlug; });
    if (q) {
        var wds = words(q);
        list = list.map(function (p) { return { p: p, s: score(p, wds) }; })
            .filter(function (x) { return x.s > 0; })
            .sort(function (a, b) { return b.s - a.s || a.p.sort_order - b.p.sort_order; })
            .map(function (x) { return x.p; });
    }

    var tabs = '<a href="#/products' + (q ? '?q=' + encodeURIComponent(q) : '') + '" class="tab ' + (catSlug === '' ? 'on' : '') + '">全部</a>' +
        categories.map(function (c) {
            var href = '#/products?category=' + encodeURIComponent(c.slug) + (q ? '&q=' + encodeURIComponent(q) : '');
            return '<a href="' + href + '" class="tab ' + (catSlug === c.slug ? 'on' : '') + '">' + esc(c.name) + '</a>';
        }).join('');

    var grid = list.length
        ? '<div class="all-grid">' + list.map(function (p) { return productCard(p, q); }).join('') + '</div>'
        : '<div class="all-empty">沒有符合的商品，換個關鍵字或分類試試。</div>';

    main.innerHTML =
        '<div class="all-sticky"><div class="all-nav">' +
            '<a class="back" href="#/" aria-label="返回">‹</a><h2>' + esc(catName) + '</h2>' +
            '<form class="nav-search" id="listSearch">' +
                (catSlug ? '<input type="hidden" name="category" value="' + esc(catSlug) + '">' : '') +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#98a2b3" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
                '<input type="text" name="q" value="' + esc(q) + '" placeholder="搜索…" inputmode="search" enterkeyhint="search" autocomplete="off" id="listSearchInput">' +
            '</form></div>' +
            '<div class="all-tabs">' + tabs + '</div></div>' + grid;

    var inp = document.getElementById('listSearchInput');
    if (inp && query.focus) {
        inp.scrollIntoView({ block: 'center' });
        try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
    }
    document.getElementById('listSearch').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = inp.value.trim();
        var href = '#/products' + (catSlug ? '?category=' + encodeURIComponent(catSlug) : '');
        if (v) href += (catSlug ? '&' : '?') + 'q=' + encodeURIComponent(v);
        go(href);
    });
}

function renderDetail(slug) {
    var p = productBySlug[slug];
    if (!p) return render404();
    var minPrice = p.plans.length ? Math.min.apply(null, p.plans.map(function (x) { return Number(x.price); })) : null;
    setMeta(p.seo_title || (p.name + ' · ' + siteName), p.seo_description || p.name + ' · ' + siteName);

    var heroCls = p.image ? '' : fbClass(p.type);
    var heroImg = p.image ? '<img src="' + esc(resolveImg(p.image)) + '" alt="' + esc(p.name) + '" onerror="this.parentElement.classList.add(\'' + fbClass(p.type) + '\');this.remove()">' : '<span>' + esc(p.name.charAt(0)) + '</span>';

    var planGrid = p.plans.map(function (pl, i) {
        var old = pl.old_price ? '<s style="color:#c3cad8;font-weight:400;margin-left:4px;">' + money(pl.old_price) + '</s>' : '';
        return '<div class="plan-card ' + (i === 0 ? 'on' : '') + '" data-plan-id="' + esc(pl.denom) + '" data-price="' + esc(pl.price) + '" data-denom="' + esc(pl.denom) + '">' +
            '<span class="pc-denom">' + esc(pl.denom) + '</span><span class="pc-price">' + money(pl.price) + old +
            '<span class="sel-check" style="position:absolute;top:8px;right:8px;color:#16b364;display:none;">✓</span></span></div>';
    }).join('');

    function fold(label, body) {
        if (!body) return '';
        return '<div class="fold-card"><div class="fold-head"><div class="section-label">' + label + '</div><button type="button" class="fold-toggle" hidden>更多</button></div><div class="fold-body"><div class="fold-inner">' + esc(body).replace(/\n/g, '<br>') + '</div></div></div>';
    }
    var notice = p.notice
        ? esc(p.notice).replace(/\n/g, '<br>')
        : '<ul class="warn-list"><li>本商品為虛擬數位商品，一經交付不設退款及更換。</li><li>購買前請確認帳號、地區與平台是否正確。</li><li>發卡後請盡快領取並核對卡密或儲值資訊。</li><li>如遇訂單異常，請保留訂單編號並聯絡客服處理。</li><li>因個人填寫錯誤導致無法使用，本平台不負擔責任。</li></ul>';

    var related = products.filter(function (r) { return r.category_id === p.category_id && r.id !== p.id; }).slice(0, 4);
    var relSec = related.length ? '<section class="section"><div class="sec-head"><div class="sec-title">相關商品</div></div><div class="all-grid" style="padding:12px 14px;">' + related.map(function (r) { return productCard(r, ''); }).join('') + '</div></section>' : '';

    main.innerHTML =
        '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/products" aria-label="返回">‹</a><h2>商品詳情</h2></div></div>' +
        '<div class="detail-hero"><div class="thumb-lg ' + heroCls + '">' + heroImg + '</div></div>' +
        '<div class="detail-info"><h2>' + esc(p.name) + '</h2>' +
        '<div class="detail-refund-tag"><svg class="warn-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>虛擬商品，一經交付不設退款及更換</div>' +
        (minPrice !== null ? '<div class="detail-price"><span class="price-now">' + money(minPrice) + '</span></div>' : '') +
        '</div>' +
        '<form id="buyForm"><div class="detail-section"><div class="section-label">選擇面額</div><div class="plan-grid" id="planList">' + planGrid + '</div></div>' +
        fold('商品介紹', p.description) + fold('使用指南', p.guide) +
        '<div class="fold-card"><div class="fold-head"><div class="section-label">購買須知</div><button type="button" class="fold-toggle" hidden>更多</button></div><div class="fold-body"><div class="fold-inner">' + notice + '</div></div></div>' +
        '<div class="detail-bar"><div class="bar-pills" id="barPills"></div><div class="bar-bottom"><div class="bar-info">' +
        '<div class="bar-total-label">已選 <b id="kindsLabel">0</b> 種 · 共 <b id="qtyLabel">0</b> 件</div><div class="bar-total-price" id="totalPrice">HK$0</div></div>' +
        '<div class="bar-qty"><button type="button" class="qty-btn" id="qtyMinus" aria-label="減少">−</button><span class="qty-num" id="qtyNum">0</span><button type="button" class="qty-btn plus" id="qtyPlus" aria-label="增加">＋</button></div>' +
        '<button type="submit" class="btn btn-buy" id="btnAddCart" disabled>加入購物車</button></div></div></form>' +
        '<div style="height:130px;"></div>' + relSec;

    bindDetail(p);
    bindFold();
}

function renderNewsList() {
    setMeta(setting('seo_news_title', '最新公告'), setting('seo_news_desc', ''));
    var list = news.map(function (n, i) {
        var cover = n.image ? '<div class="cover"><img src="' + esc(resolveImg(n.image)) + '" alt="' + esc(n.title) + '" onerror="this.remove()"></div>' : '';
        var body = esc(n.body || '').replace(/\s+/g, ' ').slice(0, 80);
        return '<a href="#/news/' + n.id + '" class="news-card ' + (i >= 4 ? 'news-extra' : '') + '">' + cover +
            '<div class="news-date">' + esc(n.published_at || '') + '</div><div class="news-title">' + esc(n.title) + '</div><div class="news-body">' + body + '</div></a>';
    }).join('');
    main.innerHTML =
        '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/" aria-label="返回">‹</a><h2>公告與資訊</h2></div></div>' +
        '<div class="news-list" id="newsList">' + (list || '<div class="empty">目前沒有公告。</div>') + '</div>' +
        (news.length > 4 ? '<button type="button" class="news-more" id="newsMore">更多</button>' : '');
    var more = document.getElementById('newsMore');
    if (more) more.addEventListener('click', function () {
        Array.prototype.slice.call(document.querySelectorAll('.news-extra')).slice(0, 4).forEach(function (el) { el.classList.remove('news-extra'); });
        if (!document.querySelector('.news-extra')) more.style.display = 'none';
    });
}

function renderNewsShow(id) {
    var n = newsById[id];
    if (!n) return render404();
    setMeta(n.title + ' · ' + siteName, n.seo_description || esc(n.body).slice(0, 160));
    var cover = n.image ? '<img src="' + esc(resolveImg(n.image)) + '" alt="' + esc(n.title) + '" style="object-fit:cover;border-radius:14px;" onerror="this.remove()">' : '<img src="assets/news-1.webp" alt="' + esc(n.title) + '" style="object-fit:cover;border-radius:14px;" onerror="this.remove()">';
    main.innerHTML =
        '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/news" aria-label="返回">‹</a><h2>公告</h2></div></div>' +
        '<div class="nd-body"><div class="nd-date">' + esc(n.published_at || '') + '</div><h1 class="nd-title">' + esc(n.title) + '</h1>' +
        '<div class="nd-cover ph">' + cover + '</div><div class="nd-content">' + linkify(n.body).replace(/\n/g, '<br>') + '</div></div>';
}

function renderContact() {
    setMeta(setting('seo_contact_title', '聯絡客服'), setting('seo_contact_desc', ''));
    var qr = qrUrl ? '<div class="contact-qr"><img src="' + esc(qrUrl) + '" alt="WeChat(微信)客服二維碼" loading="lazy"><p>長按識別，添加客服微信（' + esc(wechat) + '）</p></div>' : '';
    main.innerHTML =
        '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/" aria-label="返回">‹</a><h2>聯絡客服</h2></div></div>' +
        '<div class="section"><div class="contact-card">' +
            '<div class="contact-row"><span class="c-label">WhatsApp</span><span class="c-val">+852 ' + esc(setting('whatsapp', '')) + '</span><a href="' + esc(waLink) + '" target="_blank" rel="noopener" class="c-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.1-4.7-4-4.9-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.4.7-.4h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.4 1.8 2.3 1.3 1.2 2.4 1.6 2.7 1.7.3.1.5.1.7-.1l1-1.2c.2-.3.5-.2.7-.1l2 1c.3.1.5.2.6.4 0 .2 0 .7-.3 1.2Z"/></svg>聯絡</a></div>' +
            '<div class="contact-row"><span class="c-label">WeChat(微信)號</span><span class="c-val">' + esc(wechat) + '</span><button type="button" class="c-btn" id="copyWx"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span>複製</span></button></div>' +
            qr +
            '<div class="contact-row"><span class="c-label">電郵</span><span class="c-val">' + esc(setting('email', '')) + '</span><a href="mailto:' + esc(setting('email', '')) + '" class="c-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>寫郵件</a></div>' +
            '<div class="contact-row"><span class="c-label">營運公司</span><span class="c-val">' + esc(setting('company', '')) + '</span></div>' +
        '</div>' +
        '<div class="social-title">社交平台</div><div class="social-row">' +
            '<a class="social-a fb" href="https://www.facebook.com/hogame.hk" target="_blank" rel="noopener nofollow" aria-label="Facebook"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8v3h2.5v7h3Z"/></svg></a>' +
            '<a class="social-a yt" href="https://www.facebook.com/hogame.hk" target="_blank" rel="noopener nofollow" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.7 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.2.3-2.6.3-3.8s0-2.6-.3-3.8ZM10 15V9l5.2 3L10 15Z"/></svg></a>' +
            '<a class="social-a x" href="https://www.facebook.com/hogame.hk" target="_blank" rel="noopener nofollow" aria-label="X"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.3L5.5 21h-3l7-8.1L2 3h6.3l4.3 5.7L17.8 3Zm-1.1 16.1h1.7L7.6 4.8H5.8l10.9 14.3Z"/></svg></a>' +
            '<a class="social-a ig" href="https://www.facebook.com/hogame.hk" target="_blank" rel="noopener nofollow" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" stroke="none"/></svg></a>' +
        '</div></div>';
    var copy = document.getElementById('copyWx');
    if (copy) copy.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(wechat);
        var sp = copy.querySelector('span'); if (sp) { sp.textContent = '已複製'; setTimeout(function () { sp.textContent = '複製'; }, 1200); }
    });
}

/* ---------------- 固定頁 ---------------- */
var FAQ_GROUPS = [
    { title: '一、交易前', items: [
        ['需要註冊帳戶嗎？', '不需要。UIDUID 不要求註冊。你只需透過官方 WeChat 或 WhatsApp 與我們聯絡，確認商品、面額、數量、價格及接收帳戶資訊，完成付款後我們便會安排交付。'],
        ['如何下單？', '請透過官方渠道聯絡我們，提供你想購買的商品、面額、數量及接收帳戶資料。我們會確認價格及交易細節，並在確認後發送付款帳戶資訊。你付款後，我們會安排發送點數代碼或直充。'],
        ['你們賣的是什麼？', '我們提供遊戲點數、平台充值碼、禮品碼、兌換碼及直充服務。數碼商品並非現金、電子貨幣、存款或可自由轉讓的投資工具，只可在對應平台、帳戶、地區及規則允許的範圍內使用。'],
        ['價格為何有時會變？', '數碼商品價格可能隨市場、供應及平台規則變動。最終價格以你付款前我們在聊天中確認的報價為準。'],
        ['可以批量購買或做代理嗎？', '可以查詢，但需另行與我們確認數量、價格、交付方式及合作條件。未經我們書面同意，任何人不得以 UIDUID 名義轉售、代理或作出承諾。']
    ]},
    { title: '二、付款與交付', items: [
        ['有哪些付款方式？', '付款方式及付款帳戶以我們在官方聊天中提供的資訊為準。請只向我們官方渠道發送的付款帳戶付款，切勿向冒充帳號或第三方提供的帳戶付款。'],
        ['付款後多久會收到？', '我們會在確認收到款項並完成合理審核後盡快安排交付。具體時間視商品類型、平台狀況及審核情況而定，以聊天中確認的資訊為準。'],
        ['點數代碼如何發送？', '一般會透過你與我們溝通的原渠道發送代碼，或按你提供的遊戲 UID、區服及帳戶資料完成直充，並發送交付確認。請勿將代碼轉發、公開或交由他人使用。'],
        ['直充需要提供什麼？', '請提供正確的遊戲名稱、平台、帳戶／UID、伺服器、區服、角色名稱及商品面額等資料。資料錯誤可能導致充值錯誤或無法使用，相關損失由客戶自行承擔。'],
        ['如何確認已交付？', '代碼類商品會發送代碼；直充會發送交付確認。請在收到後立即核驗，並在收到後 2 小時內透過原溝通渠道向我們提出異常。逾期未提出，視為交付無誤，但法律另有強制規定的除外。']
    ]},
    { title: '三、售後與退款', items: [
        ['收到代碼後發現無效怎麼辦？', '請在收到後 2 小時內透過原溝通渠道聯絡我們，並提供訂單資訊、代碼及相關截圖。我們會按聊天記錄、付款記錄及交付記錄核實。如經核實確有錯誤或無效，且非因你提供資訊錯誤或自身原因所致，我們會按情況安排補發或退款。'],
        ['可以退款嗎？', '數碼商品一經交付，原則上不設退款。有限例外包括：付款後未收到任何商品或交付確認；經核實交付確有錯誤或無效且非因客戶原因；或我們取消訂單且無法交付。具體以服務與交易條款為準。'],
        ['哪些情況不退款？', '包括但不限於：你提供的帳戶、UID、伺服器、區服、平台、地區或商品類型有誤；代碼已被查看、複製、轉發或使用；因遊戲內結果、抽獎結果、帳戶問題或平台封禁不滿意；購買後改變主意、重複購買或誤購；遭遇第三方詐騙並將代碼轉發他人；商品已按你確認的資訊完成直充。'],
        ['付款後一直未收到怎麼辦？', '請先透過原溝通渠道聯絡我們，並提供付款記錄及訂單資訊。我們會核實付款及交付記錄。如確認未交付且符合退款或補發條件，會按情況處理。'],
        ['可以開發票或收據嗎？', '如有需要，請在交易前或交易後透過 cs@uiduid.com 提出，我們會按實際情況及適用法律提供交易記錄或收據。']
    ]},
    { title: '四、安全與合規', items: [
        ['如何避免冒充帳號？', '請只透過 uiduid.store 公佈的官方渠道交易：WeChat：HOGAME；WhatsApp：+852 9209 9527；電郵：cs@uiduid.com。我們不會要求你提供聊天平台密碼、支付密碼或一次性驗證碼。如遇可疑帳號、連結或付款指令，請先透過官方渠道向我們核實。'],
        ['為什麼不能惡意拒付？', '如你已收到有效數碼商品或代碼，不得以「未收到商品」「商品不符」等不實理由向銀行或支付機構發起拒付。此類行為可能構成欺詐，我們會保留聊天記錄、付款記錄及交付記錄進行抗辯，並視情況向支付機構、平台或執法機構報告。'],
        ['你們如何處理我的個人資料？', '我們會為履行訂單、售後、反欺詐、爭議解決及合規目的收集及保存必要資料，不會出售你的個人資料。詳情請參閱私隱政策，或電郵 cs@uiduid.com 查詢。'],
        ['你們是遊戲公司或金融機構嗎？', '不是。UIDUID 由 HOGAME ONLINE ENTERTAINMENT LIMITED（火龍在線有限公司）營運，提供數碼商品查詢、收款及交付服務，與相關遊戲平台及品牌無隸屬或背書關係，亦不提供金融、投資、匯兌或支付服務。'],
        ['交易前還需要注意什麼？', '請先閱讀並確認服務與交易條款；核對商品、價格及接收帳戶資訊；只使用官方付款渠道；並保留聊天記錄及付款記錄，以便日後核驗。']
    ]}
];

function renderFaq() {
    setMeta(setting('seo_faq_title', '常見問題'), setting('seo_faq_desc', ''));
    var groups = FAQ_GROUPS.map(function (g) {
        var items = g.items.map(function (it) {
            return '<details class="faq-card"><summary class="faq-q">' + esc(it[0]) + '</summary><div class="faq-a">' + esc(it[1]) + '</div></details>';
        }).join('');
        return '<div class="faq-group"><h3 class="faq-group-title">' + esc(g.title) + '</h3>' + items + '</div>';
    }).join('');
    main.innerHTML = '<section class="section"><div class="section-head"><div class="section-title">常見問題</div></div>' + groups + '</section>';
}

function staticPage(title, seoKeyTitle, seoKeyDesc, body) {
    setMeta(setting(seoKeyTitle, title), setting(seoKeyDesc, ''));
    main.innerHTML = '<section class="section"><div class="section-head"><div class="section-title">' + title + '</div></div><div class="static-body">' + body + '</div></section>';
}

var ABOUT_BODY =
    '<p>UIDUID 是 HOGAME ONLINE ENTERTAINMENT LIMITED（火龍在線有限公司）旗下的數碼商品服務品牌，營運網站 uiduid.store。我們專注為客戶提供遊戲點數、平台充值碼、禮品碼及直充服務，讓客戶以更簡單、更直接的方式取得所需數碼商品。</p>' +
    '<p>我們相信，好的交易體驗不需要複雜。你不需要註冊帳戶，也不需要填寫冗長表格。透過官方 WeChat 或 WhatsApp，我們的專人會與你確認商品、面額、數量、價格及接收帳戶資訊；你完成付款後，我們會發送點數代碼，或按你提供的遊戲 UID、區服及帳戶資料安排直充。每一步都在聊天中確認，每一次交付都有記錄可查。</p>' +
    '<h3>我們提供的服務包括</h3><p>一、遊戲點數及平台充值碼；</p><p>二、禮品碼、兌換碼；</p><p>三、按客戶提供的遊戲 UID、區服或帳戶資料安排直充；</p><p>四、交易前查詢、報價，以及交易後的售後核驗。</p><p>具體商品、面額、適用地區及價格，以我們在聊天中確認的資訊為準。</p>' +
    '<p>我們重視清晰，也重視信任。付款前，我們會與你核對交易細節；交付時，我們會發送代碼或交付確認，方便你即時核驗。如你對交付有任何疑問，歡迎透過原溝通渠道聯絡我們。我們會按聊天記錄、付款記錄及交付記錄核實，並在合理範圍內盡快處理。</p>' +
    '<p>UIDUID 不是遊戲開發商、平台營運商、銀行、支付機構或金融機構，與相關遊戲平台及品牌並無隸屬或背書關係，除非另有明確說明。我們提供的是數碼商品查詢、收款及交付服務，不提供金融、投資、匯兌或支付服務。數碼商品並非現金、電子貨幣、存款或可自由轉讓的投資工具，僅可在對應平台、帳戶、地區及規則允許的範圍內使用。</p>' +
    '<h3>為保障雙方，請留意以下事項</h3><p>一、請僅透過 uiduid.store 公佈的官方 WeChat、WhatsApp 或電郵與我們交易；</p><p>二、我們不會要求你提供聊天平台密碼、支付密碼或一次性驗證碼；</p><p>三、付款前請自行核對遊戲帳戶、UID、伺服器、區服、平台、面額及地區限制；</p><p>四、數碼商品一經交付，原則上不設退款，具體退款及不可退款情形以服務與交易條款為準；</p><p>五、如遇冒充 UIDUID 的帳號、連結或付款指令，請先透過官方渠道向我們核實。</p>' +
    '<p>我們會按適用法律及合理程序處理交易記錄及個人資料，並保留必要記錄用於訂單履行、售後、爭議解決、反欺詐及合規審查。個人資料處理方式可參閱私隱政策，或電郵 cs@uiduid.com 查詢。</p>' +
    '<h3>官方聯絡方式</h3><p>網站：uiduid.store</p><p>公司：HOGAME ONLINE ENTERTAINMENT LIMITED（火龍在線有限公司）</p><p>WeChat：HOGAME</p><p>WhatsApp：+852 9209 9527</p><p>電子郵箱：cs@uiduid.com</p>' +
    '<p>無論你是第一次查詢，還是再次回來下單，我們都希望 UIDUID 帶給你的，是一份簡單、清楚、可以信賴的交易體驗。歡迎透過以上官方渠道聯絡我們；交易前，也請先閱讀並確認服務與交易條款。</p>';

var POLICY_BODY =
    '<p>本網站 uiduid.store 由香港 HOGAME ONLINE ENTERTAINMENT LIMITED 營運，本政策遵循香港《個人資料（私隱）條例》，說明個人資料的收集、使用與保護規則。</p>' +
    '<h3>1. 適用範圍</h3><p>本政策適用於用戶瀏覽網站、客服諮詢、下單交易及售後處理等資料處理環節；本網站無需註冊帳號。</p><p>第三方聊天、支付及遊戲平台有其自身私隱規則，本政策不約束第三方的資料處理。</p>' +
    '<h3>2. 會收集哪些資料</h3><p>1. 聯絡資訊：WeChat(微信)、WhatsApp、電郵等自願填寫的聯繫方式。</p><p>2. 交易訂單資料：購買記錄、付款憑證、退款爭議記錄。</p><p>3. 交付資訊：遊戲 UID、伺服器、角色等用於充值發貨的資訊。</p><p>4. 溝通記錄：與客服的對話、截圖等。</p><p>5. 技術日誌：IP、瀏覽器、設備及訪問記錄。</p><p>6. 反欺詐核驗資料，用於防洗錢、盜刷。</p><p>本站不會主動索取身份證、完整銀行卡、密碼等敏感資訊，用戶亦切勿主動發送。</p>' +
    '<h3>3. 資料用途</h3><p>資料主要用於：處理訂單、發貨交付、客服售後與退款；防詐騙與違規調查；留存交易憑證；遵從法律監管；優化網站服務；保障各方合法權益。</p><p>部分資料為交易所必需，不提供將無法完成訂單；用戶可撤回同意，但可能影響相關服務。</p>' +
    '<h3>4. 資料分享與跨境</h3><p>本站不會出售你的個人資料。</p><p>僅在必要時向支付商、遊戲供應商、律師及執法機構等披露資訊。</p><p>互聯網環境下數據可能跨境存儲，本站會採取合理手段保障數據安全。</p>' +
    '<h3>5. 資料保留與安全</h3><p>本站只在交易及法律要求的必要時限內保存記錄，無用後銷毀或匿名化。</p><p>採取技術手段防範數據泄露，但網絡傳輸無法做到絕對安全；若發生泄露，會依法處理並通知。</p>' +
    '<h3>6. 用戶權利</h3><p>用戶有權查閱、更正自己留存的個人資料，可透過郵箱 cs@uiduid.com 申請，核實身份後處理，可依規定收取手續費。</p><p>本站不會擅自進行直接促銷；後續若要推廣，會單獨取得你的同意。</p>' +
    '<h3>7. Cookie 與第三方鏈接</h3><p>網站使用 Cookie 維持基本功能，瀏覽器可手動關閉；網站內第三方鏈接不受我方管控，需自行閱讀對方私隱規則。</p>' +
    '<h3>8. 未成年人</h3><p>服務面向滿 18 歲用戶；未滿 18 歲需在監護人同意下方可使用。若誤收集到未成年人資料，會做刪除處理。</p>' +
    '<h3>9. 更新與聯繫</h3><p>政策更新會於網站公示，發布即生效。</p><p>如有查詢或投訴，可透過 WeChat(微信)、WhatsApp 或郵箱 cs@uiduid.com 聯繫；亦可向香港私隱專員公署投訴。本政策以中文版本為準。</p>';

var TERMS_BODY =
    '<p>網站：uiduid.store</p><p>營運方：HOGAME ONLINE ENTERTAINMENT LIMITED（火龍在線有限公司）（下稱「UIDUID」、「我們」或「我方」）</p><p class="updated">最後更新：2026 年 12 月 9 日</p>' +
    '<h3>1. 適用範圍與條款接受</h3><p>1.1 本條款適用於閣下透過 uiduid.store 展示的資訊，以及透過 WeChat、WhatsApp 或其他我方指定溝通渠道與我們溝通、下單並購買數碼點數、充值碼、遊戲點卡或直充服務（合稱「數碼商品」）的全部交易。</p><p>1.2 我方網站不要求註冊帳戶。閣下透過聊天工具與我們確認商品、價格、數量、接收帳戶等資訊，並完成付款，即表示閣下已閱讀、理解並同意本條款及聊天記錄中確認的交易細節。</p><p>1.3 如閣下不同意本條款，請在付款前明確提出並停止交易。閣下完成付款後，即視為接受本條款。</p><p>1.4 閣下聲明閣下已年滿 18 歲，或已達到閣下所在司法管轄區訂立合同的法定年齡，並有權進行相關交易。如閣下為未成年人，應在監護人同意及陪同下交易。</p>' +
    '<h3>2. 服務說明</h3><p>2.1 UIDUID 提供數碼商品的查詢、報價、收款與交付服務。數碼商品可能包括遊戲點數、平台充值碼、禮品碼、直充服務或其他虛擬權益，具體以聊天中確認的商品描述為準。</p><p>2.2 數碼商品並非現金、電子貨幣、存款、金融資產或可自由轉讓的投資工具，僅可在對應平台、帳戶、地區及規則允許的範圍內使用。我方不提供金融、投資、匯兌或支付服務。</p><p>2.3 商品可用性、面額、區域限制、兌換期限及使用規則以對應平台／發行方規則為準。我方在聊天中提供的商品說明不構成對第三方平台規則的替代。</p>' +
    '<h3>3. 溝通渠道與訂單成立</h3><p>3.1 閣下可透過 WeChat、WhatsApp 或我方指定的其他渠道與我們溝通。請僅透過 uiduid.store 公佈的官方聯絡方式，或我方在官方聊天中確認的帳號進行交易。</p><p>3.2 訂單於下列條件全部滿足時成立：</p><p>（1）閣下透過聊天確認商品名稱、面額、數量、價格及接收帳戶／UID／區服等資訊；</p><p>（2）我方明確表示接受訂單並發送付款帳戶資訊；</p><p>（3）我方實際收到款項，且經合理審核無異常。</p><p>3.3 我方發送付款帳戶資訊不構成對未確認商品的要約。價格可能隨市場變動，以閣下付款前我方在聊天中確認的報價為準。</p><p>3.4 我方有權在合理懷疑交易存在欺詐、盜用支付工具、洗錢、錯誤標價、商品不可用或其他違法／違規情形時，拒絕、暫停或取消訂單。若款項已收到，我方將按合理方式退回已收款項（扣除已實際發生的第三方費用，如適用）。</p><p>3.5 付款帳戶僅以我方官方聊天渠道發送的為準。請警惕冒充 UIDUID 的帳號、連結或付款指令。因閣下向非官方帳戶付款造成的損失，我方不承擔責任。</p>' +
    '<h3>4. 價格、付款與費用</h3><p>4.1 閣下應按我方在聊天中確認的金額和付款方式付款。付款帳戶名稱、幣種及到帳要求以我方發送的資訊為準。</p><p>4.2 閣下應確保付款帳戶為閣下本人合法有權使用的帳戶。因付款帳戶問題、銀行／支付機構風控、退款、拒付或跨境費用產生的責任和費用，由閣下承擔；因我方原因產生的除外。</p><p>4.3 如付款幣種、到帳金額與訂單不符，或我方收到可疑付款，我方有權暫緩交付並要求閣下補充說明或補足差額。</p>' +
    '<h3>5. 交付與驗收</h3><p>5.1 數碼商品的交付方式包括：</p><p>（1）我方透過聊天工具向閣下發送點數代碼、充值碼或兌換碼；</p><p>（2）閣下提供接收帳戶、UID、區服等資訊，我方按該資訊完成直充，並向閣下發送交付確認；</p><p>（3）雙方在聊天中確認的其他方式。</p><p>5.2 交付以我方發出代碼、完成直充或發出交付確認資訊時視為完成。閣下應在收到後立即核驗，並在收到後 2 小時內透過原溝通渠道向我們提出異常。逾期未提出的，視為交付無誤，但法律另有強制規定的除外。</p><p>5.3 閣下有義務在付款前自行核對所有接收資訊，包括但不限於遊戲帳戶、UID、伺服器、區服、平台、商品面額、地區限制及兌換條件。因閣下提供資訊錯誤導致的充值錯誤、無法使用或損失，由閣下自行承擔。</p><p>5.4 代碼類商品一經發送，請勿轉發、公開或交由他人使用。因閣下洩露、轉發或被第三方騙取代碼造成的損失，我方不承擔責任。</p>' +
    '<h3>6. 退款與不可退款情形</h3><p>6.1 鑑於數碼商品一經交付即不可撤回，除本條款明確允許的情形外，已交付訂單原則上不設退款。</p><p>6.2 以下情形不退款：</p><p>（1）閣下提供的接收帳戶、UID、伺服器、區服、平台、地區或商品類型有誤，導致點數充入錯誤帳戶或無法使用；</p><p>（2）點數代碼、充值碼或兌換碼已被閣下查看、複製、轉發或使用（即使尚未兌換）；</p><p>（3）閣下因遊戲內結果、抽獎結果、帳戶問題、平台封禁或第三方規則變化而不滿意；</p><p>（4）閣下購買後改變主意、重複購買或誤購；</p><p>（5）閣下遭遇第三方詐騙並將代碼轉發給他人；</p><p>（6）商品已按閣下確認的資訊完成直充。</p><p>6.3 可申請退款或補發的有限情形包括：</p><p>（1）閣下付款後未收到任何數碼商品或交付確認；</p><p>（2）經我方合理核驗，交付的代碼／點數確有錯誤或無效，且非因閣下提供資訊錯誤或閣下自身原因所致；</p><p>（3）我方取消訂單且無法交付。</p><p>退款或補發須經我方核驗聊天記錄、付款記錄及交付記錄後決定。我方保留合理審核權；符合退款條件的，將按原付款路徑或雙方合理同意的方式處理。</p><p>6.4 退款處理時間受銀行、支付機構及跨境結算影響，我方不承諾具體到帳時間。</p>' +
    '<h3>7. 禁止惡意拒付與欺詐</h3><p>7.1 閣下明確同意：不得在已收到有效數碼商品或代碼後，以「未收到商品」「商品不符」等不實理由向銀行、支付機構發起拒付（chargeback）、爭議或撤銷付款。</p><p>7.2 如發生拒付或爭議，我方有權保留並提交聊天記錄、報價確認、付款記錄、代碼發送記錄、直充記錄及交付確認等證據進行抗辯。經核實屬於惡意拒付或欺詐的，我方有權拒絕後續交易，並視情況向支付機構、平台或執法機構報告。</p><p>7.3 閣下理解並同意，在無網站註冊帳戶的社交渠道交易中，聊天記錄中的商品確認、付款確認及交付記錄將作為交易授權和履行的重要證據。</p>' +
    '<h3>8. 用戶義務與禁止行為</h3><p>8.1 閣下應提供真實、準確、合法的資訊，並保證閣下對用於接收數碼商品的帳戶／平台擁有合法使用權。</p><p>8.2 閣下不得利用 UIDUID 從事任何違法、欺詐、洗錢、盜用支付工具、侵犯他人權益或違反第三方平台規則的行為。</p><p>8.3 閣下不得對 UIDUID 網站、聊天系統、支付流程進行攻擊、干擾、逆向工程或試圖繞過安全措施。</p><p>8.4 未經我方書面同意，閣下不得以 UIDUID 名義進行轉售、代理、招商或作出任何承諾。</p>' +
    '<h3>9. 反欺詐與合規審查</h3><p>9.1 我方保留基於合理懷疑對交易進行合規審查的權利，包括要求閣下說明付款來源、提供必要證明或暫緩交付。</p><p>9.2 如交易涉嫌欺詐、盜用支付工具、洗錢、制裁、違法或違反第三方平台規則，我方有權暫停或終止交易、拒絕交付、保留相關記錄並配合有權機關調查。在此情形下，我方不視為違約。</p>' +
    '<h3>10. 第三方平台與責任限制</h3><p>10.1 數碼商品的使用受遊戲開發商、平台、充值渠道、支付網關等第三方規則約束。因第三方伺服器故障、風控攔截、規則變更、區域限制、帳戶封禁、兌換期限屆滿或其他非我方原因導致的交付延遲、無法兌換或權益受限，我方不承擔超出該筆訂單金額的責任。</p><p>10.2 在法律允許的最大範圍內，我方對任何訂單的累計賠償責任以閣下就相關訂單實際支付的金額為上限。我方不對間接損失、利潤損失、資料損失、遊戲內損失或第三方索賠承擔責任。</p><p>10.3 本條不排除或限制依法不得排除或限制的責任。</p>' +
    '<h3>11. 知識產權</h3><p>11.1 uiduid.store 的網站內容、標識、文字、圖片及編排歸我方或相關權利人所有。未經書面許可，不得複製、轉載、修改或用於商業目的。</p><p>11.2 第三方遊戲、平台名稱、商標及內容歸其各自權利人所有。UIDUID 與相關第三方無隸屬或背書關係，除非另有明確說明。</p>' +
    '<h3>12. 私隱與記錄保存</h3><p>12.1 為履行訂單、處理客服、核驗交付、防範欺詐及解決爭議，我方可能收集並保存閣下透過聊天工具提供的聯絡方式、交易資訊、接收帳戶資訊、付款記錄、聊天記錄及交付記錄。</p><p>12.2 我方將按適用法律和合理安全措施處理上述資訊，僅在履行交易、合規、爭議解決及法律要求所必需的範圍內使用和保存。</p><p>12.3 閣下理解並同意，為爭議解決和反欺詐目的，我方可在必要範圍內向支付機構、銀行、平台或執法機構提交相關記錄。更多資料處理方式請參閱私隱政策。</p>' +
    '<h3>13. 條款變更</h3><p>13.1 我方可能不時更新本條款，並在 uiduid.store 公佈最新版本。更新後的條款自公佈之日起適用於新交易；已成立訂單原則上適用訂單成立時有效的條款，除非法律另有要求或雙方另有約定。</p>' +
    '<h3>14. 適用法律與爭議解決</h3><p>14.1 本條款受香港特別行政區法律管轄並據其解釋。</p><p>14.2 因本條款或交易產生的爭議，雙方應先透過原溝通渠道友好協商。協商不成的，提交香港特別行政區有管轄權的法院管轄；法律強制規定其他管轄的除外。</p>' +
    '<h3>15. 其他</h3><p>15.1 本條款與聊天記錄中確認的交易細節構成雙方就相關交易的完整約定。如本條款某條被認定無效或不可執行，不影響其他條款的效力。</p><p>15.2 我方未行使或延遲行使任何權利，不構成對該權利的放棄。</p><p>15.3 本條款以中文版本為準；如提供其他語言翻譯，僅為方便閱讀，衝突時以中文版本為準，法律另有強制規定的除外。</p>' +
    '<h3>16. 聯絡方式</h3><p>如需諮詢、售後或提出爭議，請透過以下官方渠道聯絡我們：</p><p>網站：uiduid.store</p><p>公司：HOGAME ONLINE ENTERTAINMENT LIMITED（火龍在線有限公司）</p><p>WeChat：HOGAME</p><p>WhatsApp：+852 9209 9527</p><p>電子郵箱：cs@uiduid.com</p><p>請僅透過上述官方渠道，或我方在官方聊天中確認的帳號進行交易。因閣下向非官方帳戶付款或向冒充帳號提供資料造成的損失，我方不承擔責任。</p>';

function render404() {
    setMeta('404 · ' + siteName, '找不到這個頁面，返回首頁繼續瀏覽。');
    main.innerHTML =
        '<section class="section" style="text-align:center;padding-top:48px;">' +
        '<div class="error-ico" style="width:72px;height:72px;margin:0 auto 20px;color:var(--brand);"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="16"></circle><line x1="39" y1="39" x2="51" y2="51"></line><line x1="21" y1="21" x2="33" y2="33"></line><line x1="33" y1="21" x2="21" y2="33"></line></svg></div>' +
        '<div class="error-code" style="font-size:56px;font-weight:900;color:var(--ink);line-height:1;letter-spacing:2px;">404</div>' +
        '<h2 style="font-size:18px;font-weight:800;margin:16px 0 8px;color:var(--ink);">找不到這個頁面</h2>' +
        '<p style="font-size:13.5px;color:var(--sub);line-height:1.8;max-width:320px;margin:0 auto 10px;">你要找的頁面不存在或已移除。</p>' +
        '<p style="font-size:12.5px;color:var(--sub);margin-bottom:24px;"><span id="countdown">3</span> 秒後自動返回首頁</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;"><a class="btn btn-brand" href="#/">返回首頁</a><a class="btn btn-ghost" href="#/products">瀏覽商品</a></div></section>';
    var el = document.getElementById('countdown'), sec = 3;
    var timer = setInterval(function () { sec--; if (el) el.textContent = sec > 0 ? sec : '0'; if (sec <= 0) { clearInterval(timer); go('#/'); } }, 1000);
}

/* ---------------- 購物車頁 ---------------- */
function renderCart() {
    setMeta(setting('seo_cart_title', '購物車'), setting('seo_cart_desc', ''));
    var cart = loadCart();
    if (!cart.length) {
        main.innerHTML =
            '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/" aria-label="返回">‹</a><h2>購物車</h2></div></div>' +
            '<div class="cart-empty">購物車還是空的。<br><br><a href="#/products" class="btn btn-green">去選購商品</a></div>';
        return;
    }
    var qty = cart.reduce(function (a, l) { return a + l.qty; }, 0);
    var total = cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0);

    var rows = cart.map(function (l) {
        var img = l.image ? '<img src="' + esc(resolveImg(l.image)) + '" alt="' + esc(l.name) + '" onerror="this.remove()">' : '<span>' + esc(l.name.charAt(0)) + '</span>';
        return '<div class="cart-item" data-pid="' + esc(l.pid) + '" data-plan="' + esc(l.planId) + '" data-price="' + esc(l.price) + '">' +
            '<div class="thumb">' + img + '</div>' +
            '<div class="ci-body"><div class="ci-name">' + esc(l.name) + '</div><div class="ci-denom">' + esc(l.denom) + '</div>' +
            '<div class="ci-row"><span class="ci-price">' + money(l.price * l.qty) + '</span>' +
            '<div class="ci-qty"><button type="button" class="qty-btn minus" aria-label="減少" ' + (l.qty <= 1 ? 'disabled' : '') + '>−</button><span class="qty-num">' + l.qty + '</span><button type="button" class="qty-btn plus" aria-label="增加">＋</button></div></div></div>' +
            '<button type="button" class="ci-del" data-name="' + esc(l.name + ' ' + l.denom) + '">移除</button></div>';
    }).join('');

    var coRows = cart.map(function (l) {
        return '<div class="co-row" data-pid="' + esc(l.pid) + '" data-plan="' + esc(l.planId) + '"><span class="r-name">' + esc(l.name) + '</span><span class="r-plan">' + esc(l.denom) + ' × ' + l.qty + '</span><span class="r-sub">' + money(l.price * l.qty) + '</span></div>';
    }).join('');

    var qr = '';

    main.innerHTML =
        '<div class="detail-sticky"><div class="all-nav"><a class="back" href="#/" aria-label="返回">‹</a><h2>購物車</h2></div></div>' +
        '<div class="cart-list">' + rows +
        '<button type="button" class="btn btn-ghost btn-block" id="btnClear">清空購物車</button></div>' +
        '<div class="cart-bar"><div class="bar-info"><div class="bar-total-label">共 <b>' + qty + '</b> 件</div><div class="bar-total-price">' + money(total) + '</div></div>' +
        '<button type="button" class="btn btn-buy" id="btnCheckout">去結算</button></div>' +
        '<div class="modal-mask" id="checkoutModal" style="display:none"><div class="co-box"><div class="co-head"><span class="co-title">確定購買商品</span><button type="button" class="co-close" id="coClose" aria-label="關閉">×</button></div>' +
        '<div class="co-body"><div class="co-card"><div class="co-list">' + coRows + '</div><div class="co-sum"><span>共 <b>' + qty + '</b> 件</span><span class="co-total">' + money(total) + '</span></div></div>' +
        '<div class="co-tags"><span class="co-tag">即買即發</span><span class="co-tag">確認付款後 15 分鐘內即可取到</span></div>' +
        '<label class="co-agree"><input type="checkbox" id="coAgree"><span>我確認已滿 18 歲，並完整查閱了 <a href="#/terms" style="color:var(--brand);">使用條款</a> 與 <a href="#/policy" style="color:var(--brand);">隱私權政策</a> 的完整資訊。購買後不設退款與更換。</span></label>' +
        '<div class="co-contact"><button type="button" class="co-btn wa" id="coWhatsapp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.95L2 22l5.15-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1c-1.66 0-3.3-.45-4.72-1.3l-.34-.2-3.03.89.9-2.95-.22-.36a8.1 8.1 0 1 1 7.41 3.92Zm4.58-6.24c-.25-.13-1.47-.72-1.7-.8-.23-.08-.4-.12-.57.13-.17.25-.65.8-.8.97-.15.17-.3.19-.55.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.15-.25-.02-.38.11-.51.11-.11.25-.3.37-.45.12-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.13-.57-1.37-.78-1.88-.2-.49-.42-.42-.57-.42h-.49c-.17 0-.42.06-.64.3-.22.25-.84.82-.84 2.01 0 1.19.87 2.33.99 2.49.12.17 1.71 2.62 4.14 3.67.58.25 1.03.39 1.38.5.58.18 1.1.16 1.51.1.46-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg><span>WhatsApp 聯絡</span></button>' +
        '<button type="button" class="co-btn wx" id="coWechat"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.3 3.5c-3.4 0-6.15 2.36-6.15 5.27 0 1.56.84 2.96 2.16 3.9l-.54 1.66 1.9-1c.7.19 1.44.3 2.17.33a5.5 5.5 0 0 1-.2-1.44c0-2.92 2.7-5.28 6.02-5.28.22 0 .43.01.64.03C14.76 5.1 12.2 3.5 9.3 3.5ZM6.9 6.6a.72.72 0 1 1 0 1.44.72.72 0 0 1 0-1.44Zm4.8 0a.72.72 0 1 1 0 1.44.72.72 0 0 1 0-1.44Zm3.3 2.7c-2.83 0-5.12 1.87-5.12 4.18 0 2.3 2.29 4.18 5.12 4.18.62 0 1.22-.1 1.78-.27l1.73.91-.5-1.5a3.9 3.9 0 0 0 2.1-3.32c0-2.31-2.29-4.18-5.11-4.18Zm-1.7 1.86a.62.62 0 1 1 0 1.24.62.62 0 0 1 0-1.24Zm3.4 0a.62.62 0 1 1 0 1.24.62.62 0 0 1 0-1.24Z"/></svg><span>WeChat(微信) 聯絡</span></button></div>' +
        qr + '<div class="co-guarantee">100% 正品保證</div></div></div></div>' +
        '<div class="modal-mask" id="confirmModal" style="display:none"><div class="co-box cf-box"><div class="co-head"><span class="co-title" id="cfTitle">確定移除？</span><button type="button" class="co-close" id="cfClose" aria-label="關閉">×</button></div><div class="cf-body" id="cfText">確定要移除這項商品嗎？</div><div class="cf-actions"><button type="button" class="btn btn-ghost" id="cfCancel">取消</button><button type="button" class="btn cf-danger" id="cfConfirm">確定移除</button></div></div></div>' +
        '<div class="modal-mask" id="alertModal" style="display:none"><div class="co-box cf-box"><div class="co-head"><span class="co-title">提醒</span></div><div class="cf-body" id="alertText">請先勾選已滿 18 歲同意條款</div><div class="cf-actions"><button type="button" class="btn btn-green" id="alertOk" style="flex:1">知道了</button></div></div></div>';

    bindCart();
}

/* ---------------- 交互綁定 ---------------- */
function bindHomeInteractions() {
    var slides = document.getElementById('bannerSlides');
    if (slides && slides.children.length > 1) {
        var items = slides.children, dots = document.getElementById('bannerDots'), dotEls = dots ? dots.children : [], idx = 0;
        function show(n) { idx = (n + items.length) % items.length; for (var s = 0; s < items.length; s++) items[s].classList.toggle('on', s === idx); if (dotEls.length) for (var d = 0; d < dotEls.length; d++) dotEls[d].classList.toggle('on', d === idx); }
        setInterval(function () { show(idx + 1); }, 4000);
        for (var k = 0; k < dotEls.length; k++) dotEls[k].addEventListener('click', function () { show(Array.prototype.indexOf.call(dotEls, this)); });
    }
    var clear = document.getElementById('searchClear'), input = document.getElementById('homeSearchInput');
    if (clear && input) {
        clear.addEventListener('click', function () { input.value = ''; input.focus(); });
        input.addEventListener('input', function () { clear.classList.toggle('show', input.value.length > 0); });
    }
    var form = document.getElementById('homeSearch');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); go(v ? '#/products?q=' + encodeURIComponent(v) : '#/products'); });

    var scroll = document.getElementById('homeScroll'), homeDots = document.getElementById('homeDots');
    if (scroll && homeDots) {
        var pages = scroll.children, hd = homeDots.children;
        var sync = function () { var i = Math.round(scroll.scrollLeft / scroll.clientWidth); for (var k = 0; k < hd.length; k++) hd[k].classList.toggle('on', k === i); };
        scroll.addEventListener('scroll', sync);
        for (var j = 0; j < hd.length; j++) hd[j].addEventListener('click', function () { var n = Array.prototype.indexOf.call(hd, this); scroll.scrollTo({ left: n * scroll.clientWidth, behavior: 'smooth' }); });
    }
    var newsGrid = document.getElementById('newsGrid'), newsMore = document.getElementById('newsMore');
    if (newsGrid && newsMore) newsMore.addEventListener('click', function () {
        Array.prototype.slice.call(newsGrid.querySelectorAll('.news-extra')).slice(0, 4).forEach(function (el) { el.classList.remove('news-extra'); });
        if (!newsGrid.querySelector('.news-extra')) newsMore.style.display = 'none';
    });
}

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
        totalPrice.textContent = 'HK$' + total.toLocaleString('en-US', { maximumFractionDigits: 0 });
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
        if (items.length) { addCart(items); go('#/cart'); }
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

function bindCart() {
    var mask = document.getElementById('checkoutModal');
    var agree = document.getElementById('coAgree');
    var alertModal = document.getElementById('alertModal');

    function open() { agree.checked = false; mask.classList.add('show'); mask.style.display = 'flex'; }
    function close() { mask.classList.remove('show'); mask.style.display = 'none'; }
    document.getElementById('btnCheckout').addEventListener('click', open);
    document.getElementById('coClose').addEventListener('click', close);
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });

    function showAlert(text) { document.getElementById('alertText').textContent = text; alertModal.classList.add('show'); alertModal.style.display = 'flex'; }
    function hideAlert() { alertModal.classList.remove('show'); alertModal.style.display = 'none'; }
    document.getElementById('alertOk').addEventListener('click', hideAlert);
    alertModal.addEventListener('click', function (e) { if (e.target === alertModal) hideAlert(); });

    function needAgree() { if (!agree.checked) { showAlert('請先勾選已滿 18 歲同意條款'); return false; } return true; }

    function buildWaText() {
        var cart = loadCart();
        var lines = cart.map(function (l, i) { return (i + 1) + '. ' + l.name + '｜' + l.denom + ' × ' + l.qty + '｜' + money(l.price * l.qty); });
        var qty = cart.reduce(function (a, l) { return a + l.qty; }, 0);
        var total = cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
        return '訂購商品：\n' + lines.join('\n') + '\n共 ' + qty + ' 件，總計 ' + money(total);
    }
    document.getElementById('coWhatsapp').addEventListener('click', function () {
        if (!needAgree()) return;
        var url = waLink + (waLink.indexOf('?') === -1 ? '?' : '&') + 'text=' + encodeURIComponent(buildWaText());
        window.open(url, '_blank');
    });
    var wxBtn = document.getElementById('coWechat');
    wxBtn.addEventListener('click', function () {
        if (!needAgree()) return;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(wechat);
        var sp = wxBtn.querySelector('span'), old = sp.textContent; sp.textContent = 'WeChat(微信)號已複製'; setTimeout(function () { sp.textContent = old; }, 1200);
    });

    // 數量步進
    var list = document.querySelector('.cart-list');
    list.addEventListener('click', function (e) {
        var btn = e.target.closest('.qty-btn');
        if (!btn || btn.disabled) return;
        var item = btn.closest('.cart-item'); if (!item) return;
        var pid = item.dataset.pid, plan = item.dataset.plan, price = parseFloat(item.dataset.price) || 0;
        var numEl = item.querySelector('.qty-num'), priceEl = item.querySelector('.ci-price');
        var cur = parseInt(numEl.textContent, 10) || 1;
        var next = btn.classList.contains('plus') ? Math.min(99, cur + 1) : Math.max(1, cur - 1);
        setQty(pid, plan, next);
        refreshCartDOM();
    });

    // 移除 / 清空（確認彈窗）
    var cf = document.getElementById('confirmModal'), cfTitle = document.getElementById('cfTitle'), cfText = document.getElementById('cfText'),
        cfConfirm = document.getElementById('cfConfirm'), cfCancel = document.getElementById('cfCancel'), cfClose = document.getElementById('cfClose');
    var pending = null;
    function openCf(title, text, what) { pending = what; cfTitle.textContent = title; cfText.textContent = text; cf.classList.add('show'); cf.style.display = 'flex'; }
    function closeCf() { cf.classList.remove('show'); cf.style.display = 'none'; pending = null; }
    document.querySelectorAll('.ci-del').forEach(function (btn) {
        btn.addEventListener('click', function () { openCf('移除商品', '確定要移除「' + (btn.dataset.name || '這項商品') + '」嗎？', { type: 'remove', pid: btn.closest('.cart-item').dataset.pid, plan: btn.closest('.cart-item').dataset.plan }); });
    });
    document.getElementById('btnClear').addEventListener('click', function () { openCf('清空購物車', '確定要清空整個購物車嗎？此操作無法復原。', { type: 'clear' }); });
    cfConfirm.addEventListener('click', function () {
        if (!pending) return;
        if (pending.type === 'clear') clearCart(); else removeLine(pending.pid, pending.plan);
        closeCf(); renderCart();
    });
    cfCancel.addEventListener('click', closeCf); cfClose.addEventListener('click', closeCf);
    cf.addEventListener('click', function (e) { if (e.target === cf) closeCf(); });
}

function refreshCartDOM() {
    var cart = loadCart();
    cart.forEach(function (l) {
        var item = document.querySelector('.cart-item[data-pid="' + CSS.escape(l.pid) + '"][data-plan="' + CSS.escape(l.planId) + '"]');
        if (!item) return;
        item.querySelector('.qty-num').textContent = l.qty;
        item.querySelector('.ci-price').textContent = money(l.price * l.qty);
        var minus = item.querySelector('.qty-btn.minus'); if (minus) minus.disabled = l.qty <= 1;
        var coRow = document.querySelector('.co-row[data-pid="' + CSS.escape(l.pid) + '"][data-plan="' + CSS.escape(l.planId) + '"]');
        if (coRow) { coRow.querySelector('.r-plan').textContent = l.denom + ' × ' + l.qty; coRow.querySelector('.r-sub').textContent = money(l.price * l.qty); }
    });
    var qty = cart.reduce(function (a, l) { return a + l.qty; }, 0);
    var total = cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
    var barQty = document.querySelector('.bar-total-label b'), barTotal = document.querySelector('.bar-total-price');
    if (barQty) barQty.textContent = qty; if (barTotal) barTotal.textContent = money(total);
    var coQty = document.querySelector('.co-sum b'), coTotal = document.querySelector('.co-total');
    if (coQty) coQty.textContent = qty; if (coTotal) coTotal.textContent = money(total);
}

/* ---------------- 側欄 / 路由 ---------------- */
function buildSideNav() {
    var links = [
        { href: '#/', label: '首頁', icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>' },
        { href: '#/products', label: '全部商品', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' }
    ];
    categories.forEach(function (c) {
        links.push({ href: '#/products?category=' + encodeURIComponent(c.slug), label: c.name, icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' });
    });
    links.push(
        { href: '#/news', label: '公告與資訊', icon: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>' },
        { href: '#/faq', label: '常見問題', icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7"/><circle cx="12" cy="16.8" r=".6" fill="currentColor" stroke="none"/>' },
        { href: '#/policy', label: '隱私權政策', icon: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><rect x="9" y="10" width="6" height="5" rx="1"/><path d="M12 10v5"/>' },
        { href: '#/terms', label: '使用條款', icon: '<path d="M7 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7"/><path d="M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2"/><path d="M9 8h7M9 12h7M9 16h4"/>' },
        { href: '#/contact', label: '聯絡客服', icon: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/>' },
        { href: '#/about', label: '關於我們', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".6" fill="currentColor" stroke="none"/>' }
    );
    document.getElementById('sideNav').innerHTML = links.map(function (l) {
        return '<a class="side-link" href="' + l.href + '"><svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + l.icon + '</svg>' + esc(l.label) + '</a>';
    }).join('');
}

function setActiveTab(route) {
    document.querySelectorAll('.tab-item').forEach(function (t) { t.classList.toggle('on', t.dataset.route === route); });
}

function route() {
    var r = parseHash();
    var p = r.parts;
    var main = document.getElementById('main');
    main.scrollTop = 0; window.scrollTo(0, 0);

    if (p.length === 0) { renderHome(); setActiveTab('home'); }
    else if (p[0] === 'products' && p.length === 1) { renderList(r.query); setActiveTab('products'); }
    else if (p[0] === 'product' && p.length === 2) {
        if (decodeURIComponent(p[1]) === 'bitcash') { location.replace('bitcash.html'); return; }
        if (decodeURIComponent(p[1]) === 'lager') { location.replace('lager.html'); return; }
        if (decodeURIComponent(p[1]) === 'last-war-survival') { location.replace('last-war-survival.html'); return; }
        if (decodeURIComponent(p[1]) === 'sword-of-justice') { location.replace('sword-of-justice.html'); return; }
        if (decodeURIComponent(p[1]) === 'petit-planet') { location.replace('petit-planet.html'); return; }
        if (decodeURIComponent(p[1]) === 'sangokushi-senkiban') { location.replace('sangokushi-senkiban.html'); return; }
        if (decodeURIComponent(p[1]) === 'sd-gundam-g-generation-eternal') { location.replace('sd-gundam-g-generation-eternal.html'); return; }
        if (decodeURIComponent(p[1]) === 'kaixin-dou-yifan') { location.replace('kaixin-dou-yifan.html'); return; }
        renderDetail(decodeURIComponent(p[1])); setActiveTab('products');
    }
    else if (p[0] === 'products' && p.length === 2) {
        if (decodeURIComponent(p[1]) === 'bitcash') { location.replace('bitcash.html'); return; }
        if (decodeURIComponent(p[1]) === 'lager') { location.replace('lager.html'); return; }
        if (decodeURIComponent(p[1]) === 'last-war-survival') { location.replace('last-war-survival.html'); return; }
        if (decodeURIComponent(p[1]) === 'sword-of-justice') { location.replace('sword-of-justice.html'); return; }
        if (decodeURIComponent(p[1]) === 'petit-planet') { location.replace('petit-planet.html'); return; }
        if (decodeURIComponent(p[1]) === 'sangokushi-senkiban') { location.replace('sangokushi-senkiban.html'); return; }
        if (decodeURIComponent(p[1]) === 'sd-gundam-g-generation-eternal') { location.replace('sd-gundam-g-generation-eternal.html'); return; }
        if (decodeURIComponent(p[1]) === 'kaixin-dou-yifan') { location.replace('kaixin-dou-yifan.html'); return; }
        renderDetail(decodeURIComponent(p[1])); setActiveTab('products');
    }
    else if (p[0] === 'news' && p.length === 1) { renderNewsList(); setActiveTab(''); }
    else if (p[0] === 'news' && p.length === 2) { renderNewsShow(p[1]); setActiveTab(''); }
    else if (p[0] === 'cart') { renderCart(); setActiveTab('cart'); }
    else if (p[0] === 'contact') { renderContact(); setActiveTab(''); }
    else if (p[0] === 'faq') { renderFaq(); setActiveTab(''); }
    else if (p[0] === 'policy') { staticPage('隱私權政策', 'seo_policy_title', 'seo_policy_desc', POLICY_BODY); setActiveTab(''); }
    else if (p[0] === 'terms') { staticPage('服務與交易條款', 'seo_terms_title', 'seo_terms_desc', TERMS_BODY); setActiveTab(''); }
    else if (p[0] === 'about') { staticPage('關於我們', 'seo_about_title', 'seo_about_desc', ABOUT_BODY); setActiveTab(''); }
    else { render404(); setActiveTab(''); }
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

function boot() {
    document.getElementById('sideLogo').textContent = siteName;
    document.getElementById('siteLogo').src = logoUrl;
    var year = new Date().getFullYear();
    document.getElementById('footerDisclaimer').innerHTML = '本網站為獨立第三方服務商，與所有遊戲開發商及平台官方均無隸屬關係。<br>© ' + year + ' ' + esc(setting('company', '')) + '. 版權所有。';
    buildSideNav();
    bindSidebar();
    syncBadge();
    window.addEventListener('hashchange', route);
    route();
}

if (window.SITE) { boot(); }
else {
    fetch('site.json').then(function (r) { return r.json(); }).then(function (d) { DB = d; window.SITE = d; boot(); }).catch(function () { boot(); });
}
})();
