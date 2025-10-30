
   
     // ==============================
// 🔧 SCRIPT.JS — Version en ligne
// ==============================

// 👉 Change cette constante selon ton hébergeur (avec ton vrai nom de domaine)
const BASE_URL = "https://ton-site.com"; 
// ⚠️ Exemple : "https://marketpro.infinityfreeapp.com" ou "https://mon-site.000webhostapp.com"

// Variables globales
let currentUser = null;
let selectedCurrency = localStorage.getItem('marketProCurrency') || 'EUR';
let products = [];

// Taux de change (simulés - à remplacer par une vraie API en production)
const exchangeRates = {
    "EUR": 1,
    "USD": 1.08,
    "GBP": 0.85,
    "JPY": 157.5,
    "CAD": 1.46,
    "AUD": 1.65,
    "CHF": 0.95,
    "CNY": 7.75,
    "XOF": 655.96,
    "MAD": 10.8
};

// Catégories disponibles
const categories = ["Tous", "Téléphones", "Voitures", "Vêtements", "Électronique", "Maison", "Sport", "Autre"];

// ==============================
// 🌍 INITIALISATION
// ==============================
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('currencySelect').value = selectedCurrency;
    loadProducts();
    checkUserSession();
    generateCategories();

    document.getElementById('loginBtn').addEventListener('click', openLoginModal);
    document.getElementById('registerBtn').addEventListener('click', openRegisterModal);
    document.getElementById('addProductBtn').addEventListener('click', openAddProductModal);
    document.getElementById('searchButton').addEventListener('click', searchProducts);

    document.getElementById('searchInput').addEventListener('keyup', function(event) {
        if (event.key === 'Enter') searchProducts();
    });

    document.getElementById('currencySelect').addEventListener('change', function() {
        selectedCurrency = this.value;
        localStorage.setItem('marketProCurrency', selectedCurrency);
        displayProducts(products);
    });

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('addProductForm').addEventListener('submit', handleAddProduct);

    document.querySelectorAll('.close-modal').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeAllModals);
    });

    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) closeAllModals();
    });
});

// ==============================
// 📦 PRODUITS
// ==============================
async function loadProducts() {
    try {
        const response = await fetch(`${BASE_URL}/api.php?action=getProducts`);
        const data = await response.json();

        if (data.success) {
            products = data.products;
            displayProducts(products);
        } else {
            console.error('Erreur lors du chargement des produits:', data.message);
        }
    } catch (error) {
        console.error('Erreur:', error);
    }
}

// ==============================
// 👤 SESSIONS
// ==============================
async function checkUserSession() {
    try {
        const response = await fetch(`${BASE_URL}/api.php?action=checkSession`);
        const data = await response.json();

        if (data.success && data.user) {
            currentUser = data.user;
            updateUserInterface();
        }
    } catch (error) {
        console.error('Erreur:', error);
    }
}

// ==============================
// 💰 PRIX & DEVISES
// ==============================
function convertPrice(priceInEUR, targetCurrency) {
    if (targetCurrency === 'EUR') return priceInEUR;
    return priceInEUR * (exchangeRates[targetCurrency] || 1);
}

function formatPrice(price, currency) {
    const symbols = {
        "EUR": "€", "USD": "$", "GBP": "£", "JPY": "¥",
        "CAD": "$", "AUD": "$", "CHF": "CHF", "CNY": "¥",
        "XOF": "CFA", "MAD": "MAD"
    };
    return `${price.toFixed(2)} ${symbols[currency] || currency}`;
}

// ==============================
// 🛍️ AFFICHAGE PRODUITS
// ==============================
function displayProducts(productsToDisplay) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';

    if (!productsToDisplay.length) {
        productsGrid.innerHTML = '<p style="text-align:center;padding:40px;">Aucun produit trouvé.</p>';
        return;
    }

    productsToDisplay.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';

        const convertedPrice = convertPrice(product.price, selectedCurrency);
        const originalPrice = formatPrice(product.price, 'EUR');

        let mainMedia = '';
        if (product.video_url) {
            mainMedia = `
                <video class="product-video" controls>
                    <source src="${BASE_URL}/uploads/${product.video_url}" type="video/mp4">
                </video>`;
        } else {
            mainMedia = `<img src="${BASE_URL}/uploads/${product.main_image}" alt="${product.title}" class="product-image">`;
        }

        productCard.innerHTML = `
            ${mainMedia}
            <div class="product-info">
                <span class="product-category">${product.category}</span>
                <h3 class="product-title">${product.title}</h3>
                <div class="product-price">${formatPrice(convertedPrice, selectedCurrency)}</div>
                ${selectedCurrency !== 'EUR' ? `<div class="product-price-converted">(${originalPrice})</div>` : ''}
                <p class="product-description">${product.description}</p>
                <div class="product-actions">
                    <button class="btn-primary view-product" data-id="${product.id}">Voir détails</button>
                    ${currentUser && currentUser.id === product.user_id ? 
                        `<button class="btn-danger delete-product" data-id="${product.id}">Supprimer</button>` : ''}
                </div>
            </div>
        `;
        productsGrid.appendChild(productCard);
    });

    document.querySelectorAll('.view-product').forEach(btn => {
        btn.addEventListener('click', () => viewProductDetails(parseInt(btn.dataset.id)));
    });

    document.querySelectorAll('.delete-product').forEach(btn => {
        btn.addEventListener('click', () => deleteProduct(parseInt(btn.dataset.id)));
    });
}

// ==============================
// 🔍 RECHERCHE & CATÉGORIES
// ==============================
function generateCategories() {
    const container = document.getElementById('categoriesContainer');
    container.innerHTML = '';

    categories.forEach(category => {
        const btn = document.createElement('button');
        btn.className = 'category-btn';
        btn.textContent = category;
        btn.dataset.category = category;

        if (category === 'Tous') btn.classList.add('active');

        btn.addEventListener('click', function() {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            if (category === 'Tous') return displayProducts(products);
            const filtered = products.filter(p => p.category === category);
            displayProducts(filtered);
        });
        container.appendChild(btn);
    });
}

function searchProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    if (!searchTerm) return displayProducts(products);
    const filtered = products.filter(p =>
        p.title.toLowerCase().includes(searchTerm) ||
        p.description.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
    );
    displayProducts(filtered);
}

// ==============================
// 👥 UTILISATEURS
// ==============================
function updateUserInterface() {
    const userActions = document.querySelector('.user-actions');
    if (currentUser) {
        userActions.innerHTML = `
            <span>Bonjour, ${currentUser.name}</span>
            <button id="logoutBtn" class="btn-danger">Déconnexion</button>
        `;
        document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    } else {
        userActions.innerHTML = `
            <button id="loginBtn" class="btn-primary">Se connecter</button>
            <button id="registerBtn" class="btn-primary">S'inscrire</button>
        `;
        document.getElementById('loginBtn').addEventListener('click', openLoginModal);
        document.getElementById('registerBtn').addEventListener('click', openRegisterModal);
    }
}

// ==============================
// 🔐 LOGIN / REGISTER / LOGOUT
// ==============================
async function handleLogin(e) {
    e.preventDefault();
    const form = new FormData(document.getElementById('loginForm'));
    try {
        const res = await fetch(`${BASE_URL}/api.php?action=login`, { method: 'POST', body: form });
        const data = await res.json();
        if (data.success) {
            currentUser = data.user;
            alert('Connexion réussie !');
            closeAllModals();
            updateUserInterface();
            loadProducts();
        } else alert(data.message);
    } catch (err) { alert('Erreur de connexion.'); console.error(err); }
}

async function handleRegister(e) {
    e.preventDefault();
    const form = new FormData(document.getElementById('registerForm'));
    try {
        const res = await fetch(`${BASE_URL}/api.php?action=register`, { method: 'POST', body: form });
        const data = await res.json();
        if (data.success) {
            currentUser = data.user;
            alert('Inscription réussie !');
            closeAllModals();
            updateUserInterface();
            loadProducts();
        } else alert(data.message);
    } catch (err) { alert('Erreur lors de l\'inscription.'); console.error(err); }
}

async function handleLogout() {
    try {
        const res = await fetch(`${BASE_URL}/api.php?action=logout`);
        const data = await res.json();
        if (data.success) {
            currentUser = null;
            updateUserInterface();
            loadProducts();
        }
    } catch (err) { console.error(err); }
}

// ==============================
// 🆕 AJOUT / SUPPRESSION PRODUIT
// ==============================
async function handleAddProduct(e) {
    e.preventDefault();
    if (!currentUser) return alert('Veuillez vous connecter.');
    const form = new FormData(document.getElementById('addProductForm'));
    form.append('user_id', currentUser.id);

    try {
        const res = await fetch(`${BASE_URL}/api.php?action=addProduct`, { method: 'POST', body: form });
        const data = await res.json();
        if (data.success) {
            alert('Produit ajouté !');
            closeAllModals();
            loadProducts();
        } else alert(data.message);
    } catch (err) { alert('Erreur d\'ajout.'); console.error(err); }
}

async function deleteProduct(id) {
    if (!confirm('Supprimer ce produit ?')) return;
    const form = new FormData();
    form.append('product_id', id);
    try {
        const res = await fetch(`${BASE_URL}/api.php?action=deleteProduct`, { method: 'POST', body: form });
        const data = await res.json();
        if (data.success) {
            alert('Produit supprimé.');
            loadProducts();
        } else alert(data.message);
    } catch (err) { alert('Erreur de suppression.'); console.error(err); }
}

// ==============================
// 🪟 MODALES
// ==============================
function openLoginModal() { closeAllModals(); document.getElementById('loginModal').style.display = 'flex'; }
function openRegisterModal() { closeAllModals(); document.getElementById('registerModal').style.display = 'flex'; }
function openAddProductModal() { if (!currentUser) return openLoginModal(); closeAllModals(); document.getElementById('addProductModal').style.display = 'flex'; }
function closeAllModals() { document.querySelectorAll('.modal').forEach(m => m.style.display = 'none'); }