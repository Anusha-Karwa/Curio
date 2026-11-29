/* ===== Curio · Rewards: spend ⚡ bolts on coupons (1,000 ⚡ = ₹10) ===== */
const BOLT_RATE = 100;           // ⚡ per ₹1
const COIN_TO_BOLTS = 10;        // 1 🪙 = 10 ⚡
const COUPONS = [
  {id:"cw10",  brand:"Crossword", what:"Books & stationery voucher", rs:10,  e:"📚", tint:"var(--sky-soft)",   ink:"var(--sky)"},
  {id:"tz25",  brand:"Timezone",  what:"Arcade game credits",        rs:25,  e:"🕹️", tint:"var(--violet-soft)",ink:"var(--violet)"},
  {id:"cw50",  brand:"Crossword", what:"Books & stationery voucher", rs:50,  e:"📖", tint:"var(--mint-soft)",  ink:"var(--mint-deep)"},
  {id:"tz100", brand:"Timezone",  what:"Arcade power card",          rs:100, e:"🎮", tint:"var(--coral-soft)", ink:"var(--coral-deep)"},
  {id:"st10",  brand:"Stationery",what:"Pens, highlighters & sticky notes", rs:10, e:"✏️", tint:"var(--sun-soft)", ink:"var(--sun-deep)"},
  {id:"tr20",  brand:"Treat",     what:"Ice-cream or snack treat",   rs:20,  e:"🍦", tint:"var(--brand-soft)", ink:"var(--brand-deep)"},
];
const boltCost = c => c.rs*BOLT_RATE;
const bolts = () => Math.max(0, (S.xp||0) + (S.coinBolts||0) - (S.boltsSpent||0));
let RW = {pending:null, revealed:false};
function swapCoins(n){
  n = Math.min(n, S.credits); if (n<=0) return toast("You don't have any coins to swap yet.");
  S.credits -= n; S.coinBolts = (S.coinBolts||0) + n*COIN_TO_BOLTS; save(); toast(`🪙 ${n} coins → ⚡ ${n*COIN_TO_BOLTS} bolts`); render();
}
function askRedeem(id){ const c=COUPONS.find(x=>x.id===id); if (bolts()<boltCost(c)) return; RW={pending:c, revealed:false, confirm:true}; openModal("redeem"); }
function doRedeem(){
  const c=RW.pending; if (!c || bolts()<boltCost(c)) return closeModal();
  const code = (c.brand.slice(0,2)+"-"+Math.random().toString(36).slice(2,7)).toUpperCase().replace(/[^A-Z0-9-]/g,"X");
  S.boltsSpent = (S.boltsSpent||0) + boltCost(c);
  S.coupons = S.coupons || []; S.coupons.unshift({id:c.id, code:"CURIO-"+code, at:Date.now(), scratched:false});
  save(); RW.confirm=false; RW.code="CURIO-"+code; render();
}
function redeemSheet(){
  const c=RW.pending;
  if (RW.confirm) return `<div class="row between"><h2>Redeem this coupon?</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
    <div class="ticket" style="--tint:${c.tint};--ink:${c.ink}"><div class="tk-l"><span class="tk-e">${c.e}</span></div><div class="tk-r"><b>${c.brand}</b><span class="small">${c.what}</span><span class="tk-rs">₹${c.rs}</span></div></div>
    <p class="muted">This uses <b>⚡ ${boltCost(c).toLocaleString("en-IN")}</b> of your ⚡ ${bolts().toLocaleString("en-IN")} bolts.</p>
    <div class="row"><button class="btn" onclick="doRedeem()">Yes, redeem</button><button class="btn ghost" onclick="closeModal()">Not now</button></div>`;
  return `<div class="row between"><h2>Scratch to reveal 🎉</h2><button class="x" onclick="closeModal()" aria-label="Close">✕</button></div>
    <p class="small muted">Scratch the silver area with your finger or mouse.</p>
    <div class="scratch" style="--tint:${c.tint};--ink:${c.ink}"><div class="sc-under"><span class="tk-e">${c.e}</span><b>${c.brand} · ₹${c.rs}</b><span class="sc-code">${RW.code}</span><button class="btn sm" onclick="copyCode('${RW.code}')">Copy code</button></div><canvas id="scratchcv" aria-label="Scratch card"></canvas></div>
    <p class="tiny muted">Saved in My coupons below. Demo code: in a real rollout, your school's rewards partner issues the actual voucher.</p>`;
}
async function copyCode(code){ try { await navigator.clipboard.writeText(code); toast("📋 Code copied!"); } catch(e){ toast("Code: "+code); } }
function initScratch(){
  const cv=$("scratchcv"); if (!cv || cv.dataset.ready) return; cv.dataset.ready=1;
  const r=cv.getBoundingClientRect(), d=window.devicePixelRatio||1; cv.width=r.width*d; cv.height=r.height*d; const x=cv.getContext("2d"); x.scale(d,d);
  const g=x.createLinearGradient(0,0,r.width,r.height); g.addColorStop(0,"#C9CDD2"); g.addColorStop(.5,"#EEF0F2"); g.addColorStop(1,"#B8BDC3");
  x.fillStyle=g; x.fillRect(0,0,r.width,r.height); x.fillStyle="#6B7178"; x.font="600 18px Inter, sans-serif"; x.textAlign="center"; x.fillText("✨ Scratch here ✨", r.width/2, r.height/2+6);
  for (let i=0;i<60;i++){ x.fillStyle=`rgba(255,255,255,${Math.random()*.5})`; x.fillRect(Math.random()*r.width, Math.random()*r.height, 2, 2); }
  x.globalCompositeOperation="destination-out"; let down=false, n=0;
  const at=e=>{ const b=cv.getBoundingClientRect(); return [e.clientX-b.left, e.clientY-b.top]; };
  const scratch=e=>{ if (!down) return; const [px,py]=at(e); x.beginPath(); x.arc(px,py,26,0,Math.PI*2); x.fill(); if (++n%12===0) check(); };
  const check=()=>{ const data=x.getImageData(0,0,cv.width,cv.height).data; let clear=0; for (let i=3;i<data.length;i+=64) if (data[i]===0) clear++; if (clear/(data.length/64) > .45) { cv.style.transition="opacity .5s"; cv.style.opacity=0; setTimeout(()=>cv.remove(),500); const c=(S.coupons||[])[0]; if (c){ c.scratched=true; save(); } confetti(); } };
  cv.addEventListener("pointerdown",e=>{ down=true; cv.setPointerCapture(e.pointerId); scratch(e); });
  cv.addEventListener("pointermove",scratch); cv.addEventListener("pointerup",()=>{ down=false; check(); });
}
function vRewards(){
  const b=bolts(), worth=(b/BOLT_RATE), next=COUPONS.map(boltCost).filter(x=>x>b).sort((x,y)=>x-y)[0];
  const mine=S.coupons||[];
  return `<div class="col" style="gap:4px"><span class="eyebrow">Rewards</span><h1>Turn effort into treats 🎁</h1><p class="muted">Every right answer earns bolts. Save them up and swap them for real coupons.</p></div>
  <div class="wallet"><div class="col" style="gap:6px"><span class="eyebrow">Your bolts</span><div class="wbig">⚡ ${odo("rw1",b)}</div>
      <span class="muted">Worth <b>₹${worth.toFixed(worth%1?2:0)}</b> · 1,000 ⚡ = ₹10</span>
      ${next?`<div class="col" style="gap:4px;max-width:420px"><div class="bar"><i style="width:${Math.min(100,b/next*100)}%;background:var(--sun)"></i></div><span class="tiny muted">${(next-b).toLocaleString("en-IN")} ⚡ more for your next coupon</span></div>`:`<span class="chip easy">You can afford every coupon! 🎉</span>`}</div>
    <div class="wcoins"><span class="eyebrow">Coins</span><b>🪙 ${S.credits}</b><span class="tiny muted">1 🪙 = ${COIN_TO_BOLTS} ⚡</span><button class="btn sm sun" ${S.credits?"":"disabled"} onclick="swapCoins(S.credits)">Swap all → ⚡ ${S.credits*COIN_TO_BOLTS}</button></div></div>
  <div class="col"><h2>Coupon shop</h2><div class="tickets">${COUPONS.map(c=>{const cost=boltCost(c), ok=b>=cost; return `<button class="ticket ${ok?"":"locked"}" style="--tint:${c.tint};--ink:${c.ink}" ${ok?`onclick="askRedeem('${c.id}')"`:"disabled"} aria-label="${c.brand} ₹${c.rs} for ${cost} bolts">
      <div class="tk-l"><span class="tk-e">${c.e}</span></div><div class="tk-r"><b>${c.brand}</b><span class="small">${c.what}</span><span class="tk-rs">₹${c.rs}</span>
      <span class="tk-cost">${ok?`⚡ ${cost.toLocaleString("en-IN")} · Redeem`:`🔒 ${(cost-b).toLocaleString("en-IN")} ⚡ to go`}</span>${ok?"":`<span class="bar thin" style="margin-top:4px"><i style="width:${b/cost*100}%;background:var(--ink)"></i></span>`}</div></button>`}).join("")}</div></div>
  <div class="card soft col"><h3>My coupons</h3>${mine.length?mine.map(m=>{const c=COUPONS.find(x=>x.id===m.id)||COUPONS[0]; return `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><div class="row"><span class="temoji" style="background:${c.tint}">${c.e}</span><div class="col" style="gap:0"><b>${c.brand} · ₹${c.rs}</b><span class="tiny muted">${new Date(m.at).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span></div></div><div class="row"><code class="sc-code" style="font-size:.85rem">${m.code}</code><button class="btn ghost sm" onclick="copyCode('${m.code}')">Copy</button></div></div>`}).join(""):`<p class="small muted">No coupons yet. Your first one is ${next?`${(next-b).toLocaleString("en-IN")} ⚡ away`:"ready to redeem"}!</p>`}</div>
  <div class="card soft col"><h3>What do the icons mean?</h3><div class="grid g3">
    <div class="col" style="gap:4px"><b>🔥 Streak</b><span class="small muted">Days in a row you've solved at least one sheet. Miss a day and it starts again.</span></div>
    <div class="col" style="gap:4px"><b>⚡ Bolts</b><span class="small muted">+10 for every correct answer, +2 per flashcard, plus game points. Spend them here on coupons.</span></div>
    <div class="col" style="gap:4px"><b>🪙 Coins</b><span class="small muted">Bonus for passing a paper (7/10+), winning games and battles. Swap them into bolts anytime.</span></div></div></div>`;
}
