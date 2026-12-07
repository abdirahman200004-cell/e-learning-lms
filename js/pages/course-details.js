/* Course details page — renders the course from ?id=, enrollment flow */
document.addEventListener('DOMContentLoaded', async () => {
  const id = Number(LMS.qs('id')) || 1;
  const c = await LMS.api.getCourse(id);
  if (!c) { location.href = '404.html'; return; }

  const inst = LMS.getInstructor(c.instructor);
  const cat = LMS.getCategory(c.category);
  const curriculum = LMS.data.curriculum;
  const totalLessons = curriculum.reduce((n, m) => n + m.lessons.length, 0);
  const typeIcon = { video: 'bi-play-circle', reading: 'bi-file-text', quiz: 'bi-patch-question', assignment: 'bi-clipboard-check' };
  const enrolled = LMS.data.enrollments.some(e => e.courseId === c.id);

  document.title = `${c.title} — ${LMS.config.brand}`;
  const bc = document.getElementById('bcCategory');
  bc.textContent = cat.name; bc.href = `courses.html?category=${cat.id}`;
  document.getElementById('courseTitle').textContent = c.title;
  document.getElementById('courseDesc').textContent = c.description;
  document.getElementById('heroBadges').innerHTML = `${LMS.ui.level(c.level)}${c.rating >= 4.8 ? '<span class="badge-soft" style="background:rgba(245,158,11,.18);color:#FBBF24"><i class="bi bi-trophy"></i>Bestseller</span>' : ''}`;
  document.getElementById('heroMeta').innerHTML = `
    <span class="meta-item"><span class="rating-value text-warning">${c.rating}</span>${LMS.ui.stars(c.rating)} (${LMS.fmt(c.reviews)} reviews)</span>
    <span class="meta-item"><i class="bi bi-people"></i>${LMS.fmt(c.students)} students</span>
    <span class="meta-item">${LMS.ui.avatar(inst.name, 'sm', inst.color)} Created by <strong class="text-white">${inst.name}</strong></span>
    <span class="meta-item"><i class="bi bi-arrow-repeat"></i>Updated ${LMS.fmtDate(c.updated, { month: 'long', year: 'numeric' })}</span>`;

  // Objectives
  const objectives = [
    `Understand the core concepts of ${cat.name.toLowerCase()} from first principles`,
    'Build complete, portfolio-ready projects step by step',
    'Apply industry best practices and professional workflows',
    'Debug problems confidently and write clean, maintainable work',
    'Prepare for internships, freelance work and job interviews',
    'Earn a verified certificate of completion'
  ];
  document.getElementById('objectives').innerHTML = objectives.map(o => `<li class="col pe-3">${o}</li>`).join('');

  // Curriculum accordion
  document.getElementById('curriculumSummary').textContent = `${curriculum.length} modules · ${totalLessons} lessons shown · ${c.hours}h total length`;
  document.getElementById('curriculum').innerHTML = curriculum.map((m, i) => `
    <div class="accordion-item">
      <h2 class="accordion-header"><button class="accordion-button ${i ? 'collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#mod${i}" aria-expanded="${!i}">
        <span class="fw-semibold">Module ${i + 1}: ${m.title}</span><span class="ms-auto me-3 small text-muted fw-normal">${m.lessons.length} lessons</span></button></h2>
      <div id="mod${i}" class="accordion-collapse collapse ${i ? '' : 'show'}"><div class="accordion-body py-2">
        ${m.lessons.map((l, j) => `<div class="curriculum-item"><i class="bi ${typeIcon[l.type]} text-muted"></i><span class="flex-grow-1">${l.title}</span>
          ${i === 0 && j < 2 ? '<a href="#" class="small fw-semibold" data-preview>Preview</a>' : '<i class="bi bi-lock small text-muted"></i>'}<span class="small text-muted" style="width:52px;text-align:right">${l.dur}</span></div>`).join('')}
      </div></div>
    </div>`).join('');
  let expanded = false;
  document.getElementById('expandAll').addEventListener('click', (e) => {
    expanded = !expanded;
    document.querySelectorAll('#curriculum .accordion-collapse').forEach(el => bootstrap.Collapse.getOrCreateInstance(el, { toggle: false })[expanded ? 'show' : 'hide']());
    e.target.textContent = expanded ? 'Collapse all' : 'Expand all';
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-preview]')) { e.preventDefault(); LMS.ui.toast('Free preview lessons open in the learning player once you sign in.', 'info', 'Preview'); } });

  document.getElementById('longDesc').innerHTML = `<p>${c.description}</p>
    <p>This course is designed for university students and self-learners who want practical, job-ready skills. Each module combines short video lessons, reading material, hands-on exercises and a quiz so you can check your understanding before moving on.</p>
    <p class="mb-0">By the end of the course you will have completed several real projects and a final assessment reviewed by the instructor.</p>`;

  // Instructor
  document.getElementById('instructorBox').innerHTML = `
    <h4 class="mb-4">Your instructor</h4>
    <div class="d-flex gap-3 align-items-start flex-wrap flex-sm-nowrap">
      ${LMS.ui.avatar(inst.name, 'xl', inst.color)}
      <div>
        <h5 class="mb-1">${inst.name}</h5>
        <p class="text-primary fw-semibold small mb-2">${inst.title}</p>
        <div class="d-flex flex-wrap gap-3 small text-muted mb-3">
          <span><i class="bi bi-star-fill text-warning me-1"></i>${inst.rating} rating</span>
          <span><i class="bi bi-people me-1"></i>${LMS.fmt(inst.students)} students</span>
          <span><i class="bi bi-play-circle me-1"></i>${inst.courses} courses</span>
        </div>
        <p class="text-muted mb-0">${inst.name.split(' ').slice(-2).join(' ')} has over 10 years of experience teaching and working in ${cat.name.toLowerCase()}. Known for clear explanations and practical examples, they have helped thousands of students launch their careers.</p>
      </div>
    </div>`;

  // Ratings
  document.getElementById('ratingBig').textContent = c.rating;
  document.getElementById('ratingStars').innerHTML = LMS.ui.stars(c.rating);
  const dist = [78, 16, 4, 1, 1];
  document.getElementById('ratingBars').innerHTML = dist.map((p, i) => `
    <div class="d-flex align-items-center gap-2 mb-2 small"><span style="width:52px">${5 - i} <i class="bi bi-star-fill text-warning"></i></span>
      <div class="progress flex-grow-1" style="height:8px" role="progressbar" aria-label="${5 - i} star reviews" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${p}%;background:var(--el-warning)"></div></div><span class="text-muted" style="width:36px">${p}%</span></div>`).join('');
  document.getElementById('reviewList').innerHTML = LMS.data.testimonials.slice(0, 2).map(t => `
    <div class="d-flex gap-3 py-3 border-top">
      ${LMS.ui.avatar(t.name)}
      <div><div class="d-flex flex-wrap gap-2 align-items-center mb-1"><strong>${t.name}</strong>${LMS.ui.stars(t.rating)}<span class="small text-muted">2 weeks ago</span></div>
      <p class="text-muted mb-0">${t.text}</p></div>
    </div>`).join('');

  // Enroll card
  const card = document.getElementById('enrollCard');
  card.innerHTML = `
    ${LMS.ui.thumb(c, { bookmark: true })}
    <div class="p-3">
      <div class="d-flex align-items-center gap-2 mb-3">${c.price === 0 ? '<span class="h3 mb-0 text-success fw-bold">Free</span>' : `<span class="h3 mb-0 fw-bold">$${c.price}</span><span class="text-muted text-decoration-line-through">$${Math.round(c.price * 1.8)}</span><span class="badge-soft level-advanced">44% off</span>`}</div>
      ${enrolled
        ? '<a href="student/learning.html" class="btn btn-success btn-lg w-100 mb-2"><i class="bi bi-play-fill me-1"></i>Continue learning</a>'
        : '<button class="btn btn-primary btn-lg w-100 mb-2" id="enrollBtn"><i class="bi bi-lightning-charge me-1"></i>Enroll now</button>'}
      <button class="btn btn-light w-100 mb-3" data-bookmark="${c.id}"><i class="bi ${LMS.bookmarks.has(c.id) ? 'bi-bookmark-fill' : 'bi-bookmark'}"></i> <span>Save for later</span></button>
      <h6 class="mb-2">This course includes</h6>
      <ul class="list-unstyled mb-3">
        <li><span><i class="bi bi-clock me-2"></i>Duration</span><span class="fw-semibold">${c.hours} hours</span></li>
        <li><span><i class="bi bi-play-btn me-2"></i>Lessons</span><span class="fw-semibold">${c.lessons}</span></li>
        <li><span><i class="bi bi-bar-chart me-2"></i>Level</span><span class="fw-semibold">${c.level}</span></li>
        <li><span><i class="bi bi-translate me-2"></i>Language</span><span class="fw-semibold">English, Somali subtitles</span></li>
        <li><span><i class="bi bi-patch-question me-2"></i>Quizzes</span><span class="fw-semibold">${curriculum.length * 2}</span></li>
        <li class="border-0"><span><i class="bi bi-award me-2"></i>Certificate</span><span class="fw-semibold">Yes</span></li>
      </ul>
      <div class="d-flex justify-content-center gap-2">
        <button class="btn btn-light btn-sm" id="shareBtn"><i class="bi bi-share me-1"></i>Share</button>
        <button class="btn btn-light btn-sm" id="giftBtn"><i class="bi bi-gift me-1"></i>Gift course</button>
      </div>
    </div>`;
  document.getElementById('enrollBtn')?.addEventListener('click', async (e) => {
    const ok = await LMS.ui.confirm({ title: 'Enroll in this course?', message: `You are enrolling in “${c.title}”${c.price ? ` for $${c.price}` : ' for free'}.`, confirmText: 'Confirm enrollment', variant: 'primary', icon: 'bi-mortarboard' });
    if (!ok) return;
    LMS.ui.loading(e.target.closest('button'), true, 'Enrolling...');
    setTimeout(() => {
      LMS.ui.toast('You are now enrolled. Redirecting to your first lesson…', 'success', 'Enrollment complete');
      setTimeout(() => { location.href = 'student/learning.html'; }, 1200);
    }, 900);
  });
  document.getElementById('shareBtn').addEventListener('click', () => {
    navigator.clipboard?.writeText(location.href);
    LMS.ui.toast('Course link copied to clipboard.', 'info', 'Link copied');
  });
  document.getElementById('giftBtn').addEventListener('click', () => LMS.ui.toast('Gifting will be available once payments are connected.', 'info', 'Coming soon'));

  // Related
  const related = LMS.data.courses.filter(x => x.id !== c.id && (x.category === c.category || x.instructor === c.instructor)).slice(0, 3);
  document.getElementById('relatedGrid').innerHTML = (related.length ? related : LMS.data.courses.filter(x => x.id !== c.id).slice(0, 3))
    .map(x => `<div class="col-md-6 col-lg-4">${LMS.ui.courseCard(x)}</div>`).join('');
});
