// ===== MAIN JAVASCRIPT =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('Khoebong Enhanced Prototype loaded');
    
    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Initialize popovers
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
    
    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
    
    // Back to top button
    const backToTopBtn = document.createElement('button');
    backToTopBtn.className = 'back-to-top';
    backToTopBtn.innerHTML = '<i class="fas fa-chevron-up"></i>';
    document.body.appendChild(backToTopBtn);
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 300) {
            backToTopBtn.classList.add('show');
        } else {
            backToTopBtn.classList.remove('show');
        }
    });
    
    backToTopBtn.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
    
    // Search form submission
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const searchQuery = document.getElementById('searchQuery').value;
            const location = document.getElementById('location').value;
            const category = document.getElementById('category').value;
            
            if (!searchQuery.trim()) {
                showToast('Please enter a search term', 'warning');
                return;
            }
            
            // Show loading state
            const searchBtn = document.querySelector('.search-btn');
            const originalText = searchBtn.innerHTML;
            searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
            searchBtn.disabled = true;
            
            // Simulate API call
            setTimeout(() => {
                searchBtn.innerHTML = originalText;
                searchBtn.disabled = false;
                showToast(`Searching for "${searchQuery}" in ${location}`, 'success');
                
                // In a real app, this would redirect to search results page
                window.location.href = `search.html?q=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(location)}&category=${encodeURIComponent(category)}`;
            }, 1500);
        });
    }
    
    // Plan selection
    const planCards = document.querySelectorAll('.plan-card');
    planCards.forEach(card => {
        card.addEventListener('click', function() {
            const planType = this.getAttribute('data-plan');
            selectPlan(planType);
        });
    });
    
    // Business contact buttons
    const contactBtns = document.querySelectorAll('.contact-btn');
    contactBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const businessName = this.getAttribute('data-business');
            const phone = this.getAttribute('data-phone');
            
            // Show contact options modal
            showContactOptions(businessName, phone);
        });
    });
    
    // Newsletter subscription
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('newsletterEmail').value;
            
            if (!validateEmail(email)) {
                showToast('Please enter a valid email address', 'error');
                return;
            }
            
            // Simulate subscription
            const subscribeBtn = document.querySelector('.newsletter-btn');
            subscribeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            subscribeBtn.disabled = true;
            
            setTimeout(() => {
                subscribeBtn.innerHTML = 'Subscribe';
                subscribeBtn.disabled = false;
                showToast('Thank you for subscribing to our newsletter!', 'success');
                document.getElementById('newsletterEmail').value = '';
            }, 2000);
        });
    }
    
    // Animate elements on scroll
    const animatedElements = document.querySelectorAll('.feature-card, .plan-card, .business-card');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
            }
        });
    }, { threshold: 0.1 });
    
    animatedElements.forEach(element => {
        observer.observe(element);
    });
    
    // Update visitor count (mock data)
    updateVisitorStats();
    
    // Initialize counters
    initializeCounters();
});

// ===== HELPER FUNCTIONS =====

// Show toast notification
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div class="toast-icon">
            ${type === 'success' ? '<i class="fas fa-check-circle"></i>' : 
              type === 'error' ? '<i class="fas fa-exclamation-circle"></i>' :
              type === 'warning' ? '<i class="fas fa-exclamation-triangle"></i>' :
              '<i class="fas fa-info-circle"></i>'}
        </div>
        <div class="toast-message">${message}</div>
        <button class="toast-close"><i class="fas fa-times"></i></button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
    
    // Close button functionality
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.remove();
    });
}

function createToastContainer() {
    const container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}

// Email validation
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Plan selection
function selectPlan(planType) {
    const plans = {
        'free': 'Free Plan',
        'premium': 'Premium Plan',
        'custom': 'Custom Plan'
    };
    
    showToast(`Selected: ${plans[planType]}`, 'success');
    
    // Redirect to plan page
    setTimeout(() => {
        if (planType === 'free') {
            window.location.href = 'free-plan.html';
        } else if (planType === 'premium') {
            window.location.href = 'premium-plan.html';
        } else {
            window.location.href = 'premium-plan.html?plan=custom';
        }
    }, 1000);
}

// Contact options modal
function showContactOptions(businessName, phone) {
    // Create modal
    const modalHTML = `
        <div class="modal fade" id="contactModal" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Contact ${businessName}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="contact-options">
                            <button class="contact-option-btn whatsapp" onclick="contactViaWhatsApp('${phone}')">
                                <i class="fab fa-whatsapp"></i> WhatsApp
                            </button>
                            <button class="contact-option-btn call" onclick="contactViaCall('${phone}')">
                                <i class="fas fa-phone"></i> Call
                            </button>
                            <button class="contact-option-btn email" onclick="contactViaEmail('${businessName}')">
                                <i class="fas fa-envelope"></i> Email
                            </button>
                        </div>
                        <p class="mt-3 text-muted">Phone: ${phone}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal
    const existingModal = document.getElementById('contactModal');
    if (existingModal) existingModal.remove();
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('contactModal'));
    modal.show();
}

// Contact methods
function contactViaWhatsApp(phone) {
    window.open(`https://wa.me/${phone}`, '_blank');
}

function contactViaCall(phone) {
    window.location.href = `tel:${phone}`;
}

function contactViaEmail(businessName) {
    window.location.href = `mailto:info@khoebong.com?subject=Contact ${businessName}`;
}

// Update visitor statistics
function updateVisitorStats() {
    const stats = {
        businesses: 850,
        visitors: 12500,
        premium: 420
    };
    
    // Animate counters
    Object.keys(stats).forEach(key => {
        const element = document.getElementById(`${key}Count`);
        if (element) {
            animateCounter(element, stats[key]);
        }
    });
}

// Animate counter
function animateCounter(element, target) {
    let current = 0;
    const increment = target / 100;
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current).toLocaleString();
    }, 20);
}

// Initialize counters on page
function initializeCounters() {
    // Add counter animation to any elements with data-count attribute
    const counters = document.querySelectorAll('[data-count]');
    counters.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-count'));
        animateCounter(counter, target);
    });
}

// Business search function
function searchBusinesses(query, location, category) {
    // In a real application, this would be an API call
    console.log(`Searching for: ${query}, Location: ${location}, Category: ${category}`);
    
    // Mock results
    const mockResults = [
        {
            id: 1,
            name: 'Pizza Express Lesotho',
            location: 'Maseru',
            phone: '+26656560456',
            category: 'Food & Restaurant',
            premium: true
        },
        {
            id: 2,
            name: 'Tech Solutions Lesotho',
            location: 'Maseru',
            phone: '+26650123456',
            category: 'Technology',
            premium: true
        }
    ];
    
    return mockResults;
}

// Feature detection
function checkBrowserFeatures() {
    const features = {
        geolocation: 'geolocation' in navigator,
        localStorage: 'localStorage' in window,
        serviceWorker: 'serviceWorker' in navigator,
        webp: document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0
    };
    
    console.log('Browser features:', features);
    return features;
}

// Initialize feature detection
checkBrowserFeatures();
