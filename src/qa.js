/* ===== Curio · Doubt-desk Auto QA (mirrors Traya's reception auto-QA brief) ===== */
/* ---------- 1. a realistic raw recording: one stream, no speaker labels, phone calls mixed in ---------- */
const QA_NAMES=["Aarav","Diya","Kabir","Ananya","Vihaan","Ishita","Rohan","Meera","Arjun","Saanvi","Krish","Tanvi","Yash","Riya","Dhruv","Anika","Neel","Zoya","Advait","Kiara"];
const QA_TOPICS=[["quadratic equations","how do I know when to use the formula"],["trigonometry","why sin 30 is half"],["similar triangles","which sides correspond"],["linear equations","when lines are parallel"],["heights and distances","which angle to take"],["the discriminant","what D less than zero means"]];
function qaGenerate(seed=7){
  const r=mulberry(seed), pick=a=>a[Math.floor(r()*a.length)], lines=[], truth=[]; let t=16*3600;
  const say=(text,spk,iid,gap)=>{ t+=gap; lines.push({t, text}); truth.push({spk, iid}); };
  const ARRIVE=["Ma'am, can I ask a doubt?","Excuse me ma'am, I have a question.","Sorry ma'am, are you free?","Ma'am, one doubt please.","Good evening ma'am, can I ask something?","Ma'am I'm stuck on a sum."];
  const NEWS=["This is my first time here.","I just joined this week.","I'm new, I haven't used Curio before.","It's my first visit."];
  const GREET=["Hi, welcome! What's your name and which class are you in?","Hello! Come, sit. Tell me your name and class first.","Welcome beta, what's your name? Which section?","Hi there, nice to meet you. Name and class?"];
  const GREET_BAD=["Yes, tell me.","Hmm, what?","Okay, go on."];
  const REPEAT_HI=["Hi again! What is it today?","Oh hello, back again. Tell me.","Yes beta, what's the doubt?"];
  const EXPL=["Let's look at it step by step. First write the equation in standard form.","See, the ratio stays the same because the triangles are similar.","Try it this way: draw the right triangle first and mark the angle.","Good question. The key idea is that the discriminant tells you the nature of roots.","Open your notebook, let's solve one together.","Remember SOH CAH TOA, that's where this comes from."];
  const STUD_FU=["Oh, so I should divide the whole thing by 2a?","Okay, I think I get it now.","But why did my answer come negative?","So the bigger side matches the bigger side?","I always mix up opposite and adjacent.","Can you show one more example?"];
  const PUSH_NEW=["Since you're new, please take the Foundation Check on Curio first, it shows your gaps.","Do the Foundation Check today, it's only 10 minutes.","Start with the starting test on the app so we know your level."];
  const PUSH_REP=["Do a re-check on this chapter tonight, it'll show if it stuck.","Take practice paper 2 on this before Friday.","Please redo the revision sheet for this concept."];
  const RUDE=["I already explained this yesterday, why don't you listen?","Again? This is very basic.","Hurry up, others are waiting.","Not now, come later."];
  const THANKS=["Thank you ma'am!","Thanks a lot.","Okay ma'am, thank you.","Got it, thanks!"];
  const BYE=["Good, all the best. Next!","Okay, see you. Next please.","Great, keep practising. Bye!","Alright. Next."];
  const PHONE=[["Hello? Yes, Curio study centre speaking.","Batch timings are five to seven, Monday to Friday.","Yes, fees details are on the website.","Okay, I'll call you back in ten minutes. Bye."],["Hello, can you hear me? Yes, this is the centre.","Your child came today, yes, he attended the doubt class.","Sure, I'll share the progress report. Okay, bye."],["Hello? Speaking. Sorry, the line is breaking.","Can you call back on the landline? Okay. Bye."]];
  let iid=0, phoneN=0;
  for (let k=0;k<48;k++){
    if (k>0 && k%6===3 && phoneN<8){ const p=pick(PHONE); const pid="P"+(++phoneN); p.forEach((x,j)=>say(x,"teacher",pid, j?8+Math.floor(r()*20):30+Math.floor(r()*60))); }
    const id="I"+(++iid), g={id, isNew:r()<0.36, waitLong:r()<0.24, attendedOk:r()<0.78, pushed:r()<0.68, rude:r()<0.18, name:pick(QA_NAMES), topic:pick(QA_TOPICS)};
    say(r()<0.1 ? pick(["Hi ma'am, quick one.","Ma'am?","Hello ma'am."]) : pick(ARRIVE),"student",id, 25+Math.floor(r()*70));
    if (g.isNew) say(pick(NEWS),"student",id, 3+Math.floor(r()*5));
    const respond = g.waitLong ? 70+Math.floor(r()*120) : 4+Math.floor(r()*25);
    if (g.isNew) say(g.attendedOk?pick(GREET):pick(GREET_BAD),"teacher",id,respond); else say(pick(REPEAT_HI),"teacher",id,respond);
    if (g.isNew && g.attendedOk) say(`I'm ${g.name}, class 10 B.`,"student",id,4);
    say(`I didn't understand ${g.topic[0]}, ${g.topic[1]}?`,"student",id,5+Math.floor(r()*6));
    if (g.rude && r()<0.5) say(pick(RUDE),"teacher",id,4);
    say(pick(EXPL),"teacher",id,5+Math.floor(r()*10));
    if (r()<0.7){ say(pick(STUD_FU),"student",id,6+Math.floor(r()*10)); say(pick(EXPL),"teacher",id,5+Math.floor(r()*8)); }
    if (r()<0.25) say(pick(["Hmm.","Okay.","Right."]), r()<0.5?"student":"teacher", id, 3);
    if (g.rude && !lines.slice(-6).some(l=>RUDE.includes(l.text))) say(pick(RUDE),"teacher",id,4);
    if (g.pushed) say(g.isNew?pick(PUSH_NEW):pick(PUSH_REP),"teacher",id,5+Math.floor(r()*8));
    say(pick(THANKS),"student",id,3+Math.floor(r()*5));
    if (r()<0.7) say(pick(BYE),"teacher",id,2+Math.floor(r()*4));
    g.end=lines.length; QA_GT.push(g);
  }
  return {lines, truth};
}
let QA_GT=[];
/* ---------- 2. the pipeline ---------- */
const fmtT = s => `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor(s/60)%60).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const parseT = x => { const m=x.match(/(\d{1,2}):(\d{2}):(\d{2})/); return m ? (+m[1])*3600+(+m[2])*60+(+m[3]) : null; };
const CUE = {
  arrive:/\b(can i ask|have a question|are you free|one doubt|i'?m stuck|excuse me)\b/i,
  bye:/\b(next( please)?[.!]?$|bye[.!]?$|see you|all the best)\b/i,
  phone:/\b(hello\?|can you hear me|speaking|call (you )?back|landline|line is breaking|batch timings?|fees)\b/i,
  student:/\b(ma'?am|i didn'?t understand|i don'?t get|i always|my answer|can you show|thank(s| you)|i'?m new|first (time|visit)|just joined|i think i get|so i should|so the)\b/i,
  teacher:/\b(let'?s|try (it|this)|remember|open your|good question|see,|welcome|what'?s your name|tell me|beta|next|take (the|practice)|do (a|the)|please (take|redo)|start with|keep practising|the key idea)\b/i,
  isNew:/\b(first (time|visit)|just joined|i'?m new|haven'?t used)\b/i,
  greet:/\b(hi|hello|welcome|nice to meet)\b/i, askName:/\b(name|which class|section)\b/i,
  pushNew:/\b(foundation check|starting test|diagnostic)\b/i, pushRep:/\b(re-?check|practice paper|revision sheet|redo)\b/i,
  rude:/\b(already explained|why don'?t you listen|very basic|not now|come later|how many times)\b/i,
};
function qaParse(text){ return text.split(/\n+/).map(l=>l.trim()).filter(Boolean).map(l=>{ const t=parseT(l); return {t, text:l.replace(/^\[?\d{1,2}:\d{2}:\d{2}\]?\s*/,"")}; }).filter(l=>l.t!=null); }
function qaSegment(lines){
  const segs=[]; let cur=null;
  lines.forEach((l,i)=>{ const gap=i? l.t-lines[i-1].t : 999, prev=i?lines[i-1].text:"";
    const phoneStart=/^hello\b/i.test(l.text) && CUE.phone.test(l.text);
    const boundary = !cur || gap>240 || phoneStart || (CUE.arrive.test(l.text) && (gap>20 || CUE.bye.test(prev) || cur.phone)) || (cur.phone && gap>25 && !CUE.phone.test(l.text) && /^bye|bye[.!]?$/i.test(prev));
    if (boundary){ cur={lines:[], phone:false}; segs.push(cur); }
    cur.lines.push({...l, idx:i}); if (phoneStart) cur.phone=true; });
  segs.forEach(s=>{ const ph=s.lines.filter(l=>CUE.phone.test(l.text)).length, st=s.lines.filter(l=>CUE.student.test(l.text)).length; s.phone = s.phone || (ph>=2 && st===0); });
  return segs;
}
function qaSpeakers(seg){
  // 2-state HMM (teacher/student), Viterbi decoding: cue-based emissions + turn-taking prior
  const L=seg.lines, sw=Math.log(0.68), st=Math.log(0.32), em=l=>{ let s=0,t=0; if (CUE.student.test(l.text)) s+=2.2; if (CUE.teacher.test(l.text)) t+=2.2; if (CUE.arrive.test(l.text)) s+=1.5; if (CUE.rude.test(l.text)) t+=3; if (/\?$/.test(l.text) && !CUE.rude.test(l.text)) s+=0.4; if (l.text.length>60) t+=0.5; return [Math.log(Math.exp(t)+.2), Math.log(Math.exp(s)+.2)]; };
  if (seg.phone) return L.map(()=>"teacher");
  let V=[[Math.log(.2)+em(L[0])[0], Math.log(.8)+em(L[0])[1]]], B=[];
  for (let i=1;i<L.length;i++){ const e=em(L[i]), row=[], bk=[]; for (let k=0;k<2;k++){ const a=V[i-1][k]+st, b=V[i-1][1-k]+sw; row.push(Math.max(a,b)+e[k]); bk.push(a>=b?k:1-k); } V.push(row); B.push(bk); }
  let k=V.at(-1)[0]>=V.at(-1)[1]?0:1; const path=[k]; for (let i=L.length-2;i>=0;i--){ k=B[i][k]; path.unshift(k); }
  return path.map(x=>x?"student":"teacher");
}
function qaAudit(seg){
  const L=seg.lines.map((l,i)=>({...l, spk:seg.spk[i]})), T=L.filter(l=>l.spk==="teacher"), Sx=L.filter(l=>l.spk==="student");
  const firstS=Sx[0], firstT=T[0]; const wait = firstS&&firstT ? Math.max(0, firstT.t-firstS.t) : 0;
  const isNew = Sx.some(l=>CUE.isNew.test(l.text));
  const t2=T.slice(0,2).map(l=>l.text).join(" ");
  const attended = !isNew ? null : (CUE.greet.test(t2) && CUE.askName.test(t2));
  const pushed = T.some(l=> isNew ? CUE.pushNew.test(l.text) : (CUE.pushRep.test(l.text) || CUE.pushNew.test(l.text)));
  const rudeL = T.find(l=>CUE.rude.test(l.text));
  return {wait, isNew, v:{wait: wait<=60, attended: attended===null?true:attended, pushed, tone: !rudeL},
    verb:{wait: firstS?firstS.text:"", attended: firstT?firstT.text:"", pushed: T.at(-1)?.text||"", tone: rudeL?.text||""}};
}
function qaRun(lines){
  const segs=qaSegment(lines); segs.forEach(s=>{ s.spk=qaSpeakers(s); if (!s.phone) s.audit=qaAudit(s); }); return segs;
}
/* ---------- 3. evaluation against the manual audit ---------- */
function kappa(a,b){ const n=a.length; if (!n) return 0; const po=a.filter((x,i)=>x===b[i]).length/n; const pa=a.filter(x=>x).length/n, pb=b.filter(x=>x).length/n; const pe=pa*pb+(1-pa)*(1-pb); return pe===1?1:(po-pe)/(1-pe); }
function qaEvaluate(data, segs){
  const {truth}=data;
  // speaker accuracy
  let spkOk=0, spkN=0; segs.forEach(s=>s.lines.forEach((l,j)=>{ const g=truth[l.idx]; if (!g||g.iid?.startsWith("P")) return; spkN++; if (s.spk[j]===g.spk) spkOk++; }));
  // phone calls
  const truePhone=new Set(truth.filter(g=>g&&g.iid?.startsWith("P")).map(g=>g.iid));
  const predPhone=segs.filter(s=>s.phone); const phoneHit=predPhone.filter(s=>s.lines.every(l=>truth[l.idx]?.iid?.startsWith("P"))).length;
  // match interactions: majority interaction id per predicted in-person segment
  const rows=[]; const usedGT=new Set();
  segs.filter(s=>!s.phone).forEach(s=>{ const ids={}; s.lines.forEach(l=>{ const g=truth[l.idx]; if (g) ids[g.iid]=(ids[g.iid]||0)+1; }); const best=Object.entries(ids).sort((a,b)=>b[1]-a[1])[0]; if (!best||best[0].startsWith("P")||usedGT.has(best[0])) return; usedGT.add(best[0]);
    const g=QA_GT.find(x=>x.id===best[0]); if (!g) return; rows.push({s, g, manual:{wait:!g.waitLong, attended: g.isNew? g.attendedOk : true, pushed:g.pushed, tone:!g.rude}}); });
  const stds=["wait","attended","pushed","tone"], per={};
  stds.forEach(k=>{ const A=rows.map(r=>r.s.audit.v[k]), M=rows.map(r=>r.manual[k]); per[k]={acc:A.filter((x,i)=>x===M[i]).length/Math.max(1,A.length), kappa:kappa(A,M), tp:A.filter((x,i)=>!x&&!M[i]).length, fp:A.filter((x,i)=>!x&&M[i]).length, fn:A.filter((x,i)=>x&&!M[i]).length, tn:A.filter((x,i)=>x&&M[i]).length}; });
  const disagreements=[]; rows.forEach(r=>stds.forEach(k=>{ if (r.s.audit.v[k]!==r.manual[k]) disagreements.push({k, ai:r.s.audit.v[k], manual:r.manual[k], seg:r.s}); }));
  return {spkAcc:spkOk/Math.max(1,spkN), interactionsTrue:QA_GT.length, interactionsMatched:rows.length, segCount:segs.filter(s=>!s.phone).length, phoneTrue:truePhone.size, phonePred:predPhone.length, phoneHit, per, rows, disagreements,
    overall: rows.length ? rows.reduce((a,r)=>a+stds.filter(k=>r.s.audit.v[k]===r.manual[k]).length,0)/(rows.length*4) : 0};
}
/* ---------- 4. page ---------- */
const QA_STD = {wait:{n:"Wait time ≤ 60 s", short:"Wait time"}, attended:{n:"New student attended properly", short:"New-student welcome"}, pushed:{n:"Foundation Check or practice pushed", short:"Check pushed"}, tone:{n:"Respectful tone", short:"Tone"}};
let QA = {data:null, segs:null, ev:null, tab:"scorecard", own:null, aiNotes:null};
function qaEnsure(){ if (!QA.data){ QA_GT=[]; QA.data=qaGenerate(); QA.segs=qaRun(QA.data.lines); QA.ev=qaEvaluate(QA.data, QA.segs); } }
function qaRawText(){ return QA.data.lines.map(l=>`[${fmtT(l.t)}] ${l.text}`).join("\n"); }
function vQA(){
  qaEnsure(); const segs=QA.segs, ev=QA.ev, inP=segs.filter(s=>!s.phone), ph=segs.filter(s=>s.phone);
  const pass = k => inP.filter(s=>s.audit.v[k]).length/Math.max(1,inP.length);
  const head = `<div class="topbar">${S.onboarded?backBtn("Home","home"):"<span></span>"}<div class="row"><button class="btn ghost sm" onclick="go('audit')">🔎 Engine audit</button><button class="btn ghost sm" onclick="go('build')">📖 How we built Curio</button></div></div>
  <div class="hero soft"><div class="col" style="gap:10px"><span class="eyebrow">Doubt-desk auto QA · speech-to-insight pipeline</span><h1>Is the doubt desk helping students?</h1>
    <p class="muted">Coaching centres record their doubt desk, but the transcript is one long stream with no speaker labels, so nobody can review it at scale. This pipeline splits it into separate student interactions, tells the teacher apart from the student, sets phone calls aside, and audits every interaction against desk standards.</p>
    <span class="small muted">Today's recording: ${QA.data.lines.length} lines · ${fmtT(QA.data.lines[0].t)}–${fmtT(QA.data.lines.at(-1).t)} · audited against a manual review of ${ev.interactionsTrue} interactions</span></div><div class="mascot">🎙️</div></div>
  <div class="tab">${[["scorecard","Scorecard"],["pipeline","Pipeline"],["agreement","Agreement vs manual audit"],["own","Try your own transcript"],["traya","Why this maps to Traya"]].map(([k,l])=>`<button class="${QA.tab===k?"on":""}" onclick="QA.tab='${k}';render()">${l}</button>`).join("")}</div>`;
  let body="";
  if (QA.tab==="scorecard"){
    const probs=Object.keys(QA_STD).map(k=>({k, fails:inP.filter(s=>!s.audit.v[k])})).sort((a,b)=>b.fails.length-a.fails.length);
    body = `<div class="grid g4">${Object.keys(QA_STD).map(k=>`<div class="card stat soft"><span class="eyebrow">${QA_STD[k].short}</span><b style="color:${pass(k)>=0.8?"var(--mint-deep)":pass(k)>=0.65?"var(--sun-deep)":"var(--coral-deep)"}">${pp(pass(k))}%</b><span class="small muted">of ${inP.length} interactions pass</span></div>`).join("")}</div>
    <div class="card soft col"><div class="row between"><h3>Top desk problems, with real verbatims</h3><span class="chip">${inP.length} interactions · ${ph.length} phone calls set aside</span></div>
      ${probs.filter(p=>p.fails.length).map((p,i)=>`<div class="col" style="gap:8px;padding:12px 0;border-top:1px solid var(--line)"><div class="row between"><b>${i+1}. ${QA_STD[p.k].n}</b><span class="chip hard">${p.fails.length} failed · ${pp(p.fails.length/inP.length)}%</span></div>
        ${p.fails.slice(0,3).map(s=>{ const a=s.audit; const q = p.k==="wait" ? `Student waited ${Math.floor(a.wait/60)}m ${a.wait%60}s after: "${a.verb.wait}"` : p.k==="tone" ? `Teacher: "${a.verb.tone}"` : p.k==="attended" ? `New student, teacher opened with: "${a.verb.attended}"` : `${a.isNew?"New":"Returning"} student; last teacher line: "${a.verb.pushed}"`; return `<div class="verbatim"><span class="tiny muted">${fmtT(s.lines[0].t)}</span><span class="small">${esc(q)}</span></div>`; }).join("")}
        <span class="tiny muted">Coaching tip: ${{wait:"Acknowledge every student within 60 seconds, even with just 'One minute, I'll be right with you.'",attended:"Greet new students and ask their name and class before the doubt. It sets up the Foundation Check.",pushed:"End every doubt with a next step: Foundation Check for new students, a re-check or practice paper for returning ones.",tone:"Replace 'This is basic' with 'Good that you asked, let's fix the basics'. Students who feel judged stop asking."}[p.k]}</span></div>`).join("")}</div>`;
  }
  if (QA.tab==="pipeline"){
    const raw=QA.data.lines.slice(0,18);
    body = `<div class="grid g2" style="align-items:start"><div class="card soft col"><h3>① Raw transcript</h3><p class="small muted">One continuous stream: no speaker labels, phone calls mixed in.</p><pre class="rawtx">${raw.map(l=>`[${fmtT(l.t)}] ${esc(l.text)}`).join("\n")}\n…</pre></div>
      <div class="card soft col"><h3>How the pipeline works</h3>${[["Split","A new interaction starts when a student opening line ('Ma'am, can I ask…') follows a pause or a goodbye. Long waits inside an interaction are not split."],["Phone calls","Segments that open with 'Hello?' or carry 2+ phone cues (call back, line breaking, batch timings) and no student voice are set aside."],["Speakers","A 2-state hidden Markov model labels each line teacher or student, combining word cues with a turn-taking prior, decoded with Viterbi."],["Audit","Each in-person interaction is scored on wait time, new-student welcome, whether a check was suggested, and tone, with the quoted evidence kept for the scorecard."]].map(([a,b],i)=>`<div class="row" style="align-items:flex-start;gap:10px"><span class="chip brand">${i+2}</span><div class="col" style="gap:0"><b class="small">${a}</b><span class="small muted">${b}</span></div></div>`).join("")}</div></div>
    <div class="card soft col"><h3>② Split into interactions, ③ speakers separated, ④ phone calls set aside</h3>
      ${segs.slice(0,8).map((s,i)=>s.phone?`<div class="seg phone"><div class="row between"><b class="small">📞 Phone call set aside</b><span class="tiny muted">${fmtT(s.lines[0].t)} · ${s.lines.length} lines</span></div><span class="tiny muted">"${esc(s.lines[0].text)}"</span></div>`
        :`<div class="seg"><div class="row between"><b class="small">Interaction ${segs.slice(0,i+1).filter(x=>!x.phone).length}</b><div class="row" style="gap:4px">${Object.keys(QA_STD).map(k=>`<span class="chip ${s.audit.v[k]?"easy":"hard"}">${s.audit.v[k]?"✓":"✗"} ${QA_STD[k].short}</span>`).join("")}</div></div>
          ${s.lines.map((l,j)=>`<div class="tx ${s.spk[j]}"><span class="tiny muted">${fmtT(l.t)}</span><span class="who">${s.spk[j]==="teacher"?"Teacher":"Student"}</span><span class="small">${esc(l.text)}</span></div>`).join("")}</div>`).join("")}
      <span class="tiny muted">Showing the first 8 of ${segs.length} segments.</span></div>`;
  }
  if (QA.tab==="agreement"){
    body = `<div class="grid g4">
      <div class="card stat soft"><span class="eyebrow">Verdict agreement</span><b>${pp(ev.overall)}%</b><span class="small muted">${ev.interactionsMatched} interactions × 4 standards</span></div>
      <div class="card stat soft"><span class="eyebrow">Interactions found</span><b>${ev.interactionsMatched}/${ev.interactionsTrue}</b><span class="small muted">${ev.segCount} in-person segments</span></div>
      <div class="card stat soft"><span class="eyebrow">Speaker accuracy</span><b>${pp(ev.spkAcc)}%</b><span class="small muted">lines labelled correctly</span></div>
      <div class="card stat soft"><span class="eyebrow">Phone calls</span><b>${ev.phoneHit}/${ev.phoneTrue}</b><span class="small muted">set aside correctly (${ev.phonePred} flagged)</span></div></div>
    <div class="card soft col"><h3>Per standard vs the manual audit</h3><p class="small muted">Accuracy is how often the pipeline's verdict matched the manual reviewer. Cohen's κ corrects for chance agreement: above 0.6 is substantial, above 0.8 near-perfect.</p>
      <div class="heat"><table><thead><tr><th style="text-align:left">Standard</th><th>Accuracy</th><th>Cohen's κ</th><th>Both fail</th><th>AI fail, human pass</th><th>AI pass, human fail</th><th>Both pass</th></tr></thead><tbody>
      ${Object.keys(QA_STD).map(k=>{const p=ev.per[k]; return `<tr><td class="nm">${QA_STD[k].n}</td><td><b>${pp(p.acc)}%</b></td><td>${p.kappa.toFixed(2)}</td><td>${p.tp}</td><td>${p.fp}</td><td>${p.fn}</td><td>${p.tn}</td></tr>`}).join("")}</tbody></table></div></div>
    <div class="card soft col"><h3>Where the pipeline and the reviewer disagree</h3><p class="small muted">Every disagreement is shown, so a reviewer can see exactly what the rules miss.</p>
      ${ev.disagreements.length?ev.disagreements.slice(0,10).map(d=>`<div class="verbatim"><span class="tiny muted">${fmtT(d.seg.lines[0].t)} · ${QA_STD[d.k].n}</span><span class="small">AI said <b>${d.ai?"pass":"fail"}</b>, reviewer said <b>${d.manual?"pass":"fail"}</b>. ${esc(d.k==="tone"?(d.seg.lines.find((l,j)=>d.seg.spk[j]==="teacher" && /hurry|waiting/i.test(l.text))?.text||d.seg.audit.verb.tone||d.seg.lines.at(-1).text):d.k==="pushed"?d.seg.audit.verb.pushed:d.seg.audit.verb.attended||d.seg.lines[0].text)}</span></div>`).join(""):`<p class="small">No disagreements.</p>`}
      ${AI?`<button class="btn ghost sm" style="align-self:flex-start" onclick="qaAIReview()">✨ Ask Claude to review the disagreements</button>${QA.aiNotes!==null?`<div class="md">${QA.aiNotes?md(QA.aiNotes):'<span class="loader"></span>'}</div>`:""}`:""}</div>
    <div class="card soft col"><b>Honest caveat</b><span class="small muted">The recording and the manual audit are synthetic: realistic, deliberately noisy phrasing, generated so every line has a known ground truth. With real recordings, the same evaluation runs against a human-labelled sample of 40+ interactions.</span></div>`;
  }
  if (QA.tab==="own"){
    const sample = qaRawText().split("\n").slice(0,30).join("\n");
    body = `<div class="card soft col"><h3>Run the pipeline on your own transcript</h3><p class="small muted">One line per utterance, each starting with a timestamp like [16:02:11]. No speaker labels needed.</p>
      <textarea id="qaown" rows="10" style="font-family:ui-monospace,Menlo,monospace;font-size:.82rem">${esc(QA.ownText||sample)}</textarea>
      <div class="row"><button class="btn" onclick="qaRunOwn()">Run pipeline</button><button class="btn ghost sm" onclick="QA.ownText='';QA.own=null;render()">Reset to sample</button></div></div>
    ${QA.own?`<div class="card soft col"><h3>Result: ${QA.own.filter(s=>!s.phone).length} interactions, ${QA.own.filter(s=>s.phone).length} phone calls set aside</h3>${QA.own.map((s,i)=>s.phone?`<div class="seg phone"><b class="small">📞 Phone call set aside</b> <span class="tiny muted">"${esc(s.lines[0].text)}"</span></div>`:`<div class="seg"><div class="row" style="gap:4px">${Object.keys(QA_STD).map(k=>`<span class="chip ${s.audit.v[k]?"easy":"hard"}">${s.audit.v[k]?"✓":"✗"} ${QA_STD[k].short}</span>`).join("")}</div>${s.lines.map((l,j)=>`<div class="tx ${s.spk[j]}"><span class="tiny muted">${fmtT(l.t)}</span><span class="who">${s.spk[j]==="teacher"?"Teacher":"Student"}</span><span class="small">${esc(l.text)}</span></div>`).join("")}</div>`).join("")}</div>`:""}`;
  }
  if (QA.tab==="traya"){
    const rows=[["Reception transcript, one stream, no speaker separation","Doubt-desk transcript, one stream, no speaker labels"],["Split into separate customer interactions","Split into separate student interactions (pause + opening-line cues)"],["Tell the receptionist apart from the customer","Teacher vs student, via a 2-state HMM with a turn-taking prior"],["Set phone calls aside","Phone calls detected and excluded from the audit"],["Wait time","Seconds from the student's first line to the teacher's first reply (≤ 60 s)"],["New customer attended properly","New student greeted and asked their name and class"],["Scalp test pushed (new and repeat)","Foundation Check for new students, re-check or practice paper for returning ones"],["Tone","Dismissive or rude phrasing flagged with the exact quote"],["Store-level scorecard with real verbatims","Desk scorecard: top problems ranked, quotes and coaching tips"],["Verdicts match a manual audit of 40+ conversations","Agreement report on 48 interactions: accuracy, Cohen's κ, every disagreement shown"]];
    body = `<div class="card soft col"><h3>How this maps to Traya's brief</h3><div class="heat"><table><thead><tr><th style="text-align:left">Traya brief</th><th style="text-align:left">In Curio</th></tr></thead><tbody>${rows.map(([a,b])=>`<tr><td style="text-align:left;white-space:normal"><b>${a}</b></td><td style="text-align:left;white-space:normal">${b}</td></tr>`).join("")}</tbody></table></div>
      <div class="col" style="gap:4px"><b>Design choices</b><span class="small muted">Deterministic first, AI second. Segmentation, speakers and most verdicts come from transparent rules and a small HMM that can be checked line by line. Claude reviews only the disagreements and the subjective calls (like tone), an LLM-as-judge applied where rules are weakest. In production, speaker separation would start from audio diarization (for example pyannote), with this text model as the fallback.</span></div></div>`;
  }
  return head+body;
}
function qaRunOwn(){ const txt=$("qaown").value; QA.ownText=txt; const lines=qaParse(txt); if (!lines.length) return toast("Add lines that start with a timestamp like [16:02:11]"); QA.own=qaRun(lines); render(); }
async function qaAIReview(){
  if (!AI) return; QA.aiNotes=""; render();
  const items=QA.ev.disagreements.slice(0,8).map(d=>({standard:QA_STD[d.k].n, ai:d.ai?"pass":"fail", reviewer:d.manual?"pass":"fail", transcript:d.seg.lines.map((l,j)=>`${d.seg.spk[j]}: ${l.text}`).join(" | ")}));
  try { await AI(`You are QA-reviewing an automated doubt-desk audit. For each disagreement between the rule-based pipeline and the human reviewer, say in one short bullet who is right and why, and suggest one concrete rule improvement (for example a missing phrase). End with one line on which standard most needs an LLM judge. Plain markdown, under 160 words.
DISAGREEMENTS: ${JSON.stringify(items)}`, {modelTier:"default", onText:({text})=>{ QA.aiNotes=text; const el=document.querySelector(".md:last-of-type"); }}); } catch(e){ QA.aiNotes="Couldn't reach Claude just now."; }
  render();
}
