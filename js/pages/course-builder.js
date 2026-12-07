/* ==========================================================================
   Instructor course builder (Create / Edit course)
   Steps: 1 basics · 2 modules & lessons · 3 quiz builder · 4 assignment · 5 review
   The whole course is kept in one `state` object — ready to POST to the API.
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const isEdit = LMS.qs('edit') === '1';
  const typeIcon = { video: 'bi-play-circle', reading: 'bi-file-text', quiz: 'bi-patch-question', assignment: 'bi-clipboard-check' };
  const colors = ['c-blue', 'c-indigo', 'c-teal', 'c-emerald', 'c-amber', 'c-rose', 'c-violet', 'c-slate', 'c-sky', 'c-orange'];

  const state = {
    color: 'c-blue', icon: 'bi-code-slash', image: null,
    objectives: [''],
    modules: [{ title: 'Introduction', lessons: [] }],
    questions: [{ q: '', options: ['', '', '', ''], answer: null }],
    rubric: [{ name: 'Functionality', points: 40 }, { name: 'Code quality', points: 30 }, { name: 'Design & responsiveness', points: 30 }]
  };

  // ---- Select options ------------------------------------------------------
  $('cCategory').innerHTML += LMS.data.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  const due = new Date(); due.setDate(due.getDate() + 14);
  $('asDue').value = due.toISOString().slice(0, 10);
  $('asDue').min = new Date().toISOString().slice(0, 10);

  // ---- Edit mode: prefill an existing course ------------------------------
  if (isEdit) {
    const c = LMS.getCourse(1);
    $('pageTitle').textContent = 'Edit course';
    $('bcMode').textContent = 'Edit course';
    document.title = 'Edit Course — EduNova Instructor';
    $('cTitle').value = c.title; $('cSubtitle').value = c.description;
    $('cCategory').value = c.category; $('cLevel').value = c.level; $('cPrice').value = c.price;
    state.color = c.color; state.icon = c.icon; $('cIcon').value = c.icon;
    state.objectives = ['Build responsive websites with HTML5 and CSS3', 'Use Flexbox and Grid for modern layouts', 'Add interactivity with vanilla JavaScript', 'Publish a personal portfolio online'];
    state.modules = JSON.parse(JSON.stringify(LMS.data.curriculum)).map(m => ({ title: m.title, lessons: m.lessons.map(l => ({ title: l.title, type: l.type, dur: l.dur, preview: false })) }));
    state.questions = [
      { q: 'Which property turns an element into a flex container?', options: ['position: flex', 'display: flex', 'flex: container', 'float: flex'], answer: 1 },
      { q: 'Which unit is relative to the viewport width?', options: ['em', 'rem', 'vw', '%'], answer: 2 }
    ];
    $('asTitle').value = 'Build a Responsive Portfolio Page';
    $('asInstr').value = 'Create a one-page personal portfolio using semantic HTML, Flexbox/Grid and at least one JavaScript interaction. It must work on mobile, tablet and desktop.';
  }

  // ---- Autosave indicator ---------------------------------------------------
  let saveT;
  const touched = () => {
    $('autosave').innerHTML = '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>Saving…';
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      localStorage.setItem('el-course-draft', JSON.stringify({ ...state, title: $('cTitle').value }));
      $('autosave').innerHTML = '<i class="bi bi-cloud-check me-1"></i>All changes saved';
    }, 700);
  };
  document.querySelector('.dash-content').addEventListener('input', touched);

  // ---- Step 1: thumbnail & objectives --------------------------------------
  function renderThumb() {
    const title = $('cTitle').value || 'Your course title';
    const cat = LMS.getCategory($('cCategory').value);
    $('thumbPreview').innerHTML = state.image
      ? `<div class="thumb" style="background:center/cover url('${state.image}')"></div>`
      : `<div class="thumb ${state.color}"><i class="bi ${state.icon}"></i>${cat ? `<span class="thumb-label">${cat.name}</span>` : ''}</div>`;
    $('thumbPreview').insertAdjacentHTML('beforeend', `<div class="fw-semibold small mt-2 text-truncate">${LMS.esc(title)}</div>`);
  }
  $('colorPicker').innerHTML = colors.map(c => `<button type="button" class="${c} rounded-circle border-0" style="width:28px;height:28px;outline-offset:2px" data-color="${c}" aria-label="${c.slice(2)}"></button>`).join('');
  const markColor = () => document.querySelectorAll('[data-color]').forEach(b => { b.style.outline = b.dataset.color === state.color ? '2px solid var(--el-text)' : 'none'; });
  $('colorPicker').addEventListener('click', (e) => { const b = e.target.closest('[data-color]'); if (!b) return; state.color = b.dataset.color; state.image = null; markColor(); renderThumb(); touched(); });
  $('cIcon').addEventListener('change', () => { state.icon = $('cIcon').value; renderThumb(); });
  ['cTitle', 'cCategory'].forEach(id => $(id).addEventListener('input', renderThumb));
  $('thumbUpload').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) { state.image = URL.createObjectURL(f); renderThumb(); touched(); } });

  function renderObjectives() {
    $('objectiveList').innerHTML = state.objectives.map((o, i) => `
      <div class="input-group mb-2"><span class="input-group-text"><i class="bi bi-check2"></i></span>
        <input class="form-control" data-obj="${i}" value="${LMS.esc(o)}" placeholder="e.g. Build responsive layouts with CSS Grid" aria-label="Objective ${i + 1}">
        <button type="button" class="btn btn-light border" data-del-obj="${i}" aria-label="Remove objective" ${state.objectives.length === 1 ? 'disabled' : ''}><i class="bi bi-x-lg"></i></button></div>`).join('');
  }
  $('objectiveList').addEventListener('input', (e) => { if (e.target.dataset.obj) state.objectives[+e.target.dataset.obj] = e.target.value; });
  $('objectiveList').addEventListener('click', (e) => { const b = e.target.closest('[data-del-obj]'); if (b) { state.objectives.splice(+b.dataset.delObj, 1); renderObjectives(); } });
  $('addObjective').addEventListener('click', () => { state.objectives.push(''); renderObjectives(); [...$('objectiveList').querySelectorAll('input')].pop().focus(); });

  // ---- Step 2: modules & lessons --------------------------------------------
  const lessonModal = new bootstrap.Modal($('lessonModal'));
  let editing = null; // { m, l }

  function moduleOptions() {
    const opts = state.modules.map((m, i) => `<option value="${i}">Module ${i + 1}: ${LMS.esc(m.title || 'Untitled')}</option>`).join('');
    $('qzModule').innerHTML = opts; $('asModule').innerHTML = opts;
  }

  function renderModules() {
    const lessons = state.modules.reduce((n, m) => n + m.lessons.length, 0);
    $('curriculumStats').textContent = `${state.modules.length} module${state.modules.length === 1 ? '' : 's'} · ${lessons} lesson${lessons === 1 ? '' : 's'}`;
    $('moduleList').innerHTML = state.modules.map((m, mi) => `
      <div class="builder-module" data-m="${mi}">
        <div class="builder-module-head">
          <i class="bi bi-grip-vertical drag-handle" aria-hidden="true"></i>
          <span class="badge text-bg-primary">Module ${mi + 1}</span>
          <input class="form-control form-control-sm fw-semibold" data-module-title="${mi}" value="${LMS.esc(m.title)}" placeholder="Module title" aria-label="Module ${mi + 1} title">
          <div class="d-flex gap-1">
            <button class="btn btn-light btn-icon btn-sm" data-mod-act="up" ${mi === 0 ? 'disabled' : ''} aria-label="Move module up"><i class="bi bi-arrow-up"></i></button>
            <button class="btn btn-light btn-icon btn-sm" data-mod-act="down" ${mi === state.modules.length - 1 ? 'disabled' : ''} aria-label="Move module down"><i class="bi bi-arrow-down"></i></button>
            <button class="btn btn-light btn-icon btn-sm text-danger" data-mod-act="delete" aria-label="Delete module"><i class="bi bi-trash"></i></button>
          </div>
        </div>
        ${m.lessons.length ? m.lessons.map((l, li) => `
          <div class="builder-lesson" data-l="${li}">
            <i class="bi ${typeIcon[l.type]} text-primary"></i>
            <span class="flex-grow-1 min-w-0 text-truncate">${LMS.esc(l.title)} ${l.preview ? '<span class="badge-soft level-beginner ms-1">Preview</span>' : ''}</span>
            <span class="small text-muted hide-mobile">${LMS.esc(l.dur)}</span>
            <div class="d-flex gap-1">
              <button class="btn btn-link btn-sm p-1 text-muted" data-les-act="up" ${li === 0 ? 'disabled' : ''} aria-label="Move lesson up"><i class="bi bi-chevron-up"></i></button>
              <button class="btn btn-link btn-sm p-1 text-muted" data-les-act="down" ${li === m.lessons.length - 1 ? 'disabled' : ''} aria-label="Move lesson down"><i class="bi bi-chevron-down"></i></button>
              <button class="btn btn-link btn-sm p-1 text-muted" data-les-act="edit" aria-label="Edit lesson"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-link btn-sm p-1 text-danger" data-les-act="delete" aria-label="Delete lesson"><i class="bi bi-trash"></i></button>
            </div>
          </div>`).join('') : '<div class="p-3 small text-muted text-center">No lessons yet — add your first lesson.</div>'}
        <div class="p-2 border-top"><button class="btn btn-link btn-sm" data-add-lesson="${mi}"><i class="bi bi-plus-circle me-1"></i>Add lesson</button></div>
      </div>`).join('') || LMS.ui.empty({ icon: 'bi-diagram-3', title: 'No modules yet', text: 'Courses are organised into modules. Add your first module to get started.' });
    moduleOptions();
  }

  const swap = (arr, i, j) => { [arr[i], arr[j]] = [arr[j], arr[i]]; };
  $('moduleList').addEventListener('input', (e) => { const i = e.target.dataset.moduleTitle; if (i !== undefined) { state.modules[+i].title = e.target.value; moduleOptions(); } });
  $('moduleList').addEventListener('click', async (e) => {
    const modEl = e.target.closest('[data-m]'); if (!modEl) return;
    const mi = +modEl.dataset.m;
    const add = e.target.closest('[data-add-lesson]');
    const ma = e.target.closest('[data-mod-act]');
    const la = e.target.closest('[data-les-act]');
    if (add) { openLesson(mi, null); return; }
    if (ma) {
      const act = ma.dataset.modAct;
      if (act === 'up') swap(state.modules, mi, mi - 1);
      if (act === 'down') swap(state.modules, mi, mi + 1);
      if (act === 'delete') {
        const m = state.modules[mi];
        if (m.lessons.length && !await LMS.ui.confirm({ title: 'Delete module?', message: `“${LMS.esc(m.title)}” and its ${m.lessons.length} lesson(s) will be removed.`, confirmText: 'Delete module' })) return;
        state.modules.splice(mi, 1);
        LMS.ui.toast('Module deleted.', 'info');
      }
      renderModules(); touched(); return;
    }
    if (la) {
      const li = +la.closest('[data-l]').dataset.l, list = state.modules[mi].lessons, act = la.dataset.lesAct;
      if (act === 'up') swap(list, li, li - 1);
      if (act === 'down') swap(list, li, li + 1);
      if (act === 'edit') { openLesson(mi, li); return; }
      if (act === 'delete') {
        if (!await LMS.ui.confirm({ title: 'Delete lesson?', message: `“${LMS.esc(list[li].title)}” will be removed from this module.`, confirmText: 'Delete' })) return;
        list.splice(li, 1);
      }
      renderModules(); touched();
    }
  });
  $('addModule').addEventListener('click', () => {
    state.modules.push({ title: '', lessons: [] });
    renderModules(); touched();
    const inputs = $('moduleList').querySelectorAll('[data-module-title]');
    inputs[inputs.length - 1].focus();
  });

  function openLesson(m, l) {
    editing = { m, l };
    const form = $('lessonForm');
    form.classList.remove('was-validated');
    const les = l === null ? { title: '', type: 'video', dur: '', preview: false } : state.modules[m].lessons[l];
    $('lessonModalTitle').textContent = l === null ? `Add lesson to Module ${m + 1}` : 'Edit lesson';
    $('lsTitle').value = les.title; $('lsType').value = les.type; $('lsDur').value = les.dur; $('lsPreview').checked = les.preview;
    $('lsVideoWrap').classList.toggle('d-none', les.type !== 'video');
    lessonModal.show();
    setTimeout(() => $('lsTitle').focus(), 300);
  }
  $('lsType').addEventListener('change', () => $('lsVideoWrap').classList.toggle('d-none', $('lsType').value !== 'video'));
  $('lessonForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    form.classList.add('was-validated');
    if (!form.checkValidity()) return;
    const les = { title: $('lsTitle').value.trim(), type: $('lsType').value, dur: $('lsDur').value.trim(), preview: $('lsPreview').checked };
    if (editing.l === null) state.modules[editing.m].lessons.push(les); else state.modules[editing.m].lessons[editing.l] = les;
    lessonModal.hide(); renderModules(); touched();
    LMS.ui.toast(editing.l === null ? 'Lesson added.' : 'Lesson updated.', 'success');
  });

  // ---- Step 3: quiz builder -------------------------------------------------
  function renderQuestions() {
    $('questionList').innerHTML = state.questions.map((q, qi) => `
      <div class="question-builder" data-q="${qi}">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <span class="fw-bold">Question ${qi + 1}</span>
          <div class="d-flex gap-1">
            <button class="btn btn-light btn-sm" data-q-act="duplicate" type="button"><i class="bi bi-copy"></i><span class="d-none d-sm-inline ms-1">Duplicate</span></button>
            <button class="btn btn-light btn-icon btn-sm text-danger" data-q-act="delete" type="button" aria-label="Delete question" ${state.questions.length === 1 ? 'disabled' : ''}><i class="bi bi-trash"></i></button>
          </div>
        </div>
        <textarea class="form-control mb-3" rows="2" data-q-text placeholder="Type your question…" aria-label="Question ${qi + 1} text">${LMS.esc(q.q)}</textarea>
        <div class="small text-muted mb-2">Options — select the correct answer</div>
        ${q.options.map((o, oi) => `
          <div class="option-row">
            <input class="form-check-input mt-0 flex-shrink-0" type="radio" name="correct-${qi}" data-correct="${oi}" ${q.answer === oi ? 'checked' : ''} aria-label="Mark option ${'ABCD'[oi]} correct">
            <span class="fw-semibold small text-muted" style="width:16px">${'ABCD'[oi]}</span>
            <input class="form-control form-control-sm ${q.answer === oi ? 'border-success' : ''}" data-opt="${oi}" value="${LMS.esc(o)}" placeholder="Option ${'ABCD'[oi]}" aria-label="Option ${'ABCD'[oi]}">
          </div>`).join('')}
      </div>`).join('');
  }
  $('questionList').addEventListener('input', (e) => {
    const qEl = e.target.closest('[data-q]'); if (!qEl) return;
    const q = state.questions[+qEl.dataset.q];
    if (e.target.hasAttribute('data-q-text')) q.q = e.target.value;
    if (e.target.dataset.opt !== undefined) q.options[+e.target.dataset.opt] = e.target.value;
  });
  $('questionList').addEventListener('change', (e) => {
    const qEl = e.target.closest('[data-q]');
    if (qEl && e.target.dataset.correct !== undefined) { state.questions[+qEl.dataset.q].answer = +e.target.dataset.correct; renderQuestions(); touched(); }
  });
  $('questionList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q-act]'); if (!b) return;
    const qi = +b.closest('[data-q]').dataset.q;
    if (b.dataset.qAct === 'delete') state.questions.splice(qi, 1);
    else state.questions.splice(qi + 1, 0, JSON.parse(JSON.stringify(state.questions[qi])));
    renderQuestions(); touched();
  });
  $('addQuestion').addEventListener('click', () => {
    state.questions.push({ q: '', options: ['', '', '', ''], answer: null });
    renderQuestions(); touched();
    [...$('questionList').querySelectorAll('[data-q-text]')].pop().focus();
  });

  // ---- Step 4: rubric -------------------------------------------------------
  function renderRubric() {
    $('rubricList').innerHTML = state.rubric.map((r, i) => `
      <div class="d-flex gap-2 mb-2">
        <input class="form-control form-control-sm" data-rub-name="${i}" value="${LMS.esc(r.name)}" placeholder="Criterion" aria-label="Criterion ${i + 1}">
        <input type="number" class="form-control form-control-sm" style="width:100px" data-rub-pts="${i}" value="${r.points}" min="0" aria-label="Points">
        <button type="button" class="btn btn-light btn-icon btn-sm" data-rub-del="${i}" aria-label="Remove criterion"><i class="bi bi-x-lg"></i></button>
      </div>`).join('');
    updateRubricTotal();
  }
  const updateRubricTotal = () => {
    const t = state.rubric.reduce((n, r) => n + (+r.points || 0), 0), pts = +$('asPoints').value;
    $('rubricTotal').innerHTML = `Total: <strong class="${t === pts ? 'text-success' : 'text-danger'}">${t}</strong> / ${pts} points`;
  };
  $('rubricList').addEventListener('input', (e) => {
    if (e.target.dataset.rubName !== undefined) state.rubric[+e.target.dataset.rubName].name = e.target.value;
    if (e.target.dataset.rubPts !== undefined) { state.rubric[+e.target.dataset.rubPts].points = +e.target.value; updateRubricTotal(); }
  });
  $('rubricList').addEventListener('click', (e) => { const b = e.target.closest('[data-rub-del]'); if (b) { state.rubric.splice(+b.dataset.rubDel, 1); renderRubric(); } });
  $('addCriterion').addEventListener('click', () => { state.rubric.push({ name: '', points: 0 }); renderRubric(); });
  $('asPoints').addEventListener('input', updateRubricTotal);

  // ---- Step navigation & validation ----------------------------------------
  let step = 1;
  const validators = {
    1: () => {
      const f = $('basicsForm'); f.classList.add('was-validated');
      if (!f.checkValidity()) return 'Please complete the required course information.';
      if (!state.objectives.some(o => o.trim())) return 'Add at least one learning objective.';
    },
    2: () => {
      if (!state.modules.length) return 'Add at least one module.';
      const bad = state.modules.findIndex(m => !m.title.trim() || !m.lessons.length);
      if (bad > -1) return `Module ${bad + 1} needs a title and at least one lesson.`;
    },
    3: () => {
      const bad = state.questions.findIndex(q => !q.q.trim() || q.options.filter(o => o.trim()).length < 2 || q.answer === null || !q.options[q.answer]?.trim());
      if (bad > -1) return `Question ${bad + 1}: add the question, at least two options and mark the correct (non-empty) answer.`;
    },
    4: () => {
      const f = $('assignForm'); f.classList.add('was-validated');
      $('asDue').setCustomValidity($('asDue').value && $('asDue').value < new Date().toISOString().slice(0, 10) ? 'past' : '');
      if (!f.checkValidity()) return 'Please complete the assignment details.';
    }
  };
  const done = new Set();

  function go(to) {
    step = to;
    document.querySelectorAll('.step-pane').forEach(p => p.classList.toggle('d-none', +p.dataset.pane !== step));
    document.querySelectorAll('#stepper .step').forEach(s => {
      const n = +s.dataset.step;
      s.classList.toggle('active', n === step);
      s.classList.toggle('done', done.has(n) && n !== step);
      s.querySelector('.num').innerHTML = done.has(n) && n !== step ? '<i class="bi bi-check"></i>' : n;
    });
    $('prevStep').style.visibility = step === 1 ? 'hidden' : 'visible';
    $('nextStep').classList.toggle('d-none', step === 5);
    if (step === 5) renderReview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function next(to) {
    for (let s = step; s < to; s++) {
      const err = validators[s]?.();
      if (err) { if (s !== step) go(s); LMS.ui.toast(err, 'error', 'Missing information'); return; }
      done.add(s);
    }
    go(to);
  }
  $('nextStep').addEventListener('click', () => next(step + 1));
  $('prevStep').addEventListener('click', () => go(step - 1));
  $('stepper').addEventListener('click', (e) => { const s = e.target.closest('[data-step]'); if (!s) return; const to = +s.dataset.step; to < step ? go(to) : next(to); });

  // ---- Step 5: review & publish ---------------------------------------------
  function renderReview() {
    const cat = LMS.getCategory($('cCategory').value);
    const lessons = state.modules.reduce((n, m) => n + m.lessons.length, 0);
    $('reviewSummary').innerHTML = `
      <div class="d-flex flex-wrap gap-4 mb-4">
        <div style="width:220px">${state.image ? `<div class="thumb" style="background:center/cover url('${state.image}')"></div>` : `<div class="thumb ${state.color}"><i class="bi ${state.icon}"></i></div>`}</div>
        <div class="flex-grow-1" style="min-width:220px">
          <h4 class="mb-2">${LMS.esc($('cTitle').value)}</h4>
          <p class="text-muted">${LMS.esc($('cSubtitle').value)}</p>
          <div class="d-flex flex-wrap gap-2">${cat ? `<span class="badge-soft tone-primary">${cat.name}</span>` : ''}${$('cLevel').value ? LMS.ui.level($('cLevel').value) : ''}<span class="badge-soft tone-muted">${$('cLang').value}</span><span class="badge-soft tone-success">${+$('cPrice').value ? '$' + $('cPrice').value : 'Free'}</span></div>
        </div>
      </div>
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-3"><div class="kpi-mini"><div class="v">${state.modules.length}</div><div class="l">Modules</div></div></div>
        <div class="col-6 col-md-3"><div class="kpi-mini"><div class="v">${lessons}</div><div class="l">Lessons</div></div></div>
        <div class="col-6 col-md-3"><div class="kpi-mini"><div class="v">${state.questions.length}</div><div class="l">Quiz questions</div></div></div>
        <div class="col-6 col-md-3"><div class="kpi-mini"><div class="v">1</div><div class="l">Assignment</div></div></div>
      </div>
      <h6>Learning objectives</h6>
      <ul class="check-list mb-4">${state.objectives.filter(o => o.trim()).map(o => `<li>${LMS.esc(o)}</li>`).join('')}</ul>
      <h6>Curriculum</h6>
      ${state.modules.map((m, i) => `<div class="small mb-1"><strong>Module ${i + 1}: ${LMS.esc(m.title)}</strong> <span class="text-muted">· ${m.lessons.length} lessons</span></div>`).join('')}`;

    const checks = [
      ['Course information complete', !validators[1]()],
      ['At least one module with lessons', !validators[2]()],
      ['Quiz questions have correct answers', !validators[3]()],
      ['Assignment configured', !validators[4]()],
      ['Thumbnail selected', true]
    ];
    $('checklist').innerHTML = checks.map(([t, ok]) => `<li class="d-flex gap-2 mb-2 small"><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'}"></i>${t}</li>`).join('');
    $('publishBtn').disabled = checks.some(c => !c[1]);
  }
  $('publishBtn').addEventListener('click', async (e) => {
    const ok = await LMS.ui.confirm({ title: 'Submit for approval?', message: 'An administrator will review your course. You will be notified once it is published.', confirmText: 'Submit', variant: 'primary', icon: 'bi-send-check' });
    if (!ok) return;
    LMS.ui.loading(e.target.closest('button'), true, 'Submitting...');
    setTimeout(() => { localStorage.removeItem('el-course-draft'); LMS.ui.toast('Your course was submitted for review.', 'success', 'Submitted'); setTimeout(() => { location.href = 'courses.html'; }, 1000); }, 1000);
  });
  $('draftBtn').addEventListener('click', () => { touched(); LMS.ui.toast('Draft saved. You can continue editing any time.', 'info', 'Draft saved'); });

  // ---- Init -------------------------------------------------------------------
  markColor(); renderThumb(); renderObjectives(); renderModules(); renderQuestions(); renderRubric();
  const hashStep = /^#step-(\d)$/.exec(location.hash);
  go(hashStep ? Math.min(5, +hashStep[1]) : 1);
});
