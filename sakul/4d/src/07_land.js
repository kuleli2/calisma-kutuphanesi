/* ===== 07 PEYZAJ ve ALTYAPI: ağaç türleri, sert/yeşil alan, kent mobilyası, oyun alanı; 7 altyapı ağı ===== */
const TREE={cinar:{h:3.4,r:2.5,lumps:4,col:['#3d6629','#4c7a30','#355a24'],trunk:'#6b5a48'},ihlamur:{h:2.8,r:2.0,lumps:3,col:['#4c7a30','#5b8a35','#3f6a2a'],trunk:'#5a432e'},
 akcaagac:{h:2.4,r:1.8,lumps:3,col:['#6a8f2f','#7c9a36','#557a2a'],trunk:'#5c4532'},servi:{h:0.8,r:0.9,lumps:1,cone:true,col:['#2c4a24','#335529'],trunk:'#4d3a28'}};
const crownGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,3);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=1+0.18*Math.sin(x*5.1+y*3.3)*Math.cos(z*4.7)+0.1*Math.sin(x*11+z*9);p.setXYZ(i,x*n,y*n*0.9,z*n)}g.computeVertexNormals();return g})();
const coneGeo=new THREE.ConeGeometry(1,1,14,4);
const leafM=SM({color:'#ffffff',roughness:0.92}),barkM=SM({map:TX.ply,color:'#6b5a48',roughness:1});barkM.color.convertSRGBToLinear();
function treesAt(list,parent,ctx){if(!list.length)return null;const G=new THREE.Group();parent.add(G);const tr=[],cr=[],co=[];
 list.forEach((t,i)=>{const sp=TREE[t.tur==='karisik'?['cinar','ihlamur','akcaagac','servi'][(hsh(i,3)*4)|0]:t.tur]||TREE.ihlamur;const s=t.s||1;const H2=sp.cone?2.2*s:sp.h*s;tr.push([t.x,0,H2+(sp.cone?0.4:0),t.z,0.12*s+0.04]);
  for(let k=0;k<sp.lumps;k++){const a=hsh(i,k)*6.28,d=sp.lumps>1?sp.r*0.45*s:0;const rr=sp.r*s*(0.75+0.3*hsh(k,i));const y=sp.cone?H2+3.2*s:H2+sp.r*s*0.8+k*0.35*s;
   cr.push({x:t.x+Math.cos(a)*d,y,z:t.z+Math.sin(a)*d,sx:rr,sy:sp.cone?6.5*s:rr*1.05,sz:rr,cone:sp.cone,c:sp.col[(hsh(i,k+5)*sp.col.length)|0]})}});
 const tm=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7,1,1,8),barkM,tr.length);tr.forEach((a,i)=>{_o.position.set(a[0],a[2]/2,a[3]);_o.rotation.set(0,0,0);_o.scale.set(a[4],a[2],a[4]);_o.updateMatrix();tm.setMatrixAt(i,_o.matrix)});tm.castShadow=true;G.add(tm);
 const mk=(arr,geo)=>{if(!arr.length)return null;const im=new THREE.InstancedMesh(geo,leafM,arr.length);const col=new THREE.Color();arr.forEach((c,i)=>{_o.position.set(c.x,c.y,c.z);_o.rotation.set(0,hsh(i,9)*6,0);_o.scale.set(c.sx,c.sy,c.sz);_o.updateMatrix();im.setMatrixAt(i,_o.matrix);col.set(c.c).convertSRGBToLinear();im.setColorAt(i,col)});im.castShadow=true;im.receiveShadow=true;G.add(im);return im};
 const a=mk(cr.filter(c=>!c.cone),crownGeo),b=mk(cr.filter(c=>c.cone),coneGeo);G.userData={tm,a,b,n:tr.length,na:a?a.count:0,nb:b?b.count:0};return G}
const curbM=SM({color:'#bdb9b0',roughness:0.7}),epdmM=SM({color:'#b4483a',roughness:0.95}),hedgeM=SM({map:TX.grass,color:'#5d7f45',roughness:1});
function buildLandscape(){const pz=PRJ.peyzaj;if(!pz)return;const LG=newGrp('peyzaj');const sert=new THREE.Group(),yesil=new THREE.Group(),agac=new THREE.Group(),don=new THREE.Group();LG.add(sert,yesil,agac,don);
 const notB=(x,z)=>!BL.some(b=>{if(b.tip==='basit'){const[a0,a1,c0,c1]=b.alan;return x>a0-0.5&&x<a1+0.5&&z>c0-0.5&&z<c1+0.5}if(!b.PL)return false;const fp=b.PL.foot;const p0=P2W(b,fp[0],fp[2]),p1=P2W(b,fp[1],fp[3]);return x>Math.min(p0[0],p1[0])-0.5&&x<Math.max(p0[0],p1[0])+0.5&&z>Math.min(p0[1],p1[1])-0.5&&z<Math.max(p0[1],p1[1])+0.5});
 const SL=[];(pz.alanlar||[]).forEach(a=>{const[x0,x1,z0,z1]=a.alan;
  if(a.tip==='sert'){const m=MB();for(let x=x0;x<x1;x+=6)m.box(x,Math.min(x1,x+6),0.025,0.08,z0,z1,3);const o=m.mesh(a.doku==='granit'?MT.granite:MT.paver,false);sert.add(o);SL.push(o);info(o,{baslik:'Sert zemin',satirlar:[a.doku==='granit'?'Granit plak':'Beton kilit parke, balıksırtı']})}
  else if(a.tip==='yol'){const o=bx(x0,x1,0.08,0.11,z0,z1,MT.granite,sert,3,false);SL.push(o);info(o,{baslik:'Yaya yolu',satirlar:['Granit plak, alevli yüzey']})}
  else if(a.tip==='cim'){const o=bx(x0,x1,0.08,0.16,z0,z1,MT.grass,yesil,4,false);info(o,{baslik:'Çim alan',satirlar:['Bitkisel toprak 30 cm + rulo çim']});const k=MB();k.box(x0-0.12,x1+0.12,0,0.2,z0-0.12,z0,1);k.box(x0-0.12,x1+0.12,0,0.2,z1,z1+0.12,1);k.box(x0-0.12,x0,0,0.2,z0,z1,1);k.box(x1,x1+0.12,0,0.2,z0,z1,1);sert.add(k.mesh(curbM,false));
   // çim öbekleri (yakın çekimde doku)
   const tf=[];for(let i=0;i<Math.min(2600,(x1-x0)*(z1-z0)*1.5);i++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);tf.push([x,0.16,0.26,z])}const tm=cyl(tf,0.05,hedgeM,yesil,4,false);tm.geometry=new THREE.ConeGeometry(0.06,0.12,4);tm.geometry.translate(0,0.06,0);
   const hd=[];for(let x=x0+0.6;x<x1;x+=1.2){hd.push([x,0.5,z0+0.45,1.15,0.7,0.6]);hd.push([x,0.5,z1-0.45,1.15,0.7,0.6])}ibox(hd,hedgeM,yesil,true)}
  else if(a.tip==='oyun'){bx(x0,x1,0.08,0.13,z0,z1,epdmM,don,2,false);const cx=(x0+x1)/2,cz=(z0+z1)/2;const g=new THREE.Group();don.add(g);
   bx(cx-2.6,cx-2.5,0.13,2.4,cz-1,cz-0.9,MT.steelY,g,1);bx(cx-2.6,cx-2.5,0.13,2.4,cz+0.9,cz+1,MT.steelY,g,1);bx(cx-2.6,cx-2.5,2.3,2.4,cz-1,cz+1,MT.steelY,g,1);bx(cx-1.2,cx-0.2,1.3,1.4,cz-0.6,cz+0.6,MT.red,g,1);const sl=part(B3(0.6,0.05,3),MT.blue,cx+0.8,0.85,cz,g);sl.rotation.x=0.45;bx(cx+1.8,cx+2.6,0.13,1.5,cz-0.4,cz+0.4,MT.orange,g,1);
   info(g.children[0],{baslik:'Çocuk oyun alanı',satirlar:['EPDM kauçuk zemin (TS EN 1177)','Salıncak, kaydırak, tırmanma ünitesi (TS EN 1176)']})}});
 // ağaçlar
 const tl=[];(pz.agac_dizileri||[]).forEach(d=>{if(d.x0!==undefined)for(let x=d.x0;x<=d.x1;x+=d.aralik)tl.push({x,z:d.z,tur:d.tur,s:0.8+rnd()*0.4});else for(let z=d.z0;z<=d.z1;z+=d.aralik)tl.push({x:d.x,z,tur:d.tur,s:0.8+rnd()*0.4})});
 const aa=pz.agac_alani;if(aa){const[x0,x1,z0,z1]=aa.alan;for(let x=x0+1;x<=x1;x+=aa.aralik)for(let z=z0+1;z<=z1;z+=aa.aralik*1.5){if((aa.bosluk||[]).some(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]))continue;if(notB(x,z))tl.push({x:x+rnd()-0.5,z:z+rnd()-0.5,tur:aa.tur,s:0.75+rnd()*0.5})}}
 const TG=treesAt(tl.filter(t=>notB(t.x,t.z)),agac);if(TG)info(TG.children[1]||TG.children[0],{baslik:'Ağaçlandırma',satirlar:[tl.length+' ağaç: çınar, ıhlamur, akçaağaç, servi']});
 // aydınlatma ve banklar
 const lamps=[];(pz.alanlar||[]).filter(a=>a.tip==='yol').forEach(a=>{const[x0,x1,z0,z1]=a.alan;const st=(pz.aydinlatma||{}).aralik||8;if(x1-x0<z1-z0)for(let z=z0+2;z<z1;z+=st)lamps.push([x0-0.5,z],[x1+0.5,z]);else for(let x=x0+2;x<x1;x+=st)lamps.push([x,z0-0.5],[x,z1+0.5])});
 const pm=cyl(lamps.map(([x,z])=>[x,0,4.2,z]),0.06,MT.dark,don,8);const PLs=lamps.filter((l,i)=>i%Math.max(1,Math.ceil(lamps.length/8))===0).slice(0,8).map(([x,z])=>{const L=new THREE.PointLight('#ffcf8a',0,16,1.8);L.position.set(x,4,z);don.add(L);return L});reg('_LAMBA',()=>PLs.forEach(L=>L.intensity=NIGHT&&PR('PEYZAJ.DONATI')>0.5?1.6:0),{always:true});const hm=ibox(lamps.map(([x,z])=>[x,4.25,z,0.5,0.12,0.5]),MT.lampOn,don,false);info(pm,{baslik:'Çevre aydınlatması',satirlar:[lamps.length+' adet 4 m LED direk']});
 const bn=new THREE.Group();don.add(bn);(pz.banklar||[]).forEach(([x,z,r])=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=r||0;bn.add(g);bx(-0.9,0.9,0.42,0.47,-0.22,0.22,MT.wood,g,1);bx(-0.9,0.9,0.5,0.9,0.2,0.25,MT.wood,g,1);bx(-0.8,-0.7,0,0.45,-0.2,0.2,MT.dark,g,1);bx(0.7,0.8,0,0.45,-0.2,0.2,MT.dark,g,1)});
 reg('PEYZAJ.SERT',p=>{sert.visible=p>0;SL.forEach((o,i)=>o.visible=p*SL.length>i)},{work:p=>between(p,0,1)?[[H.x0+p*(H.x1-H.x0),0.08,H.z0+4],[H.x0+p*(H.x1-H.x0),0.08,H.z1-4]]:[],name:'Sert zemin',focusR:40});
 reg('PEYZAJ.YESIL',p=>yesil.visible=p>0,{name:'Çim ve bitkisel toprak',focusR:30,work:p=>between(p,0,1)?[[SITEC.x,0.1,SITEC.z+10]]:[]});
 reg('PEYZAJ.AGAC',p=>{agac.visible=p>0;if(TG){const u=TG.userData;u.tm.count=Math.ceil(u.n*p);if(u.a)u.a.count=Math.ceil(u.na*p);if(u.b)u.b.count=Math.ceil(u.nb*p)}},{name:'Ağaç dikimi',focusR:35,work:p=>between(p,0,1)?[[SITEC.x,0.1,SITEC.z]]:[]});
 reg('PEYZAJ.DONATI',p=>{don.visible=p>0},{name:'Kent mobilyası ve oyun alanı',focusR:30,work:p=>between(p,0,1)?[[SITEC.x+8,0.1,SITEC.z+15]]:[]});
 reg('_YARD',()=>{const ym=PR('PEYZAJ.SERT')>0.3?TX.paver:TX.gravel;if(YARD.map!==ym){YARD.map=ym;YARD.needsUpdate=true}},{always:true})}

/* --- altyapı ağları --- */
const NET={kanalizasyon:{k:'KANALIZASYON',ad:'Kanalizasyon',r:0.15,d:-2.4,col:'#b5651d',malz:'Koruge PE Ø300, SN8',rogar:true},yagmur_suyu:{k:'YAGMUR',ad:'Yağmur suyu',r:0.2,d:-1.8,col:'#7d8790',malz:'Koruge PE Ø400',rogar:true},
 icme_suyu:{k:'ICMESUYU',ad:'İçme suyu',r:0.055,d:-1.2,col:'#2f6fb1',malz:'HDPE PE100 Ø110, PN16'},yangin_hidrant:{k:'YANGIN',ad:'Yangın hidrant hattı',r:0.075,d:-1.3,col:'#c23a2e',malz:'HDPE PE100 Ø160 + yer üstü hidrant'},
 dogalgaz:{k:'DOGALGAZ',ad:'Doğalgaz',r:0.032,d:-0.9,col:'#e8c21a',malz:'PE80 Ø63 servis hattı + ikaz bandı'},enerji:{k:'ENERJI',ad:'Enerji (OG/AG)',r:0.08,d:-1.0,col:'#3a3a3a',malz:'XLPE OG kablo, koruge koruma borusu'},telekom:{k:'TELEKOM',ad:'Telekom / fiber',r:0.05,d:-0.8,col:'#3a8a4a',malz:'HDPE Ø50 mikro kanal, fiber'}};
const GROUNDM=[];
function buildInfra(){const ay=PRJ.altyapi;if(!ay)return;const IG=newGrp('altyapi');const bp=ay.baglanti_noktalari||{};const trafo=ay.trafo;
 const entries=BL.map(b=>{if(b.tip==='basit'){const[x0,x1,z0,z1]=b.alan;return[(x0+x1)/2,z0]}const fp=b.PL.foot;return P2W(b,(fp[0]+fp[1])/2,fp[2]-0.5)});
 Object.entries(NET).forEach(([key,n])=>{const C=bp[key];if(!C)return;const pm=SM({color:n.col,roughness:0.5,metalness:0.1});const trench=MB(),pipes=MB(),mound=MB(),covers=[],rog=[];const segs=[];
  const starts=key==='enerji'&&trafo?[trafo]:entries;starts.forEach(st=>{const a=[st[0],st[1]],m=[C[0],st[1]],b=[C[0],C[1]];segs.push([a,m],[m,b])});if(key==='enerji'&&trafo)entries.forEach(e=>{segs.push([e,[trafo[0],e[1]]],[[trafo[0],e[1]],trafo])});
  let L=0;segs.forEach(([a,b])=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<0.1)return;L+=len;const w=Math.max(0.7,n.r*2+0.5),hx=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]);
   if(hx){trench.box(Math.min(a[0],b[0]),Math.max(a[0],b[0]),0.03,0.045,a[1]-w/2,a[1]+w/2,2);mound.box(Math.min(a[0],b[0]),Math.max(a[0],b[0]),0.03,0.5,a[1]+w/2+0.2,a[1]+w/2+1.2,2)}
   else{trench.box(a[0]-w/2,a[0]+w/2,0.03,0.045,Math.min(a[1],b[1]),Math.max(a[1],b[1]),2);mound.box(a[0]+w/2+0.2,a[0]+w/2+1.2,0.03,0.5,Math.min(a[1],b[1]),Math.max(a[1],b[1]),2)}
   pipeSeg(pipes,[a[0],n.d,a[1]],[b[0],n.d,b[1]],n.r,12);if(n.rogar){const k=Math.max(1,Math.round(len/25));for(let i=0;i<=k;i++)rog.push([a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k])}});
  const G=new THREE.Group();IG.add(G);const tm=trench.mesh(MT.soilDark,false),mm=mound.mesh(MT.soilDark,true),pp=pipes.mesh(pm,false);G.add(tm,mm,pp);
  const ri=rog.length?cyl(rog.map(([x,z])=>[x,n.d-0.3,0.02,z]),0.6,MT.concD,G,16,false):null,rc=rog.length?cyl(rog.map(([x,z])=>[x,0.02,0.09,z]),0.36,MT.dark,G,20,false):null;
  info(pp,{baslik:'Altyapı – '+n.ad,satirlar:[n.malz,`Derinlik ${-n.d} m, uzunluk ≈ ${L.toFixed(0)} m`],sys:'altyapi'});info(tm,pp.userData.info);if(ri)info(ri,{baslik:n.ad+' rögarı',satirlar:['Ø120 cm prefabrik beton rögar, D400 kapak']});
  reg('ALTYAPI.'+n.k,p=>{G.visible=p>0;tm.visible=mm.visible=p>0&&p<0.8;pp.visible=p>=0.35&&(p<0.8||GXRAY||SECON);if(ri){ri.visible=p>=0.45&&(GXRAY||SECON);rc.visible=p>=0.75}},
   {work:p=>{if(!between(p,0,0.95)||!segs.length)return[];const s=segs[Math.min(segs.length-1,Math.floor(p*segs.length))][1];return[[s[0],0,s[1]],[s[0]+1.5,0,s[1]+1]]},name:'Altyapı – '+n.ad,focusR:30})});
 if(trafo){const g=new THREE.Group();IG.add(g);bx(trafo[0]-1.4,trafo[0]+1.4,0,2.5,trafo[1]-1.1,trafo[1]+1.1,MT.concD,g,2);bx(trafo[0]-0.5,trafo[0]+0.5,0.1,2.1,trafo[1]-1.12,trafo[1]-1.1,MT.steel,g,1);info(g.children[0],{baslik:'Trafo köşkü',satirlar:['Beton köşk tipi, OG/AG']});reg('_TRAFO',()=>g.visible=PR('ALTYAPI.ENERJI')>0.5,{always:true})}
 const hy=(ay.hidrantlar||[]);if(hy.length){const g=new THREE.Group();IG.add(g);hy.forEach(([x,z])=>{part(new THREE.CylinderGeometry(0.12,0.14,0.9,14),MT.red,x,0.45,z,g);part(new THREE.SphereGeometry(0.13,14,10),MT.red,x,0.92,z,g)});info(g.children[0],{baslik:'Yer üstü yangın hidrantı',satirlar:['TS EN 14384, 2×75 + 1×110 çıkış']});reg('_HID',()=>g.visible=PR('ALTYAPI.YANGIN')>0.85,{always:true})}}
