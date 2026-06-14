/* =========================================
   ESX Shops — Advanced script.js Engine
   ========================================= */

'use strict';

// ---- State variables ----
let currentZone     = null;
let resourceName    = 'esx_shops';
let playerBalance   = 0;
let cart            = {}; // يتم الحفاظ عليها دون تصفيرها لتظل محفوظة عند الخروج والعودة
let shopItems       = [];
let currentCategory = 'all';

// ---- NUI event dispatcher ----
window.addEventListener('message', (event) => {
    const data = event.data;

    switch (data.action) {
        case 'openShop':
            currentZone   = data.zone;
            playerBalance = data.balance || 0;
            shopItems     = data.items  || [];
            resourceName  = data.resource || resourceName;

            document.getElementById('shop-name').textContent     = data.shopLabel || 'متجر';
            document.getElementById('player-balance').textContent = fmtNum(playerBalance);

            // تذكير: لم نقم باستدعاء resetCart هنا عمداً للإبقاء على السلة المحفوظة خلال دقائق
            renderItems();
            updateCartUI();
            open();
            break;

        case 'closeShop':
            close(false);
            break;

        case 'notification':
            toast(data.msg, data.type || 'info');
            break;
    }
});

// ---- UI Open/Close Handler ----
function open() {
    const el = document.getElementById('shop-wrapper');
    if (el) el.classList.add('visible');
    SetNuiFocus(true, true);
}

function close(shouldNotifyServer = true) {
    const el = document.getElementById('shop-wrapper');
    if (el) el.classList.remove('visible');
    closeModal();
    SetNuiFocus(false, false);
    if (shouldNotifyServer) {
        fetch(`https://${resourceName}/closeShop`, { method: 'POST', body: JSON.stringify({}) });
    }
}

function SetNuiFocus(a, b) {
    if (typeof window.invokeNative === 'undefined') return;
}

// ---- Play Sound Functional ----
function playSelectSound() {
    // تشغيل المؤثر الصوتي القياسي المدمج في واجهة اللعبة الأصلية عبر NUI
    if (typeof window.invokeNative !== 'undefined') {
        fetch(`https://${resourceName}/playAudio`, { method: 'POST', body: JSON.stringify({ sound: "SELECT" }) });
    }
}

// ---- Render Shop Grid ----
function renderItems() {
    const grid = document.getElementById('items-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const searchQuery = document.getElementById('search-input').value.toLowerCase();

    shopItems.forEach(item => {
        // فلترة المنتجات بحسب التصنيف والبحث
        const matchesCategory = (currentCategory === 'all' || item.type === currentCategory);
        const matchesSearch = item.label.toLowerCase().includes(searchQuery) || item.name.toLowerCase().includes(searchQuery);

        if (matchesCategory && matchesSearch) {
            const card = document.createElement('div');
            card.className = 'item-card';
            card.dataset.name = item.name;
            
            // جلب الصورة الحقيقية للمنتج مباشرة من المجلد الوطني لصور الـ Inventory أو السكربت نفسه
            const imgSrc = `nui://ox_inventory/web/images/${item.name}.png`; 
            // ملاحظة: إذا كنت تستخدم صوراً داخل نفس السكربت، استبدلها بـ: `img/${item.name}.png`

            card.innerHTML = `
                <div class="item-img-container">
                    <img src="${imgSrc}" onerror="this.src='img/default.png'; this.onerror=null;">
                </div>
                <div class="item-name">${item.label}</div>
                <div class="item-price">${fmtNum(item.price)} $</div>
                <div class="item-add-indicator" id="ind-${item.name}">0</div>
            `;
            
            // مزامنة حالة البطاقة إذا كانت بالفعل مضافة مسبقاً في السلة
            if (cart[item.name]) {
                card.classList.add('in-cart');
                card.querySelector('.item-add-indicator').textContent = cart[item.name].qty;
            }

            card.addEventListener('click', () => addToCart(item));
            grid.appendChild(card);
        }
    });
}

// ---- Core Cart Mechanics ----
function addToCart(item) {
    if (cart[item.name]) {
        if (cart[item.name].qty >= 25) {
            toast('الحد الأقصى المسموح به للكمية هو 25 قطعة', 'error');
            return;
        }
        cart[item.name].qty++;
    } else {
        cart[item.name] = { label: item.label, price: item.price, qty: 1 };
    }
    playSelectSound();
    updateCartUI();
    syncCardState(item.name);
}

function changeQty(name, delta) {
    if (!cart[name]) return;
    cart[name].qty += delta;
    if (cart[name].qty <= 0) {
        delete cart[name];
    } else if (cart[name].qty > 25) {
        cart[name].qty = 25;
        toast('الحد الأقصى المسموح به للكمية هو 25 قطعة', 'error');
    }
    updateCartUI();
    syncCardState(name);
}

function setQtyManual(name, value) {
    let qty = parseInt(value);
    if (isNaN(qty) || qty <= 0) {
        delete cart[name];
    } else {
        if (qty > 25) {
            qty = 25;
            toast('الحد الأقصى المسموح به للكمية هو 25 قطعة', 'error');
        }
        cart[name].qty = qty;
    }
    updateCartUI();
    syncCardState(name);
}

function syncCardState(name) {
    const card = document.querySelector(`.item-card[data-name="${name}"]`);
    const ind  = document.getElementById(`ind-${name}`);
    if (!card) return;
    
    const inCart = !!cart[name];
    card.classList.toggle('in-cart', inCart);
    if (ind) ind.textContent = inCart ? cart[name].qty : 0;
}

function resetCart() {
    cart = {};
    updateCartUI();
    document.querySelectorAll('.item-card').forEach(c => c.classList.remove('in-cart'));
}

// ---- Safe Render Dynamic Cart ----
function updateCartUI() {
    const list = document.getElementById('cart-list');
    const total = document.getElementById('cart-total');
    const totalCount = document.getElementById('cart-count');
    const buyBtn = document.getElementById('buy-btn');
    
    if (!list) return;

    const keys = Object.keys(cart);
    list.innerHTML = ''; // تنظيف آمن للمحتويات السابقة ومنع أخطاء الـ Append Child

    if (!keys.length) {
        list.innerHTML = `
            <div class="cart-empty" id="cart-empty">
                <i class="fas fa-shopping-cart"></i>
                <span>السلة فارغة</span>
            </div>
        `;
        if (total) total.textContent = '0 $';
        if (totalCount) totalCount.textContent = '0';
        if (buyBtn) buyBtn.disabled = true;
        return;
    }

    let sum = 0;
    let itemsCount = 0;

    keys.forEach(name => {
        const row = cart[name];
        const sub = row.price * row.qty;
        sum += sub;
        itemsCount += row.qty;

        const el = document.createElement('div');
        el.className = 'cart-row';
        el.innerHTML = `
            <span class="cart-row-name" title="${row.label}">${row.label}</span>
            <div class="qty-controls">
                <button class="qty-btn" onclick="changeQty('${name}', -1)">−</button>
                <input type="number" class="qty-input" value="${row.qty}" min="1" max="25" onchange="setQtyManual('${name}', this.value)">
                <button class="qty-btn" onclick="changeQty('${name}', 1)">+</button>
            </div>
            <span class="row-price">${fmtNum(sub)} $</span>
        `;
        list.appendChild(el);
    });

    if (total) total.textContent = fmtNum(sum) + ' $';
    if (totalCount) totalCount.textContent = itemsCount;
    if (buyBtn) buyBtn.disabled = false;
}

// ---- UI Listeners & Filter Setup ----
document.getElementById('search-input').addEventListener('input', renderItems);

document.querySelectorAll('.category-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.category-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.cat;
        renderItems();
    });
});

document.getElementById('clear-cart-btn').addEventListener('click', () => {
    resetCart();
    toast('تم إفراغ سلة الشراء بالكامل', 'info');
});

// ---- Checkout Processing ----
document.getElementById('buy-btn').addEventListener('click', () => {
    const keys = Object.keys(cart);
    if (!keys.length) return;

    let totalSum = 0;
    let itemsHtml = keys.map(n => {
        totalSum += (cart[n].price * cart[n].qty);
        return `• ${cart[n].qty}x <strong>${cart[n].label}</strong>`;
    }).join('<br>');

    document.getElementById('modal-body').innerHTML = `
        <div style="text-align: right; margin-bottom: 8px;">العناصر المختارة:</div>
        <div style="text-align: right; font-size: 13px; color: var(--text-2);">${itemsHtml}</div>
        <div style="margin-top: 12px; font-weight: 600; text-align: left; color:#48bb78;">الإجمالي المطلوب: ${fmtNum(totalSum)} $</div>
    `;
    openModal();
});

document.getElementById('modal-confirm').addEventListener('click', () => {
    const items = Object.entries(cart).map(([name, r]) => ({ name, qty: r.qty }));
    const paymentMethod = document.querySelector('input[name="payment_method"]:checked').value;

    fetch(`https://${resourceName}/buyItems`, {
        method: 'POST',
        body: JSON.stringify({ 
            zone: currentZone, 
            items: items,
            payMethod: paymentMethod // إرسال طريقة الدفع المختارة بدقة كاش/بنك للسيرفر
        })
    });
    
    resetCart(); // عند نجاح الشراء الفعلي تصفر السلة
    closeModal();
    close(true);
});

document.getElementById('modal-cancel').addEventListener('click', closeModal);
document.getElementById('close-btn').addEventListener('click', () => close(true));

document.addEventListener('keyup', (e) => {
    if (e.key === 'Escape') close(true);
});

function openModal()  { const el = document.getElementById('confirm-modal'); if (el) el.classList.add('visible'); }
function closeModal() { const el = document.getElementById('confirm-modal'); if (el) el.classList.remove('visible'); }

// ---- Formatter & Alerts ----
function toast(msg, type = 'info') {
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
    const container = document.getElementById('toast-container');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${msg}`;
    container.appendChild(el);
    setTimeout(() => {
        el.style.animation = 'toastOut 0.25s ease forwards';
        setTimeout(() => el.remove(), 250);
    }, 3200);
}

function fmtNum(n) {
    return Number(n).toLocaleString('en-US'); // تنسيق مالي إنجليزي واضح لقراءة الأرقام والأسعار بسلاسة
}