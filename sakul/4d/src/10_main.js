/* ===== 10 ANA: proje paketini okur, sahneyi kurar, döngüyü başlatır ===== */
S.add(soilG,innerG);
const LOG=[];const log=s=>{LOG.push(s);const el=$('#plog');if(el)el.textContent=LOG.join('\n');const ls=$('#loadS');if(ls)ls.textContent=s};
const dec=buf=>{let t=new TextDecoder('utf-8').decode(buf);if(t.includes('\uFFFD'))t=new TextDecoder('windows-1254').decode(buf);return t};
function clearScene(){while(G0.children.length){const c=G0.children.pop();c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 REG.length=0;Object.keys(LAYERS).forEach(k=>delete LAYERS[k]);SYSOBJ.length=0;const keep=new Set([wBody,wHead,pumpT,...mixT]);MACH.children.slice().forEach(c=>{if(!keep.has(c))MACH.remove(c)});
 lay('santiye',MACH);lay('olaylar',FG);soilM.length=0;Object.keys(FIN).forEach(k=>delete FIN[k]);FLOORSEL=null;BL=[];PLANS={}}
let SONF=null;
async function loadPackage(F,ornek,gun,hazir){SONF=[F,ornek,hazir];LOG.length=0;$('#ornek').hidden=!ornek;$('#load').style.display='flex';await new Promise(r=>setTimeout(r,20));
 try{const names=Object.keys(F);let prog=null;if(hazir)prog=hazir.program;else{const pj=names.find(n=>/\.json$/i.test(n));if(!pj)throw new Error('Pakette proje.json bulunamadı.');
  PRJ=temiz(JSON.parse(typeof F[pj]==='string'?F[pj]:dec(F[pj])));log(`Proje: ${PRJ.proje.ad}`);
  // mahal listesi ve iş programı
  MAH=null;for(const n of names){if(!/\.(xlsx|xls)$/i.test(n))continue;const wb=XLSX.read(F[n],{type:typeof F[n]==='string'?'base64':'array',cellDates:true});
   if(wb.SheetNames.some(s=>/mahal/i.test(norm(s)))&&!MAH){MAH=buildMahal(wb);log(`Mahal listesi: ${MAH.rows.length} mahal, ${Object.keys(MAH.defs).length} malzeme tanımı (${n})`)}
   else if(!prog){try{const s=wb.SheetNames.find(x=>/program|is/i.test(norm(x)))||wb.SheetNames[0];prog=parseRows(XLSX.utils.sheet_to_json(wb.Sheets[s],{header:1,defval:'',raw:true}));log(`İş programı (Excel): ${prog.length} satır (${n})`)}catch(e){}}}
  const xml=names.find(n=>/\.xml$/i.test(n));if(xml){prog=parseMSP(typeof F[xml]==='string'?F[xml]:dec(F[xml]));log(`İş programı (MS Project XML): ${prog.length} satır (${xml})`)}
  const csv=names.find(n=>/\.csv$/i.test(n));if(!prog&&csv){const t=typeof F[csv]==='string'?F[csv]:dec(F[csv]);prog=parseRows(t.split(/\r?\n/).map(l=>l.split(/[;,\t]/)))}
  if(!prog||!prog.length)throw new Error('İş programı bulunamadı (MS Project .xml ya da Excel).');
  }if(hazir)MAH=null;else prog=temiz(prog);clearScene();
  if(hazir){log(`Proje: ${hazir.R.ad} (çizimlerden kuruluyor)`);yapiKur(hazir.R,prog)}else{// saha geometrisi
  const gt=PRJ.geoteknik||{},bd=PRJ.bodrum||{};const ka=gt.kazi_alani||bd.alan||(()=>{const b=polyBB(PRJ.saha.parsel);return[b[0]+5,b[1]-5,b[2]+5,b[3]-5]})();H={x0:ka[0],x1:ka[1],z0:ka[2],z1:ka[3]};EX=gt.radye_alt||(bd.alt?bd.alt-0.8:-1.5);
  SOILY=((PRJ.zemin||{}).tabakalar||[{ad:'Zemin',ust:0,alt:-30,renk:'#8d7d66'}]);SOILY.forEach(l=>soilM.push(SM({map:soilTex(l.renk),roughness:1})));
  // planlar
  for(const[k,c]of Object.entries(PRJ.planlar||{})){const f=names.find(n=>n.toLowerCase().endsWith((c.dosya||'').toLowerCase()));if(!f){log(`UYARI: plan dosyası yok: ${c.dosya}`);continue}
   const t0=performance.now();const ents=temiz(parseDXF(typeof F[f]==='string'?F[f]:dec(F[f]),c.birim==='cm'?0.01:c.birim==='mm'?0.001:1));const PL=buildPlan(ents,c,MAH);if(!KALITE[KAL].ic)PL.furn=[];PLANS[k]=PL;
   log(`Plan "${k}": ${PL.walls.length} duvar, ${PL.doors.length} kapı, ${PL.rooms.length} mahal, ${PL.furn.length} tefriş, ${PL.shafts.length+PL.vents.length} şaft (${Math.round(performance.now()-t0)} ms)`);
   const nm=PL.rooms.filter(r=>!r.mahal).map(r=>r.name);if(MAH&&nm.length)log(`  mahal listesinde eşleşmeyen: ${[...new Set(nm)].join(', ')}`);PL.warn.forEach(w=>log('  '+w))}
  // bloklar
  BL=(PRJ.bloklar||[]).map(b=>Object.assign({},b,{n:b.kat_sayisi||1,h0:b.zemin_kat_yuksekligi||b.kat_yuksekligi||3,h:b.kat_yuksekligi||3,slab:b.doseme||0.22,PL:b.plan?PLANS[b.plan]:null,zemin_kat:b.zemin_kat||'lobi'}));
  BL.forEach(b=>b.M=blockM(b))}
  log('Sahne kuruluyor…');await new Promise(r=>setTimeout(r,10));
  if(!hazir)buildContext();buildSite();buildGeo();if(hazir){BL.forEach(b=>{buildYapi(b);buildInteriors(b);buildRisers(b);buildLifts(b);buildHastaneCati(b);buildIskele(b,prog)});buildTeknikSaha();buildArsa()}
  else BL.filter(b=>b.tip!=='basit'&&b.PL).forEach(b=>{buildTower(b);buildInteriors(b);buildRisers(b);buildLifts(b)});BL.filter(b=>b.tip==='basit').forEach(buildSimple);
  buildBasement();if(KALITE[KAL].ic&&!hazir)buildPlant();buildLandscape();buildInfra();buildFlags();
  lay('zemin',soilG);lay('zemin',innerG);
  const st=setProgram(prog);log(`Program: ${st.n} iş kalemi; ${st.auto} kalem adından otomatik eşlendi; ${st.kodsuz} kalem modelle eşleşmedi.`);if(STATUS)log(`Gerçekleşen verisi var; durum tarihi ${fmtD(STATUS)}.`);
  const used=new Set(Object.keys(BYCODE));const miss=[...new Set(REG.map(r=>r.code).filter(c=>!c.startsWith('_')&&!/\.CEPHE\./.test(c)&&!/\.\d\d\./.test(c)&&!used.has(c)))];if(miss.length)log(`Programda karşılığı olmayan model elemanları (program sonunda tamamlanmış sayılır): ${miss.join(', ')}`);
  let tri=0;S.traverse(o=>{if(o.isMesh&&o.geometry.index)tri+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1)});log(`Model: ${REG.length} kayıtlı eleman grubu, ≈${(tri/1e6).toFixed(1)} milyon üçgen.`);
  $('#pname').textContent=PRJ.proje.ad;$('#psub').textContent=`${PRJ.proje.yer?PRJ.proje.yer+' · ':''}${fmtD(T0)} – ${fmtD(T1)} · ${BL.map(b=>b.ad).join(', ')}`;
  const dy=$('#day');dy.max=NDAYS-1;$('#modeRow').hidden=!STATUS;if(STATUS)$('#stDate').textContent='durum tarihi '+fmtS(STATUS);$$('[name=mode]').forEach(r=>r.onchange=()=>{MODE=r.value;setDay(+dy.value)});
  MODE=STATUS&&hazir&&prog.some(t=>t.act>0)?'gercek':'plan';$$('[name=mode]').forEach(r=>r.checked=r.value===MODE);makeCams();initUI();buildStrip();sunUpdate(true);
  const bgn=Math.round((Date.now()-T0)/DAYMS),start=bgn>0&&bgn<NDAYS?bgn:Math.round(NDAYS*0.25);setSection('none');setDay(CAPTURE?0:clamp(gun??start,0,NDAYS-1));cam('genel',true);size();
  $('#load').style.display='none';window.READY=true}
 catch(e){console.error(e);log('HATA: '+e.message);$('#load').querySelector('div').textContent='Proje yüklenemedi';$('#loadS').textContent=e.message;window.READY='error'}}
async function loadFiles(list){const F={};for(const f of list){const buf=await f.arrayBuffer();if(/\.zip$/i.test(f.name)){const z=await JSZip.loadAsync(buf);for(const n of Object.keys(z.files)){if(z.files[n].dir)continue;F[n.split('/').pop()]=await z.files[n].async('arraybuffer')}}else F[f.name]=buf}
 if(!Object.keys(F).some(n=>/\.json$/i.test(n))&&PRJ){F['proje.json']=JSON.stringify(PRJ)}await loadPackage(F)}
function loadSample(){const F={};Object.entries(SAMPLE).forEach(([k,v])=>F[k]=v);return loadPackage(F,true)}
addEventListener('storage',e=>{if(e.key==='sakul-tema'){const t=e.newValue;if(t==='acik'||t==='koyu')document.documentElement.dataset.tema=t;else delete document.documentElement.dataset.tema;drawGantt()}});
// test ve 4K çekim arayüzü
window.CAP={cekim,kalite:kaliteSec,set(day,o={}){if('sunH' in o){sunH=o.sunH}if(o.sunFix){sunMode='fix';sunFix=o.sunFix}if('sec' in o){userSec=true;setSection(o.sec,o.secPos)}if(o.floor){const b=BL.find(x=>x.kod===o.floor[0]);FLOORSEL=b?{b,k:o.floor[1]}:null}else if('floor' in o)FLOORSEL=null;
  if('mepx' in o)MEPX=o.mepx;if('solo' in o)LAYSOLO=o.solo;if(o.lay)Object.assign(LAYVIS,o.lay);if(o.sys)Object.assign(SYSON,o.sys);setDay(day);if(o.cam){C.position.set(...o.cam.p);O.target.set(...o.cam.t);C.fov=o.cam.fov||40;C.updateProjectionMatrix();O.update()}else if(o.view)cam(o.view,true);if(o.anim!==undefined)ANIM=o.anim;update()},
 shot:(w,h,q)=>shot(w,h,q),render(){headlamp();O.update();R.render(S,C)},nd:()=>NDAYS,T0:()=>T0,BL:()=>BL,P:c=>PR(c),day:d=>Math.round((toD(d)-T0)/DAYMS),log:()=>LOG.join('\n'),glb:exportGLB};
if(CAPTURE)document.body.classList.add('cap');
new ResizeObserver(size).observe(box3);
basla().then(()=>{if(!CAPTURE)requestAnimationFrame(loop)});
