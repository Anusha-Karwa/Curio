/* ===== Curio · shell, routing (back button works), theme ===== */
let view = "home", P = {}, MODAL = null, entering = false, ignoreHash = null;
const NAV = [["home",ICON.home,"Home"],["learn",ICON.learn,"Learn"],["play",ICON.play,"Play"],["focus",ICON.focus,"Focus"],["plan",ICON.plan,"Plan"],["saved",ICON.saved,"Saved"],["rewards",ICON.gift,"Rewards"],["lab",ICON.lab,"AI Lab"]];
const SUB = {game:"play", lesson:"learn", topic:"learn", formulas:"learn", cards:"learn", revise:"learn", battle:"play", sprint:"play"};
const hashOf = (v,p={}) => (v==="lab") ? `lab-${p.tab||"audit"}` : (v==="game" && p.g) ? `game-${p.g}` : (["topic","formulas","cards","lesson"].includes(v) && p.t) ? `${v}-${p.t}` : v;
function parseHash(h){ const lb=h.match(/^(?:lab-)?(audit|qa|build)$/); if (lb) return {v:"lab", p:{tab:lb[1]}}; if (h==="lab") return {v:"lab", p:{tab:"audit"}}; const g=h.match(/^game-([a-z]+)$/); if (g && GAMES[g[1]]) return {v:"game", p:{g:g[1]}}; const m=h.match(/^(topic|formulas|cards|lesson)-([A-Z]+)$/); if (m && TOPICS[m[2]]) return {v:m[1], p:{t:m[2]}}; return {v: h||"home", p:{}}; }
const isAdminPath = () => /\/admin\/?$/.test(location.pathname) || location.hash==="#admin";
function go(v, params={}){
  MODAL = null; if (typeof REC_SOURCE!=="undefined") REC_SOURCE=null; view=v; P=params; entering=true;
  const h=hashOf(v,params);
  if (location.hash.slice(1)!==h) { ignoreHash=h; try { location.hash=h; } catch(e){} }
  render(); window.scrollTo(0,0);
}
window.addEventListener("hashchange", () => {
  const h=location.hash.slice(1);
  if (h===ignoreHash) { ignoreHash=null; return; }
  const r=parseHash(h);
  if (view==="quiz" && T && r.v!=="quiz") { clearInterval(window.QT); T=null; }
  if ((r.v==="quiz" && !T) || (r.v==="report" && !R)) { go("home"); return; }
  if (r.v==="game" && GM && GM.g===r.p.g && GM.done===false && view!=="game") { GM=null; }
  MODAL=null; view=r.v; P=r.p; entering=true; render(); window.scrollTo(0,0);
});
/* theme */
function applyTheme(){ let t=null; try{ t=localStorage.getItem("curio.theme"); }catch(e){} if (t) document.documentElement.setAttribute("data-theme", t); }
function isDark(){ const t=document.documentElement.getAttribute("data-theme"); return t ? t==="dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
function toggleTheme(){ const t=isDark()?"light":"dark"; document.documentElement.setAttribute("data-theme", t); try{ localStorage.setItem("curio.theme", t); }catch(e){} render(); }
applyTheme();
function toast(msg){ document.querySelectorAll(".toast").forEach(x=>x.remove()); const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), 3200); }
const themeBtn = () => `<button class="iconbtn" onclick="toggleTheme()" aria-label="Switch to ${isDark()?"light":"dark"} mode" title="${isDark()?"Light":"Dark"} mode">${isDark()?ICON.sun:ICON.moon}</button>`;
function renderNav(){
  const bare = view==="quiz" || view==="onboard" || view==="admin" || (!S.onboarded && view==="lab");
  const side=$("side"); side.hidden = bare; $("stage").classList.toggle("full", bare);
  if (bare) return;
  const active = SUB[view]||view, sj=SUBJECTS[CUR_SUBJECT];
  side.innerHTML = `<div class="row between siderow" style="flex-wrap:nowrap"><button class="logo" onclick="go('home')"><span class="mk">c</span><span>curio</span></button>${bellBtn()}</div>
    <button class="subj" onclick="openModal('subject')"><span class="temoji" style="width:40px;height:40px;background:var(--surface)">${sj.e}</span><span><b>${sj.short}</b><span>${sj.grade} · switch subject ▾</span></span></button>
    ${NAV.map(([k,ic,l])=>`<button class="nav ${active===k?"on":""}" onclick="go('${k}')"><span class="ic">${ic}</span>${l}</button>`).join("")}
    <div class="sidefoot"><button class="statrow" onclick="go('rewards')" title="Streak, coins and bolts. Open Rewards"><b title="Day streak">🔥 ${odo("s1",S.streak)}</b><b title="Coins">🪙 ${odo("s2",S.credits)}</b><b title="Bolts (spend on coupons)">⚡ ${odo("s3",bolts())}</b></button>
      <div class="row" style="gap:8px">${themeBtn()}<button class="iconbtn" onclick="openModal('settings')" aria-label="Settings" title="Settings">${GEAR}</button><button class="tlink" style="margin-left:auto" onclick="go('admin')">Teacher login</button></div></div>`;
}
function mobTop(){ return `<div class="mobtop"><button class="logo" style="padding:0" onclick="go('home')"><span class="mk">c</span><span>curio</span></button><div class="row" style="gap:6px"><button class="pill" onclick="go('rewards')">⚡ ${bolts()}</button>${bellBtn()}${themeBtn()}<button class="iconbtn" onclick="openModal('settings')" aria-label="Settings">${GEAR}</button></div></div>`; }
function backBtn(label, v, p={}){ return `<button class="back" onclick="go('${v}',${JSON.stringify(p).replace(/"/g,"'")})">← ${label}</button>`; }
function pills(){ return ""; }
function render(){
  if (isAdminPath() && view!=="admin" && !render._admin) { render._admin=true; view="admin"; }
  { const m=location.pathname.match(/\/(audit|qa|build)\/?$/); if (m && !render._lab) { render._lab=true; view="lab"; P={tab:m[1]}; } }
  if (!S.onboarded && !["quiz","report","admin","lab"].includes(view)) view = "onboard";
  renderNav();
  const fn = {home:vHome, onboard:vOnboard, learn:vLearn, topic:vTopic, quiz:vQuiz, report:vReport, revise:vRevise, formulas:vFormulas, cards:vCards, play:vPlay, battle:vBattle, sprint:vSprint, focus:vFocus, plan:vPlan, admin:vAdmin, lab:vLab, lesson:vLesson, saved:vSaved, game:vGame, rewards:vRewards}[view] || vHome;
  const pc=$("peekcard"); if (pc) pc.style.opacity=0;
  const app=$("app");
  app.innerHTML = (["quiz","onboard","admin","focus"].includes(view)?"":mobTop()) + fn();
  if (entering) { pikuOnView(); entering=false; app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter"); clearTimeout(render._t); render._t=setTimeout(()=>app.classList.remove("enter"),900); }
  if (view==="quiz") bindQuiz();
  if (view==="battle") battleTick();
  let m=$("modal"); if (!m){ m=document.createElement("div"); m.id="modal"; document.body.appendChild(m); }
  m.innerHTML = MODAL ? modalHTML() : "";
  if (MODAL==="redeem") initScratch();
  updatePiku(); postRender();
  const hs=$("hmscroll"); if (hs) hs.scrollLeft=hs.scrollWidth;
}

/* ---------- sheets (modals) ---------- */
function openModal(k){ MODAL=k; render(); }
function closeModal(){ MODAL=null; render(); }
function modalHTML(){
  let body="";
  if (MODAL==="weak") {
    const all = [...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b)).slice(0,3);
    body = `<div class="row between"><h2>Practise weakest concepts</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
      <p class="small muted">Pick one chapter to focus on, or mix your weakest concepts from every chapter.</p>
      <button class="opt-row" onclick="startWeak('ALL')"><span class="temoji">🌈</span><span class="col" style="gap:2px"><b>All chapters</b><span class="tiny muted">${all.map(c=>`${CONCEPTS[c].n} ${pct(mastery(c))}%`).join(" · ")}</span></span></button>
      ${TOPIC_LIST.map(t=>{const w=[...TOPIC_CONCEPTS(t)].sort((a,b)=>mastery(a)-mastery(b)).slice(0,2);return `<button class="opt-row" onclick="startWeak('${t}')"><span class="temoji">${TOPICS[t].e}</span><span class="col" style="gap:2px;flex:1"><b>${TOPICS[t].n}</b><span class="tiny muted">Weakest: ${w.map(c=>`${CONCEPTS[c].n} ${pct(mastery(c))}%`).join(" · ")}</span></span><span class="ring" style="--p:${pct(topicMastery(t))};--c:${masteryColor(topicMastery(t))};width:44px;height:44px"><b style="font-size:.75rem">${pct(topicMastery(t))}</b></span></button>`}).join("")}`;
  }
  if (MODAL==="subject") {
    body = `<div class="row between"><h2>Choose a subject</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
      ${Object.entries(SUBJECTS).map(([k,s])=>`<button class="opt-row" ${s.live?`onclick="closeModal()"`:"disabled style='opacity:.55;cursor:not-allowed'"}><span class="temoji">${s.e}</span><span class="col" style="gap:2px;flex:1"><b>${s.n}</b><span class="tiny muted">${s.live?`${s.topics.length} chapters · ${s.grade}`:"Coming soon"}</span></span>${k===CUR_SUBJECT?`<span class="chip brand">Current</span>`:""}</button>`).join("")}`;
  }
  if (MODAL==="share") body = shareSheet();
  if (MODAL==="notifs") body = notifSheet();
  if (MODAL==="settings") body = settingsSheet();
  if (MODAL==="redeem") body = redeemSheet();
  return `<div class="scrim" onclick="if(event.target===this)closeModal()"><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`;
}
function startWeak(t){
  const pool = t==="ALL" ? ALLTOPIC : TOPIC_CONCEPTS(t);
  let w = [...pool].sort((a,b)=>effMastery(a)-effMastery(b)).slice(0, t==="ALL"?3:2);
  MODAL=null;
  if (fixOn("stuckBreaker")) { const s=w.find(isStuck); if (s) { toast(`Kuri: ${CONCEPTS[s].n} hasn't moved after 3 sheets. Let's re-read the lesson first 📖`); return go("lesson",{t:CONCEPTS[s].t}); } }
  w = engineRefine(w); logRec("weakest", w);
  startFix(w, `Weakest concepts${t==="ALL"?" · all chapters":" · "+TOPICS[t].n}`);
}

/* ---------- onboarding ---------- */
function vOnboard(){
  return `<div class="row between">${mobTop().replace('class="mobtop"','class="row"')}</div>
  <div class="hero"><div class="col"><span class="eyebrow">Class 10 · Maths</span><h1>Hi! I'm Curio, your maths companion</h1>
  <p class="muted">Most marks are lost to small gaps from earlier classes that nobody spotted. Let's find yours in about 10 minutes, then fix them one by one, at your own pace.</p></div><div class="mascot">🦉</div></div>
  <div class="card col soft">
    <label class="eyebrow" for="nm">What should I call you?</label>
    <input id="nm" placeholder="Your first name" value="${esc(S.name)}" maxlength="24">
    <div class="grid g3" style="margin-top:6px">
      <div class="stat"><b>13</b><span class="muted small">questions from earlier classes</span></div>
      <div class="stat"><b>8</b><span class="muted small">foundation concepts checked</span></div>
      <div class="stat"><b>~10 min</b><span class="muted small">relaxed timer</span></div>
    </div>
    <p class="small muted">The Foundation Check covers ideas from earlier classes (integers, algebra, equations, roots, factorising, ratio, angles, Pythagoras) that Class 10 builds on. Your score decides where your path starts.</p>
    <div class="row"><button class="btn" onclick="S.name=($('nm').value.trim()||'Champ');save();startDiag()">Start Foundation Check →</button>
    <button class="btn ghost sm" onclick="loadDemo()">Load a sample student (demo)</button>
    <button class="btn ghost sm" onclick="go('lab',{tab:'audit'})">🧪 Explore the AI Lab</button></div>
  </div>`;
}

/* ---------- home ---------- */
function nudges(){
  const n = [], t = dayStr(), done = S.lastSheet===t;
  if (!done && S.streak>0 && streakAlive()) n.push(["red","🔥",`Your ${S.streak}-day streak ends tonight. One sheet keeps it alive.`]);
  else if (!done) n.push(["", "👋", `Solve one sheet today to ${S.streak?"restart":"start"} your streak.`]);
  else n.push(["green","✅",`Today's sheet is done. Streak: ${S.streak} day${S.streak>1?"s":""}. See you tomorrow!`]);
  const weakF = FOUND.filter(c=>mastery(c)<0.6 && !S.fixed[c]); if (weakF.length) n.push(["blue","🧱",`Foundation gap: ${CONCEPTS[weakF[0]].n} (${pct(mastery(weakF[0]))}%). It's holding back ${ALLTOPIC.filter(c=>CONCEPTS[c].pre.includes(weakF[0])).length} Class 10 concepts.`]);
  const [h,m] = (S.remind||"18:00").split(":").map(Number); const d=new Date(now());
  if (!done && (d.getHours()>h || (d.getHours()===h && d.getMinutes()>=m))) n.push(["red","⏰",`It's past your study time (${S.remind}). Even five minutes counts!`]);
  return n.slice(0,3);
}
function mySessions(){
  return [...liveSessions, ...S.sessions.filter(s=>!liveSessions.some(l=>l.id===s.id))].filter(s=> s.when > Date.now()-36e5 && ((s.concepts||[s.concept]).some(c=>mastery(c)<0.6) || (s.students||[]).includes(S.name)));
}
function nextStep(t){
  for (let k=1;k<=5;k++){ if ((S.best[`${t}-practice-${k}`]??-1) < PASS) return paperOpen(t,"practice",k) ? `Next: Practice paper ${k}` : `Unlock Practice paper ${k}`; }
  for (let k=1;k<=5;k++){ if ((S.best[`${t}-test-${k}`]??-1) < PASS) return `Next: Test paper ${k}`; }
  return "All papers cleared 🏆";
}
const hourNow = () => new Date(now()).getHours();
const isLate = () => { const h=hourNow(); return h>=21 || h<5; };
const greet = () => { const h=hourNow(); return h<5?"Good night":h<12?"Good morning":h<17?"Good afternoon":h<21?"Good evening":"Good night"; };
function continueTopic(){
  const order=[...TOPIC_LIST].sort((a,b)=>papersDone(b,"practice")-papersDone(a,"practice")||topicMastery(a)-topicMastery(b));
  return order.find(t=>papersDone(t,"practice")<5) || order[0];
}
function todayTasks(){
  const d=dayStr(), today=S.history.filter(h=>dayStr(h.at)===d);
  return [
    {t:"🧠 Daily review", d:"Mixed questions from every chapter", done:today.some(h=>h.kind==="review"), fn:"startReview()"},
    {t:"📘 One paper", d:`Next up: ${TOPICS[continueTopic()].n}`, done:today.some(h=>["practice","test","quest","fix","revision"].includes(h.kind)), fn:`go('topic',{t:'${continueTopic()}'})`},
    {t:"🃏 5 flashcards", d:`${Math.min(5,(S.cardsDay===d?S.cardsN:0)||0)}/5 flipped today`, done:S.cardsDay===d && S.cardsN>=5, fn:`go('cards',{t:'${continueTopic()}'})`},
  ];
}
function vHome(){
  const due=dueConcepts(), done=S.lastSheet===dayStr(), t=continueTopic(), m=topicMastery(t), n=unreadCount();
  return `<div class="hero soft"><div class="col" style="gap:12px">
      <span class="eyebrow">${greet()}</span><h1>${isLate()?`${greet()}, ${esc(S.name)} 🌙`:`Hi ${esc(S.name)}, ready for today's sheet?`}</h1>
      <p class="muted">${isLate()?(done?"Today's goal is done. Time to rest. Sleep helps your brain lock in what you learnt 🌙":"It's late. A short 10-minute review, then get some good sleep 🌙"):done?"You've finished today's goal. Anything more is a bonus 🌟":hourNow()<12?"Mornings are great for fresh thinking. One calm, focused sheet is all it takes ☀️":"One calm, focused sheet a day is all it takes."}${n?` You have <button class="tlink" style="display:inline;padding:0;font-size:inherit" onclick="openNotifs()">${n} new notification${n>1?"s":""}</button>.`:""}</p>
      <div class="row"><button class="btn" onclick="startReview()">🧠 Daily review${due.length?` · ${due.length} due`:""}</button><button class="btn ghost" onclick="openModal('weak')">🎯 Practise weakest</button></div></div>
    <div class="goalring" style="--p:${done?100:0}" title="Daily goal"><span>${done?"✅":isLate()?"🌙":hourNow()<12?"☀️":"🌱"}</span></div></div>
  <div class="col"><span class="eyebrow">Continue learning</span>
    <button class="card chap soft" onclick="go('lesson',{t:'${t}'})"><span class="ring" style="--p:${pct(m)};--c:${masteryColor(m)}"><b>${pct(m)}%</b></span>
      <span class="col" style="gap:2px"><b style="font-size:1.15rem">${TOPICS[t].e} ${TOPICS[t].n}</b><span class="small muted">${masteryLabel(m)} · ${nextStep(t)}</span></span><span class="go btn sm">Continue →</span></button>
    <button class="tlink" style="align-self:flex-start" onclick="go('learn')">See all chapters →</button></div>
  <div class="col"><span class="eyebrow">Today's checklist · ${todayTasks().filter(x=>x.done).length}/3</span>
    <div class="grid g3">${todayTasks().map(x=>`<button class="card tile soft task ${x.done?"done":""}" onclick="${x.fn}"><span class="tick">${x.done?"✓":""}</span><b>${x.t}</b><span class="small muted">${x.d}</span></button>`).join("")}</div></div>`;
}
/* ---------- learn: subject → chapters (everything in one place) ---------- */
function paperOpen(t, kind, k){
  if (S.band==="high") return true;
  if (kind==="practice") return k===1 || (S.band==="mid" && k===2) || (S.best[`${t}-practice-${k-1}`]??0)>=PASS;
  return (S.best[`${t}-practice-${k}`]??0)>=PASS;
}
const papersDone = (t,kind) => [1,2,3,4,5].filter(k=>(S.best[`${t}-${kind}-${k}`]??0)>=PASS).length;
function vLearn(){
  const weakF = FOUND.filter(c=>mastery(c)<0.6);
  const multiOpen = S.band==="high" || TOPIC_LIST.filter(t=>(S.best[t+"-hard"]||0)>=PASS || papersDone(t,"practice")>=4).length>=2;
  return `<div class="topbar">${backBtn("Home","home")}${pills()}</div>
  <div class="col" style="gap:4px"><span class="eyebrow">Learn</span><h1>${SUBJECTS[CUR_SUBJECT].e} ${SUBJECTS[CUR_SUBJECT].n}</h1>
    <div class="tab" style="margin-top:8px">${Object.entries(SUBJECTS).map(([k,s])=>`<button class="${k===CUR_SUBJECT?"on":""}" ${s.live?"":"disabled title='Coming soon'"}>${s.e} ${s.short}${s.live?"":" · soon"}</button>`).join("")}</div></div>
  <div class="col"><h2>Pick a chapter</h2><p class="small muted">Every chapter opens with a lesson (notes, worked examples and videos), followed by 5 practice papers, 5 test papers, practice by difficulty, concept drills and formula sheets, all in one place.</p>
    ${TOPIC_LIST.map(t=>{const m=topicMastery(t);return `<button class="card chap soft" onclick="go('lesson',{t:'${t}'})"><span class="ring" style="--p:${pct(m)};--c:${masteryColor(m)}"><b>${pct(m)}%</b></span>
      <span class="col" style="gap:4px"><b style="font-family:var(--display);font-size:1.2rem">${TOPICS[t].e} ${TOPICS[t].n}</b>
      <span class="row" style="gap:6px"><span class="chip brand">📘 ${papersDone(t,"practice")}/5 practice</span><span class="chip">📝 ${papersDone(t,"test")}/5 tests</span><span class="chip">${TOPIC_CONCEPTS(t).length} concepts</span></span>
      <span class="tiny muted">${nextStep(t)}</span></span><span class="go btn sm">📖 Start learning</span></button>`}).join("")}</div>
  ${weakF.length?`<div class="card col"><div class="row between"><h3>🧱 Foundation repair</h3><span class="chip found">From your Foundation Check</span></div><p class="small muted">Earlier-class ideas that are pulling Class 10 scores down. Pass a short Fix-it paper (7/10) for each one.</p>
    <div class="grid g3">${weakF.map(c=>`<div class="card col" style="padding:14px"><b>${CONCEPTS[c].n}</b><div class="bar thin"><i style="width:${pct(mastery(c))}%;background:${masteryColor(mastery(c))}"></i></div><span class="tiny muted">Unlocks: ${ALLTOPIC.filter(x=>CONCEPTS[x].pre.includes(c)).map(x=>CONCEPTS[x].n).slice(0,2).join(", ")||"—"}</span>${S.fixed[c]?`<span class="chip easy">Fixed ✓</span>`:""}<button class="btn sm" onclick="startFix(['${c}'],'Foundation repair: ${CONCEPTS[c].n}')">Repair</button></div>`).join("")}</div></div>`:""}
  <div class="card row between soft"><div class="col" style="gap:2px"><h3>🧩 Multi-concept challenge</h3><span class="small muted">Linear + quadratic + triangles + trigonometry mixed in single problems. Opens after you finish 4 practice papers in 2 chapters.</span></div>
    ${multiOpen ? `<button class="btn coral" onclick="startQuest('MULTI','multi')">Take it on</button>` : `<span class="chip">🔒 Locked</span>`}</div>`;
}
const TOPIC_TABS = [["papers","📘 Papers"],["levels","🎚️ By difficulty"],["concepts","🧩 Concepts"],["revise","📄 Formulas & flashcards"]];
function vTopic(){
  const t=P.t; if (!TOPICS[t]) return vLearn();
  const tab=P.tab||"papers", m=topicMastery(t), u=S.unlocked[t], cs=TOPIC_CONCEPTS(t);
  let body="";
  if (tab==="papers") body = ["practice","test"].map(kind=>`<div class="card col soft"><div class="row between"><h3>${kind==="practice"?"📘 Practice papers":"📝 Test papers"}</h3><span class="chip">10 questions · ⏱ ${PAPER_MINS[kind]} min</span></div>
    <p class="small muted">${kind==="practice"?"See the answer after each question. Papers get harder from 1 to 5.":"Exam mode: answers after you submit, auto-submit when time is up. Each test opens after its practice paper reaches 7/10."}</p>
    <div class="levels">${[1,2,3,4,5].map(k=>{const key=`${t}-${kind}-${k}`, best=S.best[key], open=paperOpen(t,kind,k);
      const ttl=`${TOPICS[t].n} · ${kind==="practice"?"Practice":"Test"} Paper ${k}`;
      return `<div class="tilewrap"><button class="lvl ${best>=PASS?"done":""}" ${open?"":"disabled"} onclick="startPaper('${t}','${kind}',${k})"><span class="lk">${open?(best>=PASS?"✅":""):"🔒"}</span><span class="eyebrow">${kind==="practice"?"Practice":"Test"}</span><span class="num">${k}</span><span class="tiny muted">${["Warm-up","Building","Core","Board level","Toppers"][k-1]}</span><span class="tiny"><b>${best!=null?`Best ${best}/10`:`${CREDIT[kind]} 🪙`}</b></span></button><button class="bmk ${isBM("papers",key)?"on":""}" title="Bookmark this paper" aria-label="Bookmark ${ttl}" onclick='toggleBM("papers","${key}",${JSON.stringify(ttl)},{t:"${t}",kind:"${kind}",k:${k}})'>🔖</button></div>`}).join("")}</div></div>`).join("");
  if (tab==="levels") body = `<div class="card col soft"><h3>Practise by difficulty</h3><p class="small muted">${S.band==="high"?"You're on the fast track, so start wherever you like.":"Score 7/10 to unlock the next level."} Answer 5 in a row quickly and correctly, and the quiz levels you up automatically. Everyone's finish line is <b>Hard</b>.</p>
    <div class="levels">${LEVELS.map(l=>{const open=u.includes(l), best=S.best[t+"-"+l];return `<button class="lvl ${best>=PASS?"done":""} ${l==="hard"?"finish":""}" ${open?"":"disabled"} onclick="startQuest('${t}','${l}')"><span class="lk">${open?(best>=PASS?"✅":""):"🔒"}</span><span class="chip ${l}" style="align-self:flex-start">${LEVEL_LABEL[l]}</span><span class="small">${LEVEL_DESC[l]}</span>${l==="hard"?`<span class="tiny"><b>🏁 Finish line</b></span>`:""}<span class="tiny muted">${best!=null?`Best ${best}/10`:`${CREDIT[l]} 🪙`}</span></button>`}).join("")}</div></div>`;
  if (tab==="concepts") body = `<div class="card col soft"><h3>Concepts in this chapter</h3><p class="small muted">Tap Practise for a short sheet on just that concept.</p>
    ${cs.map(c=>{const mm=mastery(c), rc=rootCauses(c), s=S.srs[c];return `<div class="row between" style="padding:10px 0;border-top:1px solid var(--line)"><div class="col" style="gap:4px;flex:1;min-width:200px"><div class="row between"><b>${CONCEPTS[c].n}</b><span class="chip" style="background:${masteryColor(mm)};color:#25322C">${pct(mm)}%</span></div><div class="bar thin"><i style="width:${pct(mm)}%;background:${masteryColor(mm)}"></i></div>
      <span class="tiny muted">Builds on: ${CONCEPTS[c].pre.map(p=>`${CONCEPTS[p].n} (${pct(mastery(p))}%)`).join(" · ")||"—"}${rc.length?` · <b style="color:var(--coral-deep)">Root cause: ${rc.map(r=>CONCEPTS[r].n).join(", ")}</b>`:""}${s?` · Review on ${s.due}`:""}</span></div><button class="btn sm ghost" onclick="startFix(['${c}'])">Practise</button></div>`}).join("")}</div>`;
  if (tab==="revise") body = `<div class="grid g2"><button class="card tile soft" onclick="go('formulas',{t:'${t}'})"><span class="temoji" style="background:var(--sun-soft)">📄</span><h3>Formula sheet</h3><span class="small muted">${FORMULAS[t].length} formulas on one clean page</span></button>
    <button class="card tile soft" onclick="go('cards',{t:'${t}'})"><span class="temoji" style="background:var(--violet-soft)">🃏</span><h3>Flashcards</h3><span class="small muted">${FLASH[t].length} cards · ${Object.keys(S.flashKnown).filter(k=>k.startsWith(t)).length} known</span></button></div>`;
  return `<div class="topbar">${backBtn("Lesson","lesson",{t})}</div>
  <div class="card soft row" style="gap:18px"><span class="ring" style="--p:${pct(m)};--c:${masteryColor(m)};width:76px;height:76px"><b style="font-size:1.1rem">${pct(m)}%</b></span>
    <div class="col" style="gap:4px;flex:1"><span class="eyebrow">${SUBJECTS[CUR_SUBJECT].short} · Chapter</span><h1>${TOPICS[t].e} ${TOPICS[t].n}</h1><span class="small muted">${masteryLabel(m)} · ${papersDone(t,"practice")}/5 practice · ${papersDone(t,"test")}/5 tests · ${nextStep(t)}</span></div>
    <button class="btn ghost sm" onclick="startFix(${JSON.stringify([...cs].sort((a,b)=>mastery(a)-mastery(b)).slice(0,2)).replace(/"/g,"'")},'Weakest concepts · ${TOPICS[t].n}')">🎯 Practise my weakest</button></div>
  <div class="tab">${TOPIC_TABS.map(([k,l])=>`<button class="${tab===k?"on":""}" onclick="P.tab='${k}';render()">${l}</button>`).join("")}</div>
  ${body}`;
}

/* ---------- revise: separate formula sheet & flashcard pages ---------- */
function vRevise(){ return vLearn(); }
const LAB_TABS=[["audit","🔎 Engine audit","Is Curio's recommendation engine right? An agent that audits it."],["qa","🎙️ Desk QA","Turning a raw doubt-desk recording into a scorecard."],["build","📖 How we built it","The case study: building Curio with AI."]];
function vLab(){
  const tab=LAB_TABS.some(t=>t[0]===P.tab)?P.tab:"audit";
  return `<div class="topbar">${S.onboarded?backBtn("Home","home"):`<button class="back" onclick="go('onboard')">← Welcome</button>`}${S.onboarded?pills():""}</div>
  <div class="col" style="gap:4px"><span class="eyebrow">AI Lab</span><h1>Behind Curio 🧪</h1><p class="muted">The AI systems that check Curio's own work, and the story of how it was built.</p></div>
  <div class="labtabs">${LAB_TABS.map(([k,l,d])=>`<button class="labtab ${tab===k?"on":""}" onclick="go('lab',{tab:'${k}'})"><b>${l}</b><span class="tiny muted">${d}</span></button>`).join("")}</div>
  ${tab==="audit"?vAudit():tab==="qa"?vQA():vBuild()}`;
}
function vFormulas(){
  const t=P.t; if (!TOPICS[t]) return vRevise();
  const i=TOPIC_LIST.indexOf(t), prev=TOPIC_LIST[i-1], next=TOPIC_LIST[i+1];
  return `<div class="topbar">${backBtn(TOPICS[t].n,"topic",{t,tab:"revise"})}<div class="row"><button class="btn ghost sm" onclick="speak(${JSON.stringify(FORMULAS[t].map(f=>f[0]+': '+f[1]).join('. ')).replace(/"/g,"&quot;")}, 'en')">🔊 Read aloud</button><button class="btn sm" onclick="go('cards',{t:'${t}'})">🃏 Test yourself</button></div></div>
  <div class="col" style="gap:4px"><span class="eyebrow">Formula sheet</span><h1>${TOPICS[t].e} ${TOPICS[t].n}</h1></div>
  <div class="fsheet">${FORMULAS[t].map(([k,v])=>`<div class="fcard"><span class="eyebrow">${esc(k)}</span><span class="f">${esc(v)}</span></div>`).join("")}</div>
  <div class="row between">${prev?`<button class="btn ghost sm" onclick="go('formulas',{t:'${prev}'})">← ${TOPICS[prev].n}</button>`:"<span></span>"}${next?`<button class="btn ghost sm" onclick="go('formulas',{t:'${next}'})">${TOPICS[next].n} →</button>`:""}</div>`;
}
let FC = {t:null, i:0, flip:false, emo:""};
function vCards(){
  const t=P.t; if (!TOPICS[t]) return vRevise();
  if (FC.t!==t) FC={t, i:0, flip:false, emo:"", last:-1};
  const deck=FLASH[t], card=deck[FC.i%deck.length], known=Object.keys(S.flashKnown).filter(k=>k.startsWith(t)).length;
  const popc = FC.last!==FC.i ? "pop" : ""; FC.last=FC.i;
  return `<div class="topbar">${backBtn(TOPICS[t].n,"topic",{t,tab:"revise"})}<button class="btn ghost sm" onclick="go('formulas',{t:'${t}'})">📄 Formula sheet</button></div>
  <div class="col" style="gap:4px;text-align:center;align-items:center"><span class="eyebrow">Flashcards</span><h1>${TOPICS[t].e} ${TOPICS[t].n}</h1><span class="small muted">${known}/${deck.length} known · card ${FC.i%deck.length+1} of ${deck.length}</span></div>
  <div class="flash ${FC.flip?"flip":""} ${popc}" onclick="FC.flip=!FC.flip;render()" role="button" tabindex="0" aria-label="Flip card"><div class="in"><div class="face">${esc(card[0])}</div><div class="face back">${esc(card[1])}</div></div></div>
  <div class="emo">${FC.emo}</div>
  <div class="row" style="justify-content:center"><button class="btn coral" onclick="fcNext(false)">🤔 Still learning</button><button class="btn mint" onclick="fcNext(true)">😎 Got it</button></div>
  <p class="tiny muted" style="text-align:center">Tap the card to flip it</p>`;
}
function fcNext(ok){
  const deck=FLASH[FC.t], key=FC.t+(FC.i%deck.length);
  if (ok) { S.flashKnown[key]=1; FC.emo=rnd(["🎉","😎","🚀","💯","🙌","⭐"]); S.xp+=2; } else { delete S.flashKnown[key]; FC.emo=rnd(["🤔","💭","📚","🧐"]); }
  FC.i++; FC.flip=false; logActivity(1); if (S.cardsDay!==dayStr()){ S.cardsDay=dayStr(); S.cardsN=0; } S.cardsN++;
  if (FC.i%deck.length===0) { if (markSheet()) toast(`🔥 Deck finished! That counts as today's sheet. Streak: ${S.streak}`); else toast("Deck complete! 🎉"); confetti(); }
  save(); render();
}
