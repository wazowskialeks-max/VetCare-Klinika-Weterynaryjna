/* ============================================================
   VETCARE – script.js
   Klinika Weterynaryjna VetCare
   Wszystkie interakcje: navbar, slider, lightbox, filtry,
   formularze, animacje, kontrast
   ============================================================ */

'use strict';

/* ── HELPERS ── */
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

/* ============================================================
   1. NAVBAR – scroll shadow + burger menu + dropdown klawiatura
   ============================================================ */
(function initNavbar() {
  const navbar  = $('navbar');
  const burger  = $('navBurger');
  const navMenu = $('navMenu');

  if (!navbar || !burger || !navMenu) return;

  /* Scroll shadow */
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  /* Burger toggle */
  burger.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
  });

  /* Close menu on outside click */
  document.addEventListener('click', e => {
    if (!navbar.contains(e.target)) {
      navMenu.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  /* Mobile dropdown toggle (tap) */
  $$('.nav-dropdown > .nav-link').forEach(link => {
    link.addEventListener('click', e => {
      if (window.innerWidth <= 800) {
        e.preventDefault();
        const parent = link.closest('.nav-dropdown');
        const isOpen = parent.classList.toggle('open');
        link.setAttribute('aria-expanded', String(isOpen));
      }
    });
  });

  /* Keyboard: Escape closes menu */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      navMenu.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      $$('.nav-dropdown').forEach(d => d.classList.remove('open'));
    }
  });

  /* Keyboard: desktop dropdown via Enter/Space */
  $$('.nav-dropdown > .nav-link').forEach(link => {
    link.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && window.innerWidth > 800) {
        e.preventDefault();
        const parent = link.closest('.nav-dropdown');
        const isOpen = parent.classList.toggle('open');
        link.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
          const firstItem = parent.querySelector('.dropdown-menu a');
          if (firstItem) firstItem.focus();
        }
      }
    });
  });

  /* Close dropdown when focus leaves it */
  $$('.nav-dropdown').forEach(dropdown => {
    dropdown.addEventListener('focusout', e => {
      if (!dropdown.contains(e.relatedTarget)) {
        dropdown.classList.remove('open');
        const link = dropdown.querySelector('.nav-link');
        if (link) link.setAttribute('aria-expanded', 'false');
      }
    });
  });
})();


/* ============================================================
   2. HERO SLIDER – auto, prev/next, dots, keyboard, touch
   ============================================================ */
(function initSlider() {
  const slides   = $$('.slide');
  const dots     = $$('.dot');
  const prevBtn  = $('sliderPrev');
  const nextBtn  = $('sliderNext');

  if (!slides.length) return;

  let current = 0;
  let timer   = null;
  const INTERVAL = 5500;

  function goTo(idx) {
    slides[current].classList.remove('active');
    dots[current]?.classList.remove('active');
    dots[current]?.setAttribute('aria-selected', 'false');

    current = (idx + slides.length) % slides.length;

    slides[current].classList.add('active');
    dots[current]?.classList.add('active');
    dots[current]?.setAttribute('aria-selected', 'true');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => goTo(current + 1), INTERVAL);
  }

  function resetAuto() { startAuto(); }

  prevBtn?.addEventListener('click', () => { goTo(current - 1); resetAuto(); });
  nextBtn?.addEventListener('click', () => { goTo(current + 1); resetAuto(); });

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      goTo(Number(dot.dataset.index));
      resetAuto();
    });
    dot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goTo(Number(dot.dataset.index));
        resetAuto();
      }
    });
  });

  /* Touch / swipe */
  const slider = $('heroSlider');
  if (slider) {
    let startX = 0;
    slider.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) { goTo(diff > 0 ? current + 1 : current - 1); resetAuto(); }
    }, { passive: true });
  }

  /* Pause on hover / focus */
  slider?.addEventListener('mouseenter', () => clearInterval(timer));
  slider?.addEventListener('mouseleave', startAuto);
  slider?.addEventListener('focusin',  () => clearInterval(timer));
  slider?.addEventListener('focusout', startAuto);

  /* Keyboard arrows on slider */
  slider?.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { goTo(current - 1); resetAuto(); }
    if (e.key === 'ArrowRight') { goTo(current + 1); resetAuto(); }
  });

  startAuto();
})();


/* ============================================================
   3. LIGHTBOX – galeria (index + galeria)
   ============================================================ */
(function initLightbox() {
  const lightbox  = $('lightbox');
  const lbImg     = $('lightboxImg');
  const lbCaption = $('lightboxCaption');
  const lbClose   = $('lightboxClose');
  const lbPrev    = $('lightboxPrev');
  const lbNext    = $('lightboxNext');
  const lbBack    = $('lightboxBackdrop');

  if (!lightbox) return;

  let items   = [];  // { src, caption, alt }
  let current = 0;
  let lastFocused = null;

  /* Collect gallery items on current page */
  function collectItems() {
    items = [];
    $$('.gallery-item[data-src]').forEach(el => {
      items.push({
        src: el.dataset.src,
        caption: el.dataset.caption || '',
        alt: el.querySelector('img')?.alt || ''
      });
    });
  }

  function open(idx) {
    collectItems();
    if (!items.length) return;
    lastFocused = document.activeElement;
    current = idx;
    show(current);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lbClose?.focus();
  }

  function close() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lastFocused?.focus();
  }

  function show(idx) {
    current = (idx + items.length) % items.length;
    if (lbImg) {
      lbImg.src = items[current].src;
      lbImg.alt = items[current].alt;
    }
    if (lbCaption) lbCaption.textContent = items[current].caption;
  }

  /* Click gallery items */
  document.addEventListener('click', e => {
    const item = e.target.closest('.gallery-item[data-src]');
    if (!item) return;
    collectItems();
    const src = item.dataset.src;
    const idx = items.findIndex(i => i.src === src);
    open(idx >= 0 ? idx : 0);
  });

  /* Keyboard on gallery items */
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('gallery-item')) {
      e.preventDefault();
      e.target.click();
    }
  });

  lbClose?.addEventListener('click', close);
  lbBack?.addEventListener('click',  close);
  lbPrev?.addEventListener('click',  () => show(current - 1));
  lbNext?.addEventListener('click',  () => show(current + 1));

  /* Keyboard in lightbox */
  lightbox.addEventListener('keydown', e => {
    if (e.key === 'Escape')     close();
    if (e.key === 'ArrowLeft')  show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  /* Focus trap */
  lightbox.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const focusable = [...lightbox.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')];
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  });

  /* Touch swipe in lightbox */
  let lbStartX = 0;
  lightbox.addEventListener('touchstart', e => { lbStartX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    const diff = lbStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) show(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });
})();


/* ============================================================
   4. FILTER CHIPS – usługi + galeria
   ============================================================ */
(function initFilters() {

  /* Services page */
  const serviceChips = $$('.filters-inner .filter-chip');
  const serviceCards = $$('#servicesGrid .listing-card');

  if (serviceChips.length && serviceCards.length) {
    serviceChips.forEach(chip => {
      chip.addEventListener('click', () => {
        serviceChips.forEach(c => { c.classList.remove('active'); c.setAttribute('aria-pressed','false'); });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed','true');

        const filter = chip.dataset.filter;
        serviceCards.forEach(card => {
          const show = filter === 'all' || card.dataset.type === filter;
          card.style.display = show ? '' : 'none';
          card.setAttribute('aria-hidden', String(!show));
        });
      });
    });
  }

  /* Gallery page */
  const galleryChips = $$('.gallery-filters .filter-chip');
  const galleryItems = $$('#galleryGrid .gallery-item');

  if (galleryChips.length && galleryItems.length) {
    galleryChips.forEach(chip => {
      chip.addEventListener('click', () => {
        galleryChips.forEach(c => { c.classList.remove('active'); c.setAttribute('aria-pressed','false'); });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed','true');

        const filter = chip.dataset.filter;
        galleryItems.forEach(item => {
          const show = filter === 'all' || item.dataset.filter === filter;
          item.style.display = show ? '' : 'none';
          item.setAttribute('aria-hidden', String(!show));
        });
      });
    });
  }
})();


/* ============================================================
   5. CONTACT FORM VALIDATION
   ============================================================ */
(function initContactForm() {
  const form = $('contactForm');
  if (!form) return;

  function validateField(id, errId, type) {
    const el  = $(id);
    const err = $(errId);
    if (!el || !err) return true;

    let ok = el.value.trim() !== '';
    if (type === 'email' && ok)    ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
    if (type === 'checkbox')       ok = el.checked;

    el.classList.toggle('error', !ok);
    err.style.display = ok ? 'none' : 'block';
    if (!ok) err.setAttribute('role','alert');
    return ok;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const checks = [
      validateField('firstName', 'firstNameError'),
      validateField('lastName',  'lastNameError'),
      validateField('email',     'emailError', 'email'),
      validateField('subject',   'subjectError'),
      validateField('message',   'messageError'),
      validateField('rodo',      'rodoError', 'checkbox'),
    ];
    if (checks.every(Boolean)) {
      const success = $('formSuccess');
      if (success) {
        success.style.display = 'block';
        success.focus();
      }
      form.reset();
    } else {
      /* Focus first error field */
      const firstErr = form.querySelector('.error');
      firstErr?.focus();
    }
  });

  /* Inline validation on blur */
  ['firstName','lastName','email','subject','message'].forEach(id => {
    const el = $(id);
    el?.addEventListener('blur', () => {
      const errId = id + 'Error';
      validateField(id, errId, id === 'email' ? 'email' : null);
    });
  });
})();


/* ============================================================
   6. QUICK APPOINTMENT FORM (index.html)
   ============================================================ */
(function initQuickForm() {
  const form = $('quickForm');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    /* Redirect to full appointment page */
    const service = $('serviceType')?.value || '';
    const date    = $('visitDate')?.value    || '';
    const url     = 'rejestracja.html' + (service ? '?service=' + encodeURIComponent(service) : '');
    window.location.href = url;
  });
})();


/* ============================================================
   7. SCROLL FADE-IN ANIMATIONS (Intersection Observer)
   ============================================================ */
(function initFadeIn() {
  const elements = $$('.fade-in');
  if (!elements.length) return;

  /* Respect prefers-reduced-motion */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  elements.forEach(el => observer.observe(el));
})();


/* ============================================================
   8. HIGH CONTRAST TOGGLE
   ============================================================ */
(function initContrast() {
  const btn = $('contrastToggle');
  if (!btn) return;

  /* Restore saved preference */
  if (localStorage.getItem('vetcare-hc') === '1') {
    document.body.classList.add('high-contrast');
    btn.setAttribute('aria-pressed', 'true');
  }

  btn.addEventListener('click', () => {
    const isHC = document.body.classList.toggle('high-contrast');
    btn.setAttribute('aria-pressed', String(isHC));
    try { localStorage.setItem('vetcare-hc', isHC ? '1' : '0'); } catch(e) {}
  });
})();


/* ============================================================
   9. STATS COUNTER ANIMATION
   ============================================================ */
(function initCounters() {
  const stats = $$('.stat-number');
  if (!stats.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el  = entry.target;
      const raw = el.textContent.trim();

      /* Extract numeric part */
      const match = raw.match(/[\d]+/);
      if (!match) return;
      const target = parseInt(match[0], 10);
      const prefix = raw.slice(0, raw.indexOf(match[0]));
      const suffix = raw.slice(raw.indexOf(match[0]) + match[0].length);

      let start = 0;
      const duration = 1800;
      const startTime = performance.now();

      function update(now) {
        const elapsed  = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        /* Ease out */
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(eased * target);
        el.textContent = prefix + value.toLocaleString('pl-PL') + suffix;
        if (progress < 1) requestAnimationFrame(update);
      }

      requestAnimationFrame(update);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  stats.forEach(el => observer.observe(el));
})();


/* ============================================================
   10. SMOOTH SCROLL FOR ANCHOR LINKS
   ============================================================ */
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const navHeight = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--nav-height') || '74'
      );
      const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
      window.scrollTo({ top, behavior: 'smooth' });
      target.focus({ preventScroll: true });
    });
  });
})();


/* ============================================================
   11. NAVBAR ACTIVE LINK HIGHLIGHT (current page)
   ============================================================ */
(function initActiveLink() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  $$('.nav-link').forEach(link => {
    const href = link.getAttribute('href')?.split('?')[0] || '';
    if (href === current) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });
})();


/* ============================================================
   12. FILTER CHIP URL PARAMS (uslugi.html?type=...)
   ============================================================ */
(function initUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const type   = params.get('type');
  if (!type) return;

  const chip = document.querySelector(`.filter-chip[data-filter="${type}"]`);
  if (chip) {
    setTimeout(() => chip.click(), 100);
  }
})();


/* ============================================================
   13. DETAIL PAGE – thumbnail switcher (rejestracja.html)
   ============================================================ */
(function initDetailThumbs() {
  const thumbs  = $$('.detail-thumbs img');
  const mainImg = document.querySelector('.detail-main-img img');
  if (!thumbs.length || !mainImg) return;

  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      mainImg.src = thumb.src.replace('w=200','w=1200');
      mainImg.alt = thumb.alt;
      thumbs.forEach(t => t.style.opacity = '0.75');
      thumb.style.opacity = '1';
    });
  });
})();


/* ============================================================
   14. ACCESSIBILITY – make gallery items keyboard focusable
   ============================================================ */
(function initGalleryA11y() {
  $$('.gallery-item[data-src]').forEach(item => {
    if (!item.getAttribute('tabindex')) {
      item.setAttribute('tabindex', '0');
    }
    if (!item.getAttribute('role')) {
      item.setAttribute('role', 'button');
    }
  });
})();


/* ============================================================
   15. PRINT FRIENDLY – remove slider before print
   ============================================================ */
window.addEventListener('beforeprint', () => {
  $$('.slide:not(.active)').forEach(s => s.style.display = 'none');
});
window.addEventListener('afterprint', () => {
  $$('.slide').forEach(s => s.style.display = '');
});


/* ============================================================
   16. SERVICE WORKER REGISTRATION (optional, offline)
   ============================================================ */
/*
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
*/
