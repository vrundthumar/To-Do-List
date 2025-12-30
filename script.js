(function(){
  const LS_TASKS = 'todo.tasks.v1';
  const LS_THEME = 'todo.theme.v1';
  const LS_USER = 'todo.user.v1';
  let vantaEffect = null;

  const taskForm = document.getElementById('taskForm');
  const taskInput = document.getElementById('taskInput');
  const taskList = document.getElementById('taskList');
  const remaining = document.getElementById('remaining');
  const clearAll = document.getElementById('clearAll');
  const themeToggle = document.getElementById('themeToggle');
  const userBtn = document.getElementById('userBtn');
  const userDropdown = document.getElementById('userDropdown');
  const userNameEl = document.getElementById('userName');
  const userAvatarEl = document.getElementById('userAvatar');
  const logoutBtn = document.getElementById('logoutBtn');
  const loginModal = document.getElementById('loginModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const loginForm = document.getElementById('loginForm');
  const loginName = document.getElementById('loginName');
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const cancelLogin = document.getElementById('cancelLogin');

  let currentUser = null;
  let pendingTask = null;

  let tasks = [];

  function loadTasks(){
    try{
      const raw = localStorage.getItem(LS_TASKS);
      tasks = raw ? JSON.parse(raw) : [];
    }catch(e){ tasks = [] }
  }

  function saveTasks(){
    localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
  }

  // user persistence
  function loadUser(){
    try{ const raw = localStorage.getItem(LS_USER); currentUser = raw ? JSON.parse(raw) : null; }catch(e){ currentUser = null }
  }

  function saveUser(){ if(currentUser) localStorage.setItem(LS_USER, JSON.stringify(currentUser)); else localStorage.removeItem(LS_USER); }

  function clearUser(){ currentUser = null; saveUser(); updateUserUI(); }

  function updateUserUI(){
    if(!userBtn) return;
    if(currentUser){
      userNameEl.textContent = currentUser.name || 'User';
      // set <img> src inside avatar span (prefer actual image element)
      const img = userAvatarEl.querySelector('img');
      if(img){
        img.src = currentUser.avatar || 'assets/user.png';
        img.alt = currentUser.name ? `${currentUser.name} avatar` : 'User avatar';
      } else {
        // fallback to background-image if no img element
        userAvatarEl.style.backgroundImage = `url(${currentUser.avatar || 'assets/user.png'})`;
        userAvatarEl.textContent = '';
      }
      userBtn.setAttribute('aria-label', `User ${currentUser.name}`);
    } else {
      userNameEl.textContent = 'Guest';
      const imgG = userAvatarEl.querySelector('img');
      if(imgG) imgG.src = 'assets/user.png';
      else userAvatarEl.style.backgroundImage = `url(assets/user.png)`;
      userBtn.setAttribute('aria-label','Open user menu');
      if(userDropdown) userDropdown.setAttribute('aria-hidden','true');
    }
  }

  function createTaskElement(task){
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;

    const label = document.createElement('div');
    label.className = 'label';

    const cb = document.createElement('button');
    cb.className = 'checkbox' + (task.completed ? ' checked' : '');
    cb.setAttribute('aria-pressed', String(!!task.completed));
    cb.title = task.completed ? 'Mark as incomplete' : 'Mark as complete';
    cb.innerHTML = task.completed ? '✓' : '';
    cb.addEventListener('click', ()=> toggleComplete(task.id));

    const span = document.createElement('div');
    span.className = 'task-text' + (task.completed ? ' completed' : '');
    span.textContent = task.text;

    label.appendChild(cb);
    label.appendChild(span);

    const actions = document.createElement('div');

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'small-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.title = 'Delete task (only available after completion)';
    deleteBtn.disabled = !task.completed;
    deleteBtn.style.opacity = task.completed ? '1' : '0.45';
    deleteBtn.addEventListener('click', ()=> deleteTask(task.id));

    actions.appendChild(deleteBtn);
    li.appendChild(label);
    li.appendChild(actions);
    return li;
  }

  function render(){
    taskList.innerHTML = '';
    tasks.slice().reverse().forEach(t => taskList.appendChild(createTaskElement(t)));
    const remainingCount = tasks.filter(t=>!t.completed).length;
    remaining.textContent = remainingCount + (remainingCount===1? ' task remaining' : ' tasks remaining');
    saveTasks();
  }

  function addTask(text){
    const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2,6), text: text.trim(), completed:false };
    tasks.push(t);
    render();
  }

  function toggleComplete(id){
    const idx = tasks.findIndex(t=>t.id===id);
    if(idx===-1) return;
    tasks[idx].completed = !tasks[idx].completed;
    render();
  }

  function deleteTask(id){
    // allow delete only if completed
    const idx = tasks.findIndex(t=>t.id===id);
    if(idx===-1) return;
    if(!tasks[idx].completed) return;
    tasks.splice(idx,1);
    render();
  }

  taskForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const v = taskInput.value;
    if(!v.trim()) return;
    if(!currentUser){
      pendingTask = v.trim();
      showLoginModal();
      return;
    }
    addTask(v);
    taskInput.value = '';
    taskInput.focus();
  });

  clearAll.addEventListener('click', ()=>{
    if(!confirm('Clear all tasks?')) return;
    tasks = [];
    render();
  });

  // User/menu interactions
  if(userBtn){
    userBtn.addEventListener('click', (e)=>{
      const expanded = userBtn.getAttribute('aria-expanded') === 'true';
      userBtn.setAttribute('aria-expanded', String(!expanded));
      const hidden = userDropdown.getAttribute('aria-hidden') === 'true';
      userDropdown.setAttribute('aria-hidden', String(!hidden));
    });
  }

  if(logoutBtn){ logoutBtn.addEventListener('click', ()=>{ clearUser(); }); }

  // Login modal controls
  function showLoginModal(){
    if(!loginModal) return;
    loginModal.setAttribute('aria-hidden','false');
    loginName.value = '';
    if(loginEmail) loginEmail.value = '';
    if(loginPassword) loginPassword.value = '';
    setTimeout(()=> loginName.focus(), 80);
  }

  function hideLoginModal(){ if(!loginModal) return; loginModal.setAttribute('aria-hidden','true'); pendingTask = null; }

  if(cancelLogin) cancelLogin.addEventListener('click', ()=>{ hideLoginModal(); });
  if(modalBackdrop) modalBackdrop.addEventListener('click', ()=>{ hideLoginModal(); });

  if(loginForm) loginForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = loginName.value.trim();
    const email = loginEmail ? loginEmail.value.trim() : '';
    const pass = loginPassword ? loginPassword.value : '';
    if(!name || !email || !pass) return;
    // store basic user info (note: this is local-only demo storage)
    currentUser = { name: name, email: email, password: pass, avatar: '' };
    saveUser();
    updateUserUI();
    hideLoginModal();
    if(pendingTask){ addTask(pendingTask); taskInput.value = ''; pendingTask = null; }
  });

  // close dropdown or modal with Escape
  window.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape'){
      if(loginModal && loginModal.getAttribute('aria-hidden') === 'false') hideLoginModal();
      if(userDropdown) userDropdown.setAttribute('aria-hidden','true');
      if(userBtn) userBtn.setAttribute('aria-expanded','false');
    }
  });

  // click outside to close user dropdown
  document.addEventListener('click', (e)=>{
    if(userBtn && userDropdown && !userBtn.contains(e.target) && !userDropdown.contains(e.target)){
      userDropdown.setAttribute('aria-hidden','true');
      userBtn.setAttribute('aria-expanded','false');
    }
  });

  // Theme handling
  function loadTheme(){
    const t = localStorage.getItem(LS_THEME) || (window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
    applyTheme(t);
  }

  function applyTheme(name){
    if(name==='dark') document.documentElement.setAttribute('data-theme','dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(LS_THEME, name);
    themeToggle.textContent = name==='dark' ? '🌞' : '🌗';
  }

  themeToggle.addEventListener('click', ()=>{
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    updateVantaForTheme(next);
  });

  // Init
  loadTasks();
  loadTheme();
  loadUser();
  updateUserUI();
  render();
  // initialize Vanta according to loaded theme
  const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  updateVantaForTheme(currentTheme);

  // Vanta background initialization (requires three.js and vanta scripts loaded before this file)
  function initVanta(colorHex){
    try{
      if(vantaEffect && vantaEffect.destroy) vantaEffect.destroy();
      if(window.VANTA && window.VANTA.NET){
        vantaEffect = window.VANTA.NET({
          el: '#vanta-bg',
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.00,
          minWidth: 200.00,
          scale: 1.0,
          scaleMobile: 1.0,
          color: colorHex || 0x7c5cff,
          backgroundAlpha: 0,
          points: 12.00,
          maxDistance: 22.00,
          spacing: 16.00
        });
      }
    }catch(e){console.warn('Vanta init failed', e)}
  }

  function updateVantaForTheme(name){
    const color = name === 'dark' ? 0x7c5cff : 0x5fc3ff;
    initVanta(color);
  }

  // cleanup if page unloads
  window.addEventListener('beforeunload', ()=>{ if(vantaEffect && vantaEffect.destroy) vantaEffect.destroy(); });
})();