const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date().toLocaleDateString('sv');
// exercício: [nome, tipo de rastreamento pela câmera (opcional)]
const G={peito:{n:'Peito',e:'💪',x:[['Flexão','push'],['Flexão inclinada'],['Crucifixo no chão']]},
costas:{n:'Costas',e:'🦾',x:[['Superman'],['Remada com mochila'],['Prancha reversa']]},
pernas:{n:'Pernas',e:'🦵',x:[['Agachamento','squat'],['Afundo'],['Elevação de panturrilha']]},
ombros:{n:'Ombros',e:'🏋️',x:[['Flexão pike'],['Elevação lateral'],['Prancha']]},
bracos:{n:'Braços',e:'💥',x:[['Rosca direta','curl'],['Mergulho no banco'],['Flexão diamante']]},
abdomen:{n:'Abdômen',e:'🔥',x:[['Abdominal'],['Prancha'],['Elevação de pernas']]}};
const ROT=['peito','pernas','costas','rest','ombros','bracos','abdomen'];
const cfg=a=>a<=15?{s:2,r:8}:a<=17?{s:3,r:10}:{s:4,r:12}; // treino adaptado pela idade
let S={p:null,day:0,xp:0,streak:0,lastTrain:'',water:0,waterOn:false,waterMin:60,lastWater:Date.now(),time:'',lastNotif:'',sess:null};
let tab='home',mission=null,swReg=null;
const save=()=>DB.set('S',{...S,sess:null});
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)}

// ---------- Notificações + som ----------
let ac,beepT;
function unlock(){ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}
function beepStart(){unlock();if(beepT)return;const b=()=>{const o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);o.frequency.value=880;g.gain.value=.25;o.start();o.stop(ac.currentTime+.3);navigator.vibrate&&navigator.vibrate(300)};b();beepT=setInterval(b,700)}
function beepStop(){clearInterval(beepT);beepT=0}
async function notify(title,body,tag){
 if(!('Notification' in window)||Notification.permission!=='granted')return;
 const opt={body,tag,requireInteraction:true,vibrate:[200,100,200]};
 if(swReg)swReg.showNotification(title,opt);else new Notification(title,opt)}
async function enableNotif(){unlock();const r=await Notification.requestPermission();toast(r==='granted'?'Notificações ativadas ✅':'Permissão negada ❌');render()}

// ---------- Missão da água ----------
function waterMission(){
 if(mission)return;mission=Math.random().toString(36).slice(2,6).toUpperCase();
 const ok='Notification' in window&&Notification.permission==='granted';
 notify('💧 Hora de beber água!','Código da missão: '+mission+' — toque e digite no app','water');beepStart();
 $('#modal').innerHTML=`<div class="box" id="mbox"><h1>💧 Missão da água</h1>
 <p class="mut">${ok?'Digite o código que apareceu na notificação pra parar o alarme.':'Notificação desligada. Código: <b>'+mission+'</b>'}</p>
 <input id="code" maxlength="4" autocomplete="off"><button class="btn" onclick="checkCode()">Confirmar</button></div>`}
function checkCode(){
 if($('#code').value.trim().toUpperCase()===mission){beepStop();mission=null;S.water++;S.lastWater=Date.now();S.xp+=5;save();
  $('#modal').innerHTML='';toast('Agora bebe a água! 💧 +5 XP');render()}
 else{const b=$('#mbox');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');$('#code').value=''}}

// ---------- Agendador (checa a cada 15s) ----------
setInterval(()=>{if(!S.p)return;const hm=new Date().toTimeString().slice(0,5);
 if(S.time&&hm===S.time&&S.lastNotif!==today()){S.lastNotif=today();save();notify('⏰ Hora do treino!','Bora, '+S.p.name+'! Toque pra abrir o FitQuest','treino');toast('⏰ Hora do treino!')}
 if(S.waterOn&&!mission&&Date.now()-S.lastWater>=S.waterMin*60000)waterMission()},15000);

// ---------- Telas ----------
function onboarding(){$('#app').innerHTML=`<h1>🔥 FitQuest</h1><p class="mut">Cria seu perfil pra montar seu modo carreira.</p>
 <label>Seu nome</label><input id="n"><label>Sua idade</label><input id="a" type="number" min="10" max="80">
 <label>Que horas você quer treinar?</label><input id="t" type="time">
 <button class="btn" onclick="createProfile()">Começar</button>`;$('#nav').innerHTML=''}
function createProfile(){const n=$('#n').value.trim(),a=+$('#a').value;
 if(!n||a<10||a>80)return toast('Preenche nome e idade direitinho');
 S.p={name:n,age:a};S.time=$('#t').value;save();enableNotif()}
const views={
home:()=>`<h1>Fala, ${esc(S.p.name)} 👊</h1><p class="mut">O que você quer treinar hoje?</p><div class="grid">${
 Object.entries(G).map(([k,v])=>`<button class="card" onclick="start('${k}')"><span>${v.e}</span>${v.n}</button>`).join('')}</div>`,
career:()=>{const g=ROT[S.day%7],c=cfg(S.p.age),lvl=Math.floor(S.xp/100)+1;
 return `<h2>Modo Carreira</h2><h1>Nível ${lvl}</h1><div class="bar"><i style="width:${S.xp%100}%"></i></div>
 <p class="mut">${S.xp%100}/100 XP · 🔥 ${S.streak} dias seguidos · Dia ${S.day+1}</p>
 <div class="week">${ROT.map((r,i)=>`<span class="${i==S.day%7?'now':''}">${r=='rest'?'😴':G[r].e}</span>`).join('')}</div>
 <div class="box">${g=='rest'?'<h1>Dia de descanso 😴</h1><p class="mut">Músculo cresce descansando.</p><button class="btn" onclick="rest()">Descansei (+10 XP)</button>'
 :`<h1>Hoje: ${G[g].n} ${G[g].e}</h1><p class="mut">Plano pra ${S.p.age} anos: ${c.s} séries de ${c.r} reps por exercício.${S.p.age<=15?' Foco na técnica, sem peso extra.':''}</p><button class="btn" onclick="start('${g}',true)">Começar treino</button>`}</div>`},
profile:()=>{const ok='Notification' in window&&Notification.permission==='granted';
 return `<h1>👤 ${esc(S.p.name)}, ${S.p.age} anos</h1><p class="mut">Nível ${Math.floor(S.xp/100)+1} · ${S.xp} XP · 💧 ${S.water} copos</p>
 <div class="box"><label>Horário do treino</label><input type="time" value="${S.time}" onchange="S.time=this.value;S.lastNotif='';save();toast('Horário salvo ⏰')">
 <label>Lembrete de água</label><select onchange="S.waterOn=this.value!=='0';if(S.waterOn)S.waterMin=+this.value;S.lastWater=Date.now();save()">
 ${[['0','Desligado'],['1','A cada 1 min (teste)'],['30','A cada 30 min'],['60','A cada 1 hora'],['120','A cada 2 horas']].map(([v,t])=>`<option value="${v}" ${(S.waterOn?S.waterMin+'':'0')==v?'selected':''}>${t}</option>`).join('')}</select>
 <button class="btn ${ok?'alt':''}" onclick="enableNotif()">${ok?'🔔 Notificações ativas':'🔔 Ativar notificações'}</button>
 <button class="btn alt" onclick="notify('Teste 🔔','Funcionando!','t');beepStop()">Testar notificação</button></div>
 <h2>Histórico</h2><div id="hist" class="mut">...</div><button class="link" onclick="if(confirm('Apagar tudo?'))DB.clear()">Apagar meus dados</button>`}};
async function render(){
 if(!S.p)return onboarding();
 if(S.sess){$('#nav').innerHTML='';return $('#app').innerHTML=sessionView()}
 $('#app').innerHTML=views[tab]();
 $('#nav').innerHTML=[['home','🏠 Treinar'],['career','🏆 Carreira'],['profile','👤 Perfil']].map(([k,t])=>`<button class="${tab==k?'on':''}" onclick="tab='${k}';render()">${t}</button>`).join('');
 if(tab=='profile'){const l=(await DB.logs()).slice(-10).reverse();$('#hist').innerHTML=l.length?l.map(x=>`<div class="box">${x.date} · ${G[x.g].n} · ${x.reps} reps</div>`).join(''):'Nenhum treino ainda.'}}

// ---------- Sessão de treino ----------
const tgt=()=>cfg(S.p.age).s*cfg(S.p.age).r;
function start(g,career){S.sess={g,i:0,count:0,career:!!career,reps:0};render()}
function sessionView(){const s=S.sess,ex=G[s.g].x[s.i];
 return `<h2>${G[s.g].n} · ${s.i+1}/3</h2><h1>${ex[0]}</h1><div class="count"><b id="cnt">${s.count}</b>/${tgt()}</div>
 ${ex[1]?`<div class="cam" id="cam"><video id="vid" playsinline muted></video><canvas id="cv"></canvas></div>
 <button class="btn alt" onclick="cam('${ex[1]}')">📷 Ativar câmera (rastreia seu corpo)</button><p class="mut" id="hint">Fica de lado e deixa o corpo todo aparecendo.</p>`:''}
 <button class="btn alt" onclick="rep()">+1 repetição (manual)</button>
 <button class="btn" onclick="next()">${s.i<2?'Próximo exercício →':'Finalizar 🏁'}</button><button class="link" onclick="quit()">Sair</button>`}
function rep(){const s=S.sess;s.count++;s.reps++;$('#cnt').textContent=s.count;navigator.vibrate&&navigator.vibrate(40);if(s.count==tgt())toast('Meta batida! 🎯')}
function quit(){stopCam();S.sess=null;render()}
function next(){stopCam();const s=S.sess;if(s.i<2){s.i++;s.count=0;render()}else finish()}
async function finish(){const s=S.sess;await DB.addLog({date:today(),g:s.g,reps:s.reps});
 const y=new Date(Date.now()-864e5).toLocaleDateString('sv');
 if(S.lastTrain!==today())S.streak=S.lastTrain===y?S.streak+1:1;S.lastTrain=today();
 S.xp+=40+(s.career?30:0);if(s.career)S.day++;S.sess=null;await save();toast('Treino salvo! +'+(s.career?70:40)+' XP 💪');tab='career';render()}
async function rest(){S.xp+=10;S.day++;await save();toast('Descanso registrado 😴');render()}

// ---------- Câmera + rastreamento do corpo (MediaPipe Pose) ----------
const TRI={push:[[11,13,15],[12,14,16]],curl:[[11,13,15],[12,14,16]],squat:[[23,25,27],[24,26,28]]};
const TH={push:[90,155],squat:[100,160],curl:[50,150]}; // [dobrado, estendido]
const ang=(a,b,c)=>{let d=Math.abs((Math.atan2(c.y-b.y,c.x-b.x)-Math.atan2(a.y-b.y,a.x-b.x))*180/Math.PI);return d>180?360-d:d};
let pose,stream,running=false;
async function cam(type){
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}})}catch(e){return toast('Libera a câmera no navegador')}
 const v=$('#vid'),cv=$('#cv');v.srcObject=stream;await v.play();$('#cam').classList.add('on');$('#hint').textContent='Carregando rastreamento...';
 if(typeof Pose==='undefined')return $('#hint').textContent='Sem internet pra carregar o rastreamento. Use o botão manual.';
 let stage='up';
 pose=new Pose({locateFile:f=>'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/'+f});
 pose.setOptions({modelComplexity:0,smoothLandmarks:true,minDetectionConfidence:.5,minTrackingConfidence:.5});
 pose.onResults(r=>{cv.width=v.videoWidth;cv.height=v.videoHeight;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);
  const L=r.poseLandmarks;if(!L)return;$('#hint').textContent='Rastreando ✅';
  const t=TRI[type].map(tr=>tr.map(i=>L[i])).sort((a,b)=>b.reduce((s,p)=>s+p.visibility,0)-a.reduce((s,p)=>s+p.visibility,0))[0];
  if(t.some(p=>p.visibility<.5))return;
  x.strokeStyle='#39ff88';x.lineWidth=5;x.beginPath();t.forEach((p,i)=>i?x.lineTo(p.x*cv.width,p.y*cv.height):x.moveTo(p.x*cv.width,p.y*cv.height));x.stroke();
  const a=ang(...t),[lo,hi]=TH[type];
  if(a<lo&&stage==='up')stage='down';else if(a>hi&&stage==='down'){stage='up';rep()}});
 running=true;(async function loop(){if(!running)return;await pose.send({image:v});requestAnimationFrame(loop)})()}
function stopCam(){running=false;stream&&stream.getTracks().forEach(t=>t.stop());stream=null;pose&&pose.close&&pose.close();pose=null}

// ---------- Início ----------
(async()=>{await DB.init();const d=await DB.get('S');if(d)S={...S,...d};
 if('serviceWorker' in navigator)try{swReg=await navigator.serviceWorker.register('sw.js')}catch(e){}
 document.addEventListener('click',()=>{if(!ac)unlock()},{once:true});render()})();
