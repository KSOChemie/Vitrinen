/* Einfacher 3D-Betrachter für Kristallstrukturen (Kugel-Stab-Modell).
   Kristall(root,{atoms:[[el,x,y,z],...], bonds:[[i,j],...], el:{Na:{c:'#..',r:.5,n:'Natrium-Ion'}}, cell:[[x,y,z]...]})
   Ziehen zum Drehen; Schaltfläche für automatisches Drehen. */
(function(){
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.Kristall=function(root,o){
const BT={c:['rgba(201,211,220,.85)','Elektronenpaarbindung',0],k:['rgba(242,193,78,.9)','koordinative Bindung',0],i:['rgba(154,167,179,.45)','benachbarte Ionen (Ionenbindung)',0],h:['rgba(201,211,220,.6)','Wasserstoffbrücke',1]};
const used=[...new Set((o.bonds||[]).map(b=>b[2]||'c'))];
root.innerHTML=`<div class="kr"><canvas></canvas><button type="button" class="ghost kr-play">Drehen anhalten</button></div><div class="kr-leg">${Object.entries(o.el).map(([k,v])=>`<span><i style="background:${v.c}"></i>${esc(v.n)}</span>`).join('')}${used.map(t=>`<span><b class="kr-line" style="border-top:3px ${BT[t][2]?'dashed':'solid'} ${BT[t][0]}"></b>${BT[t][1]}</span>`).join('')}${o.legendExtra||''}</div>`;
const cv=root.querySelector('canvas'),ctx=cv.getContext('2d'),btn=root.querySelector('.kr-play');
const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
let auto=!red,ay=o.ay??.6,ax=o.ax??-.35,W,H,drag=null;
btn.textContent=auto?'Drehen anhalten':'Automatisch drehen';
const A=o.atoms;let cx=0,cy=0,cz=0;A.forEach(a=>{cx+=a[1];cy+=a[2];cz+=a[3]});cx/=A.length;cy/=A.length;cz/=A.length;
let R=0;A.forEach(a=>R=Math.max(R,Math.hypot(a[1]-cx,a[2]-cy,a[3]-cz)));
function size(){const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);W=r.width;H=r.height;draw()}
function proj(x,y,z){x-=cx;y-=cy;z-=cz;
let c=Math.cos(ay),s=Math.sin(ay);let x1=c*x+s*z,z1=-s*x+c*z;
c=Math.cos(ax);s=Math.sin(ax);let y1=c*y-s*z1,z2=s*y+c*z1;
const k=Math.min(W,H)/(2*R+1.6)*(o.zoom||1);return[W/2+x1*k,H/2-y1*k,z2,k]}
function draw(){if(!W)return;ctx.clearRect(0,0,W,H);
const P=A.map(a=>proj(a[1],a[2],a[3]));
const items=[];
(o.cell||[]).forEach(([i,j])=>{});
if(o.cellEdges)o.cellEdges.forEach(([p,q])=>{const a=proj(...p),b=proj(...q);items.push({z:(a[2]+b[2])/2-50,f:()=>{ctx.strokeStyle='rgba(154,167,179,.35)';ctx.setLineDash([4,4]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.setLineDash([])}})});
(o.bonds||[]).forEach(([i,j,t])=>{t=t||'c';const a=P[i],b=P[j];items.push({z:(a[2]+b[2])/2-.01,f:()=>{ctx.strokeStyle=BT[t][0];ctx.lineWidth=t==='h'?1.5:t==='i'?Math.max(1.5,a[3]*.07):Math.max(2,a[3]*.12);if(t==='h')ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.setLineDash([])}})});
A.forEach((a,i)=>{const p=P[i],e=o.el[a[0]];items.push({z:p[2],f:()=>{const r=e.r*p[3];const g=ctx.createRadialGradient(p[0]-r*.35,p[1]-r*.35,r*.1,p[0],p[1],r);g.addColorStop(0,'#fff');g.addColorStop(.25,e.c);g.addColorStop(1,shade(e.c));ctx.fillStyle=g;ctx.beginPath();ctx.arc(p[0],p[1],r,0,7);ctx.fill()}})});
items.sort((u,v)=>u.z-v.z).forEach(t=>t.f())}
function shade(c){const v=c.match(/\w\w/g).map(h=>Math.round(parseInt(h,16)*.45));return'rgb('+v.join(',')+')'}
cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,ay,ax];cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag)return;ay=drag[2]+(e.clientX-drag[0])*.01;ax=Math.max(-1.5,Math.min(1.5,drag[3]+(e.clientY-drag[1])*.01));draw()});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
btn.addEventListener('click',()=>{auto=!auto;btn.textContent=auto?'Drehen anhalten':'Automatisch drehen'});
new ResizeObserver(size).observe(cv);
let last=performance.now();(function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(auto&&!drag){ay+=dt*.35;draw()}requestAnimationFrame(loop)})(last);
};
})();
