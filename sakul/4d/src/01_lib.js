/* ===== 01 KÜTÜPHANE: DXF okuyucu, iş programı okuyucu, eşleştirici, güneş konumu, tarih ===== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const CAPTURE=new URLSearchParams(location.search).has('capture');
const DAYMS=864e5;
/* Paket dosyaları Şakül verisiyle aynı adreste açılır: içlerindeki metin sayfaya kod olarak giremesin */
const temiz=o=>{if(typeof o==='string')return o.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”');if(o instanceof Date||!o||typeof o!=='object')return o;if(Array.isArray(o))return o.map(temiz);const r={};for(const k of Object.keys(o))if(k!=='__proto__')r[temiz(k)]=temiz(o[k]);return r};
const toD=s=>{if(s instanceof Date)return new Date(Date.UTC(s.getFullYear(),s.getMonth(),s.getDate()));if(typeof s==='number')return new Date(Math.round((s-25569)*DAYMS));
 s=String(s).trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(Date.UTC(+m[1],m[2]-1,+m[3]));
 m=s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);if(m)return new Date(Date.UTC(+m[3],m[2]-1,+m[1]));const d=new Date(s);return isNaN(d)?null:new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))};
const AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const fmtD=d=>`${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const fmtS=d=>`${String(d.getUTCDate()).padStart(2,'0')}.${String(d.getUTCMonth()+1).padStart(2,'0')}.${d.getUTCFullYear()}`;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const trLow=s=>String(s||'').replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase();
const norm=s=>trLow(s).replace(/[ç]/g,'c').replace(/[ğ]/g,'g').replace(/[ı]/g,'i').replace(/[ö]/g,'o').replace(/[ş]/g,'s').replace(/[ü]/g,'u').replace(/[^a-z0-9+ ]/g,' ').replace(/\s+/g,' ').trim();

/* çoklu çizgideki yaylar (bulge) kısa doğrulara açılır */
function yayAc(e){const p=e.pts,q=[],n=p.length;for(let i=0;i<n;i++){q.push(p[i]);const b=e.bul[i];if(!b||(i===n-1&&!(e.flag&1)))continue;const a=p[i],c=p[(i+1)%n],dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy);if(!(L>0))continue;
  const w=4*Math.atan(b),r=L/2/Math.sin(w/2),h=r*Math.cos(w/2),cx=(a[0]+c[0])/2-dy/L*h,cy=(a[1]+c[1])/2+dx/L*h,t0=Math.atan2(a[1]-cy,a[0]-cx),R=Math.abs(r),k=Math.min(48,Math.max(2,Math.ceil(Math.abs(w)/0.2)));for(let j=1;j<k;j++){const t=t0+w*j/k;q.push([cx+R*Math.cos(t),cy+R*Math.sin(t)])}}e.pts=q;delete e.bul}
/* --- DXF (ASCII) okuyucu: LINE, LWPOLYLINE, POLYLINE, ARC, CIRCLE, TEXT, MTEXT, INSERT (blok açılır) --- */
function parseDXF(txt,unit=1){
 const L=txt.split(/\r?\n/);const P=[];for(let i=0;i+1<L.length;i+=2)P.push([parseInt(L[i]),L[i+1].trim()]);
 const blocks={},ents=[];let sec=null,cur=null,blk=null,inBlk=false,poly=null;
 const push=e=>{if(!e||e.kagit||e.t==='_BLK')return;if(e.bul)yayAc(e);(inBlk&&blk?blk.ents:ents).push(e)};
 const fin=()=>{if(cur){if(cur.t==='POLYLINE'){poly=cur}else if(cur.t==='VERTEX'&&poly){poly.pts.push([cur.x,cur.y]);if(cur.sy)(poly.bul||(poly.bul={}))[poly.pts.length-1]=cur.sy}else if(cur.t==='SEQEND'&&poly){push(poly);poly=null}else push(cur)}cur=null};
 for(let i=0;i<P.length;i++){const[c,v]=P[i];
  if(c===0){fin();
   if(v==='SECTION'){sec=P[i+1]&&P[i+1][1];continue}if(v==='ENDSEC'){sec=null;continue}
   if(sec==='BLOCKS'){if(v==='BLOCK'){inBlk=true;blk={name:'',bx:0,by:0,ents:[]};cur={t:'_BLK'};continue}if(v==='ENDBLK'){if(blk)blocks[blk.name]=blk;inBlk=false;blk=null;continue}}
   if(sec==='ENTITIES'||sec==='BLOCKS')cur={t:v,layer:'0',pts:[],x:0,y:0};continue}
  if(!cur)continue;
  if(cur.t==='_BLK'){if(c===2&&blk)blk.name=v;if(c===10&&blk)blk.bx=+v;if(c===20&&blk)blk.by=+v;continue}
  const n=+v;
  switch(c){case 8:cur.layer=v;break;case 1:cur.text=(cur.text||'')+v;break;case 3:cur.text=(cur.text||'')+v;break;case 2:cur.name=v;break;
   case 10:if(cur.t==='LWPOLYLINE')cur.pts.push([n,0]);else cur.x=n;break;
   case 20:if(cur.t==='LWPOLYLINE'){if(cur.pts.length)cur.pts[cur.pts.length-1][1]=n}else cur.y=n;break;
   case 11:cur.x2=n;break;case 21:cur.y2=n;break;case 40:cur.r=n;break;case 41:cur.sx=n;break;case 42:cur.sy=n;if(cur.t==='LWPOLYLINE'&&n&&cur.pts.length)(cur.bul||(cur.bul={}))[cur.pts.length-1]=n;break;case 230:cur.nz=n;break;case 67:cur.kagit=n===1;break;
   case 50:cur.a0=n;break;case 51:cur.a1=n;break;case 70:cur.flag=parseInt(v);break}}
 fin();
 const out=[];
 const tf=(e,M,der=0)=>{if(der>12||out.length>1500000)return;if(e.nz<0&&e.t!=='LINE'&&e.t!=='MTEXT')M=Object.assign({},M,{a:-M.a,c:-M.c});/* aynalanmış nesne */const T=(x,y)=>[M.a*x+M.b*y+M.e,M.c*x+M.d*y+M.f];const s=Math.hypot(M.a,M.c);
  if(e.t==='INSERT'){const B=blocks[e.name];if(!B)return;const r=(e.a0||0)*Math.PI/180,sx=e.sx||1,sy=e.sy||1,co=Math.cos(r),si=Math.sin(r);
   const N={a:co*sx,b:-si*sy,c:si*sx,d:co*sy,e:e.x-(co*sx*B.bx-si*sy*B.by),f:e.y-(si*sx*B.bx+co*sy*B.by)};
   const MM={a:M.a*N.a+M.b*N.c,b:M.a*N.b+M.b*N.d,c:M.c*N.a+M.d*N.c,d:M.c*N.b+M.d*N.d,e:M.a*N.e+M.b*N.f+M.e,f:M.c*N.e+M.d*N.f+M.f};
   B.ents.forEach(b=>{const c2=Object.assign({},b,{layer:(b.layer==='0'?e.layer:b.layer)});tf(c2,MM,der+1)});return}
  const o={t:e.t,layer:e.layer.toUpperCase()};
  if(e.t==='LINE'){[o.x,o.y]=T(e.x,e.y);[o.x2,o.y2]=T(e.x2,e.y2)}
  else if(e.t==='LWPOLYLINE'||e.t==='POLYLINE'){o.t='POLY';o.pts=e.pts.map(p=>T(p[0],p[1]));o.closed=!!(e.flag&1);if(!o.closed&&o.pts.length>2){const a=o.pts[0],b=o.pts[o.pts.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6/unit)o.closed=true}}
  else if(e.t==='ARC'||e.t==='CIRCLE'){[o.x,o.y]=T(e.x,e.y);o.r=e.r*s;const rot=Math.atan2(M.c,M.a)*180/Math.PI,flip=(M.a*M.d-M.b*M.c)<0;
   if(e.t==='ARC'){let a0=e.a0+rot,a1=e.a1+rot;if(flip){a0=rot-e.a1;a1=rot-e.a0}o.a0=a0;o.a1=a1}}
  else if(e.t==='TEXT'||e.t==='MTEXT'||e.t==='ATTRIB'){[o.x,o.y]=T(e.x,e.y);o.h=(e.r||0.25)*s;o.text=(e.text||'').replace(/\\U\+([0-9A-Fa-f]{4})/g,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/%%[pP]/g,'±').replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').trim();o.t='TEXT'}
  else return;
  out.push(o)};
 const I={a:unit,b:0,c:0,d:unit,e:0,f:0};
 ents.forEach(e=>tf(e,I));
 out.forEach(o=>{if(o.x!==undefined&&o.t!=='LINE'&&o.t!=='TEXT'&&o.t!=='ARC'&&o.t!=='CIRCLE'){}});
 return out}

/* --- iş programı: MS Project XML --- */
function parseMSP(txt){const doc=new DOMParser().parseFromString(txt,'application/xml');const q=(n,s)=>{const e=n.getElementsByTagName(s)[0];return e?e.textContent:''};
 let fid=null;[...doc.getElementsByTagName('ExtendedAttribute')].forEach(a=>{if(a.parentNode.nodeName==='ExtendedAttributes'){const al=trLow(q(a,'Alias')+' '+q(a,'FieldName'));if(/eleman|kod|code/.test(al))fid=q(a,'FieldID')}});
 const T=[];[...doc.getElementsByTagName('Task')].forEach(t=>{const name=q(t,'Name');if(!name)return;const s=toD(q(t,'Start')),f=toD(q(t,'Finish'));if(!s||!f)return;
  let code='';[...t.getElementsByTagName('ExtendedAttribute')].forEach(a=>{if(!fid||q(a,'FieldID')===fid)code=code||q(a,'Value')});
  const pc=q(t,'PercentComplete');T.push({w:q(t,'OutlineNumber')||q(t,'WBS'),n:name,s,f,sum:q(t,'Summary')==='1',code:code.trim(),act:pc!==''?(+pc)/100:null,as:toD(q(t,'ActualStart')),af:toD(q(t,'ActualFinish'))})});
 return T}
/* --- iş programı: Excel / CSV satırları (SheetJS ile okunur) --- */
function parseRows(rows){let hi=-1,H={};const pick=(cells,keys)=>cells.findIndex(c=>keys.some(k=>norm(c).includes(k)));
 for(let i=0;i<Math.min(rows.length,40);i++){const c=rows[i].map(x=>String(x??''));const n=pick(c,['gorev','task name','is kalemi','faaliyet','aktivite','activity']),s=pick(c,['baslangic','start']),f=pick(c,['bitis','finish','end']);
  if(n>=0&&s>=0&&f>=0){hi=i;H={n,s,f,w:pick(c,['wbs','no']),k:pick(c,['eleman kodu','kod','code']),p:pick(c,['gerceklesen %','tamamlanma','% complete','ilerleme']),as:pick(c,['gerceklesen baslangic','actual start']),af:pick(c,['gerceklesen bitis','actual finish'])};break}}
 if(hi<0)throw new Error('Programda "Görev", "Başlangıç" ve "Bitiş" başlıkları bulunamadı.');
 const T=[];for(let i=hi+1;i<rows.length;i++){const r=rows[i];const name=String(r[H.n]??'').trim();if(!name)continue;const s=toD(r[H.s]),f=toD(r[H.f]);if(!s||!f)continue;
  let p=H.p>=0?r[H.p]:null;if(p!==null&&p!==''&&p!==undefined){p=+String(p).replace('%','').replace(',','.');if(p>1)p/=100}else p=null;
  T.push({w:H.w>=0?String(r[H.w]??''):'',n:name.replace(/^\s+/,''),s,f,code:H.k>=0?String(r[H.k]??'').trim():'',act:p,as:H.as>=0?toD(r[H.as]||''):null,af:H.af>=0?toD(r[H.af]||''):null,sum:false})}
 // özet satır: WBS'i başka satırların öneki olanlar
 const ws=new Set(T.map(t=>t.w).filter(Boolean));T.forEach(t=>{if(t.w&&[...ws].some(w=>w!==t.w&&w.startsWith(t.w+'.')))t.sum=true});return T}

/* --- eleman kodu eşleştirici (kod yazılmamış programlar için) --- */
const TRADE_KW=[['MOBILYA',['mobilya','mutfak dolab','tefris','vestiyer','tezgah']],['SONMONTAJ',['son montaj','vitrifiye','armatur','aydinlatma armat','priz','anahtar','sprinkler bas']],
 ['DOGRAMA',['ic kapi','kapi montaj','kapilar','daire giris kapi']],['BOYA',['boya']],['ZKAPLAMA',['zemin kaplama','parke','porselen zemin','seramik zemin','mermer','karo','halı','hali','epoksi']],
 ['DSERAMIK',['duvar seramik','duvar kaplama seramik','islak hacim yalit','fayans']],['TAVAN',['asma tavan','tavan']],['SAP',['sap']],['SIVA',['siva','saten','alci siva']],
 ['TEST',['basinc test','test']],['TESKABA',['tesisat','mekanik','elektrik','sihhi','yangin','havalandirma','kanal montaj']],['DUVAR',['duvar','bolme','gazbeton','tugla','briket']],['KABA',['kaba','betonarme','kalip','doseme','kolon','perde']]];
const SITE_KW=[['SAHA.MOBIL',['mobilizasyon','santiye kurulum','gecici tesis']],['SONDAJ',['sondaj','aplikasyon']],['IKSA.BASLIK',['baslik kiris']],['IKSA',['iksa','fore kazik perde','palplans','diyafram']],
 ['JETGROUT',['jet grout','jetgrout','zemin iyilestirme']],['CEKME',['cekme kazig']],['SUCEKME',['su cekme','susuzlastirma','pompa sistem']],['ANKRAJ',['ankraj']],['KAZI.2',['kazi 2','2 kademe','ikinci kademe']],['KAZI.1',['kazi 1','1 kademe','kazi']],
 ['GROBETON',['grobeton','kazik basi']],['YALITIM.TEMEL',['temel su yalitim','temel yalitim','temel alti']],['RADYE',['radye','temel beton','temel']],
 ['BODRUM.YALITIM',['perde su yalitim','geri dolgu']],['BODRUM.DOSEME',['bodrum tavan','zemin kat doseme']],['BODRUM.MAKINE',['makine daires','hidrofor','jenerator']],['BODRUM.INCE',['otopark','siginak']],['BODRUM.KABA',['bodrum']],
 ['ALTYAPI.KANALIZASYON',['kanalizasyon','atik su']],['ALTYAPI.YAGMUR',['yagmur suyu']],['ALTYAPI.ICMESUYU',['icme suyu','su baglanti']],['ALTYAPI.YANGIN',['hidrant']],['ALTYAPI.DOGALGAZ',['dogalgaz','gaz hatti']],
 ['ALTYAPI.ENERJI',['enerji','trafo','og ag']],['ALTYAPI.TELEKOM',['telekom','fiber']],['ALTYAPI.KANALIZASYON',['altyapi','cevre altyap']],
 ['PEYZAJ.AGAC',['agac','dikim','bitki']],['PEYZAJ.YESIL',['cim','bitkisel toprak']],['PEYZAJ.DONATI',['kent mobilya','oyun alan','bank']],['PEYZAJ.SERT',['peyzaj','sert zemin','kilit parke','bordur']],
 ['TEST',['devreye alma','testler']],['ISKAN',['iskan','yapi kullanma']],['KABUL',['gecici kabul','kesin kabul']],['BASLANGIC',['yer teslim','proje baslangic']]];
function matchCode(name,blocks){const n=' '+norm(name)+' ';let blk=null;
 for(const b of blocks){const keys=[norm(b.ad),norm(b.kod)+' blok',' '+norm(b.kod)+' blogu'];if(keys.some(k=>k&&n.includes(k.startsWith(' ')?k:' '+k)))blk=b}
 let fl=null;if(/zemin kat/.test(n))fl=0;else{const m=n.match(/ (\d{1,2}) ?(?:\.|nci|inci|uncu|ncu)? ?kat/);if(m)fl=+m[1]}
 if(/ cati /.test(n)&&blk){if(/ekipman|mekanik/.test(n))return blk.kod+'.CATI.EKIPMAN';return blk.kod+'.CATI'}
 if(blk&&/cephe|dograma|giydirme|vitrin/.test(n)&&fl===null)return blk.kod+'.CEPHE';
 if(blk&&/asansor/.test(n))return blk.kod+'.ASANSOR';
 if(blk&&/dusey|sakuli|saft/.test(n))return blk.kod+'.TES.DUSEY';
 if(blk){for(const[c,kws]of TRADE_KW)if(kws.some(k=>n.includes(' '+k)||n.includes(k))){const f=fl===null?'*':String(fl).padStart(2,'0');if(blk.tip==='basit')return blk.kod+(c==='KABA'?'.KABA':'.INCE');return `${blk.kod}.${f}.${c}`}}
 for(const[c,kws]of SITE_KW)if(kws.some(k=>n.includes(k)))return c;
 if(blk&&blk.tip==='basit')return blk.kod+'.KABA';
 return ''}

/* --- güneş konumu (NOAA yaklaşık formülleri) --- */
function sunPos(date,hour,lat,lon,tz){const d=new Date(date.getTime());const doy=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/DAYMS;
 const g=2*Math.PI/365*(doy-1+(hour-12)/24);
 const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
 const de=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
 const tst=hour*60+eq+4*lon-60*tz;const ha=(tst/4-180)*Math.PI/180;const la=lat*Math.PI/180;
 const cz=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(ha);const zen=Math.acos(clamp(cz,-1,1));const el=Math.PI/2-zen;
 let az=Math.acos(clamp((Math.sin(la)*Math.cos(zen)-Math.sin(de))/(Math.cos(la)*Math.sin(zen)),-1,1));az=ha>0?az+Math.PI:Math.PI-az; // kuzeyden saat yönünde
 return{el,az,elDeg:el*180/Math.PI,azDeg:((az*180/Math.PI)%360+360)%360}}
