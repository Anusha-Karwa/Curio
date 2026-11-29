/* ===== Curio · Play: five quick maths games that feed the learner model ===== */
const GAMES = {
  roots:{n:"Root Catcher", t:"QE", e:"🫧", d:"Catch both roots of the quadratic before they float away.", tag:"Quadratics"},
  detective:{n:"Error Detective", t:"ALL", e:"🔍", d:"Spot the wrong step in a worked solution, then name the mistake.", tag:"All chapters"},
  memory:{n:"Trig Memory Match", t:"TG", e:"🃏", d:"Flip cards to pair trig values, ratios and identities.", tag:"Trigonometry"},
  lines:{n:"Line Meet", t:"LE", e:"📈", d:"Slide a line until it crosses, runs parallel or overlaps.", tag:"Linear equations"},
  shadow:{n:"Shadow Height", t:"TR", e:"🌳", d:"Use shadows and angles to find how tall the tree is.", tag:"Triangles + Trig"},
};
let GM = null, GTIMER = null;
/* every game reports here, in one shared format */
function logAttempt({concept, correct, misconception=null, timeTaken=0}){
  console.log("logAttempt", {concept, correct, misconception, timeTaken});
  if (GM) GM.attempts.push({concept, correct, misconception, timeTaken});
  (Array.isArray(concept)?concept:[concept]).forEach(c=>{ if (CONCEPTS[c]) bkt(c, correct, "medium", null); });
  if (misconception && MISC[misconception]) S.misc[misconception]=(S.misc[misconception]||0)+1;
  const cb=S.calib.game||{n:0,c:0,ai:0,aic:0}; cb.n++; if (correct) cb.c++; S.calib.game=cb;
  logActivity(1); save();
}
const inGame = g => view==="game" && P.g===g && GM && GM.g===g && !GM.done;
function startGame(g){ clearInterval(GTIMER); GM={g, attempts:[], score:0, t0:Date.now(), done:false}; INIT[g](); go("game",{g}); }
function endGame(){
  if (!GM || GM.done) return; GM.done=true; clearInterval(GTIMER);
  const c=Math.min(30, Math.round(GM.score/40)); GM.credits=c; S.credits+=c; S.xp+=Math.round(GM.score/10);
  S.gameBest=S.gameBest||{}; GM.best = GM.score > (S.gameBest[GM.g]||0); if (GM.best) S.gameBest[GM.g]=GM.score;
  save(); render(); if (GM.attempts.filter(a=>a.correct).length/Math.max(1,GM.attempts.length)>=0.7) confetti();
}
function hud(extra=""){ return `<div class="topbar"><button class="back" onclick="leaveGame()">← Play</button><div class="row"><span class="pill">⭐ <span id="gscore">${GM.score}</span></span>${extra}</div></div>`; }
function leaveGame(){ clearInterval(GTIMER); if (GM) GM.done=true; go("play"); }
function addScore(n){ GM.score=Math.max(0,GM.score+n); const e=$("gscore"); if (e) e.textContent=GM.score; }
function vGame(){
  const g=P.g; if (!GAMES[g]) return vPlay();
  if (!GM || GM.g!==g) { GM={g, attempts:[], score:0, t0:Date.now(), done:false}; INIT[g](); }
  if (GM.done) return gameResults();
  return VIEW[g]();
}
function gameResults(){
  const A=GM.attempts, ok=A.filter(a=>a.correct).length, mis={};
  A.forEach(a=>{ if (a.misconception) mis[a.misconception]=(mis[a.misconception]||0)+1; });
  const cs=[...new Set(A.flatMap(a=>Array.isArray(a.concept)?a.concept:[a.concept]))].filter(c=>CONCEPTS[c]);
  return `<div class="topbar"><button class="back" onclick="go('play')">← Play</button></div>
  <div class="hero soft"><div class="col"><span class="eyebrow">${GAMES[GM.g].n} · results</span><h1>${GM.score} points ${GM.best?"· new best! 🏆":""}</h1>
    <p class="muted">${ok} of ${A.length} attempts correct · +${GM.credits} credits</p>
    <div class="row"><button class="btn" onclick="startGame('${GM.g}')">Play again</button><button class="btn ghost" onclick="go('play')">Other games</button></div></div><div class="mascot">${GM.best?"🏆":"🎮"}</div></div>
  ${Object.keys(mis).length?`<div class="card col soft"><h3>🔍 Patterns Curio noticed</h3>${Object.entries(mis).map(([k,n])=>`<div class="notif red"><span class="nico">⚠️</span><div class="col" style="gap:2px"><b>${esc(MISC[k].n)} · ${n}×</b><span class="small">${esc(MISC[k].fix)}</span></div></div>`).join("")}</div>`:`<div class="card soft"><b>No misconception patterns this round. Clean thinking! ✨</b></div>`}
  ${cs.length?`<div class="card col soft"><h3>Mastery after this game</h3>${cs.map(c=>`<div class="mrow"><span class="small"><b>${CONCEPTS[c].n}</b></span><div class="bar thin"><i style="width:${pct(mastery(c))}%;background:${masteryColor(mastery(c))}"></i></div><b class="small" style="text-align:right">${pct(mastery(c))}%</b></div>`).join("")}</div>`:""}`;
}
const INIT={}, VIEW={};

/* ---------- 1. Root Catcher ---------- */
INIT.roots = () => Object.assign(GM, {round:0, rounds:10});
VIEW.roots = () => {
  if (!GM.round) return `${hud()}<div class="card soft col" style="align-items:center;text-align:center;gap:14px;padding:34px"><span style="font-size:3rem">🫧</span><h2>Root Catcher</h2><p class="muted" style="max-width:440px">A quadratic appears at the top. Tap the <b>two roots</b> as they float down. Wrong taps cost points, and every round gets faster. 10 rounds.</p><button class="btn" onclick="rcRound()">Start</button></div>`;
  return `${hud(`<span class="pill">Round <span id="rcround">${GM.round}</span>/10</span><span class="pill">⏱ <span id="rctime">15</span>s</span>`)}
  <div class="card soft col" style="gap:10px;padding:16px"><div class="row between"><span class="eyebrow">Find both roots</span><span class="small muted" id="rcfound">Caught: –</span></div><div class="rc-eq" id="rceq"></div>
  <div class="rc" id="rc"></div></div>`;
};
function rcRound(){
  if (!GM || GM.g!=="roots" || GM.done) return;
  GM.round++; if (GM.round>GM.rounds) return endGame();
  let r1,r2; do { r1=rnd([-9,-8,-7,-6,-5,-4,-3,-2,-1,1,2,3,4,5,6,7,8,9]); r2=rnd([-9,-8,-7,-6,-5,-4,-3,-2,-1,1,2,3,4,5,6,7,8,9]); } while (r1===r2);
  Object.assign(GM, {r:[r1,r2], caught:new Set(), bubbles:[], rStart:Date.now(), speed:38+GM.round*9, lastSpawn:0, lastT:performance.now(), roundOver:false});
  if (!(view==="game" && P.g==="roots")) return; render();
  if ($("rceq")) $("rceq").textContent = poly(1,-(r1+r2),r1*r2);
  requestAnimationFrame(rcLoop);
}
function rcLoop(t){
  if (!inGame("roots") || GM.roundOver) return;
  const box=$("rc"); if (!box) return; const H=box.clientHeight, W=box.clientWidth, dt=(t-GM.lastT)/1000; GM.lastT=t;
  const left=Math.max(0, 15-(Date.now()-GM.rStart)/1000); const te=$("rctime"); if (te) te.textContent=Math.ceil(left);
  if (left<=0){ GM.roundOver=true; logAttempt({concept:"qe_fact", correct:false, misconception:null, timeTaken:15000}); toast(`⏰ Time! The roots were ${N(GM.r[0])} and ${N(GM.r[1])}.`); setTimeout(rcRound, 1300); return; }
  if (t-GM.lastSpawn > Math.max(380, 900-GM.round*45)){
    GM.lastSpawn=t; const [r1,r2]=GM.r; const need=GM.r.filter(r=>!GM.caught.has(r));
    const pool=[...need,...need,-r1,-r2,r1+r2,r1*r2>30?r1+1:r1*r2,rnd([-9,-6,-4,-1,3,5,7,8])];
    const v=rnd(pool), el=document.createElement("button"); el.className="bub"; el.textContent=N(v); el.style.left=(8+Math.random()*(W-64))+"px"; el.style.top="-56px";
    const b={v, y:-56, el, sp:GM.speed*(0.8+Math.random()*0.5)}; el.onclick=()=>rcTap(b); box.appendChild(el); GM.bubbles.push(b);
  }
  GM.bubbles = GM.bubbles.filter(b=>{ b.y+=b.sp*dt; b.el.style.transform=`translateY(${b.y+56}px)`; if (b.y>H){ b.el.remove(); return false; } return true; });
  requestAnimationFrame(rcLoop);
}
function rcTap(b){
  if (GM.roundOver || b.done) return; b.done=true; const [r1,r2]=GM.r;
  if (GM.r.includes(b.v) && !GM.caught.has(b.v)){
    GM.caught.add(b.v); b.el.classList.add("ok"); setTimeout(()=>b.el.remove(),350); addScore(30);
    const f=$("rcfound"); if (f) f.textContent="Caught: "+[...GM.caught].map(N).join(", ");
    if (GM.caught.size===2){ GM.roundOver=true; const ms=Date.now()-GM.rStart; addScore(70+Math.round(Math.max(0,15000-ms)/150));
      logAttempt({concept:"qe_fact", correct:true, misconception:null, timeTaken:ms}); toast(rnd(["🎯 Both roots!","✨ Nailed it!","🔥 Quick hands!"])); GM.bubbles.forEach(x=>x.el.remove()); setTimeout(rcRound, 900); }
  } else {
    const mis = (b.v===-r1 || b.v===-r2) ? "m_sign" : (b.v===r1+r2 || b.v===r1*r2) ? "m_formula" : null;
    b.el.classList.add("bad"); setTimeout(()=>b.el.remove(),400); addScore(-15);
    logAttempt({concept:"qe_fact", correct:false, misconception:mis, timeTaken:Date.now()-GM.rStart});
    if (mis==="m_sign") toast("Careful with signs: (x − 3) = 0 gives x = +3"); else if (mis) toast("That's a coefficient, not a root");
  }
}

/* ---------- 2. Error Detective ---------- */
const CASES = [
 {c:"le_sub", q:"Solve 2x + 3y = 12 and x − y = 1", s:["From eq. 2: x = y + 1","Substitute: 2(y + 1) + 3y = 12","2y + 2 + 3y = 12","5y = 12 + 2","5y = 14, so y = 14/5"], w:3, fix:"5y = 12 − 2 = 10, so y = 2 and x = 3", m:"m_sign", o:["m_sign","m_distrib","m_elim"]},
 {c:"le_sub", q:"Solve x + y = 7 and 3x − 2y = 6", s:["y = 7 − x","3x − 2(7 − x) = 6","3x − 14 − 2x = 6","x − 14 = 6","x = 20"], w:2, fix:"−2(7 − x) = −14 + 2x, so 5x = 20 and x = 4", m:"m_distrib", o:["m_distrib","m_sign","m_calc"]},
 {c:"le_elim", q:"Solve 2x + 3y = 8 and 3x + 2y = 7 by elimination", s:["Multiply eq. 1 by 3: 6x + 9y = 24","Multiply eq. 2 by 2: 6x + 4y = 14","Add the equations: 12x + 13y = 38","Solve for y…"], w:2, fix:"Subtract instead: 5y = 10, so y = 2 and x = 1", m:"m_elim", o:["m_elim","m_sign","m_consist"]},
 {c:"le_cons", q:"Do 2x + 4y = 6 and x + 2y = 5 have a solution?", s:["a₁/a₂ = 2/1 = 2","b₁/b₂ = 4/2 = 2","c₁/c₂ = 6/5","a₁/a₂ = b₁/b₂, so the lines coincide","Infinitely many solutions"], w:3, fix:"c₁/c₂ ≠ 2, so the lines are parallel: no solution", m:"m_consist", o:["m_consist","m_ratio","m_calc"]},
 {c:"le_form", q:"A father is 3 times his son's age. In 5 years their ages add to 50. Find the son's age.", s:["Let father = x, so son = 3x","In 5 years: x + 5 and 3x + 5","(x + 5) + (3x + 5) = 50","4x = 40, x = 10","Son is 3x = 30 years"], w:0, fix:"Let son = x, father = 3x. Then 4x + 10 = 50 and the son is 10", m:"m_word_var", o:["m_word_var","m_sign","m_calc"]},
 {c:"qe_fact", q:"Solve x² − 5x + 6 = 0", s:["Two numbers with product 6 and sum −5: −2 and −3","x² − 2x − 3x + 6 = 0","x(x − 2) − 3(x − 2) = 0","(x − 3)(x − 2) = 0","x = −3 or x = −2"], w:4, fix:"(x − 3) = 0 gives x = +3, and (x − 2) = 0 gives x = +2", m:"m_sign", o:["m_sign","m_root_pos","m_formula"]},
 {c:"qe_fact", q:"Solve 3x² = 12x", s:["3x² = 12x","Divide both sides by 3x: x = 4","Check: 3(16) = 48 = 12(4) ✓","So the only root is x = 4"], w:1, fix:"3x² − 12x = 0, so 3x(x − 4) = 0 and x = 0 or 4", m:"m_divide_var", o:["m_divide_var","m_root_pos","m_calc"]},
 {c:"qe_form", q:"Solve 2x² − 7x + 3 = 0 with the formula", s:["a = 2, b = −7, c = 3","D = 49 − 24 = 25","x = (7 ± 5) / 2","x = 6 or x = 1"], w:2, fix:"Divide by 2a = 4: x = 3 or x = 1/2", m:"m_formula", o:["m_formula","m_disc","m_sign"]},
 {c:"f_exp", q:"Solve x² − 16 = 0", s:["x² = 16","Take the square root: x = 4","So x = 4 is the only root"], w:1, fix:"x = ±4: both 4 and −4 work", m:"m_root_pos", o:["m_root_pos","m_sign","m_divide_var"]},
 {c:"qe_word", q:"A rectangle is 3 m longer than wide, with area 40 m². Find the width.", s:["w(w + 3) = 40","w² + 3w − 40 = 0","(w + 8)(w − 5) = 0","w = −8 or w = 5","So the width is −8 m or 5 m"], w:4, fix:"A width can't be negative, so w = 5 m only", m:"m_reject", o:["m_reject","m_sign","m_word_var"]},
 {c:"qe_disc", q:"Find the nature of the roots of x² + 4x + 5 = 0", s:["a = 1, b = 4, c = 5","D = 16 − 20 = −4","D < 0","So the roots are real and equal"], w:3, fix:"D < 0 means no real roots", m:"m_disc", o:["m_disc","m_formula","m_calc"]},
 {c:"tr_area", q:"Two similar triangles have sides in the ratio 3 : 5. Find the ratio of their areas.", s:["The triangles are similar","Ratio of sides = 3 : 5","Ratio of areas = 3 : 5","So the larger one has 5/3 times the area"], w:2, fix:"Square it: areas are 9 : 25", m:"m_area_ratio", o:["m_area_ratio","m_ratio","m_corr"]},
 {c:"tr_bpt", q:"DE ∥ BC, AD = 3, DB = 2, AE = 6. Find EC.", s:["DE ∥ BC, so BPT applies","AD/AB = AE/EC","3/5 = 6/EC","EC = 10"], w:1, fix:"Use part : part. AD/DB = AE/EC, so 3/2 = 6/EC and EC = 4", m:"m_bpt", o:["m_bpt","m_corr","m_area_ratio"]},
 {c:"tr_sim", q:"△ABC ~ △PQR with AB = 4, BC = 6, PQ = 8. Find QR.", s:["△ABC ~ △PQR means A↔P, B↔Q, C↔R","Scale factor = PQ/AB = 8/4 = 2","QR corresponds to AC","So QR = 2 × AC"], w:2, fix:"QR corresponds to BC, so QR = 2 × 6 = 12", m:"m_corr", o:["m_corr","m_ratio","m_bpt"]},
 {c:"tr_pyth", q:"A 10 m ladder reaches 8 m up a wall. How far is its foot from the wall?", s:["Ladder, wall and ground form a right triangle","The ladder is the hypotenuse: 10 m","Distance² = 10² + 8²","Distance² = 164","Distance = √164 m"], w:2, fix:"Subtract: distance² = 100 − 64 = 36, so 6 m", m:"m_hyp", o:["m_hyp","m_calc","m_sign"]},
 {c:"tr_sim", q:"A 2 m stick casts a 3 m shadow. A tree casts a 12 m shadow. How tall is the tree?", s:["Sun rays make equal angles, so the triangles are similar","height/shadow is the same for both","2/3 = 12/h","h = 18 m"], w:2, fix:"Keep height over shadow: 2/3 = h/12, so h = 8 m", m:"m_ratio", o:["m_ratio","m_corr","m_area_ratio"]},
 {c:"tg_ratio", q:"If tan θ = 5/12, find sin θ.", s:["Opposite = 5, adjacent = 12","Hypotenuse = √(25 + 144) = 13","sin θ = adjacent / hypotenuse","sin θ = 12/13"], w:2, fix:"sin θ = opposite / hypotenuse = 5/13", m:"m_trig_swap", o:["m_trig_swap","m_std_vals","m_hyp"]},
 {c:"tg_std", q:"Find sin 60° × cos 30°.", s:["sin 60° = 1/2","cos 30° = √3/2","Product = √3/4"], w:0, fix:"sin 60° = √3/2, so the product is 3/4", m:"m_std_vals", o:["m_std_vals","m_trig_linear","m_ident"]},
 {c:"tg_ident", q:"Evaluate sin(30° + 60°).", s:["sin(30° + 60°) = sin 30° + sin 60°","= 1/2 + √3/2","= (1 + √3)/2"], w:0, fix:"sin(30° + 60°) = sin 90° = 1. sin doesn't split over +", m:"m_trig_linear", o:["m_trig_linear","m_std_vals","m_ident"]},
 {c:"tg_ident", q:"Simplify (1 + tan²θ) cos²θ.", s:["1 + tan²θ = cosec²θ","So the expression = cosec²θ · cos²θ","= cot²θ"], w:0, fix:"1 + tan²θ = sec²θ, and sec²θ · cos²θ = 1", m:"m_ident", o:["m_ident","m_trig_swap","m_trig_linear"]},
 {c:"tg_hd", q:"From 20 m away, a tower's top is at 30° elevation. Find its height.", s:["Right triangle: distance 20 m, angle 30°","tan 30° = distance / height","1/√3 = 20/h","h = 20√3 m"], w:1, fix:"tan 30° = height / distance, so h = 20/√3 ≈ 11.5 m", m:"m_trig_swap", o:["m_trig_swap","m_std_vals","m_hyp"]},
];
INIT.detective = () => Object.assign(GM, {list:shuffle(CASES).slice(0,6), i:0, phase:"step", picked:null, wrongSteps:[], t:Date.now()});
VIEW.detective = () => {
  const k=GM.list[GM.i];
  return `${hud(`<span class="pill">Case ${GM.i+1}/6</span>`)}
  <div class="card soft col" style="gap:14px"><div class="row between"><span class="eyebrow">🔍 One step has a planted mistake</span><span class="chip">${TOPICS[CONCEPTS[k.c].t]?.n||"Foundations"}</span></div>
    <h2>${esc(k.q)}</h2>
    <div class="col" style="gap:8px">${k.s.map((st,j)=>{ let cls = GM.wrongSteps.includes(j)?"fine":""; if (GM.phase!=="step" && j===k.w) cls="culprit";
      return `<button class="dstep ${cls}" ${GM.phase!=="step"||GM.wrongSteps.includes(j)?"disabled":""} onclick="detStep(${j})"><span class="dn">${j+1}</span><span>${esc(st)}</span>${cls==="fine"?`<span class="small" style="margin-left:auto">✓ fine</span>`:""}</button>`; }).join("")}</div>
    ${GM.phase==="step"?`<p class="small muted">Tap the step you think is wrong.</p>`:""}
    ${GM.phase==="why"?`<div class="col" style="gap:8px"><b>Good catch! What went wrong in step ${k.w+1}?</b>${shuffle(k.o).map(o=>`<button class="opt-row" onclick="detWhy('${o}')">${esc(MISC[o].n)}</button>`).join("")}</div>`:""}
    ${GM.phase==="done"?`<div class="fb ${GM.lastOk?"ok":"bad"}"><b>${GM.lastOk?"🕵️ Case solved!":"Not quite"}</b><span class="small"><b>Mistake:</b> ${esc(MISC[k.m].n)}. <b>Correct step:</b> ${esc(k.fix)}</span><span class="small muted">${esc(MISC[k.m].fix)}</span><button class="btn sm" style="align-self:flex-start" onclick="detNext()">${GM.i<5?"Next case →":"See results"}</button></div>`:""}
  </div>`;
};
function detStep(j){ const k=GM.list[GM.i]; if (j===k.w){ GM.phase="why"; addScore(GM.wrongSteps.length?30:60); } else { GM.wrongSteps.push(j); addScore(-10); if (GM.wrongSteps.length>=2){ GM.phase="done"; GM.lastOk=false; logAttempt({concept:k.c, correct:false, misconception:k.m, timeTaken:Date.now()-GM.t}); } } render(); }
function detWhy(o){ const k=GM.list[GM.i]; const ok=o===k.m; GM.lastOk=ok; GM.phase="done"; if (ok) addScore(40);
  logAttempt({concept:k.c, correct:ok && !GM.wrongSteps.length, misconception: ok?null:k.m, timeTaken:Date.now()-GM.t}); render(); }
function detNext(){ if (GM.i>=5) return endGame(); GM.i++; GM.phase="step"; GM.wrongSteps=[]; GM.t=Date.now(); render(); }

/* ---------- 3. Trig Memory Match ---------- */
const TRIG_PAIRS = [
 ["sin 30°","1/2","tg_std"],["sin 60°","√3/2","tg_std"],["sin 45°","1/√2","tg_std"],["tan 45°","1","tg_std"],["tan 60°","√3","tg_std"],["tan 30°","1/√3","tg_std"],["cos 90°","0","tg_std"],["tan 90°","Not defined","tg_std"],
 ["sin θ","Opposite / Hypotenuse","tg_ratio"],["cos θ","Adjacent / Hypotenuse","tg_ratio"],["tan θ","Opposite / Adjacent","tg_ratio"],["cosec θ","1 / sin θ","tg_ratio"],["sec θ","1 / cos θ","tg_ratio"],["cot θ","1 / tan θ","tg_ratio"],
 ["1 + tan²θ","sec²θ","tg_ident"],["1 + cot²θ","cosec²θ","tg_ident"],["sin(90° − θ)","cos θ","tg_ident"],["cos(90° − θ)","sin θ","tg_ident"],["sin²θ + cos²θ","1 (identity)","tg_ident"],
];
INIT.memory = () => { const pick=shuffle(TRIG_PAIRS).slice(0,8);
  Object.assign(GM, {cards:shuffle(pick.flatMap((p,i)=>[{k:i,s:"q",txt:p[0],c:p[2]},{k:i,s:"a",txt:p[1],c:p[2]}])), open:[], matched:new Set(), moves:0, lock:false, start:Date.now()});
  clearInterval(GTIMER); GTIMER=setInterval(()=>{ if (!inGame("memory")) return clearInterval(GTIMER); const e=$("mtime"); if (e) e.textContent=Math.floor((Date.now()-GM.start)/1000)+"s"; },500); };
VIEW.memory = () => `${hud(`<span class="pill">Moves ${GM.moves}</span><span class="pill">⏱ <span id="mtime">${Math.floor((Date.now()-GM.start)/1000)}s</span></span>`)}
  <p class="small muted">Find all 8 pairs. Each pair is an expression and its value or meaning.</p>
  <div class="mgrid">${GM.cards.map((c,i)=>`<button class="mcard ${GM.open.includes(i)||GM.matched.has(i)?"flip":""} ${GM.matched.has(i)?"got":""}" onclick="memFlip(${i})" aria-label="Card ${i+1}"><span class="in"><span class="face front">?</span><span class="face back ${c.s}">${esc(c.txt)}</span></span></button>`).join("")}</div>`;
function memFlip(i){
  if (GM.lock || GM.open.includes(i) || GM.matched.has(i)) return;
  GM.open.push(i); render();
  if (GM.open.length<2) return;
  GM.moves++; GM.lock=true; const [a,b]=GM.open.map(x=>GM.cards[x]);
  setTimeout(()=>{
    if (a.k===b.k){ GM.open.forEach(x=>GM.matched.add(x)); addScore(100); logAttempt({concept:a.c, correct:true, timeTaken:0}); }
    else { addScore(-10); if (a.s!==b.s){ const q=a.s==="q"?a:b; logAttempt({concept:q.c, correct:false, misconception:{tg_std:"m_std_vals",tg_ratio:"m_trig_swap",tg_ident:"m_ident"}[q.c]}); } }
    GM.open=[]; GM.lock=false;
    if (GM.matched.size===GM.cards.length){ addScore(Math.max(0, 300-Math.floor((Date.now()-GM.start)/1000)*3)); return endGame(); }
    render();
  }, a.k===b.k?450:900);
}

/* ---------- 4. Line Meet ---------- */
INIT.lines = () => { Object.assign(GM, {round:0}); lmRound(true); };
function lmRound(init){
  if (!GM || GM.g!=="lines" || GM.done) return;
  GM.round++; if (GM.round>5) return endGame();
  let a1=rnd([1,2,3]), b1=rnd([-3,-2,-1,1,2,3]), x0=rnd([-4,-3,-2,-1,0,1,2,3,4]), y0=rnd([-3,-2,-1,1,2,3]);
  Object.assign(GM, {L1:[a1,b1,a1*x0+b1*y0], star:[x0,y0], goal:rnd(["cross","parallel","overlap"]), L2:[1,1,0], tries:0, solved:false, t:Date.now()});
  if (!init) render();
}
function lmKind(L1,L2){ const [a1,b1,c1]=L1,[a2,b2,c2]=L2; if (!a2&&!b2) return "none"; if (a1*b2!==a2*b1) return "unique"; return (a1*c2===a2*c1 && b1*c2===b2*c1) ? "infinite" : "parallel"; }
const LMSG={unique:"✳️ Lines intersect: unique solution", parallel:"↔️ Lines are parallel: no solution", infinite:"🟰 Lines coincide: infinitely many solutions", none:"Pick a or b so it's a line"};
function lineEq([a,b,c]){ const t=(k,v,f)=>k===0?"":(k<0?(f?"−":" − "):(f?"":" + "))+(Math.abs(k)===1?"":Math.abs(k))+v; const l=(t(a,"x",true)+t(b,"y",!a))||"0"; return `${l} = ${N(c)}`; }
function lmSVG(){
  const S=15, M=v=>150+v*S, Y=v=>150-v*S;
  const seg=([a,b,c])=>{ if (!a&&!b) return null; if (b!==0) return [-10,(c+10*a)/b,10,(c-10*a)/b]; return [c/a,-10,c/a,10]; };
  let g=""; for (let i=-10;i<=10;i++){ g+=`<line x1="${M(i)}" y1="0" x2="${M(i)}" y2="300" stroke="var(--line)" stroke-width="${i===0?1.6:.6}"/><line x1="0" y1="${Y(i)}" x2="300" y2="${Y(i)}" stroke="var(--line)" stroke-width="${i===0?1.6:.6}"/>`; }
  const l=(L,col,w)=>{ const s=seg(L); return s?`<line x1="${M(s[0])}" y1="${Y(s[1])}" x2="${M(s[2])}" y2="${Y(s[3])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`:""; };
  return `<svg viewBox="0 0 300 300" class="lsvg" role="img" aria-label="Graph of two lines">${g}${l(GM.L1,"var(--sky)",5)}${l(GM.L2,"var(--coral)",3)}${GM.goal==="cross"?`<text x="${M(GM.star[0])}" y="${Y(GM.star[1])+7}" text-anchor="middle" font-size="22" fill="var(--sun-deep)">★</text>`:""}</svg>`;
}
VIEW.lines = () => { const k=lmKind(GM.L1,GM.L2);
  const goalTxt={cross:`Make your line cross the blue line exactly at the ★ (${GM.star[0]}, ${GM.star[1]})`, parallel:"Make your line parallel to the blue line (no solution)", overlap:"Make your line lie exactly on the blue line (infinitely many solutions)"}[GM.goal];
  return `${hud(`<span class="pill">Round ${GM.round}/5</span>`)}
  <div class="card soft col" style="gap:12px"><span class="eyebrow">Challenge</span><h3>${goalTxt}</h3>
  <div class="grid g2" style="align-items:center"><div id="lsvg">${lmSVG()}</div>
    <div class="col" style="gap:12px"><div class="small"><b style="color:var(--sky)">Blue:</b> ${lineEq(GM.L1)}<br><b style="color:var(--coral)">Yours:</b> <span id="leq">${lineEq(GM.L2)}</span></div>
      ${["a","b","c"].map((n,i)=>`<label class="col" style="gap:4px"><span class="small"><b>${n}</b> = <span id="lv${i}">${GM.L2[i]}</span></span><input type="range" class="scrub" min="-10" max="10" step="1" value="${GM.L2[i]}" style="--p:${(GM.L2[i]+10)*5}%" oninput="lmSet(${i},+this.value)" aria-label="${n}"></label>`).join("")}
      <div class="nudge blue small" id="lstat">${LMSG[k]}</div>
      <button class="btn" onclick="lmCheck()">Check</button></div></div></div>`;
};
function lmSet(i,v){ GM.L2[i]=v; $("lv"+i).textContent=v; $("leq").textContent=lineEq(GM.L2); $("lsvg").innerHTML=lmSVG(); $("lstat").textContent=LMSG[lmKind(GM.L1,GM.L2)]; document.querySelectorAll(".lsvg").length; const r=document.querySelectorAll('input[type=range].scrub'); r.forEach(x=>x.style.setProperty("--p",((+x.value+10)/20*100)+"%")); }
function lmCheck(){
  const k=lmKind(GM.L1,GM.L2), [a2,b2,c2]=GM.L2, [x0,y0]=GM.star; GM.tries++;
  const ok = GM.goal==="cross" ? (k==="unique" && a2*x0+b2*y0===c2) : GM.goal==="parallel" ? k==="parallel" : k==="infinite";
  let mis=null; if (!ok && ((GM.goal==="overlap" && k==="parallel") || (GM.goal==="parallel" && k==="infinite"))) mis="m_consist";
  logAttempt({concept:"le_cons", correct:ok, misconception:mis, timeTaken:Date.now()-GM.t});
  if (ok){ addScore(GM.tries===1?100:50); toast("✅ "+LMSG[k]); setTimeout(()=>lmRound(), 700); }
  else { addScore(-10); toast(mis ? "Close! Ratios a and b match, but check c₁/c₂ too." : GM.goal==="cross" ? "Your line must pass through the ★ and not be parallel." : "Not yet. Compare a₁/a₂, b₁/b₂ and c₁/c₂."); if (GM.tries>=3){ toast("Moving on. Try the next one!"); setTimeout(()=>lmRound(), 900); } }
}

/* ---------- 5. Shadow Height ---------- */
INIT.shadow = () => { Object.assign(GM, {round:0}); shRound(true); };
function shRound(init){
  if (!GM || GM.g!=="shadow" || GM.done) return;
  GM.round++; if (GM.round>6) return endGame();
  const mode = GM.round%2 ? "sim" : "trig";
  if (mode==="sim"){ const h=rnd([1.2,1.5,1.6,1.8,2]), s=rnd([1,1.5,2,2.5,3]), k=rnd([4,5,6,8,10]); Object.assign(GM,{mode, h, s, S:s*k, H:h*k}); }
  else { const d=rnd([10,15,20,25,30,40,50]), th=rnd([30,45,60]); Object.assign(GM,{mode, d, th, H:d*Math.tan(th*Math.PI/180)}); }
  Object.assign(GM,{ans:null, t:Date.now()}); if (!init) render();
}
function shSVG(){
  if (GM.mode==="sim"){
    const sc=Math.min(150/GM.H, 16), stickH=GM.h*sc*2.2, treeH=GM.H*sc, base=200;
    return `<svg viewBox="0 0 340 230" class="lsvg" role="img" aria-label="Stick, tree and their shadows">
      <circle cx="310" cy="26" r="16" fill="var(--sun)"/><line x1="0" y1="${base}" x2="340" y2="${base}" stroke="var(--muted)" stroke-width="2"/>
      <line x1="40" y1="${base}" x2="40" y2="${base-stickH}" stroke="var(--brand-deep)" stroke-width="5" stroke-linecap="round"/><line x1="40" y1="${base}" x2="${40+GM.s*14}" y2="${base}" stroke="var(--ink)" stroke-width="7" opacity=".3"/>
      <line x1="40" y1="${base-stickH}" x2="${40+GM.s*14}" y2="${base}" stroke="var(--sun-deep)" stroke-dasharray="4 4"/>
      <text x="30" y="${base-stickH/2}" text-anchor="end" font-size="12" fill="var(--ink)">${GM.h} m</text><text x="${40+GM.s*7}" y="${base+16}" text-anchor="middle" font-size="12" fill="var(--ink)">${GM.s} m</text>
      <rect x="146" y="${base-treeH}" width="8" height="${treeH}" fill="#8a6a4a"/><circle cx="150" cy="${base-treeH}" r="${Math.max(14,treeH*0.18)}" fill="var(--mint)"/>
      <line x1="150" y1="${base}" x2="${Math.min(335,150+GM.S*sc*0.9)}" y2="${base}" stroke="var(--ink)" stroke-width="7" opacity=".3"/>
      <line x1="150" y1="${base-treeH}" x2="${Math.min(335,150+GM.S*sc*0.9)}" y2="${base}" stroke="var(--sun-deep)" stroke-dasharray="4 4"/>
      <text x="138" y="${base-treeH/2}" text-anchor="end" font-size="14" font-weight="700" fill="var(--coral-deep)">? m</text><text x="${Math.min(300,150+GM.S*sc*0.45)}" y="${base+16}" text-anchor="middle" font-size="12" fill="var(--ink)">${GM.S} m</text></svg>`;
  }
  const W=260, base=200, x0=40, x1=x0+W*0.8, top=base-Math.min(170, 0.8*W*Math.tan(GM.th*Math.PI/180));
  return `<svg viewBox="0 0 340 230" class="lsvg" role="img" aria-label="Angle of elevation to a tree">
    <line x1="0" y1="${base}" x2="340" y2="${base}" stroke="var(--muted)" stroke-width="2"/><circle cx="${x0}" cy="${base-8}" r="7" fill="var(--brand)"/>
    <rect x="${x1-4}" y="${top}" width="8" height="${base-top}" fill="#8a6a4a"/><circle cx="${x1}" cy="${top}" r="16" fill="var(--mint)"/>
    <line x1="${x0}" y1="${base}" x2="${x1}" y2="${top}" stroke="var(--sun-deep)" stroke-dasharray="5 4"/>
    <path d="M ${x0+34} ${base} A 34 34 0 0 0 ${x0+34*Math.cos(GM.th*Math.PI/180)} ${base-34*Math.sin(GM.th*Math.PI/180)}" fill="none" stroke="var(--coral)" stroke-width="2"/>
    <text x="${x0+44}" y="${base-10}" font-size="13" fill="var(--coral-deep)" font-weight="700">${GM.th}°</text>
    <text x="${(x0+x1)/2}" y="${base+18}" text-anchor="middle" font-size="12" fill="var(--ink)">${GM.d} m</text><text x="${x1+14}" y="${(base+top)/2}" font-size="14" font-weight="700" fill="var(--coral-deep)">? m</text></svg>`;
}
VIEW.shadow = () => `${hud(`<span class="pill">Round ${GM.round}/6</span>`)}
  <div class="card soft col" style="gap:12px"><span class="eyebrow">${GM.mode==="sim"?"Similar triangles":"Angle of elevation"}</span>
    <h3>${GM.mode==="sim"?`A ${GM.h} m stick casts a ${GM.s} m shadow. At the same time the tree's shadow is ${GM.S} m. How tall is the tree?`:`You stand ${GM.d} m from a tree and look up at its top at ${GM.th}°. How tall is the tree?`}</h3>
    <div class="grid g2" style="align-items:center"><div>${shSVG()}</div>
    <div class="col" style="gap:10px">${GM.mode==="trig"?`<span class="tiny muted">tan 30° ≈ 0.577 · tan 45° = 1 · tan 60° ≈ 1.732</span>`:""}
      <form class="row" onsubmit="event.preventDefault();shCheck()"><input id="shans" type="number" step="any" inputmode="decimal" placeholder="Height in metres" style="flex:1" ${GM.ans!==null?"disabled":""}><button class="btn" ${GM.ans!==null?"disabled":""}>Check</button></form>
      ${GM.ans!==null?`<div class="fb ${GM.ans.ok?"ok":"bad"}"><b>${GM.ans.ok?"🌳 Spot on!":"Not quite"}</b><span class="small">Height = ${GM.mode==="sim"?`${GM.h} × ${GM.S} ÷ ${GM.s}`:`${GM.d} × tan ${GM.th}°`} = <b>${fnum(GM.H)} m</b></span>${GM.ans.mis?`<span class="small muted">${esc(MISC[GM.ans.mis].fix)}</span>`:""}<button class="btn sm" style="align-self:flex-start" onclick="shRound()">${GM.round<6?"Next →":"See results"}</button></div>`:""}</div></div></div>`;
function shCheck(){
  const v=parseFloat($("shans").value); if (isNaN(v)) return toast("Type a number first");
  const near=x=>Math.abs(v-x)<=Math.max(0.15, Math.abs(x)*0.03), ok=near(GM.H); let mis=null;
  if (!ok){ if (GM.mode==="sim"){ if (near(GM.s/GM.S*GM.h) || near(GM.S*GM.s/GM.h) || near(GM.h+GM.S-GM.s)) mis="m_ratio"; }
    else { const r=GM.th*Math.PI/180; if (near(GM.d/Math.tan(r)) || near(GM.d*Math.sin(r)) || near(GM.d*Math.cos(r))) mis="m_trig_swap"; } }
  GM.ans={ok, mis}; if (ok) addScore(100); else addScore(-5);
  logAttempt({concept: GM.mode==="sim"?"tr_sim":"tg_hd", correct:ok, misconception:mis, timeTaken:Date.now()-GM.t}); render();
}
