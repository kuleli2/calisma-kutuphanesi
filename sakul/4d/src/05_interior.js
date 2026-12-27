/* ===== 05 İÇ MEKÂN: kat şablonu (plan uzayında) → aşama aşama katmanlar; katlara paylaşılan geometriyle kopyalanır ===== */
const NCH=4; // her aşama 4 parçada ilerler (kat içinde soldan sağa)
const STAGES=['DUVAR','TESKABA','TEST','SIVA','SAP','TAVAN','DSERAMIK','ZKAPLAMA','BOYA','DOGRAMA','SONMONTAJ','MOBILYA'];
const STAGE_TR={DUVAR:'Duvar ve bölmeler',TESKABA:'Tesisat kaba montajı',TEST:'Basınç / süreklilik testleri',SIVA:'Sıva ve saten alçı',SAP:'Yüzer şap',TAVAN:'Asma tavan',DSERAMIK:'Islak hacim seramiği',
 ZKAPLAMA:'Zemin kaplamaları',BOYA:'Boya',DOGRAMA:'Kapılar',SONMONTAJ:'Son montaj (vitrifiye, armatür)',MOBILYA:'Mutfak ve mobilya'};
const isCommon=r=>r&&/koridor|asansor holu|ygh|ya holu|merdiven|yangin/.test(norm(r.name));
function chunked(items,key){const s=items.slice().sort((a,b)=>key(a)-key(b));const out=[];for(let i=0;i<NCH;i++)out.push(s.slice(Math.floor(i*s.length/NCH),Math.floor((i+1)*s.length/NCH)));return out}
function interiorTemplate(PL,h,slab,lobby){const hc=h-slab,hs=hc-0.3,T={layers:[],hc};const L=(stage,until,mat,mbs,o={})=>{mbs.forEach((mb,i)=>{if(mb&&!mb.empty)T.layers.push(Object.assign({stage,until,chunk:i,mat,geo:mb.geo()},o))})};
 const fp=PL.foot,ux=p=>(p[0]-fp[0])/(fp[1]-fp[0]);const MF=c=>MAH?MAH.mat(c):finishMat(c);
 const rooms=PL.rooms.filter(r=>r.kind!=='stair'||true);
 if(lobby){// zemin kat lobisi: açık alan, mermer, asma tavan, resepsiyon
  const sap=MB(),fin=MB(),ceil=MB(),light=MB(),desk=MB();sap.box(fp[0]+0.3,fp[1]-0.3,0,0.07,fp[2]+0.3,fp[3]-0.3,2.4);fin.box(fp[0]+0.3,fp[1]-0.3,0.07,0.085,fp[2]+0.3,fp[3]-0.3,2.4);ceil.box(fp[0]+0.3,fp[1]-0.3,hc-0.6,hc-0.58,fp[2]+0.3,fp[3]-0.3,2.4);
  for(let u=fp[0]+1.5;u<fp[1]-1;u+=2.4)for(let v=fp[2]+1.5;v<fp[3]-1;v+=2.4)light.add(new THREE.CylinderGeometry(0.11,0.11,0.02,16).translate(u,hc-0.6,v));
  const cu=(fp[0]+fp[1])/2,cvv=fp[2]+3;desk.box(cu-2,cu+2,0.085,1.1,cvv-0.4,cvv+0.4,1);
  L('SAP',null,MT.screed,[sap]);L('ZKAPLAMA',null,MF('D-05'),[fin],{info:{baslik:'Giriş lobisi',satirlar:[MAH&&MAH.defs['D-05']?MAH.defs['D-05'].urun:'Mermer']}});L('TAVAN','BOYA',MT.gypsum,[ceil],{ceil:true});L('BOYA',null,MT.ceiling,[ceil.n?(()=>{const c=MB();c.box(fp[0]+0.3,fp[1]-0.3,hc-0.6,hc-0.58,fp[2]+0.3,fp[3]-0.3,2.4);return c})():null]);
  L('SONMONTAJ',null,MT.fixture,[light],{noShadow:true,light:true,ceil:true});L('MOBILYA',null,MT.counter,[desk]);T.glow=null;return T}
 // --- duvarlar: kalınlığa göre gazbeton / alçı levha
 const W=PL.walls.map(p=>{const b=polyBB(p);return{p,c:polyC(p),t:p.delik?2*(polyArea(p)+p.delik.reduce((a,h)=>a+polyArea(h),0))/(cevre(p)+p.delik.reduce((a,h)=>a+cevre(h),0)):Math.min(b[1]-b[0],b[3]-b[2])}});
 const wch=chunked(W,w=>w.c[0]);
 const mbW=()=>Array.from({length:NCH},MB);const gaz=mbW(),gyp=mbW(),pla=mbW(),pai=mbW();
 wch.forEach((ws,i)=>ws.forEach(w=>{const thin=w.t<0.14;(thin?gyp:gaz)[i].add(prism(w.p,0,hc,thin?1.2:2.4));if(!thin)pla[i].add(prism(inflate(w.p,0.012),0,hc,1.6));pai[i].add(prism(inflate(w.p,0.016),0,hc,2))}));
 // pencere altı ve üstü, kapı üstü duvarları (çizimden okunan projede)
 (PL.ekduvar||[]).forEach(w=>{const i=clamp(Math.floor(ux(polyC(w.p))*NCH),0,NCH-1),y1=Math.min(w.y1,hc);if(y1-w.y0<0.05)return;gaz[i].add(prism(w.p,w.y0,y1,2.4));pai[i].add(prism(inflate(Object.assign(w.p.slice(),{delik:[]}),0.016),w.y0,y1,2))});
 // çekirdek perdeleri iç yüzünde de boya
 PL.perde.forEach(p=>{pai[NCH-1].add(prism(inflate(p,0.012),0,hc,2))});
 const dv=MAH&&MAH.defs['DV-01'],dv2=MAH&&MAH.defs['DV-02'];
 L('DUVAR','SIVA',MT.gazbeton,gaz,{info:{baslik:'Gazbeton duvar',satirlar:dv?[dv.marka+' – '+dv.urun,dv.tanim]:[]}});L('DUVAR','BOYA',MT.gypsum,gyp,{info:{baslik:'Alçı levha bölme',satirlar:dv2?[dv2.marka+' – '+dv2.urun]:[]}});
 L('SIVA','BOYA',MT.plaster,pla);L('BOYA',null,MF('DV-10')||MT.ceiling,pai,{info:{baslik:'İç cephe boyası',satirlar:MAH&&MAH.defs['DV-10']?[MAH.defs['DV-10'].marka+' – '+MAH.defs['DV-10'].urun]:[]}});
 // --- şap ve zemin kaplamaları (oda bazında, malzeme bazında gruplanır)
 const sap=mbW(),byMat={},sup={};const rch=chunked(rooms,r=>ux(r.c));
 rch.forEach((rs,i)=>rs.forEach(r=>{const bal=r.kind==='balcony',y0=bal?0:0.07;if(!bal)r.rects.forEach(q=>sap[i].box(q[0],q[1],0,0.07,q[2],q[3],2.4));
  const fc=(r.fin&&r.fin.zemin)||'D-02';(byMat[fc]||(byMat[fc]=mbW()))[i];r.rects.forEach(q=>byMat[fc][i].box(q[0],q[1],y0,y0+0.015,q[2],q[3],2.4));
  // süpürgelik
  const sc=r.fin&&r.fin.sup;if(sc&&sc!=='–'&&r.kind!=='wet'){(sup[sc]||(sup[sc]=mbW()));r.edges.forEach(e=>{const[x0,y0e,x1,y1e,d]=e;const o=0.012;if(d[0]==='y'){const vy=d[1]==='-'?y0e:y0e-o;sup[sc][i].box(x0,x1,0.085,0.165,vy,vy+o,1)}else{const ux2=d[1]==='-'?x0:x0-o;sup[sc][i].box(ux2,ux2+o,0.085,0.165,y0e,y1e,1)}})}}));
 L('SAP',null,MT.screed,sap,{info:{baslik:'Yüzer şap',satirlar:MAH&&MAH.defs['Ş-01']?[MAH.defs['Ş-01'].tanim]:[]}});
 Object.entries(byMat).forEach(([c,mbs])=>{const d=MAH&&MAH.defs[c];L('ZKAPLAMA',null,MF(c),mbs,{info:{baslik:'Zemin kaplaması '+c,satirlar:d?[d.marka+' – '+d.urun,d.tanim]:[]}})});
 Object.entries(sup).forEach(([c,mbs])=>L('ZKAPLAMA',null,c==='S-01'?MT.doorW:MF('D-02'),mbs));
 // --- ıslak hacim duvar seramiği (oda sınır kenarları boyunca, tavana kadar)
 const tiles={};rch.forEach((rs,i)=>rs.forEach(r=>{if(r.kind!=='wet')return;const c=(r.fin&&r.fin.duvar)||'DV-11a';(tiles[c]||(tiles[c]=mbW()));const top=hs;
  r.edges.forEach(e=>{const[x0,y0e,x1,y1e,d]=e;const o=0.012;if(d[0]==='y'){const vy=d[1]==='-'?y0e:y0e-o;tiles[c][i].box(x0,x1,0.07,top,vy,vy+o,2.4)}else{const ux2=d[1]==='-'?x0:x0-o;tiles[c][i].box(ux2,ux2+o,0.07,top,y0e,y1e,2.4)}})}));
 Object.entries(tiles).forEach(([c,mbs])=>{const d=MAH&&MAH.defs[c];L('DSERAMIK',null,MF(c),mbs,{info:{baslik:'Duvar seramiği '+c,satirlar:d?[d.marka+' – '+d.urun,d.tanim]:[]}})});
 // --- tavanlar: asma tavan (T-02/T-03) önce alçı levha, boyada boyalı; T-01 tavan boyası
 const ast=mbW(),astP=mbW(),t01=mbW(),glow=MB();rch.forEach((rs,i)=>rs.forEach(r=>{const tc=r.fin&&r.fin.tavan;if(r.kind==='balcony')return;r.rects.forEach(q=>{
  if(tc==='T-02'||tc==='T-03'){ast[i].box(q[0],q[1],hs,hs+0.0125,q[2],q[3],1.2);astP[i].box(q[0],q[1],hs-0.002,hs+0.0105,q[2],q[3],2)}else if(tc!=='T-05')t01[i].box(q[0],q[1],hc-0.006,hc-0.001,q[2],q[3],2);
  glow.box(q[0],q[1],(tc==='T-02'||tc==='T-03'?hs:hc)-0.02,(tc==='T-02'||tc==='T-03'?hs:hc)-0.015,q[2],q[3],4)})}));
 L('TAVAN','BOYA',MT.gypsum,ast,{ceil:true,info:{baslik:'Asma tavan',satirlar:MAH&&MAH.defs['T-02']?[MAH.defs['T-02'].marka+' – '+MAH.defs['T-02'].urun]:[]}});L('BOYA',null,MT.ceiling,astP,{ceil:true});L('BOYA',null,MT.ceiling,t01,{ceil:true});
 T.glow=glow.geo();
 // --- kapılar: kanat (planda açık konumda), kasa
 const dm={};const sideRooms=d=>{const mx=(d.h[0]+d.closed[0])/2,my=(d.h[1]+d.closed[1])/2,dx=d.closed[0]-d.h[0],dy=d.closed[1]-d.h[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;return[PL.roomAt(mx+nx*0.35,my+ny*0.35),PL.roomAt(mx-nx*0.35,my-ny*0.35)]};
 PL.doors.forEach(d=>{const[a,b]=sideRooms(d);let k='K-02';const ks=[a,b].filter(Boolean);
  if(ks.some(r=>r.kind==='stair'||/ygh|ya holu|elektrik|teknik/.test(norm(r.name))))k='K-03';else if(ks.some(isCommon)&&ks.some(r=>!isCommon(r)))k='K-01';else if(ks.some(r=>r.kind==='wet'))k='K-04';
  const mat=k==='K-01'?MT.doorS:k==='K-03'?MT.doorF:MT.doorW;const g=dm[k]||(dm[k]={mb:MB(),fr:MB(),mat});
  const lx=d.open[0]-d.h[0],ly=d.open[1]-d.h[1],len=Math.hypot(lx,ly)||d.r,ang=Math.atan2(ly,lx);const geo=new THREE.BoxGeometry(len,2.08,0.045);geo.translate(len/2,1.04+0.085,0);geo.rotateY(-ang);geo.translate(d.h[0],0,d.h[1]);g.mb.add(geo);
  const cx2=d.closed[0]-d.h[0],cy2=d.closed[1]-d.h[1],cl=Math.hypot(cx2,cy2)||d.r,ca=Math.atan2(cy2,cx2);[[0],[cl]].forEach(([t])=>{const j=new THREE.BoxGeometry(0.06,2.2,0.14);j.translate(t,1.1+0.085,0);j.rotateY(-ca);j.translate(d.h[0],0,d.h[1]);g.fr.add(j)});const hd=new THREE.BoxGeometry(cl,0.07,0.14);hd.translate(cl/2,2.22,0);hd.rotateY(-ca);hd.translate(d.h[0],0,d.h[1]);g.fr.add(hd)});
 Object.entries(dm).forEach(([k,g])=>{const d=MAH&&MAH.defs[k];L('DOGRAMA',null,g.mat,[g.mb],{info:{baslik:'Kapı '+k,satirlar:d?[d.tanim,d.marka+' – '+d.urun]:[]}});L('DOGRAMA',null,k==='K-01'||k==='K-03'?MT.doorS:MT.doorW,[g.fr])});
 // --- son montaj: aydınlatma, vitrifiye, prizler, panolar
 const lt=mbW(),cer=mbW(),chr=mbW(),gls=mbW(),pan=MB();rch.forEach((rs,i)=>rs.forEach(r=>{if(r.kind==='balcony')return;const tc=r.fin&&r.fin.tavan,y=(tc==='T-02'||tc==='T-03')?hs:hc;const[b0,b1,b2,b3]=r.bb;const st=r.kind==='corridor'?1.6:2.2;
  for(let u=b0+st/2;u<b1;u+=st)for(let v=b2+st/2;v<b3;v+=st){if(PL.roomAt(u,v)!==r)continue;lt[i].add(new THREE.CylinderGeometry(0.085,0.085,0.015,16).translate(u,y-0.008,v))}
  if(r.kind==='living'||r.kind==='bed'){r.edges.slice(0,2).forEach(e=>{const mu=(e[0]+e[2])/2,mv=(e[1]+e[3])/2;pan.box(mu-0.04,mu+0.04,0.3,0.38,mv-0.04,mv+0.04,1)})}
  if(/antre|giris/.test(norm(r.name))){const e=r.edges[0];if(e){const mu=(e[0]+e[2])/2,mv=(e[1]+e[3])/2;pan.box(mu-0.2,mu+0.2,1.4,2.0,mv-0.05,mv+0.05,1)}}}));
 // vitrifiye ve mutfak/mobilya tefriş çizimlerinden
 const fur={wood:mbW(),fab:mbW(),fab2:mbW(),cab:mbW(),cnt:mbW(),wd:mbW()};
 PL.furn.forEach(f=>{const r=f.room;if(!r)return;const i=Math.min(NCH-1,Math.floor(ux(f.t==='circ'?[f.x,f.y]:polyC(f.pts||[[0,0]]))*NCH));if(f.t==='line')return;
  if(f.t==='circ'){const R=f.r;if(r.kind==='wet'){cer[i].add(new THREE.CylinderGeometry(R,R*0.7,0.18,24).translate(f.x,0.78,f.y));cer[i].box(f.x-R-0.08,f.x+R+0.08,0.45,0.7,f.y-R-0.06,f.y+R+0.06,1);chr[i].add(new THREE.CylinderGeometry(0.02,0.02,0.22,10).translate(f.x,0.98,f.y-R*0.9))}
   else if(R>0.3)fur.wood[i].add(new THREE.CylinderGeometry(R,R,0.04,28).translate(f.x,0.75,f.y)),fur.wd[i].add(new THREE.CylinderGeometry(0.05,0.05,0.73,10).translate(f.x,0.37,f.y));
   else{fur.fab[i].box(f.x-R*0.8,f.x+R*0.8,0.08,0.47,f.y-R*0.8,f.y+R*0.8,1);fur.fab[i].box(f.x-R*0.8,f.x+R*0.8,0.47,0.85,f.y-R*0.8,f.y-R*0.8+0.06,1)}return}
  const b=polyBB(f.pts),w=b[1]-b[0],d=b[3]-b[2],L2=Math.max(w,d),S2=Math.min(w,d),cu=(b[0]+b[1])/2,cvv=(b[2]+b[3])/2;const away=w>d?(cvv>r.c[1]?'v+':'v-'):(cu>r.c[0]?'u+':'u-');
  const back=(mb,y0,y1,t)=>{if(away==='v+')mb.box(b[0],b[1],y0,y1,b[3]-t,b[3],1);else if(away==='v-')mb.box(b[0],b[1],y0,y1,b[2],b[2]+t,1);else if(away==='u+')mb.box(b[1]-t,b[1],y0,y1,b[2],b[3],1);else mb.box(b[0],b[0]+t,y0,y1,b[2],b[3],1)};
  const k=r.kind,n=norm(r.name);const chairs=PL.furn.filter(c=>c.t==='circ'&&c.x>b[0]-0.7&&c.x<b[1]+0.7&&c.y>b[2]-0.7&&c.y<b[3]+0.7).length;
  if(chairs>=2&&k!=='wet'){fur.wood[i].box(b[0],b[1],0.72,0.76,b[2],b[3],1);[[b[0]+0.08,b[2]+0.08],[b[1]-0.08,b[2]+0.08],[b[0]+0.08,b[3]-0.08],[b[1]-0.08,b[3]-0.08]].forEach(([x,y])=>fur.wood[i].box(x-0.035,x+0.035,0.085,0.72,y-0.035,y+0.035,1));return}
  if(k==='wet'){if(L2>1.4&&S2>0.6){cer[i].box(b[0],b[1],0.07,0.58,b[2],b[3],1)}else if(S2>0.7){cer[i].box(b[0],b[1],0.07,0.13,b[2],b[3],1);gls[i].box(b[0],b[1],0.13,2.1,away[1]==='+'?b[2]:b[3]-0.01,away[1]==='+'?b[2]+0.01:b[3],1);chr[i].add(new THREE.CylinderGeometry(0.012,0.012,1.2,8).translate(cu,1.4,cvv))}
   else{cer[i].box(cu-0.18,cu+0.18,0.07,0.43,cvv-0.25,cvv+0.25,1);cer[i].box(cu-0.18,cu+0.18,0.43,0.85,away[1]==='+'&&away[0]==='v'?b[3]-0.14:b[2],away[1]==='+'&&away[0]==='v'?b[3]:b[2]+0.14,1)}return}
  if(k==='kitchen'||/cay/.test(n)){if(S2<=0.75){fur.cab[i].box(b[0],b[1],0.085,0.86,b[2],b[3],1);fur.cnt[i].box(b[0]-0.02,b[1]+0.02,0.86,0.9,b[2]-0.02,b[3]+0.02,1);const t=0.36;
    if(away==='v+')fur.cab[i].box(b[0],b[1],1.5,2.2,b[3]-t,b[3],1);else if(away==='v-')fur.cab[i].box(b[0],b[1],1.5,2.2,b[2],b[2]+t,1);else if(away==='u+')fur.cab[i].box(b[1]-t,b[1],1.5,2.2,b[2],b[3],1);else fur.cab[i].box(b[0],b[0]+t,1.5,2.2,b[2],b[3],1)}
   else{fur.wood[i].box(b[0],b[1],0.72,0.76,b[2],b[3],1);[[b[0]+0.06,b[2]+0.06],[b[1]-0.06,b[2]+0.06],[b[0]+0.06,b[3]-0.06],[b[1]-0.06,b[3]-0.06]].forEach(([x,y])=>fur.wood[i].box(x-0.035,x+0.035,0.085,0.72,y-0.035,y+0.035,1))}return}
  if(k==='bed'&&S2>=1.2&&L2>=1.8){fur.wd[i].box(b[0],b[1],0.085,0.3,b[2],b[3],1);fur.fab2[i].box(b[0]+0.03,b[1]-0.03,0.3,0.52,b[2]+0.03,b[3]-0.03,1);back(fur.wd[i],0.3,1.05,0.06);return}
  if(L2>=1.2&&S2>=0.5&&S2<=0.7&&k==='bed'){fur.cab[i].box(b[0],b[1],0.085,2.3,b[2],b[3],1);return}
  if(k==='living'&&L2>=1.6&&S2>=0.75&&S2<=1.1){fur.fab[i].box(b[0],b[1],0.085,0.45,b[2],b[3],1);back(fur.fab[i],0.45,0.85,0.22);return}
  if(L2>=1.4&&S2<0.55){fur.wd[i].box(b[0],b[1],0.085,0.5,b[2],b[3],1);return}
  if(/ofis|toplanti/.test(n)){fur.wood[i].box(b[0],b[1],0.72,0.75,b[2],b[3],1);fur.wd[i].box(cu-0.03,cu+0.03,0.085,0.72,cvv-0.03,cvv+0.03,1);return}
  fur.wood[i].box(b[0],b[1],0.085,S2<0.7?0.5:0.4,b[2],b[3],1)});
 L('SONMONTAJ',null,MT.fixture,lt,{noShadow:true,light:true,ceil:true,info:{baslik:'Aydınlatma armatürü'}});
 const v1=MAH&&MAH.defs['V-01'];L('SONMONTAJ',null,MT.ceramic,cer,{info:{baslik:'Vitrifiye',satirlar:v1?[v1.marka+' – '+v1.urun,(MAH.defs['V-04']||{}).urun||'']:[]}});L('SONMONTAJ',null,MT.chrome,chr,{info:{baslik:'Armatür',satirlar:MAH&&MAH.defs['A-01']?[MAH.defs['A-01'].marka+' – '+MAH.defs['A-01'].urun]:[]}});
 L('SONMONTAJ',null,MT.glassClear,gls);L('SONMONTAJ',null,MT.white,[pan]);
 L('MOBILYA',null,MT.wood,fur.wood);L('MOBILYA',null,MT.dark,fur.wd);L('MOBILYA',null,MT.fabric,fur.fab);L('MOBILYA',null,MT.fabric2,fur.fab2);L('MOBILYA',null,MT.cabinet,fur.cab,{info:{baslik:'Mutfak dolapları / dolap'}});L('MOBILYA',null,MT.counter,fur.cnt,{info:{baslik:'Tezgah'}});
 // --- tesisat (kat dağıtımı) şablonu
 if(PL.saglik)hastaneIc(PL,T,hc,hs);
 T.mep=KALITE[KAL].ic?mepTemplate(PL,h,slab,hc,hs):null;return T}

const GLOW=new THREE.MeshBasicMaterial({color:'#ffe2b0',toneMapped:false,transparent:true,opacity:0.9});GLOW.userData={};mats.push(GLOW);
/* hafif kalitede seçili olmayan katlarda yalnız dışarıdan fark edilen aşamalar çizilir */
const DISTAN=new Set(['DUVAR','SIVA','BOYA']);
/* bloğun iç aşamaları: genel + tipe özgü */
const asama=b=>b.oz&&b.oz.saglik?[...STAGES,...HSTAGE]:STAGES;Object.assign(STAGE_TR,STAGE_EK);
function buildInteriors(b){if(!b.PL)return;const ST=asama(b);const keys={};b.INT=[];
 for(let k=-(b.nb||0);k<b.n;k++){const PL=katPL(b,k),lobby=k===0&&b.zemin_kat!=='plan';const h=lvH(b,k),key=h.toFixed(3)+(lobby?'L':'')+'|'+(PL.no||0);const T=keys[key]||(keys[key]=interiorTemplate(PL,h,b.slab,lobby));
  const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(b.M).multiply(new THREE.Matrix4().makeTranslation(0,lvY(b,k),0));b.root.add(g);lay('icmekan',g);
  if(!lobby&&T.mep)b._mepR=T.mep.risers;
  const kk=katKod(k),code=s=>`${b.kod}.${kk}.${s}`;const items=T.layers.map(l=>{const o=new THREE.Mesh(l.geo,l.mat);o.castShadow=false;o.receiveShadow=!l.noShadow;g.add(o);
   if(l.info)info(o,Object.assign({kod:code(l.stage),dt:STAGE_TR[l.stage]},l.info,{baslik:`${l.info.baslik} – ${b.ad} ${katAd(k)}`}));return{o,l}});
  const gl=T.glow?new THREE.Mesh(T.glow,GLOW):null;if(gl){g.add(gl);gl.visible=false}
  // tesisat katmanları
  const mg=new THREE.Group();g.add(mg);lay('tesisat',mg);const mitems=[];if(T.mep)T.mep.layers.forEach(l=>{const o=new THREE.Mesh(l.geo,l.mat);o.castShadow=false;mg.add(o);o.userData.sys=l.sys;info(o,Object.assign({kod:code(l.stage)},l.info));SYSOBJ.push(o);mitems.push({o,l})});
  const F={g,k,items,mitems,gl,lit:hsh(k,b.kod.charCodeAt(0))<0.72};b.INT.push(F);
  reg(code('_IC'),()=>{const P={};ST.forEach(s=>P[s]=PR(code(s))*NCH);let any=false;
   const sel=FLOORSEL&&FLOORSEL.b===b&&FLOORSEL.k===k;items.forEach(({o,l})=>{const v=P[l.stage]>l.chunk&&!(l.until&&P[l.until]>l.chunk)&&!(sel&&l.ceil)&&!(LAYSOLO&&l.stage!=='TESKABA'&&l.stage!=='MEDGAZ')&&(sel||KALITE[KAL].ic||DISTAN.has(l.stage));o.visible=v;any=any||v});
   mitems.forEach(({o,l})=>{o.visible=P[l.stage]>l.chunk&&!(sel&&!MEPX&&l.stage==='SONMONTAJ')&&SYSON[l.sys]!==false&&(MEPX||LAYSOLO||l.stage==='SONMONTAJ'||!(P.TAVAN>=NCH&&P.BOYA>l.chunk))});
   g.visible=any||mitems.some(m=>m.o.visible);if(gl)gl.visible=!sel&&NIGHT&&F.lit&&P.SONMONTAJ>=NCH&&(b.facFloors||0)>k},{always:true,block:b.kod,floor:k});
  ST.forEach(s=>reg(code(s),()=>{},{work:p=>{if(!between(p,0,1))return[];const fp=PL.foot,r=[];for(let i=0;i<4;i++){const[x,z]=P2W(b,fp[0]+(fp[1]-fp[0])*clamp(p*0.8+0.1+hsh(i,k)*0.1),fp[2]+2+(fp[3]-fp[2]-4)*hsh(i+3,k));r.push([x,lvY(b,k)+0.08,z])}return r},
   name:`${b.ad} ${katAd(k)} – ${STAGE_TR[s]}`,block:b.kod,floor:k,inside:true,focusR:14}))}}
