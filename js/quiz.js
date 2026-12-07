/* ==========================================================================
   EduNova LMS — Quiz engine
   Intro → questions (timer, navigator, flags) → results (score, review).
   Questions can later be loaded from the API: GET /quizzes/:id
   ========================================================================== */
const QUIZ = {
  title: 'CSS Layouts Quiz',
  timeLimit: 10 * 60, // seconds
  passMark: 70,
  questions: [
    { q: 'Which CSS property turns an element into a flex container?', options: ['position: flex', 'display: flex', 'flex: container', 'float: flex'], answer: 1,
      explain: '<code>display: flex</code> (or <code>inline-flex</code>) creates a flex container; its direct children become flex items.' },
    { q: 'In a row-direction flex container, which property aligns items along the main (horizontal) axis?', options: ['align-items', 'align-content', 'justify-content', 'text-align'], answer: 2,
      explain: '<code>justify-content</code> distributes items along the main axis; <code>align-items</code> works on the cross axis.' },
    { q: 'What does <code>flex-wrap: wrap</code> do?', options: ['Prevents items from shrinking', 'Allows items to move onto multiple lines', 'Reverses the order of items', 'Wraps text inside each item'], answer: 1,
      explain: 'By default flex items stay on one line. <code>wrap</code> lets them flow onto new lines when there is not enough space.' },
    { q: 'Which CSS Grid declaration creates three equal-width columns?', options: ['grid-template-columns: 3fr', 'grid-columns: 1 1 1', 'grid-template-columns: repeat(3, 1fr)', 'columns: 3'], answer: 2,
      explain: '<code>repeat(3, 1fr)</code> creates three tracks that each take one fraction of the available space.' },
    { q: 'What is the main difference between Flexbox and CSS Grid?', options: ['Flexbox is newer than Grid', 'Flexbox is one-dimensional, Grid is two-dimensional', 'Grid only works in Chrome', 'Flexbox cannot be responsive'], answer: 1,
      explain: 'Flexbox lays items out in one direction at a time; Grid controls rows and columns together.' },
    { q: 'Which media query targets screens 768px wide and smaller?', options: ['@media (min-width: 768px)', '@media (max-width: 768px)', '@media screen = 768px', '@media (width < 768)'], answer: 1,
      explain: '<code>max-width: 768px</code> applies when the viewport is at most 768px wide.' },
    { q: 'What does the shorthand <code>flex: 1</code> mean for a flex item?', options: ['The item is 1px wide', 'The item can grow and share remaining space equally', 'The item appears first', 'The item cannot shrink'], answer: 1,
      explain: '<code>flex: 1</code> sets <code>flex-grow: 1</code>, <code>flex-shrink: 1</code> and <code>flex-basis: 0%</code>, so items share free space equally.' },
    { q: 'Which unit is relative to the viewport width?', options: ['em', 'rem', 'vw', '%'], answer: 2,
      explain: '<code>1vw</code> equals 1% of the viewport width.' }
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const total = QUIZ.questions.length;
  let answers, flags, idx, remaining, timer, startedAt;

  $('infoQuestions').textContent = total;
  $('infoTime').textContent = `${QUIZ.timeLimit / 60} min`;

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const show = (id) => ['quizIntro', 'quizRun', 'quizResult'].forEach(s => $(s).classList.toggle('d-none', s !== id));

  function start() {
    answers = Array(total).fill(null);
    flags = Array(total).fill(false);
    idx = 0; remaining = QUIZ.timeLimit; startedAt = Date.now();
    show('quizRun');
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    tick(true);
    render();
  }

  function tick(initial) {
    if (initial !== true) remaining--;
    $('timerText').textContent = fmt(Math.max(remaining, 0));
    $('timer').classList.toggle('warning', remaining <= 60);
    if (remaining === 60) LMS.ui.toast('One minute remaining!', 'warning', 'Hurry up');
    if (remaining <= 0) { clearInterval(timer); LMS.ui.toast('Time is up — your quiz was submitted automatically.', 'warning', 'Time up'); finish(); }
  }

  function render() {
    const item = QUIZ.questions[idx];
    $('qCounter').textContent = `Question ${idx + 1} of ${total}`;
    $('questionText').innerHTML = `<span class="text-primary me-1">${idx + 1}.</span> ${item.q}`;
    $('options').innerHTML = item.options.map((o, i) => `
      <div class="answer-option ${answers[idx] === i ? 'selected' : ''}" role="radio" tabindex="0" aria-checked="${answers[idx] === i}" data-opt="${i}">
        <span class="letter">${'ABCD'[i]}</span><span>${o}</span>
      </div>`).join('');
    const answered = answers.filter(a => a !== null).length;
    $('quizProgress').querySelector('.progress-bar').style.width = (answered / total * 100) + '%';
    $('quizProgress').setAttribute('aria-valuenow', Math.round(answered / total * 100));
    $('prevQ').disabled = idx === 0;
    $('nextQ').innerHTML = idx === total - 1 ? 'Review &amp; submit<i class="bi bi-check2 ms-1"></i>' : 'Next<i class="bi bi-chevron-right ms-1"></i>';
    $('flagBtn').classList.toggle('btn-warning', flags[idx]);
    $('flagBtn').classList.toggle('btn-light', !flags[idx]);
    $('flagBtn').setAttribute('aria-pressed', flags[idx]);
    $('qNav').innerHTML = QUIZ.questions.map((_, i) =>
      `<button class="${answers[i] !== null ? 'answered' : ''} ${i === idx ? 'current' : ''} ${flags[i] ? 'flagged' : ''}" data-go="${i}" aria-label="Question ${i + 1}${answers[i] !== null ? ', answered' : ''}${flags[i] ? ', flagged' : ''}">${i + 1}</button>`).join('');
  }

  function select(i) { answers[idx] = i; render(); }

  $('options').addEventListener('click', (e) => { const o = e.target.closest('[data-opt]'); if (o) select(+o.dataset.opt); });
  $('options').addEventListener('keydown', (e) => {
    const o = e.target.closest('[data-opt]');
    if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(+o.dataset.opt); }
  });
  document.addEventListener('keydown', (e) => {
    if ($('quizRun').classList.contains('d-none') || e.target.matches('input, textarea')) return;
    const n = 'abcd'.indexOf(e.key.toLowerCase());
    if (n > -1 && n < QUIZ.questions[idx].options.length) select(n);
    if (e.key === 'ArrowRight' && idx < total - 1) { idx++; render(); }
    if (e.key === 'ArrowLeft' && idx > 0) { idx--; render(); }
  });
  $('qNav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { idx = +b.dataset.go; render(); } });
  $('prevQ').addEventListener('click', () => { if (idx > 0) { idx--; render(); } });
  $('nextQ').addEventListener('click', () => { if (idx < total - 1) { idx++; render(); } else submit(); });
  $('flagBtn').addEventListener('click', () => { flags[idx] = !flags[idx]; render(); });
  $('submitQuiz').addEventListener('click', submit);
  $('startQuiz').addEventListener('click', start);
  $('retakeQuiz').addEventListener('click', start);

  async function submit() {
    const unanswered = answers.filter(a => a === null).length;
    const ok = await LMS.ui.confirm({
      title: 'Submit your quiz?',
      message: unanswered ? `You have <strong>${unanswered}</strong> unanswered question${unanswered > 1 ? 's' : ''}. Unanswered questions are marked incorrect.` : 'You have answered all questions. You cannot change your answers after submitting.',
      confirmText: 'Submit quiz', variant: unanswered ? 'danger' : 'primary', icon: 'bi-send'
    });
    if (ok) finish();
  }

  function finish() {
    clearInterval(timer);
    const correct = answers.filter((a, i) => a === QUIZ.questions[i].answer).length;
    const pct = Math.round(correct / total * 100);
    const passed = pct >= QUIZ.passMark;
    show('quizResult');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Animate score ring
    const ring = $('scoreRing');
    ring.style.setProperty('--p', 0);
    let p = 0;
    const anim = setInterval(() => { p = Math.min(pct, p + 2); ring.style.setProperty('--p', p); $('scorePct').textContent = p + '%'; if (p >= pct) clearInterval(anim); }, 16);
    ring.style.background = `conic-gradient(${passed ? 'var(--el-success)' : 'var(--el-danger)'} calc(var(--p) * 1%), var(--el-surface-2) 0)`;

    $('resultTitle').textContent = passed ? 'Congratulations, you passed! 🎉' : 'Not quite — keep practising';
    $('resultText').innerHTML = passed
      ? `You scored <strong>${correct}/${total}</strong>. The passing score is ${QUIZ.passMark}%. Your result has been saved to your progress.`
      : `You scored <strong>${correct}/${total}</strong>. You need ${QUIZ.passMark}% to pass. Review the explanations below and try again.`;
    $('rCorrect').textContent = correct;
    $('rWrong').textContent = total - correct;
    $('rTime').textContent = fmt(Math.min(QUIZ.timeLimit, Math.round((Date.now() - startedAt) / 1000)));

    $('reviewList').innerHTML = QUIZ.questions.map((item, i) => {
      const a = answers[i], right = a === item.answer;
      return `<div class="review-item el-card">
        <div class="d-flex justify-content-between gap-3 mb-3"><strong>${i + 1}. ${item.q}</strong>
          ${right ? LMS.ui.status('Correct', 'success') : LMS.ui.status(a === null ? 'Unanswered' : 'Incorrect', 'danger')}</div>
        ${item.options.map((o, j) => `<div class="answer-option ${j === item.answer ? 'correct' : j === a ? 'wrong' : ''}" style="cursor:default">
          <span class="letter">${'ABCD'[j]}</span><span class="flex-grow-1">${o}</span>
          ${j === item.answer ? '<i class="bi bi-check-circle-fill text-success"></i>' : j === a ? '<i class="bi bi-x-circle-fill text-danger"></i>' : ''}</div>`).join('')}
        <div class="feedback-box small mt-2"><strong><i class="bi bi-lightbulb me-1"></i>Explanation:</strong> ${item.explain}</div>
      </div>`;
    }).join('');
    LMS.ui.toast(`Quiz submitted. You scored ${pct}%.`, passed ? 'success' : 'warning', 'Quiz complete');
  }
});
