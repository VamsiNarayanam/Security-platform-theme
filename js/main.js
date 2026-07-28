(function () {
  'use strict';

  var SESSION_KEY = 'stacklySession';

  function saveSession(session) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (err) { }
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (err) {  }
  }

  window.Stackly = window.Stackly || {};
  window.Stackly.session = { save: saveSession, get: getSession, clear: clearSession };

  function initPreloader() {
    var MIN_DELAY = 1000;
    var start = Date.now();
    var preloader = document.getElementById('preloader') || document.querySelector('.preloader');
    var hero = document.querySelector('.hero');

    function reveal() {
      document.documentElement.classList.remove('is-preload');
      document.body.classList.add('is-loaded');
      if (preloader) preloader.classList.add('is-done');
      if (hero) hero.classList.add('is-ready');
    }

    function onReady() {
      var elapsed = Date.now() - start;
      var wait = Math.max(MIN_DELAY - elapsed, 0);
      window.setTimeout(reveal, wait);
    }

    if (document.readyState === 'complete') {
      onReady();
    } else {
      window.addEventListener('load', onReady);
      window.setTimeout(onReady, 3500);
    }
  }


  function initHeader() {
    var header = document.querySelector('.site-header');
    var toggle = document.querySelector('.nav-toggle');
    var mobileNav = document.querySelector('[data-nav]') || document.getElementById('mobile-nav') || document.querySelector('.mobile-nav');

    function onScroll() {
      if (!header) return;
      if (window.scrollY > 24) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!toggle || !mobileNav) return;

    function closeNav() {
      mobileNav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    function openNav() {
      mobileNav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    }
    function toggleNav() {
      var isOpen = mobileNav.classList.contains('is-open');
      if (isOpen) closeNav(); else openNav();
    }

    toggle.addEventListener('click', toggleNav);

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });

    document.addEventListener('click', function (e) {
      if (!mobileNav.classList.contains('is-open')) return;
      if (mobileNav.contains(e.target) || toggle.contains(e.target)) return;
      closeNav();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 992) closeNav();
    });
  }

  function initActiveNav() {
    var path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-list a, .mobile-nav a').forEach(function (link) {
      var href = (link.getAttribute('href') || '').split('/').pop();
      if (href === path || (path === '' && href === 'index.html')) {
        link.classList.add('is-active');
      }
    });
  }


  function initAOS() {
    var targets = document.querySelectorAll('[data-aos], [data-reveal]');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { observer.observe(el); });
  }


  function initCounters() {
    var counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    function formatValue(value, decimals) {
      if (decimals > 0) return value.toFixed(decimals);
      return Math.round(value).toLocaleString();
    }

    function animate(el) {
      var target = parseFloat(el.getAttribute('data-counter')) || 0;
      var duration = 1400;
      var start = null;
      var prefix = el.getAttribute('data-counter-prefix') || '';
      var suffix = el.getAttribute('data-counter-suffix') || '';
      var decimalsAttr = el.getAttribute('data-counter-decimals');
      var decimals = decimalsAttr !== null ? parseInt(decimalsAttr, 10) : 0;
      if (isNaN(decimals) || decimals < 0) decimals = 0;

      function step(ts) {
        if (start === null) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var value = target * eased;
        el.textContent = prefix + formatValue(value, decimals) + suffix;
        if (progress < 1) window.requestAnimationFrame(step);
        else el.textContent = prefix + formatValue(target, decimals) + suffix;
      }
      window.requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animate);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { observer.observe(el); });
  }

  function initProtectionLoop() {
    var root = document.querySelector('[data-protection-loop]');
    if (!root) return;

    var steps = Array.prototype.slice.call(root.querySelectorAll('[data-loop-step]'));
    var nodes = Array.prototype.slice.call(root.querySelectorAll('[data-loop-node]'));
    var bars = Array.prototype.slice.call(root.querySelectorAll('[data-loop-bar]'));
    var phaseEl = root.querySelector('[data-loop-phase]');
    var titleEl = root.querySelector('[data-loop-title]');
    var statusEl = root.querySelector('[data-loop-status]');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var index = 0;
    var timer = null;
    var started = false;

    bars.forEach(function (bar) {
      var width = parseFloat(bar.getAttribute('data-bar-width')) || 0;
      bar.style.setProperty('--bar-width', String(width));
    });

    function setActive(i, announce) {
      index = (i + steps.length) % steps.length;
      root.style.setProperty('--loop-step', String(index));
      root.classList.add('is-synced', 'is-running');

      steps.forEach(function (step, si) {
        var on = si === index;
        step.classList.toggle('is-live', on);
        if (on) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });

      nodes.forEach(function (node, ni) {
        node.classList.toggle('is-live', ni === index);
      });

      var active = steps[index];
      if (active) {
        var phase = active.querySelector('.loop__phase');
        var title = active.querySelector('.loop__title');
        var phaseText = phase ? phase.textContent.replace(/\s+/g, ' ').trim() : '';
        var titleText = title ? title.textContent.trim() : '';
        if (phaseEl) phaseEl.textContent = phaseText || 'Always on';
        if (titleEl) titleEl.textContent = titleText || '24 / 7';
        if (announce !== false && statusEl) {
          statusEl.textContent = 'Active stage: ' + titleText;
        }
      }
    }

    function revealBars() {
      root.classList.add('is-revealed');
    }

    function startCycle() {
      if (started || reduceMotion || steps.length < 2) return;
      started = true;
      timer = window.setInterval(function () {
        setActive(index + 1);
      }, 3200);
    }

    function stopCycle() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
      started = false;
    }

    steps.forEach(function (step, i) {
      step.addEventListener('click', function () {
        setActive(i);
        if (!reduceMotion) {
          stopCycle();
          startCycle();
        }
      });
      step.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActive(i);
          if (!reduceMotion) {
            stopCycle();
            startCycle();
          }
        }
      });
      if (!step.hasAttribute('tabindex')) step.setAttribute('tabindex', '0');
      step.setAttribute('role', 'button');
    });

    setActive(0, false);

    function onEnter() {
      revealBars();
      startCycle();
    }

    if (!('IntersectionObserver' in window)) {
      onEnter();
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          onEnter();
        } else {
          stopCycle();
        }
      });
    }, { threshold: 0.35 });
    observer.observe(root);
  }


  function initSlider() {
    var stage = document.querySelector('.voice-stage');
    if (!stage) return;

    var slides = Array.prototype.slice.call(stage.querySelectorAll('.voice-slide, .voice-stage__slide'));
    if (!slides.length) return;

    var prevBtn = stage.querySelector('[data-slider-prev], [data-dir="prev"]');
    var nextBtn = stage.querySelector('[data-slider-next], [data-dir="next"]');
    var dots = Array.prototype.slice.call(stage.querySelectorAll('.slider-dot'));
    var currentEl = stage.querySelector('[data-voice-current]');
    var totalEl = stage.querySelector('[data-voice-total]');
    var index = slides.findIndex(function (s) { return s.classList.contains('is-active'); });
    if (index < 0) index = 0;
    var timer = null;

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function render() {
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === index); });
      dots.forEach(function (d, i) { d.classList.toggle('is-active', i === index); });
      if (currentEl) currentEl.textContent = pad(index + 1);
      if (totalEl) totalEl.textContent = pad(slides.length);
    }

    function goTo(i) {
      index = (i + slides.length) % slides.length;
      render();
      restart();
    }

    function next() { goTo(index + 1); }
    function prev() { goTo(index - 1); }

    function restart() {
      if (timer) window.clearInterval(timer);
      timer = window.setInterval(next, 7000);
    }

    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);
    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { goTo(i); });
    });

    render();
    restart();
  }

  function initTabSwitch(tabSelector, tabAttr, paneSelector, paneAttr) {
    var tabs = document.querySelectorAll(tabSelector);
    var panes = document.querySelectorAll(paneSelector);
    if (!tabs.length || !panes.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute(tabAttr);

        tabs.forEach(function (t) {
          var isActive = t === tab;
          t.classList.toggle('is-active', isActive);
          if (t.hasAttribute('aria-selected')) t.setAttribute('aria-selected', String(isActive));
        });

        panes.forEach(function (pane) {
          var matches = pane.getAttribute(paneAttr) === key;
          pane.classList.toggle('is-active', matches);
          if (matches) pane.removeAttribute('hidden');
          else pane.setAttribute('hidden', '');
        });
      });
    });
  }

  function initCapSwitch() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-cap-switch]'));
    var panes = Array.prototype.slice.call(document.querySelectorAll('[data-cap-pane]'));
    var root = document.querySelector('.cap-switch');
    if (!tabs.length || !panes.length || !root) return;

    var index = Math.max(0, tabs.findIndex(function (t) { return t.classList.contains('is-active'); }));
    var timer = null;
    var intervalMs = 1800;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function activate(i) {
      index = ((i % tabs.length) + tabs.length) % tabs.length;
      var key = tabs[index].getAttribute('data-cap-switch');

      tabs.forEach(function (t, ti) {
        var isActive = ti === index;
        t.classList.toggle('is-active', isActive);
        if (t.hasAttribute('aria-selected')) t.setAttribute('aria-selected', String(isActive));
      });

      panes.forEach(function (pane) {
        var matches = pane.getAttribute('data-cap-pane') === key;
        pane.classList.toggle('is-active', matches);
        if (matches) pane.removeAttribute('hidden');
        else pane.setAttribute('hidden', '');
      });
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function start() {
      stop();
      if (reduceMotion || tabs.length < 2) return;
      timer = window.setInterval(function () {
        activate(index + 1);
      }, intervalMs);
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        activate(i);
        start();
      });
    });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) start();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    activate(index);
    start();
  }

  function initThreatSwitch() {
    initTabSwitch('[data-threat-switch]', 'data-threat-switch', '[data-threat-pane]', 'data-threat-pane');
  }


  function initHeroVideo() {
    var hero = document.querySelector('.hero--home');
    if (!hero) return;

    var video = hero.querySelector('.hero__video');
    var toggle = hero.querySelector('[data-hero-video-toggle]');
    if (!video || !toggle) return;

    var label = toggle.querySelector('.hero__media-toggle-label');
    var pauseIcon = toggle.querySelector('.hero__media-toggle-pause');
    var playIcon = toggle.querySelector('.hero__media-toggle-play');
    var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    function syncUI() {
      var playing = !video.paused && !video.ended;
      toggle.classList.toggle('is-paused', !playing);
      toggle.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
      if (label) label.textContent = playing ? 'Pause' : 'Play';
      if (pauseIcon) {
        if (playing) pauseIcon.removeAttribute('hidden');
        else pauseIcon.setAttribute('hidden', '');
      }
      if (playIcon) {
        if (playing) playIcon.setAttribute('hidden', '');
        else playIcon.removeAttribute('hidden');
      }
      if (playing) video.classList.add('is-motion-opt-in');
      else if (reduceQuery.matches) video.classList.remove('is-motion-opt-in');
    }

    function preferReducedMotion(active) {
      if (active) {
        video.pause();
        video.removeAttribute('autoplay');
        video.classList.remove('is-motion-opt-in');
      } else if (video.hasAttribute('data-was-autoplay') || !video.hasAttribute('data-user-paused')) {
        video.setAttribute('autoplay', '');
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () { syncUI(); });
        }
      }
      syncUI();
    }

    if (video.hasAttribute('autoplay')) {
      video.setAttribute('data-was-autoplay', '');
    }

    if (reduceQuery.matches) {
      preferReducedMotion(true);
    } else {
      var startPromise = video.play();
      if (startPromise && typeof startPromise.catch === 'function') {
        startPromise.catch(function () { syncUI(); });
      }
    }

    toggle.addEventListener('click', function () {
      if (video.paused) {
        video.removeAttribute('data-user-paused');
        video.classList.add('is-motion-opt-in');
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () { syncUI(); });
        }
      } else {
        video.setAttribute('data-user-paused', '');
        video.pause();
      }
      syncUI();
    });

    video.addEventListener('play', syncUI);
    video.addEventListener('pause', syncUI);
    video.addEventListener('ended', syncUI);

    if (typeof reduceQuery.addEventListener === 'function') {
      reduceQuery.addEventListener('change', function (event) {
        preferReducedMotion(event.matches);
      });
    } else if (typeof reduceQuery.addListener === 'function') {
      reduceQuery.addListener(function (event) {
        preferReducedMotion(event.matches);
      });
    }

    syncUI();
  }

  function initFAQ() {
    var items = document.querySelectorAll('.faq-item');
    if (!items.length) return;

    items.forEach(function (item) {
      var trigger = item.querySelector('.faq-item__trigger');
      var panel = item.querySelector('.faq-item__panel');
      if (!trigger || !panel) return;

      panel.style.maxHeight = '0px';

      trigger.addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');

        items.forEach(function (other) {
          if (other === item) return;
          other.classList.remove('is-open');
          var otherTrigger = other.querySelector('.faq-item__trigger');
          var otherPanel = other.querySelector('.faq-item__panel');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
          if (otherPanel) otherPanel.style.maxHeight = '0px';
        });

        if (isOpen) {
          item.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
          panel.style.maxHeight = '0px';
        } else {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          panel.style.maxHeight = panel.scrollHeight + 32 + 'px';
        }
      });
    });
  }

  function initPricingToggle() {
    var toggles = document.querySelectorAll('[data-price-toggle]');
    if (!toggles.length) return;

    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-price-toggle');

        toggles.forEach(function (t) {
          t.classList.toggle('is-active', t.getAttribute('data-price-toggle') === mode);
        });

        document.querySelectorAll('[data-monthly]').forEach(function (el) {
          el.style.display = mode === 'monthly' ? '' : 'none';
        });
        document.querySelectorAll('[data-yearly]').forEach(function (el) {
          el.style.display = mode === 'yearly' ? '' : 'none';
        });
      });
    });
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function setFieldError(field, hasError) {
    if (!field) return;
    field.classList.toggle('has-error', hasError);
  }

  function initForms() {
    var newsletter = document.getElementById('newsletter-form');
    if (newsletter) {
      newsletter.addEventListener('submit', function (e) {
        e.preventDefault();
        var emailInput = newsletter.querySelector('input[type="email"]');
        var field = emailInput ? emailInput.closest('.form-field') : null;
        var valid = emailInput && isValidEmail(emailInput.value.trim());
        setFieldError(field, !valid);
        if (!valid) return;

        var success = document.getElementById('newsletter-success');
        if (success) success.classList.add('is-visible');
        newsletter.reset();

        window.setTimeout(function () {
          window.location.href = '404.html';
        }, 1400);
      });
    }

    var contact = document.getElementById('contact-form');
    if (contact) {
      contact.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        contact.querySelectorAll('[required]').forEach(function (input) {
          var field = input.closest('.form-field');
          var fieldValid = input.type === 'email' ? isValidEmail(input.value.trim()) : input.value.trim().length > 0;
          setFieldError(field, !fieldValid);
          if (!fieldValid) valid = false;
        });

        if (!valid) return;

        var success = contact.querySelector('.form-success');
        if (success) success.classList.add('is-visible');
        contact.reset();

        window.setTimeout(function () {
          window.location.href = '404.html';
        }, 800);
      });
    }
  }

  function initLogin() {
    var form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var role = (form.querySelector('input[name="role"]:checked') || {}).value || 'client';
      var nameInput = document.getElementById('login-name');
      var emailInput = document.getElementById('login-email');
      var passwordInput = document.getElementById('login-password');

      var nameValid = nameInput && nameInput.value.trim().length > 1;
      var emailValid = emailInput && isValidEmail(emailInput.value.trim());
      var passwordValid = passwordInput && passwordInput.value.length >= 6;

      setFieldError(nameInput ? nameInput.closest('.field') : null, !nameValid);
      setFieldError(emailInput ? emailInput.closest('.field') : null, !emailValid);
      setFieldError(passwordInput ? passwordInput.closest('.field') : null, !passwordValid);

      if (!nameValid || !emailValid || !passwordValid) return;

      saveSession({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        role: role
      });

      window.location.href = role === 'admin' ? 'admin-dashboard.html' : 'customer-dashboard.html';
    });
  }

  function initRegister() {
    var form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameInput = document.getElementById('register-name');
      var emailInput = document.getElementById('register-email');
      var passwordInput = document.getElementById('register-password');
      var confirmInput = document.getElementById('register-confirm');

      var nameValid = nameInput && nameInput.value.trim().length > 1;
      var emailValid = emailInput && isValidEmail(emailInput.value.trim());
      var passwordValid = passwordInput && passwordInput.value.length >= 6;
      var confirmValid = confirmInput && confirmInput.value === passwordInput.value && passwordValid;

      setFieldError(nameInput ? nameInput.closest('.field') : null, !nameValid);
      setFieldError(emailInput ? emailInput.closest('.field') : null, !emailValid);
      setFieldError(passwordInput ? passwordInput.closest('.field') : null, !passwordValid);
      setFieldError(confirmInput ? confirmInput.closest('.field') : null, !confirmValid);

      if (!nameValid || !emailValid || !passwordValid || !confirmValid) return;

      saveSession({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        role: 'client'
      });

      window.location.href = '404.html';
    });
  }

  function initYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });
  }

  function initHistoryBack() {
    document.querySelectorAll('[data-history-back]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (window.history.length > 1) window.history.back();
        else window.location.href = 'index.html';
      });
    });
  }

  function init() {
    initPreloader();
    initHeader();
    initActiveNav();
    initAOS();
    initCounters();
    initProtectionLoop();
    initSlider();
    initCapSwitch();
    initThreatSwitch();
    initHeroVideo();
    initFAQ();
    initPricingToggle();
    initForms();
    initLogin();
    initRegister();
    initYear();
    initHistoryBack();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
