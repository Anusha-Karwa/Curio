/* ===== Curio · teacher area (/admin): login + class dashboard ===== */
const TEACHER = {email:"teacher@curio.school", pass:"class10"};
const DEMO_CLASS = (() => {
  const r=mulberry(7), base=(lo,hi)=>()=>lo+r()*(hi-lo);
  const spec = [
    ["Aarav", base(.66,.86), {qe_form:.32,qe_disc:.28,f_exp:.40,qe_word:.52}, {m_formula:3,m_root_pos:2,m_disc:2}],
    ["Diya", base(.68,.88), {qe_form:.38,qe_disc:.35,f_exp:.45,tr_area:.50}, {m_formula:2,m_disc:2,m_area_ratio:1}],
    ["Kabir", base(.62,.84), {tg_ident:.30,tg_hd:.35,tr_pyth:.50,tg_std:.45}, {m_trig_linear:2,m_std_vals:2,m_trig_swap:2}],
    ["Ananya", base(.64,.86), {tg_ident:.34,tg_hd:.40,tg_std:.50,qe_word:.45}, {m_trig_linear:1,m_std_vals:2,m_reject:1}],
    ["Ishita", base(.60,.82), {tg_hd:.38,tg_ident:.42,tr_pyth:.52,le_cons:.50}, {m_trig_swap:2,m_hyp:1,m_consist:1}],
    ["Vihaan", base(.80,.95), {le_cons:.40,tr_area:.45}, {m_consist:2,m_area_ratio:1}],
  ];
  return spec.map(([name,f,ov,misc],i)=>{ const m={}; for (const c of [...FOUND,...ALLTOPIC]) m[c]=Math.round((ov[c]??f())*100)/100; return {name, mastery:m, misc, streak:[6,3,9,2,5,12][i], guesses:[4,2,7,5,3,1][i], demo:true}; });
})();
let TV = {tab:"overview", concept:null, auth:false, err:"", sched:null};
try { TV.auth = localStorage.getItem("curio.teacher")==="1"; } catch(e){}
function classRoster(){
  const live = liveStudents.filter(s=>s.mastery).map(s=>({...s, live:true}));
  const names = new Set(live.map(s=>s.name));
  return [...live, ...DEMO_CLASS.filter(s=>!names.has(s.name))];
}
const weakSet = s => ALLTOPIC.filter(c=>(s.mastery[c]??0.5)<0.6);
function orderByGraph(cs){ const depth=c=>CONCEPTS[c].pre.length? 1+Math.max(...CONCEPTS[c].pre.map(depth)) : 0; return [...cs].sort((a,b)=>depth(a)-depth(b)); }
function multiGroups(roster){
  const n = Math.min(roster.length, 12), studs = roster.slice(0,n), W = studs.map(s=>new Set(weakSet(s)));
  const cands = [];
  for (let mask=1; mask<(1<<n); mask++){
    const idx=[]; for (let i=0;i<n;i++) if (mask&(1<<i)) idx.push(i);
    if (idx.length<2) continue;
    const common = [...W[idx[0]]].filter(c=>idx.every(i=>W[i].has(c)));
    if (common.length<2) continue;
    cands.push({idx, common, score: idx.length*common.length + idx.length*0.5});
  }
  cands.sort((a,b)=>b.score-a.score);
  const chosen=[];
  for (const c of cands){
    if (chosen.some(g=> c.idx.every(i=>g.idx.includes(i)) && c.common.every(x=>g.common.includes(x)))) continue;
    if (chosen.some(g=> c.idx.filter(i=>g.idx.includes(i)).length===c.idx.length && c.common.filter(x=>g.common.includes(x)).length>=c.common.length-1)) continue;
    chosen.push(c); if (chosen.length>=4) break;
  }
  return chosen.map(g=>{
    const members=g.idx.map(i=>studs[i]), concepts=orderByGraph(g.common);
    const prereq=[...new Set(concepts.flatMap(c=>CONCEPTS[c].pre))].filter(p=>!concepts.includes(p) && members.filter(s=>(s.mastery[p]??0.6)<0.6).length>=Math.ceil(members.length/2));
    const misc={}; members.forEach(s=>Object.entries(s.misc||{}).forEach(([k,v])=>misc[k]=(misc[k]||0)+v));
    const topMisc=Object.entries(misc).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k])=>k);
    return {members, concepts, prereq, topMisc, avg: members.reduce((a,s)=>a+concepts.reduce((x,c)=>x+(s.mastery[c]??0.5),0)/concepts.length,0)/members.length};
  });
}
function vAdmin(){
  if (!TV.auth) return `<div class="login"><div class="card soft">
    <div class="row"><span class="logo" style="padding:0"><span class="mk">c</span>curio</span><span class="chip brand">Teachers</span></div>
    <h1>Teacher login</h1><p class="small muted">See your whole class: gaps, misconception groups and doubt-class scheduling.</p>
    <form class="col" onsubmit="event.preventDefault();teacherLogin()"><label class="eyebrow" for="te">School email</label><input id="te" type="email" autocomplete="username" placeholder="teacher@school.edu">
    <label class="eyebrow" for="tp">Password</label><input id="tp" type="password" autocomplete="current-password" placeholder="••••••">
    ${TV.err?`<p class="small" style="color:var(--coral-deep)">${esc(TV.err)}</p>`:""}<button class="btn block">Log in</button></form>
    <div class="nudge blue small"><span class="e">🔑</span><span>Demo login: <b>${TEACHER.email}</b> / <b>${TEACHER.pass}</b></span></div>
    <div class="row between"><button class="tlink" onclick="go('home')">← Back to student app</button>${themeBtn()}</div></div></div>`;
  return teacherDash();
}
function teacherLogin(){
  const e=$("te").value.trim().toLowerCase(), p=$("tp").value;
  if (e===TEACHER.email && p===TEACHER.pass){ TV.auth=true; TV.err=""; try{localStorage.setItem("curio.teacher","1");}catch(x){} }
  else TV.err = "That email and password don't match. Use the demo login below.";
  render();
}
function teacherLogout(){ TV.auth=false; try{localStorage.removeItem("curio.teacher");}catch(e){} render(); }
function teacherDash(){
  const roster = classRoster();
  const gaps = ALLTOPIC.map(c=>({c, weak:roster.filter(s=>(s.mastery[c]??0.5)<0.6), avg:roster.reduce((a,s)=>a+(s.mastery[c]??0.5),0)/roster.length})).sort((a,b)=>b.weak.length-a.weak.length||a.avg-b.avg);
  if (!TV.concept) TV.concept = gaps[0].c;
  const miscTot = {}; roster.forEach(s=>Object.entries(s.misc||{}).forEach(([k,v])=>miscTot[k]=(miscTot[k]||0)+v));
  const miscStud = k => roster.filter(s=>(s.misc||{})[k]>0).length;
  const topMisc = Object.entries(miscTot).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const avgOf = s => ALLTOPIC.reduce((a,c)=>a+(s.mastery[c]??0.5),0)/ALLTOPIC.length;
  const atRisk = roster.filter(s=>weakSet(s).length>=4);
  const groups = multiGroups(roster);
  const sessions = [...liveSessions, ...S.sessions.filter(s=>!liveSessions.some(l=>l.id===s.id))].sort((a,b)=>a.when-b.when);
  const cellCol = m => m>=0.8?"var(--mint)":m>=0.6?"var(--sky)":m>=0.4?"var(--sun)":"var(--coral)";
  const short = c => CONCEPTS[c].n.split(/[ &]/)[0].slice(0,7);
  const tomorrow = new Date(now()+864e5); tomorrow.setHours(16,0,0,0);
  const localISO = d => new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const schedForm = (key) => TV.sched===key ? `<div class="card col" style="background:var(--sunk);border:none"><div class="grid g3">
      <div class="col" style="gap:4px"><label class="tiny" for="sw">When</label><input id="sw" type="datetime-local" value="${localISO(tomorrow)}"></div>
      <div class="col" style="gap:4px"><label class="tiny" for="sm">Minutes</label><input id="sm" type="number" value="45" min="10" max="120"></div>
      <div class="col" style="gap:4px"><label class="tiny" for="sn">Note</label><input id="sn" placeholder="Bring your rough notebook"></div></div>
      <div class="row"><button class="btn sm" onclick="scheduleSession('${key}')">Book & block calendars</button><button class="btn ghost sm" onclick="TV.sched=null;render()">Cancel</button></div></div>` : "";
  let body="";
  if (TV.tab==="overview") body = `<div class="grid g4">
    <div class="card stat soft"><span class="eyebrow">Students</span><b>${roster.length}</b><span class="small muted">Class 10-A</span></div>
    <div class="card stat soft"><span class="eyebrow">Class mastery</span><b>${pct(gaps.reduce((a,g)=>a+g.avg,0)/gaps.length)}%</b><span class="small muted">across 17 concepts</span></div>
    <div class="card stat soft"><span class="eyebrow">Biggest gap</span><b style="font-size:1.1rem">${CONCEPTS[gaps[0].c].n}</b><span class="small muted">${gaps[0].weak.length} of ${roster.length} students</span></div>
    <div class="card stat soft"><span class="eyebrow">Need attention</span><b style="color:var(--coral-deep)">${atRisk.length}</b><span class="small muted">4+ weak concepts</span></div></div>
  <div class="grid g2">
    <div class="card col soft"><h3>Where the class is stuck</h3>${gaps.slice(0,7).map(g=>`<div class="mrow"><span class="small"><b>${CONCEPTS[g.c].n}</b> <span class="tiny muted">${TOPICS[CONCEPTS[g.c].t].e}</span></span><div class="bar thin"><i style="width:${pct(g.weak.length/roster.length)}%;background:${g.weak.length/roster.length>=0.5?"var(--coral)":"var(--sun)"}"></i></div><b class="small" style="text-align:right">${g.weak.length}/${roster.length}</b></div>`).join("")}</div>
    <div class="card col soft"><h3>Most common misconceptions</h3>${topMisc.map(([k])=>`<div class="col" style="gap:2px;padding:6px 0;border-bottom:1px solid var(--line)"><div class="row between"><b class="small">${esc(MISC[k].n)}</b><span class="chip hard">${miscStud(k)} students</span></div><span class="tiny muted">Reteach tip: ${esc(MISC[k].fix)}</span></div>`).join("")}</div></div>
  <div class="card col soft"><h3>Students</h3><div class="grid g3">${roster.map(s=>{const w=weakSet(s);return `<div class="row" style="gap:12px"><span class="ring" style="--p:${pct(avgOf(s))};--c:${masteryColor(avgOf(s))};width:48px;height:48px"><b style="font-size:.8rem">${pct(avgOf(s))}</b></span><div class="col" style="gap:0"><b>${esc(s.name)}${s.live?` <span class="chip easy">live</span>`:""}</b><span class="tiny muted">🔥 ${s.streak||0} · ${w.length} weak · ${w.slice(0,2).map(c=>CONCEPTS[c].n).join(", ")||"no gaps"}</span></div></div>`}).join("")}</div></div>`;
  if (TV.tab==="groups") body = `<div class="col" style="gap:4px"><h2>🧩 Multi-concept groups</h2><p class="small muted">Curio groups students who share <b>the same set of weak concepts</b>, so one session fixes several gaps for exactly the right kids while the rest of the class moves on. Concepts are ordered by the concept graph, so prerequisites come first.</p></div>
    ${groups.length?groups.map((g,i)=>`<div class="group multi"><div class="row between"><div class="col" style="gap:2px"><span class="eyebrow">Group ${String.fromCharCode(65+i)} · ${g.members.length} students · avg ${pct(g.avg)}%</span><h3>${g.concepts.map(c=>CONCEPTS[c].n).join(" + ")}</h3></div><span class="chip multi">${g.concepts.length} concepts</span></div>
      <div class="row">${g.members.map(s=>`<span class="chip brand">${esc(s.name)}</span>`).join("")}</div>
      <p class="small">📋 <b>Suggested ${g.concepts.length*15+(g.prereq.length?10:0)}-min session:</b> ${g.prereq.length?`10 min warm-up on ${g.prereq.map(p=>CONCEPTS[p].n).join(", ")} → `:""}${g.concepts.map(c=>`15 min ${CONCEPTS[c].n}`).join(" → ")}</p>
      ${g.topMisc.length?`<p class="tiny muted">Watch for: ${g.topMisc.map(k=>MISC[k].n).join(" · ")}</p>`:""}
      ${TV.sched===`g${i}`?schedForm(`g${i}`):`<button class="btn sm" style="align-self:flex-start" onclick="TV.sched='g${i}';render()">📅 Schedule a class for Group ${String.fromCharCode(65+i)}</button>`}</div>`).join(""):`<p class="muted">No two students share two or more weak concepts right now.</p>`}
    <div class="card col soft"><h3>Single-concept cohort</h3><p class="small muted">Or pick one concept to see exactly who needs it and who can skip.</p>
      <select id="tc" onchange="TV.concept=this.value;render()">${gaps.map(g=>`<option value="${g.c}" ${g.c===TV.concept?"selected":""}>${esc(CONCEPTS[g.c].n)}: ${g.weak.length} need help</option>`).join("")}</select>
      <div class="grid g2"><div class="col"><b>🎯 Needs a class</b><div class="row">${roster.filter(s=>(s.mastery[TV.concept]??0.5)<0.6).map(s=>`<span class="chip hard">${esc(s.name)} · ${pct(s.mastery[TV.concept])}%</span>`).join("")||"<span class='small muted'>Nobody</span>"}</div></div>
      <div class="col"><b>✅ Already clear, can skip</b><div class="row">${roster.filter(s=>(s.mastery[TV.concept]??0.5)>=0.6).map(s=>`<span class="chip easy">${esc(s.name)}</span>`).join("")}</div></div></div>
      ${TV.sched==="c"?schedForm("c"):`<button class="btn ghost sm" style="align-self:flex-start" onclick="TV.sched='c';render()">📅 Schedule for this cohort</button>`}</div>`;
  if (TV.tab==="heat") body = `<div class="card col soft"><div class="row between"><h3>Student × concept heatmap</h3><div class="row tiny"><span class="chip" style="background:var(--coral);color:#25322C">&lt;40</span><span class="chip" style="background:var(--sun);color:#25322C">40–59</span><span class="chip" style="background:var(--sky);color:#25322C">60–79</span><span class="chip" style="background:var(--mint);color:#25322C">80+</span></div></div>
    <div class="heat"><table><thead><tr><th style="text-align:left">Student</th>${ALLTOPIC.map(c=>`<th title="${esc(CONCEPTS[c].n)}">${TOPICS[CONCEPTS[c].t].e}<br>${esc(short(c))}</th>`).join("")}</tr></thead>
    <tbody>${roster.map(s=>`<tr><td class="nm">${esc(s.name)}</td>${ALLTOPIC.map(c=>{const m=s.mastery[c]??0.5;return `<td><span class="cell" style="background:${cellCol(m)}" title="${esc(s.name)} · ${esc(CONCEPTS[c].n)}: ${pct(m)}%">${pct(m)}</span></td>`}).join("")}</tr>`).join("")}</tbody></table></div><p class="tiny muted">Hover a cell for the concept name.</p></div>`;
  if (TV.tab==="sessions") body = `<div class="card col soft"><h3>Upcoming classes</h3>${sessions.length?sessions.map(s=>`<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="col" style="gap:0"><b class="small">${esc(s.title)}</b><span class="tiny muted">${new Date(s.when).toLocaleString("en-IN",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})} · ${s.mins} min · ${(s.students||[]).join(", ")}</span></div><button class="btn ghost sm" onclick="downloadICS('${s.id}')">📥 Calendar invite</button></div>`).join(""):`<p class="small muted">No classes booked yet. Schedule one from the Groups tab.</p>`}</div>`;
  if (TV.tab==="audit") body = vAudit();
  if (TV.tab==="qa") body = vQA();
  if (TV.tab==="quality") { const cal=Object.entries(S.calib); body = `<div class="card col soft"><h3>Difficulty calibration</h3><p class="small muted">Is each level as hard as it claims? Targets: Easy about 85% correct, Medium 70%, Hard 55%, HOTS 40%.</p>
    ${cal.length?`<div class="heat"><table><thead><tr><th style="text-align:left">Level</th><th>Attempts</th><th>Success</th><th>Target</th><th>Status</th></tr></thead><tbody>${cal.map(([l,v])=>{const tgt={found:.65,easy:.85,medium:.7,hard:.55,hots:.4,case:.6,multi:.45,review:.75}[l]||.6; const s=v.c/v.n; return `<tr><td class="nm">${LEVEL_LABEL[l]||l}</td><td>${v.n}</td><td>${pct(s)}%</td><td>${pct(tgt)}%</td><td>${Math.abs(s-tgt)<=.15?"✅ Calibrated":s>tgt?"⬆️ Too easy":"⬇️ Too hard"}</td></tr>`}).join("")}</tbody></table></div>`:`<p class="small muted">Fills in as students practise.</p>`}</div>`; }
  return `<div class="topbar"><div class="row"><span class="logo" style="padding:0"><span class="mk">c</span>curio</span><span class="chip brand">Teacher</span></div><div class="row">${themeBtn()}<button class="btn ghost sm" onclick="teacherLogout()">Log out</button></div></div>
  <div class="col" style="gap:2px"><span class="eyebrow">Class 10-A · ${SUBJECTS[CUR_SUBJECT].n}</span><h1>Class dashboard</h1></div>
  <div class="tab">${[["overview","Overview"],["groups","🧩 Groups"],["heat","Heatmap"],["sessions","Classes"],["quality","Question quality"],["audit","🔎 Engine audit"],["qa","🎙️ Desk QA"]].map(([k,l])=>`<button class="${TV.tab===k?"on":""}" onclick="TV.tab='${k}';TV.sched=null;render()">${l}</button>`).join("")}</div>
  ${body}`;
}
async function scheduleSession(key){
  const roster=classRoster(), when=new Date($("sw").value).getTime(), mins=+$("sm").value||45;
  if (!when) return toast("Pick a date and time first.");
  let concepts, students;
  if (key==="c") { concepts=[TV.concept]; students=roster.filter(x=>(x.mastery[TV.concept]??0.5)<0.6).map(x=>x.name); }
  else { const g=multiGroups(roster)[+key.slice(1)]; concepts=g.concepts; students=g.members.map(m=>m.name); }
  const s = {id:"s"+Date.now().toString(36), concepts, concept:concepts[0], title:"Doubt class: "+concepts.map(c=>CONCEPTS[c].n).join(" + "), when, mins, note:$("sn").value, students, createdAt:Date.now()};
  S.sessions.push(s); save(); TV.sched=null;
  if (DB) { try { await DB.doc("sessions/"+s.id).set(s); } catch(e){} }
  toast(`📅 Booked for ${students.join(", ")}. It now shows on their home screens.`); render();
}
async function downloadICS(id){
  const s=[...liveSessions,...S.sessions].find(x=>x.id===id); if (!s) return;
  const f = t => new Date(t).toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Curio//EN","BEGIN:VEVENT","UID:"+s.id+"@curio","DTSTAMP:"+f(Date.now()),"DTSTART:"+f(s.when),"DTEND:"+f(s.when+s.mins*6e4),"SUMMARY:"+s.title,"DESCRIPTION:Students: "+(s.students||[]).join(", ")+(s.note?" — "+s.note:""),"END:VEVENT","END:VCALENDAR"].join("\r\n");
  if (DL) { try { await DL.save({filename:"curio-class.ics", data:ics}); return; } catch(e){ if (e?.code==="declined"||e?.code==="dismissed") return; } }
  try { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([ics],{type:"text/calendar"})); a.download="curio-class.ics"; a.click(); } catch(e){}
  try { await navigator.clipboard.writeText(ics); toast("Calendar invite ready (also copied)."); } catch(e){}
}
