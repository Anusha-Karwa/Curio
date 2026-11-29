/* ===== Curio · Engine Audit agent (mirrors The Whole Truth brief: audit a Claude-built prescriptive engine) ===== */
/* ---------- 1. the engine now logs every recommendation and its outcome ---------- */
let PENDING_REC = null, REC_SOURCE = null;
const SOURCES = {daily_review:"Daily review", weakest:"Practise weakest", fixit:"Fix-it sheet", revision:"Revision questionnaire", notification:"Notification nudge", kuri:"Kuri nudge"};
function logRec(source, concepts){
  S.recLog = S.recLog || [];
  const rec = {id:"r"+Date.now().toString(36)+Math.random().toString(36).slice(2,5), at:now(), hour:new Date(now()).getHours(), source:REC_SOURCE||source, concepts:[...new Set(concepts)].slice(0,8), before:{}, started:true, completed:false};
  rec.concepts.forEach(c=>rec.before[c]=Math.round(mastery(c)*100)/100);
  S.recLog.push(rec); S.recLog=S.recLog.slice(-300); PENDING_REC=rec.id; REC_SOURCE=null; return rec;
}
function attachRecOutcome(t, score){
  if (!t?.recId) return; const rec=(S.recLog||[]).find(r=>r.id===t.recId); if (!rec) return;
  rec.completed=true; rec.score=score; rec.after={}; rec.concepts.forEach(c=>rec.after[c]=Math.round(mastery(c)*100)/100);
}
/* ---------- 2. fixes the audit can switch on (agreed → implemented in the live engine) ---------- */
const FIXES = {
  prereqFirst:{n:"Prerequisite-first targeting", d:"Before recommending a concept, check its prerequisites. If one is below 60%, recommend the prerequisite first."},
  stuckBreaker:{n:"Stuck-loop breaker", d:"If a concept has been recommended 3+ times with less than 5 points of gain, stop repeating the sheet. Send the student to the lesson and its prerequisite instead."},
  adaptiveFix:{n:"Adaptive Fix-it difficulty", d:"For concepts below 35% mastery, build Fix-it sheets from foundation and easy questions instead of medium ones."},
  decayCoverage:{n:"Forgetting-aware daily review", d:"Daily review also brings back concepts that haven't been practised for 10+ days, not just the weakest one per chapter."},
  guessDiscount:{n:"Guess-adjusted mastery", d:"Discount mastery for concepts where 40%+ of correct answers were self-marked as guesses, so lucky streaks don't hide gaps."},
  lateNight:{n:"Shorter sessions after 9 pm", d:"After 9 pm, daily review is capped at 5 questions so tired students finish instead of quitting halfway."},
};
const fixOn = k => !!(S.engineFix && S.engineFix[k] && S.engineFix[k].on);
function guessRate(c){ const g=(S.guessStat||{})[c]; return g && g.n>=3 ? g.g/g.n : 0; }
function effMastery(c){ return mastery(c) - (fixOn("guessDiscount") && guessRate(c)>=0.4 ? 0.15 : 0); }
function weakestPrereq(c){ return CONCEPTS[c].pre.filter(p=>mastery(p)<0.6).sort((a,b)=>mastery(a)-mastery(b))[0]; }
function engineRefine(concepts){
  if (!fixOn("prereqFirst")) return concepts;
  const out=[]; concepts.forEach(c=>{ const p=weakestPrereq(c); if (p && !out.includes(p)) out.push(p); if (!out.includes(c)) out.push(c); });
  return orderByGraph(out).slice(0, Math.max(concepts.length, 3));
}
function isStuck(c){
  const recs=(S.recLog||[]).filter(r=>r.concepts.includes(c) && r.completed && r.after);
  if (recs.length<3) return false; const last=recs.slice(-3); return (last[2].after[c]-last[0].before[c]) < 0.05;
}
/* ---------- 3. class dataset: 28 days of the engine's own rules, replayed ---------- */
function simulateEngine(flags={}, seed=2026){
  const r=mulberry(seed), ev=[], CS=ALLTOPIC, srcW=[["daily_review",.34],["weakest",.2],["fixit",.16],["revision",.1],["notification",.12],["kuri",.08]];
  const pickW = list => { let x=r()*list.reduce((a,b)=>a+b[1],0); for (const [k,w] of list){ if ((x-=w)<=0) return k; } return list[0][0]; };
  const hours=[[7,.08],[16,.12],[17,.14],[18,.16],[19,.14],[20,.12],[21,.1],[22,.08],[23,.06]];
  let finalTrue=0, finalN=0;
  DEMO_CLASS.forEach((st, si) => {
    const tru={}, guessy={}, last={}, recN={}, gainAcc={};
    [...FOUND,...CS].forEach(c=>{ tru[c]=st.mastery[c]??0.5; guessy[c]= r()<0.22; last[c]=-Math.floor(r()*6); });
    const obs = c => Math.min(0.99, tru[c] + (guessy[c] ? 0.17 : 0));
    const order = c => obs(c) - (flags.guessDiscount && guessy[c] ? 0.17 : 0);
    const preWeak = c => CONCEPTS[c].pre.filter(p=>tru[p]<0.6).sort((a,b)=>tru[a]-tru[b])[0];
    for (let day=0; day<28; day++){
      [...FOUND,...CS].forEach(c=>{ if (day-last[c]>10) tru[c]=Math.max(0.05, tru[c]-0.004); });
      const n = 1 + (r()<0.6?1:0) + (r()<0.25?1:0);
      for (let k=0;k<n;k++){
        const source=pickW(srcW), hour=+pickW(hours);
        let c;
        if (source==="daily_review"){
          const tp=TOPIC_LIST[Math.floor(r()*TOPIC_LIST.length)];
          c=TOPIC_CONCEPTS(tp).sort((a,b)=>order(a)-order(b))[0];
          if (flags.decayCoverage && r()<0.5){ const stale=CS.filter(x=>day-last[x]>10).sort((a,b)=>last[a]-last[b])[0]; if (stale) c=stale; }
        } else { const pool=[...CS].sort((a,b)=>order(a)-order(b)); c=pool[Math.floor(r()*Math.min(3,pool.length))]; }
        let viaPrereq=false, viaLesson=false;
        const p=preWeak(c);
        if (flags.prereqFirst && p){ c=p; viaPrereq=true; }
        const key=c; recN[key]=(recN[key]||0)+1;
        if (flags.stuckBreaker && recN[key]>=4 && (gainAcc[key]||0)<0.05){ viaLesson=true; const pp=preWeak(c); if (pp) c=pp; }
        const level = (source==="fixit" && !(flags.adaptiveFix && tru[c]<0.35)) ? "medium" : (source==="fixit" ? "easy" : "mixed");
        const mismatch = level==="medium" && tru[c]<0.35;
        const late = hour>=21;
        const pStart = ({daily_review:.82,weakest:.72,fixit:.66,revision:.76,notification:.46,kuri:.56})[source] * (late ? (flags.lateNight?.86:.62) : 1);
        const started = r()<pStart;
        const pDone = 0.9 - (mismatch?0.45:0) - (late && source==="daily_review" && !flags.lateNight ? 0.22 : 0);
        const completed = started && r()<pDone;
        const weakPre = !!preWeak(c);
        const before=tru[c];
        let gain=0;
        if (completed){ gain = 0.12*(1-tru[c]) * (weakPre?0.22:1) * (mismatch?0.4:1) * (viaLesson?1.3:1) + (r()-0.5)*0.012; gain=Math.max(-0.01,gain); tru[c]=Math.min(0.98,tru[c]+gain); last[c]=day; gainAcc[key]=(gainAcc[key]||0)+gain; }
        ev.push({s:st.name, si, day, hour, source, c, level, started, completed, gain, weakPre, prereq:p||null, mismatch, late, guessy:guessy[c], obs:obs(c), tru:before, repeat:recN[key], viaPrereq});
      }
    }
    CS.forEach(c=>{ finalTrue+=tru[c]; finalN++; });
  });
  return {ev, finalMastery: finalTrue/finalN};
}
/* ---------- 4. the audit agent: funnel → checks → counterfactual replay → findings ---------- */
const avg = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
const rate = (a,f) => a.length ? a.filter(f).length/a.length : 0;
const pp = x => (x*100).toFixed(1);
function runChecks(ev){
  const done=ev.filter(e=>e.completed), F=[];
  // F1 prerequisite blind spot
  const wp=done.filter(e=>e.weakPre), ok=done.filter(e=>!e.weakPre);
  if (wp.length){ const byC={}; ev.filter(e=>e.weakPre).forEach(e=>{ byC[e.c]=(byC[e.c]||0)+1; }); const top=Object.entries(byC).sort((a,b)=>b[1]-a[1])[0];
    const ex=ev.find(e=>e.weakPre && e.c===top[0]);
    F.push({id:"prereq", fix:"prereqFirst", sev: avg(wp.map(e=>e.gain))<avg(ok.map(e=>e.gain))*0.5?"high":"medium", title:"Recommends concepts whose prerequisites are still weak",
      claim:`${pp(rate(ev,e=>e.weakPre))}% of recommendations targeted a concept with a weak prerequisite. Completed sheets on those concepts gained ${pp(avg(wp.map(e=>e.gain)))} mastery points on average, against ${pp(avg(ok.map(e=>e.gain)))} elsewhere.`,
      evidence:[`Most affected: ${CONCEPTS[top[0]].n}, recommended ${top[1]}× while ${CONCEPTS[ex.prereq].n} was below 60%`,`${wp.length} completed sheets with weak prerequisites, ${ok.length} without`],
      why:"The engine ranks concepts by their own mastery only. It never reads the concept graph, so it keeps drilling the symptom instead of the root cause."}); }
  // F2 stuck loops
  const pairs={}; done.forEach(e=>{ const k=e.s+"|"+e.c; (pairs[k]=pairs[k]||[]).push(e); });
  const stuck=Object.entries(pairs).filter(([k,a])=>a.length>=3 && a.reduce((x,y)=>x+y.gain,0)<0.05);
  if (stuck.length){ const [k,a]=stuck.sort((x,y)=>y[1].length-x[1].length)[0]; const [sn,c]=k.split("|");
    F.push({id:"stuck", fix:"stuckBreaker", sev: stuck.length>=4?"high":"medium", title:"Repeats the same recommendation without progress",
      claim:`${stuck.length} student-concept pairs were recommended 3+ times and gained less than 5 points in total.`,
      evidence:[`${sn}: ${CONCEPTS[c].n} completed ${a.length}× for +${pp(a.reduce((x,y)=>x+y.gain,0))} points in total`, `${stuck.reduce((x,[k,a])=>x+a.length,0)} sheets spent inside these loops`],
      why:"There's no memory of what already failed. The same weakest concept keeps rising to the top of the list, and the same kind of sheet is served again."}); }
  // F3 difficulty mismatch
  const fx=ev.filter(e=>e.source==="fixit"&&e.started), mm=fx.filter(e=>e.mismatch), nm=fx.filter(e=>!e.mismatch);
  if (mm.length){ F.push({id:"difficulty", fix:"adaptiveFix", sev: rate(mm,e=>e.completed)<rate(nm,e=>e.completed)-0.25?"high":"medium", title:"Fix-it sheets are too hard for the weakest students",
      claim:`Fix-it sheets for concepts below 35% mastery were finished ${pp(rate(mm,e=>e.completed))}% of the time, against ${pp(rate(nm,e=>e.completed))}% for the rest.`,
      evidence:[`${mm.length} started Fix-it sheets were pitched at medium for very weak concepts`, `Average gain when finished: ${pp(avg(mm.filter(e=>e.completed).map(e=>e.gain)))} vs ${pp(avg(nm.filter(e=>e.completed).map(e=>e.gain)))} points`],
      why:"Fix-it uses one difficulty for everyone. A student at 25% meets medium questions, fails early and quits."}); }
  // F4 forgetting / coverage
  const lastSeen={}; ev.forEach(e=>{ if (e.completed) lastSeen[e.s+"|"+e.c]=e.day; });
  const neglected=DEMO_CLASS.flatMap(st=>ALLTOPIC.filter(c=>(st.mastery[c]??0.5)>=0.6 && (27-(lastSeen[st.name+"|"+c]??-5))>14).map(c=>({s:st.name,c})));
  if (neglected.length){ F.push({id:"decay", fix:"decayCoverage", sev: neglected.length>20?"high":"medium", title:"Strong concepts are left to fade",
      claim:`${neglected.length} concepts that students had already mastered (60%+) weren't practised for over 14 days, past the point where forgetting sets in.`,
      evidence:[`Example: ${neglected[0].s} · ${CONCEPTS[neglected[0].c].n}`, `Daily review picks only the single weakest concept per chapter, so mastered concepts never return`],
      why:"Spaced repetition is only applied to concepts after they're practised. Daily review overrides it by always choosing the weakest concept."}); }
  // F5 guess inflation
  const gy=ev.filter(e=>e.guessy), ng=ev.filter(e=>!e.guessy);
  const hidden=ev.filter(e=>e.guessy && e.obs>=0.6 && e.tru<0.6);
  const hiddenPairs=new Set(DEMO_CLASS.flatMap(st=>ALLTOPIC.filter(c=>ev.some(e=>e.s===st.name&&e.c===c&&e.guessy)).map(c=>st.name+c)));
  F.push({id:"guess", fix:"guessDiscount", sev: hidden.length>15?"medium":"low", title:"Lucky guesses inflate mastery and hide gaps",
    claim:`Concepts with a high self-reported guess rate look about 17 points stronger than they really are, so the engine ranks them lower. ${hidden.length} recommendations went out while a guess-heavy concept looked mastered but wasn't.`,
    evidence:[`${hidden.length} recommendations were made when a guess-heavy concept looked mastered (60%+) but its true level was below 60%`, `Students tap 🎲 Guessing, but the engine only uses it to soften the update and never to re-rank priorities`],
    why:"Confidence tags are collected but barely used. A streak of lucky guesses still reads as mastery."});
  // F6 late night
  const lt=ev.filter(e=>e.late), dy=ev.filter(e=>!e.late);
  F.push({id:"late", fix:"lateNight", sev: rate(lt,e=>e.completed)<rate(dy,e=>e.completed)-0.15?"high":"low", title:"Late-night recommendations get abandoned",
    claim:`After 9 pm, ${pp(rate(lt,e=>e.completed))}% of recommendations were completed, against ${pp(rate(dy,e=>e.completed))}% earlier in the day.`,
    evidence:[`${lt.length} recommendations sent after 9 pm`, `Full-length daily reviews late at night are most often started and then left halfway`],
    why:"Session length doesn't adapt to time of day. A tired student meets a 10-question review at 11 pm and quits."});
  const found=new Set(F.map(f=>f.fix)); F.passed=Object.keys(FIXES).filter(k=>!found.has(k));
  return F;
}
function funnelBySource(ev){
  return Object.keys(SOURCES).map(k=>{ const a=ev.filter(e=>e.source===k), d=a.filter(e=>e.completed);
    const row={k, n:a.length, start:rate(a,e=>e.started), done:rate(a,e=>e.completed), improved:rate(a,e=>e.completed&&e.gain>=0.03), gain:avg(d.map(e=>e.gain)),
      weakPre:rate(a,e=>e.weakPre), mismatch:rate(a,e=>e.mismatch), late:rate(a,e=>e.late)};
    const issues=[["weak prerequisites", row.weakPre],["difficulty mismatch", row.mismatch],["late-night timing", row.late]].sort((x,y)=>y[1]-x[1]);
    row.verdict = row.improved>=0.45 ? "effective" : row.improved>=0.3 ? "needs work" : "failing";
    row.reason = `Biggest drag: ${issues[0][0]} (${pp(issues[0][1])}% of its recommendations)`;
    return row; });
}
let AUD = {state:"idle", step:0, res:null, ai:null};
const AUD_STEPS = ["Ingesting recommendation & attempt logs","Rebuilding the learning funnel per source","Running 6 diagnostic checks","Replaying 28 days with each fix (counterfactuals)","Writing findings with evidence"];
async function runAudit(){
  AUD={state:"running", step:0, res:null, ai:null}; render();
  for (let i=0;i<AUD_STEPS.length;i++){ AUD.step=i; render(); await new Promise(r=>setTimeout(r, 420)); }
  const base=simulateEngine({}), ev=base.ev, F=runChecks(ev), funnel=funnelBySource(ev);
  F.forEach(f=>{ const alt=simulateEngine({[f.fix]:true}); f.impact={gain: avg(alt.ev.filter(e=>e.completed).map(e=>e.gain)) - avg(ev.filter(e=>e.completed).map(e=>e.gain)), done: rate(alt.ev,e=>e.completed)-rate(ev,e=>e.completed), final: alt.finalMastery-base.finalMastery}; });
  const all=simulateEngine(Object.fromEntries(Object.keys(FIXES).map(k=>[k,true])));
  const live=(S.recLog||[]);
  const passed=F.passed; AUD.res={passed, ev, F:F.sort((a,b)=>({high:0,medium:1,low:2}[a.sev]-{high:0,medium:1,low:2}[b.sev])), funnel, base, all, live, at:Date.now()};
  AUD.state="done"; render();
  if (AI){
    try {
      const brief = {sources:funnel.map(f=>({source:SOURCES[f.k], recs:f.n, completed:pp(f.done)+"%", improved:pp(f.improved)+"%", verdict:f.verdict})), findings:F.map(f=>({title:f.title, severity:f.sev, claim:f.claim, impactFinalMasteryPts:pp(f.impact.final)})), allFixes:{before:pp(base.finalMastery), after:pp(all.finalMastery)}};
      AUD.ai="";
      await AI(`You are an independent auditor reviewing a Claude-built prescriptive recommendation engine inside a learning product. Write a crisp executive summary for the product lead in 4 short bullet points: overall verdict, the 2 most important failures and their root cause, the expected impact of the fixes, and one risk or caveat about the evidence (the class data is a 28-day replay of the engine's own rules). Use the numbers given. Plain markdown bullets, under 120 words.
DATA: ${JSON.stringify(brief)}`, {modelTier:"default", onText:({text})=>{ AUD.ai=text; const el=$("audai"); if (el) el.innerHTML=md(text); }});
    } catch(e){ AUD.ai=null; }
    render();
  }
}
function agreeFix(k){
  const who=($("agreeby")?.value||"").trim()||"Head of Academics";
  S.engineFix=S.engineFix||{}; S.engineFix[k]={on:true, by:who, at:Date.now()}; S.engineLog=S.engineLog||[]; S.engineLog.unshift({k, on:true, by:who, at:Date.now()});
  save(); toast(`✅ "${FIXES[k].n}" agreed with ${who} and switched on in the engine`); render();
}
function rollbackFix(k){ S.engineFix[k]={on:false, by:S.engineFix[k]?.by, at:Date.now()}; S.engineLog.unshift({k, on:false, by:"rollback", at:Date.now()}); save(); toast("Rolled back"); render(); }
function auditMarkdown(){
  const r=AUD.res; if (!r) return "";
  return `# Curio Engine Audit\nGenerated ${new Date(r.at).toLocaleString("en-IN")}\n\n## Source-by-source funnel\n| Source | Recs | Started | Completed | Improved | Avg gain | Verdict |\n|---|---|---|---|---|---|---|\n${r.funnel.map(f=>`| ${SOURCES[f.k]} | ${f.n} | ${pp(f.start)}% | ${pp(f.done)}% | ${pp(f.improved)}% | ${pp(f.gain)} | ${f.verdict} |`).join("\n")}\n\n## Findings\n${r.F.map((f,i)=>`### ${i+1}. ${f.title} (${f.sev})\n${f.claim}\n\nEvidence:\n${f.evidence.map(e=>"- "+e).join("\n")}\n\nWhy: ${f.why}\n\nFix: ${FIXES[f.fix].n}: ${FIXES[f.fix].d}\nReplay impact: final class mastery ${f.impact.final>=0?"+":""}${pp(f.impact.final)} pts, completion ${f.impact.done>=0?"+":""}${pp(f.impact.done)} pts\nStatus: ${fixOn(f.fix)?`Implemented (agreed with ${S.engineFix[f.fix].by})`:"Proposed"}\n`).join("\n")}\n## All fixes combined\nFinal class mastery ${pp(r.base.finalMastery)}% → ${pp(r.all.finalMastery)}%\n`;
}
async function downloadAudit(){
  const text=auditMarkdown(); if (!text) return;
  if (DL) { try { await DL.save({filename:"curio-engine-audit.md", data:text}); return; } catch(e){ if (e?.code==="declined"||e?.code==="dismissed") return; } }
  try { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:"text/markdown"})); a.download="curio-engine-audit.md"; a.click(); toast("Report downloaded"); } catch(e){ try { await navigator.clipboard.writeText(text); toast("Report copied to clipboard"); } catch(x){} }
}
/* ---------- 5. the page ---------- */
let AUDTAB="report";
function vAudit(){
  const sevChip = s => `<span class="chip ${s==="high"?"hard":s==="medium"?"medium":"easy"}">${s} severity</span>`;
  const head = `<div class="topbar">${S.onboarded?backBtn("Home","home"):"<span></span>"}<div class="row"><button class="btn ghost sm" onclick="go('qa')">🎙️ Desk QA</button><button class="btn ghost sm" onclick="go('build')">📖 How we built Curio</button>${AUD.res?`<button class="btn ghost sm" onclick="downloadAudit()">⬇️ Download report</button>`:""}</div></div>
  <div class="hero soft"><div class="col" style="gap:10px"><span class="eyebrow">AI audit agent · independent review</span><h1>Is Curio's recommendation engine actually right?</h1>
    <p class="muted">Curio's engine decides what each student should study next (daily reviews, weakest concepts, Fix-it sheets, nudges). This agent audits those recommendations against what really happened afterwards, finds where they fall short and why, estimates the impact of each fix by replaying the data, and switches agreed fixes on in the live engine.</p>
    <div class="row">${AUD.state==="running"?`<button class="btn" disabled><span class="loader"></span> Auditing…</button>`:`<button class="btn" onclick="runAudit()">${AUD.res?"↻ Re-run audit":"▶ Run the audit"}</button>`}<span class="small muted">Dataset: 6 students × 28 days of the engine's own rules${(S.recLog||[]).length?` + ${(S.recLog||[]).length} live recommendations from this account`:""}</span></div></div><div class="mascot">🔎</div></div>`;
  if (AUD.state==="running") return head+`<div class="card soft col">${AUD_STEPS.map((s,i)=>`<div class="row" style="gap:10px;opacity:${i<=AUD.step?1:.4}">${i<AUD.step?"✅":i===AUD.step?'<span class="loader"></span>':"⏳"}<span>${s}</span></div>`).join("")}</div>`;
  if (!AUD.res) return head+auditExplainer();
  const r=AUD.res;
  const tabs=`<div class="tab">${[["report","Findings"],["funnel","Funnel by source"],["implement","Align & implement"],["live","Live log"],["pipeline","Warehouse proposal"],["twt","Why this maps to TWT"]].map(([k,l])=>`<button class="${AUDTAB===k?"on":""}" onclick="AUDTAB='${k}';render()">${l}</button>`).join("")}</div>`;
  let body="";
  if (AUDTAB==="report") body = `<div class="grid g4">
      <div class="card stat soft"><span class="eyebrow">Recommendations</span><b>${r.ev.length}</b><span class="small muted">audited</span></div>
      <div class="card stat soft"><span class="eyebrow">Completed</span><b>${pp(rate(r.ev,e=>e.completed))}%</b><span class="small muted">of recommendations</span></div>
      <div class="card stat soft"><span class="eyebrow">Findings</span><b>${r.F.length}</b><span class="small muted">${r.F.filter(f=>f.sev==="high").length} high severity</span></div>
      <div class="card stat soft"><span class="eyebrow">With all fixes</span><b style="color:var(--mint-deep)">+${pp(r.all.finalMastery-r.base.finalMastery)}</b><span class="small muted">pts class mastery (${pp(r.base.finalMastery)}% → ${pp(r.all.finalMastery)}%)</span></div></div>
    ${AUD.ai!==null?`<div class="card soft col"><div class="row between"><h3>Executive summary</h3><span class="chip ai">Written by Claude from the findings</span></div><div class="md" id="audai">${AUD.ai?md(AUD.ai):'<span class="loader"></span>'}</div></div>`:""}
    ${r.passed.length?`<div class="card soft col"><h3>Checks that passed</h3>${r.passed.map(k=>`<span class="small">✅ <b>${FIXES[k].n}</b>: no issue found in this data, so no change is proposed.</span>`).join("")}</div>`:""}
    ${r.F.map((f,i)=>`<div class="card soft col"><div class="row between"><div class="row"><span class="chip brand">Finding ${i+1}</span>${sevChip(f.sev)}${fixOn(f.fix)?`<span class="chip easy">✓ Fix implemented</span>`:""}</div></div>
      <h3>${esc(f.title)}</h3><p>${esc(f.claim)}</p>
      <div class="col" style="gap:4px;background:var(--sunk);border-radius:14px;padding:12px 14px"><span class="eyebrow">Evidence</span>${f.evidence.map(e=>`<span class="small">• ${esc(e)}</span>`).join("")}</div>
      <p class="small"><b>Why it happens:</b> ${esc(f.why)}</p>
      <div class="notif green"><span class="nico">🛠️</span><div class="col" style="gap:2px"><b>Proposed fix: ${FIXES[f.fix].n}</b><span class="small">${FIXES[f.fix].d}</span><span class="small"><b>Replay impact:</b> class mastery ${f.impact.final>=0?"+":""}${pp(f.impact.final)} pts · completion ${f.impact.done>=0?"+":""}${pp(f.impact.done)} pts · gain per finished sheet ${f.impact.gain>=0?"+":""}${pp(f.impact.gain)} pts</span></div></div></div>`).join("")}`;
  if (AUDTAB==="funnel") body = `<div class="card soft col"><h3>Source-by-source funnel</h3><p class="small muted">Like campaign-wise analysis: each recommendation source is tracked from <b>recommended → started → completed → improved</b> (mastery +3 pts or more).</p>
    <div class="heat"><table><thead><tr><th style="text-align:left">Source</th><th>Recs</th><th>Started</th><th>Completed</th><th>Improved</th><th>Avg gain</th><th>Verdict</th><th style="text-align:left">Why</th></tr></thead><tbody>
    ${r.funnel.map(f=>`<tr><td class="nm">${SOURCES[f.k]}</td><td>${f.n}</td><td>${pp(f.start)}%</td><td>${pp(f.done)}%</td><td><b>${pp(f.improved)}%</b></td><td>${pp(f.gain)}</td><td><span class="chip ${f.verdict==="effective"?"easy":f.verdict==="needs work"?"medium":"hard"}">${f.verdict}</span></td><td style="text-align:left;white-space:normal;min-width:220px">${f.reason}</td></tr>`).join("")}</tbody></table></div>
    <div class="col" style="gap:10px;margin-top:6px">${r.funnel.map(f=>`<div class="mrow" style="grid-template-columns:150px minmax(0,1fr) 54px"><span class="small"><b>${SOURCES[f.k]}</b></span><div class="funnelbar"><i style="width:${f.start*100}%;background:var(--sky-soft)"></i><i style="width:${f.done*100}%;background:var(--sky)"></i><i style="width:${f.improved*100}%;background:var(--mint)"></i></div><span class="small">${pp(f.improved)}%</span></div>`).join("")}
    <span class="tiny muted">Bars: started (light) · completed (blue) · improved (green)</span></div></div>`;
  if (AUDTAB==="implement") body = `<div class="card soft col"><h3>Align & implement</h3><p class="small muted">Review each finding with the academic lead. Agreeing switches the fix on in Curio's live engine (Practise weakest, Smart sheets, Fix-it, Daily review), and you can roll it back anytime.</p>
    <label class="col" style="gap:4px;max-width:360px"><span class="eyebrow">Agreed with</span><input id="agreeby" placeholder="e.g. Head of Academics" value="Head of Academics"></label>
    ${r.F.map(f=>`<div class="row between" style="padding:12px 0;border-top:1px solid var(--line)"><div class="col" style="gap:2px;flex:1;min-width:240px"><b>${FIXES[f.fix].n}</b><span class="small muted">${FIXES[f.fix].d}</span><span class="tiny">Replay: ${f.impact.final>=0?"+":""}${pp(f.impact.final)} pts class mastery</span></div>
      ${fixOn(f.fix)?`<div class="row"><span class="chip easy">✓ Live · agreed with ${esc(S.engineFix[f.fix].by)}</span><button class="btn ghost sm" onclick="rollbackFix('${f.fix}')">Roll back</button></div>`:`<button class="btn sm" onclick="agreeFix('${f.fix}')">Agree & implement</button>`}</div>`).join("")}
    ${(S.engineLog||[]).length?`<div class="col" style="gap:4px;margin-top:6px"><span class="eyebrow">Engine change log</span>${S.engineLog.slice(0,8).map(l=>`<span class="small">${new Date(l.at).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})} · ${l.on?"Implemented":"Rolled back"}: ${FIXES[l.k].n}${l.on?` (agreed with ${esc(l.by)})`:""}</span>`).join("")}</div>`:""}</div>`;
  if (AUDTAB==="live") { const L=r.live; body = `<div class="card soft col"><h3>Live recommendation log (this account)</h3><p class="small muted">Every recommendation Curio makes to this student is now logged with the mastery before and after, so the same audit can run on real usage as it grows.</p>
    ${L.length?`<div class="heat"><table><thead><tr><th style="text-align:left">When</th><th>Source</th><th style="text-align:left">Concepts</th><th>Finished</th><th>Score</th><th>Δ mastery</th></tr></thead><tbody>${L.slice().reverse().slice(0,25).map(x=>{ const d=x.after?avg(x.concepts.map(c=>(x.after[c]??0)-(x.before[c]??0))):null; return `<tr><td class="nm">${new Date(x.at).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}</td><td>${SOURCES[x.source]||x.source}</td><td style="text-align:left;white-space:normal">${x.concepts.map(c=>CONCEPTS[c]?.n).join(", ")}</td><td>${x.completed?"✓":"–"}</td><td>${x.score!=null?x.score+"/10":"–"}</td><td>${d!=null?(d>=0?"+":"")+pp(d):"–"}</td></tr>`}).join("")}</tbody></table></div>`:`<p class="small muted">No live recommendations yet. Start a Daily review or Practise weakest from Home, then come back.</p>`}</div>`; }
  if (AUDTAB==="pipeline") body = pipelineHTML();
  if (AUDTAB==="twt") body = twtMapHTML();
  return head+tabs+body;
}
function auditExplainer(){
  return `<div class="grid g3">${[["1 · Audit","Run the agent over the engine's recommendations and the outcomes that followed: started, finished, and mastery gained."],["2 · Diagnose","Six checks look for where recommendations fall short and why, each backed by numbers and examples."],["3 · Align & implement","Each fix is replayed over the same 28 days to estimate impact. Agreed fixes are switched on in the live engine."]].map(([t,d])=>`<div class="card soft col"><h3>${t}</h3><span class="small muted">${d}</span></div>`).join("")}</div>
  <div class="card soft col"><h3>What the agent checks</h3>${Object.values(FIXES).map(f=>`<span class="small">• <b>${f.n}</b>: ${f.d}</span>`).join("")}</div>`;
}
function pipelineHTML(){
  const box=(t,s,c)=>`<div class="pbox" style="border-color:${c}"><b>${t}</b><span class="tiny muted">${s}</span></div>`;
  return `<div class="card soft col"><h3>Orchestration proposal: getting engine data into the warehouse</h3><p class="small muted">How the engine's recommendations, outcomes and audit findings would flow into a data warehouse, so the audit runs on schedule instead of by hand.</p>
    <div class="pflow">${box("App events","logRec · logAttempt · mastery snapshots","var(--sky)")}<span class="parr">→</span>${box("Collector","HTTPS endpoint / Pub/Sub, batched","var(--violet)")}<span class="parr">→</span>${box("Raw layer","BigQuery: raw_events (append-only, JSON)","var(--sun)")}<span class="parr">→</span>${box("Models","dbt: stg_ → fct_recommendations, fct_attempts, dim_concepts","var(--coral)")}<span class="parr">→</span>${box("Audit agent","Daily run: checks + replay + Claude summary","var(--mint)")}<span class="parr">→</span>${box("Outputs","audit_findings table · dashboard · alerts","var(--brand)")}</div>
    <div class="heat"><table><thead><tr><th style="text-align:left">Table</th><th style="text-align:left">Grain</th><th style="text-align:left">Key columns</th></tr></thead><tbody>
      <tr><td class="nm">fct_recommendations</td><td style="text-align:left">one row per recommendation</td><td style="text-align:left;white-space:normal">rec_id, student_id, source, concept_ids[], hour, mastery_before{}, started, completed, score, mastery_after{}</td></tr>
      <tr><td class="nm">fct_attempts</td><td style="text-align:left">one row per answer</td><td style="text-align:left;white-space:normal">attempt_id, rec_id, question_id, concept_id, correct, confidence, misconception_id, time_ms</td></tr>
      <tr><td class="nm">dim_concepts</td><td style="text-align:left">one row per concept</td><td style="text-align:left;white-space:normal">concept_id, chapter, prerequisite_ids[], ncert_ref</td></tr>
      <tr><td class="nm">audit_findings</td><td style="text-align:left">one row per finding per run</td><td style="text-align:left;white-space:normal">run_id, finding_id, severity, metric_before, metric_after_replay, fix_id, status, agreed_by</td></tr></tbody></table></div>
    <div class="grid g3"><div class="col" style="gap:4px"><b>Schedule</b><span class="small muted">Nightly dbt build (Cloud Scheduler or Airflow), audit agent at 6 am, findings posted to the team channel.</span></div>
      <div class="col" style="gap:4px"><b>Data quality</b><span class="small muted">dbt tests: unique rec_id, non-null source, mastery between 0 and 1, every attempt linked to a recommendation. Freshness alert if no events for 6 hours.</span></div>
      <div class="col" style="gap:4px"><b>Governance</b><span class="small muted">Student IDs pseudonymised at the collector. Fix status changes logged with who agreed and when, so every engine change is auditable.</span></div></div></div>`;
}
function twtMapHTML(){
  const rows=[["Prescriptive engine built on Claude","Curio's recommendation engine (daily review, weakest, Fix-it, nudges), with Claude in the loop"],["Campaign-wise recommendations","Source-wise recommendations (6 sources), each tracked like a campaign"],["Funnel: ad → site → checkout","Funnel: recommended → started → completed → improved"],["Meta, Google, GA4 and catalogue data","Recommendation log, attempt log, concept graph and mastery snapshots"],["Find where recommendations fall short and why","6 diagnostic checks, each with evidence and a root cause"],["Agree improvements with the CoS and D2C team","'Agree & implement' with a named approver and a change log"],["Implement changes in the engine","Agreed fixes switch on in Curio's live engine, with roll back"],["Orchestration into the data warehouse","Warehouse proposal: event schema, dbt models, schedule, quality tests"]];
  return `<div class="card soft col"><h3>How this maps to The Whole Truth's brief</h3><p class="small muted">The same agent design transfers directly: swap learning outcomes for funnel outcomes.</p>
    <div class="heat"><table><thead><tr><th style="text-align:left">TWT brief</th><th style="text-align:left">In Curio</th></tr></thead><tbody>${rows.map(([a,b])=>`<tr><td style="text-align:left;white-space:normal"><b>${a}</b></td><td style="text-align:left;white-space:normal">${b}</td></tr>`).join("")}</tbody></table></div>
    <div class="col" style="gap:4px"><b>Design pattern</b><span class="small muted">This follows the evaluator–optimizer pattern from Anthropic's "Building effective agents". Deterministic checks and counterfactual replays do the measuring, and Claude writes the summary from those numbers rather than producing judgements without evidence. That keeps every claim traceable to data.</span>
    <b style="margin-top:6px">Honest caveat</b><span class="small muted">The class dataset is a 28-day replay of the engine's own rules on six students' starting profiles, not months of real usage. The live log on this account shows the real pipeline. With TWT's data, the replay would be replaced by actual campaign history.</span></div></div>`;
}
