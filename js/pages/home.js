/* Home page: categories, featured courses, instructors, testimonials, counters */
document.addEventListener('DOMContentLoaded', () => {
  const D = LMS.data;

  // Categories
  document.getElementById('categoryGrid').innerHTML = D.categories.map(c => `
    <div class="col-6 col-md-4 col-lg-3 reveal">
      <a href="courses.html?category=${c.id}" class="el-card hoverable category-card h-100">
        <span class="icon-box tone-primary"><i class="bi ${c.icon}"></i></span>
        <div><h6>${c.name}</h6><span class="small text-muted">${c.courses} courses</span></div>
      </a>
    </div>`).join('');

  // Featured courses (with loading skeleton + tab filter)
  const grid = document.getElementById('featuredGrid');
  let all = [];
  const render = (filter) => {
    const list = all.filter(c => filter === 'all' ? c.featured : c.category === filter).slice(0, 4);
    grid.innerHTML = list.length ? list.map(c => `<div class="col-md-6 col-lg-3">${LMS.ui.courseCard(c)}</div>`).join('')
      : `<div class="col-12">${LMS.ui.empty({ icon: 'bi-journal-x', title: 'No courses yet', text: 'New courses in this category are coming soon.' })}</div>`;
  };
  grid.innerHTML = LMS.ui.skeletonCards(4, 'col-md-6 col-lg-3');
  LMS.api.getCourses().then(courses => { all = courses; render('all'); });
  document.getElementById('featuredTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    document.querySelectorAll('#featuredTabs .nav-link').forEach(b => b.classList.toggle('active', b === btn));
    render(btn.dataset.filter);
  });

  // Instructors
  document.getElementById('instructorGrid').innerHTML = D.instructors.slice(0, 4).map(i => `
    <div class="col-sm-6 col-lg-3 reveal">
      <div class="el-card hoverable instructor-card h-100">
        ${LMS.ui.avatar(i.name, 'xl', i.color)}
        <h5 class="mb-1 fs-6">${i.name}</h5>
        <p class="small text-muted mb-3">${i.title}</p>
        <div class="d-flex justify-content-center gap-3 small">
          <span><i class="bi bi-star-fill text-warning me-1"></i>${i.rating}</span>
          <span class="text-muted"><i class="bi bi-people me-1"></i>${LMS.fmtK(i.students)}</span>
          <span class="text-muted"><i class="bi bi-play-circle me-1"></i>${i.courses}</span>
        </div>
      </div>
    </div>`).join('');

  // Testimonials
  document.getElementById('testimonialGrid').innerHTML = D.testimonials.map(t => `
    <div class="col-md-6 col-lg-4 reveal">
      <figure class="el-card testimonial-card m-0">
        <div class="d-flex justify-content-between mb-3"><i class="bi bi-quote quote-icon"></i>${LMS.ui.stars(t.rating)}</div>
        <blockquote class="mb-4">“${t.text}”</blockquote>
        <figcaption class="d-flex align-items-center gap-3">
          ${LMS.ui.avatar(t.name)}
          <div><div class="fw-semibold">${t.name}</div><div class="small text-muted">${t.role}</div></div>
        </figcaption>
      </figure>
    </div>`).join('');

  LMS.initReveal();

  // Animated counters
  const counters = document.querySelectorAll('[data-count]');
  const animate = (el) => {
    const target = +el.dataset.count, suffix = el.dataset.suffix || '', start = performance.now(), dur = 1400;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = LMS.fmt(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => entries.forEach(en => { if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); } }), { threshold: .5 });
  counters.forEach(c => io.observe(c));
});
