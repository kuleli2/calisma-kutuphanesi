// Klasikler için siluet çizim takımı. Tuval 600x400; kişilerin ayağı 0,0'da, boyu ~165, sağa bakar.
let K='#14121c';export const murekkep=c=>{K=c};
export const boya=(c,f)=>{const e=K;K=c;const g=f();K=e;return g}; // f'yi başka renkle çizer
export const at=(x,y,s,g,ters)=>`<g transform="translate(${x} ${y}) scale(${ters?-s:s} ${s})">${g}</g>`;
export const e=(x,y,a,b,f=K,z='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${z}/>`;
export const p=(d,f=K,z='')=>`<path d="${d}" fill="${f}" ${z}/>`;
export const l=(d,w=3,c=K,z='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${z}/>`;
export const r=(x,y,w,h,f=K,q=0,z='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${z}/>`;
export const don=(a,x,y,g)=>`<g transform="rotate(${a} ${x} ${y})">${g}</g>`;
const V=(x,y,a,n)=>[x+Math.sin(a*Math.PI/180)*n,y+Math.cos(a*Math.PI/180)*n],f1=n=>n.toFixed(1),L=(a,b,w,c)=>l(`M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`,w,c);
const SAP={ // baş merkezi 0,0; yarıçap ~11
 silindir:()=>r(-11,-34,22,26,K,1)+r(-18,-10,36,4,K,2),melon:()=>p('M-13 -7Q-12 -23 0 -23Q12 -23 13 -7Z')+r(-18,-9,36,4,K,2),
 avci:()=>p('M-13 -5Q-13 -20 0 -20Q13 -20 13 -5L22 -2Q20 -7 13 -7L-13 -7Q-20 -7 -22 -1Z')+e(0,-20,3,2.5),uckose:()=>p('M-22 -6Q-12 -24 0 -17Q12 -26 22 -5Q0 -12 -22 -6Z'),
 kavuk:()=>e(-1,-15,18,12)+p('M-9 -22Q0 -38 9 -22Z'),migfer:()=>p('M-13 4Q-15 -17 0 -17Q14 -17 13 -2L8 -2L7 6L2 -4Z')+p('M-20 -4Q-16 -32 10 -26Q-4 -24 -8 -14L-14 2Z'),bere:()=>p('M-13 -5Q-14 -19 2 -18Q16 -16 14 -6Z'),fotr:()=>p('M-12 -7L-9 -20Q0 -16 9 -20L12 -7Z')+e(0,-7,21,3.5),bone:()=>p('M-15 6Q-18 -18 2 -18Q14 -16 13 -5L4 -8Q-4 -2 -6 10Z'),kiz:()=>'' ,bandana:()=>p('M-12 -4Q-11 -15 1 -15Q12 -13 12 -5L-12 -3L-22 4L-19 -4Z')};
export function kisi(o={}){const c=o.renk||K,H=o.otur?44:82,hip=[0,-H],le=o.egil||0,om=V(0,-H,180-le,54),bas=V(om[0],om[1],180-le-(o.basegim||0),23);
 const kol=([a,b],w)=>{const d=V(om[0],om[1]+4,a,29),h=V(d[0],d[1],b,27);return[L([om[0],om[1]+4],d,w,c)+L(d,h,w-2,c)+e(h[0],h[1],4.6,4.6,c),h]};
 const bac=([a,b],w)=>{const d=V(hip[0],hip[1],a,o.otur?38:41),h=V(d[0],d[1],b,o.otur?42:39);return L(hip,d,w,c)+L(d,h,w-4,c)+e(h[0]+5,h[1]+1,9,4,c)};
 const [k1,h1]=kol(o.k1||[-8,4],10),[k2,h2]=kol(o.k2||[8,14],10);let g='';
 if(o.pelerin)g+=p(`M${om[0]-10} ${om[1]-6}Q${om[0]-46-(o.ruzgar||0)} ${-H*.7} ${-30-(o.ruzgar||0)*1.6} -4L20 -4Q${om[0]+14} ${-H} ${om[0]+10} ${om[1]-4}Z`,o.pelerin===1?c:o.pelerin);
 g+=k2+bac(o.b2||(o.otur?[84,4]:[-7,-5]),14)+bac(o.b1||(o.otur?[90,0]:[7,3]),14);
 g+=L(hip,om,25,c)+L([om[0]-7,om[1]+2],[om[0]+7,om[1]+2],17,c);
 const et=o.palto?[20,o.palto===1?-34:o.palto]:o.elbise?[31,-3]:0;if(et)g+=p(`M${om[0]-15} ${om[1]}L${-13} ${-H+4}L${-et[0]-(o.ruzgar||0)} ${et[1]}Q0 ${et[1]+5} ${et[0]} ${et[1]}L13 ${-H+4}L${om[0]+15} ${om[1]}Z`,c);
 if(o.gobek)g+=e(9,-H-16,16,20,c);
 g+=L(om,bas,10,c);let b=e(0,0,10.5,12.5,c)+p('M8 -4L15 3L9 6Z',c)+p('M-2 6L9 8L6 14L-6 11Z',c);
 if(o.sac==='uzun')b+=p('M-12 -4Q-10 -16 2 -14Q-2 10 -9 32Q-20 26 -15 8Z',c);if(o.sac==='topuz')b+=e(-12,-7,7,7,c);if(o.sac==='daginik')b+=p('M-15 8L-19 0L-14 -4L-18 -13L-9 -12L-8 -20L0 -14L8 -19L9 -9L12 -4Z',c);
 if(o.sakal)b+=p(`M-6 5L11 4Q13 ${10+o.sakal*8} 3 ${14+o.sakal*12}Q-7 ${8+o.sakal*8} -6 5Z`,c);if(o.piposu)b+=l('M11 7l12 5',2.5,c)+p('M21 6h7v9h-7z',c);
 if(o.sapka)b+=SAP[o.sapka]();if(o.boynuz)b+=o.boynuz;
 g+=`<g transform="translate(${f1(bas[0])} ${f1(bas[1])}) rotate(${le+(o.basegim||0)})">${b}</g>`+k1;
 if(o.tut)g+=at(h1[0],h1[1],1,o.tut);if(o.tut2)g+=at(h2[0],h2[1],1,o.tut2);return g}
export const yat=(x,y,s,o,yon=-90)=>`<g transform="translate(${x} ${y}) rotate(${yon}) scale(${s})">${kisi({k1:[0,0],k2:[0,0],b1:[1,0],b2:[-1,0],...o})}</g>`;
export const YURU={b1:[24,10],b2:[-20,-34],k1:[-22,-6],k2:[22,40]},KOS={egil:16,b1:[52,-6],b2:[-28,-78],k1:[-40,30],k2:[48,110]};
// ---- zemin ve ışık
let sayac=0;
export const gok=(a,b,c)=>{const i='g'+(++sayac);return `<defs><linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/>${c?`<stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>`:`<stop offset="1" stop-color="${b}"/>`}</linearGradient></defs><rect width="600" height="400" fill="url(#${i})"/>`};
export const isik=(x,y,R,c,o=.8)=>{const i='i'+(++sayac);return `<defs><radialGradient id="${i}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${R}" fill="url(#${i})"/>`};
export const ay=(x,y,R,c)=>isik(x,y,R*2.4,c,.45)+e(x,y,R,R,c);
export const yildiz=(c='#fff',n=34)=>Array.from({length:n},(_,i)=>e((i*137)%600,(i*59)%190,1.3+i%3*.4,1.3+i%3*.4,c,'opacity=".75"')).join('');
export const tepe=(y,c,s=0)=>p(`M0 ${y}C${90+s} ${y-46} ${170+s} ${y-30} ${270+s} ${y-6}S${450+s*.5} ${y-54} 600 ${y-16}V400H0Z`,c);
export const daglar=(y,c,h=110)=>p(`M0 ${y}L70 ${y-h*.6}L120 ${y-h*.3}L210 ${y-h}L280 ${y-h*.4}L350 ${y-h*.8}L430 ${y-h*.25}L510 ${y-h*.9}L600 ${y-h*.35}V400H0Z`,c);
export const duz=(y,c=K)=>r(0,y,600,400-y,c);
export const deniz=(y,c,k)=>duz(y,c)+Array.from({length:16},(_,i)=>l(`M${(i*83)%600} ${y+14+i*8%(390-y)}h${24+i%4*14}`,2,k,'opacity=".6"')).join('');
export const yagmur=c=>Array.from({length:60},(_,i)=>l(`M${(i*71)%640} ${(i*47)%390}l-9 24`,1.5,c,'opacity=".5"')).join('');
export const kar=(n=60)=>Array.from({length:n},(_,i)=>e((i*97)%600,(i*61)%390,1.5+i%3,1.5+i%3,'#fff','opacity=".85"')).join('');
export const sis=(y,c,o=.35)=>e(150,y,260,16,c,`opacity="${o}"`)+e(460,y+22,280,18,c,`opacity="${o}"`);
export const simsek=(x,c='#fff')=>p(`M${x} 0L${x-34} 92L${x-10} 90L${x-46} 190L${x+24} 74L${x} 76L${x+30} 0Z`,c);
export const sehir=(y,c,pen,t=0)=>{const w=[44,30,52,36,60,34,48,40,56,30,50,44,38,54];let x=-10,o='';w.forEach((a,i)=>{const h=60+((i*37+t)%5)*17;o+=r(x,y-h,a+1,h+2,c)+(i%2?p(`M${x} ${y-h+1}l${a/2} -20 ${a/2} 20z`,c):r(x+6,y-h-15,9,16,c)+r(x+a-14,y-h-10,8,12,c));if(pen)for(let k=0;k<3;k++)if((i*3+k+t)%4<2)o+=r(x+8+(k%2)*15,y-h+14+k*18,7,10,pen);x+=a});return o};
export const saatkule=(c,pen)=>r(-17,-190,34,192,c)+p('M-21 -190L0 -238L21 -190Z',c)+e(0,-168,12,12,pen)+l('M0 -168V-176M0 -168L5 -164',2,c)+r(-21,-150,42,4,c);
export const oda=(a,b,zem)=>gok(a,b)+duz(322,zem)+r(0,314,600,8,zem);
export const pencere=(x,y,w,h,c,k,ic='')=>r(x,y,w,h,c)+ic+l(`M${x} ${y}h${w}v${h}h${-w}zM${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}`,6,k);
export const kapi=(x,y,w,h,k,acik)=>r(x-7,y-7,w+14,h+7,k)+(acik?r(x,y,w,h,acik):l(`M${x+8} ${y+12}h${w-16}v${h*.38}h${16-w}zM${x+8} ${y+h*.52}h${w-16}v${h*.38}h${16-w}z`,2,'#fff','opacity=".18"'));
export const raf=(x,y,w,c)=>[0,1,2].map(j=>r(x,y+j*44,w,5,c)+Array.from({length:Math.floor(w/13)},(_,i)=>r(x+3+i*13,y+j*44-24-(i*7+j)%4*3,9,24+(i*7+j)%4*3,c)).join('')).join('');
// ---- nesneler (taban 0,0; K renginde)
export const N={
 masa:(w=150,k)=>r(-w/2,-66,w,8,k||K,1)+r(-w/2+8,-60,8,60,k||K)+r(w/2-16,-60,8,60,k||K),sandalye:()=>r(-22,-96,7,96)+r(-22,-46,46,8)+r(17,-40,7,40),
 yatak:(w=210)=>r(-w/2-8,-84,10,84)+r(w/2-2,-60,10,60)+r(-w/2,-44,w,22)+r(-w/2,-24,w,8),
 mum:(v='#ffd98a')=>r(-3,-22,6,22)+r(-9,-2,18,3)+p('M0 -42q8 11 0 18q-8 -7 0 -18z',v),lamba:(v='#ffd98a')=>l('M0 -30V-18',2)+r(-9,-18,18,24,v,2)+l('M-9 -18h18v24h-18zM0 -18v24',2.5),
 gemi:(k,y)=>{const c=k||K,s=y||c;return p('M-92 -26H86L112 -40L88 8H-72Q-88 -4 -92 -26Z',c)+l('M-46 -26V-150M12 -26V-172M62 -26V-136M86 -32L140 -58',4.5,c)+p('M-46 -146Q-14 -120 -46 -98ZM-46 -92Q-6 -66 -46 -38ZM12 -166Q52 -138 12 -112ZM12 -104Q60 -74 12 -38ZM62 -130Q92 -106 62 -86ZM62 -78Q98 -58 62 -36Z',s)},
 enkaz:()=>don(-20,0,0,p('M-92 -26H40L20 8H-72Q-88 -4 -92 -26Z')+l('M-46 -26V-112M-46 -80l34 26M4 -26V-90',5)+p('M-46 -108Q-20 -88 -46 -70Z')),
 vapur:()=>p('M-120 -28H112L96 10H-104Z')+r(-70,-52,124,26)+r(-30,-96,18,46)+r(14,-96,18,46)+l('M-94 -28V-110M80 -28V-110M-94 -108L80 -108',2.5)+p('M-24 -98Q-50 -128 -90 -122Q-60 -140 -14 -110ZM22 -98Q0 -132 -40 -140Q0 -148 32 -108Z',K,'opacity=".55"'),
 kayik:()=>p('M-60 -16Q0 4 62 -18L48 8H-46Z'),kanca:l('M0 0V20q0 8 8 4',3.5),
 palmiye:(h=150)=>l(`M0 0Q14 ${-h/2} -8 ${-h}`,10)+[[-60,-14],[-52,-44],[-14,-62],[34,-50],[52,-18],[44,18],[-48,18]].map(([x,y])=>p(`M-8 ${-h}Q${x*.5-8} ${-h+y-16} ${x-8} ${-h+y+10}Q${x*.5} ${-h+y*.5+4} -8 ${-h}Z`)).join(''),
 agac:(h=170)=>l(`M0 0Q-6 ${-h*.4} 2 ${-h*.62}M0 ${-h*.4}L-44 ${-h*.8}M2 ${-h*.6}L40 ${-h*.92}M2 ${-h*.6}L-12 ${-h}M-28 ${-h*.66}L-58 ${-h*.62}M24 ${-h*.8}L54 ${-h*.72}M-8 ${-h*.84}L-28 ${-h}`,5)+l(`M0 0V${-h*.45}`,13),
 yaprakli:()=>r(-9,-70,18,72)+e(0,-108,52,46)+e(-34,-86,30,26)+e(36,-88,32,28),cam:(h=150)=>p(`M0 ${-h}L${h*.2} ${-h*.62}H${h*.1}L${h*.27} ${-h*.32}H${h*.13}L${h*.33} 0H${-h*.33}L${-h*.13} ${-h*.32}H${-h*.27}L${-h*.1} ${-h*.62}H${-h*.2}Z`),
 kulube:()=>r(-52,-64,104,64)+p('M-72 -58L0 -112L72 -58Z')+l('M-92 0V-34M-78 0V-38M78 0V-38M92 0V-34M-96 -20h28M70 -20h28',6),
 sandik:(v='#ffd35c',acik)=>r(-36,-36,72,36,K,3)+(acik?p('M-36 -36L-46 -68Q-4 -84 28 -62L36 -36Z')+Array.from({length:11},(_,i)=>e(-28+i*5.6,-37-i%3*4,6,5,v)).join(''):p('M-38 -38Q-38 -60 0 -60Q38 -60 38 -38Z'))+r(-5,-32,10,10,v,1),
 at:(b)=>e(0,-74,46,20)+p('M28 -84L56 -132L66 -136L64 -128L84 -108L78 -100L60 -106L46 -62Z')+(b||l('M-34 -64L-40 -34L-34 0M-22 -62L-20 -32L-26 0M26 -62L30 -32L26 0M38 -64L46 -34L42 0',8))+l('M-44 -80Q-66 -66 -58 -30',9)+l('M30 -88L56 -128',9),
 esek:()=>e(0,-54,38,18)+p('M24 -60L44 -88L40 -112L50 -92L58 -112L56 -88L74 -68L66 -62L50 -70L36 -46Z')+l('M-28 -46V0M-18 -46V0M20 -46V0M30 -46V0',7)+l('M-36 -58Q-48 -44 -44 -26',4),
 fil:()=>e(0,-92,72,46)+e(68,-112,32,32)+l('M92 -108Q114 -80 102 -34Q100 -22 110 -20',15)+l('M-46 -70V0M-24 -66V0M26 -66V0M46 -70V0',21)+l('M-70 -100Q-86 -78 -82 -50',4)+p('M50 -138Q28 -128 38 -92Q56 -92 64 -112Z','#fff','opacity=".14"')+p('M88 -88Q100 -80 112 -88L108 -80Q98 -74 86 -82Z','#fff','opacity=".7"'),
 tren:(v)=>r(-190,-70,92,52,K,3)+r(-92,-70,92,52,K,3)+[-180,-154,-128,-82,-56,-30].map(x=>r(x,-60,16,18,v)).join('')+r(8,-82,34,66)+r(4,-88,44,8)+r(40,-60,66,42,K,8)+r(84,-90,13,34)+r(80,-94,21,6)+e(60,-62,9,9)+[-174,-114,-76,-16].map(x=>e(x,-10,10,10)).join('')+[26,60,92].map(x=>e(x,-13,14,14)).join('')+p('M104 -22L126 0H98Z')+p('M90 -96Q60 -140 0 -134Q-70 -128 -120 -150Q-60 -168 20 -152Q90 -146 98 -98Z',K,'opacity=".45"'),
 tahtaat:()=>r(-80,-14,160,9)+[-58,0,58].map(x=>e(x,0,14,14)).join('')+l('M-52 -14L-46 -100M-26 -14L-32 -100M30 -14L34 -100M56 -14L48 -100',13)+p('M-70 -150Q0 -166 56 -152L62 -92Q0 -78 -66 -92Z')+p('M36 -140L74 -222L86 -234L88 -220L122 -186L112 -172L88 -184L66 -118Z')+l('M-68 -144Q-96 -120 -84 -70',12)+l('M36 -146L72 -222',12)+l('M-60 -128H58M-62 -108H58M-30 -156V-88M4 -160V-86M34 -156V-90',1.6,'#fff','opacity=".25"'),
 sur:()=>r(-150,-100,300,100)+Array.from({length:12},(_,i)=>r(-150+i*26,-114,15,16)).join('')+[-150,-40,40,112].map(x=>r(x-8,-150,46,150)+r(x-12,-162,12,16)+r(x+8,-162,12,16)+r(x+28,-162,12,16)).join(''),
 sato:(v)=>p('M-120 0L-90 -46L-40 -58L40 -58L96 -40L126 0Z')+[[-62,-150,30],[-24,-196,38],[24,-168,30],[58,-120,24]].map(([x,y,w])=>r(x,y,w,-y-30)+p(`M${x-5} ${y+1}L${x+w/2} ${y-46}L${x+w+5} ${y+1}Z`)+r(x+w/2-3,y+16,6,12,v||'#ffd98a')).join(''),
 araba:()=>r(-48,-74,80,46,K,9)+r(-36,-66,20,20,'#fff',2,'opacity=".35"')+r(-6,-66,20,20,'#fff',2,'opacity=".35"')+[-34,20].map(x=>`<circle cx="${x}" cy="-17" r="16" fill="none" stroke="${K}" stroke-width="4"/>`+l(`M${x-15} -17h30M${x} -32v30`,2)).join('')+l('M32 -46L74 -58',4)+at(120,0,.8,N.at()),
 yarasa:(s=1)=>at(0,0,s,p('M0 -6Q10 -26 30 -20Q48 -16 58 -2Q44 -8 38 4Q28 -4 20 6Q10 0 0 14Q-10 0 -20 6Q-28 -4 -38 4Q-44 -8 -58 -2Q-48 -16 -30 -20Q-10 -26 0 -6Z')+p('M-6 -6l-1 -12 7 6 7 -6 -1 12z')),
 kurt:()=>e(0,-40,32,13)+p('M20 -46L44 -74L42 -86L52 -78L74 -66L70 -60L54 -58L38 -32Z')+l('M-24 -34L-28 0M-14 -34V0M18 -34V0M26 -36L30 0',6)+l('M-30 -44Q-50 -40 -54 -22',8),
 tabut:(w=170)=>p(`M${-w/2} -30L${-w/2+34} -46H${w/2-10}L${w/2} -30L${w/2-10} -6H${-w/2+34}Z`),mezar:()=>r(-17,-46,34,46,K,14),hac:()=>l('M0 0V-54M-16 -38H16',7),
 yilan:(v)=>l('M0 0q-16 12 0 24t0 24 0 22 10 14',6,v||K)+e(12,86,6,4.5,v||K),sise:(v='#7fd6c0')=>p('M-5 -34h10v12l12 20q2 4 -3 4h-28q-5 0 -3 -4l12 -20z',K)+p('M-10 -8h20l5 8q0 1 -2 1h-26q-2 0 -2 -1z',v),
 kitap:()=>p('M-16 -4L0 0L16 -4V8L0 12L-16 8Z'),mektup:(c='#fff')=>r(-10,-7,20,14,c,1),kilic:l('M-8 10L42 -44',4)+l('M-8 -8L10 8',4),tabanca:p('M-4 -4H24V2H8L4 14H-4Z'),kazma:l('M0 20V-34',4)+l('M-22 -26Q0 -44 22 -26',5),baston:l('M0 -2L6 62',4),kurek:l('M0 26V-40',4)+p('M-8 24h16v14q-8 8 -16 0z'),
 papagan:(v='#d8493c')=>e(0,-10,6,10,v)+e(3,-22,5.5,5.5,v)+p('M7 -24l6 4 -6 2z')+l('M-3 -2L-9 16',4,v),
 kazan:(v)=>p('M-34 -40H34Q38 0 0 0Q-38 0 -34 -40Z',v||K)+r(-38,-46,76,7,v||K,3)+l('M-34 -34q-14 0 -10 14M34 -34q14 0 10 14',4,v||K),duman:(c='#fff')=>l('M-10 0q-12 -16 0 -30t0 -30M10 -4q-12 -16 0 -30t0 -26',4,c,'opacity=".5"'),
 kayalik:()=>p('M-90 0L-70 -40L-44 -52L-24 -90L10 -76L34 -40L70 -28L92 0Z'),buz:()=>p('M-110 0L-84 -60L-56 -40L-20 -120L14 -58L46 -88L84 -24L112 0Z','#dff0f6')+p('M-20 -120L14 -58L4 0H-40Z','#9cc3d3'),
 parmaklik:(w=90,h=90)=>l(Array.from({length:5},(_,i)=>`M${-w/2+i*w/4} 0V${-h}`).join('')+`M${-w/2-6} 0h${w+12}M${-w/2-6} ${-h}h${w+12}`,6),
 kuzgun:p('M0 0Q10 -14 24 -8L32 -6L24 -2Q10 8 -16 6Z'),kusak:l('M0 0q10 -8 18 0q8 -8 18 0',2.5),ayakizi:p('M-6 0Q-9 -18 0 -20Q8 -18 6 -4Q4 8 0 8Q-5 8 -6 0Z'),
 ayna:(c)=>r(-30,-150,60,142,K,4)+r(-23,-143,46,128,c||'#cfd9e0',2)+l('M-26 0L-20 -10M26 0L20 -10',5),
};
