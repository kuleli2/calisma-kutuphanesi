// kaynak/kitap.md → kitap.json   (çalıştır: node araclar/uret.mjs)
import fs from 'fs';import CEVAP,{TR} from './cevaplar.mjs';import CIZ from './cizimler.mjs';
const kok=new URL('..',import.meta.url).pathname;
let md=fs.readFileSync(kok+'kaynak/kitap.md','utf8').replace(/\\\*/g,'*').replace(/\\_\\_\\_/g,'___');
// Kitabın sohbet için yazılmış birkaç cümlesini uygulamaya uyarla
for(const [a,b] of [
 ['sonra Cevap anahtarı sekmesinden kontrol et. “Kendin yaz” sorularının tek doğrusu yok; onları bana yaz, düzelteyim.','sonra uygulamaya girip kontrol et. “Kendin yaz” sorularının tek doğrusu yok; kopyalayıp Claude sohbetinde Su’ya gönder.'],
 ['Okuma metinlerini bana sesli oku. Dinleme için ben sana metin okurum, sen soruları cevaplarsın.','Dinleme için “Metni gizle”ye bas, metni dinle, soruları cevapla. Sonra metni sen sesli oku.'],
 ['Kelimeleri kartlara yaz (ön yüz İngilizce, arka yüz Türkçe) ve A1 · Ders 20’deki kutu yöntemiyle tekrar et.','Bilmediğin kelimeleri + ile kartlarına ekle ve her akşam tekrar et.'],
 ['Doğru telaffuz için kelimeyi Google’da “pronounce ...” diye aratıp dinlemek daha güvenilir.','Doğru telaffuz için hoparlör düğmesine bas.'],
 ['Her ders soldaki listede ayrı bir sayfa. ',''],
 ['Sayfanın sonundaki “■ Ders N bitti” satırına gelince bırak.','“Dersi bitir” düğmesine gelince bırak.'],
]){if(!md.includes(a))console.warn('uyarlama bulunamadı:',a.slice(0,50));md=md.replace(a,b)}
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ic=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>').replace(/\\$/,'');
const duz=t=>t.replace(/\*/g,'').trim();
const trMi=t=>/[çğıöşüÇĞİÖŞÜ]/.test(t.replace(/Ayşe|Ağrı|İstanbul|Kızılırmak/g,''));
const okunan=[];
function soyle(li){ // maddedeki İngilizce örnek cümleleri bul
 let t=duz(li);if(t.includes('→'))t=t.split('→').pop();
 t=t.replace(/\([^)]*\)/g,' ').replace(/“|”/g,'');
 if(/: /.test(t))t=t.slice(t.indexOf(': ')+2);
 const p=t.split(/ \/ | = /).map(x=>x.trim()).filter(x=>/[.?!]$/.test(x)&&!/\.\.\./.test(x)&&x.split(/\s+/).length>=3&&!trMi(x)&&!/\b(ile|yaz|anlat)\b/.test(x)&&x!='If it rains.');
 const r=p.join(' ').replace(/\s+/g,' ').replace(/ ([.,])/g,'$1').trim();if(r)okunan.push(r);return r;
}
function html(sat){ // küçük markdown → html
 let o='',i=0;
 while(i<sat.length){let s=sat[i];
  if(!s.trim()){i++;continue}
  if(/^\*Diagram: /.test(s)){const ad=s.slice(10),k=Object.keys(CIZ).filter(k=>ad.startsWith(k)).sort((a,b)=>b.length-a.length)[0];if(!k)throw 'çizim yok: '+s;kullanilan.add(k);
   o+=`<figure>${CIZ[k]}</figure>`;i++;while(i<sat.length&&!sat[i].trim())i++;while(i<sat.length&&/\\$/.test(sat[i]))i++;i++;continue}
  if(/^\|/.test(s)){const r=[];while(i<sat.length&&/^\|/.test(sat[i]))r.push(sat[i++].slice(1,-1).split('|').map(x=>x.trim()));
   o+=`<div class="tablo"><table><thead><tr>${r[0].map(c=>`<th>${ic(c)}</th>`).join('')}</tr></thead><tbody>${r.slice(2).map(z=>`<tr>${z.map(c=>`<td>${ic(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;continue}
  if(/^(- |\d+\. )/.test(s)){const ol=/^\d/.test(s);let l='';
   while(i<sat.length&&(/^(- |\d+\. )/.test(sat[i])||/^ {2,}\S/.test(sat[i]))){let t=sat[i++].replace(/^(- |\d+\. )/,''),alt=[];
    while(i<sat.length&&/^ {2,}\S/.test(sat[i]))alt.push(sat[i++].trim());
    const sy=ol?'':soyle(t);
    l+=`<li>${ic(t)}${sy?`<button class="ses" data-say="${esc(sy).replace(/"/g,'&quot;')}" aria-label="Dinle"></button>`:''}${alt.length?html(alt):''}</li>`}
   o+=ol?`<ol>${l}</ol>`:`<ul>${l}</ul>`;continue}
  if(/^>/.test(s)){let q='';while(i<sat.length&&/^>/.test(sat[i])){const t=sat[i++].replace(/^> ?/,'');if(t)q+=`<p>${ic(t)}</p>`}o+=`<blockquote>${q}</blockquote>`;continue}
  o+=`<p>${ic(s)}</p>`;i++}
 return o}
const kullanilan=new Set();
const FIIL={eat:'yemek',break:'kırmak, bozulmak',choose:'seçmek',forget:'unutmak',fly:'uçmak',drive:'araba sürmek',begin:'başlamak',drink:'içmek',swim:'yüzmek',become:'olmak, haline gelmek',run:'koşmak, yönetmek',meet:'buluşmak, tanışmak',build:'inşa etmek'};
const maddeler=s=>s.filter(x=>/^\d+\. /.test(x)).map(x=>x.replace(/^\d+\. /,''));
function kelimeler(t){ // "word (anlam), word (anlam)"
 t=duz(t).replace(/→.*$/,'').replace(/\) (?=[A-Z])/g,'), ').replace(/\) \/ /g,'), ').replace(/\.$/,m=>/\?/.test(t)?m:'');
 const p=[];let d=0,b='';for(const c of t){if(c=='(')d++;if(c==')')d--;if(c==','&&!d){p.push(b);b=''}else b+=c}p.push(b);
 return p.map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^(.+?) \((.+)\)$/);const en=m?m[1]:x,tr=m?m[2]:TR[x];if(!tr)console.warn('Türkçesi yok:',x);return [en,tr||'']})}
// ---- cevap anahtarı
const [govde,anahtar]=md.split('\n# Cevap anahtarı\n');const okuC={},etkC={};
{let sv='A1',un=0,et=0;for(const s of anahtar.split('\n')){let m;
 if(/^# Ders sonu/.test(s))et=1; if(m=s.match(/^## (A[12])/))sv=m[1]; if(m=s.match(/^### Ünite (\d+)/))un=m[1];
 if(m=s.match(/^- Okuma: (.*)/))okuC[sv+'-'+un]=m[1].split(/(?:^|\s)\d+\. (?=[A-Z0-9])/).filter(Boolean).map(x=>x.trim());
 if(et&&(m=s.match(/^- \*\*Ders (\d+):\*\* (.*)/)))etkC[sv+'-'+m[1]]=m[2]}}
// ---- dersler
const cikti={dersler:[]};
for(const b of ('\n'+govde).split('\n# ').slice(1)){
 const sat=b.split('\n'),bas=sat.shift();const m=bas.match(/^(A[12]) · Ders (\d+): (.*)/);
 const bl=[{ad:'',s:[]}];for(const s of sat){if(/^## /.test(s))bl.push({ad:s.slice(3),s:[]});else bl.at(-1).s.push(s)}
 if(!m){if(/^A1/.test(bas)){cikti.giris=html(bl[0].s)+bl.slice(1).filter(x=>x.ad!='A1 dersleri').map(x=>`<h2>${x.ad}</h2>`+html(x.s)).join('')}continue}
 const [,sv,no,ad]=m,d={id:`${sv}-${no}`,sv,no:+no,ad,bol:[]};let unite=0;
 bl[0].s=bl[0].s.filter(x=>x.trim());d.ust=duz(bl[0].s.shift()||'');if(bl[0].s.length)d.bol.push({t:'yazi',ad:'',h:html(bl[0].s)});
 for(const x of bl.slice(1)){let mm;const say=x.s.filter(z=>z.trim());
  if(mm=x.ad.match(/^Okuma ve dinleme metni: (.*)/)){
   const q=say.findIndex(z=>/^\**Sorular/.test(z));
   const p=say.slice(0,q).map(z=>duz(z.replace(/^> ?/,''))).filter(Boolean).map(z=>{const k=z.match(/^([A-ZÇŞİ][\wşçöüığ ]{1,20}): (.*)/);return k?[k[1],k[2]]:['',z]});
   d.bol.push({t:'metin',ad:mm[1],p});const son=d.bol.at(-1);son.q=maddeler(say.slice(q+1));
  }else if(mm=x.ad.match(/^Alıştırma (\S+): (.*)/)){
   const k=mm[1],c=CEVAP[k];if(!c)throw 'cevap yok '+k;unite=k.replace(/^A2-/,'').match(/\d+/)[0];
   let q=maddeler(say);if(k=='8A')q=duz(say[0]).split(', ').map(w=>`${w}: ___`);
   if(c.tur=='cumle'&&k=='A2-4C')q=q.map(z=>z);
   d.bol.push(alis(k,mm[2],q,c));
  }else if(/^Karışık tekrar testi/.test(x.ad)){d.bol.push(alis('test',x.ad,maddeler(say).map(z=>z.includes('___')?z:z+' ___'),CEVAP.test));d.bol.push({t:'yazi',ad:'',h:html(say.filter(z=>/^Puanın/.test(z)))})
  }else if(x.ad=='Kendin yaz')d.bol.push({t:'kendin',h:html(say)});
  else if(/^Ders sonu etkinliği/.test(x.ad)){const g=say.filter(z=>!/■/.test(z)),c=(etkC[d.id]||'').split(/(?:^| · )Bilmece: /);const il=g.find(z=>/^1\. /.test(z)),i0=g.indexOf(il),i1=g.findIndex(z=>/^2\. /.test(z));
   d.bol.push({t:'etkinlik',h:html(g),c:ic(c[0]||''),b:ic(c[1]||''),ilk:html(g.slice(i0,i1<0?undefined:i1))})}
  else if(/kontrol listesi$/.test(x.ad))d.bol.push({t:'liste',ad:x.ad,m:say.filter(z=>/^- \[/.test(z)).map(z=>z.slice(6)),h:html(say.filter(z=>!/^- \[/.test(z)).map(z=>z.replace('bana “hazırım” de','Claude sohbetinde Su’ya “hazırım” yaz')))});
  else if(/^Okuma ve dinleme çalışması/.test(x.ad)){/* sohbete özel */}
  else{
   const kl=(d.id=='A1-20'||d.id=='A1-21'||d.id=='A2-23'||d.id=='A2-24')&&!/Kelime kutusu|kalıplar/.test(x.ad);
   if(kl){const n=say.findIndex(z=>/^Dikkat/.test(z)),a=n<0?say:say.slice(0,n);d.bol.push({t:'kelime',ad:x.ad,k:kelimeler(a.join(' ')),h:n<0?'':html(say.slice(n))})}
   else if(/phrasal verbs \(/.test(x.ad))d.bol.push({t:'yazi',ad:x.ad,h:html(x.s)},{t:'kelime',ad:'Bu fiilleri kartlara ekle',k:say.filter(z=>/^- /.test(z)).flatMap(z=>kelimeler(z.slice(2)))});
   else{d.bol.push({t:'yazi',ad:x.ad,h:html(x.s)});
    if(/üzensiz fiil/.test(x.ad)){const r=x.s.filter(z=>/^\|/.test(z)).slice(2).map(z=>z.slice(1,-1).split('|').map(y=>y.trim()));d.bol.push({t:'kelime',ad:'Bu fiilleri kartlara ekle',kisa:1,k:r.map(z=>/3\. hal/.test(x.ad)?[z.join(' – '),TR[z[0]]||FIIL[z[0]]]:[z[0]+' – '+z[1].replace(/ \(.*/,''),z[2]])})}}
  }}
 // okuma cevapları: aynı dersteki alıştırmaların ünitesi
 for(const z of d.bol)if(z.t=='metin'){z.c=okuC[sv+'-'+unite];if(!z.c||z.c.length!=z.q.length)console.warn('okuma cevabı uyuşmuyor',d.id,z.q.length,z.c)}
 cikti.dersler.push(d)}
function alis(k,ad,q,c){
 if(q.length!=c.c.length)console.warn('soru/cevap sayısı',k,q.length,c.c.length);
 const s=q.map((t,i)=>{const cv=c.c[i].split(';').map(z=>z.split('|'));let p;
  if(c.tur=='sec'){const o=[];p=t.split(/\(([^()]+ \/ [^()]+)\)/);const y=[];p.forEach((z,j)=>{if(j%2)o.push(z.split(' / '));else y.push(ic(z))});o.forEach((z,j)=>{if(!z.includes(cv[j]?.[0]))console.warn('seçenek yok',k,i+1,z,cv[j])});if(o.length!=cv.length)console.warn('boşluk',k,i+1);return{p:y,o,c:cv}}
  if(c.tur=='cumle')return{p:[ic(t)],c:cv,uzun:1};
  p=t.split('___').map(ic);if(p.length-1!=cv.length)console.warn('boşluk sayısı',k,i+1,t);
  if(c.tur=='cip'&&cv.some(z=>!c.o.includes(z[0])))console.warn('çip yok',k,i+1);
  return{p,c:cv,...(c.tur=='cip'?{o:cv.map(()=>c.o)}:{})}});
 return{t:'alis',k,ad,s}}
const n=Object.keys(CIZ).filter(k=>!kullanilan.has(k));if(n.length)console.warn('kullanılmayan çizim',n);
fs.writeFileSync(kok+'kitap.json',JSON.stringify(cikti));
const say=t=>cikti.dersler.flatMap(d=>d.bol).filter(b=>b.t==t);
console.log(cikti.dersler.length,'ders ·',say('alis').length,'alıştırma,',say('alis').reduce((a,b)=>a+b.s.length,0),'soru ·',say('metin').length,'metin ·',new Set(say('kelime').flatMap(b=>b.k.map(k=>k.join('|')))).size,'kelime');
if(process.argv[2]=='-v'){console.log(okunan.join('\n'));console.log(JSON.stringify(say('kelime').flatMap(b=>b.k)))}
