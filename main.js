let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let searchQuery = '';
let sortMode = 'manual';
let draggedId = null;

const addForm = document.querySelector('#addForm');
const taskText = document.querySelector('#taskText');
const prioritySelect = document.querySelector('#priority');
const dueDate = document.querySelector('#dueDate');
const taskList = document.querySelector('#taskList');
const searchInput = document.querySelector('#searchInput');
const sortSelect = document.querySelector('#sortSelect');
const filtersBox = document.querySelector('.filters');
const counter = document.querySelector('#counter');
const clearDoneBtn = document.querySelector('#clearDone');
const bar = document.querySelector('#bar');
const progressBox = document.querySelector('.progress');
const progressLabel = document.querySelector('#progressLabel');
const clock = document.querySelector('#clock');
const greeting = document.querySelector('#greeting');
const quote = document.querySelector('#quote');
const themeBtn = document.querySelector('#themeBtn');

function save() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function isOverdue(task) {
  const today = new Date().toLocaleDateString('en-CA');
  return !task.done && task.date !== '' && task.date < today;
}

function getVisibleTasks() {
  let list = tasks.filter((t) => currentFilter === 'all' || (currentFilter === 'done') === t.done);
  list = list.filter((t) => t.text.toLowerCase().includes(searchQuery.toLowerCase()));

  const order = { high: 3, medium: 2, low: 1 };

  if (sortMode === 'date') {
    list.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  } else if (sortMode === 'priority') {
    list.sort((a, b) => order[b.priority] - order[a.priority]);
  } else if (sortMode === 'name') {
    list.sort((a, b) => a.text.localeCompare(b.text));
  }

  return list;
}

function createTaskItem(task) {
  const li = document.createElement('li');
  li.dataset.id = task.id;
  li.draggable = sortMode === 'manual';
  li.classList.add('priority-' + task.priority);
  if (task.done) li.classList.add('done');
  if (isOverdue(task)) li.classList.add('overdue');

  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'check';
  check.checked = task.done;
  check.setAttribute('aria-label', 'Mark task as done');

  const info = document.createElement('div');
  info.className = 'info';

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.text;
  info.append(text);

  if (task.date) {
    const meta = document.createElement('small');
    meta.className = 'meta';
    meta.textContent = '📅 ' + new Date(task.date + 'T00:00').toLocaleDateString();
    info.append(meta);
  }

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'edit';
  editBtn.textContent = '✎';
  editBtn.setAttribute('aria-label', 'Edit task');

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'delete';
  deleteBtn.textContent = '×';
  deleteBtn.setAttribute('aria-label', 'Delete task');

  li.append(check, info, editBtn, deleteBtn);
  return li;
}

function render() {
  taskList.innerHTML = '';
  const visible = getVisibleTasks();

  if (visible.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = tasks.length === 0 ? 'No tasks yet. Add your first one!' : 'No tasks match.';
    taskList.append(empty);
  } else {
    visible.forEach((task) => taskList.append(createTaskItem(task)));
  }

  updateStats();
}

function updateStats() {
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.done).length;
  const left = total - doneCount;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  counter.textContent = `${left} ${left === 1 ? 'task' : 'tasks'} left`;
  bar.style.width = pct + '%';
  progressLabel.textContent = pct + '% completed';
  progressBox.setAttribute('aria-valuenow', pct);
  clearDoneBtn.disabled = doneCount === 0;
}

function startEdit(li) {
  const id = Number(li.dataset.id);
  const task = tasks.find((t) => t.id === id);
  const span = li.querySelector('.task-text');
  if (!span) return;

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.value = task.text;
  editInput.className = 'edit-input';
  editInput.setAttribute('aria-label', 'Edit task text');

  span.replaceWith(editInput);
  editInput.focus();

  let finished = false;

  const finish = (saveIt) => {
    if (finished) return;
    finished = true;
    const newText = editInput.value.trim();
    if (saveIt && newText !== '') {
      task.text = newText;
      save();
    }
    render();
  };

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });
  editInput.addEventListener('blur', () => finish(true));
}

addForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const text = taskText.value.trim();
  if (text === '') return;

  tasks.push({
    id: Date.now(),
    text: text,
    done: false,
    priority: prioritySelect.value,
    date: dueDate.value
  });

  save();
  taskText.value = '';
  dueDate.value = '';
  taskText.focus();
  render();
});

taskList.addEventListener('change', (e) => {
  if (!e.target.classList.contains('check')) return;

  const id = Number(e.target.closest('li').dataset.id);
  const task = tasks.find((t) => t.id === id);
  task.done = !task.done;
  save();
  render();
});

taskList.addEventListener('click', (e) => {
  const li = e.target.closest('li');
  if (!li || !li.dataset.id) return;

  if (e.target.classList.contains('delete')) {
    const id = Number(li.dataset.id);
    tasks = tasks.filter((t) => t.id !== id);
    save();
    render();
  }

  if (e.target.classList.contains('edit')) {
    startEdit(li);
  }
});

taskList.addEventListener('dblclick', (e) => {
  if (!e.target.classList.contains('task-text')) return;
  startEdit(e.target.closest('li'));
});

filtersBox.addEventListener('click', (e) => {
  if (!e.target.classList.contains('filter')) return;

  currentFilter = e.target.dataset.filter;
  document.querySelectorAll('.filter').forEach((btn) => btn.classList.remove('active'));
  e.target.classList.add('active');
  render();
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.trim();
  render();
});

sortSelect.addEventListener('change', () => {
  sortMode = sortSelect.value;
  render();
});

clearDoneBtn.addEventListener('click', () => {
  if (!confirm('Delete all completed tasks?')) return;
  tasks = tasks.filter((t) => !t.done);
  save();
  render();
});

taskList.addEventListener('dragstart', (e) => {
  const li = e.target.closest('li');
  if (!li || !li.dataset.id) return;
  draggedId = Number(li.dataset.id);
  li.classList.add('dragging');
});

taskList.addEventListener('dragover', (e) => {
  e.preventDefault();
});

taskList.addEventListener('drop', (e) => {
  e.preventDefault();
  const li = e.target.closest('li');
  if (!li || !li.dataset.id || draggedId === null) return;

  const targetId = Number(li.dataset.id);
  if (targetId === draggedId) return;

  const from = tasks.findIndex((t) => t.id === draggedId);
  const to = tasks.findIndex((t) => t.id === targetId);
  const [moved] = tasks.splice(from, 1);
  tasks.splice(to, 0, moved);

  save();
  render();
});

taskList.addEventListener('dragend', () => {
  draggedId = null;
  render();
});

function updateClock() {
  const now = new Date();
  const hour = now.getHours();
  let word = 'Good evening';
  if (hour < 12) word = 'Good morning';
  else if (hour < 18) word = 'Good afternoon';

  clock.textContent = now.toLocaleTimeString();
  greeting.textContent = word + '!';
}

updateClock();
setInterval(updateClock, 1000);

async function loadQuote() {
  try {
    const res = await fetch('quotes.json');
    const data = await res.json();
    quote.textContent = data[Math.floor(Math.random() * data.length)];
  } catch (error) {
    quote.textContent = 'Small steps every day lead to big results.';
  }
}

loadQuote();

function applyTheme(isDark) {
  document.body.classList.toggle('dark', isDark);
  themeBtn.textContent = isDark ? '☀️' : '🌙';
}

themeBtn.addEventListener('click', () => {
  const isDark = !document.body.classList.contains('dark');
  applyTheme(isDark);
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

applyTheme(localStorage.getItem('theme') === 'dark');

render();