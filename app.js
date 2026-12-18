/* TOWER! — 오늘 뭐부터 할지 정해주는 대시보드
 * 우선순위 = 방치 일수 + 마감 보너스(D-14부터 하루마다 +1)
 * 데이터는 브라우저(localStorage)에 저장되고, 피그마 파일이 연결된 프로젝트는
 * /api/projects(Vercel 서버 함수)로 마지막 수정 시각을 받아 방치 일수를 자동으로 갱신한다.
 */

/* ───────── icons ───────── */
const ICONS = {
  search: '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>',
  dash: '<rect x="4" y="4" width="6" height="8" rx="1"/><rect x="4" y="16" width="6" height="4" rx="1"/><rect x="14" y="12" width="6" height="8" rx="1"/><rect x="14" y="4" width="6" height="4" rx="1"/>',
  folder: '<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2"/>',
  check: '<path d="M9 11l3 3l8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  chart: '<rect x="3" y="12" width="5" height="8" rx="1"/><rect x="9.5" y="7" width="5" height="13" rx="1"/><rect x="16" y="3" width="5" height="17" rx="1"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  refresh: '<path d="M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M17 7L7 17M8 7h9v9"/>',
  tick: '<path d="M6 12.5l4 4l8-9"/>',
  chevL: '<path d="M15 6l-6 6l6 6"/>',
  chevR: '<path d="M9 6l6 6l-6 6"/>',
  pen: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
};
const icon = (name, sw = 1.8) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (!el.firstChild) el.innerHTML = icon(el.dataset.icon, el.dataset.icon === 'tick' ? 2.2 : 1.8);
  });
}

/* ───────── dates ───────── */
const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const TODAY = startOfDay(new Date());
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const diffDays = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / DAY);
const WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
const mmdd = (d) => `${d.getMonth() + 1}.${d.getDate()}`;

/* ───────── state ───────── */
const STORE_KEY = 'tower-dashboard-v1';
function seed() {
  const t = TODAY;
  const worked = [-17, -16, -14, -13, -10, -9, -8, -6, -3, -2, 0].map((n) => iso(addDays(t, n)));
  return {
    projects: [
      { id: 'p1', name: '랩보이드 팀프로젝트', figmaUrl: '', due: iso(addDays(t, 3)), lastWorked: iso(addDays(t, -2)), archived: false },
      { id: 'p2', name: 'CAUDA', figmaUrl: '', due: '', lastWorked: iso(addDays(t, -9)), archived: false },
      { id: 'p3', name: '소비 습관 서비스', figmaUrl: '', due: '', lastWorked: iso(t), archived: false },
    ],
    todos: [
      { id: 't1', title: '리서치 인사이트 정리', projectId: 'p1', date: iso(t), done: false },
      { id: 't2', title: '팝업 공간 레퍼런스 수집', projectId: 'p2', date: iso(t), done: false },
      { id: 't3', title: 'Core Value 문장 다듬기', projectId: 'p3', date: iso(t), done: true },
    ],
    workLog: worked,
    lastSync: null,
  };
}
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage unavailable — fall back to seed */ }
  return seed();
}
let state = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

const ui = {
  viewMonth: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1),
  selectedDate: iso(TODAY),
  selectedProject: null,
};

/* ───────── priority logic ───────── */
const activeProjects = () => state.projects.filter((p) => !p.archived);
function scoreOf(p) {
  const idle = Math.max(0, diffDays(TODAY, fromIso(p.lastWorked)));
  let dday = null, bonus = 0;
  if (p.due) {
    dday = diffDays(fromIso(p.due), TODAY);
    if (dday <= 14) bonus = 14 - dday;
  }
  return { idle, dday, score: idle + bonus };
}
const ranked = () => activeProjects().map((p) => ({ ...p, ...scoreOf(p) })).sort((a, b) => b.score - a.score);
const projectById = (id) => state.projects.find((p) => p.id === id);

function markWorked(projectId) {
  const p = projectById(projectId);
  if (!p) return;
  p.lastWorked = iso(TODAY);
  if (!state.workLog.includes(iso(TODAY))) state.workLog.push(iso(TODAY));
}

/* ───────── priority cards (notched shape) ───────── */
const CARD_THEMES = [
  { top: '#b9c3ff', bottom: '#6e7bea', button: '#b9c3ff' },
  { top: '#b1dee8', bottom: '#4c9cbf', button: '#b1dee8' },
];
// card outline: rounded rect (r=26) with a top-right cut whose inner corner is
// concentric with the 80px button (radius 40 + 6 gap = 46)
function notchPath(W, H, R = 26, D = 80, GAP = 6) {
  const rc = D / 2 + GAP;
  const cx = W - D / 2, cy = D / 2;
  const x0 = cx - rc, y1 = cy + rc;
  return [
    `M ${R} 0`, `H ${x0 - R}`, `A ${R} ${R} 0 0 1 ${x0} ${R}`,
    `V ${cy}`, `A ${rc} ${rc} 0 0 0 ${cx} ${y1}`,
    `H ${W - R}`, `A ${R} ${R} 0 0 1 ${W} ${y1 + R}`,
    `V ${H - R}`, `A ${R} ${R} 0 0 1 ${W - R} ${H}`,
    `H ${R}`, `A ${R} ${R} 0 0 1 0 ${H - R}`,
    `V ${R}`, `A ${R} ${R} 0 0 1 ${R} 0`, 'Z',
  ].join(' ');
}
function drawCardBg(card, theme, idx) {
  const W = card.clientWidth, H = card.clientHeight;
  if (!W || !H) return;
  let svg = card.querySelector('svg.bg');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('bg');
    card.prepend(svg);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <defs><linearGradient id="g${idx}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${theme.top}"/><stop offset="1" stop-color="${theme.bottom}"/>
    </linearGradient></defs>
    <path d="${notchPath(W, H)}" fill="url(#g${idx})"/>`;
}

function renderPriority() {
  const list = ranked();
  ['priority1', 'priority2'].forEach((id, i) => {
    const card = document.getElementById(id);
    const p = list[i];
    const theme = CARD_THEMES[i];
    if (!p) {
      card.classList.add('empty');
      card.innerHTML = `<p class="p-label">${i === 0 ? '오늘의 1순위' : '2순위'}</p>
        <div class="p-value"><span class="p-unit">프로젝트를 추가하면 여기에 떠요</span></div><p class="p-meta">&nbsp;</p>`;
      drawCardBg(card, theme, i);
      return;
    }
    card.classList.remove('empty');
    const value = p.dday !== null
      ? `<span class="p-num">${p.dday >= 0 ? 'D-' + p.dday : 'D+' + Math.abs(p.dday)}</span>`
      : `<span class="p-num">${p.idle}</span><span class="p-unit">일째 방치 중</span>`;
    const dueText = p.dday !== null ? `마감 ${mmdd(fromIso(p.due))}` : '마감 없음';
    const workText = p.idle === 0 ? '오늘 작업' : `${p.idle}일 전 작업`;
    card.innerHTML = `
      <p class="p-label"></p>
      <div class="p-value">${value}</div>
      <p class="p-meta">${dueText} · ${workText}</p>
      <button class="p-open" type="button" style="background:${theme.button}" aria-label="피그마에서 열기">
        <span class="ico" data-icon="arrow"></span>
      </button>`;
    card.querySelector('.p-label').textContent = p.name;
    card.querySelector('.p-open').addEventListener('click', () => {
      if (p.figmaUrl) window.open(p.figmaUrl, '_blank', 'noopener');
      else openProjectDialog(p);
    });
    drawCardBg(card, theme, i);
  });
  paintIcons(document.querySelector('.row-priority'));
  const archived = state.projects.filter((p) => p.archived).length;
  document.getElementById('archiveCount').textContent = `끝난 프로젝트 ${archived}개`;
}

/* ───────── header + sidebar ───────── */
function renderHeader() {
  const withDue = ranked().filter((p) => p.dday !== null && p.dday >= 0).sort((a, b) => a.dday - b.dday);
  const neglected = ranked().filter((p) => p.idle >= 7).sort((a, b) => b.idle - a.idle);
  const el = document.getElementById('summary');
  if (withDue.length) el.textContent = withDue[0].dday === 0 ? `${withDue[0].name} 마감이 오늘이에요.` : `${withDue[0].name} 마감 ${withDue[0].dday}일 남았어요.`;
  else if (neglected.length) el.textContent = `${neglected[0].name}를 ${neglected[0].idle}일째 못 봤어요.`;
  else el.textContent = '오늘도 한 칸 전진해봐요.';
  document.getElementById('bellDot').classList.toggle('show', neglected.length > 0 || withDue.some((p) => p.dday <= 3));
}
function renderSidebar() {
  const active = activeProjects();
  document.getElementById('projectCount').textContent = active.length;
  const ul = document.getElementById('projectSublist');
  ul.innerHTML = '';
  active.forEach((p) => { const li = document.createElement('li'); li.textContent = p.name; ul.appendChild(li); });
  const sync = document.querySelector('#syncStatus span:last-child');
  if (state.lastSync) {
    const mins = Math.max(0, Math.round((Date.now() - state.lastSync) / 60000));
    sync.textContent = `마지막 동기화 · ${mins === 0 ? '방금 전' : mins + '분 전'}`;
  } else sync.textContent = '마지막 동기화 · 아직 없음';
}

/* ───────── todos ───────── */
function renderTodos() {
  const ul = document.getElementById('todoList');
  ul.innerHTML = '';
  const today = iso(TODAY);
  const items = state.todos.filter((t) => t.date === today)
    .sort((a, b) => Number(a.done) - Number(b.done));
  const top = ranked()[0];
  const firstOpen = items.find((t) => !t.done && top && t.projectId === top.id) || items.find((t) => !t.done);
  items.forEach((t) => {
    const p = projectById(t.projectId);
    const li = document.createElement('li');
    li.className = 'todo-item' + (t.done ? ' done' : '');
    const status = t.done ? ['완료', 'done'] : t === firstOpen ? ['1순위', 'first'] : ['진행 전', ''];
    li.innerHTML = `
      <button class="todo-check" type="button" aria-pressed="${t.done}" aria-label="완료 표시"><span class="ico" data-icon="tick"></span></button>
      <div class="todo-text"><span class="todo-title"></span><span class="todo-project"></span></div>
      <span class="status ${status[1]}">${status[0]}</span>`;
    li.querySelector('.todo-title').textContent = t.title;
    li.querySelector('.todo-project').textContent = p ? p.name : '프로젝트 없음';
    li.querySelector('.todo-check').addEventListener('click', () => {
      t.done = !t.done;
      if (t.done) markWorked(t.projectId); // 할 일을 끝내면 그 프로젝트를 오늘 작업한 것으로 기록
      save(); renderAll();
    });
    ul.appendChild(li);
  });
  if (items.length < 3) {
    const li = document.createElement('li');
    li.className = 'todo-empty';
    li.textContent = items.length ? '오른쪽에서 할 일을 더 추가할 수 있어요' : '오늘 할 일을 추가해보세요';
    ul.appendChild(li);
  }
  paintIcons(ul);
}

/* ───────── calendar ───────── */
function renderCalendar() {
  const m = ui.viewMonth;
  document.getElementById('monthLabel').textContent = `${m.getFullYear()}년 ${m.getMonth() + 1}월`;
  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday start
  const start = addDays(first, -offset);
  const daysInMonth = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const total = Math.ceil((offset + daysInMonth) / 7) * 7;
  const due = ranked().filter((p) => p.dday !== null && p.dday >= 0).sort((a, b) => a.dday - b.dday)[0];
  const bandEnd = due ? fromIso(due.due) : null;
  const worked = new Set(state.workLog);
  for (let i = 0; i < total; i++) {
    const d = addDays(start, i);
    const key = iso(d);
    const cell = document.createElement('div');
    const other = d.getMonth() !== m.getMonth();
    const cls = ['cell'];
    if (other) cls.push('other');
    else {
      if (d > TODAY) cls.push('future');
      if (bandEnd && d >= TODAY && d <= bandEnd) {
        cls.push('band');
        const dow = (d.getDay() + 6) % 7;
        if (diffDays(d, TODAY) === 0 || dow === 0) cls.push('band-start');
        if (diffDays(d, bandEnd) === 0 || dow === 6) cls.push('band-end');
      }
      if (diffDays(d, TODAY) === 0 || (bandEnd && diffDays(d, bandEnd) === 0)) cls.push('end');
      if (key === ui.selectedDate) cls.push('selected');
    }
    cell.className = cls.join(' ');
    cell.innerHTML = `<span class="date">${d.getDate()}${!other && worked.has(key) ? '<i class="worked"></i>' : ''}</span>`;
    if (!other) {
      const label = bandEnd && diffDays(d, bandEnd) === 0 ? ` · ${due.name} 마감` : '';
      cell.querySelector('.date').title = `${mmdd(d)}${label}`;
      cell.querySelector('.date').addEventListener('click', () => { ui.selectedDate = key; renderCalendar(); renderForm(); });
    }
    grid.appendChild(cell);
  }
}

/* ───────── add-todo form ───────── */
function renderForm() {
  const chips = document.getElementById('projectChips');
  chips.innerHTML = '';
  const list = ranked();
  if (!ui.selectedProject || !projectById(ui.selectedProject)) ui.selectedProject = list[0] ? list[0].id : null;
  list.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (p.id === ui.selectedProject ? ' on' : '');
    b.innerHTML = '<span class="ico" data-icon="tick"></span><span></span>';
    b.lastChild.textContent = p.name;
    b.addEventListener('click', () => { ui.selectedProject = p.id; renderForm(); });
    chips.appendChild(b);
  });
  paintIcons(chips);
  const d = fromIso(ui.selectedDate);
  const rel = diffDays(d, TODAY);
  const relText = rel === 0 ? '오늘' : rel === 1 ? '내일' : rel > 0 ? `${rel}일 뒤` : `${-rel}일 전`;
  document.getElementById('selectedDateLabel').innerHTML = `${mmdd(d)} (${WEEK_KO[d.getDay()]}) <em>${relText}</em>`;
}
function showError(el, msg) { el.textContent = msg; el.hidden = !msg; }

document.getElementById('addTodoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('taskInput');
  const err = document.getElementById('formError');
  const title = input.value.trim();
  if (!title) { showError(err, '할 일을 적어주세요'); input.focus(); return; }
  if (!ui.selectedProject) { showError(err, '프로젝트를 먼저 추가해주세요'); return; }
  state.todos.push({ id: 't' + Date.now(), title, projectId: ui.selectedProject, date: ui.selectedDate, done: false });
  input.value = '';
  showError(err, '');
  save(); renderAll();
});
document.getElementById('taskInput').addEventListener('input', () => showError(document.getElementById('formError'), ''));

/* ───────── project dialog ───────── */
const dialog = document.getElementById('projectDialog');
let editing = null;
function openProjectDialog(p = null) {
  editing = p;
  document.querySelector('#projectDialog .form-title').textContent = p ? '프로젝트 수정' : '새 프로젝트';
  document.getElementById('saveProject').textContent = p ? '저장하기' : '추가하기';
  document.getElementById('pName').value = p ? p.name : '';
  document.getElementById('pUrl').value = p ? p.figmaUrl : '';
  document.getElementById('pDue').value = p ? p.due : '';
  showError(document.getElementById('projectError'), '');
  if (typeof dialog.showModal === 'function') dialog.showModal();
}
document.getElementById('newProjectCard').addEventListener('click', () => openProjectDialog());
document.getElementById('cancelProject').addEventListener('click', () => dialog.close());
document.getElementById('projectForm').addEventListener('submit', (e) => {
  const name = document.getElementById('pName').value.trim();
  const url = document.getElementById('pUrl').value.trim();
  const due = document.getElementById('pDue').value;
  const err = document.getElementById('projectError');
  if (!name) { e.preventDefault(); showError(err, '이름을 입력해주세요'); return; }
  if (url && !figmaKey(url)) { e.preventDefault(); showError(err, '피그마 파일 링크가 아니에요'); return; }
  if (editing) Object.assign(editing, { name, figmaUrl: url, due });
  else state.projects.push({ id: 'p' + Date.now(), name, figmaUrl: url, due, lastWorked: iso(TODAY), archived: false });
  save(); renderAll(); syncFigma();
});

/* ───────── Figma sync (via Vercel serverless function) ───────── */
function figmaKey(url) {
  const m = /figma\.com\/(?:design|file)\/([0-9a-zA-Z]{22,128})/.exec(url || '');
  return m ? m[1] : null;
}
async function syncFigma() {
  const tag = document.getElementById('connectTag');
  const linked = activeProjects().filter((p) => figmaKey(p.figmaUrl));
  if (!linked.length) { tag.textContent = '파일 연결 전'; tag.classList.remove('on'); return; }
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: linked.map((p) => figmaKey(p.figmaUrl)) }),
    });
    if (!res.ok) throw new Error('sync failed');
    const data = await res.json(); // { files: { [key]: { lastTouched } } }
    linked.forEach((p) => {
      const f = data.files && data.files[figmaKey(p.figmaUrl)];
      if (f && f.lastTouched) {
        const touched = iso(startOfDay(new Date(f.lastTouched)));
        if (touched > p.lastWorked) p.lastWorked = touched;
        if (!state.workLog.includes(touched)) state.workLog.push(touched);
      }
    });
    state.lastSync = Date.now();
    tag.textContent = '연결됨'; tag.classList.add('on');
    save(); renderAll();
  } catch (e) {
    tag.textContent = '연결 안 됨'; tag.classList.remove('on');
  }
}
document.getElementById('syncBtn').addEventListener('click', syncFigma);

/* ───────── nav ───────── */
document.getElementById('prevMonth').addEventListener('click', () => { ui.viewMonth = new Date(ui.viewMonth.getFullYear(), ui.viewMonth.getMonth() - 1, 1); renderCalendar(); });
document.getElementById('nextMonth').addEventListener('click', () => { ui.viewMonth = new Date(ui.viewMonth.getFullYear(), ui.viewMonth.getMonth() + 1, 1); renderCalendar(); });
document.getElementById('toToday').addEventListener('click', () => { ui.viewMonth = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1); ui.selectedDate = iso(TODAY); renderCalendar(); renderForm(); });

/* ───────── boot ───────── */
function renderAll() { renderHeader(); renderSidebar(); renderPriority(); renderTodos(); renderCalendar(); renderForm(); }
paintIcons();
renderAll();
new ResizeObserver(() => renderPriority()).observe(document.querySelector('.row-priority'));
syncFigma();
