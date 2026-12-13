const $ = (id) => document.getElementById(id);

const state = {
   quiz: null,
    current: 0,
     answers: [],
      timerId: null,
       remaining: 0,
        user: null
   };
const subjectIcons = { JavaScript: 'JS', HTML: '<>', CSS: '#', MongoDB: 'DB', 'Node.js': 'N' };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[ch]));
}
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(pageId).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === pageId));
  const titles = { dashboardPage: 'Dashboard', historyPage: 'History', accountPage: 'My Account' };
  $('pageTitle').textContent = titles[pageId] || 'Dashboard';
}
function openModal(viewId) { $('quizModal').classList.remove('hidden'); ['setupView','quizView','resultView'].forEach(id => $(id).classList.toggle('hidden', id !== viewId)); }
function closeModal() { clearInterval(state.timerId); $('quizModal').classList.add('hidden'); }
function showToast(message) { const t=$('toast'); t.textContent=message; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); }
function openAuth(tab='login') { $('authModal').classList.remove('hidden'); document.querySelectorAll('[data-auth-tab]').forEach(b=>b.classList.toggle('active', b.dataset.authTab===tab)); $('loginForm').classList.toggle('hidden', tab!=='login'); $('registerForm').classList.toggle('hidden', tab!=='register'); }
function closeAuth(){ $('authModal').classList.add('hidden'); }
function setUser(user){ state.user=user; $('sideUserName').textContent=user.name; $('userBadge').textContent=user.username; $('accountName').value=user.name; $('accountUsername').value=user.username; $('studentName').value=user.name; }

async function api(url, options={}) {
  const res = await fetch(url, options);
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

async function checkAuth() {
  const data = await api('/api/auth/me');
  if (!data.loggedIn) { openAuth('login'); return false; }
  setUser(data.user); await loadDashboard(); return true;
}

async function loadDashboard() {
  try {
    const data = await api('/api/dashboard');
    $('questionCount').textContent = data.questionCount;
    $('attemptCount').textContent = data.attempts;
    $('averageScore').textContent = `${data.average}%`;
    $('bestScore').textContent = `${data.best}%`;
    renderSubjects(data.subjects);
    renderAttempts(data.recent, $('recentAttempts'));
    $('subjectSelect').innerHTML = '<option value="All">All subjects</option>' + data.subjects.map(s=>`<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    loadHistoryPage();
  } catch (err) {
    if (err.message.includes('login')) openAuth('login'); else showToast(err.message);
  }
}

function renderSubjects(subjects) {
  const box=$('subjectCards');
  box.innerHTML = subjects.map((s, i) => `<button class="subject-card" data-subject="${escapeHtml(s)}"><div class="subject-icon">${escapeHtml(subjectIcons[s] || String(i+1))}</div><strong>${escapeHtml(s)}</strong><p>Practice & test</p></button>`).join('');
  box.querySelectorAll('.subject-card').forEach(card=>card.addEventListener('click',()=>openQuizWithSubject(card.dataset.subject)));
}
function scoreClass(p){ return p>=80?'score-green':p>=50?'score-yellow':'score-red'; }
function formatDate(value){ return new Date(value).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}); }
function formatDuration(sec){ const m=Math.floor(sec/60), s=sec%60; return `${m}m ${s}s`; }
function renderAttempts(items, box){
  if(!items.length){box.innerHTML='<div class="attempt-row"><div><strong>No attempts yet</strong><small>Start your first quest to see it here.</small></div></div>';return;}
  box.innerHTML=items.map(x=>`<div class="attempt-row"><div><strong>${escapeHtml(x.subject)} quiz</strong><small>${escapeHtml(x.studentName)} • ${formatDate(x.createdAt)}</small></div><div><span class="pill">${escapeHtml(x.difficulty)}</span></div><div class="attempt-score ${scoreClass(x.percentage)}">${x.percentage}%</div><div><small>${x.score}/${x.total}</small></div></div>`).join('');
}
async function loadHistoryPage(){
  try{
    const data=await api('/api/history?limit=50');
    const box=$('historyList');
    $('historySubjectFilter').innerHTML='<option value="All">All subjects</option>'+[...new Set(data.map(x=>x.subject))].map(s=>`<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    renderHistoryRows(data);
  }catch(err){ if(err.message.includes('login')) openAuth('login'); }
}
function renderHistoryRows(data){
  const filter=$('historySubjectFilter').value; const rows=filter==='All'?data:data.filter(x=>x.subject===filter); const box=$('historyList');
  if(!rows.length){box.innerHTML='<div class="attempt-row">No saved attempts yet.</div>';return;}
  box.innerHTML=rows.map(x=>`<div class="history-row"><div><strong>${escapeHtml(x.studentName)}</strong><span>${formatDate(x.createdAt)}</span></div><div><strong>${escapeHtml(x.subject)}</strong><span>${escapeHtml(x.difficulty)}</span></div><div><strong>${x.score}/${x.total}</strong><span>correct</span></div><div><strong>${x.percentage}%</strong><span>score</span></div><div><strong>${formatDuration(x.durationSeconds)}</strong><span>time</span></div></div>`).join('');
}
function openSetup(){ $('setupError').textContent=''; $('studentName').value=state.user?.name||''; openModal('setupView'); }
function openQuizWithSubject(subject){ openSetup(); $('subjectSelect').value=subject; }

document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>{showPage(btn.dataset.page);if(btn.dataset.page==='historyPage')loadHistoryPage();}));
$('startQuizBtn').addEventListener('click',openSetup); $('startQuizBtn2').addEventListener('click',openSetup); $('viewHistoryBtn').addEventListener('click',()=>{showPage('historyPage');loadHistoryPage();});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeModal));
$('quizModal').addEventListener('click',e=>{if(e.target.id==='quizModal')closeModal();});
document.querySelectorAll('[data-auth-close]').forEach(b=>b.addEventListener('click',closeAuth));
document.querySelectorAll('[data-auth-tab]').forEach(b=>b.addEventListener('click',()=>openAuth(b.dataset.authTab)));
$('authModal').addEventListener('click',e=>{if(e.target.id==='authModal')closeAuth();});

$('loginForm').addEventListener('submit', async e=>{
  e.preventDefault(); $('loginError').textContent='';
  try{ const form=new FormData(e.target); const data=await api('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(form))}); setUser(data.user); closeAuth(); await loadDashboard(); showToast('Welcome back!'); }catch(err){ $('loginError').textContent=err.message; }
});
$('registerForm').addEventListener('submit', async e=>{
  e.preventDefault(); $('registerError').textContent='';
  try{ const form=new FormData(e.target); const data=await api('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(form))}); setUser(data.user); closeAuth(); await loadDashboard(); showToast('Account created.'); }catch(err){ $('registerError').textContent=err.message; }
});
$('logoutBtn').addEventListener('click', async()=>{await api('/api/auth/logout',{method:'POST'}); state.user=null; $('sideUserName').textContent='Guest'; $('userBadge').textContent='Guest'; openAuth('login');});

$('beginQuizBtn').addEventListener('click', startQuiz);
async function startQuiz(){
  const studentName=$('studentName').value.trim(), subject=$('subjectSelect').value, difficulty=$('difficultySelect').value, questionCount=Number($('questionSelect').value), durationMinutes=Number($('durationSelect').value);
  if(!studentName){$('setupError').textContent='Please enter your name.';return;}
  $('setupError').textContent=''; $('beginQuizBtn').disabled=true;
  try{
    const data=await api('/api/quiz/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({studentName,subject,difficulty,questionCount,durationMinutes})});
    state.quiz=data;state.current=0;state.answers=new Array(data.questions.length);state.remaining=Math.max(0,Math.floor((new Date(data.expiresAt)-Date.now())/1000));
    renderQuiz();startTimer();openModal('quizView');
  }catch(err){$('setupError').textContent=err.message;}finally{$('beginQuizBtn').disabled=false;}
}
function startTimer(){clearInterval(state.timerId);updateTimer();state.timerId=setInterval(()=>{state.remaining--;updateTimer();if(state.remaining<=0){clearInterval(state.timerId);submitQuiz(true);}},1000);}
function updateTimer(){const m=Math.floor(state.remaining/60),s=state.remaining%60;$('timer').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;$('timer').classList.toggle('warning',state.remaining<=60);}
function renderQuiz(){
  const q=state.quiz.questions[state.current], selected=state.answers[state.current];
  $('quizMeta').textContent=`${q.subject.toUpperCase()} • ${q.difficulty.toUpperCase()}`;$('quizCounter').textContent=`Question ${state.current+1} of ${state.quiz.questions.length}`;
  $('quizProgress').style.width=`${((state.current+1)/state.quiz.questions.length)*100}%`;$('topicBadge').textContent=q.topic;$('difficultyBadge').textContent=q.difficulty;$('pointsBadge').textContent=`${q.points} point${q.points>1?'s':''}`;$('quizQuestion').textContent=q.question;
  $('quizOptions').innerHTML=q.options.map((o,i)=>`<button class="quiz-option ${selected===i?'selected':''}" data-i="${i}"><span class="option-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(o)}</span></button>`).join('');
  $('quizOptions').querySelectorAll('.quiz-option').forEach(btn=>btn.addEventListener('click',()=>{state.answers[state.current]=Number(btn.dataset.i);renderQuiz();}));
  $('prevBtn').disabled=state.current===0;$('nextBtn').textContent=state.current===state.quiz.questions.length-1?'Submit quiz ✓':'Next question →';
}
$('prevBtn').addEventListener('click',()=>{if(state.current>0){state.current--;renderQuiz();}});
$('nextBtn').addEventListener('click',()=>{if(state.current<state.quiz.questions.length-1){state.current++;renderQuiz();}else{submitQuiz(false);}});

async function submitQuiz(autoSubmit){
  clearInterval(state.timerId);$('nextBtn').disabled=true;
  try{
    const answers=state.quiz.questions.map((q,i)=>({questionId:q._id,answer:state.answers[i]})).filter(x=>Number.isInteger(x.answer));
    const data=await api('/api/quiz/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({quizId:state.quiz.quizId,answers,studentName:state.user.name})});
    renderResult(data);openModal('resultView');if(autoSubmit)showToast('Time is up — your quiz was submitted.');
  }catch(err){showToast(err.message||'Could not save result.');$('nextBtn').disabled=false;}
}
function renderResult(data){
  $('resultHeading').textContent=data.percentage>=80?'Excellent progress!':data.percentage>=50?'Good work!':'Keep practicing!';$('resultSummary').textContent=`${escapeHtml(data.studentName)}, you completed ${escapeHtml(data.subject)} with ${data.pointsEarned} out of ${data.totalPoints} points.`;
  $('resultPercent').textContent=`${data.percentage}%`;$('resultCorrect').textContent=data.correct;$('resultIncorrect').textContent=data.incorrect;$('resultUnanswered').textContent=data.unanswered;$('resultPoints').textContent=`${data.pointsEarned}/${data.totalPoints}`;$('resultTime').textContent=`Time: ${formatDuration(data.durationSeconds)}`;
  $('reviewList').innerHTML=data.review.map((r,i)=>`<div class="review-row"><div class="review-q">${i+1}. ${escapeHtml(r.question)}</div><div class="review-state ${r.isCorrect?'correct':'wrong'}">${r.isCorrect?'✓ Correct':'✗ Needs review'}${r.selected===null?' • Skipped':''}</div><div class="review-exp">${escapeHtml(r.explanation)}</div></div>`).join('');
  $('nextBtn').disabled=false;loadDashboard();
}

$('historySubjectFilter').addEventListener('change',()=>loadHistoryPage());
$('saveAccountBtn').addEventListener('click',async()=>{try{const data=await api('/api/account',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('accountName').value})});setUser(data.user);showToast('Name updated.');}catch(err){showToast(err.message);}});
$('deleteAccountBtn').addEventListener('click',async()=>{if(!confirm('Delete your account and quiz history permanently?'))return;try{await api('/api/account',{method:'DELETE'});showToast('Account deleted.');setTimeout(()=>location.reload(),500);}catch(err){showToast(err.message);}});

checkAuth();
