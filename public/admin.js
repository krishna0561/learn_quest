const $ = id => document.getElementById(id);

async function api(url, options={}) {
  const res = await fetch(url, options);
  let data={}; try{data=await res.json();}catch{}
  if(!res.ok) throw new Error(data.error||'Request failed.');
  return data;
}

function clearForm(){
  $('questionId').value='';$('formTitle').textContent='Add question';$('qSubject').value='';$('qTopic').value='';$('qDifficulty').value='Medium';$('qPoints').value='1';$('qText').value='';$('qA').value='';$('qB').value='';$('qC').value='';$('qD').value='';$('qAnswer').value='0';$('qExplanation').value='';$('questionFormError').textContent='';$('saveQuestion').textContent='Save question';
}
function fillForm(q){
  $('questionId').value=q._id;$('formTitle').textContent='Edit question';$('qSubject').value=q.subject;$('qTopic').value=q.topic;$('qDifficulty').value=q.difficulty;$('qPoints').value=q.points;$('qText').value=q.question;$('qA').value=q.options[0]||'';$('qB').value=q.options[1]||'';$('qC').value=q.options[2]||'';$('qD').value=q.options[3]||'';$('qAnswer').value=q.answer;$('qExplanation').value=q.explanation||'';$('saveQuestion').textContent='Update question';window.scrollTo({top:0,behavior:'smooth'});
}
function renderQuestions(items){
  const box=$('questionTable');
  if(!items.length){box.innerHTML='<div class="empty">No questions yet.</div>';return;}
  box.innerHTML=items.map(q=>`<article class="q-row"><div class="q-main"><div class="chips"><span>${escapeHtml(q.subject)}</span><span>${escapeHtml(q.difficulty)}</span><span>${q.points} pt</span></div><strong>${escapeHtml(q.question)}</strong><small>A. ${escapeHtml(q.options[0])} &nbsp; B. ${escapeHtml(q.options[1])} &nbsp; C. ${escapeHtml(q.options[2])} &nbsp; D. ${escapeHtml(q.options[3])}</small><small>Correct: ${String.fromCharCode(65+q.answer)} · ${escapeHtml(q.topic)}</small></div><div class="q-actions"><button class="ghost edit-btn" data-id="${q._id}">Edit</button><button class="delete delete-btn" data-id="${q._id}">Delete</button></div></article>`).join('');
  box.querySelectorAll('.edit-btn').forEach(btn=>{const q=items.find(x=>x._id===btn.dataset.id);btn.addEventListener('click',()=>fillForm(q));});
  box.querySelectorAll('.delete-btn').forEach(btn=>btn.addEventListener('click',()=>deleteQuestion(btn.dataset.id)));
}
function escapeHtml(v){return String(v??'').replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
async function loadQuestions(){const data=await api('/api/admin/questions');renderQuestions(data);}
async function loadDashboard(){const data=await api('/api/admin/dashboard');$('adminQuestionCount').textContent=data.questions;$('adminUserCount').textContent=data.users;$('adminAttemptCount').textContent=data.attempts;}
async function openDashboard(){ $('adminLogin').classList.add('hidden');$('adminDashboard').classList.remove('hidden');await Promise.all([loadDashboard(),loadQuestions()]); }
async function checkAdmin(){try{const data=await api('/api/admin/me');if(data.loggedIn)await openDashboard();}catch{}}

$('adminLoginForm').addEventListener('submit',async e=>{e.preventDefault();$('adminLoginError').textContent='';try{await api('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('adminPassword').value})});await openDashboard();}catch(err){$('adminLoginError').textContent=err.message;}});
$('adminLogout').addEventListener('click',async()=>{await api('/api/admin/logout',{method:'POST'});location.reload();});
$('clearForm').addEventListener('click',clearForm);$('refreshQuestions').addEventListener('click',async()=>{await loadDashboard();await loadQuestions();});
$('questionForm').addEventListener('submit',async e=>{e.preventDefault();$('questionFormError').textContent='';const payload={subject:$('qSubject').value,topic:$('qTopic').value,difficulty:$('qDifficulty').value,points:Number($('qPoints').value),question:$('qText').value,options:[$('qA').value,$('qB').value,$('qC').value,$('qD').value],answer:Number($('qAnswer').value),explanation:$('qExplanation').value};const id=$('questionId').value;try{await api(id?`/api/admin/questions/${id}`:'/api/admin/questions',{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});clearForm();await loadDashboard();await loadQuestions();}catch(err){$('questionFormError').textContent=err.message;}});
async function deleteQuestion(id){if(!confirm('Delete this question from MongoDB?'))return;try{await api(`/api/admin/questions/${id}`,{method:'DELETE'});await loadDashboard();await loadQuestions();}catch(err){alert(err.message);}}
checkAdmin();
