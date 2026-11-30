/* ===== Curio · interactive pieces: odometer, drag-to-reveal story, step scrubber, carousel, hover-peek, loader, ambient pill, wordmark footer ===== */
const ICON = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/></svg>',
  revise:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="14" height="15" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  focus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
  plan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  lab:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/></svg>',
  gift:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/></svg>',
  saved:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
};
/* ---------- odometer digits ---------- */
const ODO = {};
function odo(key, n){
  n = Math.max(0, Math.round(n||0)); const s=String(n), prev=ODO[key]; ODO[key]=n;
  const p = (prev==null ? "0".repeat(s.length) : String(prev)).padStart(s.length,"0").slice(-s.length);
  return `<span class="odo" aria-label="${n}">${[...s].map((d,i)=>`<span class="odc"><span class="odr" data-to="${d}" style="transform:translateY(-${(+p[i]||0)*10}%)">${"0123456789".split("").map(x=>`<span>${x}</span>`).join("")}</span></span>`).join("")}</span>`;
}
function postRender(){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    document.querySelectorAll(".odr[data-to]").forEach(el=>{ el.style.transform=`translateY(-${el.dataset.to*10}%)`; el.removeAttribute("data-to"); });
  }));
  const st=$("story"); if (st && !st.dataset.done){ st.dataset.done=1; autoStory(); }
}
/* ---------- drag-to-reveal story (home) ---------- */
let STORY_PLAYED = false;
function storyTokens(){
  const w=[...ALLTOPIC].sort((a,b)=>mastery(a)-mastery(b))[0], due=dueConcepts().length, done=S.lastSheet===dayStr();
  const parts = [`Hey ${S.name},`, ["👋"], `you're on a <b>${S.streak}-day</b> streak`, ["🔥"], `with <b>${S.credits}</b> credits`, ["🪙"],
    due ? `and <b>${due}</b> concept${due>1?"s are":" is"} due for review` : "and nothing is due for review", ["🧠"],
    `· your weakest spot is <b>${esc(CONCEPTS[w].n)}</b> at ${pct(mastery(w))}%`, ["🎯"],
    done ? "· today's sheet is already done." : "· ten focused minutes could fix that.", [done?"✅":"⏱️"], done ? "Keep the streak alive tomorrow." : "Ready?"];
  const out=[]; for (const p of parts){ if (Array.isArray(p)) out.push({ico:p[0]}); else p.split(/ (?![^<]*>)/).forEach(t=>out.push({t})); }
  return out;
}
function storyHTML(){
  const toks=storyTokens(), n=toks.length;
  return `<div class="col" style="gap:18px"><div class="story" id="story" data-n="${n}">${toks.map((k,i)=>k.ico?`<span class="w ico on" data-i="${i}">${k.ico}</span>`:`<span class="w on" data-i="${i}">${k.t}</span>`).join(" ")}</div>
    <div class="row" style="gap:14px;flex-wrap:nowrap"><span class="eyebrow" style="flex:none">Drag</span><input type="range" class="scrub" id="storyscrub" min="0" max="${n}" value="${n}" aria-label="Reveal your daily summary" oninput="setStory(+this.value)"><span class="eyebrow" style="flex:none" id="storypct">100%</span></div></div>`;
}
function setStory(k){
  const st=$("story"); if (!st) return; const n=+st.dataset.n;
  st.querySelectorAll(".w").forEach(el=>el.classList.toggle("on", +el.dataset.i < k));
  const sc=$("storyscrub"); if (sc){ sc.value=k; sc.style.setProperty("--p", (k/n*100)+"%"); }
  const sp=$("storypct"); if (sp) sp.textContent = Math.round(k/n*100)+"%";
}
function autoStory(){
  if (STORY_PLAYED || matchMedia("(prefers-reduced-motion: reduce)").matches) return; STORY_PLAYED=true;
  const st=$("story"); const n=+st.dataset.n, t0=performance.now(), dur=2200;
  setStory(0);
  (function step(t){ const p=Math.min(1,(t-t0)/dur); setStory(Math.round(n*(1-Math.pow(1-p,2)))); if (p<1 && $("story")) requestAnimationFrame(step); })(t0);
}
/* ---------- step scrubber (lesson worked examples) ---------- */
function stepScrub(el){
  const box=el.closest(".steps"), k=+el.value, n=+el.max;
  box.querySelectorAll(".st").forEach((li,i)=>li.classList.toggle("on", i<k));
  el.style.setProperty("--p", (k/n*100)+"%");
  const lab=box.querySelector(".steplab"); if (lab) lab.textContent = k>=n ? "All steps shown ✓" : `Step ${k} of ${n} · drag to reveal the next one`;
}
/* ---------- chapter carousel (home) ---------- */
function carouselHTML(){
  return `<div class="col" style="gap:12px"><div class="row between"><div class="col" style="gap:2px"><span class="eyebrow">Your chapters</span><h2>Pick up where you left off</h2></div>
    <div class="carnav"><button aria-label="Scroll left" onclick="$('car').scrollBy({left:-340,behavior:'smooth'})">←</button><button aria-label="Scroll right" onclick="$('car').scrollBy({left:340,behavior:'smooth'})">→</button></div></div>
    <div class="carousel" id="car">${TOPIC_LIST.map(t=>{const m=topicMastery(t);return `<button class="ccard" onclick="go('lesson',{t:'${t}'})">
      <div class="top"><div class="bg" style="background:var(--t${t})"></div><span class="bigno" style="color:var(--t${t}i)">${String(TOPICS[t].ch).padStart(2,"0")}</span>
        <span class="ring" style="--p:${pct(m)};--c:var(--t${t}i)"><b>${pct(m)}%</b></span></div>
      <div class="band"><div class="meta"><span>NCERT Ch ${TOPICS[t].ch}</span><span>${papersDone(t,"practice")}/5 papers</span><span>${masteryLabel(m)}</span></div>
        <div class="ttl"><span>${TOPICS[t].n}</span><span class="arr">↗</span></div></div></button>`}).join("")}</div></div>`;
}
/* ---------- hover-peek concept list (revise) ---------- */
function peekHTML(){
  const rows = TOPIC_LIST.flatMap(t=>LESSONS[t].sections.map(s=>({t, c:s.c, f:s.formula})));
  return `<div class="col" style="gap:8px"><span class="eyebrow">Hover a concept to peek at its key idea · click to open the formula sheet</span>
    <div class="peek" onmousemove="peekMove(event)" onmouseleave="peekHide()">${rows.map((r,i)=>`<button class="peek-row" onmouseenter="peekShow(${i})" onfocus="peekShow(${i})" onblur="peekHide()" onclick="go('formulas',{t:'${r.t}'})"><span class="pn">${esc(CONCEPTS[r.c].n)}</span><span class="pm">Ch ${TOPICS[r.t].ch} · ${pct(mastery(r.c))}%</span></button>`).join("")}</div></div>`;
}
let PEEK_ROWS = null;
function peekShow(i){
  PEEK_ROWS = PEEK_ROWS || TOPIC_LIST.flatMap(t=>LESSONS[t].sections.map(s=>({t, c:s.c, f:s.formula})));
  const r=PEEK_ROWS[i]; let el=$("peekcard"); if (!el){ el=document.createElement("div"); el.id="peekcard"; el.className="peekcard"; document.body.appendChild(el); }
  el.innerHTML = `<span class="eyebrow">Ch ${TOPICS[r.t].ch} · ${esc(TOPICS[r.t].n)}</span><b style="font-family:var(--display)">${esc(CONCEPTS[r.c].n)}</b><span class="f">${esc(r.f)}</span><span class="tiny" style="opacity:.7">Your mastery: ${pct(mastery(r.c))}%</span>`;
  el.style.opacity=1; el.hidden=false;
}
function peekMove(e){ const el=$("peekcard"); if (el){ el.style.left=e.clientX+"px"; el.style.top=e.clientY+"px"; el.style.transform=`translate(-50%,-115%) rotate(${-7+(e.clientX/innerWidth)*6}deg)`; } }
function peekHide(){ const el=$("peekcard"); if (el) el.style.opacity=0; }
/* ---------- loader: glyph fills while the counter rolls to 100 ---------- */
function runLoader(){
  let seen=false; try{ seen=sessionStorage.getItem("curio.loaded")==="1"; sessionStorage.setItem("curio.loaded","1"); }catch(e){}
  if (seen || isAdminPath() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el=document.createElement("div"); el.className="loader-x"; el.setAttribute("aria-hidden","true");
  el.innerHTML=`<div class="glyph">?<span class="fill">?</span></div><div class="count">0</div><div class="hint">Loading your maths · tap to skip</div>`;
  document.body.appendChild(el);
  const fill=el.querySelector(".fill"), cnt=el.querySelector(".count"), t0=performance.now(), dur=1600;
  let done=false; const end=()=>{ if (done) return; done=true; el.style.opacity=0; setTimeout(()=>el.remove(),500); };
  el.addEventListener("click", end);
  (function step(t){ if (done) return; const p=Math.min(1,(t-t0)/dur), e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2, v=Math.round(e*100);
    fill.style.clipPath=`inset(${100-v}% 0 0 0)`; cnt.textContent=v; if (p<1) requestAnimationFrame(step); else setTimeout(end,250); })(t0);
}
/* ---------- side pill: theme + ambient focus sound ---------- */
let AMB = {ctx:null, gain:null, on:false};
function toggleAmbient(){
  try {
    if (!AMB.ctx){ const C=window.AudioContext||window.webkitAudioContext; AMB.ctx=new C(); const ctx=AMB.ctx, len=ctx.sampleRate*3, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0); let last=0;
      for (let i=0;i<len;i++){ const w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.2; }
      const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true; const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=900; AMB.gain=ctx.createGain(); AMB.gain.gain.value=0; src.connect(lp).connect(AMB.gain).connect(ctx.destination); src.start(); }
    AMB.on=!AMB.on; AMB.ctx.resume(); const g=AMB.gain.gain, t=AMB.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(AMB.on?0.16:0, t+0.8);
    toast(AMB.on?"🌧️ Calm focus sound on":"Focus sound off");
  } catch(e){ toast("Sound isn't available in this browser."); }
  renderSidePill();
}
function renderSidePill(){
  let el=$("sidepill"); if (!el){ el=document.createElement("div"); el.id="sidepill"; el.className="sidepill"; document.body.appendChild(el); }
  el.hidden = ["admin","onboard"].includes(view);
  el.innerHTML = `<button onclick="toggleTheme()" aria-label="Switch to ${isDark()?"light":"dark"} theme" title="Theme">${isDark()?ICON.sun:ICON.moon}</button>
    <button onclick="toggleAmbient()" aria-label="${AMB.on?"Turn off":"Turn on"} calm focus sound" title="Focus sound"><span class="eq ${AMB.on?"on":""}"><i></i><i></i><i></i><i></i></span></button>`;
}
/* ---------- giant wordmark footer ---------- */
function bigFooter(){
  return `<footer class="bigfoot"><div class="links">
    <div><span class="eyebrow">Study</span><button onclick="go('learn')">Learn</button><button onclick="go('revise')">Revise</button><button onclick="go('plan')">My plan</button></div>
    <div><span class="eyebrow">Together</span><button onclick="go('play')">Class battle</button><button onclick="go('focus')">Focus room</button><button onclick="go('saved')">Saved</button></div>
    <div><span class="eyebrow">For schools</span><button onclick="go('admin')">Teacher login</button><span class="small muted">${SUBJECTS[CUR_SUBJECT].grade} · CBSE</span></div>
    <div><span class="eyebrow">Today</span><span class="small muted">${new Date(now()).toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}</span><span class="small muted">© 2026 Curio</span></div></div>
    <div class="word" aria-hidden="true">curio<span>.</span></div></footer>`;
}
