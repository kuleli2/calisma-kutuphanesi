/* ===== 04 MODEL: saha, zemin, geoteknik, bodrum, bloklar (taşıyıcı, cephe, çatı) ===== */
const REG=[];               // {code, apply(p), layer, work(p)→[[x,y,z]]}
const LAYERS={};            // katman adı → [Object3D]
function lay(k,o){(LAYERS[k]||(LAYERS[k]=[])).push(o);o.userData.layer=k;return o}
function reg(code,apply,o={}){const r=Object.assign({code,apply},o);REG.push(r);return r}
const G0=new THREE.Group();S.add(G0);                    // proje sahnesinin kökü (yeni proje yüklenince temizlenir)
function newGrp(layer,parent=G0){const g=new THREE.Group();parent.add(g);if(layer)lay(layer,g);return g}
function info(o,inf){o.userData.info=inf;return o}

let PRJ=null,BL=[],PLANS={},MAH=null,E=null,H=null,EX=-5.3,SOILY=[],ZS=0,ITOP=0,SECAX='z',SECPOS=0;
const soilG=new THREE.Group(),innerG=new THREE.Group();

/* --- blok dönüşümü: plan (u,v) → dünya (x,z) --- */
function blockM(b){const y=b.yerlesim||{};const th=(y.aci||0)*Math.PI/180,m=y.ayna?-1:1,c=Math.cos(th),s=Math.sin(th);
 const a=c,bb=-m*s,cc=-s,d=-m*c;const M=new THREE.Matrix4();M.set(a,0,bb,y.x0||0, 0,1,0,0, cc,0,d,y.z0||0, 0,0,0,1);return M}
const P2W=(b,u,v)=>{const e=b.M.elements;return[e[12]+e[0]*u+e[8]*v,e[14]+e[2]*u+e[10]*v]};
const lvY=(b,k)=>b.kot?b.kot[k+b.nb]:k===0?0:b.h0+(k-1)*b.h,lvH=(b,k)=>b.kot?b.kot[k+b.nb+1]-b.kot[k+b.nb]:k===0?b.h0:b.h;
/* kat kodu ve adı: bodrumlar eksi sayıdır (B1, B2…); her katın kendi planı olabilir */
const katKod=k=>k<0?'B'+(-k):String(k).padStart(2,'0'),katAd=k=>k<0?(-k)+'. bodrum':k?k+'. kat':'zemin kat',katPL=(b,k)=>(b.PLK&&b.PLK[k])||b.PL,bodAlt=b=>b.kot?b.kot[0]:(PRJ.bodrum||{}).alt||-4.5;

/* ---------- SAHA ve ÇEVRE ---------- */
function buildContext(){const sa=PRJ.saha||{};const pb=polyBB(sa.parsel||[[0,0],[100,0],[100,100],[0,100]]);
 E={x0:pb[0]-11,x1:pb[1]+11,z0:pb[2]-13,z1:pb[3]+12};SITEC=new THREE.Vector3((pb[0]+pb[1])/2,0,(pb[2]+pb[3])/2);
 const CTX=newGrp('cevre');const SMc=o=>SM(Object.assign({ctx:true},o));
 const gm=t=>{const t2=TX.grass.clone();t2.needsUpdate=true;t2.repeat.set(t[0],t[1]);return SMc({map:t2,roughness:1})};
 [[-2500,E.x0,-2500,2500],[E.x1,2500,-2500,2500],[E.x0,E.x1,-2500,E.z0],[E.x0,E.x1,E.z1,2500]].forEach(([x0,x1,z0,z1])=>{const g=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),gm([(x1-x0)/10,(z1-z0)/10]));g.rotation.x=-Math.PI/2;g.position.set((x0+x1)/2,-0.05,(z0+z1)/2);g.receiveShadow=true;CTX.add(g)});
 const road=SMc({map:TX.asphalt,roughness:0.95}),lane=SMc({color:'#e9e4d6'}),walk=SMc({map:TX.paver,roughness:0.9}),curb=SMc({color:'#b9b6ae',roughness:0.8});
 (sa.yollar||[]).forEach(r=>{const b=MB();b.box(r.x0,r.x1,-0.05,0.04,r.z0,r.z1,8);CTX.add(b.mesh(road,false));const horiz=(r.x1-r.x0)>(r.z1-r.z0);
  const L=MB(),W=MB(),K=MB();if(horiz){const zc=(r.z0+r.z1)/2;for(let x=r.x0;x<r.x1;x+=9)L.box(x,x+4.5,0.04,0.05,zc-0.1,zc+0.1,1);W.box(r.x0,r.x1,0,0.16,r.z1,r.z1+2,3);W.box(r.x0,r.x1,0,0.16,r.z0-2,r.z0,3);K.box(r.x0,r.x1,0,0.18,r.z1,r.z1+0.15,1);K.box(r.x0,r.x1,0,0.18,r.z0-0.15,r.z0,1)}
  else{const xc=(r.x0+r.x1)/2;for(let z=r.z0;z<r.z1;z+=9)L.box(xc-0.1,xc+0.1,0.04,0.05,z,z+4.5,1);W.box(r.x1,r.x1+2,0,0.16,r.z0,r.z1,3);W.box(r.x0-2,r.x0,0,0.16,r.z0,r.z1,3);K.box(r.x1,r.x1+0.15,0,0.18,r.z0,r.z1,1);K.box(r.x0-0.15,r.x0,0,0.18,r.z0,r.z1,1)}
  CTX.add(L.mesh(lane,false),W.mesh(walk,false),K.mesh(curb,false))});
 // komşu kütleler (pencere dokulu) ve şehir dokusu
 const wt=tex(cnv(512,512,(g,w,h)=>{g.fillStyle='#d6d0c4';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=77)g.fillStyle='#c9c2b4',g.fillRect(0,y,w,6);for(let y=22;y<h;y+=77)for(let x=14;x<w;x+=64){g.fillStyle=rnd()<.12?'#a99a80':'#8a959c';g.fillRect(x,y,36,40)}}));
 const nb=(sa.komsular||[]).slice();if(sa.sehir_cevresi){for(let i=0;i<90;i++){const a=rnd()*6.283,r=170+rnd()*420,cx=SITEC.x+Math.cos(a)*r,cz=SITEC.z+Math.sin(a)*r,w=14+rnd()*26,d=12+rnd()*24,h=9+rnd()*rnd()*45;
  if((sa.yollar||[]).some(q=>cx+w/2>q.x0-4&&cx-w/2<q.x1+4&&cz+d/2>q.z0-4&&cz-d/2<q.z1+4))continue;nb.push([cx-w/2,cx+w/2,cz-d/2,cz+d/2,h])}}
 const nm=SMc({map:wt,roughness:0.8}),roofM=SMc({color:'#a24b33',roughness:0.85});
 nb.forEach(([x0,x1,z0,z1,h])=>{const t=wt.clone();t.needsUpdate=true;const o=MB();o.box(x0,x1,0,h,z0,z1,10);const m=o.mesh(SMc({map:t,roughness:0.8}),true);CTX.add(m);if(h<20&&rnd()<0.5){const r=MB();r.box(x0,x1,h,h+0.4,z0,z1,4);CTX.add(r.mesh(roofM,false))}});
 // sokak ağaçları
 const st=[];(sa.yollar||[]).forEach(r=>{const horiz=(r.x1-r.x0)>(r.z1-r.z0);if(horiz)for(let x=Math.max(r.x0,SITEC.x-260);x<Math.min(r.x1,SITEC.x+260);x+=11)st.push([x,r.z0-1.2]);else for(let z=Math.max(r.z0,SITEC.z-260);z<Math.min(r.z1,SITEC.z+260);z+=11)st.push([r.x1+1.2,z])});
 treesAt(st.filter(([x,z])=>!(x>pb[0]-2&&x<pb[1]+2&&z>pb[2]-2&&z<pb[3]+2)).map(([x,z])=>({x,z,tur:'ihlamur',s:0.8+rnd()*0.3})),CTX,true)}

/* ---------- ZEMİN TABAKALARI (kesitle kesilir) ---------- */
function zb(x0,x1,y0,y1,z0,z1,m,p){if(SECAX==='z')z0=Math.max(z0,ZS);if(SECAX==='x')x0=Math.max(x0,ZS);if(z1-z0>0.01&&x1-x0>0.01&&Math.abs(y0-y1)>0.01){const o=bx(x0,x1,Math.min(y0,y1),Math.max(y0,y1),z0,z1,m,p,4,false)}}
function clr(g){while(g.children.length){const c=g.children.pop();c.geometry&&c.geometry.dispose()}}
function buildSoil(axis,pos){SECAX=axis;ZS=pos;clr(soilG);const XA=H.x0-6,XB=H.x1+6,ZA=H.z0-6,ZB=H.z1+4;
 SOILY.forEach((l,i)=>{const m=soilM[i],a=l.ust,b=l.alt,mid=Math.max(b,EX);
  if(a>EX){// kazı dışındaki çerçeve
   zb(E.x0,E.x1,a,mid,E.z0,H.z0,m,soilG);zb(E.x0,E.x1,a,mid,H.z1,E.z1,m,soilG);zb(E.x0,H.x0,a,mid,H.z0,H.z1,m,soilG);zb(H.x1,E.x1,a,mid,H.z0,H.z1,m,soilG)}
  if(b<EX)zb(E.x0,E.x1,Math.min(a,EX),b,E.z0,E.z1,m,soilG)});
 const yw=(PRJ.zemin||{}).yeraltisuyu;if(yw!==undefined){zb(E.x0,E.x1,yw-0.01,yw+0.01,E.z0,H.z0,MT.water,soilG);zb(E.x0,E.x1,yw-0.01,yw+0.01,H.z1,E.z1,MT.water,soilG);zb(E.x0,H.x0,yw-0.01,yw+0.01,H.z0,H.z1,MT.water,soilG);zb(H.x1,E.x1,yw-0.01,yw+0.01,H.z0,H.z1,MT.water,soilG)}
 // yüzey
 zb(E.x0,E.x1,0,0.02,E.z0,ZA,MT.grass,soilG);zb(E.x0,E.x1,0,0.02,ZB,E.z1,MT.grass,soilG);zb(E.x0,XA,0,0.02,ZA,ZB,MT.grass,soilG);zb(XB,E.x1,0,0.02,ZA,ZB,MT.grass,soilG);
 zb(XA,XB,0,0.025,ZA,H.z0,YARD,soilG);zb(XA,XB,0,0.025,H.z1,ZB,YARD,soilG);zb(XA,H.x0,0,0.025,H.z0,H.z1,YARD,soilG);zb(H.x1,XB,0,0.025,H.z0,H.z1,YARD,soilG);
 buildInner(ITOP,true)}
function buildInner(top,force){if(!force&&Math.abs(top-ITOP)<0.04)return;ITOP=top;clr(innerG);
 SOILY.forEach((l,i)=>{const y0=Math.min(l.ust,top),y1=Math.max(l.alt,EX);if(y0>y1+0.01)zb(H.x0,H.x1,y0,y1,H.z0,H.z1,soilM[i],innerG)});
 const yw=(PRJ.zemin||{}).yeraltisuyu;if(yw!==undefined&&top>yw)zb(H.x0,H.x1,yw-0.01,yw+0.01,H.z0,H.z1,MT.water,innerG);
 if(top>-0.01)zb(H.x0,H.x1,0,0.08,H.z0,H.z1,MT.gravel,innerG)}
const YARD=SM({map:TX.gravel,roughness:1});

/* ---------- ŞANTİYE ---------- */
function buildSite(){const sa=PRJ.saha||{};const SITE=newGrp('santiye');const par=sa.parsel||[];const gate=sa.santiye_kapisi;
 const hoardT=tex(cnv(1024,704,(g,w,h)=>{g.fillStyle='#1f5d4a';g.fillRect(0,0,w,h);g.fillStyle='#f2b705';g.fillRect(0,h-68,w,68);g.fillStyle='#2b7560';g.fillRect(0,0,w,52);g.fillStyle='#fff';g.font='bold 120px sans-serif';g.textAlign='center';
  const nm=(PRJ.proje.ad||'PROJE').toUpperCase().replace(/\(.*\)/,'').trim();g.fillText(nm.slice(0,12),w/2,300);g.font='52px sans-serif';g.fillStyle='#cfe3dc';g.fillText(PRJ.proje.yer||'',w/2,420)}),1);
 const hm=SM({map:hoardT,roughness:0.7});const posts=[];
 for(let k=0;k<par.length;k++){const[x0,z0]=par[k],[x1,z1]=par[(k+1)%par.length];const len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/3.5));
  for(let i=0;i<n;i++){const xa=x0+(x1-x0)*i/n,za=z0+(z1-z0)*i/n,xb=x0+(x1-x0)*(i+1)/n,zb2=z0+(z1-z0)*(i+1)/n;if(gate&&Math.hypot((xa+xb)/2-gate[0],(za+zb2)/2-gate[1])<5)continue;
   const o=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(xb-xa,zb2-za),2.4,0.06),hm);o.position.set((xa+xb)/2,1.25,(za+zb2)/2);o.rotation.y=-Math.atan2(zb2-za,xb-xa);o.castShadow=true;SITE.add(o);posts.push([xa,0,2.5,za])}}
 cyl(posts,0.05,MT.steel,SITE,6);
 const of=(sa.santiye_tesisleri||{}).ofis;if(of){const cb=MB(),wb=MB();const[x0,x1,z0,z1]=of;for(let x=x0;x+6<=x1;x+=6.4){[0,2.9].forEach(y=>{cb.box(x,x+6,y+0.1,y+2.8,z0,z0+2.5,3);for(let w=x+0.6;w<x+5.6;w+=1.6)wb.box(w,w+1,y+1.2,y+2.2,z0-0.05,z0,1)})}SITE.add(cb.mesh(MT.cont),wb.mesh(MT.glass,false))}
 const sk=(sa.santiye_tesisleri||{}).stok;if(sk){const[x0,x1,z0,z1]=sk;const bars=[];for(let i=0;i<6;i++)for(let j=0;j<10;j++)bars.push([x0+j*0.18,0.2+i*0.12,z0-4,new THREE.Vector3(0,0,1),10]);cyl(bars,0.05,MT.anchor,SITE,5);const pl=MB();for(let i=0;i<4;i++)pl.box(x0+12,x0+14.4,0.1+i*0.25,0.32+i*0.25,z0,z0+1.2,2.4);SITE.add(pl.mesh(MT.ply))}
 const pb=polyBB(par);cyl([[pb[0]+0.5,0,10,pb[2]+0.5],[pb[1]-0.5,0,10,pb[2]+0.5],[pb[1]-0.5,0,10,pb[3]-0.5],[pb[0]+0.5,0,10,pb[3]-0.5]],0.12,MT.steel,SITE,6);
 reg('SAHA.MOBIL',p=>{SITE.visible=p>0&&PR('PEYZAJ.SERT')<0.45;SITE.scale.y=Math.min(1,0.2+p*0.8)},{name:'Şantiye kurulumu'});
 const SK=newGrp('santiye');[[0.15,0.15],[0.5,0.15],[0.85,0.15],[0.15,0.85],[0.5,0.85],[0.85,0.85]].forEach(([a,b])=>{const x=H.x0+(H.x1-H.x0)*a,z=H.z0+(H.z1-H.z0)*b;part(B3(1.6,0.9,2.6),MT.orange,x,0.55,z,SK);part(B3(0.3,6,0.3),MT.steelY,x,3.4,z+1,SK)});
 reg('SONDAJ',p=>{SK.visible=p>0&&p<1},{work:p=>p>0&&p<1?[[H.x0+(H.x1-H.x0)*0.5,0,H.z0+8]]:[]})}

/* ---------- İŞ MAKİNELERİ (prosedürel) ---------- */
function tracks(g,len,wid){part(B3(0.7,0.8,len),MT.dark,-wid/2,0.4,0,g);part(B3(0.7,0.8,len),MT.dark,wid/2,0.4,0,g)}
function pileRig(mast=21,col=MT.orange){const g=new THREE.Group();tracks(g,5,3);part(B3(2.8,1.4,4.2),col,0,1.6,-0.6,g);part(B3(1.2,1.5,1.4),MT.glass,1.0,2.9,0.6,g);part(B3(2.6,0.8,1.2),MT.dark,0,2.1,-2.6,g);
 part(boxG(0.7,mast,0.7,1.4),MT.lattice,0,mast/2+1,2.3,g);part(B3(0.9,0.5,0.9),col,0,mast+1.2,2.3,g);part(new THREE.CylinderGeometry(0.22,0.22,mast*0.8,8),MT.steel,0,mast*0.45,2.9,g);part(B3(1.4,1,1.2),col,0,2.6,2.9,g);return g}
function excavator(){const g=new THREE.Group();tracks(g,4.6,2.8);const up=new THREE.Group();up.position.y=1;g.add(up);part(B3(2.8,1.2,3.6),MT.steelY,0,0.7,-0.4,up);part(B3(1.1,1.4,1.2),MT.glass,0.9,1.9,0.8,up);part(B3(2.6,1,1),MT.dark,0,0.9,-2.2,up);
 const boom=new THREE.Group();boom.position.set(-0.3,1.2,1.2);up.add(boom);const b1=part(B3(0.5,0.6,5.6),MT.steelY,0,1.6,2.4,boom);b1.rotation.x=-0.55;const arm=new THREE.Group();arm.position.set(0,3.1,4.9);boom.add(arm);const a1=part(B3(0.4,0.5,3.4),MT.steelY,0,-1.2,1.0,arm);a1.rotation.x=0.95;part(B3(1.1,0.9,1),MT.dark,0,-2.6,1.9,arm);return g}
function truck(col=MT.white){const g=new THREE.Group();part(B3(2.5,0.9,8.5),MT.dark,0,0.9,0,g);part(B3(2.5,2,2.2),col,0,2.1,3.3,g);part(B3(2.3,0.8,0.08),MT.glass,0,2.5,4.42,g);const bed=part(B3(2.5,1.7,5.6),MT.orange,0,2.3,-1.2,g);
 const w=[];[-3,-1.6,3.2].forEach(z=>[-1.1,1.1].forEach(x=>w.push([x-0.25,0.5,z,new THREE.Vector3(1,0,0),0.5])));cyl(w,0.5,MT.dark,g,12);g.userData.bed=bed;return g}
function mixer(){const g=truck(MT.white);g.remove(g.userData.bed);const d=part(new THREE.CylinderGeometry(1.1,1.3,4.6,16),MT.white,0,2.8,-1.2,g);d.rotation.x=Math.PI/2-0.25;return g}
function pumpTruck(){const g=truck(MT.white);g.remove(g.userData.bed);part(B3(2.4,1,4.5),MT.steelY,0,1.9,-1.2,g);const bm=new THREE.Group();bm.position.set(0,2.6,-1.2);g.add(bm);const segs=[];let p=bm;
 [[13,0.9],[11,-0.4],[9,-0.9]].forEach(([L,a])=>{const s=new THREE.Group();s.rotation.x=-a;p.add(s);part(B3(0.45,0.45,L),MT.steelY,0,0,L/2,s);const n=new THREE.Group();n.position.z=L;s.add(n);segs.push(s);p=n});g.userData.segs=segs;return g}
function towerCrane(){const g=new THREE.Group();const lm=MT.lattice.clone();lm.map=MT.lattice.map.clone();lm.map.needsUpdate=true;mats.push(lm);const mast=part(B3(1.8,1,1.8),lm,0,0.5,0,g);
 const top=new THREE.Group();g.add(top);part(B3(2.2,2.2,2.2),MT.steelY,0,0,0,top);part(B3(1.8,1.6,2),MT.glass,1.6,0.2,1.2,top);part(boxG(1.2,1.4,48,1.8),MT.lattice,0,0.9,25,top);part(boxG(1.6,1.2,14,1.8),MT.lattice,0,0.8,-8,top);
 part(B3(2.4,2.6,3),MT.concD,0,-0.4,-13,top);part(boxG(1.2,6,1.2,1.8),MT.lattice,0,4,0,top);const t1=part(new THREE.CylinderGeometry(0.05,0.05,25.6,4),MT.steel,0,4.25,12.5,top);t1.rotation.x=1.787;const t2=part(new THREE.CylinderGeometry(0.05,0.05,15.1,4),MT.steel,0,4.2,-7,top);t2.rotation.x=-1.951;
 const trol=part(B3(1.2,0.5,1.4),MT.dark,0,0.1,18,top);const cab=part(new THREE.CylinderGeometry(0.04,0.04,1,4),MT.steel,0,0,18,top);const hook=part(B3(0.7,0.9,0.7),MT.orange,0,0,18,top);const load=part(B3(2.4,0.3,1.2),MT.ply,0,0,18,top);
 const ring=new THREE.Mesh(new THREE.RingGeometry(47.5,48,128),new THREE.MeshBasicMaterial({color:'#f2b705',transparent:true,opacity:0.55,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=0.3;g.add(ring);lay('vincCember',ring);
 g.userData={mast,top,trol,cab,hook,load,ring};return g}
function setCrane(c,h,ang,reach,hookY){const u=c.userData;u.mast.scale.y=h;u.mast.position.y=h/2;u.mast.material.map.repeat.set(1,h/1.8);u.top.position.y=h+1.1;u.top.rotation.y=ang;
 u.trol.position.z=reach;const dy=Math.max(2,h+1.1-hookY);u.cab.position.set(0,-dy/2,reach);u.cab.scale.y=dy;u.hook.position.set(0,-dy,reach);u.load.position.set(0,-dy-0.9,reach)}
const MACH=newGrp('santiye',S);
const WN=90;const wBody=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22,0.18,1.15,8),MT.vest,WN),wHead=new THREE.InstancedMesh(new THREE.SphereGeometry(0.17,10,8),MT.helmet,WN);
wBody.castShadow=wHead.castShadow=true;MACH.add(wBody,wHead);
function workers(list){const n=Math.min(WN,list.length);list.slice(0,n).forEach(([x,y,z],i)=>{_o.rotation.set(0,0,0);_o.scale.set(1,1,1);_o.position.set(x,y+0.6,z);_o.updateMatrix();wBody.setMatrixAt(i,_o.matrix);_o.position.set(x,y+1.32,z);_o.updateMatrix();wHead.setMatrixAt(i,_o.matrix)});
 wBody.count=wHead.count=n;wBody.instanceMatrix.needsUpdate=wHead.instanceMatrix.needsUpdate=true}

/* ---------- GEOTEKNİK ---------- */
const between=(p,a,b)=>p>a&&p<b;
function along(list,p,half){const n=list.length;return half?[Math.min(n-1,Math.floor(p*n/2)),Math.min(n-1,Math.floor(n/2+p*n/2))]:[Math.min(n-1,Math.floor(p*n))]}
function perim(step,off,f){for(let x=H.x0;x<=H.x1;x+=step)f(x,H.z0-off,{x:0,z:1});for(let z=H.z0+step;z<H.z1;z+=step)f(H.x1+off,z,{x:-1,z:0});for(let x=H.x1;x>=H.x0;x-=step)f(x,H.z1+off,{x:0,z:-1});for(let z=H.z1-step;z>H.z0;z-=step)f(H.x0-off,z,{x:1,z:0})}
function buildGeo(){const gt=PRJ.geoteknik;if(!gt)return;const GG=newGrp('geoteknik');const RAD=BL.filter(b=>b.kazik).map(b=>({x0:b.kazik.alan[0],x1:b.kazik.alan[1],z0:b.kazik.alan[2],z1:b.kazik.alan[3],b}));
 // iksa
 if(gt.iksa){const ik=gt.iksa,iks=[],iksN=[];perim(ik.aralik||0.6,(ik.cap||0.8)/2,(x,z,n)=>{iks.push([x,ik.alt||-15,0,z]);iksN.push(n)});const g=newGrp(null,GG);const im=cyl(iks,(ik.cap||0.8)/2,MT.pile,g,14),it=cyl(iks.map(a=>[a[0],0,0.1,a[3]]),(ik.cap||0.8)/2+0.01,MT.concD,g,14,false);
  info(im,{baslik:'İksa: kesişen fore kazık perdesi',satirlar:[`Ø${(ik.cap*100)|0} cm, ${iks.length} kazık, alt kot ${ik.alt} m`]});const rigs=[pileRig(),pileRig()];rigs.forEach(r=>MACH.add(r));
  reg('IKSA',p=>{g.visible=p>0;im.count=it.count=Math.ceil(iks.length*p);rigs.forEach((r,i)=>{r.visible=between(p,0,1);if(r.visible){const j=along(iks,p,true)[i],a=iks[j],n=iksN[j];r.position.set(a[0]+n.x*2.6,0,a[3]+n.z*2.6);r.rotation.y=Math.atan2(-n.x,-n.z)}})},
   {work:p=>between(p,0,1)?rigs.map(r=>[r.position.x+1.5,0,r.position.z+1]):[],name:'İksa'});
  if(ik.baslik_kirisi!==false){const c=MB();c.box(H.x0-1,H.x1+1,-1,0.1,H.z0-1,H.z0);c.box(H.x0-1,H.x1+1,-1,0.1,H.z1,H.z1+1);c.box(H.x0-1,H.x0,-1,0.1,H.z0,H.z1);c.box(H.x1,H.x1+1,-1,0.1,H.z0,H.z1);const m=c.mesh(MT.conc);GG.add(m);reg('IKSA.BASLIK',p=>m.visible=p>0)}}
 // jet grout
 if(gt.jet_grout){const j=gt.jet_grout,L=[];for(let z=H.z0+j.aralik/2;z<H.z1;z+=j.aralik){const row=[];for(let x=H.x0+j.aralik/2;x<H.x1;x+=j.aralik)row.push([x,j.alt,EX,z]);if((L.length/50|0)%2)row.reverse();L.push(...row)}
  const g=newGrp(null,GG);const im=cyl(L,j.cap/2,MT.jg,g,10,false);const top=cyl(L.map(a=>[a[0],0.06,0.12,a[3]]),j.cap/2+0.02,MT.jg,g,10,false);info(im,{baslik:'Jet grout kolonları',satirlar:[`Ø${(j.cap*100)|0} cm, ${L.length} kolon, ${j.aralik} m kare ağ`]});
  const rigs=[pileRig(13,MT.blue),pileRig(13,MT.blue)];rigs.forEach(r=>MACH.add(r));const plant=new THREE.Group();MACH.add(plant);part(new THREE.CylinderGeometry(1.4,1.4,9,16),MT.white,H.x1-1,4.5,H.z1+6,plant);part(new THREE.CylinderGeometry(1.4,1.4,9,16),MT.white,H.x1+2.5,4.5,H.z1+6,plant);
  reg('JETGROUT',p=>{g.visible=p>0;im.count=top.count=Math.ceil(L.length*p);top.visible=ITOP>-0.05;rigs.forEach((r,i)=>{r.visible=between(p,0,1);if(r.visible){const a=L[along(L,p,true)[i]];r.position.set(a[0],0.08,a[3]-2.4)}});plant.visible=between(p,0,1)},
   {work:p=>between(p,0,1)?rigs.map(r=>[r.position.x+1.6,0.08,r.position.z+1.4]):[],name:'Jet grout'})}
 // blok kazıkları
 RAD.forEach(r=>{const k=r.b.kazik,l=[];for(let i=0;i<k.satir;i++){const row=[];for(let j=0;j<k.sutun;j++)row.push([r.x0+1.2+i*(r.x1-r.x0-2.4)/(k.satir-1),k.alt,gt.kule_alti_alt||EX,r.z0+1.2+j*(r.z1-r.z0-2.4)/(k.sutun-1)]);if(i%2)row.reverse();l.push(...row)}
  const g=newGrp(null,GG);const im=cyl(l,k.cap/2,MT.pile,g,14),tp=cyl(l.map(a=>[a[0],0.06,0.14,a[3]]),k.cap/2+0.02,MT.concD,g,14,false);info(im,{baslik:`${r.b.ad} fore kazıkları`,satirlar:[`${l.length} adet Ø${k.cap*100|0} cm, alt kot ${k.alt} m`]});
  const rig=pileRig(24,MT.orange);MACH.add(rig);reg('KAZIK.'+r.b.kod,p=>{g.visible=p>0;im.count=tp.count=Math.ceil(l.length*p);tp.visible=ITOP>-0.05;rig.visible=between(p,0,1);if(rig.visible){const a=l[along(l,p)[0]];rig.position.set(a[0],ITOP+0.08,a[3]-2.4)}},{work:p=>between(p,0,1)?[[rig.position.x+1.5,ITOP+0.08,rig.position.z+1]]:[],name:r.b.ad+' kazıkları'})});
 // çekme kazıkları
 if(gt.cekme_kazigi){const c=gt.cekme_kazigi,l=[];for(let x=H.x0+2.5;x<H.x1;x+=c.aralik)for(let z=H.z0+2.5;z<H.z1;z+=c.aralik){if(!RAD.some(r=>x>r.x0-1&&x<r.x1+1&&z>r.z0-1&&z<r.z1+1))l.push([x,c.alt,EX,z])}
  const g=newGrp(null,GG);const im=cyl(l,c.cap/2,MT.pile,g,10),tp=cyl(l.map(a=>[a[0],0.06,0.14,a[3]]),c.cap/2+0.01,MT.concD,g,10,false);const rig=pileRig(18,MT.orange);MACH.add(rig);info(im,{baslik:'Çekme kazıkları',satirlar:[`${l.length} adet Ø${c.cap*100|0} cm`]});
  reg('CEKME',p=>{g.visible=p>0;im.count=tp.count=Math.ceil(l.length*p);tp.visible=ITOP>-0.05;rig.visible=between(p,0,1);if(rig.visible){const a=l[along(l,p)[0]];rig.position.set(a[0],ITOP+0.08,a[3]-2.4)}},{work:p=>between(p,0,1)?[[rig.position.x+1.5,ITOP+0.08,rig.position.z+1]]:[],name:'Çekme kazıkları'})}
 // susuzlaştırma
 if(gt.su_cekme){const w=[];perim(gt.su_cekme.aralik,-1.4,(x,z)=>w.push([x,z]));const g=newGrp(null,GG);cyl(w.map(([x,z])=>[x,gt.su_cekme.derinlik,0.4,z]),0.18,MT.blue,g,8);w.forEach(([x,z])=>part(B3(0.7,0.7,0.7),MT.blue,x,0.75,z,g));
  const p2=MB();p2.box(H.x0-0.2,H.x1+0.2,0.55,0.75,H.z0-1.4,H.z0-1.2,1);p2.box(H.x0-0.2,H.x1+0.2,0.55,0.75,H.z1+1.2,H.z1+1.4,1);g.add(p2.mesh(MT.blue));info(g.children[0],{baslik:'Su çekme kuyuları',satirlar:[`${w.length} kuyu, ${gt.su_cekme.derinlik} m`]});reg('SUCEKME',p=>g.visible=p>0&&PR('BODRUM.DOSEME')<1)}
 // kazı (kademeler), rampa, ekskavatör ve kamyonlar
 const kd=gt.kazi_kademeleri||[EX];const ramp=new THREE.Group();MACH.add(ramp);bx(-2,2,-0.25,0.25,-11,11,MT.gravel,ramp,3);const rp=(PRJ.bodrum||{}).rampa||{x:H.x1-6,z:(H.z0+H.z1)/2};ramp.position.set(rp.x,0,rp.z);
 const exc=[excavator(),excavator()];exc.forEach(e=>MACH.add(e));const trk=[truck(),truck(),truck()];trk.forEach(t=>MACH.add(t));
 const KZ={top:0};kd.forEach((lv,i)=>reg('KAZI.'+(i+1),p=>{KZ['p'+i]=p},{name:'Kazı '+(i+1)+'. kademe'}));
 reg('_KAZI',()=>{let top=0;kd.forEach((lv,i)=>{const prev=i?kd[i-1]:0;top+=(lv-prev)*(KZ['p'+i]||0)});buildInner(top);const dig=kd.some((l,i)=>between(KZ['p'+i]||0,0,1));const pp=kd.map((l,i)=>KZ['p'+i]||0).reverse().find(p=>p>0)||0;
  exc.forEach((e,i)=>{e.visible=dig;if(dig){e.position.set(H.x0+12+pp*(H.x1-H.x0-24),top,i?H.z1-17:H.z0+17);e.rotation.y=i?Math.PI:0}});
  ramp.visible=dig||((KZ['p'+(kd.length-1)]||0)>=1&&PR('RADYE')<0.2);if(ramp.visible){ramp.position.y=top/2;ramp.rotation.x=-Math.asin(Math.min(0.99,-top/22))}
  trk.forEach((t,i)=>{t.visible=dig;if(dig){if(i<2){t.position.set(rp.x-2+i*3.6,0,i?H.z1+8:H.z0-3);t.rotation.y=i?Math.PI:0}else{t.position.set(rp.x,top/2+0.3,rp.z);t.rotation.y=Math.PI;t.rotation.x=ramp.rotation.x}}})},
  {work:()=>exc.filter(e=>e.visible).map(e=>[e.position.x-3,e.position.y,e.position.z+2]),always:true});
 // ankraj
 if(gt.ankraj){const a=gt.ankraj,L=[],ce=Math.cos(a.egim*Math.PI/180),se=Math.sin(a.egim*Math.PI/180);perim(a.aralik,-0.3,(x,z,n)=>L.push([x,a.kot,z,new THREE.Vector3(-n.x*ce,-se,-n.z*ce),a.boy]));
  const g=newGrp(null,GG);const im=cyl(L,0.08,MT.anchor,g,6);const w=MB();w.box(H.x0,H.x1,a.kot-0.5,a.kot+0.3,H.z0,H.z0+0.5);w.box(H.x0,H.x1,a.kot-0.5,a.kot+0.3,H.z1-0.5,H.z1);w.box(H.x0,H.x0+0.5,a.kot-0.5,a.kot+0.3,H.z0,H.z1);w.box(H.x1-0.5,H.x1,a.kot-0.5,a.kot+0.3,H.z0,H.z1);const wm=w.mesh(MT.steel);g.add(wm);
  info(im,{baslik:'Ankrajlar ve kuşak kirişi',satirlar:[`${L.length} ankraj, ${a.boy} m, ${a.egim}° eğim`]});reg('ANKRAJ',p=>{g.visible=p>0;im.count=Math.ceil(L.length*p);wm.visible=p>=0.3},{name:'Ankraj'})}
 if(PRJ.uretilen){GG.userData.RAD=RAD;buildTemel(GG);return}
 // grobeton, yalıtım, radye
 const gb=bx(H.x0,H.x1,EX-0.16,EX-0.06,H.z0,H.z1,MT.concD,GG,6,false);reg('GROBETON',p=>gb.visible=p>0);
 const mb=bx(H.x0,H.x1,EX-0.06,EX,H.z0,H.z1,MT.memb,GG,6,false);info(mb,{baslik:'Temel su yalıtımı',satirlar:[MAH&&MAH.defs['Y-01']?`${MAH.defs['Y-01'].marka} ${MAH.defs['Y-01'].urun}`:'Membran']});reg('YALITIM.TEMEL',p=>mb.visible=p>0);
 const zr=gt.radye_dokum_bolgeleri||{x:[H.x0,H.x1],z:[H.z0,H.z1]};const RB=[],RBR=[];const RG=newGrp(null,GG);
 for(let j=0;j+1<zr.z.length;j++)for(let i=0;i+1<zr.x.length;i++){const g=new THREE.Group();RG.add(g);RB.push(g);bx(zr.x[i],zr.x[i+1],EX,gt.radye_ust||-4.5,zr.z[j],zr.z[j+1],MT.slab,g,4);
  RAD.forEach(r=>{const x0=Math.max(r.x0,zr.x[i]),x1=Math.min(r.x1,zr.x[i+1]),z0=Math.max(r.z0,zr.z[j]),z1=Math.min(r.z1,zr.z[j+1]);if(x1>x0&&z1>z0)bx(x0,x1,gt.kule_alti_alt||EX,EX,z0,z1,MT.slab,g,4)});
  const rb=new THREE.Mesh(new THREE.PlaneGeometry(zr.x[i+1]-zr.x[i],zr.z[j+1]-zr.z[j]),MT.rebar);rb.rotation.x=-Math.PI/2;rb.position.set((zr.x[i]+zr.x[i+1])/2,(gt.radye_ust||-4.5)-0.25,(zr.z[j]+zr.z[j+1])/2);MT.rebar.map.repeat.set(15,15);RG.add(rb);RBR.push(rb)}
 info(RB[0]&&RB[0].children[0],{baslik:'Radye temel',satirlar:[`${RB.length} döküm bölgesi`]});
 reg('RADYE',p=>{RG.visible=p>0||PR('YALITIM.TEMEL')>=1;const n=RB.length;RB.forEach((g,i)=>{g.visible=p*n>i+0.02;RBR[i].visible=!g.visible&&p*n>i-1&&PR('YALITIM.TEMEL')>=1})},{pour:p=>between(p,0,1)?{x:SITEC.x,z:H.z0-6,y:-5}:null,work:p=>{if(!between(p,0,1))return[];const n=RB.length,i=Math.min(n-1,Math.floor(p*n));const b=RB[i].children[0];b.geometry.computeBoundingBox();const c=b.geometry.boundingBox.getCenter(new THREE.Vector3());return[[c.x,gt.radye_ust||-4.5,c.z],[c.x+3,gt.radye_ust||-4.5,c.z+2],[c.x-3,gt.radye_ust||-4.5,c.z-2]]},name:'Radye'});
 GG.userData.RAD=RAD}

/* ---------- BODRUM ---------- */
function buildBasement(){const bd=PRJ.bodrum;if(!bd)return;const BG=newGrp('tasiyici');const[x0,x1,z0,z1]=bd.alan,yb=bd.alt;const RAD=BL.filter(b=>b.kazik).map(b=>b.kazik.alan);
 const b=MB();b.box(x0,x1,yb,0,z0,z0+0.4);b.box(x0,x1,yb,0,z1-0.4,z1);b.box(x0,x0+0.4,yb,0,z0,z1);b.box(x1-0.4,x1,yb,0,z0,z1);const ax=bd.kolon_aks||[8,8];
 for(let x=x0+ax[0]/2;x<x1-2;x+=ax[0])for(let z=z0+ax[1]/2;z<z1-2;z+=ax[1]){if(!RAD.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]))b.box(x-0.3,x+0.3,yb,-0.3,z-0.3,z+0.3)}
 // kule çekirdekleri bodrumda
 BL.filter(b=>b.PL).forEach(bl=>{[...bl.PL.perde,...bl.PL.kolon].forEach(p=>{const g=prism(p,yb,-0.3,2.4);b.add(g,bl.M)})});
 const bm=b.mesh(MT.conc);BG.add(bm);info(bm,{baslik:'Bodrum perde ve kolonları',satirlar:[`Bodrum kotu ${yb} m`]});
 reg('BODRUM.KABA',p=>BG.visible=p>0,{work:p=>between(p,0,1)?[[x0+5+p*(x1-x0-10),yb,z0+3],[x0+5+p*(x1-x0-10),yb,z1-3]]:[],name:'Bodrum kaba yapı'});
 const yal=bx(x0-0.03,x1+0.03,yb,-0.05,z0-0.03,z1+0.03,MT.memb,newGrp('tasiyici'),4,false);yal.visible=false;reg('BODRUM.YALITIM',p=>yal.visible=p>0&&p<1);
 const zr=(PRJ.geoteknik||{}).radye_dokum_bolgeleri||{x:[x0,x1],z:[z0,z1]};const SG=newGrp('tasiyici');const SB=[];
 for(let j=0;j+1<zr.z.length;j++)for(let i=0;i+1<zr.x.length;i++)SB.push(bx(zr.x[i],zr.x[i+1],-0.3,0,zr.z[j],zr.z[j+1],MT.slab,SG,4));
 reg('BODRUM.DOSEME',p=>{SG.visible=p>0;SB.forEach((o,i)=>o.visible=p*SB.length>i+0.02)},{pour:p=>between(p,0,1)?{x:SITEC.x,z:z0-6,y:0}:null,name:'Zemin kat döşemesi'});
 // otopark kaplaması, şeritler, rampa
 const IG=newGrp('icmekan');const ep=bx(x0+0.4,x1-0.4,yb,yb+0.02,z0+0.4,z1-0.4,finishMat('D-06',MAH&&MAH.defs['D-06']),IG,4,false);const st=MB();
 for(let x=x0+3;x<x1-3;x+=2.6)for(const z of[z0+6,z1-6])st.box(x,x+0.1,yb+0.021,yb+0.024,z-2.5,z+2.5,1);IG.add(st.mesh(MT.white,false));info(ep,{baslik:'Kapalı otopark',satirlar:[MAH&&MAH.defs['D-06']?MAH.defs['D-06'].urun:'Epoksi']});
 reg('BODRUM.INCE',p=>IG.visible=p>0)}

/* ---------- BLOKLAR: taşıyıcı sistem, kalıp, cephe, çatı ---------- */
function buildTower(b){const PL=b.PL,M=b.M,fp=PL.foot,[u0,u1,v0,v1]=fp,NF=b.n,TOP=lvY(b,NF-1)+lvH(b,NF-1);b.TOP=TOP;b.FL=[];
 const root=new THREE.Group();G0.add(root);b.root=root;
 // şablon geometriler (kat yüksekliğine göre önbellekli)
 const TPL={};const tpl=h=>{if(TPL[h])return TPL[h];const ys=h-b.slab;const v=MB(),vf=MB();[...PL.perde,...PL.kolon].forEach(p=>{v.add(prism(p,0,ys,2.4));vf.add(prism(inflate(p,0.05),0,ys,2.4))});
  const bm=[[u0,u1,v0,v0+0.3],[u0,u1,v1-0.3,v1],[u0,u0+0.3,v0,v1],[u1-0.3,u1,v0,v1]];bm.forEach(r=>v.box(r[0],r[1],ys-0.5,ys,r[2],r[3]));
  const s=MB();s.box(u0,u1,ys,h,v0,v1,4);PL.balc.forEach(p=>s.add(prism(p,ys+0.02,h,2.4)));const sf=MB();sf.box(u0,u1,ys-0.05,ys,v0,v1,2.4);
  const sc=MB();const o=0.6,top=h+1.3;sc.box(u0-o,u1+o,0.3,top,v0-o,v0-o+0.04,4);sc.box(u0-o,u1+o,0.3,top,v1+o-0.04,v1+o,4);sc.box(u0-o,u0-o+0.04,0.3,top,v0-o,v1+o,4);sc.box(u1+o-0.04,u1+o,0.3,top,v0-o,v1+o,4);
  return TPL[h]={v:v.geo(),vf:vf.geo(),s:s.geo(),sf:sf.geo(),sc:sc.geo()}};
 const props=[];for(let u=u0+0.8;u<u1;u+=1.6)for(let w=v0+0.8;w<v1;w+=1.6)props.push([u,w]);
 for(let k=0;k<NF;k++){const y0=lvY(b,k),h=lvH(b,k),T=tpl(h);const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(0,y0,0));root.add(g);lay('tasiyici',g);
  const mk=(geo,m,sh=true)=>{const o=new THREE.Mesh(geo,m);o.castShadow=sh;o.receiveShadow=true;g.add(o);return o};
  const F={g,y0,h,v:mk(T.v,MT.conc),vf:mk(T.vf,MT.ply),s:mk(T.s,MT.slab),sf:mk(T.sf,MT.ply),sc:mk(T.sc,MT.screen,false)};
  info(F.v,{baslik:`${b.ad} ${k?k+'. kat':'zemin kat'} – taşıyıcı sistem`,kod:`${b.kod}.${String(k).padStart(2,'0')}.KABA`});info(F.s,F.v.userData.info);
  const pg=new THREE.Group();g.add(pg);cyl(props.map(([u,w])=>[u,0,h-b.slab-0.05,w]),0.04,MT.steel,pg,5,false);F.pr=pg;
  b.FL.push(F);const code=`${b.kod}.${String(k).padStart(2,'0')}.KABA`;
  reg(code,p=>{g.visible=p>0;if(!(p>0))return;F.vf.visible=p>0.02&&p<0.4;F.v.visible=p>=0.3;F.sf.visible=p>=0.35&&p<0.9;F.s.visible=p>=0.85;
   const p2=k+2<NF?PR(`${b.kod}.${String(k+2).padStart(2,'0')}.KABA`):PR(b.kod+'.CATI');F.pr.visible=p>=0.35&&p2<0.5;const pn=k+1<NF?PR(`${b.kod}.${String(k+1).padStart(2,'0')}.KABA`):PR(b.kod+'.CATI');F.sc.visible=pn<1&&PR(b.kod+'.CEPHE')<=0&&LAYON('santiye')},
   {work:p=>{if(!between(p,0,1))return[];const y=y0+(p>=0.85?h:0);const r=[];for(let i=0;i<7;i++){const[x,z]=P2W(b,u0+4+(u1-u0-8)*hsh(i,k),v0+3+(v1-v0-6)*hsh(i+9,k));r.push([x,y,z])}return r},
    top:p=>p>0?y0+h*(p>=0.85?1:Math.min(1,p*1.3)):null,pour:p=>between(p,0.75,0.92)?{x:P2W(b,(u0+u1)/2,v0-12)[0],z:P2W(b,(u0+u1)/2,v0-12)[1],y:y0+h}:null,name:`${b.ad} ${k?k+'. kat':'zemin kat'} kaba yapı`,block:b.kod,floor:k})}
 // çatı
 const ca=b.cati||{};const RG=new THREE.Group();RG.matrixAutoUpdate=false;RG.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(0,TOP,0));root.add(RG);lay('tasiyici',RG);RG.userData.roof=true;
 const rb=MB(),pp=ca.parapet||1.1;[[u0,u1,v0,v0+0.25],[u0,u1,v1-0.25,v1],[u0,u0+0.25,v0,v1],[u1-0.25,u1,v0,v1]].forEach(r=>rb.box(r[0],r[1],0,pp,r[2],r[3]));if(ca.makine){const m=ca.makine;rb.box(m[0],m[1],0,3.6,m[2],m[3])}
 const rm=rb.mesh(MT.concD);RG.add(rm);const gr=bx(u0+0.25,u1-0.25,0,0.12,v0+0.25,v1-0.25,MT.gravel,RG,3,false);info(rm,{baslik:`${b.ad} çatı`,satirlar:[MAH&&MAH.defs['Y-04']?MAH.defs['Y-04'].urun:'Teras çatı']});
 reg(b.kod+'.CATI',p=>{RG.visible=p>0;gr.visible=p>0.6},{top:p=>p>0?TOP+3.6:null,name:b.ad+' çatı',block:b.kod});
 // çatı ekipmanı: depo, güneş panelleri, VRF dış üniteleri, egzoz fanları
 const EQ=new THREE.Group();EQ.matrixAutoUpdate=false;EQ.matrix.copy(RG.matrix);root.add(EQ);lay('tesisat',EQ);EQ.userData.roof=true;
 if(ca.depo){const d=ca.depo;bx(d[0],d[1],0.12,2.5,d[2],d[3],MT.tank,EQ,1)}
 const pv=[];if(ca.gunes_paneli){for(let u=u0+1.2;u<u0+(u1-u0)*0.26;u+=1.15)for(let w=v0+(v1-v0)*0.57;w<v1-0.9;w+=2.1)pv.push([u,0.6,w,1.9,0.06,1.05]);for(let u=u0+(u1-u0)*0.75;u<u1-1;u+=1.15)for(let w=v0+2;w<v1-0.9;w+=2.1)pv.push([u,0.6,w,1.9,0.06,1.05])}
 const pvm=ibox(pv,MT.pv,EQ);pvm.rotation&&0;info(pvm,{baslik:'Güneş panelleri',satirlar:[`${pv.length} panel`]});
 const vrf=[];for(let i=0;i<6;i++)vrf.push([u0+(u1-u0)*0.38+i*1.4,0.95,v0+1.6,1.2,1.65,0.8]);const vm=ibox(vrf,MT.white,EQ);info(vm,{baslik:'VRF dış üniteleri',satirlar:['Klima sistemi, '+vrf.length+' modül']});
 const fans=[];for(let i=0;i<3;i++)fans.push([u0+(u1-u0)*0.42+i*2.2,0.12,v0+(v1-v0)*0.45]);fans.forEach(([u,y,w])=>{part(new THREE.CylinderGeometry(0.55,0.65,0.9,18),MT.steel,u,0.57,w,EQ)});
 reg(b.kod+'.CATI.EKIPMAN',p=>{EQ.visible=p>0;pvm.count=Math.ceil(pv.length*clamp(p*1.5));vm.count=Math.ceil(vrf.length*clamp(p*2-0.3))},{name:b.ad+' çatı ekipmanı'});
 // giydirme cephe: kat kat, panel panel (alttan üste)
 const gl=[],sp=[],mu=[],floorEnd=[],muEnd=[],rl=[];const PW=u1-u0,PD=v1-v0;
 for(let k=0;k<NF;k++){const y0=lvY(b,k),h=lvH(b,k),gh=k===0?h-0.6:h-0.85;
  [[u0,u1,v0-0.12,'u'],[u0,u1,v1+0.12,'u'],[u0-0.12,v0,v1,'v'],[u1+0.12,v0,v1,'v']].forEach(([a,c,d,dir],si)=>{
   if(dir==='u'){const n=Math.round(PW/1.35),pw=PW/n;for(let i=0;i<n;i++){const u=u0+(i+0.5)*pw;gl.push([u,y0+0.05+gh/2,d,pw-0.06,gh,0.05]);sp.push([u,y0+gh+0.05+(h-gh-0.05)/2,d,pw-0.04,h-gh-0.1,0.06]);mu.push([u0+i*pw,y0+h/2,d,0.09,h,0.14])}}
   else{const n=Math.round(PD/1.35),pw=PD/n;for(let i=0;i<n;i++){const w=v0+(i+0.5)*pw;gl.push([a,y0+0.05+gh/2,w,0.05,gh,pw-0.06]);sp.push([a,y0+gh+0.05+(h-gh-0.05)/2,w,0.06,h-gh-0.1,pw-0.04]);mu.push([a,y0+h/2,v0+i*pw,0.14,h,0.09])}}});
  floorEnd.push(gl.length);muEnd.push(mu.length);if(k>0)PL.balc.forEach(p=>{const q=polyBB(p);const out=q[2]<v0+0.01?q[2]:q[3];rl.push([(q[0]+q[1])/2,y0+0.55,out,q[1]-q[0],1.1,0.03]);rl.push([q[0],y0+0.55,(q[2]+q[3])/2,0.03,1.1,q[3]-q[2]]);rl.push([q[1],y0+0.55,(q[2]+q[3])/2,0.03,1.1,q[3]-q[2]])})}
 const FG=new THREE.Group();FG.matrixAutoUpdate=false;FG.matrix.copy(M);root.add(FG);lay('cephe',FG);
 const fgl=ibox(gl,MT.glass,FG,false),fsp=ibox(sp,MT.spandrel,FG),fmu=ibox(mu,MT.alu,FG),frl=ibox(rl,MT.rail,FG,false);
 info(fgl,{baslik:`${b.ad} giydirme cephe`,satirlar:MAH&&MAH.defs['P-01']?[`${MAH.defs['P-01'].marka} ${MAH.defs['P-01'].urun}`,MAH.defs['P-01'].tanim]:['Giydirme cephe']});info(fmu,fgl.userData.info);
 // gece: kat kat yanan pencereler (her daire bölümü rastgele açık/kapalı)
 const wl=[];for(let k=0;k<NF;k++){const y0=lvY(b,k),h=lvH(b,k);for(let s=0;s<6;s++){if(hsh(k*7+s,b.kod.charCodeAt(0))>0.62)continue;const a0=u0+0.35+(u1-u0-0.7)*s/6,a1=u0+0.35+(u1-u0-0.7)*(s+1)/6;wl.push([(a0+a1)/2,y0+h/2,(v0+v1)/2,a1-a0-0.05,h-0.6,v1-v0-0.7,k])}}
 const WG=new THREE.Group();WG.matrixAutoUpdate=false;WG.matrix.copy(M);root.add(WG);const wli=ibox(wl,MT.lightOn,WG,false);wli.receiveShadow=false;
 reg('_'+b.kod+'.GECE',()=>{const n=b.facFloors||0;let c=0;wl.forEach((w,i)=>{if(w[6]<n&&PR(`${b.kod}.${String(w[6]).padStart(2,'0')}.SONMONTAJ`)>=1)c=i+1});wli.count=c;WG.visible=NIGHT&&c>0&&!HEADIN&&!(FLOORSEL&&FLOORSEL.b===b)},{always:true});
 b.FAC={gl:fgl,sp:fsp,mu:fmu,rl:frl,floorEnd,n:gl.length,G:FG};
 reg(b.kod+'.CEPHE',p=>{FG.visible=p>0;const n=Math.ceil(gl.length*p);fgl.count=n;fsp.count=n;fmu.count=Math.min(mu.length,Math.ceil(mu.length*Math.min(1,p*1.08)));const fd=floorEnd.filter(e=>e<=n).length;frl.count=Math.max(0,Math.min(rl.length,(fd-1)*PL.balc.length*3));b.facFloors=fd;
  // kat seçiliyken o katın ve üstünün cephesini gizle
  if(FLOORSEL&&FLOORSEL.b===b){const k=FLOORSEL.k,cut=floorEnd[k-1]||0;fgl.count=Math.min(fgl.count,cut);fsp.count=Math.min(fsp.count,cut);fmu.count=Math.min(fmu.count,muEnd[k-1]||0);frl.count=Math.min(frl.count,Math.max(0,(k-1)*PL.balc.length*3))}},
  {work:p=>{if(!between(p,0,1))return[];const fd=floorEnd.filter(e=>e<=gl.length*p).length;const y=lvY(b,Math.min(fd,NF-1));const[x,z]=P2W(b,(u0+u1)/2,v0-1.5);return[[x,y,z]]},focusR:16,name:b.ad+' cephe',block:b.kod});
 // vinç
 if(b.vinc){const c=towerCrane();MACH.add(c);c.position.set(b.vinc[0],0,b.vinc[1]);b.crane=c}}
function inflate(p,d){if(p.delik){const q=kaydir(p,-d);q.delik=p.delik.map(h=>kaydir(h,d));return q}const c=polyC(p);return p.map(([x,y])=>[x+Math.sign(x-c[0])*d,y+Math.sign(y-c[1])*d])}

/* basit yapı (ör. ticari): kolon ağı, döşeme, çatı, vitrin cephe */
function buildSimple(b){const[x0,x1,z0,z1]=b.alan,h=b.kat_yuksekligi||4.6,ax=b.kolon_aks||[8,8];const SH=newGrp('tasiyici');const c=MB();
 for(let x=x0+0.4;x<=x1;x+=ax[0])for(let z=z0+0.4;z<=z1+0.01;z+=ax[1])c.box(x-0.3,x+0.3,0,h-0.3,z-0.3,z+0.3);SH.add(c.mesh(MT.conc));bx(x0,x1,h-0.3,h,z0,z1,MT.slab,SH,4);
 info(SH.children[0],{baslik:b.ad,satirlar:[`${((x1-x0)*(z1-z0)).toFixed(0)} m² taban`]});reg(b.kod+'.KABA',p=>SH.visible=p>0,{work:p=>between(p,0,1)?[[x0+p*(x1-x0),0,(z0+z1)/2],[x0+p*(x1-x0),0,z0+3]]:[],name:b.ad+' kaba yapı'});
 const RG=newGrp('tasiyici');const r=MB();[[x0,x1,z0,z0+0.4],[x0,x1,z1-0.4,z1],[x0,x0+0.4,z0,z1],[x1-0.4,x1,z0,z1]].forEach(a=>r.box(a[0],a[1],h,h+1,a[2],a[3]));RG.add(r.mesh(MT.concD));
 bx(x0+0.4,x1-0.4,h,h+0.1,z0+0.4,z1-0.4,MT.gravel,RG,3,false);ibox([[x0+8,h+0.8,z0+9,3,1.6,2],[x0+16,h+0.8,z0+9,3,1.6,2],[x0+24,h+0.8,z1-8,3,1.6,2],[x0+32,h+0.8,z1-8,3,1.6,2]],MT.steel,RG);reg(b.kod+'.CATI',p=>RG.visible=p>0);
 const FG=newGrp('cephe');const gl=[],mu=[];for(let x=x0+1;x<x1;x+=2){gl.push([x,h/2-0.15,z0-0.05,1.94,h-0.4,0.05]);gl.push([x,h/2-0.15,z1+0.05,1.94,h-0.4,0.05]);mu.push([x-1,h/2-0.1,z0-0.05,0.1,h-0.3,0.16]);mu.push([x-1,h/2-0.1,z1+0.05,0.1,h-0.3,0.16])}
 for(let z=z0+1;z<z1;z+=2){gl.push([x0-0.05,h/2-0.15,z,0.05,h-0.4,1.94]);gl.push([x1+0.05,h/2-0.15,z,0.05,h-0.4,1.94]);mu.push([x0-0.05,h/2-0.1,z-1,0.16,h-0.3,0.1]);mu.push([x1+0.05,h/2-0.1,z-1,0.16,h-0.3,0.1])}
 const g1=ibox(gl,MT.glassShop,FG,false),m1=ibox(mu,MT.alu,FG);bx(x0-0.6,x1+0.6,h-1,h-0.8,z0-1.6,z0,MT.alu,FG,3);info(g1,{baslik:b.ad+' vitrin cephesi',satirlar:MAH&&MAH.defs['P-04']?[MAH.defs['P-04'].marka+' '+MAH.defs['P-04'].urun]:[]});
 reg(b.kod+'.CEPHE',p=>{FG.visible=p>0;g1.count=Math.ceil(gl.length*p);m1.count=Math.ceil(mu.length*Math.min(1,p*1.3))},{work:p=>between(p,0,1)?[[x0+p*(x1-x0),0,z0-1]]:[],name:b.ad+' cephe'});
 const IG=newGrp('icmekan');const f=bx(x0+0.3,x1-0.3,0,0.06,z0+0.3,z1-0.3,finishMat('D-08',MAH&&MAH.defs['D-08']),IG,4,false);const lights=[];for(let x=x0+3;x<x1-2;x+=4)for(let z=z0+3;z<z1-2;z+=4)lights.push([x,h-0.32,z,1.2,0.04,0.3]);const lm=ibox(lights,MT.fixture,IG,false);
 reg(b.kod+'.INCE',p=>{IG.visible=p>0;lm.count=Math.ceil(lights.length*p)},{name:b.ad+' iç işler'});b.FL=[];b.TOP=h+1}
