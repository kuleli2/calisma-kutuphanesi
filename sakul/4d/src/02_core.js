/* ===== 02 ÇEKİRDEK: renderer, dokular, malzemeler, gökyüzü, geometri yardımcıları ===== */
const cv=$('#cv'),box3=$('#stage3d');
const R=(()=>{try{return new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true})}catch(e){$('#load').textContent='Bu tarayıcı 3B görüntü açamıyor. Başka bir tarayıcı veya cihaz dene.';throw e}})();
/* Kalite: hafif = tefriş ve kat tesisatı kurulmaz, gölge yalnız model değişince yenilenir */
const KALITE={hafif:{pr:1.25,golge:1024,ic:false},normal:{pr:2,golge:4096,ic:true},yuksek:{pr:3,golge:8192,ic:true}};
let KAL=CAPTURE?'normal':'';if(!KAL){try{KAL=localStorage.getItem('sakul-4d-kalite')}catch(e){}if(!Object.prototype.hasOwnProperty.call(KALITE,KAL))KAL=matchMedia('(pointer:coarse)').matches||innerWidth<760||(navigator.deviceMemory||8)<4?'hafif':'normal'}
const kalPR=()=>Math.min(KAL==='yuksek'?devicePixelRatio*1.5:devicePixelRatio,KALITE[KAL].pr);
R.setPixelRatio(kalPR());R.localClippingEnabled=true;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=0.9;R.physicallyCorrectLights=false;
const S=new THREE.Scene();
const C=new THREE.PerspectiveCamera(40,16/9,0.1,2400);
const O=new THREE.OrbitControls(C,cv);O.enableDamping=!CAPTURE;O.dampingFactor=0.08;O.maxPolarAngle=Math.PI*0.497;O.minDistance=0.6;O.maxDistance=700;O.screenSpacePanning=true;
let SEED=20270301;const rnd=()=>{SEED=(SEED*1664525+1013904223)>>>0;return SEED/4294967296};
const hsh=(i,j)=>{let h=(i*374761393+j*668265263)>>>0;h=(h^(h>>>13))*1274126177>>>0;return (h>>>0)/4294967296};

/* --- dokular: tamamı tuval üzerinde üretilir (dış dosya yok) --- */
const TXS=1024;
function cnv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,rep=1,color=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=R.capabilities.getMaxAnisotropy();if(color)t.encoding=THREE.sRGBEncoding;t.userData={src:c};return t}
function speck(g,w,h,n,cols,a=0.08,sz=2){for(let i=0;i<n;i++){g.fillStyle=cols[(rnd()*cols.length)|0];g.globalAlpha=a*rnd();const s=sz*(0.5+rnd());g.fillRect(rnd()*w,rnd()*h,s,s)}g.globalAlpha=1}
function noiseFill(g,w,h,base,cols,n=60000,a=0.12,sz=2){g.fillStyle=base;g.fillRect(0,0,w,h);speck(g,w,h,n,cols,a,sz)}
const hexMix=(a,b,t)=>{const A=new THREE.Color(a),B=new THREE.Color(b);return '#'+A.lerp(B,t).getHexString()};
const TX={};
const T=(k,f)=>TX[k]||(TX[k]=f());
// beton: kalıp izi ve tij delikleri (2,4 × 2,4 m)
T('concrete',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#bfc1bf',['#8e918f','#d9dad6','#a7aaa7','#ecebe6'],120000,0.25,2);
 for(let i=0;i<40;i++){g.fillStyle=`rgba(${100+rnd()*40|0},${100+rnd()*40|0},${100+rnd()*40|0},.05)`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,40+rnd()*120,20+rnd()*60,rnd()*3,0,7);g.fill()}
 g.strokeStyle='rgba(70,72,70,.3)';g.lineWidth=3;g.strokeRect(2,2,w-4,h/2-4);g.strokeRect(2,h/2+2,w-4,h/2-4);
 g.fillStyle='rgba(60,60,60,.5)';[[.25,.25],[.75,.25],[.25,.75],[.75,.75]].forEach(([x,y])=>{g.beginPath();g.arc(x*w,y*h,7,0,7);g.fill()})})));
T('slab',()=>tex(cnv(512,512,(g,w,h)=>noiseFill(g,w,h,'#c4c5c1',['#9a9c99','#e2e2de','#b3b5b2'],30000,0.3,2))));
T('ply',()=>tex(cnv(512,1024,(g,w,h)=>{g.fillStyle='#b9693a';g.fillRect(0,0,w,h);for(let i=0;i<220;i++){g.strokeStyle=`rgba(${120+rnd()*60|0},${60+rnd()*30|0},30,.25)`;g.beginPath();const y=rnd()*h;g.moveTo(0,y);g.bezierCurveTo(w/3,y+rnd()*14,2*w/3,y-rnd()*14,w,y+rnd()*8);g.stroke()}g.strokeStyle='rgba(40,20,10,.5)';g.lineWidth=5;g.strokeRect(2,2,w-4,h-4)})));
T('asphalt',()=>tex(cnv(TXS,TXS,(g,w,h)=>noiseFill(g,w,h,'#3b3e40',['#202224','#5a5e60','#71757a','#2c2f31'],200000,0.5,2))));
T('grass',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#55703c',['#3f5a2c','#6f8a4a','#7f9a55','#4a6635','#8a8f4e','#2f4a22'],260000,0.55,2);
 for(let i=0;i<9000;i++){g.strokeStyle=['#6b8a42','#4d6a30','#86a052'][i%3];g.globalAlpha=0.35;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*4-2,y-4-rnd()*6);g.stroke()}g.globalAlpha=1})));
T('gravel',()=>tex(cnv(TXS,TXS,(g,w,h)=>noiseFill(g,w,h,'#8c8578',['#5f5a52','#aaa395','#c4bdae','#736d62'],160000,0.7,3))));
T('soilDark',()=>tex(cnv(512,512,(g,w,h)=>noiseFill(g,w,h,'#5b4a38',['#3e3226','#77624b','#2e261d'],40000,0.5,3))));
// kilit parke (balıksırtı), granit, mermer
T('paver',()=>tex(cnv(TXS,TXS,(g,w,h)=>{g.fillStyle='#8f877b';g.fillRect(0,0,w,h);const u=w/16;for(let y=-2;y<18;y++)for(let x=-2;x<18;x++){const c=`hsl(${28+rnd()*10},${8+rnd()*10}%,${52+rnd()*14}%)`;g.fillStyle=c;
  if((x+y)%2===0)g.fillRect(x*u+2,y*u+2,2*u-4,u-4);else g.fillRect(x*u+2,y*u+2,u-4,2*u-4)}speck(g,w,h,40000,['#6e675d','#b3aa9b'],0.25,2)})));
T('granite',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#9a9a98',['#4c4c4c','#d8d8d4','#777775','#b9b3a8','#2d2d2d'],300000,0.6,2);g.strokeStyle='rgba(40,40,40,.55)';g.lineWidth=3;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*h/4);g.lineTo(w,i*h/4);g.stroke();g.beginPath();g.moveTo(i*w/2,0);g.lineTo(i*w/2,h);g.stroke()}})));
function marbleCanvas(base,vein,n=40){return cnv(TXS,TXS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);speck(g,w,h,40000,['#ffffff','#d9d6cf'],0.15,3);
 for(let i=0;i<n;i++){g.strokeStyle=vein;g.globalAlpha=0.05+rnd()*0.22;g.lineWidth=0.5+rnd()*2.5;g.beginPath();let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=rnd()*160-40;y+=rnd()*160-80;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1})}
// meşe parke: 2200 × 209 mm tahtalar; doku 2,2 × 2,09 m kaplar
function oakCanvas(tone='#b88a57'){return cnv(TXS,TXS,(g,w,h)=>{const rows=10,ph=h/rows;for(let r=0;r<rows;r++){let x=-(rnd()*w);while(x<w){const L=w*(0.6+rnd()*0.4);const base=hexMix(tone,rnd()<0.5?'#8a5f37':'#d2a774',rnd()*0.35);
  g.fillStyle=base;g.fillRect(x,r*ph,L,ph);for(let k=0;k<26;k++){g.strokeStyle=`rgba(80,50,25,${0.05+rnd()*0.12})`;g.lineWidth=0.6+rnd();const y=r*ph+rnd()*ph;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+L/3,y+rnd()*5-2.5,x+2*L/3,y+rnd()*5-2.5,x+L,y+rnd()*3-1.5);g.stroke()}
  if(rnd()<0.3){g.fillStyle='rgba(70,40,20,.35)';g.beginPath();g.ellipse(x+rnd()*L,r*ph+ph/2,4+rnd()*6,2+rnd()*3,0,0,7);g.fill()}
  g.fillStyle='rgba(50,30,15,.55)';g.fillRect(x,r*ph,1.5,ph);x+=L}g.fillStyle='rgba(50,30,15,.5)';g.fillRect(0,r*ph,w,1.5)}})}
// porselen karo: renk, karo ölçüsü (m), derz rengi; doku 2,4 m kaplar
function tileCanvas(col,tw,th,joint='#bdb7ab',marble=false,cover=2.4){return cnv(TXS,TXS,(g,w,h)=>{const nx=Math.max(1,Math.round(cover/tw)),ny=Math.max(1,Math.round(cover/th)),cw=w/nx,ch=h/ny;
 g.fillStyle=joint;g.fillRect(0,0,w,h);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=i*cw,y=j*ch;g.fillStyle=hexMix(col,rnd()<0.5?'#ffffff':'#000000',rnd()*0.05);g.fillRect(x+1.5,y+1.5,cw-3,ch-3);
  if(marble){g.save();g.beginPath();g.rect(x+1.5,y+1.5,cw-3,ch-3);g.clip();for(let v=0;v<6;v++){g.strokeStyle='#8a8580';g.globalAlpha=0.08+rnd()*0.15;g.lineWidth=0.6+rnd()*1.6;g.beginPath();let px=x+rnd()*cw,py=y;g.moveTo(px,py);for(let k=0;k<6;k++){px+=rnd()*cw/3-cw/6;py+=ch/6;g.lineTo(px,py)}g.stroke()}g.restore();g.globalAlpha=1}
  else{g.globalAlpha=0.06;speck(g,cw,ch,0,[]);for(let k=0;k<400;k++){g.fillStyle=rnd()<0.5?'#fff':'#000';g.fillRect(x+rnd()*cw,y+rnd()*ch,1.5,1.5)}g.globalAlpha=1}}})}
T('gazbeton',()=>tex(cnv(TXS,TXS,(g,w,h)=>{g.fillStyle='#d9d6cf';g.fillRect(0,0,w,h);const bw=w/4,bh=h/9.6;for(let r=0;r<10;r++){const off=(r%2)*bw/2;for(let i=-1;i<5;i++){g.fillStyle=hexMix('#e6e3dc','#cfcac0',rnd()*0.6);g.fillRect(i*bw+off+1.5,r*bh+1.5,bw-3,bh-3)}}
 speck(g,w,h,60000,['#bcb7ad','#f3f1ec','#a9a49a'],0.25,2)})));
T('plaster',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#cfc9bc',['#bdb6a6','#ded9cd','#b0a998'],160000,0.3,3);for(let i=0;i<60;i++){g.fillStyle='rgba(255,255,255,.04)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,60+rnd()*120,30+rnd()*60,rnd()*3,0,7);g.fill()}})));
T('paint',()=>tex(cnv(512,512,(g,w,h)=>noiseFill(g,w,h,'#f1eee8',['#e7e3db','#f8f6f1'],20000,0.25,2))));
T('gypsum',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#e9e7e2',['#d7d4cc','#f6f5f1'],40000,0.2,2);g.strokeStyle='rgba(150,145,135,.5)';g.lineWidth=2;for(let x=0;x<=w;x+=w/2){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}g.fillStyle='rgba(120,115,110,.35)';for(let y=20;y<h;y+=h/8)for(let x=10;x<w;x+=w/2-20)g.fillRect(x,y,3,3)})));
T('screed',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#a7a39b',['#8f8b84','#bdb9b0','#9b978f'],200000,0.4,2);for(let i=0;i<30;i++){g.strokeStyle='rgba(120,116,108,.25)';g.lineWidth=1;g.beginPath();g.arc(rnd()*w,rnd()*h,80+rnd()*200,0,1+rnd()*3);g.stroke()}})));
T('carpet',()=>tex(cnv(TXS,TXS,(g,w,h)=>{const n=8,c=w/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){g.fillStyle=hexMix('#5a5f66','#6b7078',rnd()*0.6);g.fillRect(i*c,j*c,c,c);g.save();g.translate(i*c,j*c);for(let k=0;k<1400;k++){g.fillStyle=rnd()<0.5?'rgba(255,255,255,.08)':'rgba(0,0,0,.12)';g.fillRect(rnd()*c,rnd()*c,2,(i+j)%2?2:5)}g.restore()}})));
T('epoxy',()=>tex(cnv(TXS,TXS,(g,w,h)=>{noiseFill(g,w,h,'#8b9488',['#7a8377','#9aa397','#6d756a'],80000,0.25,2);g.fillStyle='#e6c229';for(let x=0;x<w;x+=w/2.5)g.fillRect(x,0,8,h*0.45)})));
T('rebar',()=>tex(cnv(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#7b4a2a';g.lineWidth=7;for(let i=0;i<=w;i+=48){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}}),1));
T('lattice',()=>tex(cnv(128,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#e8b00e';g.lineWidth=8;g.strokeRect(4,0,w-8,h);g.lineWidth=5;for(let y=0;y<h;y+=128){g.beginPath();g.moveTo(4,y);g.lineTo(w-4,y+128);g.moveTo(4,y);g.lineTo(w-4,y);g.stroke()}}),1));
T('screen',()=>tex(cnv(256,256,(g,w,h)=>{g.fillStyle='#e3b512';g.fillRect(0,0,w,h);for(let y=6;y<h;y+=14)for(let x=6;x<w;x+=14)g.clearRect(x,y,7,7);g.fillStyle='#d8aa0c';for(let x=0;x<w;x+=128)g.fillRect(x,0,6,h);g.fillRect(0,0,w,10);g.fillRect(0,h-10,w,10)})));
T('membrane',()=>tex(cnv(256,256,(g,w,h)=>{g.fillStyle='#242628';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.08)';for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}})));
T('win',()=>tex(cnv(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<6;i++){const x=i*w/6;const lit=rnd()<0.7;g.fillStyle=lit?`hsl(${34+rnd()*10},${70+rnd()*20}%,${55+rnd()*20}%)`:'#050608';g.fillRect(x+4,8,w/6-8,h-16)}})));
T('grp',()=>tex(cnv(512,512,(g,w,h)=>{g.fillStyle='#7d93a3';g.fillRect(0,0,w,h);g.strokeStyle='#5d7384';g.lineWidth=6;for(let i=0;i<=w;i+=w/4){g.strokeRect(i+3,3,w/4-6,h-6)}for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(i*w/4+w/8,j*h/4+h/8,w/14,0,7);g.fill()}})));
const soilTex=base=>tex(cnv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);speck(g,w,h,30000,['#000','#fff','#5a4a38'],0.12,3);g.strokeStyle='rgba(0,0,0,.12)';for(let y=0;y<h;y+=18+rnd()*20){g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=32)g.lineTo(x,y+rnd()*6-3);g.stroke()}}));
// kabartma haritası: renkli dokudan gri tonlu sürüm
function bumpOf(t){const c=t.userData.src;const b=new THREE.CanvasTexture(c);b.wrapS=b.wrapT=THREE.RepeatWrapping;b.repeat.copy(t.repeat);return b}

/* --- malzemeler --- */
const mats=[];
function SM(o){const ctx=!!o.ctx;delete o.ctx;const m=new THREE.MeshStandardMaterial(Object.assign({roughness:0.85,metalness:0},o));m.userData.ctx=ctx;m.userData.env=o.env;mats.push(m);return m}
const MT={
 conc:SM({map:TX.concrete,roughness:0.9}),concD:SM({map:TX.concrete,color:'#b9bcbd',roughness:0.92}),slab:SM({map:TX.slab,roughness:0.9}),ply:SM({map:TX.ply,roughness:0.75}),
 asphalt:SM({map:TX.asphalt,roughness:0.95,ctx:true}),grass:SM({map:TX.grass,roughness:1}),gravel:SM({map:TX.gravel,roughness:1}),paver:SM({map:TX.paver,roughness:0.88}),granite:SM({map:TX.granite,roughness:0.6}),
 memb:SM({map:TX.membrane,roughness:0.6}),rebar:SM({map:TX.rebar,transparent:true,alphaTest:0.5,side:THREE.DoubleSide,roughness:0.6,metalness:0.4}),
 steelY:SM({color:'#e8b00e',roughness:0.5,metalness:0.3}),lattice:SM({map:TX.lattice,transparent:true,alphaTest:0.5,side:THREE.DoubleSide,roughness:0.5,metalness:0.3}),
 steel:SM({color:'#8a9096',roughness:0.4,metalness:0.7}),dark:SM({color:'#2a2d30',roughness:0.7}),orange:SM({color:'#e2731c',roughness:0.55,metalness:0.1}),blue:SM({color:'#2f6fb1',roughness:0.5}),
 white:SM({color:'#eeeeea',roughness:0.6}),ceramic:SM({color:'#f7f7f4',roughness:0.15,metalness:0.0}),chrome:SM({color:'#d9dde0',roughness:0.12,metalness:1}),
 glass:SM({color:'#4f7287',roughness:0.05,metalness:0.9,transparent:true,opacity:0.82,env:1.1}),glassShop:SM({color:'#9ec3d6',roughness:0.04,metalness:0.6,transparent:true,opacity:0.42,env:1.0}),
 glassClear:SM({color:'#cfe3ea',roughness:0.02,metalness:0.2,transparent:true,opacity:0.22,env:1.0}),
 spandrel:SM({color:'#3a434b',roughness:0.35,metalness:0.6}),alu:SM({color:'#b9bec3',roughness:0.32,metalness:0.85,env:1}),rail:SM({color:'#b8d8e8',roughness:0.05,metalness:0.2,transparent:true,opacity:0.35}),
 screen:SM({map:TX.screen,roughness:0.7,side:THREE.DoubleSide,transparent:true,alphaTest:0.4}),cont:SM({color:'#e5e0d2',roughness:0.6}),
 trunk:SM({color:'#5a432e',roughness:1}),jg:SM({color:'#e5dfd0',roughness:0.95}),pile:SM({map:TX.concrete,color:'#d7d9d8',roughness:0.9}),anchor:SM({color:'#c98d16',roughness:0.4,metalness:0.6}),
 water:SM({color:'#3f86bf',roughness:0.15,metalness:0.1,transparent:true,opacity:0.55}),pv:SM({color:'#1c2c4a',roughness:0.18,metalness:0.6,env:1}),tank:SM({map:TX.grp,roughness:0.5}),
 vest:SM({color:'#ff7b1a',roughness:0.8}),helmet:SM({color:'#f4f4f0',roughness:0.5}),hoard:SM({color:'#1f5d4a',roughness:0.7}),
 gazbeton:SM({map:TX.gazbeton,roughness:0.95}),plaster:SM({map:TX.plaster,roughness:0.95}),gypsum:SM({map:TX.gypsum,roughness:0.9}),screed:SM({map:TX.screed,roughness:0.95}),
 ceiling:SM({map:TX.paint,color:'#fbfaf7',roughness:0.92}),soilDark:SM({map:TX.soilDark,roughness:1}),
 wood:SM({map:tex(oakCanvas('#9c7650'),1/1.6),roughness:0.5}),fabric:SM({color:'#7c8288',roughness:0.95}),fabric2:SM({color:'#b7a58c',roughness:0.95}),cabinet:SM({color:'#ece9e2',roughness:0.35}),
 counter:SM({map:TX.granite,color:'#4a4a4a',roughness:0.25,metalness:0.1}),doorW:SM({color:'#f1efe9',roughness:0.4}),doorS:SM({color:'#4b4f53',roughness:0.45,metalness:0.4}),doorF:SM({color:'#8b2f28',roughness:0.45,metalness:0.3}),
 red:SM({color:'#c23a2e',roughness:0.45,metalness:0.2}),fixture:new THREE.MeshBasicMaterial({color:'#fff7e6',toneMapped:false}),lightOn:new THREE.MeshBasicMaterial({map:TX.win,toneMapped:false}),
 lampOn:new THREE.MeshBasicMaterial({color:'#ffd9a0',toneMapped:false}),HL:SM({color:'#f2b705',roughness:0.6,emissive:'#5a4300'}),ghost:SM({color:'#cfd6dc',roughness:0.8,transparent:true,opacity:0.12,depthWrite:false})
};
[MT.fixture,MT.lightOn,MT.lampOn].forEach(m=>{m.userData={};mats.push(m)});
MT.plaster.bumpMap=bumpOf(TX.plaster);MT.plaster.bumpScale=0.015;MT.gazbeton.bumpMap=bumpOf(TX.gazbeton);MT.gazbeton.bumpScale=0.02;MT.paver.bumpMap=bumpOf(TX.paver);MT.paver.bumpScale=0.03;MT.conc.bumpMap=bumpOf(TX.concrete);MT.conc.bumpScale=0.01;

/* mahal listesindeki teknik tanımdan malzeme üretir (renk ve doku tanımdaki kelimelerden okunur) */
const FIN={};
function colorWord(t){t=norm(t);const W=[['bone','#d8ccb8'],['kemik','#d6cbb8'],['cold grey','#8f9396'],['grey','#8d9092'],['gri','#8a8d8f'],['antrasit','#3e4144'],['siyah','#222'],['beyaz','#eeebe5'],['white','#eeebe5'],
 ['soil','#6f6253'],['bej','#cdbb9c'],['krem','#e3d7bf'],['metallo','#b6aea2'],['marmo','#d9d4cc'],['kahve','#6b4a32'],['yesil','#62735a'],['mavi','#5a6f86']];for(const[k,c]of W)if(t.includes(k))return c;return null}
/* mahal listesi yoksa kullanılan genel malzemeler (varsayım) */
const GENEL_FIN={'D-01':['meşe laminat parke','#a27c54'],'D-02':['porselen karo 60×60','#b5aea2'],'D-03':['seramik karo 30×30','#9aa0a3'],'D-04':['mat porselen karo 60×60','#97928a'],'D-05':['granit','#a9a49c'],'D-06':['epoksi',''],'D-08':['perdahlı şap',''],'D-09':['granit',''],'D-10':['hijyenik PVC','#7f9793'],'DV-11a':['seramik karo 30×60','#cfd3d2'],'DV-12':['boya','#d9d3c6']};
function finishMat(code,def){if(!def&&PRJ&&PRJ.uretilen&&GENEL_FIN[code])def={tanim:GENEL_FIN[code][0],renk:GENEL_FIN[code][1]||null};if(!code||code==='–')return null;if(FIN[code])return FIN[code];const t=norm(def?(def.tanim+' '+(def.urun||'')):code);let m;const col=def&&def.renk||colorWord(t);
 const sz=(def&&def.tanim||'').match(/(\d{2,3})\s*[×x]\s*(\d{2,3})/);const tw=sz?+sz[1]/100:0.6,th=sz?+sz[2]/100:0.6;
 if(/parke|mese|laminat|ahsap/.test(t))m=SM({map:tex(oakCanvas(col||'#b88a57'),1/2.2),roughness:0.55});
 else if(/hali|carpet/.test(t))m=SM({map:tex(TX.carpet.userData.src,1/4),roughness:1});
 else if(/epoksi|epoxy|trafik/.test(t)){m=SM({map:TX.epoxy,roughness:0.35})}
 else if(/mermer|marble/.test(t)){const c=marbleCanvas(col||'#eeeae2','#8f8a84');m=SM({map:tex(c,1/2),roughness:0.12,env:0.9})}
 else if(/granit/.test(t))m=SM({map:TX.granite,roughness:0.55});
 else if(/porselen|seramik|karo|fayans/.test(t)){const isM=/marm|mermer|marble/.test(t);m=SM({map:tex(tileCanvas(col||'#d8d3ca',tw,th,'#b9b3a6',isM),1/2.4),roughness:/mat/.test(t)?0.5:0.18,env:0.7});m.bumpMap=bumpOf(m.map);m.bumpScale=0.01}
 else if(/perdahli|sap/.test(t))m=SM({map:TX.screed,roughness:0.8});
 else if(/boya|saten|silinebilir/.test(t))m=SM({map:TX.paint,color:col||'#f2efe9',roughness:0.9});
 else if(/beton|brut/.test(t))m=SM({map:TX.concrete,roughness:0.9});
 else m=SM({color:col||'#cfcac0',roughness:0.7});
 m.userData.code=code;FIN[code]=m;return m}
const soilM=[];

/* --- gökyüzü, güneş, ortam --- */
const pm=new THREE.PMREMGenerator(R);
const sun=new THREE.DirectionalLight('#fff4e2',3);sun.castShadow=true;
function golgeAyar(){const n=Math.min(KALITE[KAL].golge,R.capabilities.maxTextureSize);sun.shadow.mapSize.set(n,n);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}R.shadowMap.autoUpdate=KAL!=='hafif';R.shadowMap.needsUpdate=true}
golgeAyar();
Object.assign(sun.shadow.camera,{left:-130,right:130,top:130,bottom:-130,near:5,far:700});sun.shadow.bias=-0.0003;sun.shadow.normalBias=0.025;S.add(sun,sun.target);
const hemi=new THREE.HemisphereLight('#cfe3f3','#6a5a48',0.4);S.add(hemi);
let envRT=null,NIGHT=false;
function skyTex(el,az){const day=clamp((el+0.1)/0.5),dusk=clamp(1-Math.abs(el-0.05)/0.25);
 const top=hexMix('#0b1430',hexMix('#3e78c0','#5d7fa6',dusk),day),mid=hexMix('#1a2240',hexMix('#8fbbe0','#d28a6a',dusk),day),hor=hexMix('#2a2c3a',hexMix('#dbe7ee','#f2b27c',dusk),day);
 return cnv(2048,1024,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h/2);gr.addColorStop(0,top);gr.addColorStop(0.72,mid);gr.addColorStop(1,hor);g.fillStyle=gr;g.fillRect(0,0,w,h/2);
  const lg=g.createLinearGradient(0,h/2,0,h);lg.addColorStop(0,hor);lg.addColorStop(0.08,hexMix('#1e1f22',hexMix('#9aa894','#a59a86',dusk),day));lg.addColorStop(1,hexMix('#141414','#5d6a52',day));g.fillStyle=lg;g.fillRect(0,h/2,w,h/2);
  const px=((0.25+az/(2*Math.PI))%1)*w,py=(0.5-el/Math.PI)*h;if(el>-0.05){const rg=g.createRadialGradient(px,py,2,px,py,260);rg.addColorStop(0,'rgba(255,250,235,1)');rg.addColorStop(0.06,'rgba(255,240,210,.85)');rg.addColorStop(1,'rgba(255,230,200,0)');g.fillStyle=rg;g.fillRect(0,0,w,h/2+30)}
  if(day<0.4){for(let i=0;i<900;i++){g.fillStyle=`rgba(255,255,255,${(0.4-day)*rnd()})`;g.fillRect(rnd()*w,rnd()*h*0.45,1.2,1.2)}}
  for(let i=0;i<34;i++){const cx=rnd()*w,cy=h*0.1+rnd()*h*0.32,r=40+rnd()*110;const cg=g.createRadialGradient(cx,cy,0,cx,cy,r);cg.addColorStop(0,`rgba(255,255,255,${(0.12+rnd()*0.22)*(0.3+day*0.7)})`);cg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=cg;g.beginPath();g.ellipse(cx,cy,r*1.9,r*0.5,0,0,7);g.fill()}})}
let SUN={el:0.8,az:3.6},lastSky='';const hor0=el=>{const day=clamp((el+0.1)/0.5),dusk=clamp(1-Math.abs(el-0.05)/0.25);return hexMix('#2a2c3a',hexMix('#dbe7ee','#f2b27c',dusk),day)};
function setSun(el,az,force){R.shadowMap.needsUpdate=true;SUN={el,az};const key=(el*20|0)+'_'+(az*10|0);const CEN=SITEC||new THREE.Vector3();
 const d=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
 sun.position.copy(CEN).addScaledVector(d,320);sun.target.position.copy(CEN);
 const day=clamp((el+0.05)/0.35);NIGHT=el<0.02;
 sun.intensity=NIGHT?0.12:2.2+1.3*day;sun.color.set(NIGHT?'#8fa6d8':hexMix('#ff9a55','#fff2df',clamp(el/0.5)));hemi.intensity=NIGHT?0.32:0.08+0.34*day;hemi.color.set(NIGHT?'#4a5a86':'#cfe3f3');hemi.groundColor.set(NIGHT?'#2a2622':'#6a5a48');
 if(NIGHT)sun.position.copy(CEN).add(new THREE.Vector3(-120,260,90));R.toneMappingExposure=NIGHT?1.55:0.82+0.12*(1-day);MT.glass.opacity=NIGHT?0.55:0.82;
 if(force||key!==lastSky){lastSky=key;const c=skyTex(el,az);const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;
  if(S.background&&S.background.dispose)S.background.dispose();S.background=t;if(envRT)envRT.dispose();envRT=pm.fromEquirectangular(t);S.environment=envRT.texture;
  S.fog=new THREE.Fog(NIGHT?'#141822':hor0(el),380,1350);
  const env=NIGHT?0.15:0.35+0.25*day;mats.forEach(m=>{if(m.isMeshStandardMaterial)m.envMapIntensity=(m.userData.env||env)})}
 MT.lightOn.color.setScalar(NIGHT?1:0);MT.lampOn.color.set(NIGHT?'#ffd9a0':'#9a9a96');MT.fixture.color.set(NIGHT?'#fff7e6':'#dcdcd8')}
const pozlama=()=>(NIGHT?1.55:0.82+0.12*(1-clamp((SUN.el+0.05)/0.35)))*(FLOORSEL&&!NIGHT?0.6:1);// kat seçiliyken tavansız iç mekân güneşte patlamasın
let SITEC=null;

/* --- geometri yardımcıları --- */
function boxG(w,h,d,s){const g=new THREE.BoxGeometry(w,h,d);if(s){const uv=g.attributes.uv;for(let i=0;i<24;i++){let a,b;if(i<8){a=d;b=h}else if(i<16){a=w;b=d}else{a=w;b=h}uv.setXY(i,uv.getX(i)*a/s,uv.getY(i)*b/s)}}return g}
// birçok parçayı tek geometride birleştirir
function MB(){const P=[],N=[],U=[],I=[];let n=0;return{
 box(x0,x1,y0,y1,z0,z1,s=2.4){if(x1<x0)[x0,x1]=[x1,x0];if(z1<z0)[z0,z1]=[z1,z0];if(y1<y0)[y0,y1]=[y1,y0];const g=boxG(x1-x0||0.001,y1-y0||0.001,z1-z0||0.001,s);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);this.add(g)},
 add(g,M){const ters=!!M&&M.determinant()<0;if(M)g.applyMatrix4(M);const i0=I.length;const p=g.attributes.position,no=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(no.getX(i),no.getY(i),no.getZ(i));U.push(uv?uv.getX(i):0,uv?uv.getY(i):0)}
  const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+n);else for(let i=0;i<p.count;i++)I.push(i+n);if(ters)for(let i=i0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}n+=p.count;g.dispose()},
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();g.computeBoundingBox();return g},
 mesh(m,shadow=true){const o=new THREE.Mesh(this.geo(),m);o.castShadow=shadow;o.receiveShadow=true;return o},
 get empty(){return n===0},get n(){return n}}}
function bx(x0,x1,y0,y1,z0,z1,m,p,s=2.4,shadow=true){const b=MB();b.box(x0,x1,y0,y1,z0,z1,s);const o=b.mesh(m,shadow);p.add(o);return o}
// çokgen (plan) → y0..y1 arasında prizma; UV dünya ölçülü (s m)
function prism(pts,y0,y1,s=1){const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])));(pts.delik||[]).forEach(h=>sh.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],-p[1])))));const g=new THREE.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false});
 g.rotateX(-Math.PI/2);g.translate(0,y0,0);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));if(ny>0.5)uv.setXY(i,p.getX(i)/s,p.getZ(i)/s);else if(nx>0.5)uv.setXY(i,p.getZ(i)/s,p.getY(i)/s);else uv.setXY(i,p.getX(i)/s,p.getY(i)/s)}return g}
const UP=new THREE.Vector3(0,1,0),_o=new THREE.Object3D();
// silindir örnekleri: [x,yAlt,yÜst,z] ya da [x,y,z,yön(Vector3),boy]
function cyl(list,r,m,p,seg=12,shadow=true){const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,1,seg),m,Math.max(1,list.length));
 list.forEach((a,i)=>{if(a.length===4){_o.position.set(a[0],(a[1]+a[2])/2,a[3]);_o.quaternion.identity();_o.scale.set(1,Math.abs(a[2]-a[1]),1)}
  else{const d=a[3];_o.position.set(a[0]+d.x*a[4]/2,a[1]+d.y*a[4]/2,a[2]+d.z*a[4]/2);_o.quaternion.setFromUnitVectors(UP,d);_o.scale.set(1,a[4],1)}_o.updateMatrix();im.setMatrixAt(i,_o.matrix)});
 im.count=list.length;im.userData.n=list.length;im.castShadow=shadow;im.receiveShadow=true;p.add(im);return im}
// kutu örnekleri: [x,y,z,sx,sy,sz,ry]
function ibox(list,m,p,shadow=true,s=0){const im=new THREE.InstancedMesh(s?boxG(1,1,1,s):new THREE.BoxGeometry(1,1,1),m,Math.max(1,list.length));
 list.forEach((a,i)=>{_o.position.set(a[0],a[1],a[2]);_o.rotation.set(0,a[6]||0,0);_o.scale.set(a[3],a[4],a[5]);_o.updateMatrix();im.setMatrixAt(i,_o.matrix)});
 im.count=list.length;im.userData.n=list.length;im.castShadow=shadow;im.receiveShadow=true;p.add(im);return im}
// boru parçası (iki nokta arası silindir) → MB'ye ekler
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_q=new THREE.Quaternion(),_M=new THREE.Matrix4();
function pipeSeg(mb,a,b,r,seg=10){_v1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const L=_v1.length();if(L<1e-3)return;const g=new THREE.CylinderGeometry(r,r,L,seg,1,true);_q.setFromUnitVectors(UP,_v1.normalize());
 _M.compose(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),_q,new THREE.Vector3(1,1,1));mb.add(g,_M)}
function ductSeg(mb,a,b,w,h){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];if(Math.abs(dy)>0.01){mb.box(a[0]-w/2,a[0]+w/2,Math.min(a[1],b[1]),Math.max(a[1],b[1]),a[2]-w/2,a[2]+w/2,1);return}
 if(Math.abs(dx)>=Math.abs(dz))mb.box(Math.min(a[0],b[0]),Math.max(a[0],b[0]),a[1]-h/2,a[1]+h/2,a[2]-w/2,a[2]+w/2,1);else mb.box(a[0]-w/2,a[0]+w/2,a[1]-h/2,a[1]+h/2,Math.min(a[2],b[2]),Math.max(a[2],b[2]),1)}
function part(geo,m,x,y,z,p){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
const B3=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
