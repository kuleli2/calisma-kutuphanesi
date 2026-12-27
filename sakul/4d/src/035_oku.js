/* ===== 03a ÇİZİM OKUYUCU: mimari DXF → kat planları, arsa, kotlar =====
   Mimar çizimi olduğu gibi okunur: duvar çift çizgi olabilir, bütün katlar tek paftada olabilir, katman adı serbesttir. */
const KATMAN_TUR={duvar:'Duvar',perde:'Betonarme perde',kolon:'Kolon',kiris:'Kiriş',doseme:'Döşeme kenarı (kalıp planında)',pencere:'Pencere, doğrama',kapi:'Kapı',merdiven:'Merdiven',asansor:'Asansör',saft:'Tesisat şaftı',baca:'Baca',balkon:'Balkon, teras',tefris:'Tefriş, vitrifiye',yazi:'Mahal adı, yazı',parsel:'Arsa sınırı',kutle:'Bina oturumu (vaziyette)',yok:'Kullanma'};
const KATMAN_IPUCU=[['yok',/olcu|\bdim|\baks|\bgrid|hatch|tarama|antet|cerceve|defpoints|viewport|kot\b/],['parsel',/parsel|arsa|imar sinir|parcel|mulkiyet|property/],['kutle',/kutle|oturum|bina sinir|building/],
 ['kiris',/kiris|\bbeam/],['perde',/perde|shear|betonarme|\bba\b|concrete/],['kolon',/kolon|column|\bcols?\b/],['pencere',/pencere|window|glaz|\bcam\b|dograma/],['kapi',/kapi|door/],['merdiven',/merdiven|stair|strs|basamak/],['asansor',/asansor|elev|\blift/],['saft',/saft|shaft/],['baca',/\bbaca|vent\b/],
 ['balkon',/balkon|balcon|teras|terrace/],['tefris',/tefris|furn|mobilya|vitrifiye|mutfak|sihhi|plumb/],['duvar',/duvar|wall|tugla|gazbeton/],['yazi',/yazi|mahal|room|text|anno|\boda/],['doseme',/doseme|\bslab|kalip/]];
const katmanTahmin=l=>{const n=norm(String(l).replace(/[$|_]/g,' '));for(const[k,r]of KATMAN_IPUCU)if(r.test(n))return k;return ''};
/* dosya başlığı: birim, donmuş/kapalı katmanlar */
function dxfUst(txt){const o={birim:0,kapali:new Set()};const m=txt.slice(0,200000).match(/\$INSUNITS\s+70\s+(\d+)/);if(m)o.birim={4:0.001,5:0.01,6:1,14:0.1,1:0.0254,2:0.3048}[+m[1]]||0;
 const a=txt.search(/\n\s*2\r?\nTABLES/),b=a<0?-1:txt.indexOf('ENDSEC',a);if(b>0){const L=txt.slice(a,b).split(/\r?\n/);let ad=null,k=false;for(let i=1;i+1<L.length;i+=2){const c=parseInt(L[i]),v=L[i+1].trim();if(c===0){if(ad&&k)o.kapali.add(ad.toUpperCase());ad=null;k=false;if(v==='LAYER')ad=''}else if(ad!==null){if(c===2)ad=v;if(c===62&&+v<0)k=true;if(c===70&&(+v&1))k=true}}if(ad&&k)o.kapali.add(ad.toUpperCase())}
 return o}
/* pafta başlığı → hangi kat */
function baslikCoz(t){const s=trLow(t).replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ş/g,'s').replace(/ü/g,'u').replace(/\s+/g,' ').trim();if(s.length>90)return null;
 const bm=s.match(/\b([a-z]|\d) ?[-. ]? ?(?:blok|kule)\b/)||s.match(/\b(?:blok|kule) ?[- ]?([a-z]|\d)\b/),blok=bm?bm[1].toUpperCase():'';const r=(tur,katlar)=>({tur,katlar:katlar||[],blok,metin:t});
 if(/kalip/.test(s)&&!/detay|kesit/.test(s)){if(/temel|radye/.test(s))return r('yok');const q=baslikCoz(s.replace(/kalip(lari|i)?|doseme(si)?|tavani?|sistem/g,' ').replace(/\s+/g,' '));return Object.assign(r('kalip',q&&q.tur==='kat'?q.katlar:[]),{normal:!!(q&&q.tur==='normal')})}
 if(/vaziyet|yerlesim plani/.test(s))return r('vaziyet');if(/kesit/.test(s))return r('kesit');if(/gorunus|cephe/.test(s))return r('gorunus');
 if(/(tavan|kalip|doseme|tesisat|elektrik|mekanik|yangin|aplikasyon|temel|detay|sistem) plan|detay|asma tavan|rolove/.test(s))return r('yok');
 if(/(cati|teras)( kat[i]?)?( plani)?\b/.test(s)&&/plan|^cati/.test(s)&&!/\d/.test(s))return r('cati');
 let m;if(/bodrum/.test(s)){if((m=s.match(/(\d+)\s*\.?\s*(?:-|–|ile|ve|,)\s*(\d+)\s*\.?\s*bodrum/))){const a=[];for(let i=Math.min(+m[1],+m[2]);i<=Math.max(+m[1],+m[2])&&a.length<9;i++)a.push(-i);return r('kat',a)}m=s.match(/(\d+)\s*\.?\s*bodrum/)||s.match(/bodrum\s*(\d+)/);return r('kat',[-(m?+m[1]:1)])}
 if(/zemin/.test(s)&&/kat|plan/.test(s))return r('kat',[0]);
 if(/giris kat/.test(s))return r('kat',[0]);
 if(!/kat/.test(s))return null;
 if((m=s.match(/(\d+)\s*\.?\s*(?:-|–|ile|ila|\/)\s*(\d+)\s*\.?\s*(?:normal |tip )?kat/))||(m=s.match(/kat(?:lar)?\s*(\d+)\s*(?:-|–)\s*(\d+)/))){const a=[];for(let i=Math.min(+m[1],+m[2]);i<=Math.max(+m[1],+m[2])&&a.length<80;i++)a.push(i);return r('kat',a)}
 if((m=s.match(/(\d+\s*\.?(?:\s*(?:,|ve)\s*\d+\s*\.?)+)\s*(?:normal |tip )?kat/)))return r('kat',m[1].match(/\d+/g).map(Number).slice(0,80));
 if((m=s.match(/(\d+)\s*\.?\s*(?:normal |tip )?kat/))||(m=s.match(/kat\s*[:.]?\s*(\d+)/)))return +m[1]<=80?r('kat',[+m[1]]):null;
 const SIRA=['','birinci','ikinci','ucuncu','dorduncu','besinci','altinci','yedinci','sekizinci','dokuzuncu','onuncu'];for(let i=1;i<SIRA.length;i++)if(s.includes(SIRA[i]+' kat'))return r('kat',[i]);
 if(/(normal|tip|tipik) kat/.test(s))return r('normal');
 return null}

/* ---- ızgara yardımcıları ---- */
function izgara(bb,RES){const NX=Math.max(4,Math.ceil((bb[1]-bb[0])/RES)),NY=Math.max(4,Math.ceil((bb[3]-bb[2])/RES));return{NX,NY,RES,bb,yeni:()=>new Uint8Array(NX*NY),
 cizgi(M,x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/(RES*0.5))+1;for(let k=0;k<=n;k++){const i=Math.floor((x0+(x1-x0)*k/n-bb[0])/RES),j=Math.floor((y0+(y1-y0)*k/n-bb[2])/RES);if(i>=0&&j>=0&&i<NX&&j<NY)M[j*NX+i]=1}},
 dolu(M,p){const q=polyBB(p),j0=Math.max(0,Math.floor((q[2]-bb[2])/RES)),j1=Math.min(NY-1,Math.floor((q[3]-bb[2])/RES));for(let j=j0;j<=j1;j++){const y=bb[2]+(j+0.5)*RES,xs=[];for(let a=0,b=p.length-1;a<p.length;b=a++){const[xa,ya]=p[a],[xb,yb]=p[b];if((ya>y)!==(yb>y))xs.push(xa+(xb-xa)*(y-ya)/(yb-ya))}xs.sort((a,b)=>a-b);
  for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.round((xs[k]-bb[0])/RES));i<Math.min(NX,Math.round((xs[k+1]-bb[0])/RES));i++)M[j*NX+i]=1}}}}
/* kare genişletme / daraltma (satır + sütun, doğrusal süre) */
function genis(M,NX,NY,r,v=1){if(r<1)return M.slice();const A=new Uint8Array(NX*NY),B=new Uint8Array(NX*NY);const gec=(S,D,n,m,adim,yan)=>{for(let j=0;j<m;j++){let son=-1e9,o=j*yan;for(let i=0;i<n;i++){if((S[o+i*adim]?1:0)===v)son=i;if(i-son<=r)D[o+i*adim]=1}son=1e9;for(let i=n-1;i>=0;i--){if((S[o+i*adim]?1:0)===v)son=i;if(son-i<=r)D[o+i*adim]=1}}};
 gec(M,A,NX,NY,1,NX);const w=v;v=1;gec(A,B,NY,NX,NX,1);if(w===0)for(let i=0;i<B.length;i++)B[i]=B[i]?0:1;return B}
const daral=(M,NX,NY,r)=>r<1?M.slice():genis(M,NX,NY,r,0);
const kapat=(M,NX,NY,r)=>daral(genis(M,NX,NY,r),NX,NY,r);
/* maskenin sınırı → çokgenler: dış halkalar ve içindeki delikler (metre) */
function kontur(M,g,eps=1.15){const{NX,NY,RES,bb}=g,at=(i,j)=>i>=0&&j>=0&&i<NX&&j<NY&&M[j*NX+i]?1:0,W=NX+1,ken=new Map();
 const ek=(a,b)=>{const l=ken.get(a);if(l)l.push(b);else ken.set(a,[b])};
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(!M[j*NX+i])continue;const a=j*W+i,b=a+1,c=a+W+1,d=a+W;if(!at(i,j-1))ek(a,b);if(!at(i+1,j))ek(b,c);if(!at(i,j+1))ek(c,d);if(!at(i-1,j))ek(d,a)}
 const H=[];for(const[bas]of ken){while(ken.has(bas)&&ken.get(bas).length){const p=[];let n=bas,on=0;do{p.push(n);const l=ken.get(n);let k=0;if(l.length>1&&on){for(let q=0;q<l.length;q++){const yon=l[q]-n;if((on===1&&yon===W)||(on===W&&yon===-1)||(on===-1&&yon===-W)||(on===-W&&yon===1))k=q}}const m=l.splice(k,1)[0];if(!l.length)ken.delete(n);on=m-n;n=m}while(n!==bas&&ken.has(n));if(p.length>=4)H.push(p)}}
 return H.map(p=>sade(p.map(n=>[n%W,(n/W)|0]),eps).map(([x,y])=>[bb[0]+x*RES,bb[2]+y*RES])).filter(p=>p.length>=3)}
/* Douglas–Peucker (kapalı) */
function sade(p,eps){const q=p.filter((c,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return(c[0]-a[0])*(b[1]-c[1])!==(c[1]-a[1])*(b[0]-c[0])});if(q.length<4)return q;let i0=0,i1=0,m=-1;q.forEach((c,i)=>{if(c[0]+c[1]<q[i0][0]+q[i0][1])i0=i});q.forEach((c,i)=>{const d=Math.hypot(c[0]-q[i0][0],c[1]-q[i0][1]);if(d>m){m=d;i1=i}});
 const kos=(a,b)=>{const r=[];for(let i=a;i!==b;i=(i+1)%q.length)r.push(q[i]);r.push(q[b]);return r};const dp=l=>{const st=[[0,l.length-1]],tut=new Set([0,l.length-1]);while(st.length){const[a,b]=st.pop();let mx=0,mi=-1;const[x0,y0]=l[a],[x1,y1]=l[b],L=Math.hypot(x1-x0,y1-y0)||1;for(let i=a+1;i<b;i++){const d=Math.abs((x1-x0)*(y0-l[i][1])-(x0-l[i][0])*(y1-y0))/L;if(d>mx){mx=d;mi=i}}if(mx>eps){tut.add(mi);st.push([a,mi],[mi,b])}}return l.filter((_,i)=>tut.has(i))};
 return[...dp(kos(i0,i1)).slice(0,-1),...dp(kos(i1,i0)).slice(0,-1)]}
/* kenarları d kadar içeri al (d<0 dışarı); köşeler yeniden kesiştirilir */
function kaydir(p,d){const s=Math.sign(polyArea(p))||1,n=p.length,E2=p.map((a,i)=>{const b=p[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L*s,ny=(b[0]-a[0])/L*s;return{x:a[0]+nx*d,y:a[1]+ny*d,dx:(b[0]-a[0])/L,dy:(b[1]-a[1])/L,nx,ny}});
 return p.map((c,i)=>{const a=E2[(i+n-1)%n],b=E2[i],k=a.dx*b.dy-a.dy*b.dx;if(Math.abs(k)<0.15)return[c[0]+b.nx*d,c[1]+b.ny*d];const t=((b.x-a.x)*b.dy-(b.y-a.y)*b.dx)/k;return[a.x+a.dx*t,a.y+a.dy*t]})}
/* kapı ve pencere boşluğunun dış sınırda bıraktığı sığ çentiği düzelt */
const parcalarOrta=l=>l.flatMap(parcalar).map(([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2]);
function centikSil(p,ac){let q=p.slice(),d=true;while(d&&q.length>5){d=false;const n=q.length;for(let i=0;i<n&&!d;i++){const a=q[i],b=q[(i+1)%n],c=q[(i+2)%n],e=q[(i+3)%n],d1=Math.hypot(b[0]-a[0],b[1]-a[1]),d2=Math.hypot(e[0]-c[0],e[1]-c[1]),L=Math.hypot(e[0]-a[0],e[1]-a[1]);if(d1>0.3||d2>0.3||L<0.5||L>8||Math.abs(d1-d2)>0.06)continue;const u=[(e[0]-a[0])/L,(e[1]-a[1])/L],dn=((b[0]-a[0])*u[0]+(b[1]-a[1])*u[1])/(d1||1);if(Math.abs(dn)>0.25)continue;const m=[(b[0]+c[0])/2,(b[1]+c[1])/2];if(!ac.some(o=>Math.hypot(o[0]-m[0],o[1]-m[1])<L/2+0.3))continue;q=q.filter((_,j)=>j!==(i+1)%n&&j!==(i+2)%n);d=true}}
 return q.filter((c,i)=>{const a=q[(i+q.length-1)%q.length],b=q[(i+1)%q.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/L>0.012})}
const cevre=p=>p.reduce((a,c,i)=>{const b=p[(i+1)%p.length];return a+Math.hypot(b[0]-c[0],b[1]-c[1])},0);
const agirlik=p=>{let a=0,x=0,y=0;p.forEach((c,i)=>{const b=p[(i+1)%p.length],k=c[0]*b[1]-b[0]*c[1];a+=k;x+=(c[0]+b[0])*k;y+=(c[1]+b[1])*k});return Math.abs(a)<1e-9?polyC(p):[x/3/a,y/3/a]};
/* uç uca gelen çizgilerden kapalı halka */
function halkalar(seg,tol=0.03){const kal=seg.slice(),out=[];while(kal.length&&out.length<400){const s=kal.pop(),p=[s[0],s[1]];let d=true;while(d){d=false;const u=p[p.length-1];if(p.length>2&&Math.hypot(u[0]-p[0][0],u[1]-p[0][1])<tol)break;for(let i=0;i<kal.length;i++)for(const k of[0,1])if(!d&&Math.hypot(kal[i][k][0]-u[0],kal[i][k][1]-u[1])<tol){p.push(kal[i][1-k]);kal.splice(i,1);d=true}}
  const u=p[p.length-1];if(p.length>3&&Math.hypot(u[0]-p[0][0],u[1]-p[0][1])<tol)out.push(p.slice(0,-1))}return out}
const parcalar=e=>e.t==='LINE'?[[[e.x,e.y],[e.x2,e.y2]]]:e.t==='POLY'?e.pts.map((p,i)=>i+1<e.pts.length?[p,e.pts[i+1]]:e.closed?[p,e.pts[0]]:null).filter(Boolean):e.t==='ARC'||e.t==='CIRCLE'?(()=>{const a0=(e.t==='ARC'?e.a0:0)*Math.PI/180;let a1=(e.t==='ARC'?e.a1:360)*Math.PI/180;while(a1<=a0)a1+=2*Math.PI;const n=Math.max(3,Math.ceil((a1-a0)/0.3)),r=[];for(let k=0;k<n;k++){const f=q=>[e.x+e.r*Math.cos(a0+(a1-a0)*q/n),e.y+e.r*Math.sin(a0+(a1-a0)*q/n)];r.push([f(k),f(k+1)])}return r})():[];

/* 1) dosyaları aç, birimi bul, paftayı parçalara (planlara) ayır */
function cizimAc(dosyalar,ayar={}){const out={kat:{},parca:[],uyari:[],dosya:[]};const harita=ayar.katman||{};
 for(const[ad,txt]of dosyalar){if(/^AutoCAD Binary DXF/.test(txt.slice(0,30))){out.uyari.push(`${ad}: ikili (binary) DXF. Çizim programında "ASCII DXF" olarak kaydet.`);continue}
  const ust=dxfUst(txt),E0=temiz(parseDXF(txt,1)).filter(e=>!ust.kapali.has(e.layer));if(!E0.length){out.uyari.push(`${ad}: içinde okunabilir çizim bulunamadı.`);continue}
  E0.forEach(e=>{const o=Object.prototype.hasOwnProperty.call(out.kat,e.layer)?out.kat[e.layer]:(out.kat[e.layer]={n:0,tur:Object.prototype.hasOwnProperty.call(harita,e.layer)?harita[e.layer]:katmanTahmin(e.layer),elle:Object.prototype.hasOwnProperty.call(harita,e.layer)});o.n++;e.k=o.tur});
  // birim: kapı kanadı 0,55–1,3 m olmalı; yoksa dosya birimi, o da yoksa çizim boyu
  const yay=E0.filter(e=>e.t==='ARC'&&e.k==='kapi').map(e=>e.r).sort((a,b)=>a-b);let u=(ayar.birim||{})[ad]||0,nasil='elle seçildi';if(!u&&yay.length){const r=yay[yay.length>>1];u=[1,0.1,0.01,0.001].find(k=>r*k>=0.55&&r*k<=1.3)||0;nasil='kapı genişliğinden'}
  if(!u){const k=E0.filter(e=>e.k==='kolon'&&e.t==='POLY'&&e.closed&&e.pts.length>2).map(e=>{const b=polyBB(e.pts);return Math.min(b[1]-b[0],b[3]-b[2])}).filter(x=>x>0).sort((a,b)=>a-b);if(k.length>3){const r=k[k.length>>1];u=[1,0.1,0.01,0.001].find(x=>r*x>=0.2&&r*x<=1.5)||0;nasil='kolon ölçüsünden'}}
  if(!u){const l=E0.filter(e=>e.t==='TEXT').map(e=>{const m=String(e.text||'').trim().replace(/\s/g,'').match(KOT);return m?[(m[1]==='-'||m[1]==='–'?-1:1)*(+m[2]+ +m[3]/100),e.y]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]),s=[];for(let i=1;i<l.length;i++)if(l[i][0]-l[i-1][0]>1)s.push((l[i][1]-l[i-1][1])/(l[i][0]-l[i-1][0]));if(s.length>1){const v=[1,0.1,0.01,0.001].map(x=>({x,n:s.filter(y=>Math.abs(y*x-1)<0.12).length})).sort((a,b)=>b.n-a.n)[0];if(v.n>=2&&v.n>=s.length*0.6){u=v.x;nasil='kot yazılarından'}}}
  if(!u&&ust.birim){const b=[1e18,-1e18];E0.forEach(e=>{const x=e.pts?e.pts[0]&&e.pts[0][0]:e.x;if(e.k&&e.k!=='yok'&&isFinite(x)){b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x)}});const w=(b[1]-b[0])*ust.birim;if(w>4&&w<5000){u=ust.birim;nasil='dosya ayarından'}}
  if(!u){const b=[1e18,-1e18];E0.forEach(e=>{if(e.k==='duvar'||e.k==='parsel')(e.pts?e.pts.map(p=>p[0]):[e.x,e.x2]).forEach(x=>{if(isFinite(x)){b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x)}})});const w=b[1]-b[0];u=w>8000?0.001:w>600?0.01:1;nasil='çizim boyundan tahmin'}
  const olc=e=>{const o=Object.assign({},e,{dosya:ad});for(const k of['x','y','x2','y2','r','h'])if(typeof e[k]==='number')o[k]=e[k]*u;if(e.pts)o.pts=e.pts.map(p=>[p[0]*u,p[1]*u]);return o};const E1=E0.map(olc).filter(e=>e.pts?e.pts.every(p=>isFinite(p[0])&&isFinite(p[1])):isFinite(e.x)&&isFinite(e.y));
  out.dosya.push({ad,birim:u,nasil,n:E1.length});
  // kümeler: 1 m hücrelerde birbirine 2 m'den yakın çizimler
  const YAP=new Set(['duvar','perde','kolon','kiris','doseme','pencere','kapi','parsel','kutle']);const H=new Map(),an=(i,j)=>i+','+j;const cz=E1.filter(e=>YAP.has(e.k)&&e.t!=='TEXT');
  cz.forEach(e=>parcalar(e).forEach(([a,b])=>{const n=Math.min(4000,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/0.7)+1);for(let k=0;k<=n;k++)H.set(an(Math.floor(a[0]+(b[0]-a[0])*k/n),Math.floor(a[1]+(b[1]-a[1])*k/n)),0)}));
  const KU=[];for(const[k,v]of H){if(v)continue;const id=KU.length+1,st=[k],bb=[1e9,-1e9,1e9,-1e9];H.set(k,id);while(st.length){const[i,j]=st.pop().split(',').map(Number);bb[0]=Math.min(bb[0],i);bb[1]=Math.max(bb[1],i+1);bb[2]=Math.min(bb[2],j);bb[3]=Math.max(bb[3],j+1);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const m=an(i+a,j+b);if(H.get(m)===0){H.set(m,id);st.push(m)}}}KU.push({bb,ents:[],yz:[]})}
  const hc=(x,y)=>{const v=H.get(an(Math.floor(x),Math.floor(y)));return v?KU[v-1]:null};
  // iç içe kalan kümeleri büyüğe kat (avlu çevresi vb.)
  E1.forEach(e=>{if(e.t==='TEXT'){return}const p=e.pts?e.pts[0]:[e.x,e.y];let k=YAP.has(e.k)?hc(p[0],p[1]):null;if(!k)k=KU.filter(q=>p[0]>=q.bb[0]-2&&p[0]<=q.bb[1]+2&&p[1]>=q.bb[2]-2&&p[1]<=q.bb[3]+2).sort((a,b)=>a.bb[1]-a.bb[0]-b.bb[1]+b.bb[0])[0];if(k)k.ents.push(e)});
  let P=KU.filter(q=>q.bb[1]-q.bb[0]>=4&&q.bb[3]-q.bb[2]>=3&&(q.ents.length>=3||q.ents.some(e=>e.k==='parsel'||e.k==='kutle')));P=P.filter(q=>{const u2=P.find(r=>r!==q&&r.bb[0]<=q.bb[0]&&r.bb[1]>=q.bb[1]&&r.bb[2]<=q.bb[2]&&r.bb[3]>=q.bb[3]);if(u2){u2.ents.push(...q.ents);return false}return true});
  // açık planda ortada tek duran kolonlar küçük kümedir; içinde kaldıkları plana katılır
  KU.forEach(q=>{if(q.bb[1]-q.bb[0]>=4&&q.bb[3]-q.bb[2]>=3)return;const r=P.filter(r=>r!==q&&r.bb[0]<=q.bb[0]&&r.bb[1]>=q.bb[1]&&r.bb[2]<=q.bb[2]&&r.bb[3]>=q.bb[3]).sort((a,b)=>(a.bb[1]-a.bb[0])-(b.bb[1]-b.bb[0]))[0];if(r&&!P.includes(q))r.ents.push(...q.ents)});
  const uz=(t,b)=>Math.hypot(Math.max(b[0]-t.x,0,t.x-b[1]),Math.max(b[2]-t.y,0,t.y-b[3]));const yz=E1.filter(e=>e.t==='TEXT'&&e.text);
  const bas=yz.map(t=>({t,b:baslikCoz(t.text)})).filter(x=>x.b),cift=[];bas.forEach((x,i)=>P.forEach((q,j)=>{const d=uz(x.t,q.bb);if(d<Math.max(8,0.35*(q.bb[3]-q.bb[2])))cift.push([d+(x.t.y>(q.bb[2]+q.bb[3])/2?0.5:0)-(x.t.h||0)*2,i,j])}));cift.sort((a,b)=>a[0]-b[0]);const kb=new Set();cift.forEach(([d,i,j])=>{if(kb.has(i)||P[j].baslik)return;kb.add(i);P[j].baslik=bas[i].b;P[j].bt=bas[i].t});
  // aynı planda ayrı duran kuleler: başlık ikisinin arasındaysa ya da kolonları birlikte büyük bir plana oturuyorsa tek plandır
  const kl=q=>q.ents.filter(e=>e.k==='kolon'&&e.t==='POLY'&&e.closed).map(e=>polyC(e.pts)),pl=q=>q.baslik&&/^(kat|normal|kalip)$/.test(q.baslik.tur);for(let don=true;don;){don=false;for(const u of P){if(u.baslik||!u.ents.some(e=>e.k==='duvar'||e.k==='kiris'))continue;const q=P.filter(q=>pl(q)&&Math.min(q.bb[3],u.bb[3])-Math.max(q.bb[2],u.bb[2])>0.6*Math.min(q.bb[3]-q.bb[2],u.bb[3]-u.bb[2])).map(q=>({q,ara:Math.max(u.bb[0]-q.bb[1],q.bb[0]-u.bb[1])})).filter(x=>x.ara>=0&&x.ara<60).sort((a,b)=>a.ara-b.ara)[0];if(!q)continue;const Q=q.q,b=[Math.min(Q.bb[0],u.bb[0]),Math.max(Q.bb[1],u.bb[1]),Math.min(Q.bb[2],u.bb[2]),Math.max(Q.bb[3],u.bb[3])],sag=u.bb[0]>=Q.bb[1],tx=Q.bt.x+(Q.bt.h||0.3)*0.35*Q.bt.text.length,arada=sag?tx>Q.bb[1]-1&&tx<u.bb[0]+1:tx<Q.bb[0]+1&&tx>u.bb[1]-1,A=[...kl(Q),...kl(u)],otur=!arada&&A.length>=6&&P.some(r=>r!==Q&&pl(r)&&r.bb[1]-r.bb[0]>=b[1]-b[0]-2&&r.bb[3]-r.bb[2]>=b[3]-b[2]-2&&kaymaBul(kl(r),A).n>=A.length*0.8);
   if(arada||otur){Q.bb=b;Q.ents.push(...u.ents);P=P.filter(x=>x!==u);don=true;break}}}
  yz.forEach(t=>{if(t.k==='yok'&&!/^[±+\-]?\s*\d{1,3}[.,]\d{2}$/.test(t.text.trim()))return;const q=P.filter(q=>uz(t,q.bb)<0.01||(q.baslik&&/kesit|gorunus/.test(q.baslik.tur)&&uz(t,q.bb)<6)).sort((a,b)=>(a.bb[1]-a.bb[0])-(b.bb[1]-b.bb[0]))[0];if(q&&!baslikCoz(t.text))q.yz.push(t)});
  if(!P.length)out.uyari.push(`${ad}: duvar ya da arsa çizgisi bulunamadı. Aşağıdan katmanların ne olduğunu seç.`);
  P.sort((a,b)=>Math.abs(a.bb[3]-b.bb[3])>8?b.bb[3]-a.bb[3]:a.bb[0]-b.bb[0]).forEach((q,i)=>out.parca.push(Object.assign(q,{id:ad+'#'+(i+1),dosya:ad})))}
 return out}

/* 2) bir kat planını çöz: dış sınır, alan, duvar gövdeleri, pencereler */
function katCoz(q){const E1=q.ents,al=k=>E1.filter(e=>e.k===k),w=q.bb[1]-q.bb[0]+3,h=q.bb[3]-q.bb[2]+3,RES=Math.max(0.025,Math.sqrt(w*h/5e6)),g=izgara([q.bb[0]-1.5,q.bb[1]+1.5,q.bb[2]-1.5,q.bb[3]+1.5],RES),{NX,NY}=g,N=NX*NY;
 const W=g.yeni(),P=g.yeni(),K=g.yeni(),KO=g.yeni();const uyari=[];
 const kol=[],prd=[];for(const[k,l]of[['kolon',kol],['perde',prd]]){al(k).forEach(e=>{if(e.t==='POLY'&&e.closed&&e.pts.length>=3)l.push(e.pts);else if(e.t==='CIRCLE')l.push(parcalar(e).map(s=>s[0]))});halkalar(al(k).filter(e=>e.t==='LINE'||(e.t==='POLY'&&!e.closed)).flatMap(parcalar)).forEach(p=>l.push(p))}
 const kolon=kol.filter(p=>{const a=Math.abs(polyArea(p));return a>0.02&&a<12}),perde=prd.filter(p=>Math.abs(polyArea(p))>0.02);
 [...kolon,...perde].forEach(p=>g.dolu(KO,p));
 const cz=(M,l)=>l.forEach(e=>parcalar(e).forEach(([a,b])=>g.cizgi(M,a[0],a[1],b[0],b[1])));cz(W,al('duvar'));cz(W,al('perde'));
 // çift çizgi arası dolar (45 cm'ye kadar duvar); tek çizgi bölme 5 cm kalır
 const r=Math.max(1,Math.round(0.225/RES));let D=kapat(W,NX,NY,r);
 cz(P,al('pencere'));const PM=kapat(P,NX,NY,r);
 const kapi=[],kc=al('kapi').flatMap(e=>e.t==='LINE'||e.t==='POLY'?parcalar(e):[]);al('kapi').filter(e=>e.t==='ARC'&&e.r>0.4&&e.r<2.6).forEach(a=>{const f=t=>[a.x+a.r*Math.cos(t*Math.PI/180),a.y+a.r*Math.sin(t*Math.PI/180)];const p0=f(a.a0),p1=f(a.a1);let kn=null;kc.forEach(l=>[0,1].forEach(i=>{if(Math.hypot(l[i][0]-a.x,l[i][1]-a.y)<0.12&&Math.hypot(l[1-i][0]-a.x,l[1-i][1]-a.y)>a.r*0.7)kn=l[1-i]}));
  const duv=p=>{const i=Math.floor((p[0]-g.bb[0])/RES),j=Math.floor((p[1]-g.bb[2])/RES),t=Math.ceil(0.12/RES);let n=0;for(let y=-t;y<=t;y++)for(let x=-t;x<=t;x++)if(D[(j+y)*NX+i+x]||KO[(j+y)*NX+i+x])n++;return n};const kapali=kn?(Math.hypot(kn[0]-p0[0],kn[1]-p0[1])>Math.hypot(kn[0]-p1[0],kn[1]-p1[1])?p0:p1):duv(p0)>=duv(p1)?p0:p1;kapi.push({h:[a.x,a.y],r:a.r,kapali,acik:kapali===p0?p1:p0,e:a});for(let t=-1;t<=1;t++)g.cizgi(K,a.x+t*RES,a.y+t*RES,kapali[0]+t*RES,kapali[1]+t*RES)});
 // dış alan: engeller arasındaki açıklıklar gerektiği kadar kapatılarak dışarıdan doldurulur
 const En=g.yeni();for(let i=0;i<N;i++)En[i]=D[i]||PM[i]||K[i]||KO[i]?1:0;let son=null,dene=[];const icer=b=>{const M=b?genis(En,NX,NY,b):En,dis=new Uint8Array(N),st=[0];dis[0]=1;while(st.length){const c=st.pop(),i=c%NX,j=(c/NX)|0;if(i>0&&!dis[c-1]&&!M[c-1]){dis[c-1]=1;st.push(c-1)}if(i<NX-1&&!dis[c+1]&&!M[c+1]){dis[c+1]=1;st.push(c+1)}if(j>0&&!dis[c-NX]&&!M[c-NX]){dis[c-NX]=1;st.push(c-NX)}if(j<NY-1&&!dis[c+NX]&&!M[c+NX]){dis[c+NX]=1;st.push(c+NX)}}
   let I=g.yeni(),n=0;for(let i=0;i<N;i++)I[i]=dis[i]?0:1;if(b)I=daral(I,NX,NY,b);for(let i=0;i<N;i++){if(En[i])I[i]=1;n+=I[i]}return{I,n,b}};
 for(const m of[0,0.35,0.8,1.3]){const s=icer(Math.round(m/RES));dene.push(s)}const enb=dene[dene.length-1].n;son=dene.find(s=>s.n>=enb*0.93)||dene[dene.length-1];if(son.b>Math.round(0.35/RES))uyari.push('Dış duvarda açıklık vardı, sınır tahminle kapatıldı.');
 // ince uzantıları (balkon çizgisi, saçak) at
 const t2=Math.max(1,Math.round(0.3/RES));let I=genis(daral(son.I,NX,NY,t2),NX,NY,t2);for(let i=0;i<N;i++)I[i]=I[i]&&son.I[i]?1:0;
 const HK=kontur(I,g),dis=HK.filter(p=>polyArea(p)>4).map(p=>kaydir(p,RES/2)).filter(p=>polyArea(p)>0).sort((a,b)=>polyArea(b)-polyArea(a));if(!dis.length)return{hata:'Kapalı bir bina sınırı bulunamadı. Duvar katmanı doğru seçili mi?',uyari};
 const ac=[...kapi.map(k=>[(k.h[0]+k.kapali[0])/2,(k.h[1]+k.kapali[1])/2]),...parcalarOrta(al('pencere'))];for(let i=0;i<dis.length;i++)dis[i]=centikSil(dis[i],ac);
 const alan=dis.reduce((a,p)=>a+polyArea(p),0);
 // duvar gövdeleri (kolon ve perde çıkarılır)
 for(let i=0;i<N;i++)if(KO[i]||PM[i])D[i]=0;const duvar=[];{const i0=Math.max(0,Math.floor((polyBB(dis.flat())[0]-g.bb[0])/RES)),i1=Math.min(NX,Math.ceil((polyBB(dis.flat())[1]-g.bb[0])/RES)+1);
  // dört şerit: duvarlar kat içinde soldan sağa ilerleyebilsin
  for(let s=0;s<4;s++){const a=s?Math.round(i0+(i1-i0)*s/4):0,b=s<3?Math.round(i0+(i1-i0)*(s+1)/4):NX,Q=g.yeni();for(let j=0;j<NY;j++)for(let i=a;i<b;i++)Q[j*NX+i]=D[j*NX+i];const DK=kontur(Q,g),dv=DK.filter(p=>polyArea(p)>0.015).map(p=>{p.delik=[];return p});DK.filter(p=>polyArea(p)<-0.02).forEach(d=>{const u=dv.filter(p=>inPoly(d[0][0]+1e-4,d[0][1]+1e-4,p)||inPoly(polyC(d)[0],polyC(d)[1],p)).sort((a,b)=>polyArea(a)-polyArea(b))[0];if(u)u.delik.push(d)});duvar.push(...dv)}}
 // pencereler: çizgi kümeleri → eksen, boy, kalınlık
 const pencere=[],PG=kontur(genis(PM,NX,NY,1),g,2).filter(p=>polyArea(p)>0.01);PG.forEach(p=>{let en=null;p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!en||L>en.L)en={L,t:Math.atan2(b[1]-a[1],b[0]-a[0])}});const c=Math.cos(en.t),s=Math.sin(en.t),u=p.map(q=>q[0]*c+q[1]*s),v=p.map(q=>-q[0]*s+q[1]*c),u0=Math.min(...u)+RES,u1=Math.max(...u)-RES,v0=Math.min(...v),v1=Math.max(...v),m=(v0+v1)/2;if(u1-u0<0.35||v1-v0>0.8)return;pencere.push({a:[u0*c-m*s,u0*s+m*c],b:[u1*c-m*s,u1*s+m*c]})});
 const cok=k=>{const l=al(k),r2=l.filter(e=>e.t==='POLY'&&e.closed&&e.pts.length>=3).map(e=>e.pts);return[...r2,...halkalar(l.filter(e=>e.t==='LINE'||(e.t==='POLY'&&!e.closed)).flatMap(parcalar))].filter(p=>Math.abs(polyArea(p))>0.05)};
 const balkon=cok('balkon');
 // buildPlan'ın beklediği adlarla katı yeniden yaz
 const ents=[];const pol=(k,l)=>l.forEach(p=>ents.push({t:'POLY',layer:k,closed:true,pts:p}));pol('DUVAR',duvar);pol('KOLON',kolon);pol('PERDE',perde);pol('ASANSOR',cok('asansor'));pol('SAFT',cok('saft'));pol('BACA',cok('baca'));pol('BALKON',balkon);
 al('merdiven').forEach(e=>{if(e.t!=='TEXT')parcalar(e).forEach(([a,b])=>ents.push({t:'LINE',layer:'MERDIVEN',x:a[0],y:a[1],x2:b[0],y2:b[1]}))});
 kapi.forEach(k=>{ents.push(Object.assign({},k.e,{layer:'KAPI'}),{t:'LINE',layer:'KAPI',x:k.h[0],y:k.h[1],x2:k.acik[0],y2:k.acik[1]})});pencere.forEach(p=>ents.push({t:'LINE',layer:'PENCERE',x:p.a[0],y:p.a[1],x2:p.b[0],y2:p.b[1]}));
 al('tefris').forEach(e=>{if(e.t==='CIRCLE'||e.t==='POLY')ents.push(Object.assign({},e,{layer:'TEFRIS'}))});
 q.yz.forEach(t=>{const s=t.text.replace(/\s+/g,' ').trim(),m=s.match(/^([^\d±+]*[A-Za-zÇĞİÖŞÜçğıöşü.)])\s*[-:]?\s*(\d.*)?$/),ad=(m?m[1]:s).trim();if(ad.length>1&&ad.length<40)ents.push({t:'TEXT',layer:'YAZI',x:t.x,y:t.y,h:t.h||0.2,text:ad})});
 return{ents,dis,alan,cevre:dis.reduce((a,p)=>a+cevre(p),0),bb:polyBB(dis.flat()),kolon,perde,pencere,kapi:kapi.length,balkonAlan:balkon.reduce((a,p)=>a+Math.abs(polyArea(p)),0),uyari,duvar}}

/* 2b) kalıp planı: kolon, perde, kiriş, döşeme sınırı. Kiriş çizgileri duvar gibi çözülür, gövdeleri kiriş olur. */
function kalipCoz(q){const y=Object.assign({},q,{ents:q.ents.filter(e=>!/^(duvar|pencere|kapi|balkon|tefris|yok|)$/.test(e.k)).map(e=>e.k==='kiris'||e.k==='doseme'?Object.assign({},e,{k:'duvar'}):e)}),k=katCoz(y);if(k.hata)return Object.assign(k,{hata:'Kalıp planında kapalı bir döşeme sınırı bulunamadı. Kiriş ve döşeme katmanlarını kontrol et.'});
 const orta=l=>l.length?l.sort((a,b)=>a-b)[l.length>>1]:0,H=[],D=[];q.yz.forEach(t=>{const s=t.text.trim();let m;if(m=s.match(/(\d{2,3})\s*[\/x×]\s*(\d{2,3})/i)){if(+m[2]>=30&&+m[2]<=150&&+m[1]<=120&&!/^s|^p/i.test(s))H.push(+m[2]/100)}if(m=s.match(/\b[dh]\s*[=:]\s*(\d{2})\b/i)){if(+m[1]>=10&&+m[1]<=60)D.push(+m[1]/100)}});
 const ks=q.ents.some(e=>e.k==='kiris');return Object.assign(k,{ents:k.ents.filter(e=>!/^(DUVAR|YAZI)$/.test(e.layer)),kiris:ks?k.duvar.filter(p=>polyArea(p)>0.05):[],kirisH:orta(H),dosH:orta(D),pencere:[]})}
/* 2c) görünüş: pencerelerin alt ve üst kotu (kot yazılarına göre) */
function gorunusOku(q){const f=[];q.yz.forEach(t=>{const m=t.text.trim().replace(/\s/g,'').match(KOT);if(m)f.push(t.y-(m[1]==='-'||m[1]==='–'?-1:1)*(+m[2]+ +m[3]/100))});if(f.length<2)return[];f.sort((a,b)=>a-b);const o=f[f.length>>1];if(f.filter(x=>Math.abs(x-o)<0.4).length<f.length*0.6)return[];
 const l=q.ents.filter(e=>e.k==='pencere'&&e.t!=='TEXT'),h=[...l.filter(e=>e.t==='POLY'&&e.closed&&e.pts.length>2).map(e=>e.pts),...halkalar(l.filter(e=>e.t==='LINE'||(e.t==='POLY'&&!e.closed)).slice(0,3000).flatMap(parcalar))];return h.map(p=>polyBB(p)).filter(b=>b[1]-b[0]>0.4&&b[3]-b[2]>0.4&&b[3]-b[2]<4).map(b=>({a:b[2]-o,b:b[3]-o}))}
const KOT=/^([±+\-–]?)(\d{1,3})[.,](\d{2})$/;
/* 3) kesitten kotlar: ±0,00 / +3,00 / –4,50 yazıları → kat yükseklikleri */
function kotOku(q){const k=new Set();q.yz.forEach(t=>{const m=t.text.trim().replace(/\s/g,'').match(KOT);if(m)k.add((m[1]==='-'||m[1]==='–'?-1:1)*(+m[2]+ +m[3]/100))});const l=[...k].sort((a,b)=>a-b);if(l.length<3||!l.includes(0))return null;
 const ust=[0],alt=[0];l.filter(x=>x>0).forEach(x=>{if(x-ust[ust.length-1]>=2.3)ust.push(x)});l.filter(x=>x<0).reverse().forEach(x=>{if(alt[alt.length-1]-x>=1.6)alt.push(x)});const f=a=>a.slice(1).map((x,i)=>Math.round(Math.abs(x-a[i])*100)/100).filter(x=>x<=8);return{ust:f(ust),alt:f(alt)}}

/* 4) vaziyet: arsa sınırı ve binanın oturduğu yer */
function vaziyetOku(q,taban){const hal=k=>{const l=q.ents.filter(e=>k(e)&&e.t!=='TEXT');return[...l.filter(e=>e.t==='POLY'&&e.closed&&e.pts.length>2).map(e=>e.pts),...halkalar(l.filter(e=>e.t==='LINE'||(e.t==='POLY'&&!e.closed)).flatMap(parcalar),0.1)].map(p=>polyArea(p)<0?p.slice().reverse():p)};
 let P=hal(e=>e.k==='parsel').sort((a,b)=>polyArea(b)-polyArea(a)),kesin=true;if(!P.length){P=hal(()=>true).sort((a,b)=>polyArea(b)-polyArea(a));kesin=false}const arsa=P[0];if(!arsa||polyArea(arsa)<30)return null;const o={arsa,alan:polyArea(arsa),kesin,yer:{}};
 const aday=hal(e=>e.k!=='parsel'&&e.k!=='yok').filter(p=>p!==arsa&&polyArea(p)>15),dolu=new Set();
 (taban||[]).forEach(({blok,dis,alan})=>{let en=null;const a=dis[0],ea=uzunYon(a),ca=agirlik(a);aday.forEach((c,ci)=>{if(dolu.has(ci)||Math.abs(polyArea(c)/alan-1)>0.2)return;const ec=uzunYon(c),cc=agirlik(c);for(let k=0;k<4;k++){const t=ec-ea+k*Math.PI/2,co=Math.cos(t),si=Math.sin(t),D=p=>[cc[0]+(p[0]-ca[0])*co-(p[1]-ca[1])*si,cc[1]+(p[0]-ca[0])*si+(p[1]-ca[1])*co],b=a.map(D),bb=polyBB([...b,...c]);let i=0,u=0;for(let y=0;y<50;y++)for(let x=0;x<50;x++){const px=bb[0]+(bb[1]-bb[0])*(x+.5)/50,py=bb[2]+(bb[3]-bb[2])*(y+.5)/50,A=inPoly(px,py,b),B=inPoly(px,py,c);if(A&&B)i++;if(A||B)u++}const s=i/u-(k?0.001:0);if(!en||s>en.s)en={s,t,ci,o:D([0,0])}}});if(en&&en.s>0.8){dolu.add(en.ci);o.yer[blok]={aci:en.t*180/Math.PI,x:en.o[0],y:en.o[1],uyum:en.s}}});
 return o}
/* vaziyetin birimi yanlışsa bina oturumu tutmaz: öteki birimler denenir */
function vaziyetBirim(q,taban,sabit){let v=vaziyetOku(q,taban);if(sabit||(v&&Object.keys(v.yer).length))return v;for(const s of[0.01,0.1,10,100,0.001,1000]){const f=p=>[p[0]*s,p[1]*s],w=vaziyetOku(Object.assign({},q,{ents:q.ents.filter(e=>e.t!=='TEXT').map(e=>{const o=Object.assign({},e);for(const k of['x','y','x2','y2','r'])if(typeof o[k]==='number')o[k]*=s;if(o.pts)o.pts=o.pts.map(f);return o})}),taban);if(w&&Object.keys(w.yer).length)return Object.assign(w,{olcek:s})}return v}
const uzunYon=p=>{let m=0,t=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>m){m=L;t=Math.atan2(b[1]-a[1],b[0]-a[0])}});return t};

/* 5) katları üst üste oturt: kolonlar (yoksa sınır kutusu) çakışacak kayma */
function kaymaBul(A,B){const oy=new Map();let en={n:0,x:0,y:0};A.slice(0,150).forEach(a=>B.slice(0,150).forEach(b=>{const dx=a[0]-b[0],dy=a[1]-b[1],n=Math.round(dx/0.1)+','+Math.round(dy/0.1),o=oy.get(n)||{n:0,x:0,y:0};o.n++;o.x+=dx;o.y+=dy;oy.set(n,o);if(o.n>en.n)en=o}));const x=en.x/en.n,y=en.y/en.n;return{n:en.n,x,y,belirsiz:[...oy.values()].some(o=>o.n>=en.n*0.9&&Math.hypot(o.x/o.n-x,o.y/o.n-y)>1)}}
function hizala(ref,k){const m=(l)=>l.map(p=>polyC(p)),A=[...m(ref.kolon),...m(ref.perde)],B=[...m(k.kolon),...m(k.perde)];if(A.length>=3&&B.length>=3){const en=kaymaBul(A,B);if(en.n>=Math.max(3,Math.min(A.length,B.length)*0.4))return{x:en.x,y:en.y,nasil:'kolon',belirsiz:en.belirsiz}}
 const a=ref.bb,b=k.bb;if(Math.abs((a[1]-a[0])-(b[1]-b[0]))<0.4)return{x:a[0]-b[0],y:Math.abs((a[3]-a[2])-(b[3]-b[2]))<0.4||true?a[2]-b[2]:0,nasil:'sınır'};return{x:(a[0]+a[1]-b[0]-b[1])/2,y:(a[2]+a[3]-b[2]-b[3])/2,nasil:'orta'}}
