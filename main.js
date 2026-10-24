/**
 * Studio Meridian Architecture Portfolio Controller
 * Tejas H R — Distributed Systems & Backend Software Engineer
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavigationObserver();
  initProjectFilters();
  initClipboardHandlers();
  initBengaluruClock();
  initScrollEffects();
});

/**
 * Floating Navigation Intersection Observer
 * Updates active pill as the user navigates through sections
 */
function initNavigationObserver() {
  const sections = [
    document.getElementById('top'),
    document.getElementById('selected-work'),
    document.getElementById('philosophy'),
    document.getElementById('foundations'),
    document.getElementById('contact')
  ].filter(Boolean);

  const navLinks = document.querySelectorAll('.floating-nav .nav-item');
  if (!navLinks.length || !sections.length) return;

  const observerOptions = {
    root: null,
    rootMargin: '-25% 0px -55% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const href = link.getAttribute('href');
          const targetId = href ? href.replace('#', '') : '';
          if (targetId === id) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
          } else {
            link.classList.remove('active');
            link.removeAttribute('aria-current');
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach((sec) => observer.observe(sec));
}

/**
 * Accessible Project Category Filter Tabs
 * Supports click and full keyboard arrow navigation
 */
function initProjectFilters() {
  const filterTabs = Array.from(document.querySelectorAll('.filter-bar button[role="tab"]'));
  const allCards = Array.from(document.querySelectorAll('.flagship-card, .project-grid-card'));
  const emptyState = document.getElementById('filter-empty-state');
  const resetBtn = document.getElementById('reset-filter-btn');

  if (!filterTabs.length || !allCards.length) return;

  function applyFilter(selectedCategory, activeTab) {
    // Update tabs accessible state
    filterTabs.forEach((tab) => {
      const isSelected = tab === activeTab;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      tab.setAttribute('tabindex', isSelected ? '0' : '-1');
    });

    let visibleCount = 0;

    allCards.forEach((card) => {
      const cardCategory = card.getAttribute('data-category');
      const matches = selectedCategory === 'all' || cardCategory === selectedCategory;
      if (matches) {
        card.classList.remove('is-hidden');
        visibleCount++;
      } else {
        card.classList.add('is-hidden');
      }
    });

    // Toggle empty state if no projects match
    if (emptyState) {
      emptyState.classList.toggle('show', visibleCount === 0);
    }
  }

  filterTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const filter = tab.getAttribute('data-filter') || 'all';
      applyFilter(filter, tab);
    });

    // Keyboard navigation (Left / Right / Home / End)
    tab.addEventListener('keydown', (e) => {
      let nextIndex = null;
      if (e.key === 'ArrowRight') {
        nextIndex = (index + 1) % filterTabs.length;
      } else if (e.key === 'ArrowLeft') {
        nextIndex = (index - 1 + filterTabs.length) % filterTabs.length;
      } else if (e.key === 'Home') {
        nextIndex = 0;
      } else if (e.key === 'End') {
        nextIndex = filterTabs.length - 1;
      }

      if (nextIndex !== null) {
        e.preventDefault();
        const nextTab = filterTabs[nextIndex];
        nextTab.focus();
        applyFilter(nextTab.getAttribute('data-filter') || 'all', nextTab);
      }
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const allTab = filterTabs.find((t) => t.getAttribute('data-filter') === 'all') || filterTabs[0];
      if (allTab) {
        allTab.focus();
        applyFilter('all', allTab);
      }
    });
  }
}

/**
 * Accessible Clipboard Copy Handler
 */
function initClipboardHandlers() {
  const copyBtn = document.getElementById('copy-email-btn');
  const toast = document.getElementById('toast-notification');
  const email = 'tejashrise2026@gmail.com';
  let toastTimer = null;

  function triggerToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const tempArea = document.createElement('textarea');
          tempArea.value = email;
          tempArea.style.position = 'fixed';
          tempArea.style.opacity = '0';
          document.body.appendChild(tempArea);
          tempArea.select();
          document.execCommand('copy');
          document.body.removeChild(tempArea);
        }
        triggerToast(`Copied to clipboard · ${email}`);
      } catch (err) {
        triggerToast(`Direct email: ${email}`);
      }
    });
  }
}

/**
 * Static Location Reference & Live Bengaluru (Asia/Kolkata) Clock
 */
function initBengaluruClock() {
  const locationBadge = document.getElementById('header-location-badge');
  if (!locationBadge) return;

  function update() {
    try {
      const now = new Date();
      const options = {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      const formatted = new Intl.DateTimeFormat('en-US', options).format(now);
      locationBadge.innerHTML = `Bengaluru, IN · <span style="color: var(--white); font-weight: 600;">${formatted} IST</span><br /><span>Static Reference: 12°58′ N · 77°35′ E</span>`;
    } catch (e) {
      // Graceful fallback to static text if timezone calculation fails
      locationBadge.innerHTML = `Bengaluru, IN<br /><span>Static Reference: 12°58′ N · 77°35′ E</span>`;
    }
  }

  update();
  setInterval(update, 1000);
}

/**
 * Scroll Elevation Effect for Floating Capsule Navigation
 */
function initScrollEffects() {
  const floatingNav = document.querySelector('.floating-nav');
  if (!floatingNav) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      floatingNav.style.boxShadow = '0 16px 40px rgba(0, 0, 0, 0.45)';
      floatingNav.style.borderColor = 'rgba(255, 255, 255, 0.22)';
    } else {
      floatingNav.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.38)';
      floatingNav.style.borderColor = 'rgba(255, 255, 255, 0.16)';
    }
  }, { passive: true });
}
