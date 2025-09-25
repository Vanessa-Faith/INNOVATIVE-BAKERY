let database = {}, cart = [], filteredProducts = [];

const elements = {
    productsGrid: document.getElementById('productsGrid'),
    categoriesGrid: document.getElementById('categoriesGrid'),
    searchInput: document.getElementById('searchInput'),
    categoryFilter: document.getElementById('categoryFilter'),
    priceFilter: document.getElementById('priceFilter'),
    cartBtn: document.getElementById('cartBtn'),
    cartCount: document.getElementById('cartCount'),
    cartModal: document.getElementById('cartModal'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartItems: document.getElementById('cartItems'),
    cartTotal: document.getElementById('cartTotal'),
    checkoutBtn: document.getElementById('checkoutBtn'),
    orderModal: document.getElementById('orderModal'),
    closeOrderBtn: document.getElementById('closeOrderBtn'),
    cancelOrderBtn: document.getElementById('cancelOrderBtn'),
    orderForm: document.getElementById('orderForm'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn')
};

document.addEventListener('DOMContentLoaded', () => {
    loadDatabase().then(() => {
        renderCategories();
        renderProducts();
        setupEventListeners();
        updateCartUI();
    }).catch(error => {
        console.error('Init error:', error);
        elements.productsGrid.innerHTML = 'Error loading products.';
        elements.categoriesGrid.innerHTML = 'Error loading categories.';
    });
});

async function loadDatabase() {
    try {
        const res = await fetch('database.json');
        database = await res.json();
        filteredProducts = database.products;
        loadFromLocalStorage();
    } catch (error) {
        console.error('DB load error:', error);
        database = {
            categories: [
                { id: "1", name: "Breads", description: "Artisanal breads", icon: "🥖" },
                { id: "2", name: "Pastries", description: "Sweet treats", icon: "🥐" },
                { id: "3", name: "Cakes", description: "Occasion cakes", icon: "🎂" },
                { id: "4", name: "Cookies", description: "Baked cookies", icon: "🍪" }
            ],
            products: [
                { id: "1", name: "Sourdough Bread", description: "Tangy crusty bread", price: 899, categoryId: "1", featured: true, available: true, inventory: 25, lowStockThreshold: 10, icon: "🥖", rating: 4.8 },
                { id: "2", name: "Croissant", description: "Buttery flaky pastry", price: 399, categoryId: "2", featured: true, available: true, inventory: 20, lowStockThreshold: 10, icon: "🥐", rating: 4.9 }
            ],
            orders: [],
            customers: []
        };
        filteredProducts = database.products;
    }
}

function setupEventListeners() {
    elements.searchInput.addEventListener('input', filterProducts);
    elements.categoryFilter.addEventListener('change', filterProducts);
    elements.priceFilter.addEventListener('change', filterProducts);
    elements.cartBtn.addEventListener('click', openCart);
    elements.closeCartBtn.addEventListener('click', closeCart);
    elements.checkoutBtn.addEventListener('click', openOrderForm);
    elements.closeOrderBtn.addEventListener('click', closeOrderForm);
    elements.cancelOrderBtn.addEventListener('click', closeOrderForm);
    elements.orderForm.addEventListener('submit', handleOrderSubmit);
    elements.mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    elements.cartModal.addEventListener('click', e => e.target === elements.cartModal && closeCart());
    elements.orderModal.addEventListener('click', e => e.target === elements.orderModal && closeOrderForm());
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', e => {
            e.preventDefault();
            document.querySelector(anchor.getAttribute('href')).scrollIntoView({ behavior: 'smooth' });
        });
    });
}

function renderCategories() {
    if (!database.categories) return;
    elements.categoryFilter.innerHTML = '<option value="">All Categories</option>' + 
        database.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    elements.categoriesGrid.innerHTML = database.categories.map(c => `
        <div class="category-card">
            <div class="category-icon">${c.icon}</div>
            <h3>${c.name}</h3>
            <p>${c.description}</p>
            <div>${getProductCountByCategory(c.id)} products</div>
        </div>
    `).join('');
}

function getProductCountByCategory(categoryId) {
    return database.products?.filter(p => p.categoryId === categoryId).length || 0;
}

function renderProducts() {
    if (!filteredProducts) return;
    elements.productsGrid.innerHTML = filteredProducts
        .filter(p => p.featured)
        .map(p => createProductCard(p))
        .join('');
}

function createProductCard(product) {
    const category = database.categories?.find(c => c.id === product.categoryId)?.name || 'Unknown';
    return `
        <div class="product-card">
            <div class="product-image">
                <span>${product.icon || '🥖'}</span>
                <div class="product-badges">
                    <span class="badge-product">${category}</span>
                    ${!product.available ? '<span class="badge-product badge-out-of-stock">Out of Stock</span>' : ''}
                    ${product.available && product.inventory <= product.lowStockThreshold ? '<span class="badge-product badge-low-stock">Low Stock</span>' : ''}
                </div>
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="product-price">
                    <span>KSH${product.price.toFixed(2)}</span>
                    <span>${product.inventory} left</span>
                </div>
                <div class="product-rating">
                    <span>${'★'.repeat(Math.floor(product.rating))}${'☆'.repeat(5 - Math.floor(product.rating))}</span>
                    <span>${product.rating}</span>
                </div>
                <button class="add-to-cart-btn" onclick="addToCart('${product.id}')" ${!product.available ? 'disabled' : ''}>
                    ${!product.available ? 'Out of Stock' : 'Add to Cart'}
                </button>
            </div>
        </div>
    `;
}

function filterProducts() {
    const search = elements.searchInput.value.toLowerCase();
    const category = elements.categoryFilter.value;
    const priceRange = elements.priceFilter.value;

    filteredProducts = database.products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
        const matchesCategory = !category || p.categoryId === category;
        let matchesPrice = true;
        if (priceRange) {
            const [min, max] = priceRange.split('-').map(Number);
            matchesPrice = max ? p.price >= min && p.price <= max : p.price >= min;
        }
        return matchesSearch && matchesCategory && matchesPrice;
    });

    elements.productsGrid.innerHTML = filteredProducts.map(p => createProductCard(p)).join('');
}

function addToCart(productId) {
    const product = database.products.find(p => p.id === productId);
    if (!product || !product.available) return;

    const item = cart.find(i => i.productId === productId);
    if (item) {
        if (item.quantity < product.inventory) item.quantity++;
        else return alert('Out of stock.');
    } else {
        cart.push({ productId, quantity: 1, product });
    }

    updateCartUI();
    showNotification(`${product.name} added to cart!`);
}

function removeFromCart(productId) {
    cart = cart.filter(i => i.productId !== productId);
    updateCartUI();
}

function updateCartItemQuantity(productId, change) {
    const item = cart.find(i => i.productId === productId);
    const product = database.products.find(p => p.id === productId);
    if (!item || !product) return;

    const newQuantity = item.quantity + change;
    if (newQuantity <= 0) {
        removeFromCart(productId);
    } else if (newQuantity <= product.inventory) {
        item.quantity = newQuantity;
        updateCartUI();
    } else {
        alert('Out of stock.');
    }
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
    const totalPrice = cart.reduce((sum, i) => sum + (i.product.price * i.quantity), 0);

    elements.cartCount.textContent = totalItems;
    elements.cartTotal.textContent = `KSH${totalPrice.toFixed(2)}`;
    elements.cartItems.innerHTML = cart.length ? cart.map(i => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div>${i.product.name}</div>
                <div>KSH${i.product.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-quantity">
                <button class="quantity-btn" onclick="updateCartItemQuantity('${i.productId}', -1)">-</button>
                <span>${i.quantity}</span>
                <button class="quantity-btn" onclick="updateCartItemQuantity('${i.productId}', 1)">+</button>
            </div>
            <div class="cart-item-total">KSH${(i.product.price * i.quantity).toFixed(2)}</div>
        </div>
    `).join('') : '<p class="empty-cart">Your cart is empty</p>';
}

function openCart() {
    elements.cartModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    elements.cartModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function openOrderForm() {
    if (!cart.length) return alert('Cart is empty!');
    closeCart();
    elements.orderModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeOrderForm() {
    elements.orderModal.classList.remove('active');
    document.body.style.overflow = 'auto';
    elements.orderForm.reset();
}

function handleOrderSubmit(e) {
    e.preventDefault();
    const orderData = {
        id: Date.now().toString(),
        customerName: elements.orderForm.customerName.value,
        customerEmail: elements.orderForm.customerEmail.value,
        customerPhone: elements.orderForm.customerPhone.value,
        customerAddress: elements.orderForm.customerAddress.value,
        orderNotes: elements.orderForm.orderNotes.value,
        items: cart.map(i => ({
            productId: i.productId,
            productName: i.product.name,
            quantity: i.quantity,
            price: i.product.price
        })),
        total: cart.reduce((sum, i) => sum + (i.product.price * i.quantity), 0),
        status: 'PENDING',
        createdAt: new Date().toISOString()
    };

    database.orders.push(orderData);
    cart.forEach(i => {
        const p = database.products.find(p => p.id === i.productId);
        if (p) p.inventory -= i.quantity;
    });

    cart = [];
    updateCartUI();
    closeOrderForm();
    showNotification('Order placed successfully!');
    saveDatabase();
}

function saveDatabase() {
    localStorage.setItem('bakeryDatabase', JSON.stringify(database));
}

function toggleMobileMenu() {
    const nav = document.querySelector('.nav');
    const headerActions = document.querySelector('.header-actions');
    const isOpen = nav.style.display === 'flex';
    nav.style.cssText = !isOpen ? `
        display: flex; flex-direction: column; position: absolute; top: 100%; left: 0; right: 0;
        background: #fff; padding: 1rem; box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    ` : '';
    headerActions.style.cssText = !isOpen ? `
        display: flex; flex-direction: column; position: absolute; top: calc(100% + 150px); left: 0; right: 0;
        background: #fff; padding: 1rem; box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    ` : '';
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; background: #10b981; color: #fff;
        padding: 1rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 3000; animation: slideIn 0.3s ease-out;
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

document.head.appendChild(document.createElement('style')).textContent = `
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
    .empty-cart { text-align: center; color: #6b7280; padding: 2rem; }
    .cart-item-total { font-weight: bold; color: #1f2937; min-width: 80px; text-align: right; }
    .notification { font-family: inherit; font-size: 1rem; }
`;

function loadFromLocalStorage() {
    const saved = localStorage.getItem('bakeryDatabase');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            database.orders = data.orders || [];
            database.customers = data.customers || [];
            data.products?.forEach(sp => {
                const cp = database.products.find(p => p.id === sp.id);
                if (cp) cp.inventory = sp.inventory;
            });
        } catch (error) {
            console.error('LocalStorage error:', error);
        }
    }
}