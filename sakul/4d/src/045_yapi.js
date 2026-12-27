/* ===== 04b ÇİZİMDEN KURULAN YAPI: her katın kendi sınırı, duvarı, penceresi; temel, çatı, çevre =====
   Blok alanları: kot[] (katların alt kotları, bodrumlar dâhil, son eleman çatı), nb (bodrum sayısı), n (zemin dâhil kat), PLK{kat:plan}. */
const DISCEPHE={dolu:'Sıvalı duvar ve pencere',cam:'Giydirme cam cephe',panel:'Sandviç panel'};
const MTX={siva:SM({color:'#c2b7a0',roughness:0.95}),panel:SM({color:'#a3afb6',roughness:0.45,metalness:0.35}),cerceve:SM({color:'#4a4f54',roughness:0.45,metalness:0.4}),kiremit:SM({color:'#a24b33',roughness:0.85})};
/* kenar boyunca kutu: a→b (saat yönü tersine), içe i0..i1 (eksi = dışarı) */
const kenarQ=(a,b,i0,i1)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;return[[a[0]+nx*i0,a[1]+ny*i0],[b[0]+nx*i0,b[1]+ny*i0],[b[0]+nx*i1,b[1]+ny*i1],[a[0]+nx*i1,a[1]+ny*i1]]};
const halka=(p,i0,i1)=>Object.assign(i0?kaydir(p,i0):p.slice(),{delik:[kaydir(p,i1)]});
const icinde=(x,y,D)=>D.some(p=>inPoly(x,y,p));
const uzaklik=(x,y,D)=>{let m=1e9;D.forEach(p=>p.forEach((a,i)=>{const b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));m=Math.min(m,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y))}));return m};

/* cephe açıklıkları: dış sınırın her kenarında pencere ve kapıların yeri */
function aciklikBul(kat,o){const S2=[];kat.dis.forEach(p=>p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)return;const dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L,l=[];
  const ek=(q,r,tur)=>{const m=[(q[0]+r[0])/2-a[0],(q[1]+r[1])/2-a[1]],d=Math.abs(-m[0]*dy+m[1]*dx),w=Math.hypot(r[0]-q[0],r[1]-q[1]);if(d>0.5||w<0.3||Math.abs(((r[0]-q[0])*dx+(r[1]-q[1])*dy)/w)<0.95)return;const t0=(q[0]-a[0])*dx+(q[1]-a[1])*dy,t1=(r[0]-a[0])*dx+(r[1]-a[1])*dy,x0=Math.max(0.02,Math.min(t0,t1)),x1=Math.min(L-0.02,Math.max(t0,t1));if(x1-x0>0.3)l.push([x0,x1,tur])};
  kat.pencere.forEach(w=>ek(w.a,w.b,'p'));kat.kapilar.forEach(k=>ek(k[0],k[1],'k'));l.sort((x,y)=>x[0]-y[0]);const m=[];l.forEach(x=>{const s=m[m.length-1];if(s&&x[0]<s[1]-0.05){if(s[2]===x[2])s[1]=Math.max(s[1],x[1])}else m.push(x)});S2.push({a,b,L,dx,dy,l:m})}));
 if(o.temsili&&!S2.some(s=>s.l.some(x=>x[2]==='p')))S2.forEach(s=>{const ad=o.bant?1.35:3.2,w=o.bant?1.35:1.6,n=Math.floor((s.L-0.8)/ad);for(let i=0;i<n;i++){const c=s.L/2+(i-(n-1)/2)*ad,x=[c-w/2,c+w/2,'p'];if(!s.l.some(y=>y[0]<x[1]+0.2&&y[1]>x[0]-0.2))s.l.push(x)}s.l.sort((x,y)=>x[0]-y[0])});
 return S2}

function buildYapi(b){const M=b.M,NF=b.n,NB=b.nb,TOP=b.kot[NF+NB];b.TOP=TOP;b.FL=[];const root=new THREE.Group();G0.add(root);b.root=root;const kat=k=>b.KAT[k];
 const KK=k=>`${b.kod}.${katKod(k)}.KABA`,fp0=b.PL.foot,cx=(fp0[0]+fp0[1])/2,cz=(fp0[2]+fp0[3])/2;const grp=(y,l)=>{const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(0,y,0));root.add(g);if(l)lay(l,g);return g};
 const TPL={};const delikli=(p,k)=>{const d=[];const PL=k<NF-1&&katPL(b,k);if(PL)PL.merdiven.forEach(m=>{if(m.p.every(q=>inPoly(q[0],q[1],p)))d.push(m.p)});return d.length?Object.assign(p.slice(),{delik:d}):p};
 for(let k=-NB;k<NF;k++){const y0=lvY(b,k),h=lvH(b,k),ys=h-b.slab,K=kat(k),U=k+1<NF?kat(k+1):null,PL=katPL(b,k),key=[K.no,U?U.no:'-',h.toFixed(3),k<0?'b':k===0?'z':''].join('|');
  const T=TPL[key]||(TPL[key]=(()=>{const v=MB(),vf=MB(),s=MB(),sf=MB(),sc=MB(),mr=MB();[...PL.perde,...PL.kolon].forEach(p=>{const q=polyArea(p)<0?p.slice().reverse():p;v.add(prism(q,0,ys,2.4));vf.add(prism(kaydir(q,-0.05),0,ys,2.4))});
   K.dis.forEach(p=>{if(k<0)v.add(prism(halka(p,0,0.3),0,ys,2.4));else v.add(prism(halka(p,0,0.28),ys-0.35,ys,2.4));s.add(prism(delikli(p,k),ys,h,4));sf.add(prism(p,ys-0.05,ys,2.4));if(k===0&&!NB)s.add(prism(p,-0.15,0,4));if(k>=0)sc.add(prism(halka(p,-0.64,-0.6),0.3,h+1.3,4))});
   if(U)U.dis.forEach(p=>s.add(prism(delikli(p,k),ys+0.004,h-0.004,4)));PL.balc.forEach(p=>s.add(prism(polyArea(p)<0?p.slice().reverse():p,k?-b.slab:-0.1,-0.01,2.4)));
   // merdiven kolları: basamaklar çizimdeki yerinde, yükseklik kat yüksekliğine bölünür
   if(k<NF-1){let n=PL.merdiven.reduce((a,m)=>a+m.m.length,0),i=0;PL.merdiven.forEach((m,mi)=>{const l=mi%2?m.m.slice().reverse():m.m,a=m.m[1][0]-m.m[0][0],c=m.m[1][1]-m.m[0][1],d=Math.hypot(a,c);l.forEach(q=>{i++;const y=h*i/n,g=new THREE.BoxGeometry(m.l,0.17,d);g.rotateY(-m.t);g.translate(q[0],y-0.085,q[1]);mr.add(g)})})}
   return{v:v.geo(),vf:vf.geo(),s:s.geo(),sf:sf.geo(),sc:sc.geo(),mr:mr.empty?null:mr.geo()}})());
  const g=grp(y0,'tasiyici'),mk=(geo,m,sh=true)=>{const o=new THREE.Mesh(geo,m);o.castShadow=sh;o.receiveShadow=true;g.add(o);return o};
  const F={g,y0,h,v:mk(T.v,MT.conc),vf:mk(T.vf,MT.ply),s:mk(T.s,MT.slab),sf:mk(T.sf,MT.ply),sc:mk(T.sc,MT.screen,false),mr:T.mr?mk(T.mr,MT.conc):null};
  info(F.v,{baslik:`${b.ad} ${katAd(k)} – taşıyıcı sistem`,satirlar:[`Kat alanı ${K.alan.toFixed(0)} m², alt kot ${y0>=0?'+':'−'}${Math.abs(y0).toFixed(2)}, yükseklik ${h.toFixed(2)} m`,K.kaynak],kod:KK(k)});info(F.s,F.v.userData.info);
  const pr=[];K.dis.forEach(p=>{const q=polyBB(p),st=Math.max(1.6,Math.sqrt(K.alan/500));for(let u=q[0]+0.8;u<q[1];u+=st)for(let w=q[2]+0.8;w<q[3];w+=st)if(inPoly(u,w,p))pr.push([u,0,ys-0.05,w])});const pg=new THREE.Group();g.add(pg);cyl(pr,0.04,MT.steel,pg,5,false);F.pr=pg;b.FL.push(F);
  const ust=j=>j<NF?PR(KK(j)):PR(b.kod+'.CATI');
  reg(KK(k),p=>{g.visible=p>0;if(!(p>0))return;F.vf.visible=p>0.02&&p<0.4;F.v.visible=p>=0.3;F.sf.visible=p>=0.35&&p<0.9;F.s.visible=p>=0.85;if(F.mr)F.mr.visible=p>=0.95;F.pr.visible=p>=0.35&&ust(k+2)<0.5&&!(p>=1&&ust(k+1)>=1);F.sc.visible=k>=0&&ust(k+1)<1&&PR(b.kod+'.CEPHE')<=0&&LAYON('santiye')},
   {work:p=>{if(!between(p,0,1)||!pr.length)return[];const y=y0+(p>=0.85?h:0),r=[];for(let i=0;i<7;i++){const q=pr[Math.floor(hsh(i,k+20)*pr.length)];const[x,z]=P2W(b,q[0],q[3]);r.push([x,y,z])}return r},top:p=>p>0?y0+h*(p>=0.85?1:Math.min(1,p*1.3)):null,
    pour:p=>{if(!between(p,0.75,0.92))return null;const q=P2W(b,cx,fp0[2]-10);return{x:q[0],z:q[1],y:y0+h}},name:`${b.ad} ${katAd(k)} kaba yapı`,block:b.kod,floor:k})}
 // çatı ve teraslar
 const RG=grp(0,'tasiyici');RG.userData.roof=true;const rb=MB(),gr=MB(),kr=MB();for(let k=0;k<NF;k++){const K=kat(k),U=k+1<NF?kat(k+1):null,y=lvY(b,k)+lvH(b,k),tepe=!U;
  if(U&&K.alan<U.alan*1.03+4&&K.dis.every(p=>p.every(q=>icinde(q[0],q[1],U.dis)||uzaklik(q[0],q[1],U.dis)<0.6)))continue;if(tepe&&b.cati==='kirma')continue;
  K.dis.forEach(p=>{p.forEach((a,i)=>{const c=p[(i+1)%p.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.round(L));let s=-1;for(let j=0;j<=n;j++){const t=(j+0.5)/n,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t,ac=j<n&&(tepe||(!icinde(x,z,U.dis)&&uzaklik(x,z,U.dis)>0.6));if(ac&&s<0)s=j;if(!ac&&s>=0){const P=t2=>[a[0]+(c[0]-a[0])*t2/n,a[1]+(c[1]-a[1])*t2/n];rb.add(prism(kenarQ(P(s),P(j),0,0.22),y,y+(tepe?b.parapet:1.05),2.4));s=-1}}});if(tepe)gr.add(prism(kaydir(p,0.22),y,y+0.12,3))})}
 if(b.cati==='kirma')kat(NF-1).dis.forEach(p=>{const s=kaydir(p,-0.6);const ok=d=>{const q=kaydir(s,d);return polyArea(q)>0.02&&q.every((a,i)=>{const c=q[(i+1)%q.length],a0=s[i],c0=s[(i+1)%s.length];return(c[0]-a[0])*(c0[0]-a0[0])+(c[1]-a[1])*(c0[1]-a0[1])>=-1e-6})};let lo=0,hi=60;for(let i=0;i<24;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m}const d=lo*0.995,q=kaydir(s,d),y=TOP,H2=Math.min(d*0.33,5);b.catiH=H2;
   const P=[],E2=(A,B2,C2)=>P.push(...A,...B2,...C2);s.forEach((a,i)=>{const j=(i+1)%s.length,c=s[j],a1=q[i],c1=q[j];E2([a[0],y,a[1]],[a1[0],y+H2,a1[1]],[c[0],y,c[1]]);E2([c[0],y,c[1]],[a1[0],y+H2,a1[1]],[c1[0],y+H2,c1[1]])});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();kr.add(g);if(polyArea(q)>0.05)kr.add(prism(q,y+H2-0.05,y+H2,2));kr.add(prism(s,y-0.02,y+0.06,2))});
 const eq=(m,mat)=>{if(m.empty)return null;const o=m.mesh(mat);RG.add(o);info(o,{baslik:b.ad+' çatı',satirlar:[b.cati==='kirma'?'Kırma çatı, eğim %33 (varsayım)':'Teras çatı'],kod:b.kod+'.CATI'});return o};eq(rb,MT.concD);const gm=eq(gr,MT.gravel);eq(kr,MTX.kiremit);
 reg(b.kod+'.CATI',p=>{RG.visible=p>0;if(gm)gm.visible=p>0.6},{top:p=>p>0?TOP+2:null,name:b.ad+' çatı',block:b.kod,work:p=>{if(!between(p,0,1))return[];const q=P2W(b,cx,cz);return[[q[0],TOP,q[1]],[q[0]+2,TOP,q[1]+1]]}});
 // cephe: katlar alttan üste, her katta kenar kenar
 const FG=grp(0,'cephe'),L={sv:[],gl:[],cr:[],sp:[],mu:[],rl:[],ar:[]},END={sv:[],gl:[],cr:[],sp:[],mu:[],rl:[],ar:[]};const kutu=(l,s,t0,t1,y0,y1,d0,d1)=>{if(t1-t0<0.01||y1-y0<0.01)return;const t=(t0+t1)/2,d=(d0+d1)/2;l.push([s.a[0]+s.dx*t+s.dy*d,(y0+y1)/2,s.a[1]+s.dy*t-s.dx*d,t1-t0,y1-y0,Math.abs(d1-d0),-Math.atan2(s.dy,s.dx)])};
 for(let k=0;k<NF;k++){const y=lvY(b,k),h=lvH(b,k),K=kat(k),alt=k===0?-0.15:0,/* plan penceresizse duvar doludur: temsilî pencere duvarın önünde durur */on=K.pencere.length?0:0.145,pa=b.penceA,pu=Math.min(b.penceU,h-b.slab-0.05);
  if(b.cephe==='cam')aciklikBul(K,{}).forEach(s=>{const n=Math.max(1,Math.round(s.L/1.35)),pw=s.L/n,gh=k===0?h-0.6:h-0.85,kp=s.l.filter(x=>x[2]==='k');for(let i=0;i<n;i++){const t=i*pw;if(!(k===0&&kp.some(x=>x[0]<t+pw-0.2&&x[1]>t+0.2)))kutu(L.gl,s,t+0.03,t+pw-0.03,y+0.05,y+0.05+gh,0.1,0.15);kutu(L.sp,s,t+0.02,t+pw-0.02,y+gh+0.07,y+h-0.02,0.09,0.15);kutu(L.mu,s,t-0.045,t+0.045,y,y+h,0.06,0.2)}kutu(L.mu,s,s.L-0.045,s.L+0.045,y,y+h,0.06,0.2)});
  else aciklikBul(K,{temsili:true,bant:b.cephe==='panel'}).forEach(s=>{let t=-0.02;const f=b.cephe==='panel'?L.sp:L.sv,D=b.cephe==='panel'?0.1:0.04,y1=y+h,A=b.cephe==='panel'?h*0.62:pa,U=b.cephe==='panel'?h*0.62+1.2:pu;s.l.forEach(x=>{kutu(f,s,t,x[0],y+alt,y1,0,D);if(x[2]==='k')kutu(f,s,x[0],x[1],y+2.2,y1,0,D);else{kutu(f,s,x[0],x[1],y+alt,y+A,0,D);kutu(f,s,x[0],x[1],y+U,y1,0,D);
     kutu(L.gl,s,x[0]+0.05,x[1]-0.05,y+A+0.05,y+U-0.05,-0.12+on,-0.09+on);if(on)kutu(L.ar,s,x[0]+0.03,x[1]-0.03,y+A+0.03,y+U-0.03,0.002,0.012);[[x[0],x[0]+0.06,A,U],[x[1]-0.06,x[1],A,U],[x[0],x[1],A,A+0.06],[x[0],x[1],U-0.06,U]].forEach(q=>kutu(L.cr,s,q[0],q[1],y+q[2],y+q[3],-0.14+on,-0.06+on));if(x[1]-x[0]>1.1){const m=(x[0]+x[1])/2;kutu(L.cr,s,m-0.03,m+0.03,y+A,y+U,-0.14+on,-0.06+on)}kutu(L.cr,s,x[0]-0.04,x[1]+0.04,y+A-0.04,y+A,-0.05,D+0.04)}t=x[1]});kutu(f,s,t,s.L+0.02,y+alt,y1,0,D)});
  // balkon korkulukları (binaya bitişik kenar hariç)
  katPL(b,k).balc.forEach(p=>{const q=polyArea(p)<0?p.slice().reverse():p;q.forEach((a,i)=>{const c=q[(i+1)%q.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]),mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(l<0.3||uzaklik(mx,mz,K.dis)<0.35)return;kutu(L.rl,{a,dx:(c[0]-a[0])/l,dy:(c[1]-a[1])/l},0,l,y,y+1.1,-0.05,-0.02)})});
  for(const x in L)END[x].push(L[x].length)}
 const ms={sv:MTX.siva,gl:MT.glass,cr:MTX.cerceve,sp:b.cephe==='panel'?MTX.panel:MT.spandrel,mu:MT.alu,rl:MT.rail,ar:MT.spandrel},IM={};for(const x in L)if(L[x].length){IM[x]=ibox(L[x],ms[x],FG,x!=='gl'&&x!=='rl');info(IM[x],{baslik:`${b.ad} dış cephe`,satirlar:[DISCEPHE[b.cephe],b.cephe==='cam'?'Modülasyon temsilîdir.':'Pencere yerleri plandan; denizlik ve lento yüksekliği kurulumdaki değerdir.'],kod:b.kod+'.CEPHE'})}
 reg(b.kod+'.CEPHE',p=>{FG.visible=p>0;const x=p*NF,f=Math.min(NF-1,Math.floor(x));b.facFloors=p>=1?NF:f;for(const i in IM){const E2=END[i],a=f?E2[f-1]:0;let n=p>=1?E2[NF-1]:Math.floor(a+(E2[f]-a)*(x-f));if(FLOORSEL&&FLOORSEL.b===b)n=Math.min(n,FLOORSEL.k>0?E2[FLOORSEL.k-1]:0);IM[i].count=n}},
  {work:p=>{if(!between(p,0,1))return[];const f=Math.min(NF-1,Math.floor(p*NF)),q=P2W(b,cx,fp0[2]-1.5);return[[q[0],lvY(b,f),q[1]]]},focusR:16,name:b.ad+' dış cephe',block:b.kod});
 if(b.vinc){const c=towerCrane();MACH.add(c);c.position.set(b.vinc[0],0,b.vinc[1]);b.crane=c}}

/* temel ve geri dolgu: bina sınırına göre */
const dunya=(b,p)=>{const q=p.map(([u,v])=>P2W(b,u,v));return polyArea(q)<0?q.reverse():q};
function buildTemel(GG){const rb=MB(),gb=MB(),mb=MB(),kb=MB(),D=[];BL.forEach(b=>{const K=b.KAT[-b.nb],PL=katPL(b,-b.nb),ya=b.kot[0]-(b.nb?0:0.15),yr=Math.min(ya,b.EX+0.7);K.dis.forEach(p=>{const q=kaydir(dunya(b,p),-0.5);gb.add(prism(q,b.EX-0.16,b.EX-0.06,6));mb.add(prism(q,b.EX-0.06,b.EX,6));rb.add(prism(q,b.EX,yr,4));if(!b.nb)kb.add(prism(halka(dunya(b,p),0,0.3),yr,ya,2.4))});if(!b.nb)[...PL.kolon,...PL.perde].forEach(p=>kb.add(prism(dunya(b,p),yr,ya,2.4)));D.push(...(b.nb?K:b.KAT[0]).dis.map(p=>dunya(b,p)))});
 const m=(x,mat,ad)=>{const o=x.mesh(mat);GG.add(o);info(o,ad);return o};const g=m(gb,MT.concD,{baslik:'Grobeton'}),y=m(mb,MT.memb,{baslik:'Temel su yalıtımı'}),r=m(rb,MT.slab,{baslik:'Radye temel',satirlar:['Kalınlık 70 cm, varsayım; statik projeden gelmez.'],kod:'RADYE'}),pd=kb.empty?null:m(kb,MT.conc,{baslik:'Temel perdesi ve kolon boyunları'});
 reg('GROBETON',p=>g.visible=p>0,{name:'Grobeton'});reg('YALITIM.TEMEL',p=>y.visible=p>0,{name:'Temel yalıtımı'});reg('RADYE',p=>{r.visible=p>0;r.scale.y=1;if(pd)pd.visible=p>=0.9},{name:'Temel',pour:p=>between(p,0,1)?{x:SITEC.x,z:H.z0-6,y:-2}:null,work:p=>between(p,0,1)?[[SITEC.x,EX+0.7,SITEC.z],[SITEC.x+3,EX+0.7,SITEC.z+2],[SITEC.x-3,EX+0.7,SITEC.z-1]]:[]});
 // geri dolgu: kazı ile bina arası
 const o=Object.assign([[H.x0,H.z0],[H.x1,H.z0],[H.x1,H.z1],[H.x0,H.z1]],{delik:D});const dg=new THREE.Mesh(prism(o,EX,-0.02,4),soilM[0]);dg.receiveShadow=true;GG.add(dg);info(dg,{baslik:'Geri dolgu',kod:'DOLGU'});reg('DOLGU',p=>dg.visible=p>0,{name:'Geri dolgu'})}

/* arsa: sert zemin, çim, ağaç (arsa sınırı çizimden; peyzaj temsilî) */
function buildArsa(){const P=(q=>polyArea(q)<0?q.slice().reverse():q)(PRJ.saha.parsel),LG=newGrp('peyzaj'),D=BL.flatMap(b=>{const n=b.KAT[0].dis;return n.map(p=>dunya(b,p))});const dis=D.map(p=>kaydir(p,-2.4)),sig=dis.every(q=>q.every(c=>inPoly(c[0],c[1],P))&&polyArea(q)>0)&&dis.every((q,i)=>dis.every((r,j)=>i===j||!q.some(c=>inPoly(c[0],c[1],r)))),ic=D.map(p=>kaydir(p,-0.06)),icSig=ic.every(q=>q.every(c=>inPoly(c[0],c[1],P)));
 const mk=(p,y0,y1,m,inf)=>{const o=new THREE.Mesh(prism(p,y0,y1,4),m);o.receiveShadow=true;LG.add(o);info(o,inf);return o};const alan=polyArea(P);
 const ser=sig?D.map(p=>mk(Object.assign(kaydir(p,-2.4),{delik:[kaydir(p,-0.06)]}),0.02,0.1,MT.paver,{baslik:'Bina çevresi sert zemin',satirlar:['Temsilî, 2,4 m genişlik'],kod:'PEYZAJ.SERT'})):[];
 const cim=icSig?mk(Object.assign(P.slice(),{delik:sig?dis:ic}),0.02,0.07,MT.grass,{baslik:'Yeşil alan',satirlar:[`Arsa ${alan.toFixed(0)} m². Yeşil alan düzeni temsilîdir.`],kod:'PEYZAJ.YESIL'}):null;
 reg('PEYZAJ.SERT',p=>ser.forEach(o=>o.visible=p>0),{name:'Sert zemin'});reg('PEYZAJ.YESIL',p=>{if(cim)cim.visible=p>0},{name:'Yeşil alan'});
 const T=[],q=polyBB(P),st=Math.max(6.5,Math.sqrt(alan/70));for(let x=q[0]+2;x<q[1];x+=st)for(let z=q[2]+2;z<q[3];z+=st){const X=x+hsh(x|0,z|0)*2,Z=z+hsh(z|0,x|0)*2;if(inPoly(X,Z,P)&&uzaklik(X,Z,[P])>1.8&&!icinde(X,Z,D)&&uzaklik(X,Z,D)>4.5)T.push({x:X,z:Z,tur:'ihlamur',s:0.6+hsh(x|0,7)*0.3})}
 const tg=new THREE.Group();LG.add(tg);treesAt(T.slice(0,90),tg);reg('PEYZAJ.AGAC',p=>tg.visible=p>0,{name:'Ağaçlar'})}

/* kurulum sonucu (kurulumCoz) → sahne verisi */
function yapiKur(R0,prog){PRJ={uretilen:true,proje:{ad:R0.ad,yer:R0.yer,enlem:R0.enlem,boylam:R0.boylam,kuzey:R0.kuzey},saha:{parsel:R0.parsel},olaylar:[]};BL=R0.bloklar.map(q=>{const b=Object.assign({},q);b.M=blockM(b);b.PLK={};const nk={};let no=0;
  for(let k=-b.nb;k<b.n;k++){const K=b.KAT[k];if(!nk[K.no]){const PL=buildPlan(K.ents,{dis:K.dis,ayak_izi:polyBB(K.dis.flat())},null);PL.no=++no;if(!KALITE[KAL].ic)PL.furn=[];
    // pencere altı/üstü ve kapı üstü duvar parçaları
    PL.ekduvar=[];const seg=(a,c,y0,y1,t)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.2)return;const p=kenarQ(a,c,-t/2,t/2);if(y1-y0>0.05)PL.ekduvar.push({p,y0,y1})};if(b.cephe!=='cam')K.pencere.forEach(w=>{seg(w.a,w.b,0,b.penceA,0.2);seg(w.a,w.b,b.penceU,99,0.2)});PL.doors.forEach(d=>seg(d.h,d.closed,2.26,99,0.13));
    K.kapilar=PL.doors.map(d=>[d.h,d.closed]);nk[K.no]=PL;log(`${b.ad}, ${katAd(k)} planı: ${K.alan.toFixed(0)} m², ${PL.rooms.length} mahal, ${PL.doors.length} kapı, ${K.pencere.length} pencere, ${PL.kolon.length} kolon`);PL.warn.forEach(w=>log('  '+w))}else K.kapilar=nk[K.no].doors.map(d=>[d.h,d.closed]);b.PLK[k]=nk[K.no]}
  b.PL=b.PLK[Math.min(1,b.n-1)];return b});
 const W=BL.flatMap(b=>{const r=[];for(let k=-b.nb;k<b.n;k++)if(k<1)r.push(...b.KAT[k].dis.map(p=>dunya(b,p)));return r}).flat(),q=polyBB(W);H={x0:q[0]-1.2,x1:q[1]+1.2,z0:q[2]-1.2,z1:q[3]+1.2};EX=Math.min(...BL.map(b=>b.EX));PRJ.geoteknik={kazi_kademeleri:[EX]};SOILY=[{ad:'Zemin (varsayım)',ust:0,alt:Math.min(-12,EX-6),renk:'#8d7d66'}];SOILY.forEach(l=>soilM.push(SM({map:soilTex(l.renk),roughness:1})));
 buildContext();E={x0:Math.min(E.x0,H.x0-12),x1:Math.max(E.x1,H.x1+12),z0:Math.min(E.z0,H.z0-12),z1:Math.max(E.z1,H.z1+12)};
 BL.forEach(b=>{const w=polyBB(b.KAT[0].dis.flatMap(p=>dunya(b,p)));if(b.n>=3)b.vinc=[w[0]-4,(w[2]+w[3])/2]})}

/* ---- iş programı satırı → model parçası ---- */
function kodBul(ad,bl){const n=' '+norm(ad)+' ';if(/ (proje|projesi|projeleri|ruhsat|ruhsati|onay|onayi|izin|izni|ihale|siparis|tedarik|sozlesme|vize|vizesi|toren|rapor|raporu) /.test(n))return'';let B='*';if(bl.length===1)B=bl[0].kod;for(const b of bl)if(n.includes(' '+norm(b.kod)+' blok')||n.includes(' blok '+norm(b.kod)+' '))B=b.kod;
 let f='*';const bod=/bodrum/.test(n);if(/zemin kat/.test(n))f='00';else{const m=n.match(/ (\d{1,2}) ?(?:nci|inci|uncu|ncu)? ?(?:normal )?kat /);if(m&&+m[1]<80)f=m[1].padStart(2,'0')}if(bod){const m=n.match(/ (\d) ?bodrum/);f=m?'B'+m[1]:'B'}
 const v=r=>r.test(n);if(v(/mobilizasyon|santiye kurul/))return'SAHA.MOBIL';if(v(/geri dolgu| dolgu/))return'DOLGU';if(v(/ kazi| hafriyat/)&&!v(/kazik/))return'KAZI.1';if(v(/grobeton/))return'GROBETON';if(v(/temel.*yalitim/))return'YALITIM.TEMEL';if(v(/radye| temel/)&&!v(/temizlik/))return'RADYE';
 if(v(/ agac| dikim/))return'PEYZAJ.AGAC';if(v(/ cim |bitkisel/))return'PEYZAJ.YESIL';if(v(/peyzaj|cevre duz|sert zemin|kilit parke|bordur|saha betonu/))return'PEYZAJ.SERT';if(v(/altyapi|kanalizasyon|yagmur suyu/))return'';if(v(/devreye al|testler/))return'TEST';if(v(/kabul/))return'KABUL';
 if(v(/ cati/))return B+'.CATI';if(v(/ cephe|mantolama|giydirme|dis siva|dis boya|pencere|aluminyum dograma|pvc dograma|sandvic|cephe paneli/))return B+'.CEPHE';if(v(/asansor/))return B+'.ASANSOR';if(v(/dusey tesisat|sakuli| saft/))return B+'.TES.DUSEY';
 if(v(/ ince (is|yapi|imalat)|ic mekan|ic isler|dekorasyon/))return f==='*'?B+'.*.INCE':'';if(v(/kaba (yapi|insaat|is)|karkas|betonarme|kalip|donati|celik (konstr|yapi|mont|kons)|prefabrik|tasiyici/)||(/ beton/.test(n)&&!v(/gazbeton/)))return f==='B'?'BODRUM.KABA':`${B}.${f}.KABA`;
 for(const[c,k]of TRADE_KW)if(c!=='KABA'&&k.some(w=>n.includes(' '+w)))return f==='B'?'':`${B}.${f}.${c}`;if(v(/ seramik| kaplama/))return f==='B'?'':`${B}.${f}.ZKAPLAMA`;if(v(/ kolon| doseme| perde| kaba /))return f==='B'?'BODRUM.KABA':`${B}.${f}.KABA`;if(bod)return'BODRUM.KABA';if(f!=='*'&&v(/ kat /))return`${B}.${f}.KABA`;if(v(/yapim|insaat|imalat/))return'YAPIM';return''}
const MODEL_KOD=()=>{const b=BL.length>1?'*':BL[0]?BL[0].kod:'A';return[['','(modelde yok)'],['YAPIM','Yapımın tamamı'],['SAHA.MOBIL','Şantiye kurulumu'],['KAZI.1','Kazı'],['RADYE','Temel'],['DOLGU','Geri dolgu'],['BODRUM.KABA','Bodrum kaba yapı'],[b+'.*.KABA','Kaba yapı, bütün katlar'],[b+'.CATI','Çatı'],[b+'.CEPHE','Dış cephe, pencere'],[b+'.*.INCE','İnce işler, hepsi'],...STAGES.map(s=>[`${b}.*.${s}`,'İnce: '+STAGE_TR[s]]),[b+'.ASANSOR','Asansör'],[b+'.TES.DUSEY','Düşey tesisat'],['PEYZAJ.SERT','Çevre düzenleme'],['PEYZAJ.YESIL','Yeşil alan'],['PEYZAJ.AGAC','Ağaç dikimi'],['TEST','Test ve devreye alma'],['KABUL','Kabul']]};

/* ---- ilerleme: programda satırı olmayan parçalar, yapımın genel ilerlemesine göre sırayla yürür ---- */
const ARALIK={'SAHA.MOBIL':[0,.03],'KAZI.1':[.03,.1],GROBETON:[.1,.11],'YALITIM.TEMEL':[.11,.12],RADYE:[.11,.16],KABA:[.16,.48],CATI:[.46,.52],CEPHE:[.45,.72],INCE:[.36,.94],ASANSOR:[.7,.85],'TES.DUSEY':[.4,.65],'PEYZAJ.SERT':[.86,.95],'PEYZAJ.YESIL':[.92,.98],'PEYZAJ.AGAC':[.93,1],TEST:[.94,1],KABUL:[.99,1]};
const isF=L=>{let v=0,w=0;L.forEach(t=>{const d=(t.f-t.s)/DAYMS+1;v+=tP(t)*d;w+=d});return w?v/w:0};
const kodSat=c=>BYCODE[c]||BYCODE[c.replace(/^[^.]+/,'*')];
const YF=()=>{if('#'in PC)return PC['#'];const L=TASKS.filter(t=>!t.sum&&!t.belge);return PC['#']=isF(L.length?L:TASKS.filter(t=>!t.sum))};
const ORAN=k=>{const a=ARALIK[k];return a?clamp((YF()-a[0])/(a[1]-a[0])):0};
const basladi=l=>l.some(c=>{const L=kodSat(c);return L&&isF(L)>0});
function PRU(c){if(c[0]==='_')return 0;const own=kodSat(c);if(own)return isF(own);const m=c.match(/^([^.]+)\.(\d\d|B\d)\.([A-Z]+)$/);
 if(m){const b=BL.find(x=>x.kod===m[1]);if(!b)return 0;const k=m[2][0]==='B'?-m[2][1]:+m[2],NB=b.nb,N=b.n+NB,i=k+NB,s=m[3];
  if(s==='KABA'){for(let j=b.n-1;j>k;j--){const L=kodSat(`${b.kod}.${katKod(j)}.KABA`);if(L&&isF(L)>0)return 1}const bd=BYCODE['BODRUM.KABA'],wl=kodSat(`${b.kod}.*.KABA`);if(k<0&&bd)return clamp(isF(bd)*NB-i);if(wl)return bd&&NB?clamp(isF(wl)*b.n-k):clamp(isF(wl)*N-i);
   // bazı katların satırı varsa, olmayan kat bir alttaki bitince görünür
   for(let j=k-1;j>=-NB;j--)if(kodSat(`${b.kod}.${katKod(j)}.KABA`))return PR(`${b.kod}.${katKod(k-1)}.KABA`)>=1&&ORAN('KABA')*N>i?1:0;return PR('RADYE')<1?0:clamp(ORAN('KABA')*N-i)}
  if(PR(`${b.kod}.${m[2]}.KABA`)<1)return 0;const wl=kodSat(`${b.kod}.*.${s}`);if(wl)return clamp(isF(wl)*N-i);const gi=kodSat(`${b.kod}.*.INCE`);
  if(!gi){const si=STAGES.indexOf(s);for(let j=si+1;j<STAGES.length;j++){const L=kodSat(`${b.kod}.*.${STAGES[j]}`);if(L)return isF(L)*N>i?1:0}}
  return clamp(((gi?isF(gi):ORAN('INCE'))*N-i)*STAGES.length-STAGES.indexOf(s))}
 const b=BL.find(x=>c.startsWith(x.kod+'.')),r=b?c.slice(b.kod.length+1):c,B0=BL[0],kaba=BL.flatMap(x=>[`${x.kod}.*.KABA`,...Array.from({length:x.n+x.nb},(_,i)=>`${x.kod}.${katKod(i-x.nb)}.KABA`)]).concat('BODRUM.KABA');
 if(r==='BODRUM.DOSEME')return PR(`${B0.kod}.${katKod(0)}.KABA`)>0?1:0;if(r==='BODRUM.KABA')return PR('RADYE')>=1?1:0;if(r==='IKSA')return B0.nb&&PR('KAZI.1')>0?1:0;
 if(r==='DOLGU')return PR(B0.n>1?`${B0.kod}.01.KABA`:B0.kod+'.CATI')>0?1:0;
 if(b&&r==='CATI'){const u=PR(`${b.kod}.${katKod(b.n-1)}.KABA`);return u<1?0:kodSat(`${b.kod}.*.KABA`)?1:ORAN('CATI')}
 if(b&&PR(`${b.kod}.${katKod(b.n-1)}.KABA`)<1&&r==='ASANSOR')return 0;if(b&&r==='CEPHE'){const gi=kodSat(`${b.kod}.*.INCE`);return PR(b.kod+'.CATI')<1?0:gi?isF(gi):ORAN(r)}
 const sira=['SAHA.MOBIL','KAZI.1','GROBETON','YALITIM.TEMEL','RADYE'],q=sira.indexOf(r);if(q>=0){if(basladi(sira.slice(q+1).concat(kaba)))return 1;if(q>1&&PR('KAZI.1')<1)return 0}
 return ORAN(r)}
