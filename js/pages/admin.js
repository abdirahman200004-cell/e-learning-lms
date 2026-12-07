/* ==========================================================================
   Administrator pages — selected by <body data-page="...">
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const pages = { dashboard, users, courses, reports, settings };
  pages[document.body.dataset.page]?.();
  LMS.lang.apply();
});

const userTone = { Active: 'success', Pending: 'warning', Suspended: 'danger' };
const roleTone = { Student: 'primary', Instructor: 'success', Admin: 'navy' };
const roleBadge = (r) => `<span class="badge-soft tone-${roleTone[r]}">${r}</span>`;
const pending = [...LMS.data.pendingCourses];
const queueBadge = () => { const el = document.getElementById('queueCount'); if (el) el.textContent = pending.length; };

/* ---- Dashboard ------------------------------------------------------------ */
function dashboard() {
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (29 - i)); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); });
  const dau = days.map((_, i) => Math.round(3200 + i * 42 + Math.sin(i / 1.6) * 380 + (i % 7 === 5 ? -520 : 0)));
  LMS.charts.line(document.getElementById('dauChart'), { labels: days, values: dau, unit: ' active users' });

  document.getElementById('recentUsers').innerHTML = [...LMS.data.users].sort((a, b) => b.joined.localeCompare(a.joined)).slice(0, 6).map(u => `<tr>
    <td><div class="user-cell">${LMS.ui.avatar(u.name, 'sm')}<div><div class="name">${u.name}</div><div class="email">${u.email}</div></div></div></td>
    <td>${roleBadge(u.role)}</td>
    <td class="hide-mobile small text-muted">${LMS.fmtDate(u.joined)}</td>
    <td>${LMS.ui.status(u.status, userTone[u.status])}</td></tr>`).join('');

  const renderPending = () => {
    document.getElementById('pendingList').innerHTML = pending.length ? pending.map(c => {
      const cat = LMS.getCategory(c.category);
      return `<div class="list-row" data-id="${c.id}">
        <span class="icon-box sm tone-primary"><i class="bi ${cat.icon}"></i></span>
        <div class="flex-grow-1 min-w-0"><div class="title text-truncate">${c.title}</div><div class="sub">${c.instructor} · ${c.lessons} lessons</div></div>
        <div class="d-flex gap-1"><button class="btn btn-success btn-icon btn-sm" data-approve aria-label="Approve"><i class="bi bi-check-lg"></i></button>
        <a href="courses.html" class="btn btn-light btn-icon btn-sm" aria-label="Review details"><i class="bi bi-eye"></i></a></div></div>`;
    }).join('') : LMS.ui.empty({ icon: 'bi-check2-all', title: 'Queue is empty', text: 'All submitted courses have been reviewed.' });
  };
  renderPending();
  document.getElementById('pendingList').addEventListener('click', async (e) => {
    if (!e.target.closest('[data-approve]')) return;
    const id = +e.target.closest('[data-id]').dataset.id, i = pending.findIndex(c => c.id === id);
    if (await LMS.ui.confirm({ title: 'Approve and publish?', message: `“${pending[i].title}” will be published in the course catalog.`, confirmText: 'Approve', variant: 'success', icon: 'bi-check2-circle' })) {
      const [c] = pending.splice(i, 1); renderPending();
      LMS.ui.toast(`“${c.title}” is now live.`, 'success', 'Course approved');
    }
  });
}

/* ---- Users & instructors ------------------------------------------------- */
function users() {
  const list = LMS.data.users;
  const roleFilter = document.getElementById('roleFilter');
  const tbody = document.getElementById('userTable');
  const table = LMS.table.create({
    rows: () => list, tbody,
    search: document.getElementById('userSearch'),
    filters: [{ el: roleFilter, key: 'role' }, { el: document.getElementById('statusFilter'), key: 'status' }],
    info: document.getElementById('tableInfo'), pager: document.getElementById('tablePager'), pageSize: 8,
    render: (u) => `<tr data-id="${u.id}">
      <td><div class="user-cell">${LMS.ui.avatar(u.name, 'sm')}<div><div class="name">${LMS.esc(u.name)}</div><div class="email">${LMS.esc(u.email)}</div></div></div></td>
      <td>${roleBadge(u.role)}</td>
      <td class="hide-mobile small">${u.courses}</td>
      <td class="hide-mobile small text-muted">${LMS.fmtDate(u.joined)}</td>
      <td>${LMS.ui.status(u.status, userTone[u.status])}</td>
      <td class="text-end"><div class="dropdown">
        <button class="btn btn-light btn-icon btn-sm" data-bs-toggle="dropdown" aria-label="User actions"><i class="bi bi-three-dots"></i></button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><button class="dropdown-item" data-act="edit"><i class="bi bi-pencil me-2"></i>Edit user</button></li>
          <li><button class="dropdown-item" data-act="reset"><i class="bi bi-key me-2"></i>Send password reset</button></li>
          ${u.status === 'Suspended' ? '<li><button class="dropdown-item" data-act="activate"><i class="bi bi-check-circle me-2"></i>Reactivate</button></li>'
            : '<li><button class="dropdown-item" data-act="suspend"><i class="bi bi-slash-circle me-2"></i>Suspend</button></li>'}
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item text-danger" data-act="delete" ${u.role === 'Admin' ? 'disabled' : ''}><i class="bi bi-trash me-2"></i>Delete</button></li>
        </ul></div></td></tr>`,
    after: renderPendingInstructors
  });

  // Role tabs drive the hidden role filter
  document.getElementById('roleTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-role-tab]'); if (!b) return;
    document.querySelectorAll('#roleTabs .nav-link').forEach(x => x.classList.toggle('active', x === b));
    roleFilter.value = b.dataset.roleTab;
    roleFilter.dispatchEvent(new Event('change'));
  });

  function renderPendingInstructors() {
    const p = list.filter(u => u.role === 'Instructor' && u.status === 'Pending');
    const box = document.getElementById('pendingInstructors');
    box.classList.toggle('d-none', !p.length);
    box.innerHTML = `<div class="el-card-header"><div><h5>Instructor applications</h5><span class="small text-muted">${p.length} waiting for approval</span></div></div>
      <div class="el-card-body pt-3">${p.map(u => `<div class="list-row" data-id="${u.id}">${LMS.ui.avatar(u.name)}
        <div class="flex-grow-1"><div class="title">${LMS.esc(u.name)}</div><div class="sub">${LMS.esc(u.email)} · Applied ${LMS.fmtDate(u.joined)} · Cloud Computing, 6 yrs experience</div></div>
        <button class="btn btn-light btn-sm" data-inst="reject">Decline</button><button class="btn btn-success btn-sm" data-inst="approve">Approve</button></div>`).join('')}</div>`;
  }
  document.getElementById('pendingInstructors').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-inst]'); if (!b) return;
    const u = list.find(x => x.id === +b.closest('[data-id]').dataset.id);
    if (b.dataset.inst === 'approve') { u.status = 'Active'; LMS.ui.toast(`${u.name} can now create courses.`, 'success', 'Instructor approved'); }
    else if (await LMS.ui.confirm({ title: 'Decline application?', message: `${LMS.esc(u.name)} will be notified that their application was not approved.`, confirmText: 'Decline' })) {
      u.role = 'Student'; u.status = 'Active'; LMS.ui.toast('Application declined.', 'info');
    }
    table.refresh();
  });

  // Add / edit modal
  const modal = new bootstrap.Modal('#userModal');
  const form = document.getElementById('userForm');
  let editing = null;
  const open = (u) => {
    editing = u || null;
    form.reset(); form.classList.remove('was-validated');
    document.getElementById('userModalTitle').textContent = u ? 'Edit user' : 'Add user';
    document.getElementById('userSubmit').textContent = u ? 'Save changes' : 'Add user';
    document.getElementById('inviteWrap').classList.toggle('d-none', !!u);
    if (u) { form.uName.value = u.name; form.uEmail.value = u.email; form.uRole.value = u.role; form.uStatus.value = u.status; }
    modal.show();
  };
  document.getElementById('addUserBtn').addEventListener('click', () => open());
  if (location.hash === '#add') open();
  form.onValid = () => {
    const email = form.uEmail.value.trim().toLowerCase();
    if (list.some(u => u.email.toLowerCase() === email && u !== editing)) {
      form.uEmail.setCustomValidity('duplicate'); form.uEmail.nextElementSibling.textContent = 'A user with this email already exists.';
      form.uEmail.addEventListener('input', () => { form.uEmail.setCustomValidity(''); form.uEmail.nextElementSibling.textContent = 'Enter a valid email address.'; }, { once: true });
      return;
    }
    const data = { name: form.uName.value.trim(), email: form.uEmail.value.trim(), role: form.uRole.value, status: form.uStatus.value };
    if (editing) Object.assign(editing, data);
    else list.unshift({ id: Date.now(), ...data, joined: new Date().toISOString().slice(0, 10), courses: 0 });
    modal.hide(); table.refresh();
    LMS.ui.toast(editing ? 'User updated.' : `${data.name} was added${form.uInvite.checked ? ' and invited by email' : ''}.`, 'success', editing ? 'Saved' : 'User added');
  };

  tbody.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const u = list.find(x => x.id === +b.closest('tr').dataset.id);
    switch (b.dataset.act) {
      case 'edit': open(u); break;
      case 'reset': LMS.ui.toast(`A password reset link was sent to ${u.email}.`, 'info', 'Email sent'); break;
      case 'activate': u.status = 'Active'; table.refresh(); LMS.ui.toast(`${u.name} has been reactivated.`, 'success'); break;
      case 'suspend':
        if (await LMS.ui.confirm({ title: 'Suspend user?', message: `${LMS.esc(u.name)} will not be able to log in until reactivated.`, confirmText: 'Suspend', icon: 'bi-slash-circle' })) {
          u.status = 'Suspended'; table.refresh(); LMS.ui.toast(`${u.name} has been suspended.`, 'warning', 'User suspended');
        }
        break;
      case 'delete':
        if (await LMS.ui.confirm({ title: 'Delete user permanently?', message: `${LMS.esc(u.name)}'s account, enrollments and submissions will be deleted. This cannot be undone.`, confirmText: 'Delete user', icon: 'bi-trash' })) {
          list.splice(list.indexOf(u), 1); table.refresh(); LMS.ui.toast('User deleted.', 'success');
        }
        break;
    }
  });
}

/* ---- Courses, approvals & categories ---------------------------------------- */
function courses() {
  // Approval queue
  const grid = document.getElementById('approvalGrid');
  let rejecting = null;
  const renderQueue = () => {
    queueBadge();
    grid.innerHTML = pending.length ? pending.map(c => {
      const cat = LMS.getCategory(c.category);
      return `<div class="col-md-6 col-xl-4" data-id="${c.id}"><article class="el-card course-card">
        <div class="thumb ${cat.color}"><i class="bi ${cat.icon}"></i><span class="thumb-label">${cat.name}</span></div>
        <div class="course-body">
          <div class="mb-2">${LMS.ui.status('Pending review', 'warning')}</div>
          <h3 class="course-title">${c.title}</h3>
          <div class="d-flex align-items-center gap-2 small text-muted mb-2">${LMS.ui.avatar(c.instructor, 'sm')}${c.instructor}</div>
          <div class="course-meta mb-3"><span><i class="bi bi-play-circle"></i>${c.lessons} lessons</span><span><i class="bi bi-calendar"></i>Submitted ${LMS.fmtDate(c.submitted, { month: 'short', day: 'numeric' })}</span></div>
          <div class="d-flex gap-2 mt-auto">
            <button class="btn btn-light btn-sm flex-fill" data-q="preview"><i class="bi bi-eye me-1"></i>Preview</button>
            <button class="btn btn-outline-danger btn-sm flex-fill" data-q="reject">Reject</button>
            <button class="btn btn-success btn-sm flex-fill" data-q="approve">Approve</button>
          </div>
        </div></article></div>`;
    }).join('') : `<div class="col-12"><div class="el-card">${LMS.ui.empty({ icon: 'bi-check2-all', title: 'No courses waiting', text: 'New course submissions from instructors will appear here.' })}</div></div>`;
  };
  renderQueue();
  grid.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const id = +b.closest('[data-id]').dataset.id, c = pending.find(x => x.id === id);
    if (b.dataset.q === 'preview') { LMS.ui.toast('The full course preview opens the learning player in read-only mode.', 'info', 'Preview'); return; }
    if (b.dataset.q === 'approve') {
      if (!await LMS.ui.confirm({ title: 'Approve and publish?', message: `“${c.title}” will be visible in the public catalog.`, confirmText: 'Approve', variant: 'success', icon: 'bi-check2-circle' })) return;
      pending.splice(pending.indexOf(c), 1); renderQueue();
      LMS.ui.toast(`“${c.title}” is now published.`, 'success', 'Course approved');
      return;
    }
    rejecting = c;
    document.getElementById('rejectCourse').textContent = `Course: ${c.title} — by ${c.instructor}`;
    document.getElementById('rejectForm').reset();
    document.getElementById('rejectForm').classList.remove('was-validated');
    bootstrap.Modal.getOrCreateInstance('#rejectModal').show();
  });
  document.getElementById('rejectForm').onValid = () => {
    pending.splice(pending.indexOf(rejecting), 1); renderQueue();
    bootstrap.Modal.getInstance('#rejectModal').hide();
    LMS.ui.toast(`Feedback was sent to ${rejecting.instructor}.`, 'info', 'Changes requested');
  };

  // All courses table
  const catFilter = document.getElementById('catFilter');
  catFilter.innerHTML += LMS.data.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  const all = LMS.data.courses.map(c => ({ ...c }));
  const tbody = document.getElementById('allCourses');
  const table = LMS.table.create({
    rows: () => all, tbody,
    search: document.getElementById('courseSearch'),
    filters: [{ el: catFilter, key: 'category' }],
    info: document.getElementById('tableInfo'), pager: document.getElementById('tablePager'), pageSize: 7,
    render: (c) => `<tr data-id="${c.id}">
      <td><div class="d-flex align-items-center gap-3"><div class="thumb sm ${c.color}" style="width:56px"><i class="bi ${c.icon}"></i></div><div class="min-w-0"><div class="fw-semibold small text-truncate" style="max-width:280px">${c.title}</div><div class="small-xs text-muted">${LMS.getCategory(c.category).name} · ${c.level}</div></div></div></td>
      <td class="hide-mobile small">${LMS.getInstructor(c.instructor).name}</td>
      <td class="small">${LMS.fmt(c.students)}</td>
      <td class="hide-mobile small"><i class="bi bi-star-fill text-warning me-1"></i>${c.rating}</td>
      <td><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" data-feature ${c.featured ? 'checked' : ''} aria-label="Featured on home page"></div></td>
      <td class="text-end text-nowrap"><a href="../course-details.html?id=${c.id}" class="btn btn-light btn-icon btn-sm" aria-label="View course"><i class="bi bi-eye"></i></a>
        <button class="btn btn-light btn-icon btn-sm text-danger" data-remove aria-label="Remove course"><i class="bi bi-trash"></i></button></td></tr>`
  });
  tbody.addEventListener('change', (e) => {
    if (!e.target.matches('[data-feature]')) return;
    const c = all.find(x => x.id === +e.target.closest('tr').dataset.id);
    c.featured = e.target.checked;
    LMS.ui.toast(`“${c.title}” ${c.featured ? 'will be featured' : 'is no longer featured'} on the home page.`, 'info', 'Featured courses');
  });
  tbody.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-remove]')) return;
    const c = all.find(x => x.id === +e.target.closest('tr').dataset.id);
    if (await LMS.ui.confirm({ title: 'Remove course?', message: `“${c.title}” will be unpublished and removed from the catalog. ${LMS.fmt(c.students)} enrolled students will be notified.`, confirmText: 'Remove course', icon: 'bi-trash' })) {
      all.splice(all.indexOf(c), 1); table.refresh(); LMS.ui.toast('Course removed from the catalog.', 'success');
    }
  });

  // Categories
  const cats = LMS.data.categories.map(c => ({ ...c }));
  let editingCat = null;
  const catModal = new bootstrap.Modal('#catModal');
  const renderCats = () => {
    document.getElementById('categoryGrid').innerHTML = cats.map((c, i) => `
      <div class="col-sm-6 col-xl-3"><div class="el-card el-card-body h-100" data-i="${i}">
        <div class="d-flex justify-content-between align-items-start mb-3"><span class="icon-box tone-primary"><i class="bi ${c.icon}"></i></span>
          <div class="dropdown"><button class="btn btn-light btn-icon btn-sm" data-bs-toggle="dropdown" aria-label="Category actions"><i class="bi bi-three-dots"></i></button>
            <ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" data-cat="edit"><i class="bi bi-pencil me-2"></i>Edit</button></li><li><button class="dropdown-item text-danger" data-cat="delete"><i class="bi bi-trash me-2"></i>Delete</button></li></ul></div></div>
        <h6 class="mb-1">${LMS.esc(c.name)}</h6><div class="small text-muted">${c.courses} courses</div>
      </div></div>`).join('');
  };
  renderCats();
  document.getElementById('addCategory').addEventListener('click', () => {
    editingCat = null; const f = document.getElementById('catForm'); f.reset(); f.classList.remove('was-validated');
    document.getElementById('catTitle').textContent = 'Add category'; catModal.show();
  });
  document.getElementById('categoryGrid').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    const i = +b.closest('[data-i]').dataset.i, c = cats[i];
    if (b.dataset.cat === 'edit') {
      editingCat = c; const f = document.getElementById('catForm'); f.classList.remove('was-validated');
      f.catName.value = c.name; f.catIcon.value = c.icon; document.getElementById('catTitle').textContent = 'Edit category'; catModal.show();
    } else if (c.courses > 0) {
      LMS.ui.toast(`“${c.name}” still has ${c.courses} courses. Move them to another category first.`, 'error', 'Cannot delete');
    } else if (await LMS.ui.confirm({ title: 'Delete category?', message: `“${LMS.esc(c.name)}” will be removed.`, confirmText: 'Delete' })) {
      cats.splice(i, 1); renderCats();
    }
  });
  document.getElementById('catForm').onValid = (f) => {
    if (editingCat) { editingCat.name = f.catName.value.trim(); editingCat.icon = f.catIcon.value; }
    else cats.push({ id: f.catName.value.toLowerCase().replace(/\W+/g, '-'), name: f.catName.value.trim(), icon: f.catIcon.value, courses: 0 });
    catModal.hide(); renderCats();
    LMS.ui.toast(editingCat ? 'Category updated.' : 'Category created.', 'success');
  };
}

/* ---- Reports ----------------------------------------------------------------- */
function reports() {
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (11 - i)); return d.toLocaleDateString('en-US', { month: 'short' }); });
  const usersM = [980, 1120, 1060, 1340, 1510, 1420, 1690, 2210, 2480, 2320, 2610, 2890];
  const revenueM = [8400, 9100, 8800, 10900, 12300, 11800, 13900, 17600, 19200, 18400, 20800, 23100];
  const draw = () => {
    const n = +document.getElementById('rpRange').value;
    const u = usersM.slice(-n), r = revenueM.slice(-n), sum = (a) => a.reduce((x, y) => x + y, 0);
    document.getElementById('rpUsers').textContent = LMS.fmt(sum(u));
    document.getElementById('rpEnroll').textContent = LMS.fmt(Math.round(sum(u) * 2.3));
    document.getElementById('rpCerts').textContent = LMS.fmt(Math.round(sum(u) * 0.41));
    document.getElementById('rpRevenue').textContent = '$' + LMS.fmtK(sum(r));
    LMS.charts.line(document.getElementById('rpUserChart'), { labels: months.slice(-n), values: u, unit: ' new users' });
    LMS.charts.bar(document.getElementById('rpRevenueChart'), { labels: months.slice(-n), values: r, format: v => '$' + LMS.fmtK(v) });
  };
  draw();
  document.getElementById('rpRange').addEventListener('change', draw);

  const total = LMS.data.categories.reduce((n, c) => n + c.courses, 0);
  LMS.charts.hbars(document.getElementById('rpCategories'), [...LMS.data.categories].sort((a, b) => b.courses - a.courses)
    .map(c => ({ label: c.name, value: Math.round(c.courses / total * 100) })), { format: v => v + '%' });

  const top = [...LMS.data.courses].sort((a, b) => b.students - a.students).slice(0, 6);
  document.getElementById('rpTop').innerHTML = top.map((c, i) => `<tr><td class="small text-muted">${i + 1}</td>
    <td><div class="fw-semibold small text-truncate" style="max-width:280px">${c.title}</div><div class="small-xs text-muted">${LMS.getInstructor(c.instructor).name}</div></td>
    <td class="small">${LMS.fmt(c.students)}</td><td class="hide-mobile small"><i class="bi bi-star-fill text-warning me-1"></i>${c.rating}</td>
    <td class="small fw-semibold">${c.price ? '$' + LMS.fmtK(Math.round(c.students * c.price * 0.35)) : 'Free'}</td></tr>`).join('');

  document.getElementById('rpCsv').addEventListener('click', () => {
    const rows = [['Month', 'New users', 'Revenue (USD)'], ...months.map((m, i) => [m, usersM[i], revenueM[i]])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
    a.download = 'edunova-report.csv'; a.click();
    LMS.ui.toast('edunova-report.csv has been downloaded.', 'success', 'Export complete');
  });
}

/* ---- Settings ------------------------------------------------------------------ */
function settings() {
  document.querySelectorAll('[data-setting]').forEach(sw => sw.addEventListener('change', () =>
    LMS.ui.toast(`${sw.dataset.setting} ${sw.checked ? 'enabled' : 'disabled'}.`, 'success', 'Setting saved')));
  document.getElementById('sLang').addEventListener('change', (e) => LMS.ui.toast(`Default language set to ${e.target.selectedOptions[0].text}.`, 'info'));
  document.getElementById('testEmail').addEventListener('click', () => LMS.ui.toast('A test email was sent to support@edunova.so.', 'info', 'Test email'));
  document.getElementById('clearCache').addEventListener('click', () => LMS.ui.toast('Cache cleared successfully.', 'success'));
  document.getElementById('backupNow').addEventListener('click', (e) => {
    const b = e.currentTarget; LMS.ui.loading(b, true, 'Backing up...');
    setTimeout(() => { LMS.ui.loading(b, false); LMS.ui.toast('Database backup completed.', 'success', 'Backup'); }, 1500);
  });
  const mm = document.getElementById('maintenance');
  mm.addEventListener('change', async () => {
    if (!mm.checked) { LMS.ui.toast('Maintenance mode is off. The platform is live.', 'success'); return; }
    const ok = await LMS.ui.confirm({ title: 'Enable maintenance mode?', message: 'Students and instructors will be logged out and see a maintenance page until you turn this off.', confirmText: 'Enable', icon: 'bi-tools' });
    if (!ok) { mm.checked = false; return; }
    LMS.ui.toast('Maintenance mode is on. Only admins can access the platform.', 'warning', 'Maintenance mode');
  });
}
