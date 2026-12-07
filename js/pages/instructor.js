/* ==========================================================================
   Instructor pages — selected by <body data-page="...">
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const pages = { dashboard, courses, students, assignments, announcements, analytics };
  pages[document.body.dataset.page]?.();
  LMS.lang.apply();
});

const MONTHS = (() => {
  const out = [];
  const d = new Date(); d.setDate(1);
  for (let i = 11; i >= 0; i--) { const x = new Date(d); x.setMonth(d.getMonth() - i); out.push(x.toLocaleDateString('en-US', { month: 'short' })); }
  return out;
})();
const ENROLL = [620, 710, 680, 840, 905, 870, 1010, 1180, 1090, 1240, 1385, 1502];

/* Courses taught by the signed-in instructor (Dr. Amina Yusuf) */
const myCourses = [
  ...LMS.data.courses.filter(c => c.instructor === 1).map((c, i) => ({ ...c, status: 'Published', modules: [4, 6, 5][i] || 4, completion: [74, 61, 68][i] || 60 })),
  { id: 201, title: 'Node.js & Express: Build REST APIs', category: 'web', level: 'Intermediate', students: 0, rating: 0, price: 49, color: 'c-emerald', icon: 'bi-hdd-network', status: 'Draft', modules: 3, completion: 0, description: 'Build secure REST APIs with Node.js, Express and MongoDB.' },
  { id: 202, title: 'TypeScript Fundamentals', category: 'web', level: 'Beginner', students: 0, rating: 0, price: 29, color: 'c-sky', icon: 'bi-filetype-tsx', status: 'In review', modules: 5, completion: 0, description: 'Add type safety to your JavaScript projects with TypeScript.' }
];
const courseStatusTone = { Published: 'success', Draft: 'muted', 'In review': 'warning' };
const letter = (g) => g >= 90 ? 'A' : g >= 80 ? 'B' : g >= 70 ? 'C' : g >= 60 ? 'D' : 'F';

/* ---- Dashboard ------------------------------------------------------------ */
function dashboard() {
  LMS.charts.line(document.getElementById('enrollChart'), { labels: MONTHS, values: ENROLL, unit: ' students' });

  document.getElementById('perfTable').innerHTML = myCourses.map(c => `<tr>
    <td><div class="d-flex align-items-center gap-3"><div class="thumb sm ${c.color}" style="width:52px"><i class="bi ${c.icon}"></i></div><span class="fw-semibold small text-truncate" style="max-width:260px">${c.title}</span></div></td>
    <td class="small">${LMS.fmt(c.students)}</td>
    <td style="min-width:130px">${c.status === 'Published' ? `<div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" role="progressbar" aria-label="Completion" aria-valuenow="${c.completion}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${c.completion}%"></div></div><span class="small">${c.completion}%</span></div>` : '<span class="small text-muted">—</span>'}</td>
    <td class="small">${c.rating ? `<i class="bi bi-star-fill text-warning me-1"></i>${c.rating}` : '—'}</td>
    <td>${LMS.ui.status(c.status, courseStatusTone[c.status])}</td></tr>`).join('');

  const feed = [
    ['bi-person-plus', 'primary', '<strong>Fartun Mohamud</strong> enrolled in Web Development Bootcamp', '12 min ago'],
    ['bi-upload', 'warning', '<strong>Bashir Nur</strong> submitted <em>JavaScript Closures Exercise Set</em>', '1 hour ago'],
    ['bi-star', 'success', '<strong>Layla Ibrahim</strong> left a 5★ review on JavaScript Advanced Concepts', '3 hours ago'],
    ['bi-chat-dots', 'primary', '<strong>Omar Gedi</strong> asked a question in “CSS Grid from Zero”', 'Yesterday'],
    ['bi-patch-check', 'success', '<strong>Sagal Hirsi</strong> completed SQL &amp; Database Design', 'Yesterday']
  ];
  document.getElementById('activityFeed').innerHTML = feed.map(([i, t, txt, time]) => `
    <div class="list-row"><span class="icon-box sm tone-${t}"><i class="bi ${i}"></i></span><div><div class="small">${txt}</div><div class="sub">${time}</div></div></div>`).join('');

  LMS.charts.hbars(document.getElementById('progressDist'), [
    { label: 'Not started', value: 1240 }, { label: '1–25% complete', value: 3420 }, { label: '26–50% complete', value: 2980 },
    { label: '51–75% complete', value: 2110 }, { label: '76–99% complete', value: 1360 }, { label: 'Completed', value: 4710 }
  ], { format: v => LMS.fmt(v) });
}

/* ---- Course management --------------------------------------------------- */
function courses() {
  const tbody = document.getElementById('courseTable');
  const table = LMS.table.create({
    rows: () => myCourses,
    tbody, search: document.getElementById('courseSearch'),
    filters: [{ el: document.getElementById('statusFilter'), key: 'status' }],
    info: document.getElementById('tableInfo'), pager: document.getElementById('tablePager'), pageSize: 6,
    render: (c) => `<tr data-id="${c.id}">
      <td><div class="d-flex align-items-center gap-3"><div class="thumb sm ${c.color}" style="width:64px"><i class="bi ${c.icon}"></i></div>
        <div class="min-w-0"><div class="fw-semibold small text-truncate" style="max-width:300px">${LMS.esc(c.title)}</div><div class="small-xs text-muted">${LMS.getCategory(c.category).name} · ${c.level} · ${c.price ? '$' + c.price : 'Free'}</div></div></div></td>
      <td class="hide-mobile small">${c.modules}</td>
      <td class="small">${LMS.fmt(c.students)}</td>
      <td class="hide-mobile small">${c.rating ? `<i class="bi bi-star-fill text-warning me-1"></i>${c.rating}` : '—'}</td>
      <td>${LMS.ui.status(c.status, courseStatusTone[c.status])}</td>
      <td class="text-end"><div class="dropdown">
        <button class="btn btn-light btn-icon btn-sm" data-bs-toggle="dropdown" aria-label="Course actions"><i class="bi bi-three-dots"></i></button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><button class="dropdown-item" data-act="edit"><i class="bi bi-pencil me-2"></i>Edit details</button></li>
          <li><a class="dropdown-item" href="create-course.html?edit=1"><i class="bi bi-diagram-3 me-2"></i>Modules &amp; lessons</a></li>
          <li><a class="dropdown-item" href="../course-details.html?id=${c.id > 100 ? 1 : c.id}"><i class="bi bi-eye me-2"></i>Preview</a></li>
          <li><button class="dropdown-item" data-act="duplicate"><i class="bi bi-copy me-2"></i>Duplicate</button></li>
          ${c.status === 'Published' ? '<li><button class="dropdown-item" data-act="unpublish"><i class="bi bi-eye-slash me-2"></i>Unpublish</button></li>' : ''}
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item text-danger" data-act="delete"><i class="bi bi-trash me-2"></i>Delete</button></li>
        </ul></div></td></tr>`
  });

  const modal = new bootstrap.Modal('#editModal');
  const edCat = document.getElementById('edCategory');
  edCat.innerHTML = LMS.data.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  let current = null;

  tbody.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = +b.closest('tr').dataset.id;
    const i = myCourses.findIndex(c => c.id === id), c = myCourses[i];
    switch (b.dataset.act) {
      case 'edit':
        current = c;
        document.getElementById('edTitle').value = c.title;
        edCat.value = c.category;
        document.getElementById('edLevel').value = c.level;
        document.getElementById('edPrice').value = c.price;
        document.getElementById('edStatus').value = c.status === 'Published' ? 'Published' : 'Draft';
        document.getElementById('edDesc').value = c.description || '';
        document.getElementById('edModules').innerHTML = LMS.data.curriculum.map((m, mi) => `
          <div class="d-flex align-items-center gap-2 py-2 border-bottom small"><i class="bi bi-folder2 text-primary"></i><strong>Module ${mi + 1}:</strong> ${m.title}<span class="ms-auto text-muted">${m.lessons.length} lessons</span></div>`).join('');
        document.getElementById('editForm').classList.remove('was-validated');
        modal.show();
        break;
      case 'duplicate':
        myCourses.splice(i + 1, 0, { ...c, id: Date.now(), title: c.title + ' (Copy)', status: 'Draft', students: 0, rating: 0 });
        table.refresh(); LMS.ui.toast('Course duplicated as a draft.', 'success');
        break;
      case 'unpublish':
        if (await LMS.ui.confirm({ title: 'Unpublish course?', message: `“${LMS.esc(c.title)}” will be hidden from the catalog. Enrolled students keep access.`, confirmText: 'Unpublish', variant: 'primary', icon: 'bi-eye-slash' })) {
          c.status = 'Draft'; table.refresh(); LMS.ui.toast('Course unpublished.', 'info');
        }
        break;
      case 'delete':
        if (await LMS.ui.confirm({ title: 'Delete this course?', message: `“${LMS.esc(c.title)}” and all its lessons, quizzes and submissions will be permanently deleted.`, confirmText: 'Delete course', icon: 'bi-trash' })) {
          myCourses.splice(i, 1); table.refresh(); LMS.ui.toast('Course deleted.', 'success');
        }
        break;
    }
  });

  document.getElementById('editForm').onValid = (form) => {
    current.title = document.getElementById('edTitle').value;
    current.category = edCat.value;
    current.level = document.getElementById('edLevel').value;
    current.price = +document.getElementById('edPrice').value;
    current.status = document.getElementById('edStatus').value;
    current.description = document.getElementById('edDesc').value;
    modal.hide(); table.refresh();
    LMS.ui.toast('Course details updated.', 'success', 'Saved');
  };
}

/* ---- Students ------------------------------------------------------------- */
function students() {
  const filter = document.getElementById('courseFilter');
  const ids = [...new Set(LMS.data.students.map(s => s.course))];
  filter.innerHTML += ids.map(id => `<option value="${id}">${LMS.getCourse(id).title}</option>`).join('');
  const tbody = document.getElementById('studentTable');
  LMS.table.create({
    rows: () => LMS.data.students,
    tbody, search: document.getElementById('studentSearch'),
    filters: [{ el: filter, key: 'course' }],
    info: document.getElementById('tableInfo'), pager: document.getElementById('tablePager'), pageSize: 6,
    render: (s) => `<tr data-email="${s.email}">
      <td><div class="user-cell">${LMS.ui.avatar(s.name, 'sm')}<div><div class="name">${s.name}</div><div class="email">${s.email}</div></div></div></td>
      <td class="hide-mobile small text-truncate" style="max-width:220px">${LMS.getCourse(s.course).title}</td>
      <td style="min-width:130px"><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" role="progressbar" aria-label="Progress" aria-valuenow="${s.progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${s.progress === 100 ? 'bg-success' : ''}" style="width:${s.progress}%"></div></div><span class="small">${s.progress}%</span></div></td>
      <td>${s.grade === null ? '<span class="small text-muted">—</span>' : `<span class="fw-semibold small ${s.grade < 70 ? 'text-danger' : ''}">${s.grade}% (${letter(s.grade)})</span>`}</td>
      <td class="hide-mobile small text-muted">${s.lastActive}</td>
      <td class="text-end text-nowrap"><button class="btn btn-light btn-sm btn-icon" data-act="view" aria-label="View student"><i class="bi bi-eye"></i></button>
        <button class="btn btn-light btn-sm btn-icon" data-act="message" aria-label="Message student"><i class="bi bi-envelope"></i></button></td></tr>`
  });
  tbody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const s = LMS.data.students.find(x => x.email === b.closest('tr').dataset.email);
    if (b.dataset.act === 'message') {
      document.getElementById('msgTo').value = `${s.name} <${s.email}>`;
      bootstrap.Modal.getOrCreateInstance('#messageModal').show();
      return;
    }
    document.getElementById('studentModalBody').innerHTML = `
      <div class="d-flex align-items-center gap-3 mb-4">${LMS.ui.avatar(s.name, 'lg')}<div><h5 class="mb-0">${s.name}</h5><div class="small text-muted">${s.email}</div></div></div>
      <div class="row g-2 mb-4">
        <div class="col-4"><div class="kpi-mini text-center"><div class="v">${s.progress}%</div><div class="l">Progress</div></div></div>
        <div class="col-4"><div class="kpi-mini text-center"><div class="v">${s.grade ?? '—'}${s.grade !== null ? '%' : ''}</div><div class="l">Grade</div></div></div>
        <div class="col-4"><div class="kpi-mini text-center"><div class="v">${Math.round(s.progress / 5)}</div><div class="l">Lessons done</div></div></div>
      </div>
      <h6>Recent activity</h6>
      <div class="list-row"><span class="icon-box sm tone-primary"><i class="bi bi-play-circle"></i></span><div><div class="title">Watched “Flexbox Layouts in Practice”</div><div class="sub">${s.lastActive}</div></div></div>
      <div class="list-row"><span class="icon-box sm tone-success"><i class="bi bi-patch-check"></i></span><div><div class="title">Passed HTML Fundamentals Quiz (9/10)</div><div class="sub">5 days ago</div></div></div>`;
    bootstrap.Modal.getOrCreateInstance('#studentModal').show();
  });
  document.getElementById('exportCsv').addEventListener('click', () => {
    const rows = [['Name', 'Email', 'Course', 'Progress', 'Grade'], ...LMS.data.students.map(s => [s.name, s.email, LMS.getCourse(s.course).title, s.progress, s.grade ?? ''])];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'students.csv'; a.click();
    LMS.ui.toast('students.csv has been downloaded.', 'success', 'Export complete');
  });
}

/* ---- Assignment review & gradebook ----------------------------------------- */
function assignments() {
  const subs = LMS.data.submissions;
  const tone = { 'Needs review': 'warning', Late: 'danger', Graded: 'success', 'Resubmission requested': 'primary' };
  const tbody = document.getElementById('subTable');
  const updateCount = () => { document.getElementById('pendingCount').textContent = subs.filter(s => s.status !== 'Graded').length; };
  const table = LMS.table.create({
    rows: () => subs,
    tbody, search: document.getElementById('subSearch'),
    filters: [{ el: document.getElementById('subStatus'), key: 'status' }],
    info: document.getElementById('tableInfo'), pager: document.getElementById('tablePager'), pageSize: 6,
    after: updateCount,
    render: (s) => `<tr data-id="${s.id}">
      <td><div class="user-cell">${LMS.ui.avatar(s.student, 'sm')}<span class="name">${s.student}</span></div></td>
      <td><div class="small fw-semibold">${s.assignment}</div><div class="small-xs text-muted">${LMS.getCourse(s.course).title}</div></td>
      <td class="hide-mobile small text-muted">${s.submitted}</td>
      <td>${LMS.ui.status(s.status, tone[s.status])}</td>
      <td class="small fw-semibold">${s.grade !== null ? `${s.grade}/100` : '—'}</td>
      <td class="text-end"><button class="btn btn-${s.status === 'Graded' ? 'light' : 'primary'} btn-sm" data-review>${s.status === 'Graded' ? 'View' : 'Review'}</button></td></tr>`
  });

  const modal = new bootstrap.Modal('#reviewModal');
  const gradeInput = document.getElementById('rvGrade');
  let current = null;
  gradeInput.addEventListener('input', () => { document.getElementById('rvLetter').value = gradeInput.value === '' ? '' : letter(+gradeInput.value); });
  tbody.addEventListener('click', (e) => {
    if (!e.target.closest('[data-review]')) return;
    current = subs.find(s => s.id === +e.target.closest('tr').dataset.id);
    document.getElementById('reviewMeta').innerHTML = `
      <div class="d-flex align-items-center gap-3 mb-3">${LMS.ui.avatar(current.student)}<div><div class="fw-semibold">${current.student}</div><div class="small text-muted">${current.assignment} · submitted ${current.submitted}</div></div>
      ${current.status === 'Late' ? '<span class="ms-auto">' + LMS.ui.status('Late', 'danger') + '</span>' : ''}</div>
      <div class="file-item"><span class="icon-box sm tone-primary"><i class="bi bi-file-earmark-zip"></i></span><div class="flex-grow-1"><div class="small fw-semibold">${current.file}</div><div class="small-xs text-muted">Submitted file</div></div>
        <button type="button" class="btn btn-light btn-sm" data-dl><i class="bi bi-download me-1"></i>Download</button></div>
      <div class="bg-soft rounded-3 p-3 mt-3 small"><strong>Student comment:</strong> I added a dark mode toggle as an extra feature. Let me know if the mobile menu works well!</div>`;
    document.querySelector('#reviewMeta [data-dl]').addEventListener('click', () => LMS.ui.toast(`${current.file} will download from the server.`, 'info', 'Download'));
    gradeInput.value = current.grade ?? '';
    document.getElementById('rvLetter').value = current.grade !== null ? letter(current.grade) : '';
    document.getElementById('rvLate').value = current.status === 'Late' ? '10' : '0';
    document.getElementById('rvFeedback').value = current.grade !== null ? 'Great work — clean structure and responsive layout.' : '';
    document.getElementById('reviewForm').classList.remove('was-validated');
    modal.show();
  });
  document.getElementById('reviewForm').onValid = () => {
    const penalty = +document.getElementById('rvLate').value;
    current.grade = Math.round(+gradeInput.value * (1 - penalty / 100));
    current.status = 'Graded';
    modal.hide(); table.refresh();
    LMS.ui.toast(`${current.student} received ${current.grade}/100.${document.getElementById('rvNotify').checked ? ' The student has been notified.' : ''}`, 'success', 'Grade saved');
  };
  document.getElementById('requestResubmit').addEventListener('click', async () => {
    modal.hide();
    if (await LMS.ui.confirm({ title: 'Request resubmission?', message: `${current.student} will be asked to revise and resubmit this assignment.`, confirmText: 'Send request', variant: 'primary', icon: 'bi-arrow-repeat' })) {
      current.status = 'Resubmission requested'; table.refresh();
      LMS.ui.toast('Resubmission requested.', 'info');
    }
  });

  // Gradebook (editable)
  const gb = [
    ['Abdirahman Ali', 90, 85, 88, 88, 86], ['Fartun Mohamud', 100, 95, 92, 97, 94], ['Omar Gedi', 70, 62, 75, 64, 60],
    ['Ifrah Jama', 80, null, null, null, null], ['Bashir Nur', 85, 88, 80, 82, 90]
  ];
  const final = (r) => {
    const q = r.slice(1, 4).filter(v => v !== null), a = r.slice(4).filter(v => v !== null);
    if (!q.length && !a.length) return null;
    const avg = (arr) => arr.reduce((x, y) => x + y, 0) / arr.length;
    return Math.round((q.length ? avg(q) : 0) * (a.length ? 0.4 : 1) + (a.length ? avg(a) * (q.length ? 0.6 : 1) : 0));
  };
  const gbody = document.querySelector('#gradebook tbody');
  const renderGb = () => {
    gbody.innerHTML = gb.map((r, ri) => `<tr><td><div class="user-cell">${LMS.ui.avatar(r[0], 'sm')}<span class="name">${r[0]}</span></div></td>
      ${r.slice(1).map((v, ci) => `<td><input type="number" class="form-control form-control-sm" style="width:72px" min="0" max="100" value="${v ?? ''}" placeholder="—" data-r="${ri}" data-c="${ci + 1}" aria-label="${r[0]} score ${ci + 1}"></td>`).join('')}
      <td class="fw-bold" data-final="${ri}">${final(r) ?? '—'}${final(r) !== null ? ` <span class="small text-muted fw-normal">(${letter(final(r))})</span>` : ''}</td></tr>`).join('');
  };
  gbody.addEventListener('input', (e) => {
    const t = e.target; if (!t.dataset.r) return;
    const v = t.value === '' ? null : Math.max(0, Math.min(100, +t.value));
    gb[+t.dataset.r][+t.dataset.c] = v;
    t.classList.toggle('is-invalid', t.value !== '' && (+t.value < 0 || +t.value > 100));
    const f = final(gb[+t.dataset.r]);
    gbody.querySelector(`[data-final="${t.dataset.r}"]`).innerHTML = f === null ? '—' : `${f} <span class="small text-muted fw-normal">(${letter(f)})</span>`;
  });
  document.getElementById('saveGrades').addEventListener('click', () => {
    if (gbody.querySelector('.is-invalid')) { LMS.ui.toast('Scores must be between 0 and 100.', 'error', 'Invalid score'); return; }
    LMS.ui.toast('Gradebook saved successfully.', 'success', 'Grades saved');
  });
  renderGb();
}

/* ---- Announcements ---------------------------------------------------------- */
function announcements() {
  const list = [
    { course: 1, title: 'Live Q&A session this Thursday', body: 'Join me on Thursday at 7 PM (EAT) for a live Q&A about Flexbox and Grid. Bring your questions and projects!', date: 'Dec 5, 2026', priority: 'Important', reads: 842 },
    { course: 9, title: 'New module: Async/Await deep dive', body: 'I have added 6 new lessons on promises, async/await and error handling. Check them out in Module 5.', date: 'Nov 28, 2026', priority: 'Normal', reads: 1310 },
    { course: 14, title: 'Assignment deadline extended', body: 'Due to the public holiday, the database normalization assignment is now due on December 12.', date: 'Nov 20, 2026', priority: 'Normal', reads: 655 }
  ];
  const sel = document.getElementById('annCourse');
  sel.innerHTML += myCourses.filter(c => c.status === 'Published').map(c => `<option value="${c.id}">${c.title}</option>`).join('') + '<option value="all">All my courses</option>';
  const render = () => {
    document.getElementById('annCount').textContent = `${list.length} announcement${list.length === 1 ? '' : 's'}`;
    document.getElementById('annList').innerHTML = list.length ? list.map((a, i) => `
      <article class="list-row align-items-start">
        <span class="icon-box sm tone-${a.priority === 'Important' ? 'warning' : 'primary'}"><i class="bi bi-megaphone"></i></span>
        <div class="flex-grow-1 min-w-0">
          <div class="d-flex flex-wrap gap-2 align-items-center mb-1"><strong>${LMS.esc(a.title)}</strong>${a.priority === 'Important' ? LMS.ui.status('Important', 'warning') : ''}</div>
          <p class="small text-muted mb-2">${LMS.esc(a.body)}</p>
          <div class="small-xs text-muted">${a.course === 'all' ? 'All courses' : LMS.getCourse(a.course).title} · ${a.date} · <i class="bi bi-eye"></i> ${LMS.fmt(a.reads)} reads</div>
        </div>
        <button class="btn btn-link text-danger btn-sm" data-del="${i}" aria-label="Delete announcement"><i class="bi bi-trash"></i></button>
      </article>`).join('') : LMS.ui.empty({ icon: 'bi-megaphone', title: 'No announcements yet', text: 'Announcements you publish will appear here.' });
  };
  render();
  document.getElementById('annList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (await LMS.ui.confirm({ title: 'Delete announcement?', message: 'Students will no longer see this announcement.', confirmText: 'Delete' })) {
      list.splice(+b.dataset.del, 1); render(); LMS.ui.toast('Announcement deleted.', 'info');
    }
  });
  document.getElementById('annForm').onValid = (form) => {
    const btn = form.querySelector('[type="submit"]');
    LMS.ui.loading(btn, true, 'Publishing...');
    setTimeout(() => {
      list.unshift({ course: sel.value === 'all' ? 'all' : +sel.value, title: form.annTitle.value, body: form.annBody.value, date: 'Just now', priority: form.annPriority.value, reads: 0 });
      render(); form.reset(); form.classList.remove('was-validated'); LMS.ui.loading(btn, false);
      LMS.ui.toast('Your announcement has been published to students.', 'success', 'Published');
    }, 800);
  };
}

/* ---- Analytics ---------------------------------------------------------------- */
function analytics() {
  const courseSel = document.getElementById('anCourse'), rangeSel = document.getElementById('anRange');
  courseSel.innerHTML += myCourses.filter(c => c.status === 'Published').map(c => `<option value="${c.id}">${c.title}</option>`).join('');
  const draw = () => {
    const n = +rangeSel.value;
    const share = courseSel.value ? { 1: .55, 9: .28, 14: .17 }[courseSel.value] : 1;
    const vals = ENROLL.slice(-n).map(v => Math.round(v * share));
    const total = vals.reduce((a, b) => a + b, 0);
    document.getElementById('kEnroll').textContent = LMS.fmt(total);
    document.getElementById('kRevenue').textContent = '$' + LMS.fmtK(Math.round(total * 21.4));
    LMS.charts.line(document.getElementById('anEnroll'), { labels: MONTHS.slice(-n), values: vals, unit: ' students' });
  };
  draw();
  courseSel.addEventListener('change', draw);
  rangeSel.addEventListener('change', draw);

  LMS.charts.hbars(document.getElementById('anCompletion'), myCourses.filter(c => c.status === 'Published').map(c => ({ label: c.title.split(/[:&]/)[0].trim(), value: c.completion })), { format: v => v + '%' });
  LMS.charts.bar(document.getElementById('anScores'), { labels: ['0–49', '50–59', '60–69', '70–79', '80–89', '90–100'], values: [42, 96, 210, 485, 760, 640], unit: ' attempts', format: v => LMS.fmt(v) });

  const lessons = [['Flexbox Layouts in Practice', 9820, 88], ['CSS Grid from Zero', 8740, 81], ['DOM Manipulation', 7310, 76], ['Understanding Closures', 6920, 72], ['Promises & Async/Await', 6110, 69]];
  document.getElementById('topLessons').innerHTML = lessons.map(([t, v, c]) => `<tr><td class="small fw-semibold">${t}</td><td class="small">${LMS.fmt(v)}</td>
    <td style="min-width:140px"><div class="d-flex align-items-center gap-2"><div class="progress flex-grow-1" role="progressbar" aria-label="Avg completion" aria-valuenow="${c}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${c}%"></div></div><span class="small">${c}%</span></div></td></tr>`).join('');
}
