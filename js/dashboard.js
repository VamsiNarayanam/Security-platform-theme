(function () {
  'use strict';

  var session = (window.Stackly && window.Stackly.session) || null;

  function requireAuth() {
    var body = document.body;
    if (!body || !body.hasAttribute('data-dash-role')) return null;

    var requiredRole = body.getAttribute('data-dash-role');
    var current = session ? session.get() : null;

    if (!current) {
      window.location.href = 'login.html';
      return null;
    }

    if (current.role && current.role !== requiredRole) {
      window.location.href = current.role === 'admin' ? 'admin-dashboard.html' : 'customer-dashboard.html';
      return null;
    }

    return current;
  }

  function applyUserData(user) {
    if (!user) return;

    var name = user.name || 'Jordan Blake';
    var email = user.email || 'jordan.blake@example.com';
    var initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join('') || 'SB';
    var firstName = name.split(/\s+/)[0];

    document.querySelectorAll('[data-user-name]').forEach(function (el) {
      if (el.tagName === 'SPAN' && el.closest('h1')) {
        el.textContent = firstName;
      } else {
        el.textContent = name;
      }
    });
    document.querySelectorAll('[data-user-email]').forEach(function (el) { el.textContent = email; });
    document.querySelectorAll('[data-user-avatar]').forEach(function (el) { el.textContent = initials; });
    document.querySelectorAll('[data-user-role]').forEach(function (el) {
      el.textContent = user.role === 'admin' ? 'Administrator' : 'Customer';
    });
    document.querySelectorAll('[data-user-name-input]').forEach(function (el) { el.value = name; });
    document.querySelectorAll('[data-user-email-input]').forEach(function (el) { el.value = email; });
  }

  function initDrawer() {
    var sidebar = document.querySelector('.dash-sidebar');
    var overlay = document.querySelector('.dash-overlay') || document.querySelector('[data-overlay]');
    var menuBtn = document.querySelector('[data-menu-toggle]') || document.querySelector('.dash-menu-btn');
    if (!sidebar || !menuBtn) return;

    function close() {
      sidebar.classList.remove('is-open');
      if (overlay) overlay.classList.remove('is-active');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    function open() {
      sidebar.classList.add('is-open');
      if (overlay) overlay.classList.add('is-active');
      menuBtn.setAttribute('aria-expanded', 'true');
    }

    menuBtn.addEventListener('click', function () {
      if (sidebar.classList.contains('is-open')) close(); else open();
    });
    if (overlay) overlay.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 992) close();
    });

    sidebar.querySelectorAll('.dash-nav__link').forEach(function (link) {
      link.addEventListener('click', close);
    });
  }

  function initNav() {
    var links = document.querySelectorAll('.dash-nav__link[href^="#"]');
    var titleEl = document.querySelector('[data-topbar-title]');
    var sections = document.querySelectorAll('.dash-section[id]');
    if (!links.length) return;

    function setActive(link) {
      links.forEach(function (l) { l.classList.toggle('is-active', l === link); });
      if (titleEl && link) {
        var label = link.getAttribute('data-label') || link.textContent.trim();
        titleEl.textContent = label;
      }
    }

    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var targetId = link.getAttribute('href');
        var target = targetId && targetId.length > 1 ? document.querySelector(targetId) : null;
        if (target) {
          e.preventDefault();
          setActive(link);
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', targetId);
          }
        } else {
          setActive(link);
        }
      });
    });

    if ('IntersectionObserver' in window && sections.length) {
      var byId = {};
      links.forEach(function (l) { byId[l.getAttribute('href')] = l; });

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var link = byId['#' + entry.target.id];
          if (link) setActive(link);
        });
      }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

      sections.forEach(function (section) { observer.observe(section); });
    }

    var initial = window.location.hash && document.querySelector('.dash-nav__link[href="' + window.location.hash + '"]');
    setActive(initial || links[0]);
  }


  function initLogout() {
    document.querySelectorAll('[data-logout]').forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        if (session) session.clear();
        if (!trigger.getAttribute('href')) {
          e.preventDefault();
          window.location.href = 'login.html';
        }
      });
    });
  }

  function initProgressBars() {
    var bars = document.querySelectorAll('.progress-bar__fill[data-percent]');
    if (!bars.length) return;

    function animate(el) {
      var percent = Math.max(0, Math.min(100, parseFloat(el.getAttribute('data-percent')) || 0));
      window.requestAnimationFrame(function () {
        el.style.width = percent + '%';
      });
    }

    if (!('IntersectionObserver' in window)) {
      bars.forEach(animate);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    bars.forEach(function (el) {
      el.style.width = '0%';
      observer.observe(el);
    });
  }

  function initQuickActions() {
    document.querySelectorAll('.quick-action').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.classList.add('is-active');
        window.setTimeout(function () { btn.classList.remove('is-active'); }, 260);
      });
    });

    document.querySelectorAll('.icon-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        window.location.href = '404.html';
      });
    });
  }

  function initProfileSave() {
    document.querySelectorAll('[data-save-profile]').forEach(function (saveBtn) {
      saveBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var form = saveBtn.closest('.dash-panel');
        var nameInput = form ? form.querySelector('[data-user-name-input]') : null;
        var emailInput = form ? form.querySelector('[data-user-email-input]') : null;
        var current = (session && session.get()) || {};

        if (nameInput) current.name = nameInput.value.trim() || current.name;
        if (emailInput) current.email = emailInput.value.trim() || current.email;
        if (!current.role) current.role = 'client';
        if (session) session.save(current);
        applyUserData(current);

        window.location.href = '404.html';
      });
    });
  }

  function initGoto404() {
    document.querySelectorAll('[data-goto-404]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        window.location.href = '404.html';
      });
    });
  }

  function init() {
    var hasDashRole = document.body && document.body.hasAttribute('data-dash-role');
    var user = requireAuth();

    if (hasDashRole && !user) {
      return; 
    }

    applyUserData(user);
    initDrawer();
    initNav();
    initLogout();
    initProgressBars();
    initQuickActions();
    initProfileSave();
    initGoto404();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
