// Global Variables
let currentLanguage = 'pt';
let currentTheme = 'dark';

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const languageToggle = document.getElementById('language-toggle');
const body = document.body;
const matrixCanvas = document.getElementById('matrix-canvas');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    startMatrixAnimation();
    setupScrollAnimations();
    setupTypingAnimations();
});

// Initialize application
function initializeApp() {
    // Load saved preferences
    const savedTheme = localStorage.getItem('theme');
    const savedLanguage = localStorage.getItem('language');
    
    if (savedTheme) {
        currentTheme = savedTheme;
        applyTheme();
    }
    
    if (savedLanguage) {
        currentLanguage = savedLanguage;
        applyLanguage();
    }
    
    // Set initial theme
    applyTheme();
    applyLanguage();
}

// Setup event listeners
function setupEventListeners() {
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
    
    // Language toggle
    languageToggle.addEventListener('click', toggleLanguage);
    
    // Smooth scrolling for navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    
    // Hero buttons
    const viewProjectsBtn = document.querySelector('.btn-primary');
    if (viewProjectsBtn) {
        viewProjectsBtn.addEventListener('click', function() {
            document.querySelector('#projects').scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    }
    
    const downloadCVBtn = document.querySelector('.btn-secondary');
    if (downloadCVBtn) {
        downloadCVBtn.addEventListener('click', function() {
            downloadCV();
        });
    }
}

// Theme Management
function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme();
    localStorage.setItem('theme', currentTheme);
}

function applyTheme() {
    body.setAttribute('data-theme', currentTheme);
    
    const themeIcon = themeToggle.querySelector('i');
    if (currentTheme === 'dark') {
        themeIcon.className = 'fas fa-moon';
    } else {
        themeIcon.className = 'fas fa-sun';
    }
}

// Language Management
function toggleLanguage() {
    currentLanguage = currentLanguage === 'pt' ? 'en' : 'pt';
    applyLanguage();
    localStorage.setItem('language', currentLanguage);
}

function applyLanguage() {
    const elements = document.querySelectorAll('[data-pt][data-en]');
    elements.forEach(element => {
        const text = currentLanguage === 'pt' ? 
            element.getAttribute('data-pt') : 
            element.getAttribute('data-en');
        element.textContent = text;
    });
    
    // Update HTML lang attribute
    document.documentElement.lang = currentLanguage === 'pt' ? 'pt-BR' : 'en';
    
    // Update page title
    document.title = currentLanguage === 'pt' ? 
        'CyberSec Portfolio' : 
        'CyberSec Portfolio';
}

// Matrix Background Animation
function startMatrixAnimation() {
    if (!matrixCanvas) return;
    
    const ctx = matrixCanvas.getContext('2d');
    const canvas = matrixCanvas;
    
    // Set canvas size
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Matrix characters
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()_+-=[]{}|;':\",./<>?";
    const charArray = chars.split("");
    
    const fontSize = 14;
    const columns = canvas.width / fontSize;
    const drops = [];
    
    // Initialize drops
    for (let i = 0; i < columns; i++) {
        drops[i] = 1;
    }
    
    function drawMatrix() {
        // Black background with opacity
        ctx.fillStyle = 'rgba(10, 10, 10, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Green text
        ctx.fillStyle = '#00ff41';
        ctx.font = fontSize + 'px JetBrains Mono';
        
        for (let i = 0; i < drops.length; i++) {
            const text = charArray[Math.floor(Math.random() * charArray.length)];
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }
    
    setInterval(drawMatrix, 50);
}

// Scroll Animations
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const animatedElements = document.querySelectorAll('.project-card, .cert-card, .stat-card, .skill-category');
    animatedElements.forEach(el => {
        el.classList.add('fade-in');
        observer.observe(el);
    });
}

// Typing Animations
function setupTypingAnimations() {
    const typingElements = document.querySelectorAll('.typing-text');
    
    typingElements.forEach(element => {
        const text = element.textContent;
        element.textContent = '';
        element.style.borderRight = '2px solid #00ff41';
        
        let i = 0;
        const typeWriter = () => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 100);
            } else {
                // Keep cursor blinking
                setInterval(() => {
                    element.style.borderRight = element.style.borderRight === 'none' ? '2px solid #00ff41' : 'none';
                }, 500);
            }
        };
        
        // Start typing after a delay
        setTimeout(typeWriter, 1000);
    });
}


// CV Download Function
function downloadCV() {
    try {
        // Create a link element
        const link = document.createElement('a');
        link.href = 'cv-felipe-turini.pdf';
        link.download = 'Felipe_Turini_CV.pdf';
        
        // Append to body, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show success notification
        showNotification('CV baixado com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao baixar CV:', error);
        showNotification('Erro ao baixar CV. Tente novamente.', 'error');
    }
}


// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    let iconClass = 'info-circle';
    if (type === 'success') iconClass = 'check-circle';
    if (type === 'error') iconClass = 'exclamation-triangle';
    
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${iconClass}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles
    let backgroundColor = '#00d4ff'; // default blue
    if (type === 'success') backgroundColor = '#00ff41'; // green
    if (type === 'error') backgroundColor = '#ff0080'; // pink/red
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${backgroundColor};
        color: #0a0a0a;
        padding: 15px 20px;
        border-radius: 8px;
        font-family: 'JetBrains Mono', monospace;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 15px ${backgroundColor}40;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after delay
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 3000);
}

// Glitch Effect for Logo
function addGlitchEffect() {
    const glitchElement = document.querySelector('.glitch');
    if (!glitchElement) return;
    
    setInterval(() => {
        if (Math.random() < 0.1) {
            glitchElement.style.animation = 'none';
            setTimeout(() => {
                glitchElement.style.animation = 'glitch 2s infinite';
            }, 100);
        }
    }, 2000);
}

// Initialize glitch effect
addGlitchEffect();

// Parallax Effect for Hero Section
function setupParallaxEffect() {
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        const heroVisual = document.querySelector('.hero-visual');
        
        if (heroVisual) {
            heroVisual.style.transform = `translateY(${scrolled * 0.5}px)`;
        }
    });
}

// Initialize parallax
setupParallaxEffect();

// Cyber Grid Animation
function animateCyberGrid() {
    const cyberGrid = document.querySelector('.cyber-grid');
    if (!cyberGrid) return;
    
    let offset = 0;
    setInterval(() => {
        offset += 1;
        cyberGrid.style.backgroundPosition = `${offset}px ${offset}px`;
    }, 50);
}

// Initialize cyber grid animation
animateCyberGrid();

// Floating Icons Animation Enhancement
function enhanceFloatingIcons() {
    const icons = document.querySelectorAll('.floating-icons i');
    
    icons.forEach((icon, index) => {
        // Add random movement
        setInterval(() => {
            const randomX = (Math.random() - 0.5) * 20;
            const randomY = (Math.random() - 0.5) * 20;
            icon.style.transform = `translate(${randomX}px, ${randomY}px)`;
        }, 2000 + index * 500);
    });
}

// Initialize floating icons enhancement
enhanceFloatingIcons();

// Performance Optimization
function optimizePerformance() {
    // Throttle scroll events
    let ticking = false;
    
    function updateOnScroll() {
        // Add any scroll-based animations here
        ticking = false;
    }
    
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(updateOnScroll);
            ticking = true;
        }
    });
}

// Initialize performance optimizations
optimizePerformance();

// Add CSS for notifications
const notificationStyles = `
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-content i {
        font-size: 18px;
    }
`;

// Inject notification styles
const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);