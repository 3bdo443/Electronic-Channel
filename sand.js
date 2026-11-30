/* ═══════════════════════════════════════════════════════════════
   ⚠️ إعدادات JSONBin.io — عدّل هذه القيم بعد إنشاء Bin
   ═══════════════════════════════════════════════════════════════ */
const JSONBIN_CONFIG = {
  BIN_ID: '6b0df5179ae09061bb8d34ad',
  MASTER_KEY: '$2a$10$zF1YIBfhGL61Lzwlxn1n.OYegmFgbOP/9C8Up955ryA0m.5AYSgbS',
  API_URL: 'https://api.jsonbin.io/v3/b'
};

const EINSTEIN_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none">
  <circle cx="32" cy="32" r="30" stroke="url(#eg)" stroke-width="2"/>
  <defs>
    <linearGradient id="eg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8ec5fb"/>
      <stop offset="50%" stop-color="#00e5ff"/>
      <stop offset="100%" stop-color="#3b9eff"/>
    </linearGradient>
  </defs>
  <path d="M18 26 C16 18 22 12 32 12 C42 12 48 18 46 26 C48 22 50 24 50 28 C50 32 48 34 46 34 C47 30 46 28 44 28 C44 32 42 34 38 34 C36 36 32 36 32 36 C32 36 28 36 26 34 C22 34 20 32 20 28 C18 28 17 30 18 34 C16 34 14 32 14 28 C14 24 16 22 18 26 Z" fill="url(#eg)" opacity="0.9"/>
  <ellipse cx="32" cy="34" rx="11" ry="10" fill="#0b2350" stroke="url(#eg)" stroke-width="1.2"/>
  <path d="M24 38 C28 40 36 40 40 38 C38 41 34 42 32 42 C30 42 26 41 24 38 Z" fill="url(#eg)" opacity="0.7"/>
  <circle cx="28" cy="32" r="1.3" fill="#00e5ff"/>
  <circle cx="36" cy="32" r="1.3" fill="#00e5ff"/>
  <path d="M28 44 L28 48 L36 48 L36 44" fill="#0b2350" stroke="url(#eg)" stroke-width="1"/>
  <text x="32" y="58" font-family="Orbitron,monospace" font-size="6" font-weight="700" fill="#00e5ff" text-anchor="middle" opacity="0.9">E=mc²</text>
</svg>`;

const EINSTEIN_ICON = `<span class="einstein-icon">${EINSTEIN_SVG}</span>`;

const DB_KEY = 'sandoz_v8';
const ORIGIN = window.location.origin || (window.location.protocol + '//' + window.location.hostname);

function defaultDB(){
  return{
    users:[],activeUsers:[],
    admins:[{name:'abdo2010',pass:'ab201020'},{name:'ramy ad 555',pass:'ramy 5500'}],
    lessons:[],books:[],codes:[],
    userLessons:[],userBooks:[],
    tests:[],results:[],logs:[],devices:[]
  };
}

let DB = defaultDB();
let syncInProgress = false;
let lastSyncTime = 0;

async function loadFromServer(){
  try{
    const res = await fetch(`${JSONBIN_CONFIG.API_URL}/${JSONBIN_CONFIG.BIN_ID}/latest`, {
      headers: { 'X-Master-Key': JSONBIN_CONFIG.MASTER_KEY }
    });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const remote = data.record || {};
    const base = defaultDB();
    Object.keys(base).forEach(k=>{
      if(Array.isArray(base[k])){
        base[k] = Array.isArray(remote[k]) ? remote[k] : [];
      } else {
        base[k] = remote[k] !== undefined ? remote[k] : base[k];
      }
    });
    DB = base;
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
    return true;
  }catch(e){
    console.error('❌ فشل التحميل من السيرفر:', e);
    try{
      const local = localStorage.getItem(DB_KEY);
      if(local){ DB = JSON.parse(local); return false; }
    }catch(e2){}
    return false;
  }
}

async function saveToServer(){
  if(syncInProgress) return;
  syncInProgress = true;
  try{
    const res = await fetch(`${JSONBIN_CONFIG.API_URL}/${JSONBIN_CONFIG.BIN_ID}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': JSONBIN_CONFIG.MASTER_KEY
      },
      body: JSON.stringify(DB)
    });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    lastSyncTime = Date.now();
    console.log('✅ تم الحفظ في السيرفر');
  }catch(e){
    console.error('❌ فشل الحفظ في السيرفر:', e);
  }finally{
    syncInProgress = false;
  }
}

async function syncFromServer(){
  if(syncInProgress) return;
  try{
    const res = await fetch(`${JSONBIN_CONFIG.API_URL}/${JSONBIN_CONFIG.BIN_ID}/latest`, {
      headers: { 'X-Master-Key': JSONBIN_CONFIG.MASTER_KEY }
    });
    if(!res.ok) return;
    const data = await res.json();
    const remote = data.record || {};
    const remoteStr = JSON.stringify(remote);
    const currentStr = JSON.stringify(DB);
    if(remoteStr !== currentStr){
      const base = defaultDB();
      Object.keys(base).forEach(k=>{
        if(Array.isArray(base[k])){
          base[k] = Array.isArray(remote[k]) ? remote[k] : [];
        } else {
          base[k] = remote[k] !== undefined ? remote[k] : base[k];
        }
      });
      DB = base;
      localStorage.setItem(DB_KEY, JSON.stringify(DB));
      if(['home','studentDash','adminDash'].includes(state.page)){
        render();
      }
      console.log('🔄 تمت المزامنة مع السيرفر');
    }
  }catch(e){}
}

function persist(){
  try{
    const data = JSON.stringify(DB);
    if(data.length > 4 * 1024 * 1024){
      if(DB.logs.length > 100) DB.logs = DB.logs.slice(0, 50);
      if(DB.results.length > 300) DB.results = DB.results.slice(-200);
    }
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
  }catch(e){
    console.error('persist local error', e);
  }
  saveToServer();
  return true;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => new Date();
const fmtDate = d => d.toLocaleDateString('ar-EG');
const fmtTime = d => d.toLocaleTimeString('ar-EG');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function toast(msg, type='success'){
  const box = document.getElementById('toastBox');
  if(!box) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  box.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3000);
}

function log(action, user='system'){
  DB.logs.unshift({id:uid(), user, action, date:fmtDate(now()), time:fmtTime(now())});
  if(DB.logs.length > 300) DB.logs = DB.logs.slice(0, 300);
}

function refreshStudentRef(){
  if(!state.student) return;
  const fresh = DB.activeUsers.find(u => u.id === state.student.id || u.phone === state.student.phone);
  if(fresh) state.student = fresh;
}

function openModal(html, extraClass=''){
  const root = document.getElementById('modalRoot');
  root.innerHTML = `<div class="modal-overlay show" id="ov"><div class="modal ${extraClass}"><button class="modal-close" id="mc">✕</button>${html}</div></div>`;
  document.getElementById('mc').onclick = closeModal;
  document.getElementById('ov').onclick = e => { if(e.target.id === 'ov') closeModal(); };
}
function closeModal(){ const r = document.getElementById('modalRoot'); if(r) r.innerHTML = ''; }

function extractDriveId(url){
  if(!url) return null;
  const patterns = [
    /drive\.google\.com\/file\/d\/([\w-]+)/,
    /drive\.google\.com\/open\?id=([\w-]+)/,
    /drive\.google\.com\/uc\?.*id=([\w-]+)/,
    /docs\.google\.com\/.*\/d\/([\w-]+)/,
    /drive\.google\.com\/.*\/d\/([\w-]+)/
  ];
  for(const p of patterns){ const m = url.match(p); if(m) return m[1]; }
  return null;
}
function buildDriveEmbed(id){
  return `<iframe src="https://drive.google.com/file/d/${id}/preview" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin allow-presentation allow-popups-to-escape-sandbox" oncontextmenu="return false"></iframe>`;
}
function buildVideoEmbed(url){
  if(!url) return '<div class="empty">لا يوجد فيديو متاح</div>';
  const gdId = extractDriveId(url);
  if(gdId) return buildDriveEmbed(gdId);
  if(/\.(mp4|webm|ogg|mov)(\?|$)/i.test(url)){
    return `<video src="${esc(url)}" controls playsinline preload="metadata" controlsList="nodownload noremoteplayback" disablePictureInPicture oncontextmenu="return false"></video>`;
  }
  return `<iframe src="${esc(url)}" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin allow-presentation allow-popups-to-escape-sandbox" oncontextmenu="return false"></iframe>`;
}

/* ═══════════════════════════════════════════════════════════════
   ✅ زر التدوير الجديد — بارز فوق الفيديو (بدون تعليق)
   ═══════════════════════════════════════════════════════════════ */
function videoShellHTML(videoUrl, showExit=true){
  return `
    <div class="video-shell" id="videoShell">
      ${buildVideoEmbed(videoUrl)}
      ${showExit?`<button class="video-exit-btn" id="videoExitBtn" title="الخروج من الفيديو"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg> خروج</button>`:''}
      <button class="video-rotate-float" id="rotateFloatBtn" title="تدوير الفيديو">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 7v4a2 2 0 0 0 2 2h14M21 17v-4a2 2 0 0 0-2-2H5"/><polyline points="7 3 3 7 7 11"/><polyline points="17 13 21 17 17 21"/></svg>
        <span>تدوير</span>
      </button>
      <div class="video-badge">▶ تشغيل داخل المنصة</div>
      <div class="video-overlay">🔒 محتوى محمي</div>
      <div class="video-shield"></div>
    </div>`;
}

let state = {
  page:'home', student:null, admin:null, dashPage:'accounts',
  currentTest:null, currentLesson:null, testAnswers:{}, testTimer:null,
  searchQuery:'', testBuilder:null, questionDraft:null, editTestId:null, stuTab:'main'
};

function go(page, opts={}){
  Object.assign(state, opts);
  state.page = page;
  if(page !== 'adminDash') state.testBuilder = null;
  if(page === 'studentDash' && !opts.stuTab) state.stuTab = 'main';
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}

function render(){
  const app = document.getElementById('app');
  if(!app) return;
  if(['studentDash','lessonView','testView'].includes(state.page)){
    refreshStudentRef();
  }
  const views = {
    home:homeView, register:registerView, login:loginView,
    adminLogin:adminLoginView, studentDash:studentDashView,
    adminDash:adminDashView, lessonView:lessonView, testView:testView
  };
  const fn = views[state.page] || homeView;
  app.innerHTML = fn();
  requestAnimationFrame(bindEvents);
}

function homeView(){
  return`
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}د. رامى </div>
    <div class="top-actions">
      <button class="btn btn-ghost btn-sm" data-nav="login">دخول</button>
      <button class="btn btn-primary btn-sm" data-nav="register">إنشاء حساب</button>
      <button class="btn btn-ghost btn-sm" data-nav="adminLogin">الإدارة</button>
    </div>
  </div>
  <div class="container">
    <section class="hero">
      <div class="pill">⚛️ V = I R</div>
      <h1> تحت اشراف دكتور رامى </h1>
      <p>أهلاً بك في منصة الدكتور رامى لشرح المواد الكهربية بكل بساطة واحترافية</p>
    </section>
    <section class="stats">
      <div class="stat-card"><div class="icon">📚</div><div class="num">${DB.lessons.length}</div><div class="label">حصص مشروحة</div></div>
      <div class="stat-card"><div class="icon">📝</div><div class="num">${DB.tests.length}</div><div class="label">اختبارات</div></div>
      <div class="stat-card"><div class="icon">📖</div><div class="num">${DB.books.length}</div><div class="label">كتب ومذكرات</div></div>
      <div class="stat-card"><div class="icon">👨‍🎓</div><div class="num">${DB.activeUsers.length}</div><div class="label">طلاب</div></div>
    </section>
    <h2 class="section-title">لماذا <span>تختار المنصة</span>؟</h2>
    <div class="features">
      <div class="feature-card"><div class="fi">🎥</div><h3>مشغل فيديو محمي</h3><p>الفيديو يعمل داخل المنصة فقط عبر Google Drive - لا يفتح نوافذ خارجية إطلاقاً.</p><span class="badge">داخل الواجهة</span></div>
      <div class="feature-card"><div class="fi">📄</div><h3>مذكرات PDF</h3><p>مذكرات شاملة وخرائط مفاهيم وتجميعات أسئلة وزارية متاحة بأكواد.</p><span class="badge">معتمدة 2026</span></div>
      <div class="feature-card"><div class="fi">🧪</div><h3>اختبارات إلكترونية</h3><p>اختبار لكل حصة بوقت محدد مع ظهور فوري للدرجة والمراجعة التفصيلية.</p><span class="badge">تقييم لحظي</span></div>
    </div>
    <div class="cta">
      <h2>ابدأ رحلتك للتفوق الآن</h2>
      <p>أنشئ حسابك خلال دقيقة، وسيتولى فريق د. رامى مراجعة الحساب خلال 12 ساعة.</p>
      <div class="top-actions" style="justify-content:center">
        <button class="btn btn-primary btn-lg" data-nav="register">إنشاء حساب</button>
        <button class="btn btn-ghost btn-lg" data-nav="login">دخول</button>
      </div>
    </div>
    <footer class="footer">
      <div class="brand">منصة د.  رامى </div>
      <div>المنصة المتكاملة لطلاب المعاهد الفنية والجامعات</div>
      <div style="margin:8px 0">🔒 مؤمنة بحماية الأجهزة ومنع نسخ الروابط</div>
      <div>© 2026 جميع الحقوق محفوظة</div>
      <div class="dev-credit">تم الإعداد والتطوير من <b>Abdulrahman Soliman</b></div>
    </footer>
  </div>`;
}

function registerView(){
  return`
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}د. رامى </div>
    <div class="top-actions">
      <button class="btn btn-ghost btn-sm" data-nav="home">← رجوع</button>
      <button class="btn btn-ghost btn-sm" data-nav="login">دخول</button>
    </div>
  </div>
  <div class="form-box">
    <h2>✨ إنشاء حساب جديد</h2>
    <form id="regForm" autocomplete="off">
      <div class="form-row">
        <div class="form-group"><label>الاسم الأول</label><input name="first" required></div>
        <div class="form-group"><label>الاسم الثاني</label><input name="second" required></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>الاسم الثالث</label><input name="third" required></div>
        <div class="form-group"><label>العائلة</label><input name="family" required></div>
      </div>
      <div class="form-group"><label>رقم الهاتف</label><input name="phone" type="tel" required></div>
      <div class="form-group"><label>الرقم القومي</label><input name="nationalId" required></div>
      <div class="form-row">
        <div class="form-group"><label>الشعبة</label><input name="division" required></div>
        <div class="form-group"><label>السيكشن</label><input name="section" required></div>
      </div>
      <div class="form-group"><label>رقمك في الكشف</label><input name="rollNumber" required></div>
      <div class="form-row">
        <div class="form-group"><label>الباسورد</label><input name="password" type="password" required minlength="6"></div>
        <div class="form-group"><label>تأكيد الباسورد</label><input name="password2" type="password" required minlength="6"></div>
      </div>
      <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:12px">إنشاء الحساب</button>
    </form>
  </div>`;
}

function loginView(){
  return`
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}د. رامى </div>
    <div class="top-actions">
      <button class="btn btn-ghost btn-sm" data-nav="home">← رجوع</button>
      <button class="btn btn-ghost btn-sm" data-nav="register">إنشاء حساب</button>
    </div>
  </div>
  <div class="form-box">
    <h2>🔐 تسجيل الدخول</h2>
    <form id="loginForm" autocomplete="off">
      <div class="form-group"><label>رقم الهاتف</label><input name="phone" type="tel" required></div>
      <div class="form-group"><label>الباسورد</label><input name="password" type="password" required></div>
      <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:12px">دخول</button>
    </form>
  </div>`;
}

function adminLoginView(){
  return`
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}لوحة الإدارة</div>
    <div class="top-actions"><button class="btn btn-ghost btn-sm" data-nav="home">← رجوع</button></div>
  </div>
  <div class="form-box">
    <h2>🛡️ دخول الإدارة</h2>
    <form id="adminLoginForm" autocomplete="off">
      <div class="form-group"><label>اسم المشرف</label><input name="name" required></div>
      <div class="form-group"><label>الباسورد</label><input name="password" type="password" required></div>
      <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:12px">دخول</button>
    </form>
  </div>`;
}

function studentDashView(){
  const s = state.student;
  if(!s){ go('login'); return ''; }
  const myLessons = DB.userLessons.filter(x => x.userPhone === s.phone).map(x => DB.lessons.find(l => l.id === x.lessonId)).filter(Boolean);
  const myBooks = DB.userBooks.filter(x => x.userPhone === s.phone).map(x => DB.books.find(b => b.id === x.bookId)).filter(Boolean);
  const myResults = DB.results.filter(r => r.userPhone === s.phone);
  let bodyHTML = '';
  if(state.stuTab === 'main'){
    bodyHTML = `
      <div class="stu-section">
        <div class="stu-actions-grid">
          <div class="stu-action-card" data-stu-tab="addLesson"><div class="sa-icon">➕</div><div class="sa-label">إضافة حصة</div><div class="sa-badge">بالكود</div></div>
          <div class="stu-action-card" data-stu-tab="lessons"><div class="sa-icon">📚</div><div class="sa-label">الحصص المضافة</div><div class="sa-badge">${myLessons.length}</div></div>
          <div class="stu-action-card" data-stu-tab="addBook"><div class="sa-icon">📥</div><div class="sa-label">إضافة كتاب</div><div class="sa-badge">بالكود</div></div>
          <div class="stu-action-card" data-stu-tab="books"><div class="sa-icon">📖</div><div class="sa-label">الكتب المضافة</div><div class="sa-badge">${myBooks.length}</div></div>
          <div class="stu-action-card" data-stu-tab="grades"><div class="sa-icon">📊</div><div class="sa-label">درجات الطالب</div><div class="sa-badge">${myResults.length}</div></div>
        </div>
        <div class="panel" style="margin-top:22px">
          <h3>✅ حالة الحساب</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px">
            <div style="padding:14px;background:rgba(34,211,238,.12);border-radius:13px;border:1px solid rgba(34,211,238,.3);font-size:.85rem;text-align:center"><b>الحالة:</b> <span class="badge-on">مفعل</span></div>
            <div style="padding:14px;background:rgba(59,158,255,.14);border-radius:13px;border:1px solid rgba(59,158,255,.3);font-size:.85rem;text-align:center">📚 حصصي: <b>${myLessons.length}</b></div>
            <div style="padding:14px;background:rgba(34,211,238,.1);border-radius:13px;border:1px solid rgba(34,211,238,.25);font-size:.85rem;text-align:center">📖 كتبي: <b>${myBooks.length}</b></div>
            <div style="padding:14px;background:rgba(90,169,247,.1);border-radius:13px;border:1px solid rgba(90,169,247,.25);font-size:.85rem;text-align:center">📊 نتائجي: <b>${myResults.length}</b></div>
          </div>
        </div>
      </div>`;
  } else if(state.stuTab === 'addLesson'){
    bodyHTML = `<div class="stu-section"><div class="panel"><h3>➕ إضافة حصة بالكود</h3>
      <form id="addLessonForm" style="max-width:500px" autocomplete="off">
        <div class="form-group"><label>الكود</label><input name="code" required placeholder="أدخل كود الحصة"></div>
        <div class="form-group"><label>الشعبة</label><input name="division" required placeholder="مثال: علوم"></div>
        <div class="form-group"><label>الرقم الثلاثي</label><input name="triple" required placeholder="مثال: 123"></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">إضافة الحصة</button>
      </form></div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع للرئيسية</button></div>`;
  } else if(state.stuTab === 'lessons'){
    if(!myLessons.length){
      bodyHTML = `<div class="stu-section"><div class="empty">لا توجد حصص مضافة بعد<br><small>استخدم "إضافة حصة" لإدخال الكود</small></div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    } else {
      bodyHTML = `<div class="stu-section"><div class="grid-2">
        ${myLessons.map(l => `<div class="lesson-card">
          <img class="thumb" src="${esc(l.image||'')}" alt="" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22160%22><rect fill=%22%230b2350%22 width=%22240%22 height=%22160%22/><text x=%2250%25%22 y=%2250%25%22 font-size=%2248%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22>📚</text></svg>'">
          <div class="body"><h4>${esc(l.name)}</h4><p>${esc(l.content)}</p>
          <div class="actions">
            <button class="btn btn-sm btn-primary" data-lesson="${l.id}">▶ تشغيل</button>
            ${DB.tests.find(t => t.lessonId === l.id) ? `<button class="btn btn-sm btn-success" data-test="${DB.tests.find(t => t.lessonId === l.id).id}">📝 اختبار</button>` : ''}
          </div></div></div>`).join('')}
      </div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    }
  } else if(state.stuTab === 'addBook'){
    bodyHTML = `<div class="stu-section"><div class="panel"><h3>➕ إضافة كتاب بالكود</h3>
      <form id="addBookForm" style="max-width:500px" autocomplete="off">
        <div class="form-group"><label>الكود</label><input name="code" required placeholder="أدخل كود الكتاب"></div>
        <div class="form-group"><label>الشعبة</label><input name="division" required placeholder="مثال: علوم"></div>
        <div class="form-group"><label>الرقم الثلاثي</label><input name="triple" required placeholder="مثال: 123"></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">إضافة الكتاب</button>
      </form></div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع للرئيسية</button></div>`;
  } else if(state.stuTab === 'books'){
    if(!myBooks.length){
      bodyHTML = `<div class="stu-section"><div class="empty">لا توجد كتب مضافة بعد<br><small>استخدم "إضافة كتاب" لإدخال الكود</small></div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    } else {
      bodyHTML = `<div class="stu-section"><div class="grid-2">
        ${myBooks.map(b => `<div class="lesson-card"><div class="body" style="padding:24px">
          <div style="font-size:2.4rem;margin-bottom:12px">📖</div>
          <h4>${esc(b.name)}</h4><p>كود: ${esc(b.code)}</p>
          <button class="btn btn-sm btn-primary" onclick="window.open('${esc(b.link)}','_blank')">فتح الكتاب</button>
        </div></div>`).join('')}
      </div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    }
  } else if(state.stuTab === 'grades'){
    if(!myResults.length){
      bodyHTML = `<div class="stu-section"><div class="empty">لم تخض أي اختبار بعد</div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    } else {
      bodyHTML = `<div class="stu-section"><div class="table-wrap"><table>
        <thead><tr><th>الاختبار</th><th>الدرجة</th><th>النسبة</th><th>مراجعة</th></tr></thead><tbody>
        ${myResults.map(r => {
          const t = DB.tests.find(x => x.id === r.testId);
          const pct = Math.round(r.score / r.total * 100);
          return `<tr><td>${esc(t ? t.name : '-')}</td><td><b style="color:var(--neon)">${r.score}/${r.total}</b></td><td><span class="badge-${pct>=50?'on':'off'}">${pct}%</span></td><td><button class="btn btn-sm btn-ghost" data-review="${r.id}">👁</button></td></tr>`;
        }).join('')}
        </tbody></table></div><button class="btn btn-ghost btn-sm" data-stu-tab="main" style="margin-top:14px">← رجوع</button></div>`;
    }
  }
  return `
  <div class="stu-dash">
    <div class="stu-header">
      <div class="stu-greeting">
        <div class="stu-name">👋 ${esc(s.first + ' ' + s.family)}</div>
        <div class="stu-meta">الشعبة: <b>${esc(s.division)}</b> &nbsp;|&nbsp; السيكشن: <b>${esc(s.section)}</b></div>
        <div class="stu-welcome">أهلاً بيك في منصة دكتور رامى  لشرح منهج المواد الكهربية ببساطة 🎯</div>
      </div>
      <div class="stu-top-actions">
        <button class="grades-btn" data-stu-tab="grades">📊 درجات الطالب</button>
        <button class="btn btn-danger btn-sm" id="logoutBtn">🚪 خروج</button>
      </div>
    </div>
    <div id="studentBody">${bodyHTML}</div>
  </div>`;
}

function lessonView(){
  const l = DB.lessons.find(x => x.id === state.currentLesson);
  if(!l){ go('studentDash'); return ''; }
  return `
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}${esc(l.name)}</div>
    <div class="top-actions"><button class="btn btn-ghost btn-sm" data-back="studentDash">← رجوع</button></div>
  </div>
  <div class="container" style="padding-top:28px">
    <div class="video-wrap">
      ${videoShellHTML(l.video, true)}
      <div class="video-controls" id="videoControls">
        <button class="vc-btn" id="zoomInBtn" title="تكبير"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35M11 8v6M8 11h6"/></svg> تكبير</button>
        <button class="vc-btn" id="zoomOutBtn" title="تصغير"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35M8 11h6"/></svg> تصغير</button>
        <button class="vc-btn" id="qualityBtn" title="الجودة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20V10M18 20V4M6 20v-4"/></svg> أعلى جودة</button>
        <button class="vc-btn" id="fullscreenBtn" title="ملء الشاشة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg> ملء الشاشة</button>
        <button class="vc-btn" id="exitFullBtn" style="display:none">✕ خروج</button>
      </div>
    </div>
    <div class="panel" style="margin-top:28px;max-width:940px;margin-left:auto;margin-right:auto">
      <h3>📖 ${esc(l.name)}</h3>
      <p style="color:var(--txt-2);line-height:1.9;font-size:.9rem">${esc(l.content)}</p>
    </div>
  </div>`;
}

function testView(){
  const t = DB.tests.find(x => x.id === state.currentTest);
  if(!t){ go('studentDash'); return ''; }
  const qs = t.questions || [];
  return `
  <div class="topbar">
    <div class="logo">${EINSTEIN_ICON}📝 ${esc(t.name)}</div>
    <div class="top-actions"><button class="btn btn-ghost btn-sm" data-back="studentDash">← رجوع</button></div>
  </div>
  <div class="container" style="padding-top:28px;max-width:880px">
    <div class="timer" id="testTimer">⏱ --:--</div>
    ${qs.map((q, i) => `
      <div class="q-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:9px;margin-bottom:12px">
          <b style="font-size:.96rem">س${i+1}. ${esc(q.text)}</b>
          <span style="color:var(--neon);font-weight:700;font-size:.78rem">${q.points||1} درجة</span>
        </div>
        <div class="opts">
          ${(q.options||[]).map((o, oi) => `
            <label class="q-opt" data-q="${i}" data-o="${oi}">
              <input type="radio" name="q${i}" value="${oi}">
              <span style="font-size:.88rem">${esc(o)}</span>
            </label>`).join('')}
        </div>
      </div>`).join('')}
    <button class="btn btn-success btn-lg btn-block" id="submitTest" style="margin-top:14px">✅ تسليم الاختبار</button>
  </div>`;
}

function adminDashView(){
  if(!state.admin){ go('adminLogin'); return ''; }
  const pages = [
    ['accounts','👥','إدارة الحسابات'],['activate','✅','تفعيل الحسابات'],
    ['addContent','➕','إضافة المحتوى'],['codes','🔑','الأكواد'],
    ['tests','📝','الاختبارات'],['results','📊','الدرجات'],
    ['logs','📜','اللوجات'],['backup','💾','النسخ الاحتياطي'],
    ['admins','🛡️','حسابات الإدارة'],['devices','📱','الأجهزة']
  ];
  return `
  <div class="dash-layout">
    <nav class="dash-topnav">
      <div class="dash-topnav-inner">
        <div class="dash-brand">${EINSTEIN_ICON}🛡️ لوحة الإدارة</div>
        <div class="dash-nav-scroll">
          ${pages.map(([k, i, l]) => `<div class="side-item ${state.dashPage===k?'active':''}" data-dash="${k}">${i} ${l}</div>`).join('')}
        </div>
        <div class="dash-top-actions">
          <button class="btn refresh-btn btn-sm" id="refreshBtn" title="تحديث البيانات">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg> تحديث
          </button>
          <button class="btn btn-danger btn-sm" id="adminLogout">🚪 خروج</button>
        </div>
      </div>
    </nav>
    <main class="dash-main">
      <div class="dash-header"><h2>${pages.find(p => p[0] === state.dashPage)?.[2] || ''}</h2></div>
      <div id="adminBody">${adminPageBody(state.dashPage)}</div>
    </main>
  </div>`;
}

function adminPageBody(page){
  const map = {
    accounts:accountsPage, activate:activatePage, addContent:addContentPage,
    codes:codesPage, tests:testsPage, results:resultsPage, logs:logsPage,
    backup:backupPage, admins:adminsPage, devices:devicesPage
  };
  return (map[page] || (()=>''))();
}

function accountsPage(){
  if(!DB.activeUsers.length) return '<div class="empty">لا توجد حسابات مفعلة</div>';
  const q = state.searchQuery.toLowerCase();
  const filtered = DB.activeUsers.filter(u =>
    !q || [u.first,u.second,u.third,u.family,u.phone,u.nationalId,u.division,u.section,u.rollNumber].some(v => String(v||'').toLowerCase().includes(q))
  );
  return `
  <div class="mini-stats">
    <div class="mini-stat"><div class="v">${DB.activeUsers.length}</div><div class="l">إجمالي الحسابات</div></div>
    <div class="mini-stat"><div class="v">${DB.activeUsers.filter(u => u.active).length}</div><div class="l">نشط</div></div>
    <div class="mini-stat"><div class="v">${DB.activeUsers.filter(u => !u.active).length}</div><div class="l">موقوف</div></div>
  </div>
  <div class="search-box"><input type="text" id="searchAccounts" placeholder="🔍 بحث بالاسم أو الهاتف..." value="${esc(state.searchQuery)}"></div>
  ${filtered.length ? `<div class="table-wrap"><table><thead><tr>
    <th>الاسم</th><th>القومي</th><th>الهاتف</th><th>الشعبة</th><th>سيكشن</th><th>كشف</th><th>الباسورد</th><th>الحالة</th><th>إجراءات</th>
  </tr></thead><tbody>
  ${filtered.map(u => `<tr>
    <td><b>${esc(u.first+' '+u.family)}</b></td><td>${esc(u.nationalId)}</td><td>${esc(u.phone)}</td>
    <td>${esc(u.division)}</td><td>${esc(u.section)}</td><td>${esc(u.rollNumber)}</td>
    <td><code style="color:var(--neon);background:rgba(59,158,255,.18);padding:4px 9px;border-radius:7px;font-size:.75rem">${esc(u.password)}</code></td>
    <td>${u.active?'<span class="badge-on">شغال</span>':'<span class="badge-off">موقوف</span>'}</td>
    <td style="white-space:nowrap">
      <button class="btn btn-sm btn-ghost" data-edit-user="${u.id}">✏️</button>
      <button class="btn btn-sm ${u.active?'btn-danger':'btn-success'}" data-toggle-user="${u.id}">${u.active?'⏸':'▶'}</button>
      <button class="btn btn-sm btn-danger" data-del-user="${u.id}">🗑</button>
    </td>
  </tr>`).join('')}
  </tbody></table></div>` : '<div class="empty">لا توجد نتائج مطابقة</div>'}`;
}

function activatePage(){
  if(!DB.users.length) return '<div class="empty">لا توجد طلبات جديدة</div>';
  const q = state.searchQuery.toLowerCase();
  const filtered = DB.users.filter(u =>
    !q || [u.first,u.second,u.third,u.family,u.phone,u.nationalId,u.division,u.section].some(v => String(v||'').toLowerCase().includes(q))
  );
  return `
  <div class="mini-stats"><div class="mini-stat"><div class="v">${DB.users.length}</div><div class="l">طلبات معلقة</div></div></div>
  <div class="search-box"><input type="text" id="searchActivate" placeholder="🔍 بحث..." value="${esc(state.searchQuery)}"></div>
  ${filtered.length ? `<div class="table-wrap"><table><thead><tr>
    <th>الاسم</th><th>الهاتف</th><th>القومي</th><th>الشعبة</th><th>كشف</th><th>عرض</th><th>إجراءات</th>
  </tr></thead><tbody>
  ${filtered.map(u => `<tr>
    <td><b>${esc(u.first+' '+u.family)}</b></td><td>${esc(u.phone)}</td><td>${esc(u.nationalId)}</td>
    <td>${esc(u.division)}</td><td>${esc(u.rollNumber)}</td>
    <td><button class="btn btn-sm btn-ghost" data-view-user="${u.id}">👁</button></td>
    <td style="white-space:nowrap">
      <button class="btn btn-sm btn-success" data-activate="${u.id}">✅</button>
      <button class="btn btn-sm btn-danger" data-del-req="${u.id}">🗑</button>
    </td>
  </tr>`).join('')}
  </tbody></table></div>` : '<div class="empty">لا توجد نتائج مطابقة</div>'}`;
}

function addContentPage(){
  const q = state.searchQuery.toLowerCase();
  const filteredLessons = DB.lessons.filter(l => !q || [l.name,l.code,l.division].some(v => String(v).toLowerCase().includes(q)));
  return `
  <div class="panel"><h3>➕ إضافة حصة</h3>
    <form id="addLessonAdmin" autocomplete="off">
      <div class="form-row">
        <div class="form-group"><label>اسم الحصة</label><input name="name" required></div>
        <div class="form-group"><label>الكود</label><input name="code" required></div>
      </div>
      <div class="form-group"><label>المحتوى</label><textarea name="content" rows="2" required></textarea></div>
      <div class="form-group"><label>لينك صورة</label><input name="image"></div>
      <div class="form-row">
        <div class="form-group"><label>الشعبة</label><input name="division" required></div>
        <div class="form-group"><label>الرقم الثلاثي</label><input name="triple" required></div>
      </div>
      <div class="form-group"><label>لينك الفيديو (Google Drive فقط)</label><input name="video" required placeholder="https://drive.google.com/file/d/.../view"></div>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>
  <div class="panel"><h3>📚 الحصص</h3>
    <div class="search-box"><input type="text" id="searchLessons" placeholder="بحث..." value="${esc(state.searchQuery)}"></div>
    ${filteredLessons.length ? `<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الكود</th><th>الشعبة</th><th>الثلاثي</th><th>فيديو</th><th>حذف</th></tr></thead><tbody>
      ${filteredLessons.map(l => `<tr>
        <td>${esc(l.name)}</td><td><div class="code-cell"><code>${esc(l.code)}</code></div></td>
        <td>${esc(l.division)}</td><td>${esc(l.triple)}</td>
        <td><button class="btn btn-sm btn-primary" data-preview-video="${l.id}">🎥 عرض</button></td>
        <td><button class="btn btn-sm btn-danger" data-del-lesson="${l.id}">🗑</button></td>
      </tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">لا توجد حصص</div>'}
  </div>
  <div class="panel"><h3>📖 إضافة كتاب</h3>
    <form id="addBookAdmin" autocomplete="off">
      <div class="form-row">
        <div class="form-group"><label>اسم الكتاب</label><input name="name" required></div>
        <div class="form-group"><label>الكود</label><input name="code" required></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>الشعبة</label><input name="division" required></div>
        <div class="form-group"><label>الرقم الثلاثي</label><input name="triple" required></div>
      </div>
      <div class="form-group"><label>لينك الكتاب (Drive)</label><input name="link" required></div>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>
  <div class="panel"><h3>📚 الكتب</h3>
    ${DB.books.length ? `<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الكود</th><th>الشعبة</th><th>الثلاثي</th><th>حذف</th></tr></thead><tbody>
      ${DB.books.map(b => `<tr><td>${esc(b.name)}</td><td><code>${esc(b.code)}</code></td><td>${esc(b.division)}</td><td>${esc(b.triple)}</td><td><button class="btn btn-sm btn-danger" data-del-book="${b.id}">🗑</button></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">لا توجد كتب</div>'}
  </div>`;
}

function codesPage(){
  const all = [
    ...DB.lessons.map(l => ({type:'حصة', name:l.name, code:l.code, used:DB.codes.find(c => c.code === l.code)?.used || false, refId:l.id})),
    ...DB.books.map(b => ({type:'كتاب', name:b.name, code:b.code, used:DB.codes.find(c => c.code === b.code)?.used || false, refId:b.id}))
  ];
  return `
  <div class="tabs">
    <button class="tab active" data-codetab="all">الكل (${all.length})</button>
    <button class="tab" data-codetab="used">مستخدمة (${all.filter(c => c.used).length})</button>
    <button class="tab" data-codetab="unused">متاحة (${all.filter(c => !c.used).length})</button>
  </div>
  <div class="search-box"><input type="text" id="searchCodes" placeholder="بحث بالكود أو الاسم..." value="${esc(state.searchQuery)}"></div>
  <div class="table-wrap"><table><thead><tr><th>النوع</th><th>الاسم</th><th>الكود</th><th>الحالة</th><th>الفيديو</th></tr></thead><tbody id="codesTbody">
    ${all.map(c => `<tr data-status="${c.used?'used':'unused'}" data-search="${esc((c.name+' '+c.code).toLowerCase())}">
      <td>${c.type}</td><td>${esc(c.name)}</td>
      <td><code style="color:var(--neon);background:rgba(59,158,255,.18);padding:5px 11px;border-radius:8px">${esc(c.code)}</code></td>
      <td>${c.used?'<span class="badge-on">مستخدم</span>':'<span class="badge-pend">متاح</span>'}</td>
      <td>${c.type === 'حصة' ? `<button class="btn btn-sm btn-primary" data-preview-video="${c.refId}">🎥 عرض</button>` : '-'}</td>
    </tr>`).join('')}
  </tbody></table></div>`;
}

function testsPage(){
  const q = state.searchQuery.toLowerCase();
  const filteredTests = DB.tests.filter(t => !q || [t.name].some(v => String(v).toLowerCase().includes(q)));
  const builder = state.testBuilder;
  return `
  <div class="panel"><h3>📝 الاختبارات</h3>
    <div class="search-box"><input type="text" id="searchTests" placeholder="بحث باسم الاختبار..." value="${esc(state.searchQuery)}"></div>
    ${filteredTests.length ? `<div class="table-wrap"><table><thead><tr>
      <th>اسم الاختبار</th><th>الحصة</th><th>المدة</th><th>عدد الأسئلة</th><th>إجراءات</th>
    </tr></thead><tbody>
      ${filteredTests.map(t => {
        const lesson = DB.lessons.find(l => l.id === t.lessonId);
        return `<tr>
          <td><b>${esc(t.name)}</b></td><td>${esc(lesson ? lesson.name : '-')}</td>
          <td>${t.duration}د</td><td>${(t.questions||[]).length}</td>
          <td style="white-space:nowrap">
            <button class="btn btn-sm btn-primary" data-edit-test="${t.id}">✏️ تعديل</button>
            <button class="btn btn-sm btn-danger" data-del-test="${t.id}">🗑 حذف</button>
          </td>
        </tr>`;
      }).join('')}
    </tbody></table></div>` : '<div class="empty">لا توجد اختبارات</div>'}
  </div>
  ${builder ? testBuilderHTML(builder) : `
  <div class="panel"><h3>➕ إنشاء اختبار جديد</h3>
    <form id="startTestBuilderForm" autocomplete="off">
      <div class="form-row">
        <div class="form-group"><label>اسم الاختبار</label><input name="name" required placeholder="مثال: اختبار قانون أوم"></div>
        <div class="form-group"><label>الحصة</label>
          <select name="lessonId" required>
            <option value="">-- اختر --</option>
            ${DB.lessons.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>المدة (دقيقة)</label><input name="duration" type="number" min="1" value="30" required></div>
      <button class="btn btn-primary" type="submit">▶ بدء إنشاء الاختبار</button>
    </form>
  </div>`}`;
}

function testBuilderHTML(b){
  return `
  <div class="test-builder">
    <h4>🛠️ منشئ الاختبار: ${esc(b.name)}</h4>
    <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap">
      <span class="badge-pend">⏱ ${b.duration} دقيقة</span>
      <span class="badge-on">📝 ${(b.questions||[]).length} سؤال</span>
      <span class="badge-pend">🎯 إجمالي الدرجات: ${(b.questions||[]).reduce((s,q) => s+(q.points||1), 0)}</span>
    </div>
    <div id="questionsList">
      ${(b.questions||[]).map((q, i) => `
        <div class="question-item">
          <div class="q-num">${i+1}</div>
          <button class="q-del" data-remove-q="${i}" title="حذف">✕</button>
          <div style="margin-bottom:10px;font-size:.9rem;font-weight:700;padding-right:36px">${esc(q.text)}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
            ${q.options.map((o, oi) => `
              <div style="padding:9px 12px;border-radius:10px;font-size:.8rem;background:${oi === q.correct ? 'rgba(34,211,238,.18)' : 'rgba(2,8,24,.6)'};border:1px solid ${oi === q.correct ? 'rgba(34,211,238,.55)' : 'rgba(59,158,255,.2)'};color:${oi === q.correct ? '#67e8f9' : 'var(--txt-2)'}">
                ${oi === q.correct ? '✓ ' : ''}${esc(o)}
              </div>`).join('')}
          </div>
          <div style="margin-top:10px;font-size:.75rem;color:var(--neon)">🎯 الدرجة: ${q.points||1}</div>
        </div>`).join('')}
    </div>
    <div style="margin-top:20px;text-align:center;padding:24px;background:rgba(59,158,255,.08);border-radius:16px;border:1px dashed rgba(0,229,255,.35)">
      <button class="btn btn-primary btn-lg" id="openAddQuestionBtn" style="margin-bottom:10px">➕ إضافة سؤال جديد</button>
    </div>
    <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
      <button class="btn btn-primary btn-lg" id="saveTestBtn" style="flex:1">💾 إنشاء الاختبار</button>
      <button class="btn btn-ghost btn-lg" id="cancelTestBtn">✕ إلغاء</button>
    </div>
  </div>`;
}

function openAddQuestionModal(){
  state.questionDraft = {text:'', options:['',''], correct:0, points:1};
  renderQuestionModal();
}

function renderQuestionModal(){
  const d = state.questionDraft;
  const optionsHTML = d.options.map((opt, i) => `
    <div class="option-row ${i === d.correct ? 'correct-option' : ''}" data-opt-index="${i}">
      <span class="opt-label">${i+1}</span>
      <input type="radio" name="correctOpt" value="${i}" ${i === d.correct ? 'checked' : ''} onchange="window._setCorrect(${i})">
      <input type="text" placeholder="الخيار ${i+1}" value="${esc(opt)}" oninput="window._setOption(${i},this.value)">
      ${d.options.length > 2 ? `<button class="remove-option" onclick="window._removeOption(${i})" title="حذف الخيار"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg></button>` : ''}
    </div>`).join('');
  const canAddMore = d.options.length < 5;
  openModal(`
    <h3>➕ إضافة سؤال جديد</h3>
    <div class="form-group"><label>📝 نص السؤال</label><textarea id="qText" rows="2" placeholder="اكتب السؤال هنا..." oninput="window._setQText(this.value)">${esc(d.text)}</textarea></div>
    <div class="form-group"><label>🎯 الدرجة</label><input type="number" id="qPoints" min="1" value="${d.points}" oninput="window._setQPoints(this.value)"></div>
    <div class="form-group">
      <label style="display:flex;justify-content:space-between;align-items:center"><span>🔘 الخيارات (حدد الإجابة الصحيحة بالدائرة)</span><span style="color:var(--txt-2);font-size:.75rem">${d.options.length}/5</span></label>
      <div id="optionsContainer">${optionsHTML}</div>
      ${canAddMore ? `<button class="add-option-btn" onclick="window._addOption()">➕ إضافة خيار</button>` : `<div style="color:var(--neon);font-size:.78rem;margin-top:6px">⚠️ وصلت للحد الأقصى (5 خيارات)</div>`}
    </div>
    <div style="display:flex;gap:10px;margin-top:22px">
      <button class="btn btn-success btn-lg" id="confirmAddQuestion" style="flex:1">✅ إضافة السؤال</button>
      <button class="btn btn-ghost btn-lg" onclick="closeModal()">✕ إلغاء</button>
    </div>`, 'add-question-modal');
  setTimeout(() => {
    const btn = document.getElementById('confirmAddQuestion');
    if(btn) btn.onclick = () => confirmAddQuestion();
  }, 30);
}

window._setQText = function(v){ if(state.questionDraft) state.questionDraft.text = v; };
window._setQPoints = function(v){ if(state.questionDraft) state.questionDraft.points = Math.max(1, +v||1); };
window._setCorrect = function(i){ if(state.questionDraft){ state.questionDraft.correct = i; renderQuestionModal(); } };
window._setOption = function(i, v){ if(state.questionDraft) state.questionDraft.options[i] = v; };
window._addOption = function(){ if(state.questionDraft && state.questionDraft.options.length < 5){ state.questionDraft.options.push(''); renderQuestionModal(); } };
window._removeOption = function(i){
  if(!state.questionDraft || state.questionDraft.options.length <= 2) return;
  state.questionDraft.options.splice(i, 1);
  if(state.questionDraft.correct === i) state.questionDraft.correct = 0;
  else if(state.questionDraft.correct > i) state.questionDraft.correct--;
  renderQuestionModal();
};
window.closeModal = closeModal;
window.state = state;

function confirmAddQuestion(){
  const d = state.questionDraft;
  if(!d.text.trim()){ toast('⚠️ اكتب نص السؤال', 'error'); return; }
  const nonEmpty = d.options.filter(o => o.trim());
  if(nonEmpty.length < 2){ toast('⚠️ أضف خيارين على الأقل', 'error'); return; }
  if(!d.options[d.correct] || !d.options[d.correct].trim()){ toast('⚠️ اختر الإجابة الصحيحة', 'error'); return; }
  const filtered = []; let newCorrect = 0;
  d.options.forEach((o, i) => {
    if(o.trim()){
      if(i === d.correct) newCorrect = filtered.length;
      filtered.push(o.trim());
    }
  });
  if(!state.testBuilder){ toast('⚠️ لا يوجد اختبار نشط', 'error'); return; }
  state.testBuilder.questions.push({text:d.text.trim(), options:filtered, correct:newCorrect, points:d.points||1});
  state.questionDraft = null;
  closeModal();
  toast('✅ تم إضافة السؤال');
  render();
}

function resultsPage(){
  if(!DB.results.length) return '<div class="empty">لا توجد نتائج</div>';
  const q = state.searchQuery.toLowerCase();
  const filtered = DB.results.filter(r => {
    if(!q) return true;
    const u = DB.activeUsers.find(x => x.phone === r.userPhone);
    const t = DB.tests.find(x => x.id === r.testId);
    return [u ? u.first+' '+u.family : '', t ? t.name : ''].some(v => String(v).toLowerCase().includes(q));
  });
  return `
  <div class="search-box"><input type="text" id="searchResults" placeholder="بحث..." value="${esc(state.searchQuery)}"></div>
  ${filtered.length ? `<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>الاختبار</th><th>الدرجة</th><th>النسبة</th><th>عرض</th></tr></thead><tbody>
    ${filtered.map(r => {
      const u = DB.activeUsers.find(x => x.phone === r.userPhone);
      const t = DB.tests.find(x => x.id === r.testId);
      const pct = Math.round(r.score/r.total*100);
      return `<tr><td>${esc(u ? u.first+' '+u.family : '-')}</td><td>${esc(t ? t.name : '-')}</td><td><b>${r.score}/${r.total}</b></td><td><span class="badge-${pct>=50?'on':'off'}">${pct}%</span></td><td><button class="btn btn-sm btn-ghost" data-review="${r.id}">👁</button></td></tr>`;
    }).join('')}
  </tbody></table></div>` : '<div class="empty">لا توجد نتائج مطابقة</div>'}`;
}

function logsPage(){
  if(!DB.logs.length) return '<div class="empty">لا توجد أحداث</div>';
  const q = state.searchQuery.toLowerCase();
  const filtered = DB.logs.filter(l => !q || [l.user,l.action].some(v => String(v).toLowerCase().includes(q)));
  return `
  <div class="search-box"><input type="text" id="searchLogs" placeholder="بحث في اللوجات..." value="${esc(state.searchQuery)}"></div>
  ${filtered.length ? `<div class="table-wrap"><table><thead><tr><th>الحساب</th><th>الفعل</th><th>الوقت</th><th>التاريخ</th></tr></thead><tbody>
    ${filtered.map(l => `<tr><td><b>${esc(l.user)}</b></td><td>${esc(l.action)}</td><td>${esc(l.time)}</td><td>${esc(l.date)}</td></tr>`).join('')}
  </tbody></table></div>` : '<div class="empty">لا توجد نتائج</div>'}`;
}

function backupPage(){
  const json = JSON.stringify(DB, null, 2);
  const size = (new Blob([json]).size/1024).toFixed(2);
  return `
  <div class="panel"><h3>💾 النسخ الاحتياطي</h3>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px">
      <button class="btn btn-primary btn-sm" id="exportJson">⬇️ تنزيل</button>
      <button class="btn btn-ghost btn-sm" id="copyJson">📋 نسخ</button>
      <button class="btn btn-danger btn-sm" id="wipeAll">🗑 مسح</button>
    </div>
    <p style="color:var(--txt-2);margin-bottom:14px;font-size:.82rem">💾 الحجم: <b style="color:var(--neon)">${size} KB</b></p>
    <div class="form-group"><label>JSON البيانات</label><textarea id="restoreJson" rows="10" style="font-family:monospace;font-size:.75rem">${esc(json)}</textarea></div>
    <button class="btn btn-success btn-sm" id="restoreBtn">♻️ استعادة</button>
  </div>`;
}

function adminsPage(){
  return `
  <div class="panel"><h3>➕ إضافة مشرف</h3>
    <form id="addAdminForm" autocomplete="off">
      <div class="form-row">
        <div class="form-group"><label>الاسم</label><input name="name" required></div>
        <div class="form-group"><label>الباسورد</label><input name="pass" required></div>
      </div>
      <button class="btn btn-primary btn-sm" type="submit">إضافة</button>
    </form>
  </div>
  <div class="panel"><h3>🛡️ المشرفون</h3>
    <div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الباسورد</th><th>حذف</th></tr></thead><tbody>
      ${DB.admins.map((a, i) => `<tr><td>${esc(a.name)}</td><td><code>${esc(a.pass)}</code></td><td>${i<2?'<span class="badge-pend">أساسي</span>':`<button class="btn btn-sm btn-danger" data-del-admin="${i}">🗑</button>`}</td></tr>`).join('')}
    </tbody></table></div>
  </div>`;
}

function devicesPage(){
  if(!DB.devices.length) return '<div class="empty">لا توجد أجهزة</div>';
  return `<div class="table-wrap"><table><thead><tr><th>الهاتف</th><th>الجهاز</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>
    ${DB.devices.map((d, i) => `<tr><td>${esc(d.phone)}</td><td><code style="font-size:.7rem">${esc(String(d.deviceId||'').slice(0,10))}...</code></td><td>${d.allowed?'<span class="badge-on">مسموح</span>':'<span class="badge-off">محظور</span>'}</td><td><button class="btn btn-sm ${d.allowed?'btn-danger':'btn-success'}" data-toggle-device="${i}">${d.allowed?'حظر':'سماح'}</button></td></tr>`).join('')}
  </tbody></table></div>`;
}

function bindEvents(){
  document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { state.searchQuery = ''; go(b.dataset.nav); });
  document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => go(b.dataset.back));

  const rf = document.getElementById('regForm');
  if(rf) rf.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(rf).entries());
    if(d.password !== d.password2) return toast('الباسورد غير متطابق', 'error');
    if(DB.users.some(u => u.phone === d.phone) || DB.activeUsers.some(u => u.phone === d.phone))
      return toast('رقم الهاتف مسجل', 'error');
    const newUser = {id:uid(), first:d.first, second:d.second, third:d.third, family:d.family, phone:d.phone, nationalId:d.nationalId, division:d.division, section:d.section, rollNumber:d.rollNumber, password:d.password, active:false, createdAt:fmtDate(now())};
    DB.users.push(newUser);
    log('طلب تسجيل: '+d.first+' '+d.family, d.phone);
    persist();
    toast('✅ تم إرسال طلبك. سيتم المراجعة خلال 12 ساعة.', 'info');
    setTimeout(() => go('home'), 1500);
  };

  const lf = document.getElementById('loginForm');
  if(lf) lf.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(lf);
    const phone = (f.get('phone')||'').trim();
    const pass = f.get('password');
    if(!phone || !pass) return toast('أدخل البيانات كاملة', 'error');
    const pending = DB.users.find(u => u.phone === phone && u.password === pass);
    if(pending) return toast('حسابك قيد المراجعة من الإدارة', 'warn');
    const user = DB.activeUsers.find(u => u.phone === phone && u.password === pass);
    if(!user){
      const existInActive = DB.activeUsers.find(u => u.phone === phone);
      if(existInActive) return toast('الباسورد غير صحيح', 'error');
      const existInPending = DB.users.find(u => u.phone === phone);
      if(existInPending) return toast('الباسورد غير صحيح (حساب قيد المراجعة)', 'warn');
      return toast('رقم الهاتف غير مسجل', 'error');
    }
    if(!user.active) return toast('حسابك موقوف - تواصل مع الإدارة', 'error');
    state.student = user;
    log('دخول: '+user.first, user.phone);
    persist();
    go('studentDash');
    setTimeout(() => toast(`أهلاً ${user.first}، نتمنى لك التوفيق`, 'info'), 200);
  };

  const af = document.getElementById('adminLoginForm');
  if(af) af.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(af);
    const a = DB.admins.find(x => x.name === f.get('name') && x.pass === f.get('password'));
    if(!a) return toast('بيانات غير صحيحة', 'error');
    state.admin = a;
    log('دخول إدارة: '+a.name, a.name);
    persist();
    go('adminDash');
  };

  const lo = document.getElementById('logoutBtn');
  if(lo) lo.onclick = () => {
    const n = state.student.first;
    state.student = null; state.stuTab = 'main'; go('home');
    toast('تم تسجيل خروجك', 'info');
    log('خروج: '+n);
    persist();
  };
  const alo = document.getElementById('adminLogout');
  if(alo) alo.onclick = () => {
    const n = state.admin.name;
    state.admin = null; state.searchQuery = ''; go('home');
    log('خروج إدارة: '+n, n);
    persist();
  };

  const refreshBtn = document.getElementById('refreshBtn');
  if(refreshBtn) refreshBtn.onclick = async () => {
    refreshBtn.classList.add('spinning');
    await loadFromServer();
    setTimeout(() => {
      refreshBtn.classList.remove('spinning');
      render();
      toast('🔄 تم تحديث البيانات من السيرفر', 'info');
    }, 400);
  };

  document.querySelectorAll('[data-stu-tab]').forEach(b => b.onclick = () => { state.stuTab = b.dataset.stuTab; render(); });
  document.querySelectorAll('[data-dash]').forEach(b => b.onclick = () => { state.dashPage = b.dataset.dash; state.searchQuery = ''; render(); });

  bindStudentEvents();
  bindAdminEvents();
  bindVideoEvents();
  bindTestEvents();
  bindSearchEvents();
}

function bindSearchEvents(){
  const searchInputs = ['searchAccounts','searchActivate','searchLessons','searchCodes','searchTests','searchResults','searchLogs'];
  searchInputs.forEach(id => {
    const el = document.getElementById(id);
    if(!el) return;
    let timer;
    el.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.searchQuery = el.value.trim();
        const body = document.getElementById('adminBody');
        if(body){
          body.innerHTML = adminPageBody(state.dashPage);
          bindAdminEvents(); bindSearchEvents();
          const newEl = document.getElementById(id);
          if(newEl){ newEl.focus(); newEl.setSelectionRange(newEl.value.length, newEl.value.length); }
        }
      }, 200);
    };
  });
}

function bindStudentEvents(){
  document.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => { state.currentLesson = b.dataset.lesson; go('lessonView'); });
  document.querySelectorAll('[data-test]').forEach(b => b.onclick = () => openConfirmStart(b.dataset.test));
  document.querySelectorAll('[data-review]').forEach(b => b.onclick = () => showReview(b.dataset.review));

  const al = document.getElementById('addLessonForm');
  if(al) al.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(al);
    const code = (f.get('code')||'').trim();
    const division = (f.get('division')||'').trim();
    const triple = (f.get('triple')||'').trim();
    if(!code) return toast('أدخل الكود', 'error');
    const l = DB.lessons.find(x => String(x.code||'').trim() === code);
    if(!l) return toast('الكود غير صحيح ❌', 'error');
    if(String(l.division||'').trim() !== division) return toast('الشعبة غير مطابقة', 'error');
    if(String(l.triple||'').trim() !== triple) return toast('الرقم الثلاثي غير مطابق', 'error');
    if(DB.userLessons.some(x => x.userPhone === state.student.phone && x.lessonId === l.id)) return toast('الحصة مضافة بالفعل', 'warn');
    DB.userLessons.push({userPhone:state.student.phone, lessonId:l.id, code});
    const used = DB.codes.find(c => c.code === code && c.type === 'lesson');
    if(!used){ DB.codes.push({code, type:'lesson', refId:l.id, used:true, usedBy:state.student.phone}); }
    else { used.used = true; used.usedBy = state.student.phone; }
    log('إضافة حصة: '+l.name, state.student.phone);
    persist();
    toast('✅ تمت إضافة الحصة بنجاح');
    state.stuTab = 'lessons'; render();
  };

  const ab = document.getElementById('addBookForm');
  if(ab) ab.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(ab);
    const code = (f.get('code')||'').trim();
    const division = (f.get('division')||'').trim();
    const triple = (f.get('triple')||'').trim();
    if(!code) return toast('أدخل الكود', 'error');
    const b = DB.books.find(x => String(x.code||'').trim() === code);
    if(!b) return toast('الكود غير صحيح ❌', 'error');
    if(String(b.division||'').trim() !== division) return toast('الشعبة غير مطابقة', 'error');
    if(String(b.triple||'').trim() !== triple) return toast('الرقم الثلاثي غير مطابق', 'error');
    if(DB.userBooks.some(x => x.userPhone === state.student.phone && x.bookId === b.id)) return toast('الكتاب مضاف بالفعل', 'warn');
    DB.userBooks.push({userPhone:state.student.phone, bookId:b.id, code});
    const used = DB.codes.find(c => c.code === code && c.type === 'book');
    if(!used){ DB.codes.push({code, type:'book', refId:b.id, used:true, usedBy:state.student.phone}); }
    else { used.used = true; used.usedBy = state.student.phone; }
    log('إضافة كتاب: '+b.name, state.student.phone);
    persist();
    toast('✅ تمت إضافة الكتاب بنجاح');
    state.stuTab = 'books'; render();
  };
}

function bindAdminEvents(){
  document.querySelectorAll('[data-activate]').forEach(b => {
    b.onclick = () => {
      const i = DB.users.findIndex(u => u.id === b.dataset.activate);
      if(i < 0) return;
      const u = DB.users[i];
      u.active = true;
      DB.users.splice(i, 1);
      DB.activeUsers.push(u);
      log('تفعيل: '+u.first, state.admin.name);
      persist();
      toast('✅ تم التفعيل - يمكن للطالب الدخول الآن');
      render();
    };
  });
  document.querySelectorAll('[data-del-req]').forEach(b => {
    b.onclick = () => {
      if(!confirm('حذف الطلب؟')) return;
      DB.users = DB.users.filter(u => u.id !== b.dataset.delReq);
      persist(); render();
    };
  });
  document.querySelectorAll('[data-view-user]').forEach(b => {
    b.onclick = () => {
      const u = DB.users.find(x => x.id === b.dataset.viewUser);
      if(!u) return;
      openModal(`<h3>بيانات الطالب</h3>
        <div style="line-height:2.3;font-size:.88rem">
          <div><b>الاسم:</b> ${esc(u.first+' '+u.second+' '+u.third+' '+u.family)}</div>
          <div><b>الهاتف:</b> ${esc(u.phone)}</div>
          <div><b>القومي:</b> ${esc(u.nationalId)}</div>
          <div><b>الشعبة:</b> ${esc(u.division)}</div>
          <div><b>السيكشن:</b> ${esc(u.section)}</div>
          <div><b>الكشف:</b> ${esc(u.rollNumber)}</div>
          <div><b>الباسورد:</b> ${esc(u.password)}</div>
        </div>`);
    };
  });
  document.querySelectorAll('[data-edit-user]').forEach(b => {
    b.onclick = () => {
      const u = DB.activeUsers.find(x => x.id === b.dataset.editUser);
      if(!u) return;
      openModal(`<h3>تعديل</h3>
        <form id="editUserForm">
          ${['first','second','third','family','phone','nationalId','division','section','rollNumber','password'].map(k => `<div class="form-group"><label>${k}</label><input name="${k}" value="${esc(u[k])}"></div>`).join('')}
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:12px">حفظ</button>
        </form>`);
      document.getElementById('editUserForm').onsubmit = e => {
        e.preventDefault();
        Object.assign(u, Object.fromEntries(new FormData(e.target).entries()));
        log('تعديل: '+u.first, state.admin.name);
        persist();
        toast('✅ تم الحفظ'); closeModal(); render();
      };
    };
  });
  document.querySelectorAll('[data-toggle-user]').forEach(b => {
    b.onclick = () => {
      const u = DB.activeUsers.find(x => x.id === b.dataset.toggleUser);
      if(!u) return;
      u.active = !u.active;
      log((u.active?'تشغيل':'توقيف')+': '+u.first, state.admin.name);
      persist();
      render();
    };
  });
  document.querySelectorAll('[data-del-user]').forEach(b => {
    b.onclick = () => {
      if(!confirm('حذف الحساب؟')) return;
      DB.activeUsers = DB.activeUsers.filter(u => u.id !== b.dataset.delUser);
      persist(); render();
    };
  });

  const al = document.getElementById('addLessonAdmin');
  if(al) al.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(al).entries());
    d.code = (d.code||'').trim(); d.division = (d.division||'').trim(); d.triple = (d.triple||'').trim();
    if(DB.lessons.some(l => String(l.code||'').trim() === d.code)) return toast('الكود مستخدم', 'error');
    d.id = uid();
    DB.lessons.push(d);
    log('إضافة حصة: '+d.name, state.admin.name);
    persist();
    toast('✅ تمت الإضافة'); render();
  };
  document.querySelectorAll('[data-del-lesson]').forEach(b => {
    b.onclick = () => {
      if(!confirm('حذف الحصة؟')) return;
      DB.lessons = DB.lessons.filter(l => l.id !== b.dataset.delLesson);
      persist(); render();
    };
  });
  const ab = document.getElementById('addBookAdmin');
  if(ab) ab.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(ab).entries());
    d.code = (d.code||'').trim(); d.division = (d.division||'').trim(); d.triple = (d.triple||'').trim();
    if(DB.books.some(b => String(b.code||'').trim() === d.code)) return toast('الكود مستخدم', 'error');
    d.id = uid();
    DB.books.push(d);
    log('إضافة كتاب: '+d.name, state.admin.name);
    persist();
    toast('✅ تمت الإضافة'); render();
  };
  document.querySelectorAll('[data-del-book]').forEach(b => {
    b.onclick = () => {
      if(!confirm('حذف الكتاب؟')) return;
      DB.books = DB.books.filter(x => x.id !== b.dataset.delBook);
      persist(); render();
    };
  });

  document.querySelectorAll('[data-preview-video]').forEach(b => {
    b.onclick = () => {
      const l = DB.lessons.find(x => x.id === b.dataset.previewVideo);
      if(!l || !l.video) return toast('لا يوجد فيديو', 'error');
      openModal(`<h3>🎥 ${esc(l.name)}</h3>
        <div class="video-shell" id="adminVideoShell" style="margin-bottom:14px">
          ${buildVideoEmbed(l.video)}
          <button class="video-exit-btn" id="adminVideoExitBtn" title="الخروج"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg> خروج</button>
          <button class="video-rotate-float" id="adminRotateFloatBtn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 7v4a2 2 0 0 0 2 2h14M21 17v-4a2 2 0 0 0-2-2H5"/><polyline points="7 3 3 7 7 11"/><polyline points="17 13 21 17 17 21"/></svg>
            <span>تدوير</span>
          </button>
          <div class="video-badge">▶ معاينة داخل المنصة</div>
          <div class="video-overlay">🔒 محتوى محمي</div>
          <div class="video-shield"></div>
        </div>
        <div class="video-controls"><button class="vc-btn" id="adminFsBtn">⛶ تكبير</button></div>`);
      const fsBtn = document.getElementById('adminFsBtn');
      if(fsBtn) fsBtn.onclick = () => {
        const sh = document.getElementById('adminVideoShell');
        if(sh){ sh.classList.toggle('fullscreen'); }
        fsBtn.textContent = sh.classList.contains('fullscreen') ? '✕ خروج' : '⛶ تكبير';
      };
      const exitBtn = document.getElementById('adminVideoExitBtn');
      if(exitBtn) exitBtn.onclick = () => {
        const sh = document.getElementById('adminVideoShell');
        if(sh) sh.classList.remove('fullscreen');
        closeModal();
      };
      const rotateFloat = document.getElementById('adminRotateFloatBtn');
      if(rotateFloat) rotateFloat.onclick = () => {
        const sh = document.getElementById('adminVideoShell');
        if(sh){ sh.classList.toggle('rotate-portrait'); }
      };
    };
  });

  document.querySelectorAll('[data-codetab]').forEach(t => {
    t.onclick = () => {
      document.querySelectorAll('[data-codetab]').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      const v = t.dataset.codetab;
      document.querySelectorAll('#codesTbody tr').forEach(tr => {
        const matchesSearch = !state.searchQuery || tr.dataset.search.includes(state.searchQuery.toLowerCase());
        const matchesTab = (v === 'all' || tr.dataset.status === v);
        tr.style.display = (matchesSearch && matchesTab) ? '' : 'none';
      });
    };
  });

  const stb = document.getElementById('startTestBuilderForm');
  if(stb) stb.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(stb).entries());
    if(!d.lessonId) return toast('اختر الحصة', 'error');
    state.testBuilder = {name:d.name, lessonId:d.lessonId, duration:+d.duration, questions:[]};
    state.editTestId = null;
    render();
  };

  const cancelBtn = document.getElementById('cancelTestBtn');
  if(cancelBtn) cancelBtn.onclick = () => { state.testBuilder = null; state.editTestId = null; render(); };

  const openAddQBtn = document.getElementById('openAddQuestionBtn');
  if(openAddQBtn) openAddQBtn.onclick = () => openAddQuestionModal();

  document.querySelectorAll('[data-remove-q]').forEach(b => {
    b.onclick = () => {
      state.testBuilder.questions.splice(+b.dataset.removeQ, 1);
      render();
    };
  });

  const saveBtn = document.getElementById('saveTestBtn');
  if(saveBtn) saveBtn.onclick = () => {
    if(!state.testBuilder.questions.length) return toast('أضف سؤال واحد على الأقل', 'error');
    if(state.editTestId){
      const idx = DB.tests.findIndex(t => t.id === state.editTestId);
      if(idx >= 0) DB.tests[idx] = {...state.testBuilder, id:state.editTestId};
      log('تعديل اختبار: '+state.testBuilder.name, state.admin.name);
    } else {
      const t = {...state.testBuilder, id:uid()};
      DB.tests.push(t);
      log('اختبار جديد: '+t.name, state.admin.name);
    }
    persist();
    state.testBuilder = null; state.editTestId = null;
    toast('✅ تم حفظ الاختبار بنجاح'); render();
  };

  document.querySelectorAll('[data-edit-test]').forEach(b => {
    b.onclick = () => {
      const t = DB.tests.find(x => x.id === b.dataset.editTest);
      if(!t) return;
      state.testBuilder = {name:t.name, lessonId:t.lessonId, duration:t.duration, questions:JSON.parse(JSON.stringify(t.questions||[]))};
      state.editTestId = t.id;
      render();
    };
  });
  document.querySelectorAll('[data-del-test]').forEach(b => {
    b.onclick = () => {
      if(!confirm('حذف الاختبار؟')) return;
      DB.tests = DB.tests.filter(t => t.id !== b.dataset.delTest);
      persist(); render();
    };
  });

  const ex = document.getElementById('exportJson');
  if(ex) ex.onclick = () => {
    const blob = new Blob([JSON.stringify(DB, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sandoz_backup_'+Date.now()+'.json';
    a.click();
    toast('تم التنزيل');
  };
  const cp = document.getElementById('copyJson');
  if(cp) cp.onclick = () => { navigator.clipboard.writeText(JSON.stringify(DB)).then(() => toast('تم النسخ')).catch(() => toast('تعذر النسخ', 'error')); };
  const wp = document.getElementById('wipeAll');
  if(wp) wp.onclick = () => {
    if(!confirm('مسح كل البيانات؟')) return;
    DB = defaultDB(); persist(); toast('تم المسح'); render();
  };
  const rb = document.getElementById('restoreBtn');
  if(rb) rb.onclick = () => {
    try{
      const parsed = JSON.parse(document.getElementById('restoreJson').value);
      const base = defaultDB();
      Object.keys(base).forEach(k => { if(parsed[k] !== undefined) base[k] = parsed[k]; });
      DB = base; persist(); toast('✅ تمت الاستعادة'); render();
    }catch(e){ toast('JSON غير صالح', 'error'); }
  };

  const aa = document.getElementById('addAdminForm');
  if(aa) aa.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(aa);
    DB.admins.push({name:f.get('name'), pass:f.get('pass')});
    persist(); toast('✅ تمت الإضافة'); render();
  };
  document.querySelectorAll('[data-del-admin]').forEach(b => {
    b.onclick = () => {
      const i = +b.dataset.delAdmin;
      if(i < 2) return;
      DB.admins.splice(i, 1); persist(); render();
    };
  });

  document.querySelectorAll('[data-toggle-device]').forEach(b => {
    b.onclick = () => {
      const i = +b.dataset.toggleDevice;
      if(DB.devices[i]){ DB.devices[i].allowed = !DB.devices[i].allowed; persist(); render(); }
    };
  });
}

function bindVideoEvents(){
  const shell = document.getElementById('videoShell');
  if(shell){
    shell.addEventListener('contextmenu', e => e.preventDefault());
    const wm = document.createElement('div');
    wm.className = 'watermark';
    wm.textContent = '© د. أحمد سند';
    shell.appendChild(wm);
    setInterval(() => {
      wm.style.top = (10+Math.random()*70)+'%';
      wm.style.right = (10+Math.random()*70)+'%';
    }, 2500);
  }
  const videoExitBtn = document.getElementById('videoExitBtn');
  if(videoExitBtn) videoExitBtn.onclick = () => {
    if(shell && shell.classList.contains('fullscreen')){
      shell.classList.remove('fullscreen');
      const exitFull = document.getElementById('exitFullBtn');
      if(exitFull) exitFull.style.display = 'none';
      if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
    go('studentDash');
  };

  /* ✅ زر التدوير العائم الجديد */
  const rotateFloatBtn = document.getElementById('rotateFloatBtn');
  if(rotateFloatBtn && shell){
    rotateFloatBtn.onclick = () => {
      shell.classList.toggle('rotate-portrait');
      const isPortrait = shell.classList.contains('rotate-portrait');
      rotateFloatBtn.querySelector('span').textContent = isPortrait ? 'عرض أفقي' : 'تدوير';
      toast(isPortrait ? '📱 العرض العمودي' : '🖥️ العرض الأفقي', 'info');
    };
  }

  const fs = document.getElementById('fullscreenBtn');
  const exit = document.getElementById('exitFullBtn');
  const zoomIn = document.getElementById('zoomInBtn');
  const zoomOut = document.getElementById('zoomOutBtn');
  const quality = document.getElementById('qualityBtn');
  let zoomLevel = 1;
  const iframe = () => document.querySelector('#videoShell iframe');

  if(fs && shell){
    fs.onclick = () => {
      shell.classList.add('fullscreen');
      if(exit) exit.style.display = 'inline-flex';
      if(document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    };
  }
  if(exit) exit.onclick = () => {
    shell.classList.remove('fullscreen');
    exit.style.display = 'none';
    zoomLevel = 1;
    const f = iframe();
    if(f) f.style.transform = 'scale(1)';
    if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  };
  if(zoomIn) zoomIn.onclick = () => {
    if(zoomLevel >= 2) return toast('وصلت للحد الأقصى', 'warn');
    zoomLevel = Math.min(2, zoomLevel + 0.15);
    const f = iframe();
    if(f){ f.style.transform = `scale(${zoomLevel})`; f.style.transformOrigin = 'center center'; }
  };
  if(zoomOut) zoomOut.onclick = () => {
    if(zoomLevel <= 1) return toast('وصلت للحد الأدنى', 'warn');
    zoomLevel = Math.max(1, zoomLevel - 0.15);
    const f = iframe();
    if(f){ f.style.transform = `scale(${zoomLevel})`; f.style.transformOrigin = 'center center'; }
  };
  if(quality) quality.onclick = () => toast('🎬 يتم عرض الفيديو بأعلى جودة متاحة تلقائياً', 'info');
}

function openConfirmStart(testId){
  openModal(`<h3>هل أنت مستعد لبدء الاختبار؟</h3>
    <div style="display:flex;gap:12px;margin-top:24px">
      <button class="btn btn-success btn-lg" id="yesStart" style="flex:1">✅ نعم</button>
      <button class="btn btn-danger btn-lg" id="noStart" style="flex:1">❌ لا</button>
    </div>`);
  document.getElementById('yesStart').onclick = () => { closeModal(); startTest(testId); };
  document.getElementById('noStart').onclick = closeModal;
}

function startTest(testId){
  state.currentTest = testId;
  state.testAnswers = {};
  go('testView');
  const t = DB.tests.find(x => x.id === testId);
  let remain = (t.duration||30) * 60;
  clearInterval(state.testTimer);
  setTimeout(() => {
    const el = document.getElementById('testTimer');
    if(!el) return;
    state.testTimer = setInterval(() => {
      if(remain <= 0){ clearInterval(state.testTimer); submitTest(); return; }
      const m = Math.floor(remain/60), s = remain%60;
      el.textContent = `⏱ ${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if(remain <= 60){ el.className = 'timer danger'; }
      else if(remain <= 300){ el.className = 'timer warn'; }
      else { el.className = 'timer'; }
      remain--;
    }, 1000);
  }, 100);
}

function bindTestEvents(){
  document.querySelectorAll('.q-opt').forEach(o => {
    o.onclick = () => {
      document.querySelectorAll(`.q-opt[data-q="${o.dataset.q}"]`).forEach(x => x.classList.remove('selected'));
      o.classList.add('selected');
      state.testAnswers[o.dataset.q] = +o.dataset.o;
      const radio = o.querySelector('input[type="radio"]');
      if(radio) radio.checked = true;
    };
  });
  const st = document.getElementById('submitTest');
  if(st) st.onclick = () => { if(confirm('تسليم؟')) submitTest(); };
}

function submitTest(){
  clearInterval(state.testTimer);
  const t = DB.tests.find(x => x.id === state.currentTest);
  if(!t || !state.student) return;
  let score = 0, total = 0;
  const details = [];
  (t.questions||[]).forEach((q, i) => {
    total += q.points||1;
    const a = state.testAnswers[i];
    const ok = a === q.correct;
    if(ok) score += q.points||1;
    details.push({q:q.text, selected:a!=null?q.options[a]:'-', correct:q.options[q.correct], isCorrect:ok});
  });
  DB.results.push({id:uid(), userPhone:state.student.phone, testId:t.id, score, total, date:fmtDate(now())+' '+fmtTime(now()), details});
  log('اختبار: '+t.name, state.student.phone);
  persist();
  go('studentDash');
  const pct = Math.round(score/total*100);
  setTimeout(() => openModal(`<h3>📊 نتيجتك</h3>
    <div style="text-align:center;font-size:2.2rem;margin:24px 0;color:var(--neon);font-weight:900;font-family:'Orbitron','Playfair Display',serif">${score} / ${total}</div>
    <div style="text-align:center;font-size:1.1rem;margin-bottom:18px">النسبة: <b style="color:${pct>=50?'#67e8f9':'#38bdf8'}">${pct}%</b></div>
    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
    <p style="text-align:center;color:var(--txt-2);font-size:.85rem;margin-top:18px">تم تسجيل النتيجة</p>`), 300);
}

function showReview(id){
  const r = DB.results.find(x => x.id === id);
  if(!r) return;
  openModal(`<h3>📋 المراجعة</h3>
    <div style="color:var(--txt-2);margin-bottom:18px;font-size:.85rem">النتيجة: <b style="color:var(--neon)">${r.score}/${r.total}</b></div>
    ${r.details.map((d, i) => `
      <div class="q-box ${d.isCorrect?'correct':'wrong'}">
        <b style="font-size:.88rem">س${i+1}. ${esc(d.q)}</b>
        <div style="margin-top:10px;font-size:.82rem;line-height:1.95">
          <div>إجابتك: <span style="color:${d.isCorrect?'#67e8f9':'#38bdf8'}">${esc(d.selected)}</span></div>
          <div>الصحيحة: <span style="color:#67e8f9">${esc(d.correct)}</span></div>
        </div>
      </div>`).join('')}`);
}

/* ═══════════════════════════════════════════════════════════════
   جسيمات — عدد أقل بشكل كبير على الموبايل والتابلت
   ═══════════════════════════════════════════════════════════════ */
(function spawnParticles(){
  const bg = document.getElementById('physicsBg');
  if(!bg) return;
  const w = window.innerWidth;
  const isPhone = w <= 480;
  const isTablet = w <= 1024;
  // على الموبايل الصغير: مفيش جسيمات خالص (CSS بيخفيها برضه)
  if(isPhone) return;
  const count = isTablet ? 6 : 20;
  for(let i = 0; i < count; i++){
    const p = document.createElement('div');
    p.className = 'float-particle';
    p.style.left = Math.random()*100+'%';
    p.style.bottom = (-Math.random()*20)+'%';
    p.style.animationDuration = (8+Math.random()*14)+'s';
    p.style.animationDelay = (-Math.random()*20)+'s';
    const size = 2+Math.random()*3;
    p.style.width = size+'px';
    p.style.height = size+'px';
    if(Math.random() > 0.7) p.style.background = '#8b5cf6';
    bg.appendChild(p);
  }
})();

document.addEventListener('visibilitychange', () => {
  const bg = document.getElementById('physicsBg');
  if(bg) bg.style.display = document.hidden ? 'none' : 'block';
});

let scrollTimer = null;
window.addEventListener('scroll', () => {
  document.body.classList.add('scrolling');
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    document.body.classList.remove('scrolling');
  }, 150);
}, {passive:true});

(async function init(){
  const loading = document.getElementById('loadingScreen');
  try{
    const local = localStorage.getItem(DB_KEY);
    if(local) DB = JSON.parse(local);
  }catch(e){}
  await loadFromServer();
  if(loading) loading.style.display = 'none';
  render();
  setInterval(syncFromServer, 5000);
})();