/* Learning interface: curriculum navigation, simulated player, notes, Q&A */
document.addEventListener('DOMContentLoaded', () => {
  const modules = JSON.parse(JSON.stringify(LMS.data.curriculum));
  const saved = JSON.parse(localStorage.getItem('el-done') || 'null');
  const flat = [];
  modules.forEach((m, mi) => m.lessons.forEach((l, li) => {
    if (saved) l.done = saved.includes(`${mi}-${li}`);
    flat.push({ ...l, mi, li, ref: l });
  }));
  let current = Math.max(0, flat.findIndex(l => l.current));
  const typeIcon = { video: 'bi-play-circle', reading: 'bi-file-text', quiz: 'bi-patch-question', assignment: 'bi-clipboard-check' };

  const nav = document.getElementById('curriculumNav');
  const persist = () => localStorage.setItem('el-done', JSON.stringify(flat.filter(l => l.ref.done).map(l => `${l.mi}-${l.li}`)));

  function renderNav() {
    nav.innerHTML = modules.map((m, mi) => {
      const done = m.lessons.filter(l => l.done).length;
      const open = flat[current].mi === mi;
      return `<div class="module-block">
        <button class="module-toggle ${open ? '' : 'collapsed'}" data-bs-toggle="collapse" data-bs-target="#lm${mi}" aria-expanded="${open}">
          <span><span class="module-title">Module ${mi + 1}: ${m.title}</span><small>${done}/${m.lessons.length} completed</small></span>
          <i class="bi bi-chevron-down"></i>
        </button>
        <div class="collapse ${open ? 'show' : ''}" id="lm${mi}">
          ${m.lessons.map((l, li) => {
            const idx = flat.findIndex(f => f.mi === mi && f.li === li);
            return `<div class="lesson-link ${l.done ? 'done' : ''} ${idx === current ? 'active' : ''}" data-idx="${idx}" role="button" tabindex="0" aria-current="${idx === current}">
              <i class="bi ${l.done ? 'bi-check-circle-fill' : typeIcon[l.type]} ls-icon"></i>
              <span>${l.title}</span><span class="dur">${l.dur}</span></div>`;
          }).join('')}
        </div></div>`;
    }).join('');
    const total = flat.length, done = flat.filter(l => l.ref.done).length, pct = Math.round(done / total * 100);
    document.getElementById('progressText').textContent = `${done} of ${total} lessons`;
    document.getElementById('progressPct').textContent = pct + '%';
    const bar = document.getElementById('courseProgressBar');
    bar.setAttribute('aria-valuenow', pct);
    bar.querySelector('.progress-bar').style.width = pct + '%';
  }

  // ---- Simulated video player -------------------------------------------
  const toSec = (d) => { const m = /^(\d+):(\d+)$/.exec(d); return m ? +m[1] * 60 + +m[2] : 600; };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let pos = 0, duration = 0, timer = null;
  const fill = document.querySelector('#videoProgress .fill');
  const updateTime = () => {
    document.getElementById('timeLabel').textContent = `${fmt(pos)} / ${fmt(duration)}`;
    document.getElementById('noteTime').textContent = fmt(pos);
    fill.style.width = (pos / duration * 100) + '%';
    document.getElementById('videoProgress').setAttribute('aria-valuenow', Math.round(pos / duration * 100));
  };
  const setPlaying = (on) => {
    clearInterval(timer);
    document.querySelector('#ctrlPlay i').className = on ? 'bi bi-pause-fill' : 'bi bi-play-fill';
    document.getElementById('playBtn').innerHTML = `<i class="bi ${on ? 'bi-pause-fill' : 'bi-play-fill'}"></i>`;
    document.getElementById('videoCaption').textContent = on ? 'Playing (simulated video)…' : 'Paused';
    if (on) timer = setInterval(() => {
      pos = Math.min(duration, pos + Number(document.getElementById('speed').value));
      updateTime();
      if (pos >= duration) { setPlaying(false); complete(true); }
    }, 200);
  };
  const playing = () => timer !== null && document.querySelector('#ctrlPlay i').classList.contains('bi-pause-fill');
  ['playBtn', 'ctrlPlay'].forEach(id => document.getElementById(id).addEventListener('click', () => setPlaying(!playing())));
  document.getElementById('ctrlBack').addEventListener('click', () => { pos = Math.max(0, pos - 10); updateTime(); });
  document.getElementById('videoProgress').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    pos = Math.round((e.clientX - r.left) / r.width * duration); updateTime();
  });
  document.getElementById('ctrlCc').addEventListener('click', () => LMS.ui.toast('Captions: English and Somali subtitles will be loaded from the server.', 'info', 'Captions'));
  document.getElementById('ctrlFull').addEventListener('click', () => {
    const p = document.getElementById('player');
    document.fullscreenElement ? document.exitFullscreen() : p.requestFullscreen?.();
  });

  // ---- Lesson loading ------------------------------------------------------
  function load(idx) {
    current = Math.max(0, Math.min(flat.length - 1, idx));
    const l = flat[current];
    setPlaying(false);
    duration = toSec(l.dur); pos = 0;
    document.getElementById('lessonTitle').textContent = l.title;
    document.getElementById('bcLesson').textContent = l.title;
    document.getElementById('moduleLabel').textContent = `Module ${l.mi + 1} · Lesson ${l.li + 1} · ${l.type[0].toUpperCase() + l.type.slice(1)}`;
    document.getElementById('videoCaption').textContent = l.type === 'video' ? 'Click to play lesson' : `This is a ${l.type} lesson — open the Overview tab below`;
    document.getElementById('prevLesson').disabled = current === 0;
    const next = document.getElementById('nextLesson');
    next.disabled = current === flat.length - 1;
    const mc = document.getElementById('markComplete');
    mc.innerHTML = l.ref.done ? '<i class="bi bi-check2-all me-1"></i>Completed' : '<i class="bi bi-check2-circle me-1"></i>Mark as complete';
    mc.classList.toggle('btn-success', !l.ref.done);
    mc.classList.toggle('btn-light', l.ref.done);
    updateTime(); renderNav(); renderNotes(); updateBookmark();
    if (l.type === 'quiz') LMS.ui.toast('This lesson is a quiz. Use “Take module quiz” to start it.', 'info', 'Quiz lesson');
  }

  function complete(auto = false) {
    const l = flat[current];
    if (l.ref.done) return;
    l.ref.done = true; persist(); load(current);
    LMS.ui.toast(auto ? 'Video finished — lesson marked as complete.' : 'Lesson marked as complete. Great work!', 'success', 'Progress saved');
  }

  nav.addEventListener('click', (e) => { const el = e.target.closest('[data-idx]'); if (el) load(+el.dataset.idx); });
  nav.addEventListener('keydown', (e) => { const el = e.target.closest('[data-idx]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); load(+el.dataset.idx); } });
  document.getElementById('prevLesson').addEventListener('click', () => load(current - 1));
  document.getElementById('nextLesson').addEventListener('click', () => load(current + 1));
  document.getElementById('markComplete').addEventListener('click', () => complete());
  document.querySelectorAll('[data-download]').forEach(b => b.addEventListener('click', () => LMS.ui.toast(`“${b.dataset.download}” will download from the server.`, 'info', 'Download')));

  // ---- Bookmark lesson -----------------------------------------------------
  const bmKey = 'el-lesson-bookmarks';
  const bms = () => JSON.parse(localStorage.getItem(bmKey) || '[]');
  function updateBookmark() {
    const on = bms().includes(flat[current].title);
    const b = document.getElementById('lessonBookmark');
    b.querySelector('i').className = on ? 'bi bi-bookmark-fill text-primary' : 'bi bi-bookmark';
    b.setAttribute('aria-pressed', on);
  }
  document.getElementById('lessonBookmark').addEventListener('click', () => {
    const list = bms(), t = flat[current].title, i = list.indexOf(t);
    i > -1 ? list.splice(i, 1) : list.push(t);
    localStorage.setItem(bmKey, JSON.stringify(list));
    updateBookmark();
    LMS.ui.toast(i > -1 ? 'Lesson removed from bookmarks.' : 'Lesson bookmarked. Find it under Bookmarks.', i > -1 ? 'info' : 'success', 'Bookmarks');
  });

  // ---- Notes (saved per lesson in localStorage) ---------------------------
  const notesKey = 'el-notes';
  const allNotes = () => JSON.parse(localStorage.getItem(notesKey) || '{"Flexbox Layouts in Practice":[{"t":"3:12","text":"justify-content = main axis, align-items = cross axis."},{"t":"9:40","text":"Use flex: 1 to make items share remaining space equally."}]}');
  function renderNotes() {
    const notes = allNotes()[flat[current].title] || [];
    document.getElementById('noteCount').textContent = notes.length;
    document.getElementById('noteList').innerHTML = notes.length ? notes.map((n, i) => `
      <div class="note-item d-flex gap-2"><div class="flex-grow-1"><span class="ts"><i class="bi bi-clock me-1"></i>${n.t}</span><div>${LMS.esc(n.text)}</div></div>
      <button class="btn btn-link btn-sm text-muted p-0" data-del-note="${i}" aria-label="Delete note"><i class="bi bi-trash"></i></button></div>`).join('')
      : LMS.ui.empty({ icon: 'bi-journal-text', title: 'No notes yet', text: 'Notes you take while watching appear here, linked to the video time.' });
  }
  document.getElementById('noteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const ta = document.getElementById('noteText');
    if (!ta.value.trim()) return;
    const all = allNotes(), key = flat[current].title;
    (all[key] = all[key] || []).push({ t: fmt(pos), text: ta.value.trim() });
    localStorage.setItem(notesKey, JSON.stringify(all));
    ta.value = ''; renderNotes();
    LMS.ui.toast('Note saved.', 'success');
  });
  document.getElementById('noteList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del-note]'); if (!b) return;
    if (!await LMS.ui.confirm({ title: 'Delete this note?', message: 'This note will be permanently removed.', confirmText: 'Delete' })) return;
    const all = allNotes(); all[flat[current].title].splice(+b.dataset.delNote, 1);
    localStorage.setItem(notesKey, JSON.stringify(all)); renderNotes();
  });

  // ---- Q&A ---------------------------------------------------------------------
  const qa = [
    { name: 'Fartun Mohamud', time: '2 days ago', text: 'What is the difference between align-items and align-content?', likes: 12,
      reply: { name: 'Dr. Amina Yusuf', text: 'align-items aligns items within a single line; align-content distributes space between multiple lines when flex-wrap is on.' } },
    { name: 'Bashir Nur', time: '5 days ago', text: 'Is Flexbox or Grid better for a full page layout?', likes: 8, reply: null },
    { name: 'Layla Ibrahim', time: '1 week ago', text: 'The starter files link is great — thank you!', likes: 4, reply: null }
  ];
  function renderQa() {
    document.getElementById('qaCount').textContent = qa.length;
    document.getElementById('qaList').innerHTML = qa.map((q, i) => `
      <div class="qa-item">${LMS.ui.avatar(q.name, 'sm')}
        <div class="flex-grow-1">
          <div class="small"><strong>${LMS.esc(q.name)}</strong> <span class="text-muted">· ${q.time}</span></div>
          <p class="mb-2">${LMS.esc(q.text)}</p>
          <div class="d-flex gap-3 small"><button class="btn btn-link btn-sm p-0 text-muted" data-like="${i}"><i class="bi bi-hand-thumbs-up me-1"></i>${q.likes}</button><span class="text-muted"><i class="bi bi-chat me-1"></i>${q.reply ? 1 : 0} reply</span></div>
          ${q.reply ? `<div class="d-flex gap-2 mt-3 p-3 rounded-3 bg-soft">${LMS.ui.avatar(q.reply.name, 'sm', '#2563EB')}<div><div class="small"><strong>${q.reply.name}</strong> <span class="badge-soft level-beginner ms-1">Instructor</span></div><div class="small">${q.reply.text}</div></div></div>` : ''}
        </div></div>`).join('');
  }
  document.getElementById('qaList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-like]'); if (!b) return;
    qa[+b.dataset.like].likes++; renderQa();
  });
  document.getElementById('qaForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const ta = document.getElementById('qaText');
    if (!ta.value.trim()) return;
    qa.unshift({ name: 'Abdirahman Ali', time: 'Just now', text: ta.value.trim(), likes: 0, reply: null });
    ta.value = ''; renderQa();
    LMS.ui.toast('Your question was posted. The instructor will be notified.', 'success', 'Question posted');
  });

  renderQa();
  load(current);
});
