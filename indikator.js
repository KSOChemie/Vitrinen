/* Gemeinsame Bibliothek für die Indikator-Seiten.
   Farben werden physikalisch berechnet: Absorptionsspektrum -> durchgelassenes Licht
   -> CIE-Normspektralwerte (Näherung nach Wyman, Sloan & Shirley 2013) -> sRGB. */
(function(){
const g=(l,m,s1,s2)=>{const s=l<m?s1:s2;return Math.exp(-.5*((l-m)/s)**2)};
const cx=l=>1.056*g(l,599.8,37.9,31)+.362*g(l,442,16,26.7)-.065*g(l,501.1,20.4,26.2);
const cy=l=>.821*g(l,568.8,46.9,40.5)+.286*g(l,530.9,16.3,31.1);
const cz=l=>1.217*g(l,437,11.8,36)+.681*g(l,459,26,13.8);
const toLin=([X,Y,Z])=>[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z];
const LS=[];for(let l=380;l<=730;l+=5)LS.push(l);
const white=toLin(LS.reduce((a,l)=>[a[0]+cx(l),a[1]+cy(l),a[2]+cz(l)],[0,0,0]));
const gam=v=>{v=Math.max(0,Math.min(1,v));return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))};
function colorOf(A){let X=0,Y=0,Z=0;for(const l of LS){const t=10**(-A(l));X+=t*cx(l);Y+=t*cy(l);Z+=t*cz(l)}
const c=toLin([X,Y,Z]);return `rgb(${gam(c[0]/white[0])},${gam(c[1]/white[1])},${gam(c[2]/white[2])})`}
const band=(l,m,w)=>Math.exp(-((l-m)**2)/(2*w*w));
/* Anteile der Formen eines Systems mit mehreren pKS-Werten */
function fractions(pKs,pH){const t=[1];let s=0;for(let k=0;k<pKs.length;k++){s+=pKs[k];t.push(10**((k+1)*pH-s))}const S=t.reduce((a,b)=>a+b,0);return t.map(v=>v/S)}
/* Farbe einer Mischung: Beer-Lambert pro Farbkanal (Rot, Grün, Blau) mit den Reinfarben der Formen */
const lin=v=>Math.max(.004,(v/255)**2.2);
const chA=rgb=>rgb.map(v=>-Math.log10(lin(v)));
function mixColor(sys,pH){const A=[0,0,0];for(const s of sys){const f=fractions(s.pKs,pH);s.forms.forEach((fo,i)=>{const a=chA(fo.rgb);for(let k=0;k<3;k++)A[k]+=(s.k??1)*f[i]*a[k]})}
return 'rgb('+A.map(a=>Math.round(255*Math.min(1,10**(-a))**(1/2.2))).join(',')+')'}
/* Absorbanz einer Mischung bei pH */
function absorb(sys,pH){const parts=sys.map(s=>({s,f:fractions(s.pKs,pH)}));
return l=>{let a=0;for(const{s,f}of parts)s.forms.forEach((fo,i)=>{if(fo.eps)a+=s.c*f[i]*fo.eps*band(l,fo.lam,fo.w)});return a}}
const wl=l=>{const s=[[380,'#6a3cc0'],[440,'#3c5be0'],[490,'#2fb2d0'],[530,'#3fbf4f'],[575,'#e0d43a'],[600,'#f0942c'],[650,'#e03c2c'],[700,'#9e1f1f']];for(let i=1;i<s.length;i++)if(l<=s[i][0])return s[i-1][1];return s[s.length-1][1]};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

window.Indikator=function(root,opt){
const sys=opt.systems,show=opt.barSystem??0,lo=opt.min??0,hi=opt.max??14;
const formColor=fo=>'rgb('+fo.rgb.join(',')+')';
root.innerHTML=`
<div class="ind-top">
<svg class="ind-beaker" viewBox="0 0 120 150" aria-hidden="true"><path class="liq" d="M14 46 H106 V132 Q106 142 96 142 H24 Q14 142 14 132 Z"/><path d="M8 10 H112 M14 10 V132 Q14 142 24 142 H96 Q106 142 106 132 V10" fill="none" stroke="#c9d3dc" stroke-width="3" stroke-linecap="round"/><path d="M22 54 V128" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/></svg>
<div><div class="ind-ph"></div>${opt.chips?'<div class="ind-chips"></div>':'<div class="ind-bar"></div><p class="ind-note">'+esc(opt.barNote||'Anteile der verschiedenen Formen')+'</p>'}</div></div>
<div class="ind-tubes" role="group" aria-label="Reagenzgläser"></div>
<div class="ctrl"><label>pH <input type="range" min="${lo}" max="${hi}" step="0.1" value="${opt.start??7}"></label></div>
<div class="ind-spec"><svg aria-label="Absorptionsspektrum"></svg></div>`;
const chips=root.querySelector('.ind-chips'),r=root.querySelector('input'),liq=root.querySelector('.liq'),ph=root.querySelector('.ind-ph'),bar=root.querySelector('.ind-bar'),tubes=root.querySelector('.ind-tubes'),sp=root.querySelector('.ind-spec svg');
const tpH=opt.tubes||[1,2,3,4,5,6,7,8,9,10,11,12];
tubes.innerHTML=tpH.map(p=>`<button type="button" data-ph="${p}" aria-label="pH ${p.toFixed(1)}"><span style="background:${mixColor(sys,p)}"></span><small>${p.toFixed(1)}</small></button>`).join('');
tubes.addEventListener('click',e=>{const b=e.target.closest('button');if(b){r.value=b.dataset.ph;upd()}});
const fcols=sys[show].forms.map(formColor);const dark=c=>{const v=c.match(/\d+/g).map(Number);return .299*v[0]+.587*v[1]+.114*v[2]<120};
let A,col;
function spec(){const W=sp.clientWidth,H=sp.clientHeight;if(!W)return;const L=38,R=10,T=10,B=50,x=l=>L+(l-380)/(720-380)*(W-L-R);
let mx=0;for(let l=380;l<=720;l+=4)mx=Math.max(mx,A(l));const top=Math.max(opt.specMax||1.1,mx*1.05),y=a=>T+(1-a/top)*(H-T-B);
let d='';for(let l=380;l<=720;l+=4)d+=(l===380?'M':'L')+x(l).toFixed(1)+' '+y(A(l)).toFixed(1);
let strip='';for(let l=380;l<720;l+=10)strip+=`<rect x="${x(l).toFixed(1)}" y="${H-B+6}" width="${(x(l+10)-x(l)+.5).toFixed(1)}" height="8" fill="${wl(l+5)}"/>`;
const ticks=(W<520?[400,500,600,700]:[400,450,500,550,600,650,700]).map(l=>`<text x="${x(l)}" y="${H-B+28}" text-anchor="middle">${l}</text>`).join('');
sp.innerHTML=`<g font-family="Atkinson Hyperlegible,sans-serif" font-size="12" fill="#9aa7b3">${strip}${ticks}<text x="${(L+W-R)/2}" y="${H-2}" text-anchor="middle">Wellenlänge in nm</text><text x="12" y="${T+8}" transform="rotate(-90 12 ${T+8})" text-anchor="end">Absorption</text><line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="#2a343e"/><path d="${d}" fill="none" stroke="${/^rgb\((2[3-5]\d),(2[3-5]\d),(2[3-5]\d)\)$/.test(col)?'#9aa7b3':col}" stroke-width="3" stroke-linejoin="round"/></g>`}
function upd(){const p=+r.value;A=absorb(sys,p);col=mixColor(sys,p);liq.setAttribute('fill',col);
const label=opt.label?opt.label(p):'';ph.innerHTML='pH '+p.toFixed(1)+(label?'<small>'+esc(label)+'</small>':'');
if(chips){chips.innerHTML=sys.map(s=>`<span><i style="background:${mixColor([{...s,k:1}],p)}"></i>${esc(s.name)}</span>`).join('')}
else{const f=fractions(sys[show].pKs,p);
bar.innerHTML=f.map((v,i)=>{const pc=Math.round(v*100);return `<div style="width:${v*100}%;background:${fcols[i]};color:${dark(fcols[i])?'#fff':'#0e1318'}">${pc>=24?esc(sys[show].forms[i].name)+' '+pc+' %':''}</div>`}).join('')}
tubes.querySelectorAll('button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.ph-p)<.05));
spec()}
r.addEventListener('input',upd);new ResizeObserver(spec).observe(sp);upd();
};
window.Indikator.colorOf=colorOf;window.Indikator.mixColor=mixColor;window.Indikator.fractions=fractions;window.Indikator.absorb=absorb;
})();
