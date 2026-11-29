/* ===== demo data & confetti ===== */
function loadDemo(){
  S = fresh(); S.name = S.name||"Ananya"; S.onboarded=true; S.diagDone=true; S.band="mid";
  const m = {f_int:.82,f_alg:.74,f_eq:.7,f_exp:.42,f_fact:.55,f_ratio:.8,f_ang:.85,f_tri:.66,le_form:.62,le_sub:.78,le_elim:.81,le_cons:.48,qe_std:.7,qe_fact:.58,qe_form:.34,qe_disc:.3,qe_word:.41,tr_sim:.64,tr_bpt:.59,tr_area:.37,tr_pyth:.72,tg_ratio:.61,tg_std:.52,tg_ident:.28,tg_hd:.33};
  S.mastery = m; S.unlocked = {LE:["easy","medium","hard"],QE:["easy","medium"],TR:["easy","medium"],TG:["easy"]};
  S.best = {"diag":6,"LE-easy":9,"LE-medium":8,"QE-easy":7,"TR-easy":8}; S.credits=85; S.xp=1240; S.streak=4; S.lastSheet=addDays(-1);
  S.misc = {m_formula:3,m_root_pos:2,m_area_ratio:2,m_trig_linear:1,m_sign:1}; S.guessTotal=5;
  S.srs = {qe_form:{box:1,due:dayStr()},tr_area:{box:1,due:dayStr()},le_elim:{box:3,due:addDays(3)},tg_std:{box:2,due:addDays(1)}};
  S.history = [{title:"Quadratic Equations · Easy",score:7,at:Date.now()-864e5},{title:"Linear Equations · Medium",score:8,at:Date.now()-2*864e5},{title:"Foundation Check",score:6,at:Date.now()-5*864e5}];
  S.calib = {found:{n:13,c:8,ai:0,aic:0},easy:{n:24,c:20,ai:4,aic:3},medium:{n:16,c:10,ai:5,aic:3}};
  { const r=mulberry(99); S.activity={}; for (let i=420;i>=0;i--){ const d=dayStr(now()-i*864e5), wd=new Date(now()-i*864e5).getDay(); const p = i<5?1 : (wd===0?0.25:0.72) * (i>300?0.5:1); if (r()<p) S.activity[d]=1+Math.floor(r()*(i<60?22:14)); } }
  S.bookmarks={topics:[{id:"QE",title:"Quadratic Equations",at:Date.now()}],papers:[{id:"TG-practice-1",title:"Trigonometry · Practice Paper 1",t:"TG",kind:"practice",k:1,at:Date.now()}]};
  save(); go("home"); toast("Loaded sample student: Ananya (a mid performer). Everything is clickable.");
}
function confetti(){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c=$("confetti"), x=c.getContext("2d"); c.width=innerWidth; c.height=innerHeight;
  const cols=["#3D5AFE","#FFC23D","#FF6B5B","#14B981","#8B5CF6"];
  const ps=Array.from({length:120},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*14,vy:Math.random()*-12-4,s:4+Math.random()*6,c:rnd(cols),r:Math.random()*6}));
  let f=0; (function step(){ x.clearRect(0,0,c.width,c.height); ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.4;p.r+=0.1;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.6);x.restore();}); if(++f<110) requestAnimationFrame(step); else x.clearRect(0,0,c.width,c.height); })();
}

/* ===== boot ===== */
(() => {
  if (isAdminPath()) { view="admin"; render(); return; }
  { const h0=location.hash.slice(1); if (["audit","build","qa"].includes(h0) || /\/(audit|build|qa)\/?$/.test(location.pathname)) { const p0=h0+location.pathname; view = /build/.test(p0) ? "build" : /qa/.test(p0) ? "qa" : "audit"; render(); return; } }
  const h=location.hash.slice(1), r=parseHash(h);
  if (S.onboarded && h && h!=="home" && !["quiz","report"].includes(r.v)) {
    try { history.replaceState(null,"","#home"); } catch(e){}
    view=r.v; P=r.p; ignoreHash=h; try { location.hash=h; } catch(e){}
  } else if (S.onboarded) { try { history.replaceState(null,"","#home"); } catch(e){} view="home"; }
  render();
})();
