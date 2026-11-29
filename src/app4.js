/* ===== Curio · lessons, bookmarks, sharing, activity timeline, Piku the mascot ===== */
const SHARE_BASE = /vercel\.app$/.test(location.hostname) ? location.origin + "/" : "https://curio-edu.vercel.app/";
/* ---------- bookmarks ---------- */
const BM = () => (S.bookmarks = S.bookmarks || {topics:[], papers:[]});
const isBM = (kind,id) => BM()[kind].some(b=>b.id===id);
function toggleBM(kind, id, title, extra={}){
  const list = BM()[kind], i = list.findIndex(b=>b.id===id);
  if (i>=0) { list.splice(i,1); toast("Removed from Saved"); } else { list.unshift({id, title, at:Date.now(), ...extra}); toast("🔖 Saved! Find it under Saved in the menu."); }
  save(); render();
}
const bmBtn = (kind,id,title,extra={}) => `<button class="btn ghost sm" onclick='toggleBM("${kind}","${id}",${JSON.stringify(title)},${JSON.stringify(extra)})'>${isBM(kind,id)?"🔖 Saved":"🔖 Save"}</button>`;
/* ---------- sharing ---------- */
let SHARE = null;
async function shareTopic(t){
  const url = SHARE_BASE + "#lesson-" + t, text = `Learn ${TOPICS[t].n} (Class 10 Maths) on Curio 📚`;
  if (navigator.share) { try { await navigator.share({title:"Curio · "+TOPICS[t].n, text, url}); return; } catch(e){ if (e?.name==="AbortError") return; } }
  SHARE = {url, text, title:TOPICS[t].n}; openModal("share");
}
async function copyShare(){ try { await navigator.clipboard.writeText(SHARE.url); toast("🔗 Link copied!"); } catch(e){ const el=$("shareurl"); el.select(); toast("Select the link and copy it."); } }
function shareSheet(){
  return `<div class="row between"><h2>Share ${esc(SHARE.title)}</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
    <p class="small muted">Send this chapter to a friend so you can study it together.</p>
    <input id="shareurl" readonly value="${esc(SHARE.url)}" onclick="this.select()">
    <div class="row"><button class="btn" onclick="copyShare()">🔗 Copy link</button><a class="btn mint" href="https://wa.me/?text=${encodeURIComponent(SHARE.text+" "+SHARE.url)}" target="_blank" rel="noopener">💬 WhatsApp</a></div>`;
}
/* ---------- lesson page (learn first, then practise) ---------- */
function vLesson(){
  const t=P.t, L=LESSONS[t]; if (!L) return vLearn();
  const m=topicMastery(t);
  return `<div class="topbar">${backBtn("Learn","learn")}<div class="row">${bmBtn("topics",t,TOPICS[t].n)}<button class="btn ghost sm" onclick="shareTopic('${t}')">📤 Share</button></div></div>
  <div class="hero"><div class="col"><span class="eyebrow">${SUBJECTS[CUR_SUBJECT].short} · ${L.ncert} · CBSE Class 10</span><h1>${TOPICS[t].e} ${TOPICS[t].n}</h1>
    <p>${esc(L.intro)}</p>
    <div class="row"><button class="btn" onclick="go('topic',{t:'${t}'})">✏️ Go to practice sheets</button><span class="small muted">Your mastery: <b>${pct(m)}%</b> · ${masteryLabel(m)}</span></div></div><div class="mascot"><span class="chb ${t}" style="font-size:3.4rem">${TOPICS[t].ch}</span></div></div>
  <div class="card col soft"><span class="eyebrow">In this chapter</span><div class="row">${L.sections.map((s,i)=>`<button class="chip brand" style="border:none;cursor:pointer;padding:6px 12px" onclick="document.getElementById('sec${i}').scrollIntoView({behavior:'smooth',block:'start'})">${i+1}. ${esc(s.title)}</button>`).join("")}</div></div>
  <div class="card col soft"><div class="row between"><h3>🎬 Watch the full chapter</h3><span class="chip">Physics Wallah · YouTube</span></div>
    <div class="grid g2">${VIDEOS[t].map(v=>`<a class="opt-row" href="${YT(v.id)}" target="_blank" rel="noopener" style="text-decoration:none"><span class="temoji" style="background:var(--coral-soft)">▶️</span><span class="col" style="gap:2px"><b class="small">${esc(v.t)}</b><span class="tiny muted">Opens YouTube in a new tab</span></span></a>`).join("")}</div></div>
  ${L.sections.map((s,i)=>{const mm=mastery(s.c), mis=MISC[s.mistake], vid=CONCEPT_VIDEO[s.c]||VIDEOS[t][0].id; return `<section class="card col soft" id="sec${i}" style="scroll-margin-top:20px">
    <div class="row between"><div class="col" style="gap:2px"><span class="eyebrow">Part ${i+1} of ${L.sections.length}</span><h2>${esc(s.title)}</h2></div><span class="chip" style="background:${masteryColor(mm)};color:#25322C">You: ${pct(mm)}%</span></div>
    ${s.body.map(p=>`<p>${esc(p)}</p>`).join("")}
    <div class="fcard" style="border-top:6px solid var(--sun)"><span class="eyebrow">Key idea</span><span class="f">${esc(s.formula)}</span></div>
    <div class="col" style="gap:8px;background:var(--sunk);border-radius:16px;padding:16px"><span class="eyebrow">Worked example</span><b>${esc(s.ex.q)}</b>
      <div class="steps col" style="gap:10px"><ol>${s.ex.steps.map((st,j)=>`<li class="st ${j<1?"on":""}">${esc(st)}</li>`).join("")}</ol>
        <input type="range" class="scrub" min="0" max="${s.ex.steps.length}" value="1" style="--p:${100/s.ex.steps.length}%" aria-label="Reveal steps" oninput="stepScrub(this)"><span class="tiny muted steplab">Step 1 of ${s.ex.steps.length} · drag to reveal the next one</span></div></div>
    <div class="nudge red"><span class="e">⚠️</span><div><b>Common mistake: ${esc(mis.n)}</b><p class="small">${esc(mis.fix)}</p></div></div>
    <div class="row"><button class="btn sm" onclick="startFix(['${s.c}'],'Practise: ${CONCEPTS[s.c].n.replace(/'/g,"")}')">✏️ Practise this concept</button><a class="btn ghost sm" href="${YT(vid)}" target="_blank" rel="noopener">▶️ Still confused? Watch on YouTube</a></div></section>`}).join("")}
  <div class="card col soft" style="align-items:center;text-align:center;gap:12px;padding:30px"><span style="font-size:2.4rem">🎯</span><h2>Ready to test yourself?</h2><p class="muted">5 practice papers, 5 test papers, practice by difficulty and concept drills, all waiting.</p>
    <button class="btn pulse" onclick="go('topic',{t:'${t}'})">Go to practice sheets →</button></div>`;
}
/* ---------- saved page ---------- */
function vSaved(){
  const b=BM();
  return `<div class="topbar">${backBtn("Home","home")}${pills()}</div>
  <div class="col" style="gap:4px"><span class="eyebrow">Saved</span><h1>Your bookmarks 🔖</h1><p class="muted">Topics and tests you saved to come back to.</p></div>
  <div class="card col soft"><h3>📚 Topics</h3>${b.topics.length?b.topics.map(x=>`<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><b>${TOPICS[x.id]?.e||""} ${esc(x.title)}</b><div class="row"><button class="btn sm" onclick="go('lesson',{t:'${x.id}'})">Open</button><button class="btn ghost sm" onclick="shareTopic('${x.id}')">📤</button><button class="btn ghost sm" onclick='toggleBM("topics","${x.id}","")'>Remove</button></div></div>`).join(""):`<p class="small muted">No saved topics yet. Tap 🔖 Save on any chapter's lesson page.</p>`}</div>
  <div class="card col soft"><h3>📝 Tests & papers</h3>${b.papers.length?b.papers.map(x=>`<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><div class="col" style="gap:0"><b>${esc(x.title)}</b><span class="tiny muted">${S.best[x.id]!=null?`Best ${S.best[x.id]}/10`:"Not attempted yet"}</span></div><div class="row"><button class="btn sm" onclick="startPaper('${x.t}','${x.kind}',${x.k})">Start</button><button class="btn ghost sm" onclick='toggleBM("papers","${x.id}","")'>Remove</button></div></div>`).join(""):`<p class="small muted">No saved tests yet. Tap the 🔖 on any paper.</p>`}</div>`;
}
/* ---------- activity timeline (GitHub-style) ---------- */
let HM = {year:"last"};
function logActivity(n=1){ S.activity = S.activity || {}; const d=dayStr(); S.activity[d]=(S.activity[d]||0)+n; }
function heatmapHTML(){
  const A = S.activity||{}, DAY=864e5;
  const years = [...new Set(Object.keys(A).map(k=>+k.slice(0,4)))].sort((a,b)=>b-a);
  let end = new Date(now()), start;
  if (HM.year==="last") { start = new Date(end.getTime()-364*DAY); }
  else { start = new Date(HM.year,0,1); const ye=new Date(HM.year,11,31); if (ye<end) end=ye; }
  start = new Date(start.getFullYear(), start.getMonth(), start.getDate()-start.getDay());
  const cells=[], months=[]; let total=0, active=0, best=0, run=0, lastM=-1, col=0;
  for (let d=new Date(start); d<=end; d=new Date(d.getFullYear(), d.getMonth(), d.getDate()+1)){
    const k=dayStr(d.getTime()), n=A[k]||0, lv=n===0?0:n<5?1:n<12?2:n<20?3:4;
    if (d.getDay()===0){ if (d.getMonth()!==lastM){ months.push([col, d.toLocaleString("en-IN",{month:"short"})]); lastM=d.getMonth(); } col++; }
    total+=n; if (n){ active++; run++; best=Math.max(best,run);} else run=0;
    cells.push(`<i class="l${lv}" title="${d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}: ${n} question${n===1?"":"s"}"></i>`);
  }
  return `<div class="card col soft"><div class="row between"><div class="col" style="gap:2px"><h3>📅 Your year in maths</h3><span class="small muted"><b>${total}</b> questions solved · <b>${active}</b> active days · longest streak <b>${best}</b> days</span></div>
    <div class="tab">${["last",...years.filter(y=>y!==new Date(now()).getFullYear()||true)].map(y=>`<button class="${HM.year==y?"on":""}" onclick="HM.year=${y==="last"?"'last'":y};render()">${y==="last"?"Last 12 months":y}</button>`).join("")}</div></div>
    <div class="hm-scroll" id="hmscroll"><div class="hm-months" style="grid-template-columns:repeat(${col},15px)">${months.map(([c,m])=>`<span style="grid-column:${c+1}">${m}</span>`).join("")}</div>
      <div class="hm-body"><div class="hm-days"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div><div class="hm">${cells.join("")}</div></div></div>
    <div class="row tiny muted" style="justify-content:flex-end;gap:4px">Less <span class="hm-key"><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i></span> More</div></div>`;
}
