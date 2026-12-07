/* ==========================================================================
   EduNova LMS — Core JavaScript (loaded on every page)
   --------------------------------------------------------------------------
   1. Helpers & data access (LMS.api — swap for real fetch() calls later)
   2. UI components (course cards, avatars, badges, skeletons, empty states)
   3. Toasts & confirmation modals
   4. Theme (dark mode) & language
   5. Public navbar & footer components
   6. Form validation
   7. Bookmarks
   8. Init
   ========================================================================== */
window.LMS = window.LMS || {};

/* 1. Helpers ------------------------------------------------------------- */
LMS.root = () => document.body.dataset.root || '';
LMS.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
LMS.fmt = (n) => Number(n).toLocaleString('en-US');
LMS.fmtK = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
LMS.fmtDate = (d, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => new Date(d + (String(d).length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-US', opts);
LMS.daysUntil = (d) => Math.ceil((new Date(d + 'T23:59:59') - new Date()) / 86400000);
LMS.qs = (name) => new URLSearchParams(location.search).get(name);
LMS.getCourse = (id) => LMS.data.courses.find(c => c.id === Number(id));
LMS.getInstructor = (id) => LMS.data.instructors.find(i => i.id === Number(id));
LMS.getCategory = (id) => LMS.data.categories.find(c => c.id === id);
LMS.initials = (name) => name.replace(/^Dr\.\s*/, '').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
LMS.colorFor = (name) => {
  const palette = ['#2563EB', '#4F46E5', '#0D9488', '#E11D48', '#D97706', '#7C3AED', '#0284C7', '#334155', '#059669', '#EA580C'];
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
};

/**
 * Data access layer. Every page reads data through these functions.
 * They return Promises so switching to a real backend is a one-line change:
 *   getCourses: () => fetch(`${LMS.config.apiBase}/courses`).then(r => r.json())
 */
const delay = (v, ms = 450) => new Promise(res => setTimeout(() => res(v), ms));
LMS.api = {
  getCourses: () => delay(LMS.data.courses),
  getCourse: (id) => delay(LMS.getCourse(id), 250),
  getEnrollments: () => delay(LMS.data.enrollments, 350),
  getUsers: () => delay(LMS.data.users, 350),
  login: (email, password) => delay({ ok: true, email }, 900),
  register: (payload) => delay({ ok: true, ...payload }, 900)
};

/* 2. UI components ------------------------------------------------------- */
LMS.ui = {};

LMS.ui.stars = (rating) => {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<i class="bi ${rating >= i ? 'bi-star-fill' : rating >= i - 0.5 ? 'bi-star-half' : 'bi-star'}"></i>`;
  }
  return `<span class="rating" aria-label="Rated ${rating} out of 5">${html}</span>`;
};

LMS.ui.avatar = (name, size = '', color) =>
  `<span class="avatar ${size}" style="background:${color || LMS.colorFor(name)}" aria-hidden="true">${LMS.initials(name)}</span>`;

LMS.ui.level = (level) => `<span class="badge-soft level-${level.toLowerCase()}"><i class="bi bi-reception-${level === 'Beginner' ? 2 : level === 'Intermediate' ? 3 : 4}"></i>${level}</span>`;

LMS.ui.price = (p) => p === 0 ? '<span class="price free">Free</span>' : `<span class="price">${LMS.config.currency}${p}</span>`;

LMS.ui.thumb = (course, { label = true, bookmark = false, size = '' } = {}) => {
  const cat = LMS.getCategory(course.category);
  const saved = LMS.bookmarks.has(course.id);
  return `<div class="thumb ${course.color} ${size}">
      <i class="bi ${course.icon}"></i>
      ${label && cat ? `<span class="thumb-label">${cat.name}</span>` : ''}
      ${bookmark ? `<button class="thumb-action ${saved ? 'active' : ''}" data-bookmark="${course.id}" aria-label="${saved ? 'Remove bookmark' : 'Bookmark course'}" title="Bookmark"><i class="bi ${saved ? 'bi-bookmark-fill' : 'bi-bookmark'}"></i></button>` : ''}
    </div>`;
};

LMS.ui.courseCard = (c) => {
  const inst = LMS.getInstructor(c.instructor);
  const url = `${LMS.root()}course-details.html?id=${c.id}`;
  return `<article class="el-card hoverable course-card">
      <a href="${url}" tabindex="-1" aria-hidden="true">${LMS.ui.thumb(c, { bookmark: false })}</a>
      <div class="course-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          ${LMS.ui.level(c.level)}
          <button class="btn btn-link p-0 text-muted" data-bookmark="${c.id}" aria-label="Bookmark course"><i class="bi ${LMS.bookmarks.has(c.id) ? 'bi-bookmark-fill text-primary' : 'bi-bookmark'}"></i></button>
        </div>
        <h3 class="course-title"><a href="${url}">${c.title}</a></h3>
        <div class="d-flex align-items-center gap-2 mb-3 small text-muted">
          ${LMS.ui.avatar(inst.name, 'sm', inst.color)} <span>${inst.name}</span>
        </div>
        <div class="course-meta mb-3">
          <span><i class="bi bi-clock"></i>${c.hours}h</span>
          <span><i class="bi bi-play-circle"></i>${c.lessons} lessons</span>
          <span><i class="bi bi-people"></i>${LMS.fmtK(c.students)} enrolled</span>
        </div>
        <div class="course-footer">
          <div class="d-flex align-items-center gap-1"><span class="rating-value">${c.rating}</span>${LMS.ui.stars(c.rating)}<span class="small text-muted">(${LMS.fmt(c.reviews)})</span></div>
          ${LMS.ui.price(c.price)}
        </div>
      </div>
    </article>`;
};

LMS.ui.skeletonCards = (n = 6, col = 'col-md-6 col-xl-4') => Array.from({ length: n }, () => `
  <div class="${col}"><div class="el-card course-card" aria-hidden="true">
    <div class="skeleton skeleton-thumb"></div>
    <div class="course-body">
      <div class="skeleton skeleton-line" style="width:30%"></div>
      <div class="skeleton skeleton-line" style="width:90%;height:16px"></div>
      <div class="skeleton skeleton-line" style="width:60%;height:16px"></div>
      <div class="skeleton skeleton-line mt-3" style="width:45%"></div>
      <div class="skeleton skeleton-line mt-3" style="width:100%"></div>
    </div>
  </div></div>`).join('');

LMS.ui.empty = ({ icon = 'bi-inbox', title = 'Nothing here yet', text = '', action = '' } = {}) => `
  <div class="empty-state">
    <span class="icon-box tone-primary"><i class="bi ${icon}"></i></span>
    <h5>${title}</h5><p>${text}</p>${action}
  </div>`;

LMS.ui.error = (retryFn) => {
  const id = 'retry-' + Math.random().toString(36).slice(2, 8);
  setTimeout(() => document.getElementById(id)?.addEventListener('click', retryFn));
  return `<div class="empty-state">
    <span class="icon-box tone-danger"><i class="bi bi-wifi-off"></i></span>
    <h5>Something went wrong</h5><p>We couldn't load this content. Check your connection and try again.</p>
    <button class="btn btn-outline-primary" id="${id}"><i class="bi bi-arrow-clockwise me-1"></i>Try again</button>
  </div>`;
};

LMS.ui.status = (text, tone) => `<span class="status-pill status-${tone}">${text}</span>`;

/* 3. Toasts & confirmation modals ---------------------------------------- */
LMS.ui.toast = (message, type = 'success', title) => {
  let wrap = document.getElementById('toastWrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toastWrap';
    wrap.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    wrap.setAttribute('aria-live', 'polite');
    document.body.appendChild(wrap);
  }
  const icons = { success: 'bi-check-circle-fill text-success', error: 'bi-x-circle-fill text-danger', warning: 'bi-exclamation-triangle-fill text-warning', info: 'bi-info-circle-fill text-primary' };
  const defaults = { success: 'Success', error: 'Error', warning: 'Warning', info: 'Info' };
  const el = document.createElement('div');
  el.className = 'toast el-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="toast-body">
      <i class="bi ${icons[type] || icons.info} toast-icon"></i>
      <div class="flex-grow-1"><strong class="d-block mb-1">${title || defaults[type]}</strong><span class="small text-muted">${message}</span></div>
      <button type="button" class="btn-close btn-sm" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>`;
  wrap.appendChild(el);
  const t = new bootstrap.Toast(el, { delay: 3800 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
};

LMS.ui.confirm = ({ title = 'Are you sure?', message = '', confirmText = 'Confirm', variant = 'danger', icon = 'bi-exclamation-triangle' } = {}) =>
  new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'modal fade';
    el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered" style="max-width:420px"><div class="modal-content">
        <div class="modal-body p-4 text-center">
          <span class="icon-box lg tone-${variant === 'danger' ? 'danger' : 'primary'} mb-3"><i class="bi ${icon}"></i></span>
          <h5 class="mb-2">${title}</h5><p class="text-muted mb-4">${message}</p>
          <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-light flex-fill" data-bs-dismiss="modal">Cancel</button>
            <button class="btn btn-${variant} flex-fill" data-confirm>${confirmText}</button>
          </div>
        </div></div></div>`;
    document.body.appendChild(el);
    const modal = new bootstrap.Modal(el);
    let ok = false;
    el.querySelector('[data-confirm]').addEventListener('click', () => { ok = true; modal.hide(); });
    el.addEventListener('hidden.bs.modal', () => { el.remove(); resolve(ok); });
    modal.show();
  });

/* Button loading state helper */
LMS.ui.loading = (btn, on = true, text = 'Please wait...') => {
  if (on) {
    btn.dataset.original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${text}`;
  } else {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.original || btn.innerHTML;
  }
};

/* 4. Theme & language ---------------------------------------------------- */
LMS.theme = {
  get() { return localStorage.getItem('el-theme') || 'light'; },
  set(t) {
    localStorage.setItem('el-theme', t);
    document.documentElement.setAttribute('data-bs-theme', t);
    document.querySelectorAll('[data-theme-toggle] i').forEach(i => { i.className = t === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars'; });
    document.querySelectorAll('[data-theme-switch]').forEach(s => { s.checked = t === 'dark'; });
  },
  toggle() { this.set(this.get() === 'dark' ? 'light' : 'dark'); }
};

LMS.ui.langSelect = () => `<select class="form-select form-select-sm lang-select" aria-label="Language">
    <option value="en">EN</option><option value="so">SO</option></select>`;

/* 5. Public navbar & footer ---------------------------------------------- */
LMS.ui.brand = () => `<span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>${LMS.config.brand}`;

LMS.components = {
  publicNav() {
    const r = LMS.root();
    const page = document.body.dataset.page;
    const link = (href, key, label, p) => `<li class="nav-item"><a class="nav-link ${page === p ? 'active' : ''}" href="${r}${href}" data-i18n="${key}">${label}</a></li>`;
    return `<nav class="navbar navbar-expand-xl site-nav fixed-top" aria-label="Main navigation">
      <div class="container">
        <a class="navbar-brand brand" href="${r}index.html">${LMS.ui.brand()}</a>
        <button class="navbar-toggler border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
          <i class="bi bi-list fs-2"></i>
        </button>
        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav mx-auto mb-3 mb-xl-0">
            ${link('index.html', 'nav.home', 'Home', 'home')}
            ${link('courses.html', 'nav.courses', 'Courses', 'courses')}
            ${link('index.html#categories', 'nav.categories', 'Categories', '-')}
            ${link('index.html#instructors', 'nav.instructors', 'Instructors', '-')}
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Dashboards</a>
              <ul class="dropdown-menu">
                <li><a class="dropdown-item" href="${r}student/dashboard.html"><i class="bi bi-person me-2"></i>Student</a></li>
                <li><a class="dropdown-item" href="${r}instructor/dashboard.html"><i class="bi bi-easel me-2"></i>Instructor</a></li>
                <li><a class="dropdown-item" href="${r}admin/dashboard.html"><i class="bi bi-shield-check me-2"></i>Administrator</a></li>
              </ul>
            </li>
          </ul>
          <div class="d-flex align-items-center gap-2 flex-wrap">
            ${LMS.ui.langSelect()}
            <button class="btn btn-light btn-icon" data-theme-toggle aria-label="Toggle dark mode"><i class="bi bi-moon-stars"></i></button>
            <a href="${r}login.html" class="btn btn-light" data-i18n="auth.login">Log in</a>
            <a href="${r}register.html" class="btn btn-primary" data-i18n="auth.getStarted">Get started</a>
          </div>
        </div>
      </div>
    </nav>`;
  },

  footer() {
    const r = LMS.root();
    const cats = LMS.data.categories.slice(0, 5).map(c => `<li><a href="${r}courses.html?category=${c.id}">${c.name}</a></li>`).join('');
    return `<footer class="site-footer">
      <div class="container">
        <div class="row g-4">
          <div class="col-lg-4">
            <a href="${r}index.html" class="brand mb-3">${LMS.ui.brand()}</a>
            <p class="mt-3 mb-4" style="max-width:320px">A modern learning platform helping students and professionals in Somalia and beyond build in-demand skills.</p>
            <div class="d-flex gap-2">
              <a href="#" class="social-link" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
              <a href="#" class="social-link" aria-label="X"><i class="bi bi-twitter-x"></i></a>
              <a href="#" class="social-link" aria-label="LinkedIn"><i class="bi bi-linkedin"></i></a>
              <a href="#" class="social-link" aria-label="YouTube"><i class="bi bi-youtube"></i></a>
            </div>
          </div>
          <div class="col-6 col-md-3 col-lg-2"><h6>Platform</h6><ul>
            <li><a href="${r}courses.html">Browse Courses</a></li><li><a href="${r}index.html#instructors">Instructors</a></li>
            <li><a href="${r}register.html">Become a Student</a></li><li><a href="${r}register.html?role=instructor">Teach on ${LMS.config.brand}</a></li></ul></div>
          <div class="col-6 col-md-3 col-lg-2"><h6>Categories</h6><ul>${cats}</ul></div>
          <div class="col-6 col-md-3 col-lg-2"><h6>Dashboards</h6><ul>
            <li><a href="${r}student/dashboard.html">Student</a></li><li><a href="${r}instructor/dashboard.html">Instructor</a></li>
            <li><a href="${r}admin/dashboard.html">Admin</a></li><li><a href="${r}404.html">Error page</a></li></ul></div>
          <div class="col-6 col-md-3 col-lg-2"><h6>Support</h6><ul>
            <li><a href="#">Help Center</a></li><li><a href="#">Contact Us</a></li><li><a href="#">Privacy Policy</a></li><li><a href="#">Terms of Use</a></li></ul></div>
        </div>
        <div class="footer-bottom d-flex flex-wrap justify-content-between gap-2">
          <span>&copy; ${new Date().getFullYear()} ${LMS.config.brand}. All rights reserved.</span>
          <span>Built with HTML, CSS, JavaScript &amp; Bootstrap 5</span>
        </div>
      </div>
    </footer>`;
  }
};

/* 6. Form validation ----------------------------------------------------- */
LMS.forms = {
  /** Validate a form; returns true when valid. Handles [data-match] and custom messages. */
  validate(form) {
    form.querySelectorAll('[data-match]').forEach(input => {
      const other = form.querySelector(input.dataset.match);
      input.setCustomValidity(other && input.value !== other.value ? 'Passwords do not match' : '');
    });
    const valid = form.checkValidity();
    form.classList.add('was-validated');
    if (!valid) form.querySelector(':invalid')?.focus();
    return valid;
  },

  strength(pw) {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  },

  init() {
    // Generic forms: <form data-validate data-success="Saved!" data-redirect="page.html">
    document.querySelectorAll('form[data-validate]').forEach(form => {
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!LMS.forms.validate(form)) {
          LMS.ui.toast('Please fix the highlighted fields and try again.', 'error', 'Check your form');
          return;
        }
        if (typeof form.onValid === 'function') return form.onValid(form);
        const btn = form.querySelector('[type="submit"]');
        if (btn) LMS.ui.loading(btn, true);
        await delay(null, 700);
        if (btn) LMS.ui.loading(btn, false);
        LMS.ui.toast(form.dataset.success || 'Your changes have been saved.', 'success');
        if (form.dataset.redirect) setTimeout(() => { location.href = form.dataset.redirect; }, 900);
        else if (form.dataset.reset !== 'false') { /* keep values for prototype */ }
        const modal = form.closest('.modal');
        if (modal) bootstrap.Modal.getInstance(modal)?.hide();
      });
      form.addEventListener('input', (e) => {
        if (e.target.matches('[data-match]') || form.querySelector('[data-match]')) {
          form.querySelectorAll('[data-match]').forEach(input => {
            const other = form.querySelector(input.dataset.match);
            input.setCustomValidity(other && input.value !== other.value ? 'Passwords do not match' : '');
          });
        }
      });
    });

    // Show/hide password buttons
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle-password]');
      if (!btn) return;
      const input = document.querySelector(btn.dataset.togglePassword);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.querySelector('i').className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    // Password strength meters
    document.querySelectorAll('[data-strength]').forEach(input => {
      const meter = document.querySelector(input.dataset.strength);
      const label = meter?.nextElementSibling;
      const colors = ['var(--el-danger)', 'var(--el-danger)', 'var(--el-warning)', 'var(--el-primary)', 'var(--el-success)'];
      const names = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
      input.addEventListener('input', () => {
        const s = input.value ? LMS.forms.strength(input.value) : 0;
        meter.querySelectorAll('span').forEach((bar, i) => { bar.style.background = i < s ? colors[s] : ''; });
        if (label) label.textContent = input.value ? `Password strength: ${names[s]}` : 'Use 8+ characters with letters, numbers & symbols';
      });
    });
  }
};

/* 7. Bookmarks (persisted in localStorage) ------------------------------- */
LMS.bookmarks = {
  all() { try { return JSON.parse(localStorage.getItem('el-bookmarks')) || [2, 7, 6]; } catch { return []; } },
  has(id) { return this.all().includes(Number(id)); },
  toggle(id) {
    id = Number(id);
    const list = this.all();
    const i = list.indexOf(id);
    if (i > -1) list.splice(i, 1); else list.push(id);
    localStorage.setItem('el-bookmarks', JSON.stringify(list));
    return i === -1;
  }
};

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-bookmark]');
  if (!btn) return;
  e.preventDefault();
  const added = LMS.bookmarks.toggle(btn.dataset.bookmark);
  document.querySelectorAll(`[data-bookmark="${btn.dataset.bookmark}"] i`).forEach(i => {
    i.className = added ? (i.closest('.thumb-action') ? 'bi bi-bookmark-fill' : 'bi bi-bookmark-fill text-primary') : 'bi bi-bookmark';
    i.closest('.thumb-action')?.classList.toggle('active', added);
  });
  LMS.ui.toast(added ? 'Course saved to your bookmarks.' : 'Course removed from bookmarks.', added ? 'success' : 'info', added ? 'Bookmarked' : 'Removed');
  document.dispatchEvent(new CustomEvent('lms:bookmarks'));
});

/* 8. Init ---------------------------------------------------------------- */
LMS.initReveal = () => {
  const els = document.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach(el => io.observe(el));
};

document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('site-header');
  if (header) header.innerHTML = LMS.components.publicNav();
  const footer = document.getElementById('site-footer');
  if (footer) footer.innerHTML = LMS.components.footer();

  LMS.theme.set(LMS.theme.get());
  document.addEventListener('click', (e) => { if (e.target.closest('[data-theme-toggle]')) LMS.theme.toggle(); });
  document.addEventListener('change', (e) => {
    if (e.target.matches('.lang-select')) LMS.lang.set(e.target.value);
    if (e.target.matches('[data-theme-switch]')) LMS.theme.set(e.target.checked ? 'dark' : 'light');
  });

  const nav = document.querySelector('.site-nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  LMS.forms.init();
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => new bootstrap.Tooltip(el));
  LMS.lang.apply();
  LMS.initReveal();
});
