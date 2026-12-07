/* ==========================================================================
   EduNova LMS — Dashboard shell & charts
   --------------------------------------------------------------------------
   Every dashboard page declares its role and page on <body>:
     <body class="dash-body" data-role="student" data-page="dashboard" data-root="../">
   and provides empty #sidebar and #topbar elements. This file renders the
   sidebar, top navigation (search, language, theme, notifications, profile)
   and offers lightweight SVG charts (no chart library needed).
   ========================================================================== */
window.LMS = window.LMS || {};

/* 1. Navigation config per role ------------------------------------------ */
LMS.nav = {
  student: [
    { section: 'side.main', label: 'Main', items: [
      { page: 'dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2', key: 'side.dashboard', label: 'Dashboard' },
      { page: 'my-courses', href: 'my-courses.html', icon: 'bi-journal-bookmark', key: 'side.myCourses', label: 'My Courses' },
      { page: 'browse', href: '../courses.html', icon: 'bi-compass', key: 'side.browse', label: 'Browse Courses' } ] },
    { section: 'side.learning', label: 'Learning', items: [
      { page: 'learning', href: 'learning.html', icon: 'bi-play-circle', key: 'side.learn', label: 'Continue Learning' },
      { page: 'quiz', href: 'quiz.html', icon: 'bi-patch-question', key: 'side.quizzes', label: 'Quizzes' },
      { page: 'assignments', href: 'assignments.html', icon: 'bi-file-earmark-text', key: 'side.assignments', label: 'Assignments', badge: 2 },
      { page: 'progress', href: 'progress.html', icon: 'bi-award', key: 'side.progress', label: 'Progress & Certificates' },
      { page: 'bookmarks', href: 'bookmarks.html', icon: 'bi-bookmark', key: 'side.bookmarks', label: 'Bookmarks' } ] },
    { section: 'side.account', label: 'Account', items: [
      { page: 'profile', href: 'profile.html', icon: 'bi-person-gear', key: 'side.profile', label: 'Profile & Settings' } ] }
  ],
  instructor: [
    { section: 'side.main', label: 'Main', items: [
      { page: 'dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2', key: 'side.dashboard', label: 'Dashboard' },
      { page: 'courses', href: 'courses.html', icon: 'bi-collection-play', key: 'side.courses', label: 'Courses' },
      { page: 'create-course', href: 'create-course.html', icon: 'bi-plus-square', key: 'side.createCourse', label: 'Create Course' } ] },
    { section: 'side.teaching', label: 'Teaching', items: [
      { page: 'students', href: 'students.html', icon: 'bi-people', key: 'side.students', label: 'Students' },
      { page: 'assignments', href: 'assignments.html', icon: 'bi-clipboard-check', key: 'side.reviews', label: 'Assignments & Grades', badge: 3 },
      { page: 'announcements', href: 'announcements.html', icon: 'bi-megaphone', key: 'side.announcements', label: 'Announcements' },
      { page: 'analytics', href: 'analytics.html', icon: 'bi-graph-up-arrow', key: 'side.analytics', label: 'Analytics' } ] }
  ],
  admin: [
    { section: 'side.main', label: 'Main', items: [
      { page: 'dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2', key: 'side.dashboard', label: 'Dashboard' } ] },
    { section: 'side.management', label: 'Management', items: [
      { page: 'users', href: 'users.html', icon: 'bi-people', key: 'side.users', label: 'Users' },
      { page: 'courses', href: 'courses.html', icon: 'bi-collection', key: 'side.courseMgmt', label: 'Courses & Categories', badge: 3 },
      { page: 'reports', href: 'reports.html', icon: 'bi-bar-chart', key: 'side.reports', label: 'Reports' } ] },
    { section: 'side.platform', label: 'Platform', items: [
      { page: 'settings', href: 'settings.html', icon: 'bi-gear', key: 'side.platformSettings', label: 'Platform Settings' } ] }
  ]
};

/* 2. Shell rendering ----------------------------------------------------- */
LMS.shell = {
  role() { return document.body.dataset.role || 'student'; },
  user() { return LMS.data.currentUser[this.role()]; },

  sidebar() {
    const page = document.body.dataset.page;
    const role = this.role();
    const user = this.user();
    const nav = LMS.nav[role].map(group => `
      <div class="sidebar-section" data-i18n="${group.section}">${group.label}</div>
      ${group.items.map(it => `<a href="${it.href}" class="sidebar-link ${it.page === page ? 'active' : ''}" ${it.page === page ? 'aria-current="page"' : ''}>
          <i class="bi ${it.icon}"></i><span data-i18n="${it.key}">${it.label}</span>
          ${it.badge ? `<span class="badge rounded-pill text-bg-${role === 'admin' ? 'warning' : 'primary'}">${it.badge}</span>` : ''}
        </a>`).join('')}`).join('');
    const promo = role === 'student'
      ? `<div class="upgrade-card mb-3"><strong><i class="bi bi-fire text-warning me-1"></i>7-day streak!</strong>You studied every day this week. Keep it up.</div>`
      : role === 'instructor'
        ? `<div class="upgrade-card mb-3"><strong><i class="bi bi-lightbulb text-warning me-1"></i>Teaching tip</strong>Courses with quizzes every module have 32% higher completion.</div>`
        : `<div class="upgrade-card mb-3"><strong><i class="bi bi-hdd-stack text-warning me-1"></i>System status</strong>All services operational · 99.98% uptime</div>`;
    return `
      <div class="sidebar-header">
        <a href="../index.html" class="brand">${LMS.ui.brand()}</a>
        <button class="btn btn-light btn-icon btn-sm d-lg-none" data-sidebar-close aria-label="Close menu"><i class="bi bi-x-lg"></i></button>
      </div>
      <nav class="sidebar-nav" aria-label="Dashboard navigation">${nav}</nav>
      <div class="sidebar-footer">
        ${promo}
        <div class="d-flex align-items-center gap-2">
          ${LMS.ui.avatar(user.name, 'sm', user.color)}
          <div class="min-w-0 flex-grow-1"><div class="fw-semibold small text-truncate">${user.name}</div><div class="small-xs text-muted">${user.role}</div></div>
          <button class="btn btn-light btn-icon btn-sm" data-logout aria-label="Log out" title="Log out"><i class="bi bi-box-arrow-right"></i></button>
        </div>
      </div>`;
  },

  topbar() {
    const user = this.user();
    const role = this.role();
    const notifs = LMS.data.notifications.map(n => `
      <a href="#" class="notif-item ${n.unread ? 'unread' : ''}">
        <span class="icon-box sm tone-${n.tone}"><i class="bi ${n.icon}"></i></span>
        <span><span class="d-block mb-1">${n.text}</span><small>${n.time}</small></span>
      </a>`).join('');
    const unread = LMS.data.notifications.filter(n => n.unread).length;
    const profileHref = role === 'student' ? 'profile.html' : role === 'admin' ? 'settings.html' : '#';
    return `
      <button class="topbar-btn ${document.body.classList.contains('learn-mode') ? '' : 'd-lg-none'}" data-sidebar-open aria-label="Open menu"><i class="bi bi-list"></i></button>
      <div class="topbar-search" role="search">
        <i class="bi bi-search"></i>
        <input type="search" class="form-control" id="globalSearch" placeholder="Search courses, lessons..." data-i18n-placeholder="common.search" autocomplete="off" aria-label="Search">
        <kbd class="d-none d-xl-inline">/</kbd>
        <div class="search-results" id="searchResults" role="listbox"></div>
      </div>
      <div class="topbar-actions">
        ${LMS.ui.langSelect()}
        <button class="topbar-btn" data-theme-toggle aria-label="Toggle dark mode"><i class="bi bi-moon-stars"></i></button>
        <div class="dropdown">
          <button class="topbar-btn" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false" aria-label="Notifications">
            <i class="bi bi-bell"></i>${unread ? '<span class="dot" id="notifDot"></span>' : ''}
          </button>
          <div class="dropdown-menu dropdown-menu-end notif-menu">
            <div class="notif-head"><strong data-i18n="common.notifications">Notifications</strong>
              <button class="btn btn-link btn-sm p-0" id="markAllRead" data-i18n="common.markAllRead">Mark all as read</button></div>
            <div style="max-height:340px;overflow-y:auto">${notifs}</div>
            <div class="text-center p-2"><a href="#" class="small fw-semibold" data-i18n="common.viewAll">View all</a></div>
          </div>
        </div>
        <div class="dropdown">
          <button class="profile-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Account menu">
            ${LMS.ui.avatar(user.name, 'sm', user.color)}
            <span class="profile-meta text-start d-none d-md-block"><span class="d-block fw-semibold small lh-sm">${user.name}</span><span class="small-xs text-muted">${user.role}</span></span>
            <i class="bi bi-chevron-down small text-muted d-none d-md-inline"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end" style="min-width:230px">
            <li class="px-3 py-2"><div class="fw-semibold">${user.name}</div><div class="small text-muted">${user.email}</div></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" href="${profileHref}"><i class="bi bi-person me-2"></i><span data-i18n="common.profile">My Profile</span></a></li>
            <li><a class="dropdown-item" href="${profileHref}${role === 'student' ? '#settings' : ''}"><i class="bi bi-gear me-2"></i><span data-i18n="common.settings">Settings</span></a></li>
            <li><a class="dropdown-item" href="#"><i class="bi bi-question-circle me-2"></i><span data-i18n="common.help">Help Center</span></a></li>
            <li><hr class="dropdown-divider"></li>
            <li><h6 class="dropdown-header">Switch demo role</h6></li>
            ${['student', 'instructor', 'admin'].filter(r => r !== role).map(r => `<li><a class="dropdown-item" href="../${r}/dashboard.html"><i class="bi bi-arrow-left-right me-2"></i>${r[0].toUpperCase() + r.slice(1)} view</a></li>`).join('')}
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" href="#" data-logout><i class="bi bi-box-arrow-right me-2"></i><span data-i18n="auth.logout">Log out</span></a></li>
          </ul>
        </div>
      </div>`;
  },

  footer() {
    return `<span>&copy; ${new Date().getFullYear()} ${LMS.config.brand} Learning Management System</span><span>v1.0 · Front-end prototype</span>`;
  },

  initSearch() {
    const input = document.getElementById('globalSearch');
    const box = document.getElementById('searchResults');
    if (!input) return;
    const pages = LMS.nav[this.role()].flatMap(g => g.items);
    const render = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { box.classList.remove('show'); return; }
      const courses = LMS.data.courses.filter(c => c.title.toLowerCase().includes(q)).slice(0, 5);
      const pg = pages.filter(p => p.label.toLowerCase().includes(q)).slice(0, 3);
      let html = '';
      if (pg.length) html += '<div class="small-xs text-muted fw-semibold px-2 pt-1 pb-1">PAGES</div>' + pg.map(p => `<a href="${p.href}"><i class="bi ${p.icon} text-muted"></i>${p.label}</a>`).join('');
      if (courses.length) html += '<div class="small-xs text-muted fw-semibold px-2 pt-2 pb-1">COURSES</div>' + courses.map(c => `<a href="../course-details.html?id=${c.id}"><span class="thumb sm ${c.color}" style="width:44px"><i class="bi ${c.icon}"></i></span><span class="text-truncate">${c.title}</span></a>`).join('');
      box.innerHTML = html || `<div class="p-3 text-center small text-muted"><i class="bi bi-search d-block fs-4 mb-1"></i>No results for “${LMS.esc(input.value)}”</div>`;
      box.classList.add('show');
    };
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    document.addEventListener('click', (e) => { if (!e.target.closest('.topbar-search')) box.classList.remove('show'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.target.matches('input, textarea, select')) { e.preventDefault(); input.focus(); }
      if (e.key === 'Escape') { box.classList.remove('show'); document.body.classList.remove('sidebar-open'); }
    });
  },

  init() {
    const sb = document.getElementById('sidebar');
    const tb = document.getElementById('topbar');
    const ft = document.getElementById('dash-footer');
    if (!sb || !tb) return;
    sb.innerHTML = this.sidebar();
    tb.innerHTML = this.topbar();
    if (ft) ft.innerHTML = this.footer();
    if (!document.querySelector('.sidebar-backdrop')) {
      const bd = document.createElement('div');
      bd.className = 'sidebar-backdrop';
      bd.setAttribute('data-sidebar-close', '');
      document.body.appendChild(bd);
    }
    document.addEventListener('click', async (e) => {
      if (e.target.closest('[data-sidebar-open]')) document.body.classList.add('sidebar-open');
      if (e.target.closest('[data-sidebar-close]')) document.body.classList.remove('sidebar-open');
      if (e.target.closest('[data-logout]')) {
        e.preventDefault();
        const ok = await LMS.ui.confirm({ title: 'Log out?', message: 'You will need to sign in again to access your dashboard.', confirmText: 'Log out', variant: 'primary', icon: 'bi-box-arrow-right' });
        if (ok) location.href = '../login.html';
      }
    });
    document.getElementById('markAllRead')?.addEventListener('click', () => {
      document.querySelectorAll('.notif-item.unread').forEach(n => n.classList.remove('unread'));
      document.getElementById('notifDot')?.remove();
      LMS.ui.toast('All notifications marked as read.', 'info', 'Notifications');
    });
    this.initSearch();
  }
};

/* 3. Charts (SVG, responsive, with hover tooltips) ----------------------- */
LMS.charts = {
  _niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v || 1)));
    return Math.ceil(v / p * 2) / 2 * p;
  },
  _table(labels, values, fmt) {
    return `<table class="visually-hidden"><thead><tr><th>Label</th><th>Value</th></tr></thead><tbody>${labels.map((l, i) => `<tr><td>${l}</td><td>${fmt(values[i])}</td></tr>`).join('')}</tbody></table>`;
  },
  _mount(el, draw) {
    // Redraws on resize; a chart re-rendered with new data replaces its draw function
    el._draw = draw;
    draw();
    if (el._observed) return;
    el._observed = true;
    let w = el.clientWidth;
    new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; el._draw(); } }).observe(el);
  },

  /** Vertical bar chart: single series, brand blue. */
  bar(el, { labels, values, height = 240, format = v => v, unit = '' }) {
    const draw = () => {
      const W = Math.max(el.clientWidth, 280), H = height, pl = 36, pr = 8, pt = 12, pb = 28;
      const max = this._niceMax(Math.max(...values));
      const cw = (W - pl - pr) / values.length;
      const bw = Math.min(36, cw * 0.55);
      const y = v => pt + (H - pt - pb) * (1 - v / max);
      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const v = max / 4 * i, yy = y(v);
        grid += `<line class="grid-line" x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${pl - 8}" y="${yy + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
      }
      const bars = values.map((v, i) => {
        const x = pl + cw * i + (cw - bw) / 2, top = y(v), h = Math.max(H - pb - top, 0), r = Math.min(4, h);
        const path = `M${x},${H - pb} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - pb} Z`;
        return `<path class="bar" d="${path}" data-i="${i}"/>
          <rect class="bar-hit" x="${pl + cw * i}" y="${pt}" width="${cw}" height="${H - pt - pb}" data-i="${i}"/>
          <text class="axis-label" x="${pl + cw * i + cw / 2}" y="${H - 8}" text-anchor="middle">${labels[i]}</text>`;
      }).join('');
      el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Bar chart">${grid}${bars}</svg><div class="chart-tooltip"></div>${this._table(labels, values, format)}`;
      const tip = el.querySelector('.chart-tooltip');
      el.querySelectorAll('.bar-hit').forEach(hit => {
        hit.addEventListener('mouseenter', () => {
          const i = +hit.dataset.i;
          el.querySelectorAll('.bar').forEach(b => b.classList.toggle('dim', +b.dataset.i !== i));
          tip.innerHTML = `<span>${labels[i]}</span><strong>${format(values[i])}${unit}</strong>`;
          tip.style.left = (pl + cw * i + cw / 2) + 'px';
          tip.style.top = y(values[i]) + 'px';
          tip.classList.add('show');
        });
        hit.addEventListener('mouseleave', () => { tip.classList.remove('show'); el.querySelectorAll('.bar').forEach(b => b.classList.remove('dim')); });
      });
    };
    this._mount(el, draw);
  },

  /** Line/area chart: single series with crosshair tooltip. */
  line(el, { labels, values, height = 260, format = v => LMS.fmt(v), unit = '' }) {
    const draw = () => {
      const W = Math.max(el.clientWidth, 280), H = height, pl = 44, pr = 12, pt = 14, pb = 28;
      const max = this._niceMax(Math.max(...values));
      const step = (W - pl - pr) / (values.length - 1);
      const x = i => pl + step * i;
      const y = v => pt + (H - pt - pb) * (1 - v / max);
      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const v = max / 4 * i, yy = y(v);
        grid += `<line class="grid-line" x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${pl - 8}" y="${yy + 4}" text-anchor="end">${LMS.fmtK(Math.round(v))}</text>`;
      }
      const every = Math.ceil(labels.length / Math.floor((W - pl) / 56));
      const xl = labels.map((l, i) => i % every === 0 ? `<text class="axis-label" x="${x(i)}" y="${H - 8}" text-anchor="middle">${l}</text>` : '').join('');
      const pts = values.map((v, i) => `${x(i)},${y(v)}`);
      const line = `M${pts.join(' L')}`;
      const area = `${line} L${x(values.length - 1)},${H - pb} L${pl},${H - pb} Z`;
      el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Line chart">${grid}${xl}
        <path class="area" d="${area}"/><path class="line" d="${line}"/>
        <line class="crosshair" y1="${pt}" y2="${H - pb}" style="display:none"/>
        <circle class="marker" r="5" style="display:none"/>
        <rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}" fill="transparent" class="hit"/></svg>
        <div class="chart-tooltip"></div>${this._table(labels, values, format)}`;
      const svg = el.querySelector('svg'), tip = el.querySelector('.chart-tooltip');
      const ch = el.querySelector('.crosshair'), mk = el.querySelector('.marker');
      const hit = el.querySelector('.hit');
      hit.addEventListener('mousemove', (e) => {
        const rect = svg.getBoundingClientRect();
        const i = Math.max(0, Math.min(values.length - 1, Math.round((e.clientX - rect.left - pl) / step)));
        ch.setAttribute('x1', x(i)); ch.setAttribute('x2', x(i)); ch.style.display = '';
        mk.setAttribute('cx', x(i)); mk.setAttribute('cy', y(values[i])); mk.style.display = '';
        tip.innerHTML = `<span>${labels[i]}</span><strong>${format(values[i])}${unit}</strong>`;
        tip.style.left = x(i) + 'px'; tip.style.top = y(values[i]) + 'px';
        tip.classList.add('show');
      });
      hit.addEventListener('mouseleave', () => { ch.style.display = 'none'; mk.style.display = 'none'; tip.classList.remove('show'); });
    };
    this._mount(el, draw);
  },

  /** Horizontal bars as HTML (ranked categories). */
  hbars(el, rows, { format = v => LMS.fmt(v) } = {}) {
    const max = Math.max(...rows.map(r => r.value));
    el.innerHTML = rows.map(r => `<div class="hbar-row" title="${r.label}: ${format(r.value)}">
        <span class="text-truncate">${r.label}</span>
        <div class="hbar-track"><div class="hbar-fill" style="width:${(r.value / max * 100).toFixed(1)}%"></div></div>
        <span class="text-end fw-semibold">${format(r.value)}</span></div>`).join('');
  }
};

/* 4. Shared table helpers (search + filter + pagination) ----------------- */
LMS.table = {
  /**
   * Render a client-side filtered, paginated table.
   * opts: { rows, tbody, render(row), search, filters: [{el, key}], pageSize, info, pager, empty }
   */
  create(opts) {
    const state = { page: 1 };
    const run = () => {
      const q = (opts.search?.value || '').trim().toLowerCase();
      let rows = opts.rows().filter(r => !q || JSON.stringify(r).toLowerCase().includes(q));
      (opts.filters || []).forEach(f => { if (f.el.value) rows = rows.filter(r => String(r[f.key]) === f.el.value); });
      const size = opts.pageSize || 8;
      const pages = Math.max(1, Math.ceil(rows.length / size));
      state.page = Math.min(state.page, pages);
      const slice = rows.slice((state.page - 1) * size, state.page * size);
      opts.tbody.innerHTML = slice.length ? slice.map(opts.render).join('')
        : `<tr><td colspan="20">${LMS.ui.empty({ icon: 'bi-search', title: 'No matching results', text: 'Try a different search term or clear the filters.' })}</td></tr>`;
      if (opts.info) opts.info.textContent = rows.length ? `Showing ${(state.page - 1) * size + 1}–${(state.page - 1) * size + slice.length} of ${rows.length}` : 'No results';
      if (opts.pager) {
        opts.pager.innerHTML = `<li class="page-item ${state.page === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${state.page - 1}" aria-label="Previous"><i class="bi bi-chevron-left"></i></a></li>` +
          Array.from({ length: pages }, (_, i) => `<li class="page-item ${state.page === i + 1 ? 'active' : ''}"><a class="page-link" href="#" data-p="${i + 1}">${i + 1}</a></li>`).join('') +
          `<li class="page-item ${state.page === pages ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${state.page + 1}" aria-label="Next"><i class="bi bi-chevron-right"></i></a></li>`;
      }
      opts.after?.();
    };
    opts.search?.addEventListener('input', () => { state.page = 1; run(); });
    (opts.filters || []).forEach(f => f.el.addEventListener('change', () => { state.page = 1; run(); }));
    opts.pager?.addEventListener('click', (e) => {
      const a = e.target.closest('[data-p]'); if (!a) return;
      e.preventDefault(); state.page = +a.dataset.p; run();
    });
    run();
    return { refresh: run };
  }
};

document.addEventListener('DOMContentLoaded', () => {
  LMS.shell.init();
  LMS.theme.set(LMS.theme.get());
  LMS.lang.apply();
});
