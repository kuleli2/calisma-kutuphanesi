/* ===== 03 PLAN: DXF katmanları → duvar, kapı, oda (tarama ile), mahal eşleme, tefriş, tesisat şaftları ===== */
const LAYER_MAP={duvar:['DUVAR','WALL','A-WALL','DUVARLAR'],perde:['PERDE','SHEAR','BETONARME','PERDE DUVAR'],kolon:['KOLON','COLUMN','A-COLS','S-COLS'],kapi:['KAPI','DOOR','A-DOOR','KAPILAR'],
 pencere:['PENCERE','WINDOW','A-GLAZ','PENCERELER'],merdiven:['MERDIVEN','STAIR','A-STRS'],asansor:['ASANSOR','ELEV','LIFT','A-ELEV'],saft:['SAFT','SHAFT','TESISAT SAFTI'],baca:['BACA','VENT'],
 balkon:['BALKON','BALCONY'],tefris:['TEFRIS','FURN','A-FURN','MOBILYA','VITRIFIYE'],yazi:['YAZI','MAHAL','ROOM','TEXT','A-ANNO-ROOM','ODA']};
function layerKind(l){l=norm(l).toUpperCase().replace(/ /g,' ');for(const k in LAYER_MAP)if(LAYER_MAP[k].some(x=>l===norm(x).toUpperCase()||l.startsWith(norm(x).toUpperCase()+'-')||l.endsWith('-'+norm(x).toUpperCase())))return k;return null}
const ROOM_KIND=[['wet',['banyo','wc','dus','camasir','lavabo','tuvalet','islak']],['kitchen',['mutfak','cay']],['living',['salon','oturma','acik ofis','ofis','toplanti','lobi','dukkan','satis','derslik','sinif','poliklinik','muayene','bekleme','yemekhane','kutuphane','restoran']],
 ['bed',['yatak','ebeveyn','cocuk','giyinme','hasta oda']],['corridor',['koridor','hol','antre','giris','asansor holu','ya holu','ygh','yangin guvenlik']],['stair',['merdiven']],['service',['elektrik','data','teknik','cop','depo','otopark','siginak']],['balcony',['balkon','teras']]];
const roomKind=n=>{n=norm(n);for(const[k,ws]of ROOM_KIND)if(ws.some(w=>n.includes(w)))return k;return 'other'};
const polyArea=p=>{let a=0;for(let i=0;i<p.length;i++){const[x0,y0]=p[i],[x1,y1]=p[(i+1)%p.length];a+=x0*y1-x1*y0}return a/2};
const polyBB=p=>{let a=[1e9,-1e9,1e9,-1e9];p.forEach(([x,y])=>{a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);a[2]=Math.min(a[2],y);a[3]=Math.max(a[3],y)});return a};
const polyC=p=>{const b=polyBB(p);return[(b[0]+b[1])/2,(b[2]+b[3])/2]};
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}

function buildPlan(ents,cfg,MAH){
 const PL={walls:[],perde:[],kolon:[],doors:[],wins:[],stairs:[],stairLines:[],lifts:[],shafts:[],vents:[],balc:[],furn:[],texts:[],rooms:[],warn:[]};
 const arcs=[],dlines=[];
 ents.forEach(e=>{const k=layerKind(e.layer);if(!k)return;
  if(k==='yazi'&&e.t==='TEXT'){PL.texts.push(e);return}
  if(e.t==='POLY'&&e.closed&&e.pts.length>=3){const m={duvar:'walls',perde:'perde',kolon:'kolon',merdiven:'stairs',asansor:'lifts',saft:'shafts',baca:'vents',balkon:'balc'}[k];
   if(m){PL[m].push(e.pts);return}if(k==='tefris'){PL.furn.push({t:'poly',pts:e.pts});return}}
  if(e.t==='POLY'&&!e.closed){if(k==='pencere'||k==='merdiven'){for(let i=0;i+1<e.pts.length;i++)(k==='pencere'?PL.wins:PL.stairLines).push([e.pts[i],e.pts[i+1]])}if(k==='tefris')PL.furn.push({t:'line',pts:e.pts});if(k==='kapi')for(let i=0;i+1<e.pts.length;i++)dlines.push([e.pts[i],e.pts[i+1]]);return}
  if(e.t==='LINE'){const s=[[e.x,e.y],[e.x2,e.y2]];if(k==='pencere')PL.wins.push(s);else if(k==='kapi')dlines.push(s);else if(k==='merdiven')PL.stairLines.push(s);else if(k==='tefris')PL.furn.push({t:'line',pts:s});else if(k==='duvar'){}return}
  if(e.t==='ARC'&&k==='kapi'){arcs.push(e);return}
  if(e.t==='CIRCLE'&&k==='tefris'){PL.furn.push({t:'circ',x:e.x,y:e.y,r:e.r});return}});
 // kapılar: yay merkezi = menteşe; kanat çizgisi yay merkezinden çıkar
 arcs.forEach(a=>{const r=a.r,h=[a.x,a.y];const p0=[a.x+r*Math.cos(a.a0*Math.PI/180),a.y+r*Math.sin(a.a0*Math.PI/180)],p1=[a.x+r*Math.cos(a.a1*Math.PI/180),a.y+r*Math.sin(a.a1*Math.PI/180)];
  let leaf=null;dlines.forEach(l=>{[0,1].forEach(i=>{if(Math.hypot(l[i][0]-h[0],l[i][1]-h[1])<0.03)leaf=l[i?0:1]})});
  let closed;if(leaf){closed=Math.hypot(leaf[0]-p0[0],leaf[1]-p0[1])<Math.hypot(leaf[0]-p1[0],leaf[1]-p1[1])?p1:p0}else{closed=p0;leaf=p1}
  PL.doors.push({h,r,open:leaf,closed})});
 // ayak izi
 const fp=cfg.ayak_izi||(()=>{const b=[1e9,-1e9,1e9,-1e9];[...PL.walls,...PL.kolon,...PL.perde].forEach(p=>{const q=polyBB(p);b[0]=Math.min(b[0],q[0]);b[1]=Math.max(b[1],q[1]);b[2]=Math.min(b[2],q[2]);b[3]=Math.max(b[3],q[3])});return b})();
 PL.foot=fp;
 // tarama ızgarası (5 cm): engeller = duvar, perde, kolon, şaft, asansör, kapı kanadı (kapalı), pencere; dış alan kapalı (balkonlar açık)
 const DIS=cfg.dis,bb=[fp[0]-0.2,fp[1]+0.2,fp[2]-0.2,fp[3]+0.2];const RES=DIS?Math.max(0.05,Math.sqrt((bb[1]-bb[0])*(bb[3]-bb[2])/2.5e6)):0.05;PL.balc.forEach(p=>{const q=polyBB(p);bb[0]=Math.min(bb[0],q[0]-0.2);bb[1]=Math.max(bb[1],q[1]+0.2);bb[2]=Math.min(bb[2],q[2]-0.2);bb[3]=Math.max(bb[3],q[3]+0.2)});
 const NX=Math.ceil((bb[1]-bb[0])/RES),NY=Math.ceil((bb[3]-bb[2])/RES),G=new Int16Array(NX*NY);// 0 boş, -1 engel, >0 oda
 const cx=i=>bb[0]+(i+0.5)*RES,cy=j=>bb[2]+(j+0.5)*RES,ci=x=>Math.floor((x-bb[0])/RES),cj=y=>Math.floor((y-bb[2])/RES);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=cx(i),y=cy(j);const inF=DIS?DIS.some(p=>inPoly(x,y,p)):x>fp[0]&&x<fp[1]&&y>fp[2]&&y<fp[3];if(!inF&&!PL.balc.some(p=>inPoly(x,y,p)))G[j*NX+i]=-1}
 const fillP=(p,v=-1,grow=0)=>{const q=polyBB(p);for(let j=Math.max(0,cj(q[2])-1);j<=Math.min(NY-1,cj(q[3])+1);j++)for(let i=Math.max(0,ci(q[0])-1);i<=Math.min(NX-1,ci(q[1])+1);i++){if(inPoly(cx(i),cy(j),p)&&!(p.delik&&p.delik.some(h=>inPoly(cx(i),cy(j),h))))G[j*NX+i]=v}};
 const line=(a,b,w=1)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/(RES/2))+1;for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;for(let dj=-w;dj<=w;dj++)for(let di=-w;di<=w;di++){const i=ci(x)+di,j=cj(y)+dj;if(i>=0&&j>=0&&i<NX&&j<NY)G[j*NX+i]=-1}}};
 [...PL.walls,...PL.perde,...PL.kolon,...PL.shafts,...PL.lifts,...PL.vents].forEach(p=>fillP(p));
 PL.doors.forEach(d=>line(d.h,d.closed,1));PL.wins.forEach(w=>line(w[0],w[1],0));
 // balkon ile iç mekân arasını cephe çizgisiyle kapat
 if(DIS)DIS.forEach(p=>p.forEach((a,i)=>line(a,p[(i+1)%p.length],0)));else [[fp[0],fp[2],fp[1],fp[2]],[fp[0],fp[3],fp[1],fp[3]],[fp[0],fp[2],fp[0],fp[3]],[fp[1],fp[2],fp[1],fp[3]]].forEach(([a,b,c,d])=>line([a,b],[c,d],0));
 // oda tohumları: mahal listesindeki ya da bilinen oda adları
 const known=new Set();(MAH?MAH.rows:[]).forEach(r=>known.add(norm(r.mahal).replace(/ \d+$/,'')));
 const isRoom=t=>{const n=norm(t);if(!n||/m2|^\d|rev|olcek|plan|simulasyon|kapi|kol |sedyeli|^[a-z]\d?$/.test(n))return false;if(roomKind(t)!=='other'||(medTur(t)&&DIS)||(DIS&&n.length>2))return true;return [...known].some(k=>k&&(n===k||n.startsWith(k)))};
 let rid=0;PL.merdiven=DIS?merdivenBul(PL.stairLines):[];PL.merdiven.forEach(m=>fillP(m.p));const seeds=PL.texts.filter(t=>isRoom(t.text)&&!PL.merdiven.some(m=>inPoly(t.x,t.y,m.p)));
 seeds.forEach(t=>{let si=ci(t.x+(t.h||0.25)*0.25*Math.min(8,t.text.length)/2),sj=cj(t.y+(t.h||0.25)/2);let found=null;
  for(let r=0;r<14&&!found;r++)for(let dj=-r;dj<=r&&!found;dj++)for(let di=-r;di<=r&&!found;di++){const i=si+di,j=sj+dj;if(i>=0&&j>=0&&i<NX&&j<NY&&G[j*NX+i]>=0)found=[i,j]}
  if(!found){PL.warn.push('Oda adı engel içinde kaldı: '+t.text);return}
  const v=G[found[1]*NX+found[0]];if(v>0){const R0=PL.rooms[v-1];R0.alias.push(t.text);R0.sub.push({text:t.text,i:found[0],j:found[1]});return}
  rid++;const id=rid;const st=[found];G[found[1]*NX+found[0]]=id;let n=0;const cells=[];
  while(st.length){const[i,j]=st.pop();cells.push(j*NX+i);n++;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const x=i+a,y=j+b;if(x>=0&&y>=0&&x<NX&&y<NY&&G[y*NX+x]===0){G[y*NX+x]=id;st.push([x,y])}})}
  PL.rooms.push({id,name:t.text,alias:[],sub:[{text:t.text,i:found[0],j:found[1]}],cells,area:n*RES*RES,kind:roomKind(t.text)})});
 // adı yazılmamış kapalı alanlar da mahal sayılır
 if(DIS)for(let c0=0;c0<G.length;c0++){if(G[c0]!==0)continue;const id=rid+1,st=[c0],cells=[];G[c0]=id;while(st.length){const c=st.pop(),i=c%NX,j=(c/NX)|0;cells.push(c);if(i>0&&G[c-1]===0){G[c-1]=id;st.push(c-1)}if(i<NX-1&&G[c+1]===0){G[c+1]=id;st.push(c+1)}if(j>0&&G[c-NX]===0){G[c-NX]=id;st.push(c-NX)}if(j<NY-1&&G[c+NX]===0){G[c+NX]=id;st.push(c+NX)}}
  if(cells.length*RES*RES<1.2){cells.forEach(c=>G[c]=-1);continue}rid++;const m=cells[cells.length>>1],bk=PL.balc.some(p=>inPoly(cx(m%NX),cy((m/NX)|0),p));PL.rooms.push({id,adsiz:true,name:bk?'Balkon':'Adı yazılmamış mahal',alias:[],sub:[{text:'',i:m%NX,j:(m/NX)|0}],cells,area:cells.length*RES*RES,kind:bk?'balcony':'other'})}
 // kapısız açık planlar (salon + mutfak + antre): alanı etiketlere en yakınlığa göre böl
 [...PL.rooms].forEach(rm=>{if(rm.sub.length<2)return;const parts=rm.sub.map((sd,k)=>{if(k===0)return rm;rid++;const nr={id:rid,name:sd.text,alias:[],sub:[sd],cells:[],kind:roomKind(sd.text),open:true};PL.rooms.push(nr);return nr});
  const keep=[];rm.cells.forEach(c=>{const i=c%NX,j=(c/NX)|0;let bi=0,bd=1e9;rm.sub.forEach((sd,k)=>{const d=(i-sd.i)**2+(j-sd.j)**2;if(d<bd){bd=d;bi=k}});const r=parts[bi];G[c]=r.id;(bi===0?keep:r.cells).push(c)});
  rm.cells=keep;rm.open=true;parts.forEach(r=>r.area=r.cells.length*RES*RES)});
 // dikdörtgenlere ayır (satır koşuları → dikey birleştirme)
 PL.rooms.forEach(rm=>{const id=rm.id,rects=[],open={};let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
  for(let j=0;j<NY;j++){const runs=[];let i=0;while(i<NX){if(G[j*NX+i]===id){const s=i;while(i<NX&&G[j*NX+i]===id)i++;runs.push([s,i])}else i++}
   const next={};runs.forEach(([a,b])=>{const k=a+'_'+b;if(open[k]){open[k][3]=j+1;next[k]=open[k]}else next[k]=[a,b,j,j+1]});
   Object.keys(open).forEach(k=>{if(!next[k])rects.push(open[k])});Object.keys(open).forEach(k=>delete open[k]);Object.assign(open,next)}
  Object.values(open).forEach(r=>rects.push(r));
  rm.rects=rects.map(([a,b,c,d])=>{const r=[bb[0]+a*RES,bb[0]+b*RES,bb[2]+c*RES,bb[2]+d*RES];mnx=Math.min(mnx,r[0]);mxx=Math.max(mxx,r[1]);mny=Math.min(mny,r[2]);mxy=Math.max(mxy,r[3]);return r});
  rm.bb=[mnx,mxx,mny,mxy];
  // ağırlık merkezi ve sınır kenarları (duvar seramiği için)
  let sx=0,sy=0;rm.cells.forEach(c=>{sx+=cx(c%NX);sy+=cy((c/NX)|0)});rm.c=[sx/rm.cells.length,sy/rm.cells.length];
  const edges=[];const isW=(i,j)=>i<0||j<0||i>=NX||j>=NY||G[j*NX+i]===-1;
  for(let j=0;j<NY;j++){let s=-1;for(let i=0;i<=NX;i++){const on=i<NX&&G[j*NX+i]===id&&isW(i,j-1);if(on&&s<0)s=i;if(!on&&s>=0){edges.push([bb[0]+s*RES,bb[2]+j*RES,bb[0]+i*RES,bb[2]+j*RES,'y-']);s=-1}}
   s=-1;for(let i=0;i<=NX;i++){const on=i<NX&&G[j*NX+i]===id&&isW(i,j+1);if(on&&s<0)s=i;if(!on&&s>=0){edges.push([bb[0]+s*RES,bb[2]+(j+1)*RES,bb[0]+i*RES,bb[2]+(j+1)*RES,'y+']);s=-1}}}
  for(let i=0;i<NX;i++){let s=-1;for(let j=0;j<=NY;j++){const on=j<NY&&G[j*NX+i]===id&&isW(i-1,j);if(on&&s<0)s=j;if(!on&&s>=0){edges.push([bb[0]+i*RES,bb[2]+s*RES,bb[0]+i*RES,bb[2]+j*RES,'x-']);s=-1}}
   s=-1;for(let j=0;j<=NY;j++){const on=j<NY&&G[j*NX+i]===id&&isW(i+1,j);if(on&&s<0)s=j;if(!on&&s>=0){edges.push([bb[0]+(i+1)*RES,bb[2]+s*RES,bb[0]+(i+1)*RES,bb[2]+j*RES,'x+']);s=-1}}}
  rm.edges=edges.filter(e=>Math.hypot(e[2]-e[0],e[3]-e[1])>0.12);delete rm.cells});
 PL.grid={G,NX,NY,bb,RES};
 // mahal eşleme: ad + alana en yakın satır
 PL.rooms.forEach(rm=>{rm.mahal=MAH?MAH.match(rm.name,rm.area):null;rm.fin=rm.mahal?{zemin:rm.mahal.doseme,duvar:rm.mahal.duvar,tavan:rm.mahal.tavan,kapi:rm.mahal.kapi,sup:rm.mahal.sup}:defaultFin(rm.kind)});
 // tefriş: odalara dağıt
 const roomAt=(x,y)=>{const i=ci(x),j=cj(y);if(i<0||j<0||i>=NX||j>=NY)return null;let v=G[j*NX+i];if(v<=0){for(let r=1;r<6&&v<=0;r++)for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r]]){const w=G[(j+b)*NX+i+a];if(w>0){v=w;break}}}return v>0?PL.rooms[v-1]:null};
 PL.roomAt=roomAt;
 PL.furn.forEach(f=>{const c=f.t==='circ'?[f.x,f.y]:polyC(f.pts);f.room=roomAt(c[0],c[1])});
 return PL}
/* merdiven basamak çizgileri → kollar (birbirine paralel, 20–40 cm aralıklı, 0,7–3 m boyunda) */
function merdivenBul(L){const B=L.map(([a,b])=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=Math.atan2(b[1]-a[1],b[0]-a[0]);if(t<0)t+=Math.PI;if(t>Math.PI-0.01)t-=Math.PI;return{a,b,l,t,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}).filter(s=>s.l>0.7&&s.l<3.2),out=[],k=new Set();
 B.forEach((s,i)=>{if(k.has(i))return;const g=[s],st=[s];k.add(i);while(st.length){const q=st.pop();B.forEach((r,j)=>{if(k.has(j)||Math.abs(r.t-q.t)>0.03||Math.abs(r.l-q.l)>0.15)return;const d=Math.hypot(r.m[0]-q.m[0],r.m[1]-q.m[1]),y=Math.abs((r.m[0]-q.m[0])*Math.cos(q.t)+(r.m[1]-q.m[1])*Math.sin(q.t));if(d>0.18&&d<0.42&&y<0.1){k.add(j);g.push(r);st.push(r)}})}
  if(g.length<4)return;const nx=-Math.sin(s.t),ny=Math.cos(s.t);g.sort((p,q)=>p.m[0]*nx+p.m[1]*ny-q.m[0]*nx-q.m[1]*ny);const e=g[g.length-1],h=Math.cos(s.t)*s.l/2,w=Math.sin(s.t)*s.l/2,f=g[0].m,l=e.m;out.push({m:g.map(q=>q.m),t:s.t,l:s.l,p:[[f[0]-h,f[1]-w],[f[0]+h,f[1]+w],[l[0]+h,l[1]+w],[l[0]-h,l[1]-w]]})});return out}
function defaultFin(k){return{wet:{zemin:'D-03',duvar:'DV-11a',tavan:'T-03',kapi:'K-04'},kitchen:{zemin:'D-02',duvar:'DV-10',tavan:'T-01',kapi:'K-02'},living:{zemin:'D-01',duvar:'DV-10',tavan:'T-01'},
 bed:{zemin:'D-01',duvar:'DV-10',tavan:'T-01',kapi:'K-02'},corridor:{zemin:'D-05',duvar:'DV-12',tavan:'T-02'},stair:{zemin:'D-09',duvar:'DV-12',tavan:'T-01',kapi:'K-03'},
 service:{zemin:'D-08',duvar:'DV-10',tavan:'T-05',kapi:'K-03'},balcony:{zemin:'D-04',duvar:'',tavan:'T-05'},other:{zemin:'D-02',duvar:'DV-10',tavan:'T-01'}}[k]}

/* --- mahal listesi (Excel): Mahal_Listesi + Malzeme_Tanimlari sayfaları --- */
function buildMahal(wb){const res={rows:[],defs:{}};if(!wb)return null;
 const sheetRows=nm=>{const s=wb.SheetNames.find(n=>norm(n).includes(nm));return s?temiz(XLSX.utils.sheet_to_json(wb.Sheets[s],{header:1,defval:''})):null};
 const ml=sheetRows('mahal');if(ml){let h=-1,H={};for(let i=0;i<Math.min(30,ml.length);i++){const c=ml[i].map(x=>norm(x));const m=c.findIndex(x=>x==='mahal'||x==='mahal adi');if(m>=0){h=i;
   const f=k=>c.findIndex(x=>x.startsWith(k));H={mahal:m,bolum:f('bolum'),alan:f('net alan'),doseme:f('doseme'),sup:f('supurgelik'),duvar:f('duvar'),tavan:f('tavan'),kapi:f('kapi')};break}}
  if(h>=0)for(let i=h+1;i<ml.length;i++){const r=ml[i];if(!r[H.mahal])continue;const g=k=>H[k]>=0?String(r[H[k]]||'').trim():'';res.rows.push({mahal:g('mahal'),bolum:g('bolum'),alan:+String(g('alan')).replace(',','.')||0,doseme:g('doseme'),sup:g('sup'),duvar:g('duvar'),tavan:g('tavan'),kapi:g('kapi')})}}
 const md=sheetRows('malzeme');if(md){let h=-1,H={};for(let i=0;i<Math.min(30,md.length);i++){const c=md[i].map(x=>norm(x));const k=c.findIndex(x=>x==='kod');if(k>=0){h=i;const f=s=>c.findIndex(x=>x.startsWith(s));H={kod:k,grup:f('grup'),tanim:f('teknik'),marka:f('marka'),urun:f('urun'),renk:f('renk')};break}}
  if(h>=0)for(let i=h+1;i<md.length;i++){const r=md[i];const k=String(r[H.kod]||'').trim();if(!k)continue;const g=s=>H[s]>=0?String(r[H[s]]||'').trim():'';res.defs[k]={kod:k,grup:g('grup'),tanim:g('tanim'),marka:g('marka'),urun:g('urun'),renk:/^#?[0-9a-f]{6}$/i.test(g('renk'))?('#'+g('renk').replace('#','')):null}}}
 res.match=(name,area)=>{const n=norm(name).replace(/ \d+$/,'');let best=null,bs=1e9;res.rows.forEach(r=>{const m=norm(r.mahal).replace(/ \d+$/,'').replace(/ \(.*$/,'');if(!(m===n||m.startsWith(n)||n.startsWith(m)))return;const sc=Math.abs((r.alan||area)-area)+(m===n?0:3);if(sc<bs){bs=sc;best=r}});return best};
 res.mat=code=>finishMat(code,res.defs[code]);return res}
