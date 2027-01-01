/* ===== 09 ARAYÜZ: kamera ve takip, kesit, katlar, tesisat, güneş, bilgi kartı, şerit, Gantt, indirmeler, GLB ===== */
let CAMS={},camK='genel',tw=null,userMoved=false,follow=!CAPTURE,fPaused=false,orbit=false,SPD=8,playing=false,lastT=0,lastF=0,secMode='none',secAuto=true,userSec=false,sunMode='cal',sunFix='06-21',sunH=13;
const plane=new THREE.Plane(new THREE.Vector3(0,0,1),0);
function makeCams(){const cx=SITEC.x,cz=SITEC.z,W=E.x1-E.x0,D=E.z1-E.z0;CAMS={genel:{p:[E.x0-W*0.45,W*0.42,E.z0-D*0.5],t:[cx,12,cz]},kus:{p:[cx,Math.max(W,D)*1.6,cz-W*0.35],t:[cx,0,cz]},
 yaya:{p:[E.x0+4,1.7,E.z0+5],t:[cx,6,cz],fov:52},cephe:{p:[E.x1+W*0.35,26,cz-D*0.4],t:[cx,20,cz]},kesit:{p:[H.x0-21,9,(H.z0+H.z1)/2-28],t:[(H.x0+H.x1)/2,-8,(H.z0+H.z1)/2]}}}
function cam(k,inst){camK=k;if(k==='kesit'&&SECON&&secMode!=='y'){const v=-plane.constant*(secMode==='z'?plane.normal.z:plane.normal.x);const cx=SITEC.x,cz=SITEC.z;CAMS.kesit=secMode==='z'?{p:[cx-14,10,v-46],t:[cx,-5,v]}:{p:[v-46,10,cz-14],t:[v,-5,cz]}}const c=CAMS[k];if(!c)return;C.fov=c.fov||40;C.updateProjectionMatrix();if(inst||CAPTURE){C.position.set(...c.p);O.target.set(...c.t);O.update();return}
 tw={p0:C.position.clone(),t0:O.target.clone(),p1:new THREE.Vector3(...c.p),t1:new THREE.Vector3(...c.t),s:performance.now()}}
function camTo(p,t,fov){C.fov=fov||C.fov;C.updateProjectionMatrix();tw={p0:C.position.clone(),t0:O.target.clone(),p1:new THREE.Vector3(...p),t1:new THREE.Vector3(...t),s:performance.now()}}
/* --- kesit --- */
function setSection(m,pos){secMode=m;SECON=m!=='none';$$('[data-sec]').forEach(b=>b.classList.toggle('on',b.dataset.sec===m));const sp=$('#secP');
 const rng=m==='x'?[E.x0,E.x1]:m==='y'?[-8,Math.max(...BL.map(b=>b.TOP||10))+4]:[E.z0,E.z1];if(pos===undefined)pos=+sp.value;const v=rng[0]+(rng[1]-rng[0])*pos/100;$('#secV').textContent=SECON?v.toFixed(1)+' m':'';
 if(m==='z')plane.set(new THREE.Vector3(0,0,1),-v);else if(m==='x')plane.set(new THREE.Vector3(1,0,0),-v);else if(m==='y')plane.set(new THREE.Vector3(0,-1,0),v);
 mats.forEach(mm=>{if(!mm.userData.ctx){mm.clippingPlanes=SECON?[plane]:null;mm.needsUpdate=true}});
 if(H)buildSoil(m==='x'?'x':'z',m==='z'||m==='x'?v+3:(m==='x'?E.x0:E.z0)-50);if(camK==='kesit'&&SECON)cam('kesit');update()}
/* --- güneş --- */
function sunUpdate(force){const p=PRJ.proje;let d=new Date(CUR);if(sunMode==='fix'){const[mo,da]=sunFix.split('-').map(Number);d=new Date(Date.UTC(d.getUTCFullYear(),mo-1,da))}
 const s=sunPos(d,sunH,p.enlem||39,p.boylam||32,p.saat_dilimi||3);setSun(s.el,s.az+(p.kuzey||0),force);$('#sunE').textContent=`Yükseklik ${s.elDeg.toFixed(1)}° · Yön ${s.azDeg.toFixed(0)}°`;
 $('#sunI').textContent=`${fmtD(d)} · ${String(Math.floor(sunH)).padStart(2,'0')}:${String(Math.round((sunH%1)*60)).padStart(2,'0')}${s.el<0?' · güneş ufkun altında':''}`}
/* --- tarih --- */
let DAYF=0;function setDay(n){n=clamp(n,0,NDAYS-1);if(!playing)DAYF=n;CUR=T0.getTime()+n*DAYMS;PC={};$('#day').value=n;const d=new Date(CUR);$('#dateBig').textContent=fmtD(d);$('#dayN').textContent=`${Math.round(n)+1}. gün / ${NDAYS}`;
 if(secAuto&&!userSec&&H){const want=PR('BODRUM.DOSEME')<1&&PR('RADYE')>-1&&PR('IKSA')>0?'z':'none';if(want!==secMode)setSection(want,want==='z'?55:50)}
 if(sunMode==='cal')sunUpdate();update();if(Math.floor(n)!==LASTP){LASTP=Math.floor(n);panel()}}let LASTP=-1;
/* --- panel: aktif işler, genel ilerleme, şerit, Gantt --- */
const tPlan=t=>clamp((CUR-t.s.getTime())/(t.f.getTime()+DAYMS-t.s.getTime()));
function panel(){if(CAPTURE)return;const ds=TASKS.filter(t=>!t.sum);let a=0,w=0;ds.forEach(t=>{const d=(t.f-t.s)/DAYMS+1;a+=tP(t)*d;w+=d});$('#gpr').textContent='%'+Math.round(a/w*100);
 const act=ds.filter(t=>CUR>=t.s.getTime()&&CUR<t.f.getTime()+DAYMS).sort((x,y)=>x.s-y.s);
 $('#tasks').innerHTML=act.slice(0,16).map(t=>{const p=tP(t),pl=tPlan(t),late=MODE==='gercek'&&p<pl-0.05;return`<div class="task">${temiz(t.n)}<div class="mu sm">${fmtS(t.s)} – ${fmtS(t.f)}${t.code?' · <span style="color:var(--acc)">'+temiz(t.code)+'</span>':''}${late?' · <b style="color:var(--bad)">geride</b>':''}</div><div class="bar"><i class="${late?'late':''}" style="width:${p*100}%"></i></div></div>`}).join('')+(act.length>16?`<div class="mu sm">+${act.length-16} iş daha</div>`:'')||'<div class="mu">Bu tarihte devam eden iş yok.</div>';
 $('#actL').textContent=act.slice(0,2).map(t=>t.n).join(' · ');
 $$('#strip .st').forEach(el=>{const g=STRIP[+el.dataset.i];const on=CUR>=g.s.getTime()&&CUR<=g.f.getTime()+DAYMS;el.classList.toggle('on',on);el.querySelector('.m').textContent='%'+Math.round(clamp((CUR-g.s)/(g.f-g.s+DAYMS))*100)});
 drawGantt();if(FLOORSEL)floorRooms()}
let STRIP=[];function buildStrip(){const top=TASKS.filter(t=>t.w&&!t.w.includes('.')&&t.sum);STRIP=top.length?top:TASKS.filter(t=>t.sum).slice(0,12);
 $('#strip').innerHTML=STRIP.map((g,i)=>`<div class="st" data-i="${i}"><b>${g.w?temiz(g.w)+'. ':''}${temiz(g.n)}</b><span class="mu sm">${fmtS(g.s)}</span> · <span class="m"></span></div>`).join('');
 $$('#strip .st').forEach(el=>el.onclick=()=>{const g=STRIP[+el.dataset.i];setDay(Math.round((g.s-T0)/DAYMS)+1)})}
function drawGantt(){const c=$('#gantt');if(!c||!c.offsetWidth)return;const W=c.width=c.offsetWidth*devicePixelRatio,Hh=c.height=c.offsetHeight*devicePixelRatio,g=c.getContext('2d');g.scale(devicePixelRatio,devicePixelRatio);const w=W/devicePixelRatio,h=Hh/devicePixelRatio;
 const rows=STRIP,rh=Math.min(22,(h-16)/Math.max(1,rows.length)),X=d=>110+(w-118)*(d-T0)/(T1-T0+DAYMS);g.font='11px Archivo,sans-serif';const cs=getComputedStyle(document.documentElement),rk=k=>cs.getPropertyValue(k).trim();
 rows.forEach((t,i)=>{const y=6+i*rh;g.fillStyle=rk('--mu');g.fillText(t.n.slice(0,18),4,y+rh*0.7);g.fillStyle=rk('--iz');g.fillRect(X(t.s),y+3,Math.max(2,X(t.f)-X(t.s)),rh-6);g.fillStyle=rk('--dolu');g.fillRect(X(t.s),y+3,Math.max(0,(X(t.f)-X(t.s))*clamp((CUR-t.s)/(t.f-t.s+DAYMS))),rh-6)});
 g.strokeStyle=rk('--bad');g.lineWidth=2;g.beginPath();g.moveTo(X(new Date(CUR)),2);g.lineTo(X(new Date(CUR)),h-2);g.stroke()}
/* --- katlar --- */
function floorUI(){const tw2=BL.filter(b=>b.PL);$('#fBlk').innerHTML=tw2.map((b,i)=>`<option value="${i}">${temiz(b.ad)}</option>`).join('');const draw=()=>{const b=tw2[+$('#fBlk').value];if(!b)return;let h='';for(let k=b.n-1;k>=-(b.nb||0);k--)h+=`<button data-k="${k}">${k<0?'B'+(-k):k?k:'Z'}</button>`;$('#fBtns').innerHTML=h;
  $$('#fBtns button').forEach(x=>x.onclick=()=>{FLOORSEL={b,k:+x.dataset.k};$$('#fBtns button').forEach(y=>y.classList.toggle('on',y===x));update();floorRooms();floorCam('ust')})};$('#fBlk').onchange=draw;draw();
 $('#fAll').onclick=()=>{FLOORSEL=null;$$('#fBtns button').forEach(y=>y.classList.remove('on'));$('#fRooms').innerHTML='';update()};$$('[data-fc]').forEach(x=>x.onclick=()=>floorCam(x.dataset.fc))}
function floorCam(m){if(!FLOORSEL){const b=BL.find(b=>b.PL);if(!b)return;FLOORSEL={b,k:Math.min(5,b.n-1)};update()}const{b,k}=FLOORSEL,fp=katPL(b,k).foot,y=lvY(b,k);userMoved=true;fPaused=true;$('#refol').hidden=false;
 const W2=(u,v,yy)=>{const[x,z]=P2W(b,u,v);return[x,yy,z]};const rooms=katPL(b,k).rooms;if(!rooms.length&&m!=='tes')m='ust';
 if(m==='ust'){const c=W2((fp[0]+fp[1])/2,(fp[2]+fp[3])/2,y);camTo([c[0]+6,y+30,c[2]-14],c,40)}
 else if(m==='ic'||m==='islak'){const r=rooms.find(r=>r.kind===(m==='ic'?'living':'wet'))||rooms[0];const[b0,b1,b2,b3]=r.bb;const e=W2(b0+(b1-b0)*0.15,b2+(b3-b2)*0.2,y+1.6),t=W2(b0+(b1-b0)*0.85,b2+(b3-b2)*0.8,y+1.1);if(m==='islak'){e[1]=y+2.1}camTo(e,t,m==='ic'?62:70)}
 else if(m==='tes'){MEPX=true;$('#mepx').checked=true;const c=W2((fp[0]+fp[1])/2,(fp[2]+fp[3])/2,y+2.6);camTo([c[0]-12,y+9,c[2]-10],c,45);update()}}
function floorRooms(){if(!FLOORSEL)return;const{b,k}=FLOORSEL;if(k===0&&b.zemin_kat!=='plan'){$('#fRooms').innerHTML='<div class="mu">Zemin kat lobi olarak modellendi.</div>';return}
 const d=c=>MAH&&MAH.defs[c]?`${c} ${MAH.defs[c].marka&&MAH.defs[c].marka!=='–'?MAH.defs[c].marka:''} ${MAH.defs[c].urun&&MAH.defs[c].urun!=='–'?MAH.defs[c].urun:''}`:c||'–';
 const kk=katKod(k);$('#fRooms').innerHTML=`<div class="mu">${temiz(b.ad)} ${katAd(k)} · ${asama(b).map(s=>`${STAGE_TR[s]} %${Math.round(PR(`${b.kod}.${kk}.${s}`)*100)}`).join(' · ')}</div>`+
  '<table class="k">'+katPL(b,k).rooms.map(r=>`<tr><td>${temiz(r.mahal?r.mahal.mahal:r.name)}</td><td>${r.area.toFixed(1)} m²<br><span class="mu">Zemin: ${temiz(d(r.fin.zemin))}<br>Duvar: ${temiz(d(r.fin.duvar))}<br>Tavan: ${temiz(d(r.fin.tavan))}</span></td></tr>`).join('')+'</table>'}
/* --- bilgi kartı (tıklama) --- */
const RC=new THREE.Raycaster(),MP=new THREE.Vector2();let downAt=null;
function visChain(o){while(o){if(!o.visible)return false;o=o.parent}return true}
cv.addEventListener('pointerdown',e=>{downAt=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',e=>{if(!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>5)return;const r=cv.getBoundingClientRect();MP.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);RC.setFromCamera(MP,C);
 const hits=RC.intersectObjects([G0,FG,MACH,soilG,innerG],true).filter(h=>visChain(h.object)&&(!SECON||plane.distanceToPoint(h.point)>=0)&&!(h.object.material&&h.object.material.opacity<0.3));const h=hits[0]&&(()=>{let o=hits[0].object;while(o&&!o.userData.info)o=o.parent;return o?hits[0]:null})();
 if(!h){$('#card').style.display='none';return}let o=h.object;while(!o.userData.info)o=o.parent;showCard(o.userData.info,h.point)});
$('#cardX').onclick=()=>$('#card').style.display='none';
function showCard(inf,pt){let h=`<h3>${temiz(inf.baslik)}</h3>`;if(inf.dt)h+=`<div class="mu sm">${temiz(inf.dt)}</div>`;(inf.satirlar||[]).filter(Boolean).forEach(s=>h+=`<div class="sm">${temiz(s)}</div>`);
 if(inf.kod){const L=BYCODE[inf.kod]||[];const p=PR(inf.kod);h+=`<div class="k" style="margin-top:8px">${temiz(inf.kod)}</div><div class="bar"><i style="width:${p*100}%"></i></div><div class="sm">İlerleme %${Math.round(p*100)}</div>`;L.slice(0,3).forEach(t=>h+=`<div class="sm mu">${t.n}<br>${fmtS(t.s)} – ${fmtS(t.f)}${t.act!==null&&t.act!==undefined?' · gerçekleşen %'+Math.round(t.act*100):''}</div>`)}
 if(inf.sys)h+=`<div class="sm" style="margin-top:6px"><span class="chip" style="background:${(SYS[inf.sys]||{renk:'#888'}).renk}"></span> ${(SYS[inf.sys]||{ad:'Altyapı'}).ad}</div>`;
 if(pt)h+=`<div class="mu sm" style="margin-top:6px">x ${pt.x.toFixed(1)} · y ${pt.y.toFixed(2)} · z ${pt.z.toFixed(1)}</div>`;$('#cardB').innerHTML=h;$('#card').style.display='block'}
/* --- indirmeler --- */
async function save(name,data,mime='application/octet-stream'){const u8=typeof data==='string'?new TextEncoder().encode(data):data instanceof ArrayBuffer?new Uint8Array(data):data;
 const url=URL.createObjectURL(new Blob([u8],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
function shot(W=3840,Hh=2160,q=0.93){headlamp();const pr0=R.getPixelRatio(),sz=R.getSize(new THREE.Vector2()),asp=C.aspect;R.setPixelRatio(1);R.setSize(W,Hh,false);C.aspect=W/Hh;C.updateProjectionMatrix();R.render(S,C);const url=cv.toDataURL('image/jpeg',q);
 R.setPixelRatio(pr0);R.setSize(sz.x,sz.y,false);C.aspect=asp;C.updateProjectionMatrix();return url}
/* Büyük görsel: ekran kartı sınırına takılmasın diye kare kare çizilip birleştirilir; 8K altında iki kat örneklenir */
let CEKIM=false;
async function cekim(W,Hh,bilgi=()=>{}){const k=W>4000?1:2,tw=1280,th=720,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');if(!g)throw new Error('tuval');g.imageSmoothingQuality='high';
 const pr0=R.getPixelRatio(),sz=R.getSize(new THREE.Vector2()),asp=C.aspect;CEKIM=true;try{headlamp();O.update();C.aspect=W/Hh;R.setPixelRatio(1);R.setSize(tw,th,false);const nx=Math.ceil(W*k/tw),ny=Math.ceil(Hh*k/th);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){C.setViewOffset(W*k,Hh*k,i*tw,j*th,tw,th);R.render(S,C);g.drawImage(cv,i*tw/k,j*th/k,tw/k,th/k);bilgi(Math.round(100*(j*nx+i+1)/(nx*ny)));if(i%3===2)await new Promise(r=>setTimeout(r,0))}}
 finally{C.clearViewOffset();C.aspect=asp;R.setPixelRatio(pr0);R.setSize(sz.x,sz.y,false);C.updateProjectionMatrix();CEKIM=false}
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('görsel')),'image/jpeg',0.94))}
async function kaliteSec(k){const once=KALITE[KAL].ic;KAL=k;try{localStorage.setItem('sakul-4d-kalite',k)}catch(e){}golgeAyar();R.setPixelRatio(kalPR());size();$('#hafifNot').hidden=KALITE[k].ic;if(once!==KALITE[k].ic&&SONF)await loadPackage(SONF[0],SONF[1],Math.round(DAYN()),SONF[2])}
const b64u8=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
function templates(k){if(k==='proje')return save('proje.json',JSON.stringify(PRJ,null,2),'application/json');if(k==='blender')return save('render_4d.py',BLENDER_PY,'text/x-python');
 const wb=XLSX.utils.book_new();if(k==='program'){const rows=[['WBS','Görev','Başlangıç','Bitiş','Eleman Kodu','Gerçekleşen %','Gerçekleşen başlangıç','Gerçekleşen bitiş','Not'],
  ['1','Hazırlık','','','','','','',''],['1.1','Şantiye mobilizasyonu','2027-03-01','2027-03-20','SAHA.MOBIL',1,'2027-03-01','2027-03-22','Örnek satır'],['2.1','İksa kazıkları','2027-03-15','2027-05-15','IKSA',0.6,'2027-03-18','',''],
  ['5.3','A blok 3. kat kaba yapı','2027-12-21','2027-12-29','A.03.KABA','','','',''],['9.1.4','A blok 3. kat şap','2028-03-01','2028-03-08','','','','','Kod boşsa motor adı okur: blok + kat + iş'],['10.2.1','Peyzaj – sert zemin','2028-06-14','2028-07-10','PEYZAJ.SERT','','','','']];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Is_Programi');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kod','Anlamı'],...CODEDOC]),'Kod_Sozlugu');return save('is_programi_sablonu.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}))}
 if(k==='mahal'){XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Mahal kodu','Bölüm','Mahal','Net alan (m²)','Adet','Döşeme','Süpürgelik','Duvar','Tavan','Kapı'],['31-01','3+1 daire','Salon',45.4,52,'D-01','S-01','DV-10','T-01','–'],['31-09','3+1 daire','Banyo',4.4,52,'D-03','–','DV-11a','T-03','K-04']]),'Mahal_Listesi');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kod','Grup','Teknik tanım','Standart','Marka','Ürün / seri','Renk (isteğe bağlı, #rrggbb)'],['D-01','Döşeme','3 tabakalı meşe parke, 14 mm','TS EN 13489','Marka','Seri',''],['D-03','Döşeme','Islak hacim porselen 60×60, mat','TS EN 14411','Marka','Seri','#d6cbb8'],['DV-10','Duvar kaplama','Saten alçı + 2 kat silinebilir boya','TS 5808','Marka','Seri','#f2efe9']]),'Malzeme_Tanimlari');return save('mahal_listesi_sablonu.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}))}}
const CODEDOC=[['SAHA.MOBIL','Şantiye kurulumu'],['SONDAJ','Sondaj'],['IKSA / IKSA.BASLIK','İksa / başlık kirişi'],['JETGROUT','Jet grout'],['KAZIK.<blok>','Blok altı kazıklar'],['CEKME','Çekme kazıkları'],['SUCEKME','Susuzlaştırma'],['KAZI.1, KAZI.2 …','Kazı kademeleri'],['ANKRAJ','Ankraj'],['GROBETON, YALITIM.TEMEL, RADYE','Temel'],
 ['BODRUM.KABA / .YALITIM / .DOSEME / .MAKINE / .INCE','Bodrum'],['<blok>.<kat>.KABA','Kat kaba yapı, ör. A.05.KABA'],['<blok>.<kat>.<iş>','İş: '+STAGES.join(', ')],['<blok>.*.<iş>','Bloğun tüm katları, alttan üste sırayla'],['<blok>.CEPHE / .CATI / .CATI.EKIPMAN / .ASANSOR / .TES.DUSEY','Blok işleri'],
 ['<blok>.KABA / .CEPHE / .CATI / .INCE','Basit yapı (tip: basit)'],['ALTYAPI.<ağ>','KANALIZASYON, YAGMUR, ICMESUYU, YANGIN, DOGALGAZ, ENERJI, TELEKOM'],['PEYZAJ.<iş>','SERT, YESIL, AGAC, DONATI'],['TEST, ISKAN, KABUL','Devreye alma, iskân, kabul']];
/* --- GLB dışa aktarma (Blender için): örnekli ağlar düz ağlara çevrilir, kamera ve güneş bilgisi eklenir --- */
function bakeGeo(src,M,col){const g=src.index?src.clone():src.clone();if(!g.index){const n=g.attributes.position.count,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(new THREE.BufferAttribute(ix,1))}
 ['position','normal','uv'].forEach(k=>{if(!g.attributes[k]&&k==='uv'){g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))}});
 Object.keys(g.attributes).forEach(k=>{if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)});g.applyMatrix4(M);
 if(M.determinant()<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}}
 if(col){const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(c,3))}return g}
function mergeGeos(list){let nv=0,ni=0,hasC=list.some(g=>g.attributes.color);list.forEach(g=>{nv+=g.attributes.position.count;ni+=g.index.count});const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),Cc=hasC?new Float32Array(nv*3):null,I=new Uint32Array(ni);let v=0,k=0;
 list.forEach(g=>{const n=g.attributes.position.count;P.set(g.attributes.position.array,v*3);if(g.attributes.normal)N.set(g.attributes.normal.array,v*3);U.set(g.attributes.uv.array,v*2);if(Cc){if(g.attributes.color)Cc.set(g.attributes.color.array,v*3);else Cc.fill(1,v*3,(v+n)*3)}
  const ix=g.index.array;for(let i=0;i<ix.length;i++)I[k+i]=ix[i]+v;v+=n;k+=ix.length;g.dispose()});
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('uv',new THREE.BufferAttribute(U,2));if(Cc)o.setAttribute('color',new THREE.BufferAttribute(Cc,3));o.setIndex(new THREE.BufferAttribute(I,1));return o}
/* toprağın altında kalan kazık ve kolonlar yalnız bodrum kapandıktan sonra dışarıda bırakılır */
const underLayer=o=>{if(PR('BODRUM.DOSEME')<1)return false;while(o){if(o.userData.layer==='geoteknik')return true;o=o.parent}return false};
async function exportGLB(){const btn=$('#glb');if(btn){btn.disabled=true;btn.textContent='Hazırlanıyor…'}await new Promise(r=>setTimeout(r,30));
 try{const ex=new THREE.Scene();const tmp=new THREE.Matrix4(),tm2=new THREE.Matrix4(),col=new THREE.Color();S.updateMatrixWorld(true);let n=0;const byMat=new Map();const push=(m,g)=>{(byMat.get(m)||byMat.set(m,[]).get(m)).push(g)};
  [G0,MACH,soilG,innerG].forEach(root=>root.traverse(o=>{if(!o.isMesh||!visChain(o))return;if(!SECON&&underLayer(o))return;if(o.material&&o.material.opacity!==undefined&&o.material.opacity<0.02)return;
   if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,tmp);tm2.multiplyMatrices(o.matrixWorld,tmp);let c=null;if(o.instanceColor){col.fromArray(o.instanceColor.array,i*3);c=col}push(o.material,bakeGeo(o.geometry,tm2,c))}return}
   push(o.material,bakeGeo(o.geometry,o.matrixWorld,null))}));
  byMat.forEach((gs,m)=>{for(let i=0;i<gs.length;i+=400){const g=mergeGeos(gs.slice(i,i+400));let mm=m;if(g.attributes.color){mm=m.clone();mm.vertexColors=true}const me=new THREE.Mesh(g,mm);me.name=(m.userData.ctx?'CEVRE_':'')+(m.userData.code||m.name||'malzeme');ex.add(me);n++}});
  const meta=new THREE.Object3D();meta.name='_4D_META';const d=sun.position.clone().sub(sun.target.position).normalize();
  meta.userData={cam_p:C.position.toArray(),cam_t:O.target.toArray(),fov:C.fov,aspect:C.aspect,sun_dir:d.toArray(),sun_el:SUN.el,night:NIGHT,kesit:SECON?[...plane.normal.toArray(),plane.constant]:null,tarih:fmtD(new Date(CUR)),proje:PRJ.proje.ad};ex.add(meta);
  const exp=new THREE.GLTFExporter();const res=await new Promise(ok=>exp.parse(ex,ok,{binary:true,maxTextureSize:2048}));
  await save(`4d-sahne-${fmtS(new Date(CUR)).replace(/\./g,'-')}.glb`,new Uint8Array(res),'model/gltf-binary');if(btn)btn.textContent=`Sahneyi GLB olarak indir (${n} parça)`}
 catch(e){console.error(e);if(btn)btn.textContent='GLB hazırlanamadı'}if(btn)btn.disabled=false}
/* --- sekmeler ve kontroller --- */
const LAYNAMES={zemin:'Zemin tabakaları',geoteknik:'Geoteknik (iksa, kazık, ankraj, radye)',tasiyici:'Taşıyıcı sistem',cephe:'Cephe',icmekan:'İç mekân ve ince işler',tesisat:'Tesisat',peyzaj:'Peyzaj',altyapi:'Altyapı',santiye:'Şantiye ve iş makineleri',cevre:'Çevre (yollar, komşu yapılar)',olaylar:'Olay bayrakları',vincCember:'Vinç erişim çemberi'};
function initUI(){if(CAPTURE)return;$('#tabs').innerHTML=$$('.tab').map(t=>`<button data-tb="${t.dataset.t}">${t.dataset.t}</button>`).join('');
 const tb=k=>{$$('.tab').forEach(t=>t.classList.toggle('on',t.dataset.t===k));$$('[data-tb]').forEach(b=>b.classList.toggle('on',b.dataset.tb===k));if(k==='Yapım')drawGantt()};$$('[data-tb]').forEach(b=>b.onclick=()=>tb(b.dataset.tb));tb('Yapım');
 $('#play').onclick=()=>{playing=!playing;$('#play').textContent=playing?'Durdur':'Oynat';if(playing){if(DAYF>=NDAYS-1.5){DAYF=0;setDay(0)}}lastT=0};
 $('#spd').onchange=e=>SPD=+e.target.value;$('#day').oninput=e=>setDay(+e.target.value);
 $('#fol').onchange=e=>{follow=e.target.checked;fPaused=false;$('#refol').hidden=true;tw=null};$('#refol').onclick=()=>{follow=true;fPaused=false;$('#fol').checked=true;$('#refol').hidden=true;tw=null};$('#orb').onchange=e=>orbit=e.target.checked;
 $('#view').onchange=e=>{userMoved=true;if(follow){fPaused=true;$('#refol').hidden=false}if(e.target.value==='kesit'&&secMode==='none')setSection('z',55);cam(e.target.value)};
 $('#kal').value=KAL;$('#hafifNot').hidden=KALITE[KAL].ic;$('#kal').onchange=e=>kaliteSec(e.target.value);
 $('#shot').onclick=async()=>{const b=$('#shot'),[w,h]=$('#shotB').value.split('x').map(Number);b.disabled=true;try{const im=await cekim(w,h,x=>b.textContent=`Hazırlanıyor %${x}`);await save(`4d-${fmtS(new Date(CUR)).replace(/\./g,'-')}-${w}x${h}.jpg`,await im.arrayBuffer(),'image/jpeg');b.textContent='Görsel indir'}catch(e){b.textContent='Olmadı, küçük boy dene'}b.disabled=false};
 O.addEventListener('start',()=>{userMoved=true;if(follow&&!fPaused){fPaused=true;$('#refol').hidden=false}});
 // katmanlar
 $('#lays').innerHTML=Object.keys(LAYNAMES).filter(k=>LAYERS[k]||k==='zemin').map(k=>`<div class="row"><label><input type="checkbox" data-ly="${k}" checked> ${LAYNAMES[k]}</label></div>`).join('');
 $$('[data-ly]').forEach(c=>c.onchange=()=>{LAYVIS[c.dataset.ly]=c.checked;if(c.dataset.ly==='zemin'){soilG.visible=innerG.visible=c.checked}update()});
 $('#shadows').onchange=e=>{sun.castShadow=e.target.checked};$('#xray').onchange=e=>{GXRAY=e.target.checked;[...soilM,YARD,MT.grass,MT.paver,MT.granite].forEach(m=>{m.transparent=GXRAY;m.opacity=GXRAY?0.28:1;m.depthWrite=!GXRAY;m.needsUpdate=true});update()};
 // tesisat
 $('#syss').innerHTML=Object.entries(SYS).filter(([k])=>k!=='medgaz'||ozSag()).map(([k,s])=>`<div class="row"><label><input type="checkbox" data-sy="${k}" checked> <span class="chip" style="background:${s.renk}"></span> ${s.ad}</label></div>`).join('');
 $$('[data-sy]').forEach(c=>c.onchange=()=>{SYSON[c.dataset.sy]=c.checked;update()});$('#sAll').onclick=()=>{$$('[data-sy]').forEach(c=>{c.checked=true;SYSON[c.dataset.sy]=true});update()};$('#sNone').onclick=()=>{$$('[data-sy]').forEach(c=>{c.checked=false;SYSON[c.dataset.sy]=false});update()};
 $('#mepx').onchange=e=>{MEPX=e.target.checked;update()};$('#solo').onchange=e=>{LAYSOLO=e.target.checked;LAYVIS.cephe=!LAYSOLO;const c=$('[data-ly=cephe]');if(c)c.checked=!LAYSOLO;update()};
 // güneş
 $$('[name=sunm]').forEach(r=>r.onchange=()=>{sunMode=r.value;sunUpdate(true)});$$('[data-sd]').forEach(b=>b.onclick=()=>{sunMode='fix';$$('[name=sunm]')[1].checked=true;sunFix=b.dataset.sd;$$('[data-sd]').forEach(x=>x.classList.toggle('on',x===b));sunUpdate(true)});
 $('#sunH').oninput=e=>{sunH=+e.target.value;$('#sunHv').textContent=`${String(Math.floor(sunH)).padStart(2,'0')}:${String(Math.round((sunH%1)*60)).padStart(2,'0')}`;sunUpdate();update()};
 // kesit
 $$('[data-sec]').forEach(b=>b.onclick=()=>{userSec=true;setSection(b.dataset.sec)});$('#secP').oninput=()=>{if(secMode!=='none')setSection(secMode)};$('#secAuto').onchange=e=>{secAuto=e.target.checked;userSec=!secAuto};
 // olaylar
 $('#evs').innerHTML=(PRJ.olaylar||[]).map((e,i)=>`<div class="ev" data-ev="${i}"><b>${temiz(e.kod)}</b> · ${fmtS(toD(e.tarih))}<br>${temiz(e.baslik)}<div class="mu sm">${temiz(e.ozet||'')}</div></div>`).join('')||'<div class="mu">Olay tanımlı değil.</div>';
 $$('[data-ev]').forEach(el=>el.onclick=()=>{const e=PRJ.olaylar[+el.dataset.ev];setDay(Math.round((toD(e.tarih)-T0)/DAYMS));const[x,y,z]=e.konum||[SITEC.x,0,SITEC.z];userMoved=true;fPaused=true;$('#refol').hidden=false;camTo([x-35,30,z-35],[x,y+3,z],40);
  const f=FLAGS.find(f=>f.e===e);if(f)showCard(f.sp.userData.info)});
 // proje
 $('#btnLoad').onclick=$('#btnLoad2').onclick=()=>$('#files').click();$('#files').onchange=e=>loadFiles([...e.target.files]);$('#btnSample').onclick=()=>loadSample();$$('[data-dl]').forEach(b=>b.onclick=()=>templates(b.dataset.dl));$('#glb').onclick=exportGLB;
 $('#ltab').innerHTML=Object.entries(LAYER_MAP).map(([k,v])=>`<tr><td>${v[0]}</td><td>${{duvar:'Duvarlar (kapalı çokgen)',perde:'Betonarme perdeler',kolon:'Kolonlar',kapi:'Kapı kanadı (çizgi) + açılım yayı',pencere:'Pencere çizgileri',merdiven:'Merdiven',asansor:'Asansör kuyusu',saft:'Tesisat şaftı',baca:'Havalandırma bacası',balkon:'Balkon döşemesi',tefris:'Tefriş ve vitrifiye',yazi:'Mahal adları (mahal listesindeki adlarla)'}[k]}<br><span class="mu">diğer adlar: ${v.slice(1).join(', ')}</span></td></tr>`).join('');
 $('#ctab').innerHTML=CODEDOC.map(([a,b])=>`<tr><td>${a.replace(/</g,'&lt;')}</td><td>${b}</td></tr>`).join('');
 floorUI()}
function size(){if(CAPTURE||CEKIM)return;const w=box3.clientWidth,h=box3.clientHeight;if(!w||!h)return;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()}
/* --- döngü: oynatma, takip kamerası, geçişler --- */
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
function loop(now){if(CEKIM){lastF=lastT=now;return requestAnimationFrame(loop)}ANIM=now;const dt=lastF?Math.min(0.1,(now-lastF)/1000):0;lastF=now;
 if(playing){if(lastT){DAYF+=(now-lastT)/1000*SPD;if(DAYF>=NDAYS-1){setDay(NDAYS-1);playing=false;$('#play').textContent='Oynat'}else setDay(DAYF)}lastT=now}
 if(follow&&!fPaused&&FOC&&!tw){const off=C.position.clone().sub(O.target);let az=Math.atan2(off.x,off.z);if(orbit&&!reduce)az+=dt*0.06;const dist=Math.min(170,Math.max(28,22+FOC.r*1.5)),el=0.5;
  const want=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(dist).add(FOC.c);const k=1-Math.exp(-dt*(playing?1.2:2.5));O.target.lerp(FOC.c,k);C.position.lerp(want,k)}
 else if(orbit&&!reduce&&!tw){const off=C.position.clone().sub(O.target);off.applyAxisAngle(UP,dt*0.06);C.position.copy(O.target).add(off)}
 if(tw){const f=Math.min(1,(now-tw.s)/1100),e=f*f*(3-2*f);C.position.lerpVectors(tw.p0,tw.p1,e);O.target.lerpVectors(tw.t0,tw.t1,e);if(f>=1)tw=null}
 if(!reduce){BL.forEach((b,i)=>{if(b.crane&&b.crane.visible)b.crane.userData.top.rotation.y=now*0.00008+DAYN()*0.41+i*2.1});animLifts(now)}
 if(!CEKIM){headlamp();O.update();R.render(S,C)}requestAnimationFrame(loop)}

/* iç mekân ışığı: kamera bir yapının içindeyse yumuşak bir dolgu ışığı açılır */
const HL=new THREE.PointLight('#fff1dc',0,22,1.6);S.add(HL);const HL2=new THREE.HemisphereLight('#fffaf0','#b8a890',0);S.add(HL2);
function inside(){const p=C.position;return BL.some(b=>{if(!b.PL)return false;const fp=b.PL.foot,inv=new THREE.Matrix4().copy(b.M).invert(),q=p.clone().applyMatrix4(inv);return q.x>fp[0]-0.3&&q.x<fp[1]+0.3&&q.z>fp[2]-2&&q.z<fp[3]+0.3&&q.y>-5&&q.y<(b.TOP||0)})}
let HEADIN=false;function headlamp(){R.toneMappingExposure=pozlama();const inn=inside();HEADIN=inn;HL.position.copy(C.position);HL.intensity=inn?(NIGHT?1.4:1.0):0;HL2.intensity=inn?(NIGHT?0.35:0.55):0}
