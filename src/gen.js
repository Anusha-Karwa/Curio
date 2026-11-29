/* ===== Curio · question generators: unlimited, correct-by-construction questions per concept ===== */
const gcd = (a,b) => b ? gcd(b, a%b) : Math.abs(a);
const N = n => (n<0?"−":"") + Math.abs(n);
const fnum = x => Number.isInteger(x) ? N(x) : N(Math.round(x*10)/10);
function frac(n,d){ if (d<0){n=-n;d=-d;} const g=gcd(Math.abs(n),d)||1; n/=g; d/=g; return d===1?N(n):`${N(n)}/${d}`; }
function poly(a,b,c,v="x"){ const t=(k,s,first)=>{ if(!k) return ""; const sign=k<0?(first?"−":" − "):(first?"":" + "); const m=Math.abs(k); return sign+(m===1&&s?"":m)+s; };
  return (t(a,v+"²",true)+t(b,v,!a)+t(c,"",!a&&!b))+" = 0"; }
const surd = (k,n) => `${k===1?"":k}√${n}`;
function mk(c,l,q,ans,ds,s,w,exclude=[]){
  const o=[String(ans)], m={};
  for (const [v,mi] of ds){ const sv=String(v); if (!o.includes(sv) && !exclude.map(String).includes(sv) && o.length<4){ m[o.length]=mi; o.push(sv); } }
  const mnum=String(ans).match(/\d+/);
  if (mnum) for (const d of [1,-1,2,3,-2]){ if (o.length>=4) break; const v=+mnum[0]+d; if (v<0) continue; const sv=String(ans).replace(mnum[0], String(v)); if (!o.includes(sv) && !exclude.map(String).includes(sv)){ m[o.length]="m_calc"; o.push(sv);} }
  for (const f of ["None of these","Cannot be determined","Not enough information"]) if (o.length<4) o.push(f);
  return {c:[c], l, q, o, a:0, m, s, w:w?1:0, gen:true};
}
const TRIPLES = [[3,4,5],[5,12,13],[8,15,17],[7,24,25],[6,8,10],[9,12,15]];
const G = {
 le_elim:[
  {l:"easy", f:R=>{ const x=R.i(3,14), y=R.i(1,x-1), S=x+y, D=x-y; return mk("le_elim","easy",`If x + y = ${S} and x − y = ${D}, then x = ?`, N(x), [[N(y),"m_elim"],[N(S),"m_calc"],[N(S+D),"m_calc"],[N(x+1),"m_calc"]], `Add the two equations: 2x = ${S+D}, so x = ${x}.`); }},
  {l:"medium", f:R=>{ const x=R.i(1,7), y=R.i(1,7), a=R.i(1,4), d=R.i(1,4), b=R.i(2,5), c1=a*x+b*y, c2=d*x-b*y; return mk("le_elim","medium",`Solve ${a===1?"":a}x + ${b}y = ${c1} and ${d===1?"":d}x − ${b}y = ${N(c2)}. Find x.`, N(x), [[N(-x),"m_sign"],[N(y),"m_elim"],[N(c1+c2),"m_calc"],[N(x+1),"m_calc"]], `Add the equations to eliminate y: ${a+d}x = ${c1+c2}, so x = ${x}.`); }},
  {l:"hard", f:R=>{ let x=R.i(2,9), y=R.i(1,9); if (x===y) y++; const p=R.i(31,89), q=p+R.pick([2,4,6]), A=p*x+q*y, B=q*x+p*y; return mk("le_elim","hard",`If ${p}x + ${q}y = ${A} and ${q}x + ${p}y = ${B}, then x − y = ?`, N(x-y), [[N(y-x),"m_sign"],[N(x+y),"m_elim"],[N(x-y+1),"m_calc"],[N(A-B),"m_calc"]], `Subtract: ${N(p-q)}x + ${q-p}y = ${N(A-B)}, so ${N(p-q)}(x − y) = ${N(A-B)} and x − y = ${N(x-y)}. (Adding gives x + y = ${x+y}.)`); }},
 ],
 le_sub:[
  {l:"easy", f:R=>{ const x=R.i(1,9), k=R.i(2,4), y=k*x, n=x+y; return mk("le_sub","easy",`y = ${k}x and x + y = ${n}. Then y = ?`, N(y), [[N(x),"m_calc"],[N(n-k),"m_calc"],[N(y+k),"m_calc"],[N(n),"m_calc"]], `Substitute: x + ${k}x = ${n}, so x = ${x} and y = ${y}.`); }},
  {l:"medium", f:R=>{ const y=R.i(1,8), d=R.i(1,6), x=y+d, n=2*x+3*y; return mk("le_sub","medium",`x = y + ${d} and 2x + 3y = ${n}. Find y.`, N(y), [[N(x),"m_word_var"],[N(-y),"m_sign"],[N(y+1),"m_calc"],[fnum(n/5),"m_distrib"]], `Substitute: 2(y + ${d}) + 3y = ${n}, so 5y = ${n-2*d} and y = ${y}.`); }},
 ],
 le_form:[
  {l:"easy", f:R=>{ const s=R.i(3,20), d=R.i(2,9), S=2*s+d; return mk("le_form","easy",`The sum of two numbers is ${S}. One is ${d} more than the other. What is the smaller number?`, N(s), [[N(s+d),"m_word_var"],[N(S-d),"m_word_var"],[fnum(S/2),"m_word_var"],[N(s+1),"m_calc"]], `x + (x + ${d}) = ${S}, so 2x = ${S-d} and x = ${s}.`, 1); }},
  {l:"medium", f:R=>{ const a=R.i(5,15), k=R.i(2,4), S=(k+1)*a; return mk("le_form","medium",`A father is ${k} times as old as his son. Their ages add up to ${S} years. How old is the son?`, `${a} years`, [[`${k*a} years`,"m_word_var"],[`${Math.round(S/k)} years`,"m_word_var"],[`${a+k} years`,"m_calc"],[`${S-k} years`,"m_calc"]], `Let the son be x. Then x + ${k}x = ${S}, so ${k+1}x = ${S} and x = ${a}.`, 1); }},
  {l:"hard", f:R=>{ const p=R.i(5,20), n=R.i(10,40), A=3*p+2*n, B=p+2*n; return mk("le_form","hard",`3 pens and 2 notebooks cost ₹${A}. 1 pen and 2 notebooks cost ₹${B}. What does one pen cost?`, `₹${p}`, [[`₹${n}`,"m_word_var"],[`₹${A-B}`,"m_calc"],[`₹${p+5}`,"m_calc"],[`₹${Math.round((A+B)/4)}`,"m_word_var"]], `Subtract the equations: 2p = ${A-B}, so p = ₹${p}.`, 1); }},
 ],
 le_cons:[
  {l:"medium", f:R=>{ const a=R.i(1,5), b=R.i(1,6), c=R.i(2,9), m=R.i(2,4); return mk("le_cons","medium",`For what k do ${a===1?"":a}x + ${b===1?"":b}y = ${c} and ${m*a}x + ky = ${m*c} have infinitely many solutions?`, N(m*b), [[N(b),"m_consist"],[N(m),"m_calc"],[frac(b,m),"m_ratio"],["Any value of k","m_consist"]], `For coincident lines all ratios are equal: ${a}/${m*a} = ${c}/${m*c} = 1/${m}, so ${b}/k = 1/${m} and k = ${m*b}.`); }},
  {l:"hard", f:R=>{ const a=R.i(1,5), b=R.i(1,5), c=R.i(2,9), m=R.i(2,3), t=R.i(0,2); const e2=[[m*a,m*b+1,m*c],[m*a,m*b,m*c+1],[m*a,m*b,m*c]][t];
    const opts=["Unique solution (intersecting lines)","No solution (parallel lines)","Infinitely many solutions (coincident lines)"];
    return mk("le_cons","hard",`The pair ${a===1?"":a}x + ${b===1?"":b}y = ${c} and ${e2[0]}x + ${e2[1]}y = ${e2[2]} has`, opts[t], [...opts.filter((_,i)=>i!==t).map(o=>[o,"m_consist"]),["Exactly two solutions","m_consist"]], `Compare a₁/a₂ = ${a}/${e2[0]}, b₁/b₂ = ${b}/${e2[1]} and c₁/c₂ = ${c}/${e2[2]}. ${["The first two differ, so the lines intersect.","The first two are equal but the third differs, so the lines are parallel.","All three are equal, so it's the same line."][t]}`); }},
 ],
 qe_std:[
  {l:"easy", f:R=>{ const p=R.i(1,8), q=R.i(1,8)*R.pick([1,-1]); return mk("qe_std","easy",`Which of these is a root of ${poly(1,-(p+q),p*q)}?`, N(p), [[N(-p),"m_sign"],[N(p+q),"m_calc"],[N(p*q),"m_calc"],[N(p+1),"m_calc"]], `(x − ${N(p)})(x ${q<0?"+":"−"} ${Math.abs(q)}) = 0, so the roots are ${N(p)} and ${N(q)}.`, 0, [N(q)]); }},
  {l:"medium", f:R=>{ const a=R.i(1,4), b=R.i(1,9)*R.pick([1,-1]), c=R.i(1,9)*R.pick([1,-1]); return mk("qe_std","medium",`The sum of the roots of ${poly(a,b,c)} is`, frac(-b,a), [[frac(b,a),"m_sign"],[frac(c,a),"m_formula"],[frac(-c,a),"m_formula"],[frac(-b,2*a),"m_formula"]], `Sum of roots = −b/a = ${frac(-b,a)}.`); }},
 ],
 qe_fact:[
  {l:"easy", f:R=>{ const p=R.i(1,7); let q=R.i(1,7); return mk("qe_fact","easy",`Solve by factorisation: ${poly(1,-(p+q),p*q)}`, `x = ${p} or x = ${q}`.replace(`x = ${p} or x = ${p}`,`x = ${p} (equal roots)`), [[`x = ${N(-p)} or x = ${N(-q)}`,"m_sign"],[`x = ${p+q} or x = ${p*q}`,"m_calc"],[`x = ${p} or x = ${N(-q)}`,"m_sign"],[`x = ${p+1} or x = ${q+1}`,"m_calc"]], `Find two numbers that add to ${p+q} and multiply to ${p*q}: ${p} and ${q}. So (x − ${p})(x − ${q}) = 0.`); }},
  {l:"medium", f:R=>{ const p=R.i(2,9)*R.pick([1,-1]), q=R.i(1,9)*R.pick([1,-1]); return mk("qe_fact","medium",`The roots of ${poly(1,-(p+q),p*q)} are`, `${N(p)} and ${N(q)}`, [[`${N(-p)} and ${N(-q)}`,"m_sign"],[`${N(p)} and ${N(-q)}`,"m_sign"],[`${N(p+q)} and ${N(p*q)}`,"m_calc"],[`${N(-p)} and ${N(q)}`,"m_sign"]], `Two numbers with sum ${N(p+q)} and product ${N(p*q)} are ${N(p)} and ${N(q)}.`); }},
  {l:"medium", f:R=>{ const k=R.i(2,12); return mk("qe_fact","medium",`Solve x² = ${k}x`, `x = 0 or x = ${k}`, [[`x = ${k} only`,"m_divide_var"],[`x = 0 or x = ${N(-k)}`,"m_sign"],[`x = √${k}`,"m_calc"],[`x = ${k*k}`,"m_calc"]], `x² − ${k}x = 0, so x(x − ${k}) = 0. Never divide by x, or you lose x = 0.`); }},
 ],
 qe_form:[
  {l:"medium", f:R=>{ const a=R.pick([2,3]), p=R.i(1,5)*R.pick([1,-1]), q=R.i(1,5)*R.pick([1,-1]); const b=-a*(p+q), c=a*p*q, D=b*b-4*a*c; return mk("qe_form","medium",`Using the quadratic formula, the roots of ${poly(a,b,c)} are`, `${N(Math.max(p,q))} and ${N(Math.min(p,q))}`, [[`${N(2*Math.max(p,q))} and ${N(2*Math.min(p,q))}`,"m_formula"],[`${N(-Math.min(p,q))} and ${N(-Math.max(p,q))}`,"m_formula"],[`${N(a*Math.max(p,q))} and ${N(a*Math.min(p,q))}`,"m_formula"],[`${N(Math.max(p,q)+1)} and ${N(Math.min(p,q))}`,"m_calc"]], `D = ${N(b)}² − 4(${a})(${N(c)}) = ${D}, √D = ${Math.sqrt(D)}. x = (${N(-b)} ± ${Math.sqrt(D)}) / ${2*a}.`); }},
  {l:"hard", f:R=>{ let k=R.i(1,4), m=R.i(1,6); while (Number.isInteger(Math.sqrt(k*k+m))) m++; const r=k*k+m; return mk("qe_form","hard",`The roots of ${poly(1,2*k,-m)} are`, `${N(-k)} ± √${r}`, [[`${k} ± √${r}`,"m_formula"],[`${N(-2*k)} ± √${r}`,"m_formula"],[`${N(-k)} ± 2√${r}`,"m_formula"],[`${N(-k)} ± √${m}`,"m_formula"]], `D = ${4*k*k} + ${4*m} = ${4*r}, so x = (${N(-2*k)} ± 2√${r})/2 = ${N(-k)} ± √${r}.`); }},
 ],
 qe_disc:[
  {l:"medium", f:R=>{ const t=R.i(0,2); let a=1,b,c; if(t===0){ const p=R.i(1,6), q=p+R.i(1,5); b=-(p+q); c=p*q; } else if(t===1){ const p=R.i(1,7)*R.pick([1,-1]); b=-2*p; c=p*p; } else { b=R.i(1,5)*R.pick([1,-1]); c=Math.ceil(b*b/4)+R.i(1,4); }
    const opts=["Two distinct real roots","Two equal real roots","No real roots"]; const D=b*b-4*a*c;
    return mk("qe_disc","medium",`The nature of the roots of ${poly(a,b,c)} is`, opts[t], [...opts.filter((_,i)=>i!==t).map(o=>[o,"m_disc"]),["One real root and one non-real root","m_disc"]], `D = b² − 4ac = ${b*b} − ${4*a*c} = ${D}. ${D>0?"D > 0":D===0?"D = 0":"D < 0"}, so ${opts[t].toLowerCase()}.`); }},
  {l:"hard", f:R=>{ const b=R.i(2,6); return mk("qe_disc","hard",`For what k does kx² − ${2*b}x + 1 = 0 have two equal roots?`, N(b*b), [[N(b),"m_formula"],[N(-b*b),"m_sign"],[N(4*b*b),"m_disc"],[N(2*b),"m_formula"]], `Equal roots need D = 0: ${4*b*b} − 4k = 0, so k = ${b*b}.`); }},
 ],
 qe_word:[
  {l:"medium", f:R=>{ const n=R.i(8,25), P=n*(n+1); return mk("qe_word","medium",`The product of two consecutive positive integers is ${P}. What is the smaller one?`, N(n), [[N(n+1),"m_word_var"],[N(-(n+1)),"m_reject"],[N(n-1),"m_calc"],[N(Math.round(P/2)),"m_word_var"]], `n(n + 1) = ${P}, so n² + n − ${P} = 0 and (n − ${n})(n + ${n+1}) = 0. Reject the negative root: n = ${n}.`, 1); }},
  {l:"hard", f:R=>{ const w=R.i(3,12), d=R.i(2,7), A=w*(w+d); return mk("qe_word","hard",`A rectangular plot's length is ${d} m more than its width, and its area is ${A} m². What is its width?`, `${w} m`, [[`${w+d} m`,"m_word_var"],[`${N(-(w+d))} m`,"m_reject"],[`${w+1} m`,"m_calc"],[`${d} m`,"m_calc"]], `w(w + ${d}) = ${A}, so w² + ${d}w − ${A} = 0 and (w − ${w})(w + ${w+d}) = 0. A width can't be negative, so w = ${w} m.`, 1); }},
 ],
 tr_bpt:[
  {l:"easy", f:R=>{ const a=R.i(1,5), b=R.i(2,6), k=R.i(1,3); return mk("tr_bpt","easy",`In △ABC, DE ∥ BC with D on AB and E on AC. If AD = ${a} cm, DB = ${b} cm and AE = ${a*k} cm, then EC = ?`, `${b*k} cm`, [[`${frac(a*k*a,b)} cm`,"m_bpt"],[`${b} cm`,"m_bpt"],[`${a*k+b-a} cm`,"m_calc"],[`${b*k+1} cm`,"m_calc"]], `BPT: AD/DB = AE/EC, so ${a}/${b} = ${a*k}/EC and EC = ${b*k} cm.`); }},
  {l:"hard", f:R=>{ const p=R.i(1,5), q=R.i(2,6), t=R.i(1,4); return mk("tr_bpt","hard",`In △ABC, DE ∥ BC. If AD/DB = ${p}/${q} and AC = ${(p+q)*t} cm, then AE = ?`, `${p*t} cm`, [[`${frac(p*(p+q)*t,q)} cm`,"m_bpt"],[`${q*t} cm`,"m_bpt"],[`${(p+q)*t-q} cm`,"m_calc"],[`${p*t+1} cm`,"m_calc"]], `AE/AC = AD/AB = ${p}/${p+q}, so AE = ${p}/${p+q} × ${(p+q)*t} = ${p*t} cm.`); }},
 ],
 tr_sim:[
  {l:"easy", f:R=>{ const a=2*R.i(1,5), b=2*R.i(1,6), k=R.pick([2,3,1.5]); return mk("tr_sim","easy",`△ABC ~ △PQR with AB = ${a}, BC = ${b} and PQ = ${fnum(k*a)}. Find QR.`, fnum(k*b), [[fnum(b+(k*a-a)),"m_ratio"],[fnum(k*a),"m_corr"],[fnum(b*a/(k*a)),"m_ratio"],[fnum(b),"m_corr"]], `Scale factor = PQ/AB = ${fnum(k)}, so QR = ${fnum(k)} × ${b} = ${fnum(k*b)}.`); }},
  {l:"hots", f:R=>{ const h=R.pick([1.2,1.5,1.6,1.8]), s=R.pick([2,3,4]), m=R.i(5,20), S=s*m; return mk("tr_sim","hots",`A ${h} m tall student casts a ${s} m shadow. At the same time a tree casts a ${S} m shadow. How tall is the tree?`, `${fnum(h*m)} m`, [[`${fnum(S*s/h)} m`,"m_ratio"],[`${fnum(S-s+h)} m`,"m_ratio"],[`${fnum(h*m*2)} m`,"m_calc"],[`${fnum(S/h)} m`,"m_ratio"]], `Similar triangles: ${h}/${s} = H/${S}, so H = ${fnum(h*m)} m.`, 1); }},
 ],
 tr_area:[
  {l:"easy", f:R=>{ const [p,q]=R.pick([[1,2],[2,3],[3,4],[2,5],[3,5],[4,5]]); return mk("tr_area","easy",`Two similar triangles have corresponding sides in the ratio ${p} : ${q}. What is the ratio of their areas?`, `${p*p} : ${q*q}`, [[`${p} : ${q}`,"m_area_ratio"],[`${p**3} : ${q**3}`,"m_area_ratio"],[`${q*q} : ${p*p}`,"m_ratio"],[`√${p} : √${q}`,"m_area_ratio"]], `Area ratio = (side ratio)² = ${p*p} : ${q*q}.`); }},
  {l:"hard", f:R=>{ const [n,m]=R.pick([[2,3],[3,4],[4,5],[5,7],[7,9]]), s=R.i(1,3), t=R.i(2,5); return mk("tr_area","hard",`The areas of two similar triangles are ${m*m*s} cm² and ${n*n*s} cm². A side of the larger one is ${m*t} cm. The corresponding side of the smaller one is`, `${n*t} cm`, [[`${fnum(m*t*n*n/(m*m))} cm`,"m_area_ratio"],[`${m*t-(m-n)} cm`,"m_calc"],[`${n*n*t} cm`,"m_calc"],[`${m*t} cm`,"m_corr"]], `Side ratio = √(${m*m*s}/${n*n*s}) = ${m}/${n}, so the side is ${m*t} × ${n}/${m} = ${n*t} cm.`); }},
 ],
 tr_pyth:[
  {l:"easy", f:R=>{ const [a,b,c]=R.pick(TRIPLES); return mk("tr_pyth","easy",`A right triangle has legs ${a} cm and ${b} cm. Find the hypotenuse.`, `${c} cm`, [[`${a+b} cm`,"m_hyp"],[`√${b*b-a*a} cm`,"m_hyp"],[`${c+1} cm`,"m_calc"],[`${a*b} cm`,"m_calc"]], `√(${a*a} + ${b*b}) = √${c*c} = ${c} cm.`); }},
  {l:"medium", f:R=>{ const [a,b,c]=R.pick(TRIPLES); return mk("tr_pyth","medium",`A ${c} m ladder reaches a window ${b} m above the ground. How far is the foot of the ladder from the wall?`, `${a} m`, [[`√${c*c+b*b} m`,"m_hyp"],[`${c-b} m`,"m_calc"],[`${b} m`,"m_calc"],[`${a+1} m`,"m_calc"]], `√(${c}² − ${b}²) = √${a*a} = ${a} m.`, 1); }},
  {l:"easy", f:R=>{ const [a,b,c]=R.pick(TRIPLES); return mk("tr_pyth","easy",`Which set of lengths can be the sides of a right triangle?`, `${a}, ${b}, ${c}`, [[`${a}, ${b}, ${c+1}`,"m_hyp"],[`${a+1}, ${b}, ${c}`,"m_hyp"],[`${a}, ${b+2}, ${c}`,"m_hyp"],[`${a}, ${a+1}, ${a+2}`,"m_hyp"]], `${a}² + ${b}² = ${a*a+b*b} = ${c}² ✓`); }},
 ],
 tg_ratio:[
  {l:"easy", f:R=>{ const [a,b,c]=R.pick(TRIPLES.slice(0,4)); const k=R.i(0,2); const giv=[`tan θ = ${a}/${b}`,`sin θ = ${a}/${c}`,`cos θ = ${b}/${c}`][k]; const ask=k===0?"sin θ":k===1?"cos θ":"tan θ"; const ans=k===0?frac(a,c):k===1?frac(b,c):frac(a,b);
    return mk("tg_ratio","easy",`If ${giv} for an acute angle θ, then ${ask} = ?`, ans, [[k===0?frac(b,c):k===1?frac(a,c):frac(b,a),"m_trig_swap"],[k===0?frac(c,a):k===1?frac(c,b):frac(c,b),"m_ratio"],[k===0?frac(b,a):k===1?frac(a,b):frac(a,c),"m_trig_swap"],[frac(c,a),"m_ratio"]], `Draw the triangle: opposite ${a}, adjacent ${b}, hypotenuse ${c}. So ${ask} = ${ans}.`); }},
  {l:"medium", f:R=>{ const [a,b,c]=R.pick(TRIPLES.slice(0,4)); const k=R.i(0,2), f=["sin A","cos A","tan A"][k], ans=[frac(a,c),frac(b,c),frac(a,b)][k]; return mk("tg_ratio","medium",`In △ABC with a right angle at B, AB = ${b} and BC = ${a}. Find ${f}.`, ans, [[[frac(b,c),frac(a,c),frac(b,a)][k],"m_trig_swap"],[[frac(c,a),frac(c,b),frac(a,c)][k],"m_ratio"],[[frac(a,b),frac(a,b),frac(b,c)][k],"m_trig_swap"],[frac(b,a),"m_trig_swap"]], `AC = √(${b*b} + ${a*a}) = ${c}. From A: opposite = BC = ${a}, adjacent = AB = ${b}. So ${f} = ${ans}.`); }},
 ],
 tg_std:[
  {l:"easy", f:R=>{ const T=[["sin 30°","1/2",[["√3/2","m_std_vals"],["1","m_std_vals"],["1/√2","m_std_vals"]]],["cos 60°","1/2",[["√3/2","m_std_vals"],["0","m_std_vals"],["1","m_std_vals"]]],["tan 45°","1",[["0","m_std_vals"],["√3","m_std_vals"],["1/√3","m_std_vals"]]],["sin 60°","√3/2",[["1/2","m_std_vals"],["√3","m_std_vals"],["1/√2","m_std_vals"]]],["cos 30°","√3/2",[["1/2","m_std_vals"],["1/√3","m_std_vals"],["1","m_std_vals"]]],["tan 60°","√3",[["1/√3","m_std_vals"],["1","m_std_vals"],["√3/2","m_std_vals"]]],["cos 0°","1",[["0","m_std_vals"],["1/2","m_std_vals"],["Not defined","m_std_vals"]]]];
    const [e,v,d]=R.pick(T); return mk("tg_std","easy",`The value of ${e} is`, v, d, `${e} = ${v}. sin goes 0, ½, 1/√2, √3/2, 1 from 0° to 90°, and cos goes the other way.`); }},
  {l:"medium", f:R=>{ const T=[["2 sin 30° cos 30°","√3/2",[["1/2","m_std_vals"],["√3","m_calc"],["1","m_trig_linear"]],"2 × ½ × √3/2 = √3/2"],["sin²45° + cos²45°","1",[["1/2","m_ident"],["2","m_ident"],["0","m_ident"]],"(1/√2)² + (1/√2)² = 1"],["tan 30° × tan 60°","1",[["√3","m_std_vals"],["1/3","m_std_vals"],["3","m_calc"]],"(1/√3) × √3 = 1"],["sin 60° cos 30° + cos 60° sin 30°","1",[["√3/2","m_std_vals"],["1/2","m_std_vals"],["0","m_calc"]],"¾ + ¼ = 1"],["2 tan 45° + cos 60°","5/2",[["3/2","m_std_vals"],["2","m_calc"],["3","m_std_vals"]],"2 + ½ = 5/2"]];
    const [e,v,d,s]=R.pick(T); return mk("tg_std","medium",`${e} = ?`, v, d, s+"."); }},
 ],
 tg_ident:[
  {l:"medium", f:R=>{ const T=[["(1 − cos²θ) sec²θ","tan²θ"],["sec²θ − tan²θ","1"],["(1 + tan²θ) cos²θ","1"],["cosec²θ − cot²θ","1"],["sin θ · cosec θ","1"],["(1 − sin²θ) / cos²θ","1"],["(1 + cot²θ) sin²θ","1"],["cos²θ (1 + tan²θ)","1"]]; const [e,v]=R.pick(T);
    const ds=[["tan²θ","m_ident"],["sin²θ","m_ident"],["cot²θ","m_ident"],["0","m_ident"],["1","m_ident"],["2","m_ident"]].filter(x=>x[0]!==v); return mk("tg_ident","medium",`Simplify: ${e}`, v, ds, `Use the identities sin² + cos² = 1, 1 + tan² = sec² and 1 + cot² = cosec².`); }},
  {l:"hard", f:R=>{ const k=R.i(2,6); return mk("tg_ident","hard",`If sec θ + tan θ = ${k}, then sec θ − tan θ = ?`, `1/${k}`, [[N(k),"m_ident"],[N(-k),"m_sign"],[N(k-1),"m_trig_linear"],[`${k}/2`,"m_calc"]], `(sec θ + tan θ)(sec θ − tan θ) = sec²θ − tan²θ = 1, so sec θ − tan θ = 1/${k}.`); }},
 ],
 tg_hd:[
  {l:"medium", f:R=>{ const ang=R.pick([30,45,60]), k=R.i(2,15), d=ang===30?3*k:k*R.pick([5,10]); const ans=ang===30?`${surd(k,3)} m`:ang===45?`${d} m`:`${surd(d,3)} m`;
    const ds=ang===30?[[`${surd(d,3)} m`,"m_trig_swap"],[`${d} m`,"m_std_vals"],[`${fnum(d/2)} m`,"m_trig_swap"]]:ang===45?[[`${surd(d,3)} m`,"m_std_vals"],[`${fnum(d/2)} m`,"m_trig_swap"],[`${surd(d,2)} m`,"m_trig_swap"]]:[[`${fnum(d/3)}√3 m`,"m_trig_swap"],[`${d} m`,"m_std_vals"],[`${fnum(d/2)} m`,"m_std_vals"]];
    return mk("tg_hd","medium",`From a point ${d} m from the foot of a tower, the angle of elevation of the top is ${ang}°. How tall is the tower?`, ans, ds, `tan ${ang}° = h/${d}, so h = ${d} × tan ${ang}° = ${ans}.`, 1); }},
  {l:"hard", f:R=>{ const ang=R.pick([30,60]), L=2*R.i(10,50); const ans=ang===30?`${L/2} m`:`${surd(L/2,3)} m`; const ds=ang===30?[[`${surd(L/2,3)} m`,"m_trig_swap"],[`${L} m`,"m_std_vals"],[`${fnum(L/3)}√3 m`,"m_trig_swap"]]:[[`${L/2} m`,"m_trig_swap"],[`${surd(L,3)} m`,"m_calc"],[`${fnum(L/3)}√3 m`,"m_trig_swap"]];
    return mk("tg_hd","hard",`A kite is flying on a ${L} m long string that makes a ${ang}° angle with the ground. How high is the kite?`, ans, ds, `sin ${ang}° = h/${L}, so h = ${L} × sin ${ang}° = ${ans}.`, 1); }},
 ],
};
/* build a paper: practice or test, k = 1..5 */
const PAPER_MIX = {
  practice:[["easy",6,"medium",4],["easy",4,"medium",5,"hard",1],["easy",2,"medium",5,"hard",3],["medium",4,"hard",4,"hots",1,"case",1],["medium",2,"hard",4,"hots",2,"case",2]],
  test:[["easy",3,"medium",5,"hard",2],["easy",2,"medium",4,"hard",4],["medium",4,"hard",4,"case",2],["medium",3,"hard",4,"hots",1,"case",2],["medium",2,"hard",4,"hots",2,"case",2]],
};
const PAPER_MINS = {practice:15, test:20, revision:10};
function hashStr(s){ let h=2166136261; for (const ch of s){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function rng(seed){ const r=mulberry(seed); return { r, i:(a,b)=>a+Math.floor(r()*(b-a+1)), pick:a=>a[Math.floor(r()*a.length)] }; }
const LORDER=["easy","medium","hard","hots","case"];
function genFor(concept, level, R){
  const gs=G[concept]; if (!gs) return null;
  let pool=gs.filter(g=>g.l===level);
  if (!pool.length){ const li=LORDER.indexOf(level); pool=[...gs].sort((a,b)=>Math.abs(LORDER.indexOf(a.l)-li)-Math.abs(LORDER.indexOf(b.l)-li)).slice(0,1); }
  return R.pick(pool).f(R);
}
function buildPaper(topic, kind, k){
  const R=rng(hashStr(`${topic}-${kind}-${k}`)), mix=PAPER_MIX[kind][k-1], cs=TOPIC_CONCEPTS(topic), out=[], usedQ=new Set();
  let ci=R.i(0,cs.length-1);
  for (let j=0;j<mix.length;j+=2){
    const level=mix[j], n=mix[j+1];
    for (let x=0;x<n;x++){
      let q=null;
      const bank=Q.filter(b=>b.l===level && b.c.some(c=>CONCEPTS[c].t===topic) && !usedQ.has(b.id));
      if ((level==="hots"||level==="case"||R.r()<0.25) && bank.length) { q={...R.pick(bank)}; usedQ.add(q.id); }
      else { for (let tries=0; tries<cs.length && !q; tries++){ q=genFor(cs[ci%cs.length], level, R); ci++; } }
      if (!q && bank.length) { q={...R.pick(bank)}; usedQ.add(q.id); }
      if (q){ if(!q.id) q.id=`G-${topic}-${kind[0]}${k}-${out.length}`; q.l = (level==="case"||level==="hots")?level:q.l; out.push(q); }
    }
  }
  return out;
}
function genRevision(concepts, per=2, seed=Date.now()){
  const R=rng(seed), out=[];
  for (const c of concepts){
    for (let x=0;x<per;x++){ let q = G[c] ? genFor(c, x===0?"easy":"medium", R) : null;
      if (!q){ const b=Q.filter(b=>b.c.includes(c)); if (b.length) q={...R.pick(b)}; }
      if (q){ q.id = q.id || `R-${c}-${seed%100000}-${x}`; out.push(q); } }
  }
  return out;
}
