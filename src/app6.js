/* ===== Curio · notification centre, settings, and Kuri the mascot ===== */
const BELL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';
const GEAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
/* ---------- notifications ---------- */
function notifs(){
  const out=[], t=dayStr(), done=S.lastSheet===t, d=new Date(now());
  if (!done && S.streak>0 && streakAlive()) out.push({id:"streak-"+t, tone:"red", ico:"🔥", title:`Your ${S.streak}-day streak ends tonight`, body:"One sheet keeps it alive. A daily review takes about 10 minutes.", act:"Start review", fn:"startReview()"});
  else if (!done) out.push({id:"start-"+t, tone:"", ico:"👋", title:`${S.streak?"Restart":"Start"} your streak today`, body:"Solve any one sheet to get going.", act:"Daily review", fn:"startReview()"});
  else out.push({id:"done-"+t, tone:"green", ico:"✅", title:"Today's sheet is done", body:`Streak: ${S.streak} day${S.streak>1?"s":""}. See you tomorrow!`});
  const due=dueConcepts(); if (due.length) out.push({id:"due-"+t+"-"+due.length, tone:"blue", ico:"🧠", title:`${due.length} concept${due.length>1?"s are":" is"} due for review`, body:due.slice(0,3).map(c=>CONCEPTS[c].n).join(", "), act:"Review now", fn:"startReview()"});
  FOUND.filter(c=>mastery(c)<0.6 && !S.fixed[c]).slice(0,2).forEach(c=>out.push({id:"found-"+c, tone:"blue", ico:"🧱", title:`Foundation gap: ${CONCEPTS[c].n} (${pct(mastery(c))}%)`, body:`It's holding back ${ALLTOPIC.filter(x=>CONCEPTS[x].pre.includes(c)).length} Class 10 concepts. A short repair paper fixes it.`, act:"Repair", fn:`startFix(['${c}'],'Foundation repair: ${CONCEPTS[c].n.replace(/'/g,"")}')`}));
  const [h,m]=(S.remind||"18:00").split(":").map(Number);
  if (!done && (d.getHours()>h || (d.getHours()===h && d.getMinutes()>=m))) out.push({id:"remind-"+t, tone:"red", ico:"⏰", title:`It's past your study time (${S.remind})`, body:"Even five focused minutes count.", act:"Focus room", fn:"go('focus')"});
  mySessions().forEach(s=>out.push({id:"sess-"+s.id, tone:"brand", ico:"📅", title:`Class booked: ${(s.concepts||[s.concept]).map(c=>CONCEPTS[c]?.n).filter(Boolean).join(" + ")||s.title}`, body:`${new Date(s.when).toLocaleString("en-IN",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})} · ${s.mins} min · added by your teacher`}));
  const w=[...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b))[0];
  out.push({id:"weak-"+w+"-"+t, tone:"", ico:"🎯", title:`Weakest right now: ${CONCEPTS[w].n}`, body:`${pct(mastery(w))}% mastery. Read the lesson or try a 5-question warm-up.`, act:"Warm-up", fn:`startFix(['${w}'])`});
  const gone=S.notifGone||{}; return out.filter(n=>!gone[n.id]);
}
const unreadCount = () => notifs().filter(n=>!(S.notifRead||{})[n.id]).length;
function openNotifs(){ MODAL="notifs"; S.notifRead=S.notifRead||{}; render(); notifs().forEach(n=>S.notifRead[n.id]=1); save(); renderNav(); }
function dismissNotif(id){ S.notifGone=S.notifGone||{}; S.notifGone[id]=1; save(); render(); }
function notifSheet(){
  const list=notifs(), read=S.notifRead||{};
  return `<div class="row between"><h2>Notifications</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
    ${list.length?list.map(n=>`<div class="notif ${n.tone} ${read[n.id]?"":"new"}"><span class="nico">${n.ico}</span><div class="col" style="gap:4px;flex:1;min-width:0"><b>${esc(n.title)}</b><span class="small muted">${esc(n.body)}</span>
      ${n.act?`<button class="btn sm" style="align-self:flex-start;margin-top:4px" onclick="closeModal();REC_SOURCE='notification';${n.fn}">${esc(n.act)}</button>`:""}</div><button class="x" style="padding:2px 8px" onclick="dismissNotif('${n.id}')" aria-label="Dismiss">✕</button></div>`).join(""):`<p class="muted">You're all caught up ✨</p>`}`;
}
const bellBtn = (cls="") => { const n=unreadCount(); return `<button class="iconbtn ${cls}" onclick="openNotifs()" aria-label="Notifications${n?`, ${n} unread`:""}">${BELL}${n?`<span class="badge">${n}</span>`:""}</button>`; };
/* ---------- settings ---------- */
function settingsSheet(){
  return `<div class="row between"><h2>Settings</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
    <div class="row between"><label for="rem">Daily study reminder</label><input id="rem" type="time" value="${S.remind}" style="width:auto" onchange="S.remind=this.value;save();toast('Reminder set for '+this.value)"></div>
    <div class="row between"><label for="kon">Show Kuri (study buddy)</label><input id="kon" type="checkbox" style="width:auto" ${S.pikuOff?"":"checked"} onchange="S.pikuOff=!this.checked;save();render()"></div>
    <div class="row between"><span>Focus sound</span><button class="btn ghost sm" onclick="toggleAmbient()">${AMB.on?"Turn off":"Turn on"}</button></div>
    <hr style="border:none;border-top:1px solid var(--line);width:100%">
    <span class="eyebrow">Demo controls</span>
    <div class="row"><button class="btn ghost sm" onclick="S.dayOffset++;save();closeModal();toast('Moved to tomorrow (demo): spaced reviews are now due')">Skip to tomorrow</button>
    <button class="btn ghost sm" onclick="closeModal();loadDemo()">Load sample student</button>
    <button class="btn ghost sm" onclick="if(this.dataset.c){S=fresh();save();closeModal();go('onboard')}else{this.dataset.c=1;this.textContent='Tap again to erase everything'}">Reset</button></div>`;
}
/* ---------- Kuri: the curious jelly-cube ---------- */
const KURI_FACTS = [
  "Aryabhata worked out π ≈ 3.1416 back in 499 CE 🥧",
  "Brahmagupta wrote the rules for zero and negatives in 628 CE. Zero is an Indian original ⭐",
  "1729 is the Ramanujan number: 1³ + 12³ = 9³ + 10³ 🤯",
  "'Sine' comes from the Sanskrit 'jyā', a bowstring 🏹",
  "A googol is 1 followed by 100 zeros. Google is named after it 🔢",
  "In a room of 23 people there's a 50% chance two share a birthday 🎂",
  "Bees build hexagons because they hold the most honey for the least wax 🐝",
];
const KURI_JOKES = [
  "Why was 6 afraid of 7? Because 7 8 9 😂",
  "Parallel lines have so much in common… shame they'll never meet 💔",
  "Why did the obtuse angle go to the beach? It was over 90° 🏖️",
  "Quadratics are great at parties. They always find their roots 🌱",
  "I'd make a trig joke, but it's sin-cerely too cos-tly 😅",
];
let PK = {open:false, msg:null, shown:{}, timer:null, idleAt:Date.now(), sleepy:false, raf:0};
function kuriMood(){ if (PK.sleepy) return "sleepy"; const done=S.lastSheet===dayStr(); if (!done && S.streak>0 && streakAlive() && new Date(now()).getHours()>=17) return "worried"; if (done) return "cheer"; return "happy"; }
function pikuSay(kind){
  if (PK.chatOpen) return;
  let m;
  if (kind==="fact") m={text:rnd(KURI_FACTS)};
  else if (kind==="joke") m={text:rnd(KURI_JOKES)};
  else if (kind==="formula") { const t=rnd(TOPIC_LIST), f=rnd(FORMULAS[t]); m={text:`Formula of the moment (${TOPICS[t].n}): ${f[0]}: ${f[1]} ✨`, act:"See all", fn:`go('formulas',{t:'${t}'})`}; }
  else if (kind==="random") return pikuSay(rnd(["fact","joke","formula"]));
  else { const n=notifs()[0]; m = n ? {text:n.title+". "+n.body, act:n.act, fn:n.fn} : {text:"You're all caught up! Want a fun fact?", act:"Sure", fn:"pikuSay('fact')"}; }
  PK.msg=m; PK.open=true; updatePiku();
}
function kuriSVG(mood, alert){
  const eyes = mood==="sleepy" ? `<path d="M27 52 q6 5 12 0 M51 52 q6 5 12 0" stroke="#1a1a1a" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<g class="k-eyes"><ellipse cx="33" cy="51" rx="9" ry="10" fill="#fff"/><ellipse cx="57" cy="51" rx="9" ry="10" fill="#fff"/>
       <g class="k-pupils"><circle cx="34" cy="52" r="4.6" fill="#1a1a1a"/><circle cx="58" cy="52" r="4.6" fill="#1a1a1a"/><circle cx="35.6" cy="50" r="1.5" fill="#fff"/><circle cx="59.6" cy="50" r="1.5" fill="#fff"/></g></g>
       <g class="k-happy"><path d="M26 53 q7 -8 14 0 M50 53 q7 -8 14 0" stroke="#1a1a1a" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>`;
  const mouth = mood==="worried" ? `<path d="M39 68 q6 -5 12 0" stroke="#1a1a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    : mood==="sleepy" ? `<ellipse cx="45" cy="67" rx="3" ry="2.4" fill="#1a1a1a"/>`
    : mood==="cheer" ? `<path d="M37 64 q8 10 16 0 z" fill="#1a1a1a"/><path d="M41 68 q4 3 8 0" fill="#FF8FA3"/>`
    : `<path d="M39 65 q6 6 12 0" stroke="#1a1a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 90 100" width="76" height="84" aria-hidden="true">
    <ellipse class="k-shadow" cx="45" cy="95" rx="26" ry="4" fill="#000" opacity=".12"/>
    <path d="M45 26 C45 18 52 16 52 10" stroke="#2C7A6C" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="53" cy="7" r="7" fill="${alert?"#EF8A7C":"#2C7A6C"}"/><text x="53" y="10.6" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="10" fill="#fff">${alert?"!":"?"}</text>
    <rect x="12" y="26" width="66" height="62" rx="26" fill="#6CC4AE"/>
    <ellipse cx="30" cy="36" rx="10" ry="5" fill="#fff" opacity=".28" transform="rotate(-20 30 36)"/>
    <ellipse cx="20" cy="62" rx="5" ry="3.4" fill="#FF8FA3" opacity=".75"/><ellipse cx="70" cy="62" rx="5" ry="3.4" fill="#FF8FA3" opacity=".75"/>
    ${eyes}${mouth}
    ${mood==="sleepy"?`<text class="k-z" x="74" y="28" font-family="Inter,sans-serif" font-weight="700" font-size="12" fill="var(--muted)">z</text><text class="k-z k-z2" x="82" y="18" font-family="Inter,sans-serif" font-weight="700" font-size="9" fill="var(--muted)">z</text>`:""}
  </svg>`;
}
function updatePiku(){
  let el=$("piku"); if (!el){ el=document.createElement("div"); el.id="piku"; el.innerHTML=`<div id="pkb"></div><div id="pkc"></div><button class="kuri" id="pkk" onclick="kuriTap(this)" title="Ask Kuri"></button>`; document.body.appendChild(el); }
  const hide = ["admin","onboard","game","battle","sprint"].includes(view) || (view==="quiz" && !PK.chatOpen) || (view==="focus" && F.ph!=="idle") || S.pikuOff;
  el.hidden = hide; if (hide) return;
  if (PK.chatOpen) PK.open=false;
  const mood=kuriMood(), alert=unreadCount()>0;
  $("pkb").innerHTML = PK.open&&PK.msg ? `<div class="pk-bubble" role="status"><button class="pk-x" onclick="PK.open=false;updatePiku()" aria-label="Close">✕</button><span class="eyebrow" style="color:var(--brand)">Kuri</span><p>${esc(PK.msg.text)}</p>
    <div class="row" style="gap:6px">${PK.msg.act?`<button class="btn sm" onclick="PK.open=false;updatePiku();REC_SOURCE='kuri';${PK.msg.fn}">${esc(PK.msg.act)}</button>`:""}<button class="btn ghost sm" onclick="pikuSay('random')">🎲 Another</button><button class="btn ghost sm" onclick="openChat()">💬 Ask Kuri</button></div></div>` : "";
  const sig = PK.chatOpen ? PK.chat.length+"|"+(PK.thinking?1:0) : "";
  if ($("pkc").dataset.sig !== sig) {
    const inp=$("kchatin"), keep=inp?inp.value:"", hadFocus=document.activeElement===inp, fresh=!$("pkc").dataset.sig;
    $("pkc").innerHTML = PK.chatOpen ? chatHTML() : ""; $("pkc").dataset.sig = sig;
    const k=$("kchat"); if (k && !fresh) k.style.animation="none";
    const ni=$("kchatin"); if (ni){ ni.value=keep; if (hadFocus) ni.focus(); }
    const kb=$("kchatb"); if (kb) kb.scrollTop=kb.scrollHeight;
  }
  const kk=$("pkk"), key=mood+"|"+alert;
  kk.className = "kuri "+mood; kk.setAttribute("aria-label", (PK.chatOpen?"Close chat with Kuri":"Chat with Kuri, your Curio guide")+(alert?" (has news)":""));
  if (kk.dataset.key!==key){ kk.innerHTML=kuriSVG(mood, alert); kk.dataset.key=key; }
}
function kuriTap(b){ PK.sleepy=false; PK.idleAt=Date.now(); b.classList.remove("squish"); void b.offsetWidth; b.classList.add("squish"); setTimeout(()=>b.classList.remove("squish"),460); setTimeout(()=>{ PK.chatOpen ? closeChat() : openChat(); }, 200); }
function kuriLook(e){
  PK.idleAt=Date.now(); if (PK.sleepy){ PK.sleepy=false; updatePiku(); }
  if (PK.raf) return; PK.raf=requestAnimationFrame(()=>{ PK.raf=0;
    const k=document.querySelector("#piku .kuri"); const p=document.querySelector("#piku .k-pupils"); if (!k||!p) return;
    const r=k.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height*0.55, dx=e.clientX-cx, dy=e.clientY-cy, d=Math.hypot(dx,dy)||1, m=Math.min(3.6, d/40);
    p.setAttribute("transform", `translate(${(dx/d*m).toFixed(2)} ${(dy/d*m).toFixed(2)})`); });
}
window.addEventListener("pointermove", kuriLook, {passive:true});
setInterval(()=>{ if (!PK.sleepy && !PK.open && Date.now()-PK.idleAt>45000 && !document.hidden){ PK.sleepy=true; updatePiku(); } }, 5000);
function pikuOnView(){
  const d=dayStr();
  if (view==="home" && !PK.shown[d] && unreadCount()) { PK.shown[d]=1; setTimeout(()=>{ if (view==="home") { pikuSay("nudge"); const m=PK.msg; setTimeout(()=>{ if (PK.msg===m){ PK.open=false; updatePiku(); } }, 12000); } }, 1400); }
  clearTimeout(PK.timer); PK.timer=setTimeout(()=>{ if (!PK.open && !["quiz","admin"].includes(view) && !document.hidden) { pikuSay(rnd(["fact","joke","formula"])); setTimeout(()=>{ PK.open=false; updatePiku(); }, 12000); } }, 180000);
}
/* ---------- Kuri as a guide: chat about the platform ---------- */
const PAGE_HELP = {
  home:"Home shows your greeting, Daily review and Practise weakest buttons, the chapter to continue, and today's 3-task checklist.",
  learn:"Learn lists every chapter of the subject, plus Foundation repair papers and the Multi-concept challenge. Tap a chapter to open its lesson.",
  lesson:"This lesson page explains the chapter part by part: key idea, a worked example (drag the slider to reveal steps), common mistakes and Physics Wallah videos. You can save 🔖 or share 📤 it, and 'Go to practice sheets' takes you to papers.",
  topic:"This chapter page has 4 tabs: Papers (5 practice + 5 test papers), By difficulty (Easy to HOTS), Concepts (practise one concept) and Formulas & flashcards.",
  formulas:"This is the chapter's formula sheet. Use 'Read aloud' to listen, or 'Test yourself' to jump to flashcards.",
  cards:"Flashcards: tap a card to flip it, then choose 'Got it' or 'Still learning'. Flipping 5 cards ticks today's checklist.",
  play:"Play has maths games (Root Catcher, Error Detective, Trig Memory Match, Line Meet, Shadow Height), Class Battle with friends and a 30-second Mental Maths Sprint. Every game updates your mastery.",
  game:"You're in a game. Your score is at the top. When it ends you'll see your results and any misconception patterns Curio noticed.",
  battle:"Class Battle: share the room code with friends, then start. 15 seconds per question, and the fastest correct answer scores the most.",
  sprint:"Mental Maths Sprint: answer as many quick questions as you can in 30 seconds.",
  focus:"Focus room: a 25-minute Pomodoro with a 5-minute break. Switching tabs pauses the timer. You can also start a Google Meet to study with friends.",
  plan:"Plan shows your yearly activity timeline, recent sheets, this week's schedule and the month-by-month plan until boards.",
  lab:"AI Lab has three tabs: Engine audit (an agent that checks whether Curio's study recommendations actually work), Desk QA (turns a raw doubt-desk recording into a scorecard), and How we built it (the case study).",
  rewards:"Rewards: your ⚡ bolts wallet (1,000 ⚡ = ₹10), swap 🪙 coins into bolts, and a coupon shop (Crossword, Timezone, stationery, treats). Redeem a coupon and scratch the card to reveal your code.",
  saved:"Saved lists the topics and papers you've bookmarked, so you can jump straight back in.",
  report:"This is your report: score, concept-by-concept mastery, the questions you missed and where the understanding broke, plus a revision questionnaire made just for you.",
  quiz:"You're in a paper. Use the question boxes on the right to jump to any question: blue is current, green is answered, red is skipped or marked. Press Submit paper when you're done.",
};
const GUIDE_TEXT = `Curio is a learning website for Class 10 Maths (CBSE). Menu (left sidebar on desktop, bottom bar on phones): Home, Learn, Play, Focus, Plan, Saved, Rewards, AI Lab (Engine audit, Desk QA, How we built it). Top-left bell = notifications (streak alerts, reviews due, foundation gaps, teacher classes). Bottom of sidebar: streak 🔥, coins 🪙 (bonus for passing papers 7/10+, games; 1 coin = 10 bolts), bolts ⚡ (+10 per correct answer, +2 per flashcard; 1,000 ⚡ = ₹10, spend on coupons like Crossword books or Timezone arcade on the Rewards page), one light/dark mode button, settings ⚙️ (reminder time, show Kuri, focus sound, demo controls), Teacher login.
Learn → chapter → lesson page (notes, worked examples with a step slider, common mistakes, Physics Wallah YouTube videos, bookmark, share) → 'Go to practice sheets' → chapter page with tabs: Papers (5 practice papers: answer shown after each question; 5 test papers: exam mode, unlock after scoring 7/10 on the matching practice paper), By difficulty (Easy, Medium, Hard, HOTS, Case-based; 5 quick correct answers raise the level), Concepts (practise a single concept), Formulas & flashcards.
Papers are timed (practice 15 min, test 20 min). A question palette on the right lets you jump to any question: blue current, green answered, red skipped or marked for review. 'Hear it' explains the question in Hindi. Sure/Unsure/Guessing tags and 'Show your thinking' help Curio detect misconceptions.
After a paper: a report with the missed questions, where the knowledge broke, root causes, an AI personal feedback, and an instant revision questionnaire; after revision you rate each concept 'I'm good at it' or 'Need more practice', which generates more questions.
Credits: earned only when you score 7/10 or more on a paper (once per paper). Streak: solve at least one sheet a day. Daily review (Home) mixes due concepts from every chapter (spaced repetition). 'Practise weakest' lets you pick one chapter or all chapters.
Play: Root Catcher, Error Detective, Trig Memory Match, Line Meet, Shadow Height, Class Battle, Mental Maths Sprint (30 s). Focus: 25-min Pomodoro, tab switching pauses the timer, Google Meet button. Plan: activity timeline (GitHub-style), recent sheets, weekly and yearly plan. Saved: bookmarked topics and papers.`;
const NAVS = {lab:"AI Lab", rewards:"Rewards", home:"Home", learn:"Learn", play:"Play", focus:"Focus room", plan:"Plan", saved:"Saved", lesson:"the lesson", topic:"the chapter page", admin:"Teacher login"};
function localAnswer(q){
  const t=q.toLowerCase(), ct=continueTopic(), w=[...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b))[0];
  const has=(...k)=>k.some(x=>t.includes(x));
  if (has("this page","where am i","what is here","what's here","what can i do here","help here")) return {text:PAGE_HELP[view]||"This is part of Curio."};
  if (has("hi","hello","hey","namaste") && t.length<12) return {text:`${greet()}, ${S.name}! I'm Kuri. Ask me where anything is, or what to do next.`};
  if (has("what should","next","recommend","suggest","weak","improve")) return {text:`Your weakest concept right now is ${CONCEPTS[w].n} (${pct(mastery(w))}%). Read its lesson part, then try a short warm-up sheet.`, nav:{label:"Start a warm-up", fn:`startFix(['${w}'])`}};
  if (has("paper","test","exam","mock")) return {text:"Papers live inside each chapter: Learn → pick a chapter → Go to practice sheets → Papers tab. There are 5 practice papers and 5 test papers per chapter. Tests unlock when you score 7/10 on the matching practice paper.", nav:{label:`Open ${TOPICS[ct].n} papers`, fn:`go('topic',{t:'${ct}'})`}};
  if (has("palette","mark","submit","jump","skip")) return {text:PAGE_HELP.quiz};
  if (has("formula","flashcard","cheat","revise","revision sheet")) return {text:"Formula sheets and flashcards are inside each chapter, in the 'Formulas & flashcards' tab.", nav:{label:"Open formulas", fn:`go('topic',{t:'${ct}',tab:'revise'})`}};
  if (has("lesson","video","youtube","explain","notes","physics wallah","pw")) return {text:"Every chapter opens with a lesson: notes, worked examples, common mistakes and Physics Wallah videos.", nav:{label:`Open the ${TOPICS[ct].n} lesson`, fn:`go('lesson',{t:'${ct}'})`}};
  if (has("game","play","fun","battle","sprint")) return {text:PAGE_HELP.play, nav:{label:"Go to Play", fn:"go('play')"}};
  if (has("credit","coin","xp","point","reward","bolt","lightning","coupon","voucher","redeem")) return {text:"⚡ Bolts: +10 for every correct answer, +2 per flashcard, plus game points. 1,000 ⚡ = ₹10, and you spend them on coupons (Crossword, Timezone and more) on the Rewards page. 🪙 Coins are a bonus for passing papers (7/10+) and winning games, and you can swap 1 🪙 for 10 ⚡.", nav:{label:"Open Rewards", fn:"go('rewards')"}};
  if (has("streak","daily","goal")) return {text:`Solve at least one sheet a day to keep your streak. You're on ${S.streak} day${S.streak===1?"":"s"}. Today's checklist on Home shows your 3 small goals.`, nav:{label:"Daily review", fn:"startReview()"}};
  if (has("review","spaced","forget")) return {text:"Daily review (on Home) mixes concepts that are due from every chapter. Curio brings each concept back after 1, 2, 4, 7 and 15 days so you don't forget it.", nav:{label:"Start daily review", fn:"startReview()"}};
  if (has("focus","pomodoro","timer","concentrat","distract")) return {text:PAGE_HELP.focus, nav:{label:"Open Focus room", fn:"go('focus')"}};
  if (has("plan","progress","timeline","activity","schedule","calendar")) return {text:PAGE_HELP.plan, nav:{label:"Open Plan", fn:"go('plan')"}};
  if (has("bookmark","save","saved","share")) return {text:"Tap 🔖 on a lesson or any paper to save it. Saved items appear on the Saved page. Use 📤 Share on a lesson to send it to a friend.", nav:{label:"Open Saved", fn:"go('saved')"}};
  if (has("notification","bell","alert","remind")) return {text:"The bell at the top shows your alerts: streak, reviews due, foundation gaps, study-time reminders and classes your teacher booked. Set your reminder time in Settings ⚙️.", nav:{label:"Open notifications", fn:"openNotifs()"}};
  if (has("hindi","hear","audio","listen")) return {text:"In any paper, tap 🔊 Hear it to hear the question explained in simple Hindi."};
  if (has("dark","light","theme","mode")) return {text:"Use the sun/moon button at the bottom of the sidebar (top bar on phones) to switch between light and dark mode."};
  if (has("teacher","admin","class dashboard")) return {text:"Teachers log in from 'Teacher login' at the bottom of the sidebar to see class gaps, misconception groups and to book doubt classes.", nav:{label:"Teacher login", fn:"go('admin')"}};
  if (has("foundation","basics","repair")) return {text:"Foundation repair papers are on the Learn page. They fix earlier-class gaps that hold back Class 10 topics.", nav:{label:"Open Learn", fn:"go('learn')"}};
  return {text:"I can guide you around Curio. Try asking: 'What's on this page?', 'Where are the papers?', 'What should I do next?' or 'How do credits work?'"};
}
PK.chat = PK.chat || [];
function openChat(){ PK.chatOpen=true; PK.open=false; if (!PK.chat.length) PK.chat.push({who:"kuri", text:`${greet()}, ${S.name}! 👋 I'm Kuri, your Curio guide. Ask me anything about this website: where things are, how papers work, or what to do next.`}); updatePiku(); setTimeout(()=>$("kchatin")?.focus(),50); }
function closeChat(){ PK.chatOpen=false; updatePiku(); }
async function askKuri(text){
  text=(text||"").trim(); if (!text) return;
  PK.chat.push({who:"me", text}); PK.thinking=true; updatePiku();
  let ans=null;
  if (AI) {
    try {
      const w=[...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b))[0];
      const out = await AI.json(`You are Kuri, the friendly guide inside the Curio learning website. Answer the student's question about using the website in 1–3 short sentences (simple English, warm, a little playful, at most one emoji). Only describe features that exist in the guide below. If a page would help, choose it.
GUIDE: ${GUIDE_TEXT}
CURRENT PAGE: ${view} (${PAGE_HELP[view]||""})
STUDENT: ${S.name}, streak ${S.streak}, credits ${S.credits}, weakest concept ${CONCEPTS[w].n} ${pct(mastery(w))}%, ${dueConcepts().length} concepts due for review, local time ${new Date(now()).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}.
QUESTION: ${text}
Return ONLY JSON: {"reply": string, "page": one of "home","learn","lesson","topic","play","focus","plan","saved","rewards","lab","none"}`, {modelTier:"quick"});
      if (out && out.reply) { const ct=continueTopic(); const pg=out.page; ans={text:out.reply}; if (pg && pg!=="none" && pg!==view) ans.nav={label:`Take me to ${NAVS[pg]||pg}`, fn: (pg==="lesson"||pg==="topic") ? `go('${pg}',{t:'${ct}'})` : `go('${pg}')`}; }
    } catch(e){ ans=null; }
  }
  if (!ans) ans=localAnswer(text);
  PK.thinking=false; PK.chat.push({who:"kuri", ...ans}); updatePiku();
}
function chatHTML(){
  const chips=["What's on this page?","What should I do next?","Where are the papers?","How do credits work?"];
  return `<div class="kchat" id="kchat" role="dialog" aria-label="Chat with Kuri"><div class="row between kchat-h"><div class="row" style="gap:8px"><span style="font-size:1.2rem">🤖</span><div class="col" style="gap:0"><b>Kuri</b><span class="tiny muted">Your Curio guide${AI?" · AI":""}</span></div></div><button class="x" onclick="closeChat()" aria-label="Close chat">✕</button></div>
    <div class="kchat-b" id="kchatb">${PK.chat.map((m,i)=>`<div class="kmsg w-${m.who}">${esc(m.text)}${m.nav&&i===PK.chat.length-1?`<button class="btn sm" style="margin-top:8px" onclick="closeChat();REC_SOURCE='kuri';${m.nav.fn}">${esc(m.nav.label)} →</button>`:""}</div>`).join("")}${PK.thinking?`<div class="kmsg w-kuri"><span class="loader"></span></div>`:""}</div>
    <div class="kchips">${chips.map(c=>`<button onclick="askKuri('${c.replace(/'/g,"\\'")}')">${c}</button>`).join("")}</div>
    <form class="row kchat-f" onsubmit="event.preventDefault();const v=$('kchatin').value;$('kchatin').value='';askKuri(v)"><input id="kchatin" placeholder="Ask Kuri anything about Curio…" autocomplete="off"><button class="btn sm" aria-label="Send">➤</button></form></div>`;
}
