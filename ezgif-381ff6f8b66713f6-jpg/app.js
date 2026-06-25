// Global state and constants
const TOTAL_FRAMES = 180;
const images = [];
let loadedCount = 0;
let currentFrameIndex = 0;
let lastRenderedFrame = -1;
let resizeTimeout;

// DOM Elements
const loader = document.getElementById('loader');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');
const scrollContainer = document.getElementById('animation-trigger');

// Overlays list
const overlays = [
    { el: document.getElementById('overlay-1'), start: 0.05, end: 0.22 },
    { el: document.getElementById('overlay-2'), start: 0.28, end: 0.45 },
    { el: document.getElementById('overlay-3'), start: 0.52, end: 0.68 },
    { el: document.getElementById('overlay-4'), start: 0.75, end: 0.92 }
];

// Helper to format frame numbers (e.g. 1 -> "001")
function formatFrameNumber(num) {
    return String(num).padStart(3, '0');
}

// Set canvas sizing
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderCanvasFrame(currentFrameIndex, true); // Force redraw on resize
}

// Render image on canvas with 'contain' fit math
function renderCanvasFrame(index, force = false) {
    if (index === lastRenderedFrame && !force) return;
    
    const img = images[index];
    if (!img || !img.complete) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    // Calculate aspect ratio fit (contain)
    const ratio = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight);
    
    // Scale and center the image
    const newWidth = imgWidth * ratio;
    const newHeight = imgHeight * ratio;
    const x = (canvasWidth - newWidth) / 2;
    const y = (canvasHeight - newHeight) / 2;
    
    ctx.drawImage(img, x, y, newWidth, newHeight);
    lastRenderedFrame = index;
}

// Preload all frames
function preloadFrames() {
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = `./ezgif-frame-${formatFrameNumber(i)}.jpg`;
        
        img.onload = () => {
            loadedCount++;
            const percent = Math.floor((loadedCount / TOTAL_FRAMES) * 100);
            progressBar.style.width = `${percent}%`;
            progressText.textContent = `${percent}%`;
            
            if (loadedCount === TOTAL_FRAMES) {
                setTimeout(() => onPreloadComplete(), 500); // Small buffer for visual polish
            }
        };
        
        img.onerror = () => {
            console.error(`Failed to load frame ${i}`);
            // Count error frames so loading can complete even if one is corrupt
            loadedCount++; 
            if (loadedCount === TOTAL_FRAMES) {
                onPreloadComplete();
            }
        };
        
        images.push(img);
    }
}

// Handle completion of preloading
async function onPreloadComplete() {
    loader.classList.add('fade-out');
    resizeCanvas();
    await loadCitiesAndAreas();
    setupScrollListener();
    setupSpiceSlider();
    setupOrderSubmit();
    setupLocationModal();
    setupCart();
}

// Scroll Handling
function setupScrollListener() {
    window.addEventListener('scroll', () => {
        const rect = scrollContainer.getBoundingClientRect();
        
        // Total scroll range of container
        const totalScrollRange = scrollContainer.offsetHeight - window.innerHeight;
        
        // Progress of scroll relative to container top (0 to 1)
        let progress = -rect.top / totalScrollRange;
        progress = Math.max(0, Math.min(1, progress));
        
        // Map progress to frame index
        currentFrameIndex = Math.floor(progress * (TOTAL_FRAMES - 1));
        
        // Draw frame
        requestAnimationFrame(() => renderCanvasFrame(currentFrameIndex));
        
        // Update overlays
        overlays.forEach(overlay => {
            if (progress >= overlay.start && progress <= overlay.end) {
                overlay.el.classList.add('active');
            } else {
                overlay.el.classList.remove('active');
            }
        });

        // Check modal trigger
        checkModalTrigger();
    });
}

// Spice Slider Logic
const spiceLevels = {
    1: {
        title: "MILD HERO",
        scoville: "2,500 SHU",
        desc: "All the flavor, none of the pain. Sweet bell peppers and a touch of mild jalapeño cream.",
        glow: "level-1",
        color: "var(--color-spice-mild)",
        particles: 8
    },
    2: {
        title: "FLAMIN' SPICY",
        scoville: "50,000 SHU",
        desc: "The standard SnackZilla heat. Warm, pleasant buzz with a kick that stays on your tongue.",
        glow: "level-2",
        color: "var(--color-spice-spicy)",
        particles: 25
    },
    3: {
        title: "INSANE INFERNO",
        scoville: "350,000 SHU",
        desc: "Warning: High heat ahead. Habanero mash and spicy cayenne dust. Tears will be shed!",
        glow: "level-3",
        color: "var(--color-spice-insane)",
        particles: 60
    },
    4: {
        title: "ZILLA FIRE STORM",
        scoville: "1,500,000 SHU",
        desc: "Warning: Pure Ghost Pepper and Carolina Reaper extract. We require a verbal waiver. Good luck.",
        glow: "level-4",
        color: "var(--color-spice-zilla)",
        particles: 130
    }
};

function setupSpiceSlider() {
    const slider = document.getElementById('spice-slider');
    const displayCard = document.getElementById('spice-display-card');
    const titleEl = document.getElementById('spice-level-title');
    const scovilleEl = document.getElementById('spice-scoville');
    const descEl = document.getElementById('spice-description');
    
    function updateSpiceWidget(val) {
        const config = spiceLevels[val];
        
        // Reset and apply level classes
        displayCard.className = "spice-display " + config.glow;
        
        // Update text
        titleEl.textContent = config.title;
        titleEl.style.color = config.color;
        scovilleEl.textContent = config.scoville;
        scovilleEl.style.color = config.color;
        descEl.textContent = config.desc;
        
        // Update slider track and thumb glow dynamically
        slider.style.background = `linear-gradient(to right, ${config.color} ${((val-1)/3)*100}%, rgba(255,255,255,0.05) ${((val-1)/3)*100}%)`;
        
        // Regenerate particles
        generateFlameParticles(config.particles, config.color);
    }
    
    // Initialize
    updateSpiceWidget(slider.value);
    
    slider.addEventListener('input', (e) => {
        updateSpiceWidget(e.target.value);
    });
}

// Dynamic flame particle generator using JS and CSS keyframes
function generateFlameParticles(count, color) {
    const container = document.getElementById('flame-particles');
    container.innerHTML = ''; // Clear old particles
    
    // Inject keyframes dynamically to make it self-contained
    let styleSheet = document.getElementById('dynamic-particles-style');
    if (!styleSheet) {
        styleSheet = document.createElement('style');
        styleSheet.id = 'dynamic-particles-style';
        document.head.appendChild(styleSheet);
    }
    
    styleSheet.innerHTML = `
        @keyframes float-spark {
            0% {
                transform: translateY(100%) translateX(0) scale(0.5);
                opacity: 0;
            }
            10% {
                opacity: 0.8;
            }
            90% {
                opacity: 0.4;
            }
            100% {
                transform: translateY(-20%) translateX(var(--drift)) scale(var(--scale));
                opacity: 0;
            }
        }
    `;
    
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        const drift = (Math.random() * 80 - 40) + 'px';
        const scale = (Math.random() * 1.5 + 0.5);
        const duration = (Math.random() * 1.8 + 1.2) + 's';
        const delay = (Math.random() * 2) + 's';
        const size = (Math.random() * 6 + 2) + 'px';
        const left = (Math.random() * 100) + '%';
        
        particle.style.position = 'absolute';
        particle.style.bottom = '-10px';
        particle.style.left = left;
        particle.style.width = size;
        particle.style.height = size;
        particle.style.backgroundColor = color;
        particle.style.borderRadius = '50%';
        particle.style.filter = `blur(1px) drop-shadow(0 0 6px ${color})`;
        particle.style.setProperty('--drift', drift);
        particle.style.setProperty('--scale', scale);
        particle.style.animation = `float-spark ${duration} infinite ease-out`;
        particle.style.animationDelay = delay;
        
        container.appendChild(particle);
    }
}

// Order Form logic (legacy - elements removed with checkout)
function setupOrderSubmit() {
    const submitBtn = document.getElementById('order-submit');
    const addressInput = document.getElementById('address-input');
    if (!submitBtn || !addressInput) return;
    
    submitBtn.addEventListener('click', () => {
        const address = addressInput.value.trim();
        if (address === '') {
            alert('Please enter a delivery address to order your burger!');
            addressInput.focus();
            return;
        }
        
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Preparing Grill... 🌶️';
        submitBtn.style.backgroundColor = 'var(--color-spice-mild)';
        submitBtn.style.boxShadow = '0 0 15px rgba(0, 255, 102, 0.4)';
        
        setTimeout(() => {
            submitBtn.textContent = 'On Its Way! 🚀';
            alert(`Your Flamin' Hot Burger is being prepared and will arrive at "${address}" in 20 minutes! Watch out for the heat! 🔥`);
            addressInput.value = '';
            
            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                submitBtn.style.backgroundColor = 'var(--color-primary)';
                submitBtn.style.boxShadow = '0 4px 15px var(--color-primary-glow)';
            }, 3000);
        }, 1500);
    });
}

// Location Modal Logic
const SUPABASE_URL = 'https://lvdugfxtutkylnjkcuje.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx2ZHVnZnh0dXRreWxuamtjdWplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MTE2NjEsImV4cCI6MjA5NzM4NzY2MX0.dokS1WmNSbNbgj_BaQp6de_sScu4CaUHi7BTYv0UoBk';

let cityAreas = {};

async function loadCitiesAndAreas() {
    try {
        // Fetch cities (without active filter to debug)
        const citiesRes = await fetch(`${SUPABASE_URL}/rest/v1/cities?select=*`, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
            }
        });
        
        if (!citiesRes.ok) {
            throw new Error(`Cities fetch failed: ${citiesRes.status} ${citiesRes.statusText}`);
        }
        
        const cities = await citiesRes.json();
        console.log('✓ Fetched cities:', cities);

        // Fetch areas (without active filter to debug)
        const areasRes = await fetch(`${SUPABASE_URL}/rest/v1/areas?select=*`, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
            }
        });
        
        if (!areasRes.ok) {
            throw new Error(`Areas fetch failed: ${areasRes.status} ${areasRes.statusText}`);
        }
        
        const areas = await areasRes.json();
        console.log('✓ Fetched areas:', areas);

        if (cities.length === 0) {
            console.warn('⚠️ No cities found in Supabase');
        }
        
        if (areas.length === 0) {
            console.warn('⚠️ No areas found in Supabase');
        }

        cities.forEach(city => {
            const matchingAreas = areas
                .filter(a => a.city_id === city.id)
                .map(a => a.name);
            cityAreas[city.name] = matchingAreas;
            console.log(`City "${city.name}" has ${matchingAreas.length} areas`);
        });

        console.log('✓ Successfully loaded cities and areas from Supabase:', cityAreas);
    } catch (err) {
        console.error('❌ Failed to load from Supabase:', err);
        console.log('Falling back to hardcoded data...');
        cityAreas = {
            Karachi: ['Clifton','DHA','Gulshan-e-Iqbal','PECHS','Saddar','Korangi','Nazimabad','North Nazimabad','Gulistan-e-Jauhar','Malir'],
            Hyderabad: ['Latifabad','Qasimabad','Sindh University Area','Autobahn Road','Thandi Sarak','Station Road','Hussainabad','Mozam Jahi Market','Pathan Colony','SITE Area']
        };
    }
}

let modalShown = false;
let selectedCity = '';
let selectedArea = '';

function setupLocationModal() {
    const modal = document.getElementById('location-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    const cityField = document.getElementById('city-field');
    const cityDisplay = document.getElementById('city-display');
    const areaField = document.getElementById('area-field');
    const areaDisplay = document.getElementById('area-display');
    const phoneField = document.getElementById('phone-field');
    const saveBtn = document.getElementById('save-location-btn');
    const delivToggle = document.getElementById('toggle-delivery');
    const pickupToggle = document.getElementById('toggle-pickup');
    const delivText = document.getElementById('delivering-to-text');
    const locatingBadge = document.getElementById('locating-badge');

    // Close modal
    closeBtn.addEventListener('click', hideModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });

    // Delivery / Pickup toggle
    delivToggle.addEventListener('click', () => {
        delivToggle.classList.add('active');
        pickupToggle.classList.remove('active');
    });

    pickupToggle.addEventListener('click', () => {
        pickupToggle.classList.add('active');
        delivToggle.classList.remove('active');
    });

    // City dropdown
    setupDropdown(cityField, cityDisplay, Object.keys(cityAreas), (value) => {
        selectedCity = value;
        selectedArea = '';
        areaDisplay.textContent = 'Select area';
        areaField.style.display = 'flex';
        updateDeliveringTo(delivText);

        // Rebuild area dropdown options
        const areaPanel = areaField.querySelector('.dropdown-panel');
        if (areaPanel) {
            areaPanel.innerHTML = '';
            cityAreas[value].forEach(area => {
                const opt = document.createElement('div');
                opt.className = 'dropdown-option';
                opt.textContent = area;
                opt.addEventListener('click', () => {
                    selectedArea = area;
                    areaDisplay.textContent = area;
                    areaPanel.querySelectorAll('.dropdown-option').forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');
                    areaPanel.classList.remove('open');
                    updateDeliveringTo(delivText);
                });
                areaPanel.appendChild(opt);
            });
        }
    });

    // Area dropdown
    setupDropdown(areaField, areaDisplay, [], (value) => {
        selectedArea = value;
        updateDeliveringTo(delivText);
    });

    // Save location
    saveBtn.addEventListener('click', () => {
        if (!selectedCity) {
            shakeField(cityField);
            return;
        }
        if (!selectedArea) {
            shakeField(areaField);
            return;
        }

        const phoneInput = document.getElementById('modal-phone');
        const phone = phoneInput.value.trim();

        // Phone validation: only digits, starts with 0, exactly 11 digits
        if (!phone) {
            shakeField(phoneField);
            return;
        }

        if (!/^\d+$/.test(phone)) {
            shakeField(phoneField);
            phoneInput.value = '';
            phoneInput.placeholder = 'Only numbers allowed!';
            return;
        }

        if (!phone.startsWith('0')) {
            shakeField(phoneField);
            phoneInput.value = '';
            phoneInput.placeholder = 'Must start with 0!';
            return;
        }

        if (phone.length !== 11) {
            shakeField(phoneField);
            phoneInput.value = '';
            phoneInput.placeholder = 'Must be 11 digits!';
            return;
        }

        // Store in localStorage for persistence
        localStorage.setItem('snackzilla_location', JSON.stringify({
            city: selectedCity,
            area: selectedArea,
            phone: phone
        }));

        // Sync to checkout fields
        syncModalToCheckout();

        // Recenter map to selected area
        recenterMapOnArea(selectedCity, selectedArea);

        hideModal();
    });

    // Check for saved location
    const saved = localStorage.getItem('snackzilla_location');

    // Phone input: strip non-digits, max 11 chars
    const phoneInput = document.getElementById('modal-phone');
    phoneInput.addEventListener('input', () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    });
    if (saved) {
        try {
            const data = JSON.parse(saved);
            selectedCity = data.city;
            selectedArea = data.area;
            cityDisplay.textContent = data.city;
            areaDisplay.textContent = data.area;
            document.getElementById('modal-phone').value = data.phone || '';
            delivText.textContent = `${data.area}, ${data.city}`;
            areaField.style.display = 'flex';
            locatingBadge.classList.add('complete');
            locatingBadge.querySelector('.locating-spinner')?.remove();
            locatingBadge.innerHTML = 'LOCATED';
        } catch (e) {
            // ignore parse errors
        }
    }

    // Clear location button
    document.getElementById('clear-location-btn').addEventListener('click', () => {
        localStorage.removeItem('snackzilla_location');
        selectedCity = '';
        selectedArea = '';
        cityDisplay.textContent = 'Select city';
        areaDisplay.textContent = 'Select area';
        document.getElementById('modal-phone').value = '';
        delivText.textContent = 'Select your area';
        areaField.style.display = 'none';
        locatingBadge.classList.remove('complete');
        locatingBadge.innerHTML = '<span class="locating-spinner"></span>LOCATING...';
        modalShown = false;
    });
}

function setupDropdown(fieldEl, displayEl, options, onSelect) {
    // Create dropdown panel
    const panel = document.createElement('div');
    panel.className = 'dropdown-panel';
    fieldEl.style.position = 'relative';
    fieldEl.appendChild(panel);

    // Populate options
    options.forEach(opt => {
        const div = document.createElement('div');
        div.className = 'dropdown-option';
        div.textContent = opt;
        div.addEventListener('click', () => {
            displayEl.textContent = opt;
            panel.querySelectorAll('.dropdown-option').forEach(o => o.classList.remove('selected'));
            div.classList.add('selected');
            panel.classList.remove('open');
            onSelect(opt);
        });
        panel.appendChild(div);
    });

    // Toggle panel
    fieldEl.addEventListener('click', (e) => {
        if (e.target.closest('.dropdown-option')) return;
        // Close other open panels
        document.querySelectorAll('.dropdown-panel.open').forEach(p => {
            if (p !== panel) p.classList.remove('open');
        });
        panel.classList.toggle('open');
    });
}

function updateDeliveringTo(el) {
    if (selectedCity && selectedArea) {
        el.textContent = `${selectedArea}, ${selectedCity}`;
    } else if (selectedCity) {
        el.textContent = selectedCity;
    } else {
        el.textContent = 'Not selected yet';
    }
}

function shakeField(el) {
    el.style.animation = 'none';
    el.offsetHeight; // reflow
    el.style.animation = 'shake 0.4s ease';
    el.style.borderColor = 'var(--color-primary)';
    setTimeout(() => {
        el.style.borderColor = '';
        el.style.animation = '';
    }, 600);
}

// Add shake keyframe
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-6px); }
        40% { transform: translateX(6px); }
        60% { transform: translateX(-4px); }
        80% { transform: translateX(4px); }
    }
`;
document.head.appendChild(shakeStyle);

function showModal() {
    const modal = document.getElementById('location-modal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    refreshModalFromSaved();
}

function refreshModalFromSaved() {
    try {
        const saved = JSON.parse(localStorage.getItem('snackzilla_location'));
        if (!saved) return;

        const cityDisplay = document.getElementById('city-display');
        const areaDisplay = document.getElementById('area-display');
        const delivText = document.getElementById('delivering-to-text');
        const areaField = document.getElementById('area-field');

        if (saved.city) {
            selectedCity = saved.city;
            if (cityDisplay) cityDisplay.textContent = saved.city;
            areaField.style.display = 'flex';

            // Rebuild area dropdown if city has areas
            if (cityAreas[saved.city]) {
                const areaPanel = areaField.querySelector('.dropdown-panel');
                if (areaPanel) {
                    areaPanel.innerHTML = '';
                    cityAreas[saved.city].forEach(area => {
                        const opt = document.createElement('div');
                        opt.className = 'dropdown-option';
                        if (area === saved.area) opt.classList.add('selected');
                        opt.textContent = area;
                        opt.addEventListener('click', () => {
                            selectedArea = area;
                            areaDisplay.textContent = area;
                            areaPanel.querySelectorAll('.dropdown-option').forEach(o => o.classList.remove('selected'));
                            opt.classList.add('selected');
                            areaPanel.classList.remove('open');
                            updateDeliveringTo(delivText);
                        });
                        areaPanel.appendChild(opt);
                    });
                }
            }
        }

        if (saved.area) {
            selectedArea = saved.area;
            if (areaDisplay) areaDisplay.textContent = saved.area;
        }

        if (saved.area && saved.city && delivText) {
            delivText.textContent = `${saved.area}, ${saved.city}`;
        }

        if (saved.phone) {
            document.getElementById('modal-phone').value = saved.phone;
        }
    } catch (e) {}
}

function hideModal() {
    const modal = document.getElementById('location-modal');
    modal.classList.remove('show');
    document.body.style.overflow = '';
    syncModalToCheckout();
}

// Show modal after scroll animation completes (at ~90% progress)
function checkModalTrigger() {
    if (modalShown) return;
    const rect = scrollContainer.getBoundingClientRect();
    const totalScrollRange = scrollContainer.offsetHeight - window.innerHeight;
    let progress = -rect.top / totalScrollRange;
    progress = Math.max(0, Math.min(1, progress));

    if (progress >= 0.85) {
        modalShown = true;
        const hasSaved = localStorage.getItem('snackzilla_location');
        if (!hasSaved) {
            setTimeout(() => showModal(), 400);
        }
    }
}

// Window Event Listeners
window.addEventListener('resize', () => {
    // Debounce resize to prevent laggy draw calls
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resizeCanvas, 100);
});

// =============================================
// CART SYSTEM
// =============================================
const CART_STORAGE_KEY = 'snackzilla_cart';
const DELIVERY_FEE = 150;
const CASH_TAX_RATE = 0.15;
const CARD_TAX_RATE = 0.075;
let selectedPaymentMethod = 'cash';
let cart = [];

const allMenuItems = [
    { id: 'cheetos-smash', name: 'Cheetos Smash Chicken Burger', price: 629, emoji: '🍔', cat: 'Burgers' },
    { id: 'double-trouble', name: 'Double Trouble Mutton Smash', price: 720, emoji: '🍔', cat: 'Burgers' },
    { id: 'flamin-hot', name: "Flamin' Hot Chicken Smash", price: 570, emoji: '🍔', cat: 'Burgers' },
    { id: 'huncai-mutton', name: 'Huncai Mutton Rolla', price: 720, emoji: '🌯', cat: 'Rolls' },
    { id: 'lays-crunch', name: "Lay's Crunch Chicken Roll", price: 680, emoji: '🌯', cat: 'Rolls' },
    { id: 'dynamite-chicken', name: 'Dynamite Chicken Rolla', price: 570, emoji: '🌯', cat: 'Rolls' }
];

function setupCart() {
    loadCart();
    renderCart();
    setupCheckout();
    setupCheckoutObserver();
    setupPaymentToggle();

    document.getElementById('cart-btn').addEventListener('click', openCart);
    document.getElementById('cart-overlay').addEventListener('click', closeCart);
    document.getElementById('floating-cart-view').addEventListener('click', openCart);
    document.getElementById('cart-clear-btn').addEventListener('click', clearCart);
    document.getElementById('cart-checkout-btn').addEventListener('click', checkout);

    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.menu-card');
            addToCart({
                id: card.dataset.id,
                name: card.dataset.name,
                price: parseInt(card.dataset.price),
                emoji: card.querySelector('.card-image-placeholder').textContent.trim()
            });
            // Button pop animation
            btn.classList.add('added');
            btn.textContent = '✓';
            setTimeout(() => {
                btn.classList.remove('added');
                btn.textContent = '+';
            }, 800);
            // Cart bump
            const cartBtn = document.getElementById('cart-btn');
            cartBtn.classList.add('bump');
            setTimeout(() => cartBtn.classList.remove('bump'), 300);
        });
    });
}

function loadCart() {
    try {
        const saved = localStorage.getItem(CART_STORAGE_KEY);
        if (saved) cart = JSON.parse(saved);
    } catch (e) { cart = []; }
}

function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function addToCart(item) {
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id: item.id, name: item.name, price: item.price, emoji: item.emoji, qty: 1 });
    }
    saveCart();
    renderCart();

    const countEl = document.getElementById('cart-count');
    countEl.classList.add('cart-pop');
    setTimeout(() => countEl.classList.remove('cart-pop'), 300);
}

function removeFromCart(id) {
    cart = cart.filter(c => c.id !== id);
    saveCart();
    renderCart();
}

function updateQty(id, delta) {
    const item = cart.find(c => c.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
        removeFromCart(id);
        return;
    }
    saveCart();
    renderCart();
}

function clearCart() {
    cart = [];
    saveCart();
    renderCart();
}

function getCartTotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
}

function renderCart() {
    const cartItemsEl = document.getElementById('cart-items');
    const cartEmptyEl = document.getElementById('cart-empty');
    const cartFooterEl = document.getElementById('cart-footer');
    const cartCountEl = document.getElementById('cart-count');
    const floatingBar = document.getElementById('floating-cart-bar');
    const totalCount = cart.reduce((s, c) => s + c.qty, 0);

    // Update badge
    cartCountEl.textContent = totalCount;
    if (totalCount > 0) {
        cartCountEl.classList.add('show');
    } else {
        cartCountEl.classList.remove('show');
    }

    // Show/hide empty state
    if (cart.length === 0) {
        cartEmptyEl.style.display = 'block';
        cartFooterEl.style.display = 'none';
        floatingBar.style.display = 'none';
        cartItemsEl.querySelectorAll('.cart-item').forEach(el => el.remove());
        renderSuggestions();
        return;
    }

    cartEmptyEl.style.display = 'none';
    cartFooterEl.style.display = 'block';
    floatingBar.style.display = 'flex';

    // Build items HTML
    let itemsHTML = '';
    cart.forEach(item => {
        itemsHTML += `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-image">${item.emoji}</div>
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-meta">Item &bull; ${item.qty}x ${item.name}</div>
                    <div class="cart-item-controls">
                        <button class="cart-qty-btn" onclick="updateQty('${item.id}', -1)">&#8722;</button>
                        <span class="cart-qty">${item.qty}</span>
                        <button class="cart-qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
                    </div>
                </div>
                <div class="cart-item-price">Rs. ${(item.price * item.qty).toLocaleString()}</div>
                <button class="cart-item-delete" onclick="removeFromCart('${item.id}')">&#128465;</button>
            </div>
        `;
    });

    cartItemsEl.querySelectorAll('.cart-item').forEach(el => el.remove());
    cartItemsEl.insertAdjacentHTML('beforeend', itemsHTML);

    // Update totals
    const subtotal = getCartTotal();
    const taxRate = getTaxRate();
    const tax = Math.round(subtotal * taxRate);
    const total = subtotal + tax + DELIVERY_FEE;
    const taxPercent = selectedPaymentMethod === 'card' ? '7.5%' : '15%';

    document.getElementById('cart-subtotal').textContent = `Rs. ${subtotal.toLocaleString()}`;
    document.getElementById('cart-tax-label').textContent = `Incl. Tax (${taxPercent})`;
    document.getElementById('cart-tax').textContent = `Rs. ${tax.toLocaleString()}`;
    document.getElementById('cart-delivery').textContent = `Rs. ${DELIVERY_FEE}`;
    document.getElementById('cart-total').textContent = `Rs. ${total.toLocaleString()}`;
    document.getElementById('floating-cart-total').textContent = `Rs. ${total.toLocaleString()}`;

    renderSuggestions();
}

function renderSuggestions() {
    const strip = document.getElementById('cart-suggestions-strip');
    const cartIds = cart.map(c => c.id);
    const suggestions = allMenuItems.filter(item => !cartIds.includes(item.id));

    // If all items are in cart, show some anyway
    const items = suggestions.length > 0 ? suggestions : allMenuItems;

    strip.innerHTML = items.map(item => `
        <div class="suggestion-card" onclick="addToCart(${JSON.stringify(item).replace(/"/g, '&quot;')})">
            <div class="suggestion-card-emoji">${item.emoji}</div>
            <div class="suggestion-card-name">${item.name}</div>
            <div class="suggestion-card-price">Rs. ${item.price}</div>
        </div>
    `).join('');
}

function getTaxRate() {
    return selectedPaymentMethod === 'card' ? CARD_TAX_RATE : CASH_TAX_RATE;
}

function setupPaymentToggle() {
    const cashBtn = document.getElementById('payment-cash');
    const cardBtn = document.getElementById('payment-card');
    if (!cashBtn || !cardBtn) return;

    cashBtn.addEventListener('click', () => {
        selectedPaymentMethod = 'cash';
        cashBtn.classList.add('active');
        cardBtn.classList.remove('active');
        renderCart();
    });

    cardBtn.addEventListener('click', () => {
        selectedPaymentMethod = 'card';
        cardBtn.classList.add('active');
        cashBtn.classList.remove('active');
        renderCart();
    });
}

function openCart() {
    document.getElementById('cart-panel').classList.add('show');
    document.getElementById('cart-overlay').classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    document.getElementById('cart-panel').classList.remove('show');
    document.getElementById('cart-overlay').classList.remove('show');
    document.body.style.overflow = '';
}

function checkout() {
    closeCart();
    setTimeout(() => {
        syncModalToCheckout();
        document.getElementById('checkout').scrollIntoView({ behavior: 'smooth' });
        updateCheckoutSummary();
    }, 300);
}

function setupCheckout() {
    const confirmBtn = document.getElementById('checkout-confirm-btn');
    const successBtn = document.getElementById('checkout-success-btn');
    const editLocation = document.getElementById('checkout-edit-location');
    const phoneInput = document.getElementById('checkout-phone');

    // Phone input: strip non-digits, max 11 chars
    phoneInput.addEventListener('input', () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    });

    // Pre-fill phone from modal if saved
    const saved = localStorage.getItem('snackzilla_location');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            if (data.phone) document.getElementById('checkout-phone').value = data.phone;
        } catch (e) {}
    }

    confirmBtn.addEventListener('click', async () => {
        const errorEl = document.getElementById('checkout-error-message');
        if (errorEl) errorEl.textContent = '';

        const name = document.getElementById('checkout-name').value.trim();
        const phone = document.getElementById('checkout-phone').value.trim();
        const house = document.getElementById('checkout-house').value.trim();
        const street = document.getElementById('checkout-street').value.trim();

        if (!name) { shakeField(document.getElementById('checkout-name').parentElement); return; }
        if (!phone || !/^\d{11}$/.test(phone) || !phone.startsWith('0')) {
            shakeField(document.getElementById('checkout-phone').parentElement); return;
        }

        const address = localStorage.getItem('snackzilla_location');
        if (!address) { shakeField(document.querySelector('.checkout-address-display')); return; }

        if (cart.length === 0) {
            if (errorEl) errorEl.textContent = 'Your cart is empty. Please add items before placing an order.';
            return;
        }

        // Loading state
        confirmBtn.classList.add('loading');
        confirmBtn.disabled = true;

        try {
            const orderId = await saveOrderToSupabase({ name, phone, house, street });

            try {
                await sendTelegramOrderNotification(orderId);
            } catch (telegramErr) {
                console.error('Telegram notification failed:', telegramErr);
            }

            confirmBtn.classList.remove('loading');
            confirmBtn.disabled = false;
            document.getElementById('checkout-success').classList.add('show');
            document.body.style.overflow = 'hidden';
            clearCart();
        } catch (err) {
            console.error('Order save failed:', err);
            confirmBtn.classList.remove('loading');
            confirmBtn.disabled = false;
            const message = err.message || 'Unknown error';
            if (errorEl) {
                errorEl.textContent = `Could not place your order: ${message}`;
            } else {
                alert(`Could not place your order: ${message}`);
            }
        }
    });

    successBtn.addEventListener('click', () => {
        document.getElementById('checkout-success').classList.remove('show');
        document.body.style.overflow = '';
        // Reset form
        document.getElementById('checkout-name').value = '';
        document.getElementById('checkout-phone').value = '';
        document.getElementById('checkout-email').value = '';
        document.getElementById('checkout-house').value = '';
        document.getElementById('checkout-street').value = '';
        document.getElementById('checkout-instructions').value = '';
        document.getElementById('hero').scrollIntoView({ behavior: 'smooth' });
    });

    editLocation.addEventListener('click', () => {
        showModal();
    });
}

async function saveOrderToSupabase({ name, phone, house, street }) {
    const savedLocation = JSON.parse(localStorage.getItem('snackzilla_location') || '{}');
    const addressParts = [house, street, savedLocation.area, savedLocation.city].filter(Boolean);
    const subtotal = getCartTotal();
    const tax = Math.round(subtotal * getTaxRate());
    const total = subtotal + tax + DELIVERY_FEE;
    const orderId = crypto.randomUUID();

    const order = {
        id: orderId,
        customer_name: name,
        phone: phone,
        address: addressParts.join(', '),
        latitude: savedLocation.lat || null,
        longitude: savedLocation.lng || null,
        cart_items: cart,
        subtotal: subtotal,
        delivery_fee: DELIVERY_FEE,
        total: total,
        payment_method: selectedPaymentMethod
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: 'POST',
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
        },
        body: JSON.stringify(order)
    });

    if (!res.ok) {
        const errorText = await res.text();
        let message = errorText || `Supabase insert failed with status ${res.status}`;
        try {
            const parsed = JSON.parse(errorText);
            message = parsed.message || parsed.details || message;
        } catch (e) {}
        throw new Error(message);
    }

    return orderId;
}

async function sendTelegramOrderNotification(orderId) {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-telegram-order`, {
        method: 'POST',
        headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ order_id: orderId })
    });

    const result = await res.json().catch(() => ({}));
    if (!res.ok || result.success === false) {
        throw new Error(result.error || `Telegram function failed with status ${res.status}`);
    }

    return result;
}

function updateCheckoutSummary() {
    const itemsEl = document.getElementById('checkout-summary-items');
    if (!itemsEl) return;

    const subtotal = getCartTotal();
    const taxRate = getTaxRate();
    const tax = Math.round(subtotal * taxRate);
    const total = subtotal + tax + DELIVERY_FEE;
    const taxPercent = selectedPaymentMethod === 'card' ? '7.5%' : '15%';

    let itemsHTML = '';
    cart.forEach(item => {
        itemsHTML += `
            <div class="checkout-summary-item">
                <span class="checkout-summary-item-emoji">${item.emoji}</span>
                <span class="checkout-summary-item-name">${item.name}</span>
                <span class="checkout-summary-item-qty">${item.qty}x</span>
                <span class="checkout-summary-item-price">Rs. ${(item.price * item.qty).toLocaleString()}</span>
            </div>
        `;
    });
    itemsEl.innerHTML = itemsHTML;

    document.getElementById('checkout-items-total').textContent = `Rs. ${subtotal.toLocaleString()}`;
    document.getElementById('checkout-tax-label').textContent = `Tax (${taxPercent})`;
    document.getElementById('checkout-tax').textContent = `Rs. ${tax.toLocaleString()}`;
    document.getElementById('checkout-delivery-fee').textContent = `Rs. ${DELIVERY_FEE}`;
    document.getElementById('checkout-grand-total').textContent = `Rs. ${total.toLocaleString()}`;
}

// =============================================
// LEAFLET MAP
// =============================================
let checkoutMap = null;
let checkoutMarker = null;

const areaCoords = {
    // Karachi
    'Clifton':        [24.8047, 67.0084],
    'DHA':            [24.8031, 67.0655],
    'Gulshan-e-Iqbal':[24.9200, 67.0894],
    'PECHS':          [24.8642, 67.0553],
    'Saddar':         [24.8614, 67.0097],
    'Korangi':        [24.8575, 67.1022],
    'Nazimabad':      [24.8944, 67.0283],
    'North Nazimabad':[24.8936, 67.0361],
    'Gulistan-e-Jauhar':[24.9183, 67.0883],
    'Malir':          [24.8607, 67.0011],
    // Hyderabad
    'Latifabad':      [25.3792, 68.3672],
    'Qasimabad':      [25.3670, 68.3752],
    'Sindh University Area': [25.3900, 68.3200],
    'Autobahn Road':  [25.3850, 68.3500],
    'Thandi Sarak':   [25.3745, 68.3600],
    'Station Road':   [25.3720, 68.3650],
    'Hussainabad':    [25.3780, 68.3580],
    'Mozam Jahi Market':[25.3760, 68.3620],
    'Pathan Colony':  [25.3810, 68.3540],
    'SITE Area':      [25.3690, 68.3800],
    // Supabase dynamic areas - Hyderabad
    'Abdullah Mall':  [25.3720, 68.3700],
    'Defence 2':      [25.3650, 68.3750],
    'Defence 1':      [25.3670, 68.3730],
    'Defence 3':      [25.3630, 68.3770],
    'Defence 4':      [25.3610, 68.3790],
    'Defence 5':      [25.3590, 68.3810],
    'Venhurst':       [25.3830, 68.3520],
    'Wadhu Wah':      [25.3800, 68.3550],
    'Sindh Islamic Center':[25.3750, 68.3620],
    'Autobahn':       [25.3850, 68.3500],
};

const cityCenters = {
    'karachi':    [24.8607, 67.0011],
    'hyderabad':  [25.3850, 68.3500],
};

function getAreaCoords(city, area) {
    // Try exact area match first
    if (area && areaCoords[area]) return areaCoords[area];
    // Try case-insensitive area match
    if (area) {
        const areaLower = area.toLowerCase();
        for (const [key, val] of Object.entries(areaCoords)) {
            if (key.toLowerCase() === areaLower) return val;
        }
    }
    // Fallback to city center (case-insensitive)
    if (city) {
        const cityLower = city.toLowerCase();
        if (cityCenters[cityLower]) return cityCenters[cityLower];
    }
    return [24.8607, 67.0011];
}

function initCheckoutMap() {
    const mapContainer = document.getElementById('checkout-map');
    if (!mapContainer || checkoutMap) return;

    const defaultLat = 24.8607;
    const defaultLng = 67.0011;

    let lat = defaultLat;
    let lng = defaultLng;
    let zoom = 15;
    try {
        const saved = JSON.parse(localStorage.getItem('snackzilla_location'));
        if (saved && saved.lat && saved.lng) {
            lat = saved.lat;
            lng = saved.lng;
        } else if (saved && saved.city) {
            const coords = getAreaCoords(saved.city, saved.area);
            lat = coords[0];
            lng = coords[1];
        }
    } catch (e) {}

    checkoutMap = L.map('checkout-map', {
        center: [lat, lng],
        zoom: zoom,
        zoomControl: true,
        attributionControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19
    }).addTo(checkoutMap);

    const markerIcon = L.divIcon({
        className: 'snackzilla-marker',
        html: '<div class="snackzilla-marker-inner"></div>',
        iconSize: [28, 40],
        iconAnchor: [14, 40],
        popupAnchor: [0, -42]
    });

    checkoutMarker = L.marker([lat, lng], { icon: markerIcon })
        .addTo(checkoutMap)
        .bindPopup('Your delivery location')
        .openPopup();

    updateCoordsDisplay(lat, lng);

    checkoutMap.on('click', (e) => {
        const { lat: newLat, lng: newLng } = e.latlng;

        if (checkoutMarker) {
            checkoutMarker.setLatLng([newLat, newLng]);
        } else {
            checkoutMarker = L.marker([newLat, newLng], { icon: markerIcon })
                .addTo(checkoutMap)
                .bindPopup('Your delivery location')
                .openPopup();
        }

        try {
            const saved = JSON.parse(localStorage.getItem('snackzilla_location') || '{}');
            saved.lat = newLat;
            saved.lng = newLng;
            localStorage.setItem('snackzilla_location', JSON.stringify(saved));
        } catch (e) {}

        updateCoordsDisplay(newLat, newLng);
    });

    setTimeout(() => {
        checkoutMap.invalidateSize();
    }, 300);
}

function recenterMapOnArea(city, area) {
    if (!checkoutMap) {
        initCheckoutMap();
    }
    if (!checkoutMap) return;
    const coords = getAreaCoords(city, area);
    checkoutMap.setView(coords, 15, { animate: true });

    if (checkoutMarker) {
        checkoutMarker.setLatLng(coords).openPopup();
    }

    try {
        const saved = JSON.parse(localStorage.getItem('snackzilla_location') || '{}');
        saved.lat = coords[0];
        saved.lng = coords[1];
        localStorage.setItem('snackzilla_location', JSON.stringify(saved));
    } catch (e) {}

    updateCoordsDisplay(coords[0], coords[1]);
}

function updateCoordsDisplay(lat, lng) {
    const el = document.getElementById('checkout-coords-value');
    if (el) {
        el.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        el.classList.add('has-value');
    }
}

function setupCheckoutObserver() {
    const checkoutSection = document.getElementById('checkout');
    if (!checkoutSection) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                loadCart();
                updateCheckoutSummary();
                syncModalToCheckout();
                initCheckoutMap();
            }
        });
    }, { threshold: 0.1 });

    observer.observe(checkoutSection);
}

function populateCheckoutAddress() {
    const display = document.getElementById('checkout-delivery-address');
    try {
        const saved = JSON.parse(localStorage.getItem('snackzilla_location'));
        if (saved && saved.area && saved.city) {
            display.textContent = `${saved.area}, ${saved.city}`;
        }
    } catch (e) {
        display.textContent = 'No address selected';
    }
}

function syncModalToCheckout() {
    try {
        const saved = JSON.parse(localStorage.getItem('snackzilla_location'));
        if (!saved) return;

        const checkoutPhone = document.getElementById('checkout-phone');
        if (checkoutPhone && saved.phone) {
            checkoutPhone.value = saved.phone;
        }

        populateCheckoutAddress();

        // Recenter map if it's already initialized
        if (saved.city) {
            recenterMapOnArea(saved.city, saved.area);
        }
    } catch (e) {}
}

// Kick off loader
document.addEventListener('DOMContentLoaded', () => {
    preloadFrames();
});
