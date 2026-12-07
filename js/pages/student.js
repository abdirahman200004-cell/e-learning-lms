/* ==========================================================================
   Student pages — each page is selected by <body data-page="...">
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const pages = {
    'dashboard': dashboardPage,
    'my-courses': myCoursesPage,
    'assignments': assignmentsPage,
    'progress': progressPage,
    'bookmarks': bookmarksPage,
    'profile': profilePage
  };
  pages[document.body.dataset.page]?.();
  LMS.lang.apply();
});

const enrolledCourses = () => LMS.data.enrollments.map(e => ({ ...e, course: LMS.getCourse(e.courseId) }));
const statusInfo = {
  'in-progress': ['In progress', 'primary'],
  'completed': ['Completed', 'success'],
  'not-started': ['Not started', 'muted']
};
const assignStatus = {
  pending: ['Pending', 'warning'],
  submitted: ['Submitted', 'primary'],
  graded: ['Graded', 'success'],
  late: ['Overdue', 'danger']
};

/* ---- Dashboard ---------------------------------------------------------- */
function dashboardPage() {
  document.getElementById('todayLabel').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // Continue learning
  document.getElementById('continueList').innerHTML = enrolledCourses().filter(e => e.status === 'in-progress').map(e => `
    <div class="list-row">
      <div class="thumb sm ${e.course.color}" style="width:96px"><i class="bi ${e.course.icon}"></i></div>
      <div class="flex-grow-1 min-w-0">
        <div class="title text-truncate">${e.course.title}</div>
        <div class="sub mb-2">Next: ${e.lastLesson} · ${e.lastAccessed}</div>
        <div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" role="progressbar" aria-label="Progress" aria-valuenow="${e.progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${e.progress}%"></div></div><span class="small fw-semibold">${e.progress}%</span></div>
      </div>
      <a href="learning.html" class="btn btn-primary btn-sm btn-icon" aria-label="Continue ${e.course.title}"><i class="bi bi-play-fill"></i></a>
    </div>`).join('');

  // Deadlines
  const upcoming = LMS.data.assignments.filter(a => a.status === 'pending' || a.status === 'submitted').sort((a, b) => a.due.localeCompare(b.due));
  document.getElementById('deadlineList').innerHTML = upcoming.map(a => {
    const d = new Date(a.due + 'T00:00:00'), left = LMS.daysUntil(a.due);
    return `<a href="assignments.html?id=${a.id}" class="list-row">
      <span class="date-chip"><span class="m">${d.toLocaleDateString('en-US', { month: 'short' })}</span><span class="d">${d.getDate()}</span></span>
      <div class="min-w-0 flex-grow-1"><div class="title text-truncate">${a.title}</div><div class="sub text-truncate">${LMS.getCourse(a.courseId).title}</div></div>
      ${a.status === 'submitted' ? LMS.ui.status('Submitted', 'primary') : LMS.ui.status(left <= 3 ? `${left}d left` : `${left} days`, left <= 3 ? 'danger' : 'warning')}
    </a>`;
  }).join('') + `<div class="list-row"><span class="date-chip"><span class="m">Dec</span><span class="d">12</span></span><div class="flex-grow-1"><div class="title">CSS Layouts Quiz</div><div class="sub">Web Development Bootcamp</div></div>${LMS.ui.status('Quiz', 'muted')}</div>`;

  // Activity chart (+ "last week" toggle)
  const ranges = { week: LMS.data.activity.hours, last: [2.0, 1.1, 2.6, 1.8, 3.2, 2.9, 0.6] };
  const drawActivity = (key) => {
    const v = ranges[key], total = v.reduce((a, b) => a + b, 0);
    document.getElementById('activityTotal').textContent = total.toFixed(1) + 'h';
    document.getElementById('activityAvg').textContent = (total / 7).toFixed(1) + 'h';
    LMS.charts.bar(document.getElementById('activityChart'), { labels: LMS.data.activity.labels, values: v, unit: ' h', format: x => x.toFixed(1) });
  };
  drawActivity('week');
  document.getElementById('activityRange').addEventListener('change', (e) => drawActivity(e.target.value));

  // Progress by course
  LMS.charts.hbars(document.getElementById('progressBars'),
    enrolledCourses().map(e => ({ label: e.course.title.split(/[:&]/)[0].trim(), value: e.progress })),
    { format: v => v + '%' });

  // Notifications
  document.getElementById('notifList').innerHTML = LMS.data.notifications.map(n => `
    <div class="list-row"><span class="icon-box sm tone-${n.tone}"><i class="bi ${n.icon}"></i></span>
      <div class="flex-grow-1"><div class="small">${n.text}</div><div class="sub">${n.time}</div></div>
      ${n.unread ? '<span class="badge rounded-pill text-bg-primary" style="width:8px;height:8px;padding:0"><span class="visually-hidden">Unread</span></span>' : ''}</div>`).join('');

  // Recommended
  const enrolledIds = LMS.data.enrollments.map(e => e.courseId);
  document.getElementById('recommended').innerHTML = LMS.data.courses.filter(c => !enrolledIds.includes(c.id)).slice(0, 4)
    .map(c => `<div class="col-md-6 col-xl-3">${LMS.ui.courseCard(c)}</div>`).join('');
}

/* ---- My courses --------------------------------------------------------- */
function myCoursesPage() {
  const grid = document.getElementById('myCourseGrid');
  const search = document.getElementById('myCourseSearch');
  let status = 'all', data = [];
  const counts = (list) => {
    document.querySelector('[data-count="all"]').textContent = list.length;
    Object.keys(statusInfo).forEach(s => { document.querySelector(`[data-count="${s}"]`).textContent = list.filter(e => e.status === s).length; });
  };
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const list = data.filter(e => (status === 'all' || e.status === status) && e.course.title.toLowerCase().includes(q));
    if (!list.length) {
      grid.innerHTML = `<div class="col-12"><div class="el-card">${LMS.ui.empty({ icon: 'bi-journal-x', title: 'No courses here', text: q ? 'No enrolled courses match your search.' : 'You have no courses in this category yet.', action: '<a href="../courses.html" class="btn btn-primary">Browse courses</a>' })}</div></div>`;
      return;
    }
    grid.innerHTML = list.map(e => {
      const c = e.course, inst = LMS.getInstructor(c.instructor), [label, tone] = statusInfo[e.status];
      const action = e.status === 'completed' ? '<a href="progress.html" class="btn btn-light btn-sm flex-fill"><i class="bi bi-award me-1"></i>Certificate</a>'
        : `<a href="learning.html" class="btn btn-primary btn-sm flex-fill">${e.status === 'not-started' ? 'Start course' : 'Continue'}</a>`;
      return `<div class="col-md-6 col-xl-4"><article class="el-card hoverable course-card">
        ${LMS.ui.thumb(c, { bookmark: true })}
        <div class="course-body">
          <div class="d-flex justify-content-between align-items-center mb-2">${LMS.ui.status(label, tone)}<span class="small text-muted">${e.lastAccessed}</span></div>
          <h3 class="course-title"><a href="../course-details.html?id=${c.id}">${c.title}</a></h3>
          <div class="small text-muted mb-3">${inst.name}</div>
          <div class="d-flex justify-content-between small mb-1"><span class="text-muted">${Math.round(c.lessons * e.progress / 100)}/${c.lessons} lessons</span><span class="fw-semibold">${e.progress}%</span></div>
          <div class="progress mb-3" role="progressbar" aria-label="Progress" aria-valuenow="${e.progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${e.progress === 100 ? 'bg-success' : ''}" style="width:${e.progress}%"></div></div>
          <div class="d-flex gap-2 mt-auto">${action}<a href="../course-details.html?id=${c.id}" class="btn btn-light btn-sm btn-icon" aria-label="Course info"><i class="bi bi-info-lg"></i></a></div>
        </div></article></div>`;
    }).join('');
  };
  document.getElementById('courseTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-status]'); if (!b) return;
    status = b.dataset.status;
    document.querySelectorAll('#courseTabs .nav-link').forEach(x => x.classList.toggle('active', x === b));
    render();
  });
  search.addEventListener('input', render);
  grid.innerHTML = LMS.ui.skeletonCards(3);
  LMS.api.getEnrollments().then(() => { data = enrolledCourses(); counts(data); render(); });
}

/* ---- Assignments -------------------------------------------------------- */
function assignmentsPage() {
  const list = LMS.data.assignments;
  let selected = Number(LMS.qs('id')) || list[0].id;
  let files = [];
  const listEl = document.getElementById('assignList');
  const detail = document.getElementById('assignDetail');
  const filter = document.getElementById('assignFilter');
  const sizeFmt = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

  function renderList() {
    const items = list.filter(a => filter.value === 'all' || a.status === filter.value);
    listEl.innerHTML = items.length ? items.map(a => {
      const [label, tone] = assignStatus[a.status];
      return `<button class="list-row w-100 text-start border-0 rounded-3 px-3 ${a.id === selected ? 'bg-soft' : 'bg-transparent'}" data-id="${a.id}" style="padding-top:.85rem;padding-bottom:.85rem">
        <span class="icon-box sm tone-${tone === 'muted' ? 'muted' : tone}"><i class="bi bi-file-earmark-text"></i></span>
        <span class="flex-grow-1 min-w-0"><span class="title d-block text-truncate">${a.title}</span><span class="sub">Due ${LMS.fmtDate(a.due, { month: 'short', day: 'numeric' })}</span></span>
        ${LMS.ui.status(label, tone)}</button>`;
    }).join('') : LMS.ui.empty({ icon: 'bi-clipboard-check', title: 'All clear!', text: 'No assignments with this status.' });
  }

  function renderDetail() {
    const a = list.find(x => x.id === selected);
    const course = LMS.getCourse(a.courseId);
    const [label, tone] = assignStatus[a.status];
    const left = LMS.daysUntil(a.due);
    const deadlineText = a.status === 'late' ? `Overdue by ${Math.abs(left)} day${Math.abs(left) === 1 ? '' : 's'}` : left >= 0 ? `${left} day${left === 1 ? '' : 's'} left` : 'Closed';

    let body = '';
    if (a.status === 'pending' || a.status === 'late') {
      body = `
        ${a.status === 'late' ? '<div class="alert alert-danger d-flex gap-2 small"><i class="bi bi-exclamation-triangle-fill"></i>This assignment is past its deadline. Late submissions receive a 10% penalty.</div>' : ''}
        <h6 class="mb-3">Your submission</h6>
        <label class="dropzone d-block" id="dropzone" for="fileInput">
          <span class="icon-box tone-primary"><i class="bi bi-cloud-arrow-up"></i></span>
          <div class="fw-semibold">Drag &amp; drop files here, or <span class="text-primary">browse</span></div>
          <div class="small text-muted">ZIP, PDF, HTML, JS or images · max 25 MB per file</div>
        </label>
        <input type="file" id="fileInput" class="d-none" multiple accept=".zip,.pdf,.html,.css,.js,.png,.jpg,.jpeg,.docx">
        <div id="fileList"></div>
        <label for="subComment" class="form-label mt-4">Comment for your instructor <span class="text-muted fw-normal">(optional)</span></label>
        <textarea class="form-control mb-4" id="subComment" rows="3" placeholder="Add any notes about your submission…"></textarea>
        <div class="d-flex justify-content-end gap-2"><button class="btn btn-light" id="saveDraft">Save draft</button><button class="btn btn-primary" id="submitAssign"><i class="bi bi-send me-1"></i>Submit assignment</button></div>`;
    } else if (a.status === 'submitted') {
      body = `
        <div class="alert alert-primary d-flex gap-2 small mb-4"><i class="bi bi-hourglass-split"></i>Submitted on Dec 6, 2026 at 18:42 · Waiting for the instructor to grade your work.</div>
        <h6 class="mb-2">Submitted files</h6>
        <div class="file-item"><span class="icon-box sm tone-primary"><i class="bi bi-filetype-js"></i></span><div class="flex-grow-1"><div class="small fw-semibold">closures-exercises.js</div><div class="small-xs text-muted">8 KB</div></div><i class="bi bi-check-circle-fill text-success"></i></div>
        <div class="d-flex justify-content-end mt-4"><button class="btn btn-outline-danger" id="withdraw"><i class="bi bi-arrow-counterclockwise me-1"></i>Withdraw submission</button></div>`;
    } else {
      body = `
        <div class="d-flex flex-wrap align-items-center gap-4 mb-4">
          <div class="grade-circle">${a.grade}<small>/ ${a.points}</small></div>
          <div><div class="fw-bold fs-5">Grade: A-</div><div class="small text-muted">Graded by Sarah Johnson on Nov 24, 2026</div></div>
        </div>
        <h6 class="mb-2">Instructor feedback</h6>
        <div class="feedback-box mb-4">Excellent wireframes, Abdirahman! Your user flow is clear and the navigation is consistent across screens. To improve, add an empty state for the search results and increase the tap target size on the filter chips.</div>
        <h6 class="mb-3">Rubric</h6>
        ${[['User flow & structure', 28, 30], ['Visual consistency', 23, 25], ['Usability & accessibility', 21, 25], ['Presentation', 20, 20]].map(([n, s, m]) => `
          <div class="d-flex align-items-center gap-3 mb-2 small"><span style="width:180px">${n}</span><div class="progress flex-grow-1" role="progressbar" aria-label="${n}" aria-valuenow="${s}" aria-valuemin="0" aria-valuemax="${m}"><div class="progress-bar bg-success" style="width:${s / m * 100}%"></div></div><span class="fw-semibold" style="width:48px">${s}/${m}</span></div>`).join('')}
        <div class="file-item mt-4"><span class="icon-box sm tone-danger"><i class="bi bi-filetype-pdf"></i></span><div class="flex-grow-1"><div class="small fw-semibold">wireframes-final.pdf</div><div class="small-xs text-muted">Your submission · 2.4 MB</div></div><button class="btn btn-light btn-sm" aria-label="Download"><i class="bi bi-download"></i></button></div>`;
    }

    detail.innerHTML = `
      <div class="el-card-header flex-wrap">
        <div class="min-w-0"><div class="small text-primary fw-semibold mb-1">${course.title}</div><h5>${a.title}</h5></div>
        ${LMS.ui.status(label, tone)}
      </div>
      <div class="el-card-body">
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3"><div class="kpi-mini"><div class="l">Deadline</div><div class="fw-bold small">${LMS.fmtDate(a.due)}</div></div></div>
          <div class="col-6 col-md-3"><div class="kpi-mini"><div class="l">Time left</div><div class="fw-bold small ${a.status === 'late' || (left <= 3 && a.status === 'pending') ? 'text-danger' : ''}">${a.status === 'graded' || a.status === 'submitted' ? '—' : deadlineText}</div></div></div>
          <div class="col-6 col-md-3"><div class="kpi-mini"><div class="l">Points</div><div class="fw-bold small">${a.points}</div></div></div>
          <div class="col-6 col-md-3"><div class="kpi-mini"><div class="l">Attempts</div><div class="fw-bold small">1 of 2</div></div></div>
        </div>
        <h6>Instructions</h6>
        <div class="text-muted mb-4" style="line-height:1.8">
          <p class="mb-2">Apply what you learned in this module to build the deliverable described below. Your work should be original and follow the course coding/design guidelines.</p>
          <ul class="mb-0"><li>Use semantic structure and meaningful names</li><li>Make it responsive for mobile, tablet and desktop</li><li>Include a short README explaining your decisions</li><li>Submit as a single ZIP file or PDF</li></ul>
        </div>
        ${body}
      </div>`;
    bindDetail(a);
  }

  function renderFiles() {
    const el = document.getElementById('fileList'); if (!el) return;
    el.innerHTML = files.map((f, i) => `<div class="file-item"><span class="icon-box sm tone-primary"><i class="bi bi-file-earmark"></i></span>
      <div class="flex-grow-1 min-w-0"><div class="small fw-semibold text-truncate">${LMS.esc(f.name)}</div><div class="small-xs text-muted">${sizeFmt(f.size)}</div></div>
      <button class="btn btn-link text-danger p-0" data-remove="${i}" aria-label="Remove file"><i class="bi bi-x-circle"></i></button></div>`).join('');
  }

  function bindDetail(a) {
    const dz = document.getElementById('dropzone'), input = document.getElementById('fileInput');
    if (dz) {
      const add = (list) => {
        [...list].forEach(f => { if (f.size > 25 * 1048576) LMS.ui.toast(`“${f.name}” is larger than 25 MB.`, 'error', 'File too large'); else files.push(f); });
        renderFiles();
      };
      input.addEventListener('change', () => { add(input.files); input.value = ''; });
      ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
      ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
      dz.addEventListener('drop', (e) => add(e.dataTransfer.files));
      document.getElementById('fileList').addEventListener('click', (e) => { const b = e.target.closest('[data-remove]'); if (b) { files.splice(+b.dataset.remove, 1); renderFiles(); } });
      document.getElementById('saveDraft').addEventListener('click', () => LMS.ui.toast('Draft saved. You can come back and submit later.', 'info', 'Draft saved'));
      document.getElementById('submitAssign').addEventListener('click', async (e) => {
        if (!files.length) { LMS.ui.toast('Please attach at least one file before submitting.', 'error', 'No files attached'); dz.classList.add('dragover'); setTimeout(() => dz.classList.remove('dragover'), 800); return; }
        const ok = await LMS.ui.confirm({ title: 'Submit assignment?', message: `You are submitting ${files.length} file${files.length > 1 ? 's' : ''} for “${a.title}”.`, confirmText: 'Submit', variant: 'primary', icon: 'bi-send' });
        if (!ok) return;
        LMS.ui.loading(e.target.closest('button'), true, 'Uploading...');
        setTimeout(() => { a.status = 'submitted'; files = []; renderList(); renderDetail(); LMS.ui.toast('Your assignment was submitted successfully.', 'success', 'Submitted'); }, 1200);
      });
    }
    document.getElementById('withdraw')?.addEventListener('click', async () => {
      const ok = await LMS.ui.confirm({ title: 'Withdraw submission?', message: 'Your files will be removed and the assignment will return to pending.', confirmText: 'Withdraw' });
      if (ok) { a.status = 'pending'; renderList(); renderDetail(); LMS.ui.toast('Submission withdrawn.', 'info'); }
    });
  }

  listEl.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; selected = +b.dataset.id; files = []; renderList(); renderDetail(); });
  filter.addEventListener('change', renderList);
  renderList(); renderDetail();
}

/* ---- Progress & certificates ------------------------------------------- */
function progressPage() {
  const weeks = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (11 - i) * 7); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); });
  LMS.charts.line(document.getElementById('weeklyChart'), { labels: weeks, values: [6.5, 8.2, 7.1, 9.4, 5.8, 10.6, 11.2, 9.9, 12.4, 13.1, 11.8, 15.2], unit: ' h', format: v => v.toFixed(1) });

  document.getElementById('progressTable').innerHTML = enrolledCourses().map(e => {
    const [label, tone] = statusInfo[e.status];
    return `<tr>
      <td><div class="d-flex align-items-center gap-3"><div class="thumb sm ${e.course.color}" style="width:56px"><i class="bi ${e.course.icon}"></i></div><div class="min-w-0"><div class="fw-semibold small text-truncate" style="max-width:280px">${e.course.title}</div><div class="small-xs text-muted">${LMS.getInstructor(e.course.instructor).name}</div></div></div></td>
      <td style="min-width:160px"><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" role="progressbar" aria-label="Progress" aria-valuenow="${e.progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${e.progress === 100 ? 'bg-success' : ''}" style="width:${e.progress}%"></div></div><span class="small fw-semibold">${e.progress}%</span></div></td>
      <td class="hide-mobile small text-muted">${e.lastAccessed}</td>
      <td>${LMS.ui.status(label, tone)}</td>
      <td class="text-end"><a href="${e.status === 'completed' ? '#certGrid' : 'learning.html'}" class="btn btn-light btn-sm">${e.status === 'completed' ? 'Certificate' : 'Open'}</a></td>
    </tr>`;
  }).join('');

  const certs = enrolledCourses().filter(e => e.status === 'completed');
  const certHtml = (c, big) => `<div class="certificate ${big ? 'py-5' : ''}">
      <span class="seal mb-3"><i class="bi bi-award-fill"></i></span>
      <div class="small text-uppercase text-muted fw-semibold" style="letter-spacing:.12em">Certificate of Completion</div>
      <div class="${big ? 'h3' : 'h6'} my-2">${c.course.title}</div>
      <div class="small text-muted mb-1">Awarded to <strong class="text-body">Abdirahman Ali</strong></div>
      <div class="small-xs text-muted">${LMS.config.brand} · ${c.course.hours} hours · ID EN-2026-${String(c.course.id).padStart(4, '0')}</div>
    </div>`;
  document.getElementById('certGrid').innerHTML = certs.map(c => `<div class="col-md-6 col-xl-4">${certHtml(c)}
      <div class="d-flex gap-2 mt-2"><button class="btn btn-light btn-sm flex-fill" data-cert="${c.course.id}"><i class="bi bi-eye me-1"></i>View</button><button class="btn btn-primary btn-sm flex-fill" data-cert="${c.course.id}"><i class="bi bi-download me-1"></i>Download</button></div></div>`).join('')
    + `<div class="col-md-6 col-xl-4"><div class="certificate h-100 d-flex flex-column justify-content-center" style="opacity:.7"><span class="seal mb-3 mx-auto" style="background:var(--el-surface-2);color:var(--el-muted)"><i class="bi bi-lock"></i></span><div class="h6">Complete Web Development Bootcamp</div><div class="small text-muted">68% complete — finish to unlock</div></div></div>`;
  document.getElementById('certGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cert]'); if (!b) return;
    document.getElementById('certPreview').innerHTML = certHtml(certs.find(c => c.course.id === +b.dataset.cert), true);
    bootstrap.Modal.getOrCreateInstance('#certModal').show();
  });
  document.getElementById('copyCertLink').addEventListener('click', () => LMS.ui.toast('Verification link copied to clipboard.', 'info', 'Link copied'));
}

/* ---- Bookmarks ------------------------------------------------------------ */
function bookmarksPage() {
  const grid = document.getElementById('bookmarkGrid');
  const render = () => {
    const list = LMS.bookmarks.all().map(LMS.getCourse).filter(Boolean);
    grid.innerHTML = list.length ? list.map(c => `<div class="col-md-6 col-xl-4">${LMS.ui.courseCard(c)}</div>`).join('')
      : `<div class="col-12"><div class="el-card">${LMS.ui.empty({ icon: 'bi-bookmark', title: 'No saved courses', text: 'Tap the bookmark icon on any course to save it here for later.', action: '<a href="../courses.html" class="btn btn-primary">Explore courses</a>' })}</div></div>`;
  };
  render();
  document.addEventListener('lms:bookmarks', render);

  const lessons = JSON.parse(localStorage.getItem('el-lesson-bookmarks') || '["Flexbox Layouts in Practice","Forms and Input Types"]');
  document.getElementById('lessonBookmarks').innerHTML = lessons.length ? lessons.map(t => `
    <div class="list-row"><span class="icon-box sm tone-primary"><i class="bi bi-play-circle"></i></span>
      <div class="flex-grow-1"><div class="title">${LMS.esc(t)}</div><div class="sub">Complete Web Development Bootcamp</div></div>
      <a href="learning.html" class="btn btn-light btn-sm">Open lesson</a></div>`).join('')
    : LMS.ui.empty({ icon: 'bi-bookmark-star', title: 'No saved lessons', text: 'Use the bookmark button inside a lesson to save it here.' });
}

/* ---- Profile & settings ------------------------------------------------- */
function profilePage() {
  if (location.hash === '#settings') bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-settings')).show();
  const bio = document.getElementById('pfBio'), count = document.getElementById('bioCount');
  const upd = () => { count.textContent = bio.value.length; };
  bio.addEventListener('input', upd); upd();

  document.getElementById('avatarInput').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    const av = document.getElementById('avatarPreview');
    av.textContent = '';
    av.style.background = `center / cover no-repeat url("${url}")`;
    LMS.ui.toast('Profile photo updated.', 'success');
  });

  document.querySelectorAll('[data-toast]').forEach(sw => sw.addEventListener('change', () =>
    LMS.ui.toast(`${sw.dataset.toast} ${sw.checked ? 'enabled' : 'disabled'}.`, 'info', 'Preference saved')));

  document.getElementById('deleteAccount').addEventListener('click', async () => {
    const ok = await LMS.ui.confirm({ title: 'Delete your account?', message: 'This permanently deletes your profile, progress and certificates. This action cannot be undone.', confirmText: 'Delete account', icon: 'bi-trash' });
    if (ok) LMS.ui.toast('In the live system your account would now be scheduled for deletion.', 'warning', 'Prototype');
  });
}
