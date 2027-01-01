// Sesli öğretmen paketini üretir.  NODE_PATH=$(npm root -g) node uret.mjs [cikti-klasoru]
import fs from 'fs';import {createRequire} from 'module';
import KEL from './kelimeler.mjs';import MET from './metinler.mjs';import CIZ from '../araclar/cizimler.mjs';import {kitaplar} from '../hikayeler/uret-klasik.mjs';
import {ROL,KURAL,DERS,HIKAYE,KOMUT,KART,GECIS,BASLAT,duzMetin} from './talimat.mjs';
const kok=new URL('.',import.meta.url).pathname,cik=process.argv[2]||kok+'cikti';
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ic=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>').replace(/\\$/,'');
let md=fs.readFileSync(kok+'../kaynak/kitap.md','utf8').replace(/\*\*‘s\*\*/g,'**’s**').replace(/\\\*/g,'*').replace(/\\_\\_\\_/g,'_____');
// Sohbet için yazılmış ifadeleri sesli derse uyarla
for(const[a,b]of[[/\(Su ile\)/g,'(öğretmenle)'],[/Su’ya/g,'öğretmenine'],[/\bSu (?=sana|bir kelimeyi|bulsun|doktor|resepsiyonist|cevaplayacak|karışık)/g,'Öğretmen '],[/Bana gönder, düzelteyim\./g,'Öğretmenine anlat.'],[/Bir dersin metnini bana sesli oku ya da yaz; telaffuzunu.*$/gm,'Bir dersin metnini öğretmenine sesli oku. Dinleme için öğretmenin benzer ama yeni, kısa bir metin okuyup sorular sorsun.'],[/İşaretleyemediğin maddenin[^]*?farklı olacak\./g,'İşaretleyemediğin maddenin derslerine geri dön ve o dersi yeniden yap.'],[/ Kontrol listesinin çoğunu işaretleyebiliyorsan bana “hazırım” yaz\./g,''],[/ve A1 · Ders 20’deki kutu \(Leitner\) yöntemiyle günlere yay/g,'ve günlere yay']]){if(!md.match(a))console.warn('bulunamadı',a);md=md.replace(a,b)}
function html(sat){let o='',i=0;while(i<sat.length){const s=sat[i];if(!s.trim()){i++;continue}
 if(/^## /.test(s)){o+=`<h2>${ic(s.slice(3))}</h2>`;i++;continue}
 if(/^\*Diagram: /.test(s)){const ad=s.slice(10),k=Object.keys(CIZ).filter(k=>ad.startsWith(k)).sort((a,b)=>b.length-a.length)[0];if(!k)throw 'çizim yok '+s;o+=`<figure>${CIZ[k]}</figure>`;i++;while(!sat[i].trim())i++;while(/\\$/.test(sat[i]))i++;i++;continue}
 if(/^\|/.test(s)){const r=[];while(/^\|/.test(sat[i]||''))r.push(sat[i++].slice(1,-1).split('|').map(x=>x.trim()));o+=`<table><tr>${r[0].map(c=>`<th>${ic(c)}</th>`).join('')}</tr>${r.slice(2).map(z=>`<tr>${z.map(c=>`<td>${ic(c)}</td>`).join('')}</tr>`).join('')}</table>`;continue}
 if(/^(- |\d+\. )/.test(s)){const ol=/^\d/.test(s);let x='';while(i<sat.length&&/^(- |\d+\. )/.test(sat[i])){const t=sat[i++].replace(/^(- |\d+\. )/,'').replace(/^\[ \] /,'☐ ');const alt=[];while(/^ {2,}\S/.test(sat[i]||''))alt.push(sat[i++].trim());x+=`<li>${ic(t)}${alt.length?html(alt):''}</li>`}o+=ol?`<ol>${x}</ol>`:`<ul>${x}</ul>`;continue}
 if(/^>/.test(s)){let q='';while(/^>/.test(sat[i]||'')){const t=sat[i++].replace(/^> ?/,'');if(t)q+=`<p>${ic(t)}</p>`}o+=`<div class="metin">${q}</div>`;continue}
 o+=`<p>${ic(s)}</p>`;i++}return o}
md=md.replace(/ · yaklaşık \d+ dakika/g,'').replace(/^Yaklaşık \d+ dakika( · )?/gm,'');
// ---- cevaplar
const [govde,anahtar]=md.split('\n# Cevap anahtarı\n'),cev={},okuma={},etk={};
{let sv,un,et=0;for(const s of anahtar.split('\n')){let m;if(/^# Ders sonu/.test(s))et=1;if(m=s.match(/^## (A[12])/))sv=m[1];if(m=s.match(/^### Ünite (\d+)/))un=m[1];
 if(m=s.match(/^- (\w+): (.+)/)){if(m[1]=='Okuma')okuma[sv+'-'+un]=m[2];else cev[(sv=='A2'?'A2-':'')+m[1]]=m[2]}if(et&&(m=s.match(/^- \*\*Ders (\d+):\*\* (.+)/)))etk[sv+'-'+m[1]]=m[2]}}
const kullan=new Set();
const dersler=govde.split(/\n(?=# A[12] · Ders \d+:)/).slice(1).map(b=>{const sat=b.split(/\n# A2 · Ders listesi/)[0].trim().split('\n'),[,sv,no,ad]=sat[0].match(/^# (A[12]) · Ders (\d+): (.+)/),id=sv+'-'+no;
 const ei=sat.findIndex(x=>/^## Ders sonu etkinliği/.test(x));let c='';const al=b.split('\n').filter(x=>/^## Alıştırma /.test(x)).map(x=>x.match(/Alıştırma ([\w-]+)/)[1]);
 const okur=/^## Okuma ve dinleme metni/m.test(b);if(okur){const u=al.length?al[0].replace('A2-','').match(/\d+/)[0]:null;const k=sv+'-'+u;if(!okuma[k])throw 'okuma cevabı yok '+id;c+=`<h3>Okuma soruları</h3><p>${ic(okuma[k])}</p>`;kullan.add('o'+k)}
 for(const a of al){if(!cev[a])throw 'cevap yok '+a;kullan.add(a);c+=`<h3>Alıştırma ${a}</h3><p>${ic(cev[a])}</p>`}
 if(etk[id])c+=`<h3>${id=='A1-22'?'Karışık test ve ders sonu etkinliği':'Ders sonu etkinliği'}</h3><p>${ic(etk[id])}</p>`;
 if(!okur&&!MET[id])throw 'metin yok '+id;if(okur&&MET[id])throw 'metin fazla '+id;
 const M=MET[id];if(M)c=`<h3>Dinleme metni soruları</h3><ol>${M[2].map(q=>`<li>${q[1]}</li>`).join('')}</ol>`+c;
 const metin=M?`<h2>Dinleme ve konuşma metni: ${M[0]}</h2><div class="metin">${M[1].split('\n').map(x=>`<p>${x.replace(/^(\w+): /,'<b>$1:</b> ')}</p>`).join('')}</div><p><b>Sorular</b></p><ol>${M[2].map(q=>`<li>${q[0]}</li>`).join('')}</ol>`:'';
 const sorular=M?M[2].map(q=>q[0]):[...(b.match(/Sorular:\*{0,2}\n\n([^]*?)\n\n/)||['',''])[1].matchAll(/^\d+\. (.+)$/gm)].map(x=>x[1]);
 return{id,sv,no:+no,ad,ust:html(sat.slice(1,ei)),metin,etkin:html(sat.slice(ei)),cevap:c,sorular,kel:KEL[id].split(';').map(x=>x.trim().split('='))}});
if(dersler.length!=46)throw dersler.length;for(const k of Object.keys(cev))if(!kullan.has(k))console.warn('kullanılmayan cevap',k);
// ---- parçalar
const kelT=k=>`<div class="kel">${k.map(([a,b],i)=>`<div><span>${i+1}</span><b>${a}</b> = ${b}</div>`).join('')}</div>`;
const sec=(k,n,kay)=>{const a=Math.max(1,Math.floor(k.length/n));return Array.from({length:n},(_,i)=>k[(i*a+kay)%k.length])};
const tekrar=i=>{const p=dersler[i-1];if(!p)return'<h3>Önceki derslerin tekrarı</h3><p>Bu ilk ders. Tekrar yerine bu dersin kelimelerinden en zor 5 tanesini bir kez daha sor.</p>';
 const s=(d,n,k)=>`<li><b>${d.sv} Ders ${d.no}</b> kelimeleri: ${sec(d.kel,n,k).map(([a,b])=>`${a} (${b})`).join(', ')}</li>`;
 return`<h3>Önceki derslerin tekrarı</h3><ul>${s(p,10,1)}${dersler[i-3]?s(dersler[i-3],5,2):''}${dersler[i-7]?s(dersler[i-7],5,3):''}<li><b>Konu:</b> ${/okuma ve alıştırmalar$/.test(p.ad)&&dersler[i-2]&&!/^Phrasal/.test(p.ad)&&!/There is/.test(dersler[i-2].ad)?dersler[i-2].ad:p.ad}. Bu konudan Türkçe 3 cümle ver, İngilizcesini iste.</li>${p.sorular.length?`<li><b>Önceki metinden:</b> ${p.sorular.slice(0,2).join(' ')} (Hatırlamıyorsa geç.)</li>`:''}</ul>`};
const adim=a=>a.map(([b,m])=>`<h3>${b}</h3><ol>${m.map(x=>`<li>${x}</li>`).join('')}</ol>`).join('');
const talimat=h=>`<p>${ROL}</p><h3>Değişmez kurallar</h3><ul>${KURAL.map(([a,t])=>`<li><b>${a}:</b> ${t}</li>`).join('')}</ul>${adim(h?HIKAYE:DERS)}<h3>Geçişler</h3><p>${GECIS}</p><h3>Öğrencinin komutları</h3><ul>${KOMUT.map(([a,t])=>`<li>${a}: ${t}</li>`).join('')}</ul><h3>Kapanış</h3><p>${KART}</p>`;
const ust=(r,a,b)=>`<header style="background:${r}"><div>${a}</div><h1>${b}</h1></header>`,RENK={A1:'#1f4e5f',A2:'#6b2f3a'};
const ogr=`<div class="ogr"><h1>Öğretmen bölümü</h1><p>Öğrenci burayı okumaz; cevaplar ve ders talimatı buradadır.</p>`;
const ders=(d,i)=>`<section>${ust(RENK[d.sv],`${d.sv} · Ders ${d.no}`,ic(d.ad))}${d.ust}${d.metin}${d.etkin}<h2>Bu dersin kelimeleri (${d.kel.length})</h2>${kelT(d.kel)}</section>`;
const G=/\[\[(.+?)\|(.+?)\]\]/g;
const resim=g=>`<svg class="sahne" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">${g()}</svg>`;
const sira=['05','03','01','04','02','06','07','08','09','10'],hik=sira.flatMap(n=>{const k=kitaplar.find(x=>x.id==n);return[0,1].map(y=>({k,y,s:k.s.slice(y*4,y*4+4)}))});
const hikaye=({k,y,s})=>{const w=s.flatMap(([,t])=>[...t.matchAll(G)].map(m=>[m[1],m[2]]));
 return`<section>${ust(k.renk,`${k.sv} · Hikâye · ${y+1}. oturum`,k.ad)}<p>${k.tr}. ${y?'Sayfa 5-8. Başlamadan önce ilk yarıyı 2-3 cümleyle hatırla.':'Sayfa 1-4.'}</p>${s.map(([g,t],i)=>`<div class="sayfa">${resim(g)}<h2>Sayfa ${y*4+i+1}</h2><div class="metin"><p>${t.replace(G,'<b>$1</b>')}</p></div><p class="gl">${[...t.matchAll(G)].map(m=>`<b>${m[1]}</b> = ${m[2]}`).join(' · ')}</p></div>`).join('')}<h2>Bu oturumun kelimeleri (${w.length})</h2>${kelT(w)}</section>
 <section>${ogr}${y?`<h3>Kitap soruları ve cevapları</h3><ol>${k.q.map(q=>`<li>${q[0]} → ${q[1]}</li>`).join('')}</ol><h3>Konuşma soruları (tek doğrusu yok)</h3><ol>${k.t.map(q=>`<li>${q}</li>`).join('')}</ol><h3>İlk yarının kelimeleri (tekrar)</h3><p>${k.s.slice(0,4).flatMap(([,t])=>[...t.matchAll(G)].map(m=>`${m[1]} (${m[2]})`)).join(', ')}</p>`:''}<h2>Öğretmene talimat</h2>${talimat(1)}</div></section>`};
const css=`@page{size:148mm 210mm;margin:13mm 12mm 14mm}*{box-sizing:border-box}:root{--ink:#1b1820;--vurgu:#c2472f;--su:#8fb9c6;--kagit:#fff;--soluk:#666}body{margin:0;font:11.6pt/1.5 Inter,Arial,sans-serif;color:#1b1820;-webkit-print-color-adjust:exact;font-feature-settings:"liga" 0,"calt" 0}
section{break-before:page}section:first-child{break-before:auto}header{color:#fff;padding:6mm 7mm;margin-bottom:5mm}header div{font-weight:600;font-size:11pt;opacity:.9}header h1{margin:1mm 0 0;font:700 20pt/1.15 Caladea,Georgia,serif}
h1{font:700 19pt/1.2 Caladea,Georgia,serif;margin:0 0 2mm}h2{font:700 14.5pt/1.25 Caladea,Georgia,serif;margin:6mm 0 2mm;break-after:avoid}h3{font-size:11.6pt;margin:4mm 0 1mm;break-after:avoid}p{margin:0 0 2.2mm}ul,ol{margin:0 0 2.5mm;padding-left:6.5mm}li{margin-bottom:1mm}
.metin{background:#f2f0ea;padding:4mm 5mm;margin:0 0 3mm;font:12.6pt/1.5 Caladea,Georgia,serif}.metin p:last-child{margin:0}table{border-collapse:collapse;width:100%;margin:0 0 3mm;font-size:10.6pt}tr{break-inside:avoid}td,th{border-bottom:.25mm solid #ccc;padding:1.2mm 1.5mm;text-align:left;vertical-align:top}
figure{margin:2mm 0 4mm;break-inside:avoid}.cizim{width:100%;max-width:105mm;display:block;margin:auto}.cizim text{font:600 12px Inter,sans-serif;fill:#1b1820}.cizim .k{font-weight:400;font-size:11px}
.kel{columns:2;column-gap:6mm;font-size:10.8pt}.kel div{break-inside:avoid;padding:.7mm 0 .7mm 7mm;text-indent:-7mm}.kel span{display:inline-block;width:7mm;text-indent:0;color:#777;font-size:9pt}
.ogr{font-size:10.4pt;line-height:1.45}.ogr h2{font-size:13.5pt}.ogr h3{font-size:10.8pt}.sahne{display:block;width:100%;height:66mm}.sayfa{break-inside:avoid;margin-bottom:5mm}.sayfa h2{margin:3mm 0 1.5mm}.gl{font-size:10.4pt}.kod{background:#f2f0ea;padding:4mm 5mm;margin:2mm 0 4mm}
.ic li{margin-bottom:.6mm}`;
const belge=(b,t)=>`<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${t}</title><style>${css}</style><body>${b}</body></html>`;
const isler=[];const dos=a=>a.replace(/[\/:?“”"]/g,' ').replace(/\s+/g,' ').trim();let n=0;const sirali=[];
const ekle=(ad,b)=>{n++;const f=`${String(n).padStart(2,'0')} - ${dos(ad)}`;sirali.push(f);isler.push([`1 - Dersler (sırayla)/${f}.pdf`,belge(b,ad)])};
const dersDos=(d,i)=>ders(d,i)+`<section>${ogr}<h2>Cevaplar</h2>${d.cevap}${tekrar(i)}<h2>Öğretmene talimat</h2>${talimat(0)}</div></section>`;
const kisaAd=s=>s.replace(/ \(.*/,'');
for(const sv of['A1','A2']){dersler.forEach((d,i)=>{if(d.sv==sv)ekle(`${sv} Ders ${d.no} - ${kisaAd(d.ad)}`,dersDos(d,i))});hik.filter(h=>h.k.sv==sv).forEach(h=>ekle(`${sv} Hikaye - ${h.k.ad} ${h.y+1}`,hikaye(h)));
 isler.push([`2 - Tam kitaplar/${sv} Ders Kitabı.pdf`,belge(`<section>${ust(RENK[sv],'Sesli öğretmen sürümü',`İngilizce ${sv} Ders Kitabı`)}<p>${dersler.filter(d=>d.sv==sv).length} ders, ${dersler.filter(d=>d.sv==sv).reduce((a,d)=>a+d.kel.length,0)} kelime. Her dersin sonunda o dersin kelimeleri, cevapları ve önceki derslerin tekrarı var.</p><h2>Dersler</h2><ol class="ic">${dersler.filter(d=>d.sv==sv).map(d=>`<li>${ic(d.ad)}</li>`).join('')}</ol></section>`+dersler.map((d,i)=>d.sv==sv?ders(d,i)+`<div class="ogr"><h2>${d.sv} Ders ${d.no}: cevaplar ve tekrar</h2>${d.cevap}${tekrar(i)}</div>`:'').join(''),`${sv} Ders Kitabı`)])}
isler.push(['0 - ÖNCE BUNU OKU.pdf',belge(`<section>${ust('#2b2b33','Kurulum ve kullanım','Gemini ile sesli İngilizce dersi')}
<h2>Her derste ne yapacaksın?</h2><ol><li>Gemini’yi aç, <b>yeni sohbet</b> başlat. <b>Sohbet</b> seçili olsun, Görev değil.</li><li><b>+</b> işaretine bas, “1 - Dersler” klasöründen sıradaki <b>tek</b> dosyayı ekle.</li><li>Aşağıdaki başlatma mesajını yapıştır ve gönder.</li><li>Gemini cevap yazınca, <b>aynı sohbetin içinde</b> sağdaki konuşma simgesine bas. Ders sesli başlar.</li><li>Bitince sesli konuşmayı kapat, sohbete <b>ders kartı</b> yaz. Gelen kartı kopyala; sonraki derste başlatma mesajının altına yapıştır.</li></ol>
<h2>Başlatma mesajı</h2><div class="kod">${BASLAT}</div>
<h2>Konuşurken işe yarayan sözler</h2><ul>${KOMUT.map(([a,t])=>`<li><b>${a}</b>: ${t}</li>`).join('')}</ul>
<h2>Sesi yavaşlat</h2><p>Ayarlar › Ses › Gemini’nin sesi bölümünde hız çubuğu varsa 0,75 yap. Bu ayar yeni geldiği için sende henüz görünmeyebilir. O zaman ders başında “çok yavaş konuş” de.</p>
<h2>Ders uzun gelirse</h2><p>Bir ders yaklaşık 60-65 dakika ve dört bölüm. İki akşama bölebilirsin: ilk akşam Bölüm 1-2, ikinci akşam Bölüm 3-4. İkinci akşam aynı dosyayı yeni sohbete ekle ve “Bölüm 3’ten devam” de.</p>
<h2>Gemini dosyayı unutursa</h2><p>Uydurmaya ya da konudan sapmaya başlarsa sesi kapat, “Dosyadaki Bölüm 2’yi uygula” yaz, sonra sesi yeniden aç. Düzelmezse yeni sohbet aç ve kaldığın bölümü söyle.</p><h2>“2 - Tam kitaplar” ne işe yarar?</h2><p>Kendin okumak ve geri dönüp bakmak için. Bütün programı tek seferde vermek istersen Gemini’de bir not defteri (Notebook) açıp bu klasördeki kitapları kaynak, “Tam program talimatı” metnini de talimat olarak ekleyebilirsin. Sesli derste ilk tercih yine tek ders dosyasıdır: dosya kısa oldukça Gemini’nin konudan sapma ihtimali azalır.</p></section>
<section><h1>Program</h1><p>66 dosya, sırayla. Yaptığını işaretle.</p><div class="kel" style="columns:1;font-size:10pt">${sirali.map(x=>`<div style="padding:.35mm 0;text-indent:0">☐ ${x}</div>`).join('')}</div></section>`,'Önce bunu oku')]);
fs.rmSync(cik,{recursive:true,force:true});for(const d of['1 - Dersler (sırayla)','2 - Tam kitaplar'])fs.mkdirSync(cik+'/'+d,{recursive:true});
fs.writeFileSync(cik+'/Başlatma mesajı.txt',BASLAT+'\n');fs.writeFileSync(cik+'/2 - Tam kitaplar/Tam program talimatı (prompt).txt',duzMetin('tam')+'\n');
for(const k of kitaplar)fs.copyFileSync(`${kok}../hikayeler/klasikler/${k.id} - ${k.sv} - ${k.ad}.pdf`,`${cik}/2 - Tam kitaplar/Hikaye ${k.id} - ${k.sv} - ${k.ad}.pdf`);
const {chromium}=createRequire(import.meta.url)('playwright');const br=await chromium.launch();
await Promise.all([0,1,2,3].map(async()=>{const p=await br.newPage();let j;while(j=isler.shift()){await p.setContent(j[1]);await p.evaluate(()=>document.fonts.ready);await p.pdf({path:cik+'/'+j[0],preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span></div>'})}}));await br.close();console.log(n,'ders dosyası');
