/* ===== Curio · core: state, learner model (BKT), spaced repetition, AI, quiz engine ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
const pct = x => Math.round((x||0)*100);
const rnd = arr => arr[Math.floor(Math.random()*arr.length)];
const shuffle = (a, r=Math.random) => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; };
function mulberry(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const QBYID = Object.fromEntries(Q.map(q=>[q.id,q]));
const TOPIC_CONCEPTS = t => Object.keys(CONCEPTS).filter(c=>CONCEPTS[c].t===t);
const FOUND = TOPIC_CONCEPTS("F");
const ALLTOPIC = TOPIC_LIST.flatMap(TOPIC_CONCEPTS);
const CREDIT = {practice:15,test:25,revision:10,found:20,easy:10,medium:15,hard:20,hots:25,case:25,multi:30,fix:15,review:10};
const INTERVALS = [0,1,2,4,7,15]; // Leitner boxes 1..5 → days until next review
const PASS = 7;

/* ---------- state ---------- */
const KEY = "curio.v1";
const fresh = () => ({ name:"", onboarded:false, diagDone:false, band:null, mastery:{}, seen:{}, best:{}, credits:0, xp:0, streak:0, lastSheet:null,
  srs:{}, misc:{}, unlocked:{LE:["easy"],QE:["easy"],TR:["easy"],TG:["easy"]}, fixed:{}, calib:{}, history:[], dayOffset:0, sessions:[], remind:"18:00", flashKnown:{}, sprintBest:0, guessTotal:0, focusMins:0, ratings:{}, activity:{}, bookmarks:{topics:[],papers:[]} });
let S = fresh();
try { const raw = localStorage.getItem(KEY) || localStorage.getItem("sutra.v1"); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch(e){}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} syncCloud(); }
const now = () => Date.now() + S.dayOffset*864e5;
const dayStr = (t=now()) => { const d=new Date(t); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const addDays = (n) => dayStr(now()+n*864e5);

/* ---------- runtime capabilities (AI, voice, live rooms, class data) ---------- */
let AI=null, TTS=null, ROOM=null, DB=null, USER=null, DL=null, UID=null;
let liveStudents = [], liveSessions = [];
(async () => {
  if (!window.claude?.use) return;
  const get = n => window.claude.use(n).catch(()=>null);
  [AI, TTS, ROOM, DB, USER, DL] = await Promise.all(["sample","tts","room","db","user","downloads"].map(get));
  try { if (USER) UID = await USER.id(); } catch(e){}
  if (DB) {
    try { DB.collection("students").onSnapshot(s => { liveStudents = s.docs.map(d=>({...d.data(), _id:d.id})); if (view==="admin") render(); }, ()=>{}); } catch(e){}
    try { DB.collection("sessions").onSnapshot(s => { liveSessions = s.docs.map(d=>d.data()); if (view==="home"||view==="admin") render(); }, ()=>{}); } catch(e){}
  }
  render();
})();
let syncT=null;
function syncCloud(){
  if (!DB || !UID || !S.diagDone) return;
  clearTimeout(syncT);
  syncT = setTimeout(() => {
    const m = {}; for (const c of [...FOUND,...ALLTOPIC]) m[c] = Math.round(mastery(c)*100)/100;
    DB.doc("students/"+UID).set({ name:S.name||"Student", band:S.band, mastery:m, misc:S.misc, streak:S.streak, credits:S.credits, guesses:S.guessTotal, updatedAt:Date.now() }).catch(()=>{});
  }, 800);
}

/* ---------- learner model: Bayesian Knowledge Tracing per concept ---------- */
function prior(c){
  const k = CONCEPTS[c]; if (k.t==="F") return 0.35;
  const pre = k.pre.map(p=>S.mastery[p] ?? prior(p));
  return clamp(0.2 + 0.35*(pre.reduce((a,b)=>a+b,0)/Math.max(1,pre.length)), 0.15, 0.6);
}
const mastery = c => S.mastery[c] ?? prior(c);
function bkt(c, correct, level, conf){
  let pS=0.1, pG=0.2, pT=0.12;
  if (level==="easy"||level==="found") { pS=0.06; pG=0.25; }
  if (level==="hard"||level==="hots"||level==="multi") { pS=0.15; pG=0.12; pT=0.16; }
  if (conf==="guess") pG = 0.55;            // a lucky guess is weak evidence
  if (conf==="sure" && !correct) pS = 0.04; // confident & wrong → strong signal of a gap
  S.lastPrac=S.lastPrac||{}; S.lastPrac[c]=now();
  if (correct){ S.guessStat=S.guessStat||{}; const g=S.guessStat[c]=S.guessStat[c]||{n:0,g:0}; g.n++; if (conf==="guess") g.g++; }
  const p = mastery(c);
  const post = correct ? p*(1-pS)/(p*(1-pS)+(1-p)*pG) : p*pS/(p*pS+(1-p)*(1-pG));
  S.mastery[c] = clamp(post + (1-post)*(correct?pT:pT*0.3), 0.02, 0.99);
}
function rootCauses(c, seen=new Set()){
  const out=[];
  for (const p of CONCEPTS[c].pre) { if (seen.has(p)) continue; seen.add(p);
    if (mastery(p) < 0.6) out.push(p); out.push(...rootCauses(p, seen).filter(x=>!out.includes(x))); }
  return out.filter(p=>mastery(p)<0.6);
}
const topicMastery = t => { const cs=TOPIC_CONCEPTS(t); return cs.reduce((a,c)=>a+mastery(c),0)/cs.length; };
const masteryLabel = m => m>=0.8?"Mastered":m>=0.6?"Getting there":m>=0.4?"Shaky":"Weak";
const masteryColor = m => m>=0.8?"var(--mint)":m>=0.6?"var(--brand)":m>=0.4?"var(--sun)":"var(--coral)";

/* ---------- spaced repetition (Leitner) ---------- */
function srsUpdate(c, acc){
  const s = S.srs[c] || {box:0, due:dayStr()};
  s.box = acc>=0.7 ? Math.min(5, s.box+1) : 1;
  s.due = addDays(INTERVALS[s.box]);
  S.srs[c] = s;
}
const dueConcepts = () => Object.keys(S.srs).filter(c => S.srs[c].due <= dayStr()).sort((a,b)=>mastery(a)-mastery(b));

/* ---------- streak & daily sheet ---------- */
function markSheet(){
  const t = dayStr(); if (S.lastSheet === t) return false;
  S.streak = (S.lastSheet === addDays(-1)) ? S.streak+1 : 1;
  S.lastSheet = t; return true;
}
const streakAlive = () => S.lastSheet === dayStr() || S.lastSheet === addDays(-1);

/* ---------- AI helpers (Claude via the artifact runtime) ---------- */
const MISC_LIST = Object.entries(MISC).map(([k,v])=>`${k}: ${v.n}`).join("\n");
const CONCEPT_LIST = ALLTOPIC.concat(FOUND).map(c=>`${c}: ${CONCEPTS[c].n}`).join("\n");
async function aiJSON(prompt, tier="default"){
  if (!AI) throw new Error("AI unavailable");
  return AI.json(prompt, {modelTier:tier});
}
function validQ(x){ return x && typeof x.q==="string" && Array.isArray(x.o) && x.o.length===4 && x.o.every(o=>typeof o==="string") && Number.isInteger(x.a) && x.a>=0 && x.a<4; }
async function genQuestions({concepts, level, n=4, avoid=[]}){
  const ex = Q.filter(q=>q.l===level || (level==="fix"&&q.l==="medium")).slice(0,2).map(q=>`Q: ${q.q} | options: ${q.o.join(" / ")} | answer: ${q.o[0]}`).join("\n");
  const prompt = `You write Class 10 CBSE maths MCQs for an Indian student.
Write ${n} NEW multiple-choice questions.
Target concepts (id: name):\n${concepts.map(c=>`${c}: ${CONCEPTS[c].n}`).join("\n")}
Difficulty level: "${level}". Calibration guide: easy = one direct step; medium = 2–3 steps; hard = board-exam multi-step; hots = non-routine reasoning; case = short real-life Indian context; fix = medium-easy, aimed squarely at the concept so a student can rebuild it.
Calibrate to these examples of the level:\n${ex}
Rules: exactly 4 options. Each wrong option must come from a specific, common student misconception. Use Unicode maths (², √, θ, °), no LaTeX. Check the arithmetic twice. Don't repeat these: ${avoid.slice(0,8).join(" | ")}
Misconception ids you may use:\n${MISC_LIST}
Return ONLY a JSON array: [{"q": string, "o": [4 strings], "a": index of the correct option (0-3), "c": [concept ids from the target list], "s": "1–2 line worked solution", "m": {"<wrong option index>": "<misconception id>"}, "w": 1 if it is a word problem else 0}]`;
  const arr = await aiJSON(prompt, "default");
  return (Array.isArray(arr)?arr:[]).filter(validQ).map((x,i)=>({ id:"AI-"+Date.now().toString(36)+i, ai:true, l:level==="fix"?"medium":level,
    q:x.q, o:x.o, a:x.a, s:x.s||"", w:x.w?1:0, c:(x.c||[]).filter(c=>CONCEPTS[c]).length?(x.c.filter(c=>CONCEPTS[c])):[concepts[0]],
    m:Object.fromEntries(Object.entries(x.m||{}).filter(([k,v])=>MISC[v]&&+k!==x.a)) }));
}

/* ---------- Hindi voice explainer ---------- */
const hindiCache = {};
async function speak(text, lang="hi"){
  if (TTS) { try { await TTS.speak(text.replace(/[*#]/g,""), {language:lang, rate:0.95}); return; } catch(e){ if (e?.code==="not_granted") TTS=null; } }
  if ("speechSynthesis" in window) { const u=new SpeechSynthesisUtterance(text); u.lang = lang==="hi"?"hi-IN":"en-IN";
    const v = speechSynthesis.getVoices().find(v=>v.lang.startsWith(lang)); if (v) u.voice=v; u.rate=0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); }
}
async function explainHindi(q){
  const box = $("hindiBox"); if (!box) return;
  box.hidden = false;
  if (hindiCache[q.id]) { box.innerHTML = "🗣️ "+esc(hindiCache[q.id]); speak(hindiCache[q.id]); return; }
  if (!AI) { box.innerHTML = "The Hindi explainer needs the Claude connection, which this view doesn't have. Open the page on claude.ai to use it."; return; }
  box.innerHTML = `<span class="loader"></span> Preparing audio…`;
  try {
    const r = await AI(`Explain this maths question to a Class 10 Indian student in simple spoken Hindi (Devanagari script). Keep maths words like "equation", "root", "triangle" in English. Say what is GIVEN, what we must FIND, and which idea or formula to think about. Do NOT solve it or reveal the answer. 3–4 short sentences, under 70 words, friendly tone.\n\nQuestion: ${q.q}`, {modelTier:"quick"});
    hindiCache[q.id] = r.text.trim(); if ($("hindiBox")) { box.innerHTML = "🗣️ "+esc(hindiCache[q.id]); speak(hindiCache[q.id]); }
  } catch(e){ box.textContent = "Couldn't load the Hindi explanation just now. Try again in a moment."; }
}

/* ---------- quiz engine ---------- */
let T = null; // active test
function startTest(cfg){
  const back = (typeof view!=="undefined" && view==="report" && R?.back) ? R.back : (typeof view!=="undefined" && view!=="quiz" ? {v:view, p:{...P}} : {v:"home", p:{}});
  T = Object.assign({ back, idx:0, answers:[], fastStreak:0, levelUps:[], aiPool:[], used:new Set(), exam:false, total:8 }, cfg);
  T.recId = (typeof PENDING_REC!=="undefined") ? PENDING_REC : null; if (typeof PENDING_REC!=="undefined") PENDING_REC=null;
  if (T.queue) T.total = T.queue.length;
  if (T.kind==="quest" && AI) prefetch(T.level);
  T.mins = T.mins || (T.kind==="diag"?20:T.kind==="quest"?15:10);
  T.startedAt = Date.now(); T.deadline = Date.now() + T.mins*60000;
  clearInterval(window.QT); window.QT = setInterval(tickTimer, 500);
  if (T.queue) { T.pal = true; T.cards = T.queue.map(q=>({ q, order:shuffle([0,1,2,3]), sel:null, conf:null, reason:"", checked:false, visited:false, marked:false, ms:0, start:null, res:null })); T.queue.forEach(q=>T.used.add(q.id)); gotoQ(0, true); }
  else nextQ();
  go("quiz");
}
/* palette mode: jump between questions in any order */
const answeredQ = c => T.exam ? c.sel!==null : c.checked;
function gotoQ(i, silent){
  if (!T || !T.pal) return;
  const r=$("reason")?.value; if (T.cur && r!=null && !T.cur.checked) T.cur.reason=r;
  if (T.cur && T.cur.start) { T.cur.ms += Date.now()-T.cur.start; T.cur.start=null; }
  T.idx = Math.max(0, Math.min(T.total-1, i)); T.cur = T.cards[T.idx]; T.cur.visited = true; T.cur.start = Date.now(); T.confirmSubmit = false;
  if (!silent) render();
}
function recordCard(c){
  if (c.res) return c.res;
  const orig = c.order[c.sel], ans = c.q.a ?? 0, ok = orig===ans, ms = c.ms + (c.start ? Date.now()-c.start : 0);
  const lvl = T.kind==="diag" ? "found" : c.q.l;
  c.res = { q:c.q, chosen:orig, ok, conf:c.conf, reason:c.reason, ms, level:lvl, mis: ok?null:(c.q.m?.[orig]||null) };
  c.q.c.forEach(k=>bkt(k, ok, lvl, c.conf));
  S.seen[c.q.id] = (S.seen[c.q.id]||0)+1; logActivity(1);
  const cb = S.calib[c.q.l] || {n:0,c:0,ai:0,aic:0}; cb.n++; if (ok) cb.c++; if (c.q.ai){cb.ai++; if(ok) cb.aic++;} S.calib[c.q.l]=cb;
  return c.res;
}
function toggleMark(){ if (!T?.pal) return; T.cur.marked = !T.cur.marked; render(); }
function clearResp(){ if (!T?.pal || T.cur.checked) return; T.cur.sel=null; render(); }
function submitPaper(force){
  if (!T?.pal) return;
  const left = T.cards.filter(c=>!answeredQ(c)).length;
  if (!force && left && !T.confirmSubmit) { T.confirmSubmit = true; render(); return; }
  const r=$("reason")?.value; if (T.cur && r!=null && !T.cur.checked) T.cur.reason=r;
  if (T.cur && T.cur.start) { T.cur.ms += Date.now()-T.cur.start; T.cur.start=null; }
  T.answers = T.cards.map(c => c.res || (c.sel!==null ? recordCard(c) : { q:c.q, chosen:-1, ok:false, conf:null, reason:"", ms:c.ms, level:c.q.l, mis:null, unattempted:true }));
  finishTest();
}

function prefetch(level){
  const cs = T.topic==="MULTI" ? ALLTOPIC : TOPIC_CONCEPTS(T.topic);
  const weak = [...cs].sort((a,b)=>mastery(a)-mastery(b)).slice(0,3);
  T.aiLoading = true;
  genQuestions({concepts:weak, level, n:4, avoid:Q.filter(q=>q.c.some(c=>cs.includes(c))).map(q=>q.q)})
    .then(qs => { if (T) T.aiPool.push(...qs); }).catch(()=>{}).finally(()=>{ if (T) T.aiLoading=false; });
}
function pickQuest(){
  const inTopic = q => T.topic==="MULTI" ? q.l==="multi" : (q.c.some(c=>CONCEPTS[c].t===T.topic) && q.l!=="found" && q.l!=="multi");
  const unused = q => !T.used.has(q.id);
  // weakest concepts first, at the current level
  let pool = Q.filter(q=>inTopic(q) && unused(q) && (T.topic==="MULTI" || q.l===T.level));
  pool.sort((a,b)=> Math.min(...a.c.map(mastery)) - Math.min(...b.c.map(mastery)) || (S.seen[a.id]||0)-(S.seen[b.id]||0));
  if (pool.length) return pool[0];
  const ai = T.aiPool.findIndex(q=>q.l===T.level || T.topic==="MULTI");
  if (ai>=0) return T.aiPool.splice(ai,1)[0];
  const order = LEVELS.slice(LEVELS.indexOf(T.level)).concat(LEVELS.slice(0,LEVELS.indexOf(T.level)).reverse());
  for (const l of order){ const p = Q.filter(q=>inTopic(q)&&unused(q)&&(T.topic==="MULTI"||q.l===l)); if (p.length) return rnd(p); }
  return null;
}
function nextQ(){
  let q = T.queue ? T.queue[T.idx] : pickQuest();
  if (!q) { T.total = T.idx; return finishTest(); }
  T.used.add(q.id);
  T.cur = { q, order: shuffle([0,1,2,3]), sel:null, conf:null, reason:"", start:Date.now(), checked:false };
}
function tickTimer(){
  if (!T) return clearInterval(window.QT);
  const left = Math.max(0, Math.round((T.deadline-Date.now())/1000)), el=$("qtimer");
  if (el){ el.textContent = "⏱ "+String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0"); el.style.color = left<=60 ? "var(--coral-deep)" : ""; el.style.borderColor = left<=60 ? "var(--coral)" : ""; }
  if (left<=0) timeUp();
}
function timeUp(){
  clearInterval(window.QT); if (!T) return;
  toast("⏰ Time's up! The paper was submitted automatically.");
  if (T.pal) return submitPaper(true);
  const rest = [];
  if (T.cur && !T.cur.checked) rest.push(T.cur.q);
  for (const q of rest) T.answers.push({ q, chosen:-1, ok:false, conf:null, reason:"", ms:0, level:q.l, mis:null, unattempted:true });
  finishTest();
}

function choose(i){ if (T.cur.checked) return; T.cur.sel = i; renderQuiz(); }
function setConf(c){ T.cur.conf = T.cur.conf===c ? null : c; renderQuiz(); }
function check(){
  const c = T.cur; if (c.sel===null || c.checked) return;
  c.reason = ($("reason")?.value||"").trim();
  if (T.pal) {
    if (T.exam) return advance();
    recordCard(c); c.checked = true; render(); return;
  }
  const orig = c.order[c.sel], ans = c.q.a ?? 0, ok = orig===ans, ms = Date.now()-c.start;
  const lvl = T.kind==="diag" ? "found" : c.q.l;
  T.answers.push({ q:c.q, chosen:orig, ok, conf:c.conf, reason:c.reason, ms, level:lvl, mis: ok?null:(c.q.m?.[orig]||null) });
  c.q.c.forEach(k=>bkt(k, ok, lvl, c.conf));
  S.seen[c.q.id] = (S.seen[c.q.id]||0)+1; logActivity(1);
  const cb = S.calib[c.q.l] || {n:0,c:0,ai:0,aic:0}; cb.n++; if (ok) cb.c++; if (c.q.ai){cb.ai++; if(ok) cb.aic++;} S.calib[c.q.l]=cb;
  c.checked = true;
  if (T.kind==="quest" && T.topic!=="MULTI") {
    T.fastStreak = (ok && ms < 75000) ? T.fastStreak+1 : 0;
    const ladder = ["easy","medium","hard","hots"];
    if (T.fastStreak>=5 && ladder.indexOf(T.level)>-1 && ladder.indexOf(T.level)<ladder.length-1) {
      T.level = ladder[ladder.indexOf(T.level)+1]; T.fastStreak=0; T.levelUps.push(T.level);
      toast(`🔥 5 fast and correct! The next questions step up to ${LEVEL_LABEL[T.level]}.`); if (AI) prefetch(T.level);
    }
  }
  if (T.exam) return advance();
  renderQuiz();
}

function advance(){
  if (T.pal) {
    const n = T.cards.length;
    for (let k=1;k<=n;k++){ const j=(T.idx+k)%n; if (!answeredQ(T.cards[j])) return gotoQ(j); }
    T.confirmSubmit = false; toast("All questions answered. Review or submit when ready ✅"); return gotoQ(T.idx);
  }
  T.idx++;
  if (T.idx >= T.total) return finishTest();
  nextQ(); renderQuiz();
}

function quitTest(){ clearInterval(window.QT); const b=T?.back; T=null; if (!S.onboarded) return go("onboard"); go(b?.v||"home", b?.p||{}); }

/* ---------- finishing: scoring, credits, unlocks, SRS, report ---------- */
let R = null; // last report
function finishTest(){
  clearInterval(window.QT);
  const A = T.answers; if (!A.length) { T=null; return go("home"); }
  const correct = A.filter(a=>a.ok).length, score = Math.round(correct/A.length*10);
  const key = T.key, prevBest = S.best[key] ?? null;
  let credits = 0, creditMsg;
  if (score >= PASS && (prevBest===null || prevBest < PASS)) { credits = CREDIT[T.creditLevel||T.level||"easy"]||10; creditMsg = `+${credits} credits for scoring ${score}/10!`; }
  else if (score < PASS) creditMsg = `Score ${PASS}/10 or more to earn credits. Retry this paper when you're ready, and the credits are still waiting for you.`;
  else creditMsg = `You've already cleared this paper (best ${prevBest}/10), so there are no repeat credits. Try the next level to earn more!`;
  S.best[key] = Math.max(prevBest??0, score); S.credits += credits; S.xp += correct*10;
  // per-concept stats
  const cs = {};
  for (const a of A) for (const c of a.q.c) { cs[c] = cs[c]||{n:0,c:0}; cs[c].n++; if (a.ok) cs[c].c++; }
  for (const c in cs) srsUpdate(c, cs[c].c/cs[c].n);
  const weak = Object.keys(cs).filter(c => cs[c].c < cs[c].n).sort((a,b)=>mastery(a)-mastery(b));
  for (const a of A) if (!a.ok && a.mis) S.misc[a.mis] = (S.misc[a.mis]||0)+1;
  const guesses = A.filter(a=>a.conf==="guess").length; S.guessTotal += guesses;
  let unlocked = null;
  if (T.kind==="diag") {
    S.diagDone = true; S.onboarded = true;
    const p = correct/A.length; S.band = p>=0.8?"high":p>=0.5?"mid":"low";
    const lv = S.band==="high" ? [...LEVELS] : S.band==="mid" ? ["easy","medium"] : ["easy"];
    for (const t in S.unlocked) S.unlocked[t] = lv;
  }
  if (T.kind==="quest" && score>=PASS && T.topic!=="MULTI") {
    const reached = T.levelUps.length ? T.level : T.startLevel;
    const next = LEVELS[LEVELS.indexOf(reached)+1];
    const set = new Set(S.unlocked[T.topic]); LEVELS.slice(0, LEVELS.indexOf(reached)+1).forEach(l=>set.add(l));
    if (next && !set.has(next)) { set.add(next); unlocked = next; }
    if (reached==="hard" || reached==="hots") { set.add("hots"); set.add("case"); }
    S.unlocked[T.topic] = LEVELS.filter(l=>set.has(l));
  }
  if ((T.kind==="fix"||T.kind==="revision") && score>=PASS) T.concepts.forEach(c=>S.fixed[c]=dayStr());
  const newDay = markSheet();
  R = { kind:T.kind, title:T.title, key, topic:T.topic, level:T.level, startLevel:T.startLevel, score, correct, total:A.length, answers:A, cs, weak,
        credits, creditMsg, unlocked, guesses, levelUps:T.levelUps, newDay, avgSec: Math.round(A.reduce((s,a)=>s+a.ms,0)/A.length/1000),
        aiMis:null, aiFeedback:null, at:Date.now(), back:T.back, concepts:T.concepts||[], round:T.round||1, paperNo:T.paperNo, paperKind:T.paperKind,
        timeTaken: Math.round((Date.now()-T.startedAt)/1000), mins:T.mins, unattempted:A.filter(a=>a.unattempted).length,
        revision: (T.kind!=="revision" && weak.length) ? { concepts: weak.slice(0,3), qs: genRevision(weak.slice(0,3), 2) } : null };
  S.history.unshift({ title:T.title, kind:T.kind, score, at:Date.now(), key });
  S.history = S.history.slice(0,30);
  attachRecOutcome(T, score);
  save(); T=null;
  go("report");
  if (score>=PASS) confetti();
  analyse(R);
}
async function analyse(rep){
  // 1) per-question diagnosis: where the knowledge broke (uses written reasoning when given)
  const wrong = rep.answers.map((a,i)=>({a,i})).filter(x=>!x.a.ok).slice(0,10);
  if (AI && wrong.length) {
    try {
      const items = wrong.map(({a,i})=>({i, concept:a.q.c.map(c=>CONCEPTS[c].n).join(" + "), question:a.q.q, correct:a.q.o[a.q.a??0], chose:a.chosen>=0?a.q.o[a.chosen]:"(not attempted: ran out of time)", reasoning:a.reason||"(none given)", workedSolution:a.q.s,
        weakPrerequisites: a.q.c.flatMap(c=>rootCauses(c)).map(c=>`${CONCEPTS[c].n} ${pct(mastery(c))}%`) }));
      const out = await aiJSON(`You are a maths teacher diagnosing exactly WHERE a Class 10 student's understanding broke on each question they got wrong. Compare their chosen answer (and their written reasoning, if any) with the worked solution and pinpoint the step that failed. Two students can pick the same wrong option for different reasons, so use the reasoning when it is given.
Misconception library (id: name):\n${MISC_LIST}
For each item return {"i": same i, "mis": a library id or null, "evidence": a short quote from the reasoning or "" if none, "breakpoint": one sentence naming the exact step or idea where it went wrong (e.g. "At step 2 you divided only −b by 2, not the whole numerator"), "improve": one concrete sentence on what to practise or remember}. Address the student as "you".
Items: ${JSON.stringify(items)}
Return ONLY a JSON array.`, "default");
      rep.aiMis = {};
      for (const o of (Array.isArray(out)?out:[])) if (o && Number.isInteger(o.i) && rep.answers[o.i]) {
        rep.aiMis[o.i] = o; const a = rep.answers[o.i];
        if (o.mis && MISC[o.mis] && o.mis!==a.mis) { if (a.mis && S.misc[a.mis]) S.misc[a.mis]--; S.misc[o.mis]=(S.misc[o.mis]||0)+1; a.mis=o.mis; a.misSrc=a.reason?"reasoning":"ai"; }
        else if (o.mis && o.mis===a.mis && a.reason) a.misSrc="reasoning";
      }
      save();
    } catch(e){ rep.aiMis = {}; }
  } else rep.aiMis = {};
  if (R===rep && view==="report") render();
  // 2) personalised feedback
  const summary = {
    student:S.name, paper:rep.title, score:`${rep.score}/10`, avgSecondsPerQuestion:rep.avgSec, guessedQuestions:rep.guesses,
    notAttempted: rep.unattempted, timeUsed:`${Math.round(rep.timeTaken/60)} of ${rep.mins} min`, sureButWrong: rep.answers.filter(a=>a.conf==="sure"&&!a.ok).map(a=>a.q.q.slice(0,80)),
    luckyGuesses: rep.answers.filter(a=>a.conf==="guess"&&a.ok).length,
    conceptResults: Object.fromEntries(Object.entries(rep.cs).map(([c,v])=>[CONCEPTS[c].n, `${v.c}/${v.n}, mastery now ${pct(mastery(c))}%`])),
    misconceptions: rep.answers.filter(a=>a.mis).map(a=>MISC[a.mis].n),
    rootCauses: [...new Set(rep.weak.flatMap(c=>rootCauses(c)))].map(c=>`${CONCEPTS[c].n} (${pct(mastery(c))}%)`),
  };
  if (!AI) { rep.aiFeedback = fallbackFeedback(rep); if (R===rep && view==="report") render(); return; }
  try {
    rep.aiFeedback = "";
    await AI(`You are Curio, a warm, sharp maths coach for a Class 10 student in India. Write their personal feedback on this paper. Be specific: name concepts and patterns from the data. Don't just repeat the score.
Use exactly these four headings, each followed by 2–3 bullet points:
### What you nailed
### Blind spots you didn't know about
(use sure-but-wrong answers, lucky guesses and misconceptions to reveal hidden gaps)
### Why it's happening
(trace the root causes back to earlier-class foundations where the data shows it)
### Your next 3 moves
(concrete, small, doable today)
Under 170 words. Simple English, encouraging but honest. Plain markdown, no tables.
DATA: ${JSON.stringify(summary)}`, { modelTier:"default", onText: ({text}) => { rep.aiFeedback = text; const el=$("aifb"); if (el && R===rep) el.innerHTML = md(text); } });
  } catch(e){ rep.aiFeedback = fallbackFeedback(rep); }
  if (R===rep && view==="report") render();
}
function fallbackFeedback(rep){
  const good = Object.entries(rep.cs).filter(([c,v])=>v.c===v.n).map(([c])=>CONCEPTS[c].n);
  const sureWrong = rep.answers.filter(a=>a.conf==="sure"&&!a.ok).length;
  const roots = [...new Set(rep.weak.flatMap(c=>rootCauses(c)))].map(c=>CONCEPTS[c].n);
  const mis = [...new Set(rep.answers.filter(a=>a.mis).map(a=>MISC[a.mis].n))];
  return `### What you nailed\n- ${good.length?good.slice(0,3).join(", "):"You finished the paper. That's the first step!"}\n### Blind spots you didn't know about\n- ${sureWrong?`${sureWrong} answer(s) you were sure about were wrong. These are hidden gaps.`:"None of your confident answers were wrong. Nice self-awareness."}\n- ${rep.guesses?`You guessed ${rep.guesses} time(s). Revisit those concepts even if the guess landed.`:"You didn't mark any guesses."}\n### Why it's happening\n- ${mis.length?"Patterns spotted: "+mis.slice(0,3).join("; "):"No repeated misconception pattern yet."}\n- ${roots.length?"Root cause in earlier foundations: "+roots.slice(0,3).join(", "):"Your foundations look fine for these topics."}\n### Your next 3 moves\n- Take the Fix-it paper for ${rep.weak.slice(0,2).map(c=>CONCEPTS[c].n).join(" & ")||"your next level"}\n- Flip through 5 flashcards for your weakest topic\n- Come back tomorrow for your spaced review and keep the streak 🔥`;
}
function md(t){
  return esc(t).split("\n").map(l=>{
    l = l.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
    if (/^#{2,4}\s/.test(l)) return `<h4>${l.replace(/^#+\s/,"")}</h4>`;
    if (/^\s*[-*•]\s/.test(l)) return `<li>${l.replace(/^\s*[-*•]\s/,"")}</li>`;
    return l.trim()?`<p>${l}</p>`:"";
  }).join("").replace(/(<li>.*?<\/li>)+/g, m=>`<ul>${m}</ul>`);
}

/* ---------- builders for papers ---------- */
function startDiag(){
  startTest({ kind:"diag", title:"Foundation Check", key:"diag", exam:true, creditLevel:"found", queue: Q.filter(q=>q.l==="found") });
}
function startQuest(topic, level){
  const lbl = topic==="MULTI" ? "Multi-concept Challenge" : `${TOPICS[topic].n} · ${LEVEL_LABEL[level]}`;
  startTest({ kind:"quest", title:lbl, key:`${topic}-${level}`, topic, level, startLevel:level, creditLevel:topic==="MULTI"?"multi":level, total: topic==="MULTI"?5:8 });
}
async function startFix(concepts, label){
  concepts = concepts.slice(0,3);
  const key = "fix:"+[...concepts].sort().join(",");
  const recent = new Set((R?.answers||[]).map(a=>a.q.id));
  if (!PENDING_REC) logRec("fixit", concepts);
  let bank = Q.filter(q=>q.c.some(c=>concepts.includes(c)) && !recent.has(q.id) && q.l!=="hots");
  if (fixOn("adaptiveFix") && Math.min(...concepts.map(mastery))<0.35) { const easy=bank.filter(q=>q.l==="found"||q.l==="easy"); if (easy.length>=3) bank=easy; }
  bank.sort((a,b)=>["found","easy","medium","case","hard","multi"].indexOf(a.l)-["found","easy","medium","case","hard","multi"].indexOf(b.l));
  let queue = bank.slice(0,5);
  if (AI && queue.length<5) {
    toast("✨ Writing a fresh Fix-it paper just for you…");
    try { const gen = await genQuestions({concepts, level:"fix", n:5-queue.length, avoid:bank.map(q=>q.q)}); queue = queue.concat(gen); } catch(e){}
  }
  if (queue.length<3) queue = queue.concat(Q.filter(q=>q.c.some(c=>concepts.includes(c))).slice(0,5-queue.length));
  startTest({ kind:"fix", title:label||`Fix-it: ${concepts.map(c=>CONCEPTS[c].n).join(" + ")}`, key, concepts, level:"fix", creditLevel:"fix", queue: shuffle(queue).slice(0,5) });
}
function startReview(){
  // daily review spans every chapter: everything that's due, plus the weakest concept of each chapter
  const due = dueConcepts();
  const perTopic = TOPIC_LIST.map(t => [...TOPIC_CONCEPTS(t)].sort((a,b)=>effMastery(a)-effMastery(b))[0]);
  let concepts = [...new Set([...due, ...perTopic])].slice(0,8);
  if (fixOn("decayCoverage")) { const stale=ALLTOPIC.filter(c=>S.lastPrac?.[c] && now()-S.lastPrac[c]>10*864e5 && mastery(c)>=0.6).slice(0,2); concepts=[...new Set([...stale,...concepts])].slice(0,8); }
  logRec("daily_review", concepts);
  const R2 = rng(hashStr("review-"+dayStr()));
  let qs = [];
  for (const t of TOPIC_LIST){
    const cs = concepts.filter(c=>CONCEPTS[c].t===t).slice(0,2);
    for (const c of cs){ const g = genFor(c, mastery(c)<0.5?"easy":"medium", R2); if (g){ g.id=`RV-${c}-${dayStr()}`; qs.push(g); } }
    const b = Q.filter(q=>q.c.some(c=>CONCEPTS[c].t===t) && ["easy","medium"].includes(q.l)).sort((x,y)=>(S.seen[x.id]||0)-(S.seen[y.id]||0))[0];
    if (b) qs.push(b);
  }
  startTest({ kind:"review", title:"Daily review · all chapters", key:"review-"+dayStr(), concepts, level:"review", creditLevel:"review", mins:12, queue: shuffle(qs).slice(0, fixOn("lateNight") && isLate() ? 5 : 10) });
}


/* ---------- papers, revision questionnaires & self-rating ---------- */
function startPaper(topic, kind, k){
  const qs = buildPaper(topic, kind, k);
  startTest({ kind, paperKind:kind, paperNo:k, title:`${TOPICS[topic].n} · ${kind==="practice"?"Practice":"Test"} Paper ${k}`, key:`${topic}-${kind}-${k}`, topic, level:kind, creditLevel:kind,
    exam: kind==="test", mins: PAPER_MINS[kind], queue: qs });
}
function startRevision(concepts, qs, round=1){
  logRec("revision", concepts);
  if (!qs || !qs.length) qs = genRevision(concepts, 2);
  startTest({ kind:"revision", title:`Revision questionnaire${round>1?` · round ${round}`:""}: ${concepts.map(c=>CONCEPTS[c].n).join(" + ")}`, key:"rev:"+[...concepts].sort().join(",")+":"+round,
    concepts, round, level:"revision", creditLevel:"revision", mins: PAPER_MINS.revision, queue: shuffle(qs) });
}
function startRevisionFromReport(){ if (R?.revision) startRevision(R.revision.concepts, R.revision.qs, 1); }
function rateConcept(c, val){
  S.ratings[c] = {val, at:Date.now(), mastery:mastery(c)};
  if (val==="good") { srsUpdate(c, 1); S.fixed[c]=dayStr(); }
  save(); render();
}
async function morePractice(){
  const need = (R?.concepts||[]).filter(c=>S.ratings[c]?.val==="more");
  if (!need.length) return toast("Tap 'Need more practice' on at least one concept first.");
  const round = (R.round||1)+1;
  let qs = [];
  if (AI) {
    toast("✨ Writing new questions on "+need.map(c=>CONCEPTS[c].n).join(" + ")+"…");
    try { qs = await genQuestions({concepts:need, level:"fix", n:Math.min(6, need.length*3), avoid:(R.answers||[]).map(a=>a.q.q)}); } catch(e){ qs=[]; }
  }
  if (qs.length < need.length*2) qs = qs.concat(genRevision(need, 3, Date.now()).slice(0, need.length*3-qs.length));
  startRevision(need, qs, round);
}
