/* ---------- quiz ---------- */
function paletteHTML(){
  const st = c => c===T.cur ? "cur" : c.marked ? "mark" : answeredQ(c) ? "done" : c.visited ? "skip" : "";
  const done=T.cards.filter(answeredQ).length, marked=T.cards.filter(c=>c.marked).length, left=T.total-done;
  return `<aside class="palette card soft"><div class="row between"><b>Questions</b><span class="small muted">${done}/${T.total} answered</span></div>
    <div class="pgrid">${T.cards.map((c,i)=>`<button class="pq ${st(c)}" onclick="gotoQ(${i})" aria-label="Question ${i+1}${answeredQ(c)?", answered":""}${c.marked?", marked":""}">${i+1}${c.marked?'<i>⚑</i>':""}</button>`).join("")}</div>
    <div class="plegend"><span><i class="pq cur"></i>Current</span><span><i class="pq done"></i>Answered</span><span><i class="pq skip"></i>Skipped or marked</span><span><i class="pq"></i>Not seen</span></div>
    ${T.confirmSubmit?`<div class="notif red small"><span class="nico">⚠️</span><div class="col" style="gap:6px"><b>${left} question${left>1?"s":""} unanswered${marked?` · ${marked} marked`:""}.</b><span>Submit anyway?</span><div class="row" style="gap:6px"><button class="btn sm coral" onclick="submitPaper(true)">Submit</button><button class="btn sm ghost" onclick="T.confirmSubmit=false;render()">Keep going</button></div></div></div>`
      :`<button class="btn block ${left?"ghost":""}" onclick="submitPaper()">Submit paper${left?"":" ✓"}</button>`}</aside>`;
}
function vQuiz(){
  if (!T) return vHome();
  if (T.pal) return vPaper();
  const c=T.cur, q=c.q, n=T.idx+1, last=T.answers[T.answers.length-1];
  const letters="ABCD";
  const showFb = c.checked && !T.exam;
  return `<div class="qtop"><button class="x" aria-label="Close" onclick="quitTest()">✕ Close</button><div class="bar"><i style="width:${(T.idx+(c.checked?1:0))/T.total*100}%"></i></div><b class="small">${n}/${T.total}</b>${T.paperKind?`<button class="bmk ${isBM("papers",T.key)?"on":""}" style="position:static" title="Bookmark this test" onclick='toggleBM("papers","${T.key}",${JSON.stringify(T.title)},{t:"${T.topic}",kind:"${T.paperKind}",k:${T.paperNo}})'>🔖</button>`:""}<span class="pill" id="qtimer">⏱ ${String(T.mins).padStart(2,"0")}:00</span></div>
  <div class="row between"><div class="row"><span class="chip ${T.kind==="diag"?"found":T.kind==="fix"?"fix":q.l}">${T.kind==="diag"?"Foundation":LEVEL_LABEL[q.l]}</span>${q.ai?`<span class="chip ai">✨ AI-written for you</span>`:""}${q.c.map(k=>`<span class="chip">${CONCEPTS[k].n}</span>`).join("")}</div>
  ${T.kind==="quest"&&T.topic!=="MULTI"?`<span class="small muted" title="5 quick correct answers in a row levels you up">⚡ ${T.fastStreak}/5 to level up</span>`:""}</div>
  <div class="card qcard">
    <div class="qtext">${esc(q.q)}</div>
    <div class="row"><button class="speaker" onclick="explainHindi(T.cur.q)">🔊 Hear it</button>${q.w?`<span class="tiny muted">Tap to hear the question explained in Hindi</span>`:""}</div>
    <div class="hindi" id="hindiBox" hidden></div>
    <div class="opts">${c.order.map((oi,i)=>{ let cls=c.sel===i?"sel":""; if(showFb){ if(oi===(q.a??0)) cls="ok"; else if(c.sel===i) cls="bad"; }
      return `<button class="opt ${cls}" ${c.checked?"disabled":""} onclick="choose(${i})"><span class="k">${letters[i]}</span>${esc(q.o[oi])}</button>`}).join("")}</div>
    ${c.checked?"":`<div class="col" style="gap:6px"><span class="eyebrow">How sure are you? (optional)</span><div class="conf">
      ${[["sure","😎 Sure"],["unsure","🤔 Unsure"],["guess","🎲 Guessing"]].map(([k,l])=>`<button class="${c.conf===k?"on":""}" onclick="setConf('${k}')">${l}</button>`).join("")}</div></div>
    <details ${c.reason?"open":""}><summary class="small" style="cursor:pointer;font-weight:800;color:var(--brand)">✍️ Show your thinking (helps Curio find WHY you slip)</summary>
      <textarea id="reason" rows="2" style="margin-top:8px" placeholder="e.g. I moved 7 to the right side and it stayed −7, then divided…">${esc(c.reason)}</textarea></details>`}
  </div>
  ${showFb?`<div class="fb ${last.ok?"ok":"bad"}"><h3>${last.ok?rnd(["🎉 Correct!","✨ Nailed it!","💪 Perfect!","🔥 Superb!"]):"😅 Not quite"}</h3>
    <p><b>Solution:</b> ${esc(q.s)}</p>
    ${!last.ok&&last.mis?`<p class="small"><b>Possible slip: ${esc(MISC[last.mis].n)}.</b> ${esc(MISC[last.mis].fix)}${last.reason?" <i>(Curio will check your written thinking in the report.)</i>":""}</p>`:""}
    ${last.conf==="guess"&&last.ok?`<p class="small">🎲 Lucky guess! This concept still counts as "to revise".</p>`:""}
    <button class="btn ${last.ok?"mint":"coral"}" onclick="advance()">${T.idx+1>=T.total?"See my report →":"Continue →"}</button></div>`
  : `<button class="btn block" ${c.sel===null?"disabled":""} onclick="check()">${T.exam?(T.idx+1>=T.total?"Finish":"Next →"):"Check"}</button>`}
  ${T.aiLoading?`<p class="tiny muted"><span class="loader"></span> Writing new questions aimed at your weak concepts…</p>`:""}`;
}
function vPaper(){
  const c=T.cur, q=c.q, letters="ABCD", showFb=c.checked && !T.exam, res=c.res;
  const done=T.cards.filter(answeredQ).length;
  return `<div class="qtop"><button class="x" aria-label="Close" onclick="quitTest()">✕ Close</button><div class="bar"><i style="width:${done/T.total*100}%"></i></div><b class="small">${done}/${T.total}</b>${T.paperKind?`<button class="bmk ${isBM("papers",T.key)?"on":""}" style="position:static" title="Bookmark this test" onclick='toggleBM("papers","${T.key}",${JSON.stringify(T.title)},{t:"${T.topic}",kind:"${T.paperKind}",k:${T.paperNo}})'>🔖</button>`:""}<span class="pill" id="qtimer">⏱ ${String(T.mins).padStart(2,"0")}:00</span></div>
  <div class="paperwrap"><div class="col" style="gap:14px;min-width:0">
    <div class="row between"><div class="row"><span class="chip brand">Q${T.idx+1} of ${T.total}</span><span class="chip ${T.kind==="diag"?"found":T.kind==="fix"?"fix":q.l}">${T.kind==="diag"?"Foundation":LEVEL_LABEL[q.l]||"Practice"}</span>${q.ai?`<span class="chip ai">✨ AI-written</span>`:""}${q.c.map(k=>`<span class="chip">${CONCEPTS[k].n}</span>`).join("")}</div>
      <span class="small muted">${T.exam?"Exam mode: answers after you submit":"Practice: check each answer"}</span></div>
    <div class="card qcard">
      <div class="qtext">${esc(q.q)}</div>
      <div class="row"><button class="speaker" onclick="explainHindi(T.cur.q)">🔊 Hear it</button>${c.marked?`<span class="chip hard">⚑ Marked for review</span>`:""}</div>
      <div class="hindi" id="hindiBox" hidden></div>
      <div class="opts">${c.order.map((oi,i)=>{ let cls=c.sel===i?"sel":""; if(showFb){ if(oi===(q.a??0)) cls="ok"; else if(c.sel===i) cls="bad"; }
        return `<button class="opt ${cls}" ${c.checked?"disabled":""} onclick="choose(${i})"><span class="k">${letters[i]}</span>${esc(q.o[oi])}</button>`}).join("")}</div>
      ${c.checked?"":`<div class="col" style="gap:6px"><span class="eyebrow">How sure are you? (optional)</span><div class="conf">
        ${[["sure","😎 Sure"],["unsure","🤔 Unsure"],["guess","🎲 Guessing"]].map(([k,l])=>`<button class="${c.conf===k?"on":""}" onclick="setConf('${k}')">${l}</button>`).join("")}</div></div>
      <details ${c.reason?"open":""}><summary>✍️ Show your thinking (helps Curio find WHY you slip)</summary>
        <textarea id="reason" rows="2" style="margin-top:8px" placeholder="e.g. I moved 7 to the right side and it stayed −7, then divided…">${esc(c.reason)}</textarea></details>`}
    </div>
    ${showFb?`<div class="fb ${res.ok?"ok":"bad"}"><h3>${res.ok?"🎉 Correct!":"😅 Not quite"}</h3><p><b>Solution:</b> ${esc(q.s)}</p>
      ${!res.ok&&res.mis?`<p class="small"><b>Possible slip: ${esc(MISC[res.mis].n)}.</b> ${esc(MISC[res.mis].fix)}</p>`:""}</div>`:""}
    <div class="row between"><div class="row"><button class="btn ghost sm" ${T.idx===0?"disabled":""} onclick="gotoQ(T.idx-1)">← Previous</button>
      <button class="btn ghost sm" onclick="toggleMark()">${c.marked?"Unmark":"⚑ Mark for review"}</button>${T.exam&&c.sel!==null?`<button class="btn ghost sm" onclick="clearResp()">Clear answer</button>`:""}</div>
      ${!T.exam&&!c.checked?`<button class="btn" ${c.sel===null?"disabled":""} onclick="check()">Check</button>`:`<button class="btn" onclick="advance()">${T.exam?"Save & next →":"Next →"}</button>`}</div>
  </div>${paletteHTML()}</div>`;
}
function renderQuiz(){ const r=$("reason")?.value; if (T&&T.cur&&r!=null&&!T.cur.checked) T.cur.reason=r; render(); }
function bindQuiz(){ tickTimer(); document.onkeydown = e => { if (view!=="quiz"||!T||e.target.tagName==="TEXTAREA") return; const k="abcd1234".indexOf(e.key.toLowerCase()); if (k>-1&&!T.cur.checked){ choose(k%4); } if (e.key==="Enter"){ if (T.pal) { (T.exam||T.cur.checked)?advance():check(); } else { T.cur.checked&&!T.exam?advance():check(); } } if (T.pal && e.key==="ArrowRight") gotoQ(T.idx+1); if (T.pal && e.key==="ArrowLeft") gotoQ(T.idx-1); }; }

/* ---------- report ---------- */
function vReport(){
  if (!R) return vHome();
  const r=R, A=r.answers;
  const sureW=A.filter(a=>a.conf==="sure"&&!a.ok).length, sureR=A.filter(a=>a.conf==="sure"&&a.ok).length;
  const unW=A.filter(a=>a.conf==="unsure"&&!a.ok).length, unR=A.filter(a=>a.conf==="unsure"&&a.ok).length;
  const gW=A.filter(a=>a.conf==="guess"&&!a.ok).length, gR=A.filter(a=>a.conf==="guess"&&a.ok).length;
  const roots=[...new Set(r.weak.flatMap(c=>rootCauses(c)))];
  const misList = A.map((a,i)=>({a,i})).filter(x=>!x.a.ok);
  const pass = r.score>=PASS;
  const bk = r.back||{v:"home",p:{}}, bkLabel = {home:"Home",learn:"Learn",topic:TOPICS[bk.p?.t]?.n||"Chapter",revise:"Revise",play:"Play"}[bk.v]||"Back";
  return `<div class="topbar"><button class="back" onclick="go('${bk.v}',${JSON.stringify(bk.p||{}).replace(/"/g,"'")})">← Back to ${esc(bkLabel)}</button>${pills()}</div>
  <div class="hero ${pass?"pass":"fail"}"><div class="col">
    <span class="eyebrow">${esc(r.title)}</span><div class="row" style="align-items:baseline"><span class="big">${r.score}/10</span><span>${r.correct} of ${r.total} correct · ${Math.floor(r.timeTaken/60)}m ${r.timeTaken%60}s of ${r.mins} min${r.unattempted?` · ${r.unattempted} not attempted`:""}</span></div>
    <p>${esc(r.creditMsg)}</p>${r.unlocked?`<p><b>🔓 Unlocked: ${LEVEL_LABEL[r.unlocked]}</b></p>`:""}${r.levelUps.length?`<p>⚡ You levelled up mid-quiz to ${r.levelUps.map(l=>LEVEL_LABEL[l]).join(" → ")}!</p>`:""}${r.newDay?`<p>🔥 Daily sheet done. Streak: ${S.streak}</p>`:""}
    ${r.kind==="diag"?`<p><b>Your starting track: ${{high:"🚀 Fast track. Every level is open.",mid:"🌱 Steady climber. Easy and Medium are open.",low:"🧱 Foundation builder. We'll start at Easy and repair the basics first."}[S.band]}</b></p>`:""}
  </div><div class="mascot">${pass?"🏆":"💪"}</div></div>
  <div class="grid g2">
    <div class="card col"><h3>Concept by concept</h3>${Object.entries(r.cs).map(([c,v])=>`<div class="mrow"><span class="small"><b>${CONCEPTS[c].n}</b> <span class="muted">${v.c}/${v.n}</span></span><div class="bar thin"><i style="width:${pct(mastery(c))}%;background:${masteryColor(mastery(c))}"></i></div><b class="small" style="text-align:right">${pct(mastery(c))}%</b></div>`).join("")}<span class="tiny muted">Bars show updated mastery from the learner model (Bayesian knowledge tracing, adjusted for difficulty and confidence).</span></div>
    <div class="card col"><h3>Sure, unsure or guessing?</h3>
      <div class="matrix"><div class="h"></div><div class="h">Right</div><div class="h">Wrong</div>
      <div class="h">😎 Sure</div><div>${sureR}</div><div style="${sureW?"background:var(--coral-soft);color:var(--coral-deep)":""}">${sureW}</div>
      <div class="h">🤔 Unsure</div><div>${unR}</div><div>${unW}</div>
      <div class="h">🎲 Guess</div><div style="${gR?"background:var(--sun-soft)":""}">${gR}</div><div>${gW}</div></div>
      <p class="small">${r.guesses?`You guessed <b>${r.guesses}</b> question${r.guesses>1?"s":""}. ${gR?`${gR} landed by luck, and those concepts are still marked for revision.`:""}`:"You marked no guesses."} ${sureW?`<b style="color:var(--coral-deep)">${sureW} confident answer${sureW>1?"s were":" was"} wrong. These are blind spots: you didn't know you didn't know.</b>`:""}</p></div>
  </div>
  <div class="card col"><div class="row between"><h3>🤖 Your personal feedback</h3>${AI?`<span class="chip ai">Written by AI from your answers</span>`:""}</div>
    <div class="md" id="aifb">${r.aiFeedback?md(r.aiFeedback):`<span class="loader"></span> <span class="muted small">Reading your answers…</span>`}</div></div>
  ${misList.length?`<div class="card col"><div class="row between"><h3>🔍 The ${misList.length} question${misList.length>1?"s":""} you missed: where your understanding broke</h3>${AI?`<span class="chip ai">AI diagnosis</span>`:""}</div>
    <p class="small muted">Curio checks each step against the worked solution (and your written thinking, if you gave it) to find exactly where the idea breaks, and which earlier concept it rests on.</p>
    ${misList.map(({a,i},n)=>{const ai=r.aiMis?.[i]; const m=a.mis?MISC[a.mis]:null; const rc=[...new Set(a.q.c.flatMap(c=>rootCauses(c)))];
      return `<div class="col" style="gap:8px;padding:16px 0;border-top:1px solid var(--line)">
      <div class="row between"><span class="eyebrow">Missed question ${n+1}</span><div class="row">${a.q.c.map(c=>`<span class="chip">${CONCEPTS[c].n}</span>`).join("")}<span class="chip ${a.q.l}">${LEVEL_LABEL[a.q.l]||a.q.l}</span></div></div>
      <p style="font-weight:500">${esc(a.q.q)}</p>
      <div class="grid g2" style="gap:10px"><div class="small"><span class="eyebrow">Your answer</span><br>${a.chosen>=0?`<span style="color:var(--coral-deep)">${esc(a.q.o[a.chosen])}</span>`:`<i class="muted">Not attempted (time ran out)</i>`}</div><div class="small"><span class="eyebrow">Correct answer</span><br><span style="color:var(--mint-deep)">${esc(a.q.o[a.q.a??0])}</span></div></div>
      <div class="small"><span class="eyebrow">Worked solution</span><br>${esc(a.q.s)}</div>
      <div class="nudge red" style="flex-direction:column;gap:6px"><span class="eyebrow" style="color:var(--coral-deep)">Where it broke</span>
        <span class="small">${ai?.breakpoint?esc(ai.breakpoint):m?`Likely slip: <b>${esc(m.n)}</b>.`:a.chosen<0?"You didn't reach this question. Practise speed on this concept.":`The concept <b>${esc(a.q.c.map(c=>CONCEPTS[c].n).join(" + "))}</b> isn't secure yet.`}${ai?.evidence?` <i class="muted">("${esc(ai.evidence)}")</i>`:""}</span>
        ${m?`<span class="small">Pattern: <span class="chip hard">${esc(m.n)}</span> ${a.misSrc==="reasoning"?"<span class='chip'>found in your reasoning</span>":""}</span>`:""}
        ${rc.length?`<span class="small">Knowledge chain: ${esc(a.q.c.map(c=>CONCEPTS[c].n).join(" + "))} ← rests on ${rc.map(x=>`<b>${esc(CONCEPTS[x].n)}</b> (${pct(mastery(x))}%)`).join(", ")}</span>`:""}</div>
      <div class="nudge green" style="flex-direction:column;gap:4px"><span class="eyebrow" style="color:var(--mint-deep)">How to improve</span><span class="small">${esc(ai?.improve || m?.fix || "Redo the worked solution step by step, then try the revision questionnaire below.")}</span></div>
      ${r.aiMis===null&&AI?`<span class="tiny muted"><span class="loader"></span> Diagnosing this question…</span>`:""}</div>`}).join("")}</div>`:`<div class="card"><h3>🌟 Perfect paper: nothing missed!</h3></div>`}
  ${r.revision?`<div class="card col" style="border-color:var(--brand)"><div class="row between"><h3>📝 Your revision questionnaire is ready</h3><span class="chip fix">Made just now</span></div>
    <p class="small">${r.revision.qs.length} fresh questions built on the spot for exactly the concepts that broke: <b>${r.revision.concepts.map(c=>esc(CONCEPTS[c].n)).join(", ")}</b>. Timed (${PAPER_MINS.revision} min). When you finish, you rate yourself on each concept.</p>
    <button class="btn pulse" style="align-self:flex-start" onclick="startRevisionFromReport()">Start revision questionnaire →</button></div>`:""}
  ${r.kind==="revision"?`<div class="card col" style="border-color:var(--brand)"><h3>How do you feel about these concepts now?</h3><p class="small muted">Be honest. If you need more practice, Curio writes new questions on the spot.</p>
    ${r.concepts.map(c=>{const v=S.ratings[c]?.val, st=r.cs[c]; return `<div class="row between" style="padding:10px 0;border-top:1px solid var(--line)"><div class="col" style="gap:2px"><b>${esc(CONCEPTS[c].n)}</b><span class="tiny muted">This round: ${st?`${st.c}/${st.n} correct`:"—"} · mastery ${pct(mastery(c))}%</span></div>
      <div class="conf"><button class="${v==="good"?"on":""}" onclick="rateConcept('${c}','good')">😎 I'm good at it</button><button class="${v==="more"?"on":""}" onclick="rateConcept('${c}','more')">🤔 Need more practice</button></div></div>`}).join("")}
    ${r.concepts.some(c=>S.ratings[c]?.val==="more")?`<button class="btn pulse" style="align-self:flex-start" onclick="morePractice()">Generate more questions →</button>`:r.concepts.every(c=>S.ratings[c]?.val==="good")?`<p class="small" style="color:var(--mint-deep)"><b>Great! These concepts move to spaced review so they stay fresh.</b></p>`:""}</div>`:""}
  ${roots.length?`<div class="card col"><h3>🌳 Root-cause analysis</h3><p class="small muted">Weak Class 10 concepts traced back through the concept graph to the earlier ideas they rest on.</p>
    ${r.weak.filter(c=>rootCauses(c).length).map(c=>`<p class="small"><b>${CONCEPTS[c].n}</b> ← ${rootCauses(c).map(x=>`<span class="chip hard">${CONCEPTS[x].n} ${pct(mastery(x))}%</span>`).join(" ")}</p>`).join("")}</div>`:""}
  <div class="card col"><h3>What next?</h3><div class="row">
    ${r.weak.length?`<button class="btn coral" onclick="startFix(${JSON.stringify(r.weak.slice(0,3)).replace(/"/g,"'")})">🎯 Fix-it paper: ${esc(r.weak.slice(0,2).map(c=>CONCEPTS[c].n).join(" + "))}</button>`:""}
    ${r.kind==="quest"?`<button class="btn ghost" onclick="startQuest('${r.topic}','${r.startLevel}')">↻ Retry</button>`:""}
    ${r.paperKind?`<button class="btn ghost" onclick="startPaper('${r.topic}','${r.paperKind}',${r.paperNo})">↻ Retake paper</button><button class="btn ghost" onclick='toggleBM("papers","${r.key}",${JSON.stringify(r.title)},{t:"${r.topic}",kind:"${r.paperKind}",k:${r.paperNo}})'>${isBM("papers",r.key)?"🔖 Saved":"🔖 Save test"}</button><button class="btn ghost" onclick='toggleBM("papers","${r.key}",${JSON.stringify(r.title)},{t:"${r.topic}",kind:"${r.paperKind}",k:${r.paperNo}})'>${isBM("papers",r.key)?"🔖 Saved":"🔖 Save test"}</button>${r.paperNo<5?`<button class="btn ghost" onclick="startPaper('${r.topic}','${r.paperKind}',${r.paperNo+1})">Next paper →</button>`:""}`:""}
    ${r.unlocked?`<button class="btn mint" onclick="startQuest('${r.topic}','${r.unlocked}')">Go to ${LEVEL_LABEL[r.unlocked]} →</button>`:""}
    <button class="btn ghost" onclick="go('${bk.v}',${JSON.stringify(bk.p||{}).replace(/"/g,"'")})">← Back to ${esc(bkLabel)}</button></div>
    <p class="tiny muted">Spaced repetition: ${Object.keys(r.cs).slice(0,4).map(c=>`${CONCEPTS[c].n} → review ${S.srs[c]?.due}`).join(" · ")}</p></div>`;
}

/* ---------- play hub ---------- */
function vPlay(){
  const best=S.gameBest||{};
  return `<div class="col" style="gap:4px"><span class="eyebrow">Play</span><h1>Maths games 🎮</h1><p class="muted">Quick games that sharpen one idea at a time. Every move updates your mastery and helps Curio spot misconceptions.</p></div>
  <div class="grid g2">${Object.entries(GAMES).map(([k,g])=>`<button class="card tile soft gcard" onclick="startGame('${k}')"><div class="row between"><span class="temoji gem">${g.e}</span><span class="chip ${g.t==="ALL"?"brand":""}">${g.t==="ALL"?g.tag:TOPICS[g.t].e+" "+g.tag}</span></div>
    <h3>${g.n}</h3><span class="small muted">${g.d}</span><span class="tiny"><b>${best[k]?`Best: ${best[k]} pts`:"Not played yet"}</b></span></button>`).join("")}
    <button class="card tile soft gcard" onclick="joinBattle(BT.code||'CLASS10A')"><div class="row between"><span class="temoji gem">⚡</span><span class="chip">With friends</span></div><h3>Class Battle</h3><span class="small muted">Fastest finger first. 8 questions, 15 seconds each. Friends join with a room code.</span><span class="tiny"><b>Live or vs bots</b></span></button>
    <button class="card tile soft gcard" onclick="startSprint()"><div class="row between"><span class="temoji gem">🧠</span><span class="chip">30 seconds</span></div><h3>Mental Maths Sprint</h3><span class="small muted">Squares, signs, roots and percentages, as fast as you can.</span><span class="tiny"><b>Best: ${S.sprintBest}</b></span></button></div>`;
}


/* ---------- live battle (room capability, bots as fallback) ---------- */
let BT = {code:"", r:null, peers:[], seed:0, t0:0, qs:[], ans:{}, score:0, bots:[], timer:null};
const BOTS = [["Aarav",0.75,6],["Diya",0.85,8],["Kabir",0.6,5]];
async function joinBattle(code){
  BT.code = (code||"CLASS10A").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12)||"CLASS10A";
  BT.peers=[]; BT.t0=0; BT.score=0; BT.ans={};
  if (BT.r) { try{ BT.r.leave(); }catch(e){} BT.r=null; }
  if (ROOM?.join) {
    try {
      BT.r = ROOM.join("battle-"+BT.code);
      BT.r.onPeers(ch => { BT.peers = ch.peers; if (view==="battle") renderBattleSide(); });
      BT.r.on("start", m => { if (m.data?.seed) beginBattle(m.data.seed, m.data.t0, false); });
      BT.r.presence({name:S.name, score:0});
    } catch(e){ BT.r=null; }
  }
  go("battle");
}
function battleQs(seed){
  const r = mulberry(seed);
  const pool = Q.filter(q=>["found","easy","medium"].includes(q.l) && q.q.length<95 && !q.w);
  return shuffle(pool, r).slice(0,8).map(q=>({q, order:shuffle([0,1,2,3], r)}));
}
async function startBattle(withBots){
  const seed = Math.floor(Math.random()*1e9), t0 = Date.now()+4000;
  BT.bots = withBots ? BOTS.map(([n,acc,sp])=>({name:n, acc, sp, score:0})) : [];
  if (BT.r) { try { await BT.r.emit("start", {seed, t0}); } catch(e){ toast("Only the room host can start a live battle. Playing with practice bots."); BT.bots = BOTS.map(([n,acc,sp])=>({name:n,acc,sp,score:0})); } }
  beginBattle(seed, t0, true);
}
function beginBattle(seed, t0, mine){
  if (BT.seed===seed) return;
  BT.seed=seed; BT.t0=t0; BT.qs=battleQs(seed); BT.ans={}; BT.score=0;
  if (!mine) BT.bots=[];
  BT.r?.presence({name:S.name, score:0});
  clearInterval(BT.timer); BT.timer=setInterval(()=>{ if(view==="battle") battleTick(); else clearInterval(BT.timer); }, 250);
  if (view!=="battle") go("battle"); else render();
}
const QDUR=15000, GAP=5000;
function battlePhase(){
  if (!BT.t0) return {ph:"lobby"};
  const el = Date.now()-BT.t0; if (el<0) return {ph:"count", s:Math.ceil(-el/1000)};
  const i = Math.floor(el/(QDUR+GAP)); if (i>=BT.qs.length) return {ph:"end"};
  const w = el-i*(QDUR+GAP); return w<QDUR ? {ph:"q", i, left:(QDUR-w)/1000} : {ph:"reveal", i};
}
function battleAnswer(k){
  const ph = battlePhase(); if (ph.ph!=="q" || BT.ans[ph.i]) return;
  const item = BT.qs[ph.i], orig=item.order[k], ok = orig===(item.q.a??0);
  const pts = ok ? Math.round(500 + 500*ph.left/15) : 0;
  BT.ans[ph.i] = {k, ok, pts, ms:Math.round((15-ph.left)*1000)}; BT.score += pts;
  BT.r?.presence({name:S.name, score:BT.score, last:{i:ph.i, ok, ms:BT.ans[ph.i].ms}});
  render();
}
function botState(i){ // deterministic bots per question
  return BT.bots.map((b,j)=>{ const r=mulberry(BT.seed+i*31+j*7)(); const r2=mulberry(BT.seed+i*17+j*13)(); const ok=r<b.acc; const ms=Math.round(2500+r2*(15000-b.sp*900)); return {name:b.name, ok, ms}; });
}
function standings(){
  const ph=battlePhase(); const done = ph.ph==="end" ? BT.qs.length : ph.ph==="reveal" ? ph.i+1 : ph.ph==="q" ? ph.i : 0;
  const bots = BT.bots.map((b,j)=>{ let s=0; for(let i=0;i<done;i++){ const st=botState(i)[j]; if(st.ok) s+=Math.round(500+500*(15000-st.ms)/15000); } return {name:"🤖 "+b.name, score:s}; });
  const humans = (BT.peers.length?BT.peers:[{isMe:true,presence:{name:S.name,score:BT.score}}]).map(p=>({name:(p.presence?.name||"Player"), score: p.isMe?BT.score:(p.presence?.score||0), me:p.isMe, last:p.presence?.last}));
  if (!humans.some(h=>h.me)) humans.push({name:S.name, score:BT.score, me:true});
  return [...humans, ...bots].sort((a,b)=>b.score-a.score);
}
function renderBattleSide(){ const el=$("bside"); if (el) el.innerHTML = standings().map((p,i)=>`<div class="player ${p.me?"me":""}"><span class="av">${i+1}</span>${esc(p.name)}${p.me?" (you)":""}<span class="sc">${p.score}</span></div>`).join(""); }
let lastPh="";
function battleTick(){
  const ph=battlePhase(), sig=ph.ph+(ph.i??"")+(ph.s??"");
  if (sig!==lastPh) { lastPh=sig; $("app").innerHTML=vBattle(); renderBattleSide(); if (ph.ph==="end" && !BT.paid) { BT.paid=true; const pos=standings().findIndex(p=>p.me); const c=pos===0?20:pos<3?10:5; S.credits+=c; S.xp+=BT.score/50|0; save(); toast(`🏁 Battle over! You placed #${pos+1}: +${c} credits`); if(pos===0) confetti(); } return; }
  if (ph.ph==="q") { const t=$("btimer"); if (t){ t.style.setProperty("--p", ph.left/15*100); t.querySelector("span").textContent=Math.ceil(ph.left); } }
  renderBattleSide();
}
function vBattle(){
  const ph = battlePhase(); if (ph.ph!=="end") BT.paid=false;
  const live = !!BT.r;
  let main = "";
  if (ph.ph==="lobby") main = `<div class="card col"><div class="row between"><h2>Room ${esc(BT.code)}</h2><form class="row" style="gap:6px" onsubmit="event.preventDefault();joinBattle($('rc2').value)"><input id="rc2" value="${esc(BT.code)}" maxlength="12" style="width:130px;text-transform:uppercase" aria-label="Room code"><button class="btn ghost sm">Switch room</button></form></div><p class="small muted">${live?"Friends on this page who type the same code appear on the right in real time. When everyone's in, anyone can start.":"Live rooms need the claude.ai viewer. You can still play against practice bots."}</p>
    <div class="row"><button class="btn" onclick="startBattle(${live?"false":"true"})">${live?"Start for everyone":"Start vs bots"}</button>${live?`<button class="btn ghost" onclick="startBattle(true)">Start with bots too</button>`:""}</div>
    <p class="tiny muted">Fastest finger first: a correct answer scores 500 to 1000 points depending on speed. A wrong answer scores 0.</p></div>`;
  else if (ph.ph==="count") main = `<div class="card col" style="align-items:center;padding:40px"><span class="eyebrow">Get ready</span><span class="big">${ph.s}</span></div>`;
  else if (ph.ph==="q"||ph.ph==="reveal") {
    const item=BT.qs[ph.i], my=BT.ans[ph.i], rev=ph.ph==="reveal";
    const fastest = rev ? [...(BT.peers||[]).filter(p=>p.presence?.last?.i===ph.i&&p.presence.last.ok).map(p=>({name:p.presence.name,ms:p.presence.last.ms})), ...botState(ph.i).filter(b=>b.ok).map(b=>({name:"🤖 "+b.name,ms:b.ms})), ...(my?.ok&&!BT.peers.length?[{name:S.name,ms:my.ms}]:[])].sort((a,b)=>a.ms-b.ms) : [];
    main = `<div class="card col"><div class="row between"><span class="eyebrow">Question ${ph.i+1} of ${BT.qs.length}</span>${rev?"":`<div class="timer" id="btimer" style="--p:100"><span>15</span></div>`}</div>
      <div class="qtext">${esc(item.q.q)}</div>
      <div class="opts" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))">${item.order.map((oi,k)=>{let cls=my?.k===k?"sel":""; if(rev){ if(oi===(item.q.a??0)) cls="ok"; else if(my?.k===k) cls="bad"; } return `<button class="opt ${cls}" ${my||rev?"disabled":""} onclick="battleAnswer(${k})"><span class="k">${"ABCD"[k]}</span>${esc(item.q.o[oi])}</button>`}).join("")}</div>
      ${rev?`<div class="fb ${my?.ok?"ok":"bad"}"><b>${my?(my.ok?`+${my.pts} points in ${(my.ms/1000).toFixed(1)}s!`:"Missed this one"):"⏰ Time's up!"}</b>${fastest[0]?`<span class="small">⚡ Fastest finger: <b>${esc(fastest[0].name)}</b> (${(fastest[0].ms/1000).toFixed(1)}s)</span>`:""}</div>`:my?`<p class="small muted">Locked in! Waiting for the others…</p>`:""}</div>`;
  } else {
    const st=standings(), pos=st.findIndex(p=>p.me);
    main = `<div class="card col" style="align-items:center;text-align:center;padding:30px"><span class="mascot">${pos===0?"🏆":pos<3?"🥈":"🎖️"}</span><h2>You placed #${pos+1}</h2><p class="muted">${BT.score} points · ${Object.values(BT.ans).filter(a=>a.ok).length}/${BT.qs.length} correct</p>
      <div class="row"><button class="btn" onclick="BT.t0=0;BT.seed=0;render()">Play again</button><button class="btn ghost" onclick="go('play')">Back</button></div></div>`;
  }
  return `<div class="row between"><button class="back" onclick="clearInterval(BT.timer);go('play')">← Play</button><span class="chip">${live?"🟢 Live room":"🤖 Practice mode"} · ${esc(BT.code)}</span></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));align-items:start"><div style="grid-column:span 2;min-width:0" class="col">${main}</div>
  <div class="card col"><h3>Leaderboard</h3><div class="players" id="bside"></div></div></div>`;
}

/* ---------- mental maths sprint ---------- */
let SP = null;
function sprintQ(){
  const t = Math.floor(Math.random()*5), a=2+Math.floor(Math.random()*18), b=2+Math.floor(Math.random()*12);
  if (t===0) return {q:`${a}²`, a:a*a};
  if (t===1) return {q:`(−${a}) × ${b}`, a:-a*b};
  if (t===2) return {q:`√${b*b}`, a:b};
  if (t===3) return {q:`${b*10}% of ${a*10}`, a:b*a};
  return {q:`−${a} + ${b} − ${a+b}`, a:-2*a};
}
function startSprint(){ SP={score:0, end:Date.now()+30000, cur:sprintQ(), streak:0}; go("sprint"); SP.int=setInterval(()=>{ if(view!=="sprint"){clearInterval(SP.int);return;} const l=Math.max(0,Math.ceil((SP.end-Date.now())/1000)); const e=$("spt"); if(e) e.textContent=l+"s"; if(l<=0){ clearInterval(SP.int); endSprint(); } },250); setTimeout(()=>$("spa")?.focus(),50); }
function sprintAns(e){ e.preventDefault(); const v=$("spa").value.trim().replace("−","-"); if(v==="") return; logActivity(1); if (+v===SP.cur.a){ SP.score++; SP.streak++; SP.fb=SP.streak>=3?"🔥 "+SP.streak+" in a row!":"✅"; } else { SP.streak=0; SP.fb=`❌ It was ${SP.cur.a}`; } SP.cur=sprintQ(); render(); setTimeout(()=>$("spa")?.focus(),10); }
function endSprint(){ SP.done=true; const best=SP.score>S.sprintBest; if(best){ S.sprintBest=SP.score; if (SP.score>=6){ S.credits+=10; toast("New best! +10 credits 🪙"); confetti(); } } S.xp+=SP.score*3; save(); render(); }
function vSprint(){
  if (!SP) return vPlay();
  if (SP.done) return `<div class="card col" style="align-items:center;text-align:center;padding:30px"><span class="mascot">🧠</span><h2>${SP.score} correct!</h2><p class="muted">Best: ${S.sprintBest}</p><div class="row"><button class="btn sun" onclick="startSprint()">Again</button><button class="btn ghost" onclick="go('play')">Back</button></div></div>`;
  return `<div class="row between"><button class="back" onclick="clearInterval(SP.int);go('play')">← Play</button><span class="pill" id="spt">30s</span><span class="pill">✓ ${SP.score}</span></div>
  <div class="card col" style="align-items:center;text-align:center;padding:30px"><span class="big">${esc(SP.cur.q)}</span>
  <form onsubmit="sprintAns(event)" class="row" style="justify-content:center"><input id="spa" inputmode="numeric" autocomplete="off" style="width:160px;font-size:1.4rem;text-align:center" aria-label="Answer"><button class="btn sun">Go</button></form><p>${esc(SP.fb||"Type the answer and press Enter")}</p></div>`;
}

/* ---------- focus room: pomodoro + lock ---------- */
let F = {ph:"idle", left:25*60, run:false, distr:0, cycles:0, task:"", int:null, fr:null, buddies:[]};
function focusStart(){
  F.task = $("ftask")?.value||F.task; F.ph="focus"; F.left=25*60; F.run=true; F.distr=0;
  document.documentElement.requestFullscreen?.().catch(()=>{});
  focusLoop(); joinFocusHall(); render();
}
function focusLoop(){ clearInterval(F.int); F.int=setInterval(()=>{ if(!F.run) return; F.left--; if(F.left<=0){ if(F.ph==="focus"){ F.cycles++; S.focusMins+=25; S.xp+=25; save(); F.ph="break"; F.left=5*60; toast("☕ 25 minutes done! Take a 5-minute break."); confetti(); try{document.exitFullscreen?.()}catch(e){} } else { F.ph="focus"; F.left=25*60; toast("Break over. Back to focus 💪"); document.documentElement.requestFullscreen?.().catch(()=>{}); } render(); } const e=$("pomo"); if(e) e.textContent=fmt(F.left); },1000); }
const fmt = s => String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
function focusStop(){ F.ph="idle"; F.run=false; clearInterval(F.int); try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} F.fr?.presence({status:"idle"}); render(); }
document.addEventListener("visibilitychange", ()=>{ if (document.hidden && F.ph==="focus" && F.run) { F.distr++; F.run=false; F.away=true; } else if (!document.hidden && F.away) { F.away=false; render(); toast("👀 You left the Focus Room! The timer paused. Tap Resume when you're back."); } });
function joinFocusHall(){
  if (!ROOM?.join || F.fr) { F.fr?.presence({name:S.name,status:F.ph,until:Date.now()+F.left*1000}); return; }
  try { F.fr = ROOM.join("focus-hall"); F.fr.onPeers(ch=>{ F.buddies=ch.peers; if(view==="focus"){ const el=$("buddies"); if(el) el.innerHTML=buddyHTML(); } }); F.fr.presence({name:S.name,status:F.ph,until:Date.now()+F.left*1000}); } catch(e){}
}
const buddyHTML = () => F.buddies.length ? F.buddies.map(p=>`<div class="player ${p.isMe?"me":""}"><span class="av">${esc((p.presence?.name||"?")[0])}</span>${esc(p.presence?.name||"Friend")}${p.isMe?" (you)":""}<span class="sc small">${p.presence?.status==="focus"?"🎯 focusing":p.presence?.status==="break"?"☕ break":"💤"}</span></div>`).join("") : `<p class="small muted">${ROOM?"Nobody else is studying right now. Share this page with friends!":"Live study buddies need the claude.ai viewer."}</p>`;
function vFocus(){
  if (F.ph!=="idle") return `<div class="lockscreen"><span class="eyebrow">${F.ph==="focus"?"🎯 Focus · screen locked":"☕ Break time"}</span><div class="pomo" id="pomo">${fmt(F.left)}</div>
    <p class="muted">${F.task?`Working on: <b>${esc(F.task)}</b>`:"Stay on this screen. Switching tabs pauses the timer."}</p>
    <div class="row" style="justify-content:center">${F.run?`<button class="btn ghost" onclick="F.run=false;render()">Pause</button>`:`<button class="btn" onclick="F.run=true;render()">Resume</button>`}
    ${F.ph==="focus"?`<button class="btn sun" onclick="focusStop();go('learn')">Open a sheet</button>`:""}<button class="btn coral" id="endf" onclick="if(this.dataset.c)focusStop();else{this.dataset.c=1;this.textContent='Tap again to end'}">End session</button></div>
    <p class="small">🍅 Pomodoros today: ${F.cycles} · 👀 Times you left: ${F.distr}</p>
    <div class="card col" style="max-width:360px;width:100%;text-align:left"><b class="small">Studying with you now</b><div class="players" id="buddies">${buddyHTML()}</div></div></div>`;
  return `<div class="topbar">${backBtn("Home","home")}${pills()}</div><span class="eyebrow">Focus room</span><h1>25 calm minutes of deep work 🌿</h1><p class="muted">25 minutes of deep work, then a 5-minute break. The screen goes full-screen, and leaving the tab pauses your timer and gets counted.</p>
  <div class="grid g2"><div class="card col"><label class="eyebrow" for="ftask">What will you work on?</label><input id="ftask" placeholder="e.g. Quadratic formula, 10 questions" value="${esc(F.task)}">
    <div class="pomo">25:00</div><button class="btn block" onclick="focusStart()">🔒 Start focus session</button><p class="tiny muted">Total focus time: ${S.focusMins} min</p></div>
    <div class="card col"><h3>🎥 Study with friends</h3><p class="small muted">Start a call, paste the link in your group, and press start together. Everyone who opens Curio shows up below.</p>
      <a class="btn mint" href="https://meet.google.com/new" target="_blank" rel="noopener">Start a Google Meet</a>
      <div class="players" id="buddies">${buddyHTML()}</div><button class="btn ghost sm" onclick="joinFocusHall();render()">Show me as online</button></div></div>`;
}

/* ---------- year plan ---------- */
function vPlan(){
  const months = [["Apr","Foundation Check + repair · Linear Equations",["LE"]],["May","Linear Equations: graphs & consistency",["LE"]],["Jun","Summer revision · Multi-concept warm-up",[]],["Jul","Quadratic Equations",["QE"]],["Aug","Quadratic word problems · Triangles",["QE","TR"]],["Sep","Half-yearly revision",[]],["Oct","Triangles: BPT, areas · Trigonometry",["TR","TG"]],["Nov","Trigonometry: identities, heights & distances",["TG"]],["Dec","Full revision cycle 1 · HOTS",[]],["Jan","Pre-boards · case-based papers",[]],["Feb","Weak-area sprint · past papers",[]],["Mar","Board exams 🎯",[]]];
  const cur = new Date(now()).getMonth(); const idxNow = (cur+9)%12; // Apr = 0
  const weakT = ["LE","QE","TR","TG"].filter(t=>topicMastery(t)<0.6);
  const weakF = FOUND.filter(c=>mastery(c)<0.6);
  const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], due=dueConcepts(), weak=[...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b));
  const week = days.map((d,i)=> i===6 ? [d,"🎮 Rest day: Class Battle with friends"] : i===5 ? [d,"📝 Mixed mock paper (multi-concept)"] : [d, i===0&&due.length?`🧠 Spaced review: ${CONCEPTS[due[0]].n}`:`🎯 ${CONCEPTS[weak[i%weak.length]].n} sheet · 🃏 5 flashcards`]);
  return `<div class="topbar">${backBtn("Home","home")}${pills()}</div>${heatmapHTML()}${S.history.length?`<div class="card col"><h3>Recent sheets</h3>${S.history.slice(0,8).map(h=>`<div class="row between small"><span>${esc(h.title)}</span><span class="chip ${h.score>=PASS?"easy":"hard"}">${h.score}/10</span></div>`).join("")}</div>`:""}<span class="eyebrow">My plan · April to March</span><h1>A year plan that adapts to you</h1><p class="muted">Built for Class 10 boards in March, with revision cycles every term. It adapts as your mastery changes: weak chapters get extra revision slots automatically.</p>
  <div class="card col"><h3>This week</h3>${week.map(([d,t],i)=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><b style="width:44px">${d}</b><span class="small">${esc(t)}</span></div>`).join("")}</div>
  <div class="plan">${months.map(([m,txt,ts],i)=>{const isRev=!ts.length; const extra = isRev && i>idxNow ? weakT : []; const st = i<idxNow?"done":i===idxNow?"now":"";
    return `<div class="month ${st}"><div class="row between"><b>${m}</b>${st==="done"?`<span class="tag" style="background:var(--mint-soft);color:var(--mint-deep)">Done ✓</span>`:st==="now"?`<span class="tag" style="background:var(--brand);color:#fff">Now</span>`:""}</div>
    <span class="small">${esc(txt)}</span>${i===0&&weakF.length?`<span class="tag" style="background:var(--violet-soft);color:var(--violet)">+ Repair: ${weakF.slice(0,2).map(c=>CONCEPTS[c].n).join(", ")}</span>`:""}
    ${extra.map(t=>`<span class="tag" style="background:var(--coral-soft);color:var(--coral-deep)">🔁 Extra: ${TOPICS[t].n} (weak)</span>`).join("")}
    ${ts.map(t=>`<div class="bar thin"><i style="width:${pct(topicMastery(t))}%;background:${masteryColor(topicMastery(t))}"></i></div>`).join("")}</div>`}).join("")}</div>`;
}
