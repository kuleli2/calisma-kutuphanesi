/* ===== 06 TESİSAT: 10 sistem; şaftlardan kat dağıtımı, düşey hatlar, bodrum makine dairesi, asansörler ===== */
const SYS={
 temiz_su:{ad:'Soğuk su',renk:'#2f7fd8',r:0.022,malz:'PP-RCT / PE-Xa boru, Ø20–63 mm'},
 sicak_su:{ad:'Sıcak su',renk:'#d8402f',r:0.02,malz:'PP-RCT boru, izoleli, Ø20–50 mm'},
 pis_su:{ad:'Pis su',renk:'#8a6a4f',r:0.055,malz:'PP sessiz atık su borusu, Ø50–110 mm'},
 yagmur:{ad:'Yağmur suyu',renk:'#6f7f8f',r:0.06,malz:'PP / PVC, Ø110–125 mm'},
 sprinkler:{ad:'Sprinkler',renk:'#e23b2e',r:0.028,malz:'Siyah çelik boru (EN 10255), sprinkler başlığı K80'},
 yangin_dolabi:{ad:'Yangın dolabı hattı',renk:'#a3241c',r:0.04,malz:'Galvaniz çelik Ø65, yangın dolabı 1" hortumlu'},
 elektrik:{ad:'Kuvvetli akım',renk:'#e8b21a',tray:[0.3,0.06],malz:'Galvaniz kablo tavası 300 mm, NYY/N2XH kablo'},
 zayif_akim:{ad:'Zayıf akım / data',renk:'#8a54c8',tray:[0.15,0.05],malz:'Kablo tavası 150 mm, Cat6A / fiber'},
 havalandirma:{ad:'Temiz hava / egzoz',renk:'#5fb3a8',duct:[0.4,0.25],malz:'Galvaniz sac dikdörtgen kanal'},
 medgaz:{ad:'Medikal gaz',renk:'#35a06a',r:0.014,malz:'Medikal bakır boru (EN 13348); oksijen, vakum, basınçlı hava'},
 klima:{ad:'Klima (VRF)',renk:'#c27a3e',r:0.011,malz:'Bakır boru (izoleli), kaset / duvar tipi iç ünite'}
};
const SYSM={},SYSOBJ=[],SYSON={};Object.entries(SYS).forEach(([k,s])=>{SYSM[k]=SM({color:s.renk,roughness:s.tray||s.duct?0.45:0.35,metalness:s.tray||s.duct?0.55:0.15});SYSON[k]=true});
let MEPX=false; // röntgen: tavan kapandıktan sonra da göster
function mepTemplate(PL,h,slab,hc,hs){const out={layers:[]};const fp=PL.foot,ux=p=>(p[0]-fp[0])/(fp[1]-fp[0]);
 const mb={};const G=(sys,stage,ch)=>{const k=sys+'|'+stage+'|'+ch;return mb[k]||(mb[k]={sys,stage,ch,m:MB()})};
 const chOf=(u)=>Math.min(NCH-1,Math.max(0,Math.floor(((u-fp[0])/(fp[1]-fp[0]))*NCH)));
 const pipe=(sys,a,b,stage='TESKABA')=>{const s=SYS[sys];const m=G(sys,stage,chOf((a[0]+b[0])/2)).m;if(s.duct)ductSeg(m,a,b,s.duct[0],s.duct[1]);else if(s.tray){ductSeg(m,a,b,s.tray[0],s.tray[1])}else pipeSeg(m,a,b,s.r,10)};
 const route=(sys,a,b,y,stage)=>{pipe(sys,[a[0],y,a[1]],[b[0],y,a[1]],stage);pipe(sys,[b[0],y,a[1]],[b[0],y,b[1]],stage)};
 const rooms=PL.rooms.filter(r=>r.kind!=='balcony');const wet=rooms.filter(r=>r.kind==='wet'||r.kind==='kitchen');
 const shafts=PL.shafts.map(polyC),vents=PL.vents.map(polyC);const all=[...shafts,...vents];if(!all.length)all.push([(fp[0]+fp[1])/2,(fp[2]+fp[3])/2]);
 const near=(p,list)=>list.reduce((b,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(b[0]-p[0],b[1]-p[1])?q:b,list[0]);
 const ws=shafts.length?shafts.reduce((b,q)=>{const d=wet.reduce((s,r)=>s+Math.hypot(r.c[0]-q[0],r.c[1]-q[1]),0);return d<b[1]?[q,d]:b},[shafts[0],1e9])[0]:all[0];
 const hs2=shafts.length>1?shafts.find(s=>s!==ws):ws;
 const elr=rooms.find(r=>/elektrik|data/.test(norm(r.name)));const ep=elr?elr.c:hs2;
 // koridor omurgası: ortak alanların en büyük dikdörtgeni boyunca
 const com=rooms.filter(isCommon);let sp=null;com.forEach(r=>r.rects.forEach(q=>{const a=(q[1]-q[0])*(q[3]-q[2]);if(!sp||a>sp.a)sp={q,a}}));
 let A,B;if(sp){const q=sp.q;if(q[1]-q[0]>=q[3]-q[2]){const v=(q[2]+q[3])/2;A=[q[0]+0.3,v];B=[q[1]-0.3,v]}else{const u=(q[0]+q[1])/2;A=[u,q[2]+0.3];B=[u,q[3]-0.3]}}else{A=[fp[0]+2,(fp[2]+fp[3])/2];B=[fp[1]-2,(fp[2]+fp[3])/2]}
 const horiz=Math.abs(B[0]-A[0])>Math.abs(B[1]-A[1]);const proj=p=>horiz?[clamp(p[0],Math.min(A[0],B[0]),Math.max(A[0],B[0])),A[1]]:[A[0],clamp(p[1],Math.min(A[1],B[1]),Math.max(A[1],B[1]))];
 const yT=hc-0.09,yD=hc-0.18,yW=hc-0.24,yS=hc-0.27,yK=hc-0.12,yP=-slab-0.14;
 // omurga hatları
 [['elektrik',yT,0],['zayif_akim',yT,0.38],['havalandirma',yD,-0.45],['sprinkler',yS,0.2],['klima',yK,-0.15]].forEach(([s,y,o])=>{const off=horiz?[0,o]:[o,0];pipe(s,[A[0]+off[0],y,A[1]+off[1]],[B[0]+off[0],y,B[1]+off[1]])});
 const toSp=(s,from,y,o=0)=>{const p=proj(from),off=horiz?[0,o]:[o,0];route(s,[from[0],from[1]],[p[0]+off[0],p[1]+off[1]],y)};
 toSp('elektrik',ep,yT);toSp('zayif_akim',ep,yT,0.38);toSp('havalandirma',hs2,yD,-0.45);toSp('sprinkler',ws,yS,0.2);toSp('klima',hs2,yK,-0.15);
 // ıslak hacimler: soğuk / sıcak su ve pis su
 wet.forEach(r=>{const c=r.c;route('temiz_su',ws,c,yW);route('sicak_su',[ws[0]+0.08,ws[1]+0.08],[c[0]+0.08,c[1]+0.08],yW-0.05);
  pipe('temiz_su',[c[0],yW,c[1]],[c[0],0.6,c[1]]);pipe('sicak_su',[c[0]+0.08,yW-0.05,c[1]+0.08],[c[0]+0.08,0.6,c[1]+0.08]);
  const v=near(c,vents.length?vents:all);route('pis_su',c,v,yP);pipe('pis_su',[c[0],0.02,c[1]],[c[0],yP,c[1]]);
  if(r.kind==='wet'){const vv=near(c,vents.length?vents:all);route('havalandirma',[c[0],c[1]],vv,hs+0.12)}});
 // odalar: sprinkler kolları, elektrik ve data, klima
 const heads=[],units=[];rooms.forEach(r=>{if(r.kind==='stair')return;const y=(r.fin&&(r.fin.tavan==='T-02'||r.fin.tavan==='T-03'))?hs:hc;const[b0,b1,b2,b3]=r.bb;const st=3.0;const rows={};
  for(let u=b0+st/2;u<b1;u+=st)for(let v=b2+st/2;v<b3;v+=st){if(PL.roomAt(u,v)!==r)continue;heads.push([u,y,v]);(rows[v.toFixed(2)]||(rows[v.toFixed(2)]=[])).push(u)}
  if(!heads.length||!Object.keys(rows).length){const c=r.c;if(PL.roomAt(c[0],c[1])===r){heads.push([c[0],y,c[1]]);rows[c[1].toFixed(2)]=[c[0]]}}
  Object.entries(rows).forEach(([v,us])=>{v=+v;const u0=Math.min(...us),u1=Math.max(...us);if(u1>u0)pipe('sprinkler',[u0,yS,v],[u1,yS,v]);us.forEach(u=>pipe('sprinkler',[u,yS,v],[u,y-0.03,v]))});
  const fr=Object.entries(rows)[0];if(fr){const p=[Math.min(...fr[1]),+fr[0]];toSp('sprinkler',p,yS,0.2)}
  if(!isCommon(r)){toSp('elektrik',r.c,yT-0.02);toSp('zayif_akim',[r.c[0]+0.2,r.c[1]],yT,0.38)}
  if(r.kind==='living'||r.kind==='bed'){const asma=r.fin&&(r.fin.tavan==='T-02'||r.fin.tavan==='T-03');const e=r.edges.find(e=>Math.hypot(e[2]-e[0],e[3]-e[1])>1.2)||r.edges[0];
   const pu=asma||!e?[r.c[0],r.c[1]]:[(e[0]+e[2])/2,(e[1]+e[3])/2];toSp('klima',pu,yK,-0.15);units.push({p:pu,asma,e,y:asma?hs:hc})}});
 // hastane: medikal gaz omurgası ve oda kolları; ameliyathane ve yoğun bakıma temiz hava
 if(PL.saglik){const md=rooms.filter(r=>r.med&&r.med!=='gor');if(md.length)[0,1,2].forEach(i=>{const o=0.62+i*0.07,of=horiz?[0,o]:[o,0],s0=[A[0]+of[0],yT,A[1]+of[1]];pipe('medgaz',s0,[B[0]+of[0],yT,B[1]+of[1]],'MEDGAZ');const p=proj(hs2);route('medgaz',[hs2[0]+i*0.07,hs2[1]],[p[0]+of[0],p[1]+of[1]],yT,'MEDGAZ');md.forEach(r=>{const c=[r.c[0]+i*0.07,r.c[1]+i*0.07],q=proj(c);horiz?route('medgaz',[c[0],c[1]],[c[0],q[1]+of[1]],yT-0.05,'MEDGAZ'):route('medgaz',[q[0]+of[0],c[1]],[c[0],c[1]],yT-0.05,'MEDGAZ')})});md.filter(r=>r.med!=='hasta').forEach(r=>toSp('havalandirma',r.c,yD,-0.45))}
 // son montaj: sprinkler başlıkları, klima iç üniteleri, yangın dolapları
 heads.forEach(([u,y,v])=>{const m=G('sprinkler','SONMONTAJ',chOf(u)).m;m.add(new THREE.CylinderGeometry(0.03,0.03,0.012,12).translate(u,y-0.012,v));m.add(new THREE.CylinderGeometry(0.008,0.008,0.05,6).translate(u,y-0.035,v))});
 units.forEach(({p,asma,e,y})=>{const m=G('klima','SONMONTAJ',chOf(p[0])).m;if(asma)m.box(p[0]-0.31,p[0]+0.31,y-0.03,y+0.2,p[1]-0.31,p[1]+0.31,1);else if(e){const d=e[4];const o=0.22;if(d[0]==='y'){const vy=d[1]==='-'?e[1]:e[1]-o;m.box(p[0]-0.45,p[0]+0.45,2.2,2.5,vy,vy+o,1)}else{const ux2=d[1]==='-'?e[0]:e[0]-o;m.box(ux2,ux2+o,2.2,2.5,p[1]-0.45,p[1]+0.45,1)}}});
 rooms.filter(r=>/ygh|yangin guvenlik/.test(norm(r.name))).forEach(r=>{const e=r.edges[0];if(!e)return;const mu=(e[0]+e[2])/2,mv=(e[1]+e[3])/2;const m=G('yangin_dolabi','SONMONTAJ',chOf(mu)).m;m.box(mu-0.38,mu+0.38,0.6,1.5,mv-0.13,mv+0.13,1);route('yangin_dolabi',ws,[mu,mv],yW+0.04);pipe('yangin_dolabi',[mu,yW+0.04,mv],[mu,1.5,mv])});
 Object.values(mb).forEach(o=>{if(o.m.empty)return;const s=SYS[o.sys];out.layers.push({stage:o.stage,chunk:o.ch,sys:o.sys,mat:o.sys==='klima'&&o.stage==='SONMONTAJ'?MT.white:o.sys==='yangin_dolabi'&&o.stage==='SONMONTAJ'?MT.red:o.sys==='sprinkler'&&o.stage==='SONMONTAJ'?MT.chrome:SYSM[o.sys],geo:o.m.geo(),
  info:{baslik:s.ad+(o.stage==='SONMONTAJ'?' – son montaj':' – kat dağıtımı'),satirlar:[s.malz],sys:o.sys}})});
 out.risers={ws,hs2,ep,vents,shafts};return out}

/* düşey hatlar (blok boyunca, kat kat yükselir) + yağmur iniş boruları */
function buildRisers(b){if(!b.PL||!b.INT||!b.INT.length)return;const R0=b._mepR;if(!R0)return;const{ws,hs2,ep,vents}=R0;const fp=b.PL.foot;
 const G=new THREE.Group();G.matrixAutoUpdate=false;G.matrix.copy(b.M);b.root.add(G);lay('tesisat',G);const segs=[];const bot=bodAlt(b);
 const list=[['temiz_su',ws,[-0.15,-0.1]],['sicak_su',ws,[-0.05,-0.1]],['sprinkler',ws,[0.08,-0.1]],['yangin_dolabi',ws,[0.2,-0.1]],['havalandirma',hs2,[0,0]],['klima',hs2,[0.3,0.2]],['elektrik',ep,[0,0]],['zayif_akim',ep,[0.35,0]]];
 if(b.PL.saglik)list.push(['medgaz',hs2,[-0.3,0.2]]);vents.forEach(v=>{list.push(['pis_su',v,[0,0]]);list.push(['havalandirma',v,[0.12,0.12]])});
 [[fp[0]+0.4,fp[2]+0.4],[fp[1]-0.4,fp[2]+0.4],[fp[0]+0.4,fp[3]-0.4],[fp[1]-0.4,fp[3]-0.4]].forEach(p=>list.push(['yagmur',p,[0,0]]));
 const per=[];for(let k=b.kot?-b.nb:-1;k<b.n;k++){const y0=k<0&&!b.kot?bot:lvY(b,k),y1=k<0&&!b.kot?0:lvY(b,k)+lvH(b,k);const m={};list.forEach(([s,p,o])=>{const S2=SYS[s];const mm=m[s]||(m[s]=MB());const a=[p[0]+o[0],y0,p[1]+o[1]],c=[p[0]+o[0],y1,p[1]+o[1]];if(S2.duct)ductSeg(mm,a,c,S2.duct[0]*0.8,S2.duct[0]*0.8);else if(S2.tray)ductSeg(mm,a,c,S2.tray[0],S2.tray[1]);else pipeSeg(mm,a,c,S2.r*1.6,10)});
  const grp=new THREE.Group();G.add(grp);Object.entries(m).forEach(([s,mm])=>{const o=mm.mesh(SYSM[s],false);o.userData.sys=s;grp.add(o);SYSOBJ.push(o);info(o,{baslik:SYS[s].ad+' – düşey hat',satirlar:[SYS[s].malz],kod:b.kod+'.TES.DUSEY',sys:s})});per.push(grp)}
 reg(b.kod+'.TES.DUSEY',p=>{G.visible=p>0;const n=Math.ceil(per.length*p);const cut=FLOORSEL&&FLOORSEL.b===b?FLOORSEL.k+(b.kot?b.nb:1):1e9;per.forEach((g,i)=>{g.visible=i<n&&i<=cut;g.children.forEach(o=>o.visible=SYSON[o.userData.sys]!==false&&(MEPX||PR(b.kod+'.CEPHE')<1||LAYSOLO))})},{name:b.ad+' düşey tesisat',block:b.kod,work:p=>{if(!between(p,0,1))return[];const k=Math.floor(p*b.n);const[x,z]=P2W(b,ws[0],ws[1]);return[[x,lvY(b,Math.min(k,b.n-1)),z]]}})}

/* asansörler: raylar ve kabinler */
function buildLifts(b){if(!b.PL||!b.PL.lifts.length)return;const G=new THREE.Group();G.matrixAutoUpdate=false;G.matrix.copy(b.M);b.root.add(G);lay('tesisat',G);const bot=bodAlt(b),top=b.TOP+1.5;const rails=MB(),cabs=[];
 b.PL.lifts.forEach((p,i)=>{const q=polyBB(p),cu=(q[0]+q[1])/2,cvv=(q[2]+q[3])/2,w=Math.min(1.6,(q[1]-q[0])-0.3),d=Math.min(2.4,(q[3]-q[2])-0.3);
  [[q[0]+0.12,cvv],[q[1]-0.12,cvv]].forEach(([u,v])=>rails.box(u-0.04,u+0.04,bot,top,v-0.04,v+0.04,1));
  const cab=new THREE.Group();G.add(cab);bx(cu-w/2,cu+w/2,0,2.3,cvv-d/2,cvv+d/2,MT.alu,cab,2);bx(cu-w/2+0.02,cu+w/2-0.02,0.01,0.03,cvv-d/2+0.02,cvv+d/2-0.02,MT.granite,cab,1);cab.userData={i,ph:hsh(i,7)*10};cabs.push(cab)});
 const rm=rails.mesh(MT.steel,false);G.add(rm);info(rm,{baslik:'Asansör',satirlar:MAH&&MAH.defs['AS-01']?[MAH.defs['AS-01'].marka+' '+MAH.defs['AS-01'].urun,MAH.defs['AS-01'].tanim]:[]});cabs.forEach(c=>info(c.children[0],rm.userData.info));b.lifts=cabs;b.liftG=G;
 reg(b.kod+'.ASANSOR',p=>{G.visible=p>0;rm.visible=p>0;cabs.forEach(c=>{c.visible=p>0.6;c.position.y=bot+0.1})},{name:b.ad+' asansör montajı',block:b.kod})}
function animLifts(t){if(PR('KABUL')<1&&PR('TEST')<1)return;BL.forEach(b=>(b.lifts||[]).forEach(c=>{const H2=b.TOP-3,ph=c.userData.ph;const s=(Math.sin(t*0.00012+ph)+1)/2;c.position.y=H2*s}))}

/* bodrum makine dairesi ve otopark tesisatı */
function buildPlant(){const bd=PRJ.bodrum;if(!bd||!bd.makine_dairesi)return;const m=bd.makine_dairesi,yb=bd.alt;const G=newGrp('tesisat');const items=[];
 const add=(o,inf)=>{G.add(o);items.push(o);if(inf)info(o,inf);return o};
 const W=m.x1-m.x0,D=m.z1-m.z0;
 // su depoları (GRP panel)
 const t=MB();t.box(m.x0+0.5,m.x0+0.5+W*0.32,yb+0.02,yb+2.6,m.z0+0.5,m.z0+D*0.45,1);t.box(m.x0+0.5,m.x0+0.5+W*0.32,yb+0.02,yb+2.6,m.z0+D*0.5,m.z1-0.5,1);add(t.mesh(MT.tank),{baslik:'Su depoları (GRP panel)',satirlar:['2 bölmeli kullanma + yangın rezervi']});
 // hidrofor ve yangın pompaları
 const hp=new THREE.Group(),fpg=new THREE.Group();for(let i=0;i<3;i++){part(new THREE.CylinderGeometry(0.22,0.22,0.6,18),MT.blue,m.x0+W*0.45+i*0.7,yb+0.5,m.z0+1.2,hp);part(B3(0.4,0.3,0.4),MT.dark,m.x0+W*0.45+i*0.7,yb+0.15,m.z0+1.2,hp)}
 const col=MB();pipeSeg(col,[m.x0+W*0.42,yb+1.1,m.z0+1.2],[m.x0+W*0.45+1.8,yb+1.1,m.z0+1.2],0.08,14);hp.add(col.mesh(MT.steel));add(hp,{baslik:'Hidrofor seti',satirlar:['3 pompa, frekans kontrollü']});hp.traverse(o=>{if(o.isMesh)info(o,hp.userData.info)});
 for(let i=0;i<3;i++){part(new THREE.CylinderGeometry(i===2?0.16:0.28,i===2?0.16:0.28,0.8,18),MT.red,m.x0+W*0.45+i*0.9,yb+0.55,m.z0+D*0.55,fpg);part(B3(0.8,0.3,0.5),MT.red,m.x0+W*0.45+i*0.9,yb+0.15,m.z0+D*0.55,fpg)}add(fpg,{baslik:'Yangın pompa seti',satirlar:['Elektrikli + dizel + jokey pompa (EN 12845)']});fpg.traverse(o=>{if(o.isMesh)info(o,fpg.userData.info)});
 // jeneratör ve panolar
 const gen=new THREE.Group();part(B3(4,2,1.7),MT.steelY,m.x1-2.6,yb+1,m.z1-1.4,gen);part(new THREE.CylinderGeometry(0.15,0.15,3,10),MT.steel,m.x1-1,yb+3,m.z1-1.4,gen);add(gen,{baslik:'Jeneratör',satirlar:['Dizel, ses yalıtımlı kabin']});gen.traverse(o=>{if(o.isMesh)info(o,gen.userData.info)});
 const pn=[];for(let i=0;i<6;i++)pn.push([m.x1-0.5,yb+1.05,m.z0+1+i*0.85,0.5,2.1,0.8]);const pm2=ibox(pn,MT.steel,G);items.push(pm2);info(pm2,{baslik:'Ana dağıtım panoları',satirlar:['AG ana pano, kompanzasyon, otomatik transfer']});
 // bodrum ana hatları: makine dairesinden blok şaftlarına
 const mains=MB(),mainsS=MB(),mainsE=MB();const y=-0.62;BL.filter(b=>b._mepR).forEach(b=>{const[sx,sz]=P2W(b,b._mepR.ws[0],b._mepR.ws[1]);const[ex,ez]=P2W(b,b._mepR.ep[0],b._mepR.ep[1]);const st=[m.x0+W*0.4,m.z0+D*0.5];
  pipeSeg(mains,[st[0],y,st[1]],[sx,y,st[1]],0.06,12);pipeSeg(mains,[sx,y,st[1]],[sx,y,sz],0.06,12);pipeSeg(mainsS,[st[0],y-0.2,st[1]+0.3],[sx+0.3,y-0.2,st[1]+0.3],0.08,12);pipeSeg(mainsS,[sx+0.3,y-0.2,st[1]+0.3],[sx+0.3,y-0.2,sz],0.08,12);
  ductSeg(mainsE,[m.x1-0.5,y+0.4,m.z0+3],[ex,y+0.4,m.z0+3],0.4,0.08);ductSeg(mainsE,[ex,y+0.4,m.z0+3],[ex,y+0.4,ez],0.4,0.08)});
 const a=add(mains.mesh(SYSM.temiz_su,false),{baslik:'Bodrum ana su hattı',satirlar:[SYS.temiz_su.malz],sys:'temiz_su'}),b2=add(mainsS.mesh(SYSM.sprinkler,false),{baslik:'Sprinkler ana hattı',satirlar:[SYS.sprinkler.malz],sys:'sprinkler'}),c=add(mainsE.mesh(SYSM.elektrik,false),{baslik:'Ana kablo tavası',satirlar:[SYS.elektrik.malz],sys:'elektrik'});
 [a,b2,c].forEach(o=>{o.userData.sys=o.userData.info.sys;SYSOBJ.push(o)});
 reg('BODRUM.MAKINE',p=>{G.visible=p>0;items.forEach((o,i)=>o.visible=p*items.length>i&&(!o.userData.sys||SYSON[o.userData.sys]!==false))},{name:'Bodrum makine dairesi',work:p=>between(p,0,1)?[[m.x0+W/2,yb,m.z0+D/2],[m.x0+W/3,yb,m.z0+2]]:[]});
 // otopark: sprinkler ağı ve jet fanlar
 const P2=newGrp('tesisat');const sh=MB(),sp=MB(),jf=[];const[x0,x1,z0,z1]=bd.alan;for(let z=z0+2;z<z1-1;z+=3.5){pipeSeg(sp,[x0+1,-0.7,z],[x1-1,-0.7,z],0.025,8);for(let x=x0+1.75;x<x1-1;x+=3.5){if(x>m.x0-0.5&&x<m.x1+0.5&&z>m.z0-0.5&&z<m.z1+0.5)continue;sh.add(new THREE.CylinderGeometry(0.03,0.03,0.02,10).translate(x,-0.74,z))}}
 for(let x=x0+8;x<x1-4;x+=16)for(const z of[z0+12,z1-12])jf.push([x,-0.55,z,1.3,0.45,0.45]);const spm=sp.mesh(SYSM.sprinkler,false),shm=sh.mesh(MT.chrome,false);P2.add(spm,shm);const jfm=ibox(jf,MT.steel,P2,false);
 [spm,shm].forEach(o=>{o.userData.sys='sprinkler';SYSOBJ.push(o);info(o,{baslik:'Otopark sprinkler sistemi',satirlar:['Islak borulu, OH2 tehlike sınıfı'],sys:'sprinkler'})});jfm.userData.sys='havalandirma';SYSOBJ.push(jfm);info(jfm,{baslik:'Otopark jet fanları',satirlar:['Duman tahliyesi ve CO kontrolü'],sys:'havalandirma'});
 reg('BODRUM.INCE.TES',p=>{P2.visible=PR('BODRUM.INCE')>0.3;spm.visible=shm.visible=SYSON.sprinkler!==false;jfm.visible=SYSON.havalandirma!==false},{always:true})}
