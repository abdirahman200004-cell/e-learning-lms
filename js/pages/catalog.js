/* Course catalog: search, filters, sorting, pagination, skeleton & empty states */
document.addEventListener('DOMContentLoaded', () => {
  const PAGE_SIZE = 6;
  const grid = document.getElementById('courseGrid');
  const countEl = document.getElementById('resultCount');
  const pager = document.getElementById('pagination');
  const search = document.getElementById('searchInput');
  const sort = document.getElementById('sortSelect');
  const chips = document.getElementById('activeFilters');
  let courses = [];
  let page = 1;

  // Build category checkboxes with counts
  document.getElementById('categoryFilters').innerHTML = LMS.data.categories.map(c => {
    const n = LMS.data.courses.filter(x => x.category === c.id).length;
    return `<div class="form-check"><input class="form-check-input" type="checkbox" name="category" value="${c.id}" id="cat-${c.id}">
      <label class="form-check-label" for="cat-${c.id}"><span>${c.name}</span><span class="count">${n}</span></label></div>`;
  }).join('');

  // Pre-fill from URL (?q=...&category=...)
  if (LMS.qs('q')) search.value = LMS.qs('q');
  if (LMS.qs('category')) { const cb = document.getElementById('cat-' + LMS.qs('category')); if (cb) cb.checked = true; }

  const checked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);

  function filtered() {
    const q = search.value.trim().toLowerCase();
    const cats = checked('category'), levels = checked('level');
    const price = checked('price')[0], rating = +checked('rating')[0];
    let list = courses.filter(c => {
      const inst = LMS.getInstructor(c.instructor).name.toLowerCase();
      return (!q || c.title.toLowerCase().includes(q) || inst.includes(q) || LMS.getCategory(c.category).name.toLowerCase().includes(q))
        && (!cats.length || cats.includes(c.category))
        && (!levels.length || levels.includes(c.level))
        && (price === 'all' || (price === 'free' ? c.price === 0 : c.price > 0))
        && c.rating >= rating;
    });
    const sorters = {
      popular: (a, b) => b.students - a.students,
      rating: (a, b) => b.rating - a.rating,
      newest: (a, b) => b.updated.localeCompare(a.updated),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price
    };
    return list.sort(sorters[sort.value]);
  }

  function renderChips() {
    const items = [];
    if (search.value.trim()) items.push({ label: `“${LMS.esc(search.value.trim())}”`, clear: () => { search.value = ''; } });
    checked('category').forEach(id => items.push({ label: LMS.getCategory(id).name, clear: () => { document.getElementById('cat-' + id).checked = false; } }));
    checked('level').forEach(l => items.push({ label: l, clear: () => { document.querySelector(`input[name="level"][value="${l}"]`).checked = false; } }));
    const p = checked('price')[0]; if (p !== 'all') items.push({ label: p === 'free' ? 'Free' : 'Paid', clear: () => { document.getElementById('pr-all').checked = true; } });
    const r = checked('rating')[0]; if (r !== '0') items.push({ label: `${r}+ stars`, clear: () => { document.getElementById('rt-0').checked = true; } });
    chips.innerHTML = items.map((it, i) => `<span class="active-filter">${it.label}<button data-chip="${i}" aria-label="Remove filter"><i class="bi bi-x"></i></button></span>`).join('');
    chips.onclick = (e) => { const b = e.target.closest('[data-chip]'); if (!b) return; items[+b.dataset.chip].clear(); page = 1; render(); };
  }

  function render() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    page = Math.min(page, pages);
    const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    countEl.innerHTML = `Showing <strong class="text-body">${list.length}</strong> course${list.length === 1 ? '' : 's'}`;
    grid.innerHTML = slice.length
      ? slice.map(c => `<div class="col-md-6 col-xl-4">${LMS.ui.courseCard(c)}</div>`).join('')
      : `<div class="col-12"><div class="el-card">${LMS.ui.empty({ icon: 'bi-search', title: 'No courses found', text: 'We couldn’t find courses matching your filters. Try removing some filters or searching for something else.', action: '<button class="btn btn-primary" id="emptyClear">Clear all filters</button>' })}</div></div>`;
    document.getElementById('emptyClear')?.addEventListener('click', clearAll);
    pager.innerHTML = pages <= 1 ? '' :
      `<li class="page-item ${page === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${page - 1}" aria-label="Previous"><i class="bi bi-chevron-left"></i></a></li>` +
      Array.from({ length: pages }, (_, i) => `<li class="page-item ${page === i + 1 ? 'active' : ''}"><a class="page-link" href="#" data-p="${i + 1}">${i + 1}</a></li>`).join('') +
      `<li class="page-item ${page === pages ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${page + 1}" aria-label="Next"><i class="bi bi-chevron-right"></i></a></li>`;
    renderChips();
  }

  function clearAll() {
    search.value = '';
    document.querySelectorAll('input[name="category"], input[name="level"]').forEach(i => { i.checked = false; });
    document.getElementById('pr-all').checked = true;
    document.getElementById('rt-0').checked = true;
    page = 1; render();
  }

  pager.addEventListener('click', (e) => {
    const a = e.target.closest('[data-p]'); if (!a) return;
    e.preventDefault(); page = +a.dataset.p; render();
    window.scrollTo({ top: document.querySelector('main').offsetTop - 80, behavior: 'smooth' });
  });
  document.getElementById('clearFilters').addEventListener('click', clearAll);
  document.getElementById('filterPanel').addEventListener('change', () => { page = 1; render(); });
  sort.addEventListener('change', render);
  let t; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { page = 1; render(); }, 200); });

  // Load with skeleton; show error state if the request fails
  const load = () => {
    grid.innerHTML = LMS.ui.skeletonCards(6);
    LMS.api.getCourses()
      .then(data => { courses = [...data]; render(); })
      .catch(() => { grid.innerHTML = `<div class="col-12"><div class="el-card">${LMS.ui.error(load)}</div></div>`; });
  };
  load();
});
