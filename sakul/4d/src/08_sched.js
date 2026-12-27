/* ===== 08 ZAMAN: iş programı → ilerleme; güncelleme döngüsü, makineler, vinçler, işçiler, takip odağı, olaylar ===== */
let TASKS=[],BYCODE={},T0=null,T1=null,NDAYS=1,CUR=0,MODE='plan',STATUS=null,PC={};
let FLOORSEL=null,LAYSOLO=false,GXRAY=false,SECON=false;const LAYVIS={};const LAYON=k=>LAYVIS[k]!==false;
function setProgram(T){TASKS=T;BYCODE={};const blocks=BL;let auto=0;
 T.forEach(t=>{if(t.sum)return;if(!t.code&&!t.hazir){t.code=matchCode(t.n,blocks);if(t.code)auto++,t.auto=true}if(!t.code)return;t.code.split(/[;,]/).map(s=>s.trim()).filter(Boolean).forEach(c=>(BYCODE[c]||(BYCODE[c]=[])).push(t))});
 const ds=T.filter(t=>!t.sum);T0=new Date(Math.min(...ds.map(t=>t.s)));T1=new Date(Math.max(...ds.map(t=>t.f)));NDAYS=Math.max(1,Math.round((T1-T0)/DAYMS)+1);
 const acts=ds.filter(t=>t.act!==null&&t.act!==undefined);STATUS=T.durum&&acts.length?T.durum:acts.length?new Date(Math.max(...acts.map(t=>(t.af||t.as||t.s).getTime()))):null;return{n:ds.length,auto,kodsuz:ds.filter(t=>!t.code).length}}
function tP(t){const s=t.s.getTime(),f=t.f.getTime()+DAYMS;let p=clamp((CUR-s)/(f-s));
 if(MODE==='gercek'&&t.act!==null&&t.act!==undefined){const as=(t.as||t.s).getTime(),su=STATUS?STATUS.getTime()+DAYMS:CUR,st=t.act>=1&&t.af&&TASKS.durum?Math.min(su,t.af.getTime()+DAYMS):su;if(CUR>=st)p=t.act;else p=t.act*clamp((CUR-as)/Math.max(DAYMS,st-as))}return p}
const FALLBACK={'IKSA.BASLIK':['IKSA'],'GROBETON':['RADYE'],'YALITIM.TEMEL':['RADYE'],'BODRUM.YALITIM':['BODRUM.KABA'],'BODRUM.DOSEME':['BODRUM.KABA'],'BODRUM.INCE':['BODRUM.MAKINE'],'SUCEKME':['KAZI.1'],'CEKME':['JETGROUT']};
function PR(code){if(code in PC)return PC[code];if(PRJ&&PRJ.uretilen)return PC[code]=PRU(code);let v=null;const L=BYCODE[code];if(L){v=0;let w=0;L.forEach(t=>{const d=(t.f-t.s)/DAYMS+1;v+=tP(t)*d;w+=d});v/=w}
 else{const m=code.match(/^([^.]+)\.(\d\d)\.([A-Z]+)$/);if(m){const b=BL.find(x=>x.kod===m[1]);const k=+m[2],n=b?b.n:1;
   const wl=BYCODE[`${m[1]}.*.${m[3]}`]||BYCODE[`*.*.${m[3]}`];if(wl){const f=wl.reduce((a,t)=>a+tP(t),0)/wl.length;v=clamp(f*n-k)}
   else if(m[3]!=='KABA'){const gi=BYCODE[`${m[1]}.*.INCE`]||BYCODE[`${m[1]}.INCE`];if(gi){const f=gi.reduce((a,t)=>a+tP(t),0)/gi.length;const si=STAGES.indexOf(m[3]);v=clamp((f*n-k)*STAGES.length-si)}}}
  if(v===null&&FALLBACK[code])for(const c of FALLBACK[code]){if(BYCODE[c]){v=PR(c);break}}
  if(v===null){const kz=code.match(/^KAZIK\./);if(kz&&BYCODE['KAZIK'])v=PR('KAZIK')}
  if(v===null)v=CUR>=(T1?T1.getTime()+DAYMS:0)?1:0}
 return PC[code]=v}
/* --- güncelleme --- */
let WORK=[],FOC=null,ACTIVE=[];const pumpT=pumpTruck(),mixT=[mixer(),mixer()];MACH.add(pumpT,...mixT);
function update(){const kazi0=ITOP;R.shadowMap.needsUpdate=true;PC={};WORK=[];ACTIVE=[];let pour=null;const tops={};
 REG.forEach(r=>{const p=PR(r.code);r.apply(p);if(r.work){const w=r.work(p);if(w&&w.length){WORK.push(...w.map(q=>({q,r})));if(!r.always&&!r.code.startsWith('_'))ACTIVE.push({r,p})}}
  if(r.pour&&!pour)pour=r.pour(p);if(r.top&&r.block){const t=r.top(p);if(t!==null&&t!==undefined)tops[r.block]=Math.max(tops[r.block]||0,t)}});
 if(Math.abs(kazi0-ITOP)>0.04)return update();// kazı kotu değişti: ona bakan elemanlar yeni kotla bir kez daha hesaplanır
 // vinçler
 BL.forEach((b,i)=>{if(!b.crane)return;const c=b.crane,on=PR('BODRUM.KABA')>0&&PR(b.kod+'.CEPHE')<0.7&&LAYON('santiye');c.visible=on;if(on){const t=tops[b.kod]||0;setCrane(c,Math.max(34,t+16),(CAPTURE?0:ANIM*0.00008)+DAYN()*0.41+i*2.1,14+10*hsh(DAYN()|0,i),t+3)}c.userData.ring.visible=on&&LAYON('vincCember')});
 // beton pompası ve mikserler
 const pv=!!pour&&LAYON('santiye');pumpT.visible=pv;mixT.forEach(m=>m.visible=pv);
 if(pour){pumpT.position.set(pour.x,0,pour.z);const u=pumpT.userData,hh=Math.max(0,pour.y);u.segs[0].rotation.x=-(0.55+Math.min(0.75,hh/45));u.segs[1].rotation.x=0.35+Math.min(0.9,hh/40)*0.2;u.segs[2].rotation.x=pour.y<0?1.0:0.7;
  mixT[0].position.set(pour.x-4,0,pour.z-0.5);mixT[1].position.set(pour.x+6,0,pour.z-2);mixT[1].rotation.y=Math.PI/2}
 const wv=w=>{const r=w.r,fs=FLOORSEL;if(fs&&r.block===fs.b.kod&&r.floor!==undefined&&r.floor>fs.k)return false;if(r.inside)return SECON||(fs&&r.block===fs.b.kod&&r.floor===fs.k);return true};
 workers(LAYON('santiye')?WORK.filter(wv).map(w=>w.q):[]);
 // takip odağı: aktif işlerin ağırlık merkezi
 const pts=WORK.filter(w=>!w.r.inside||ACTIVE.length<3).map(w=>w.q);if(pts.length){const c=new THREE.Vector3();pts.forEach(q=>c.add(new THREE.Vector3(q[0],q[1],q[2])));c.divideScalar(pts.length);let r=0;
  pts.forEach(q=>r=Math.max(r,Math.hypot(q[0]-c.x,q[1]-c.y,q[2]-c.z)));ACTIVE.forEach(a=>r=Math.max(r,a.r.focusR||0));FOC={c,r}}else FOC=null;
 flags();layers();if(typeof onUpdate==='function')onUpdate()}
const DAYN=()=>(CUR-T0.getTime())/DAYMS;let ANIM=0;
/* --- olay bayrakları --- */
const FLAGS=[];const FG=newGrp('olaylar',S);
function flagTex(kod,bas,col){return tex(cnv(512,160,(g,w,h)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.lineTo(w-30,0);g.lineTo(w,h/2);g.lineTo(w-30,h);g.lineTo(0,h);g.fill();g.fillStyle='#fff';g.font='bold 54px sans-serif';g.fillText(kod,22,64);g.font='30px sans-serif';g.fillText(bas.slice(0,26),22,118)}),1)}
function buildFlags(){while(FG.children.length)FG.remove(FG.children[0]);FLAGS.length=0;(PRJ.olaylar||[]).forEach(e=>{const d=toD(e.tarih);if(!d)return;const col=/^HT/.test(e.kod)?'#c23a2e':/^VO/.test(e.kod)?'#2f6fb1':/^NCR/.test(e.kod)?'#d68a00':'#555';
 const g=new THREE.Group();const[x,y,z]=e.konum||[SITEC.x,0,SITEC.z];g.position.set(x,y,z);FG.add(g);part(new THREE.CylinderGeometry(0.06,0.06,9,6),MT.dark,0,4.5,0,g);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:flagTex(e.kod,e.baslik,col),depthTest:true,toneMapped:false}));sp.scale.set(7,2.2,1);sp.position.set(3.6,9,0);sp.center.set(0.08,0.5);g.add(sp);
 info(sp,{baslik:e.kod+' – '+e.baslik,satirlar:[fmtD(d),e.ozet||''],olay:e});info(g.children[0],sp.userData.info);FLAGS.push({g,d,e,sp})})}
function flags(){FLAGS.forEach(f=>{const on=CUR>=f.d.getTime()&&LAYON('olaylar');f.g.visible=on;const age=(CUR-f.d.getTime())/DAYMS;const s=on&&age<30?1.25:1;f.sp.scale.set(7*s,2.2*s,1)})}
/* --- katman görünürlüğü (kayıtlı nesneler REG'den sonra) --- */
function layers(){Object.entries(LAYERS).forEach(([k,objs])=>{if(LAYVIS[k]===false)objs.forEach(o=>o.visible=false)});
 if(FLOORSEL){const{b,k}=FLOORSEL;BL.forEach(x=>{if(!x.FL)return;x.FL.forEach((F,i)=>{if(x!==b)return;if(i>k)F.g.visible=false;else if(i===k){F.s.visible=F.sf.visible=F.sc.visible=F.pr.visible=false}});(x.INT||[]).forEach(F=>{if(x===b&&F.k>k)F.g.visible=false});if(x===b&&x.crane&&FLOORSEL)x.crane.visible=false;if(x===b&&x.liftG)x.liftG.visible=false;if(x===b&&x.root)x.root.children.forEach(c=>{if(c.userData.roof)c.visible=false})})}}
