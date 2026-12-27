/* Uydurma deneme çizimi üretir: L planlı bina, tek paftada vaziyet, bodrum, zemin, 1-3. kat, kesit (cm). */
const o=[];const P=(...a)=>o.push(a.join('\n'));let ox=0,oy=0,S=100;const X=x=>((x+ox)*S).toFixed(3),Y=y=>((y+oy)*S).toFixed(3);
const line=(l,a,b,c,d)=>P(0,'LINE',8,l,10,X(a),20,Y(b),11,X(c),21,Y(d));const poly=(l,p,c=1)=>{P(0,'LWPOLYLINE',8,l,90,p.length,70,c);p.forEach(q=>P(10,X(q[0]),20,Y(q[1])))};
const text=(x,y,t,h=0.25,l='YAZI')=>P(0,'TEXT',8,l,10,X(x),20,Y(y),40,h*S,1,t);const arc=(l,x,y,r,a,b)=>P(0,'ARC',8,l,10,X(x),20,Y(y),40,r*S,50,a,51,b);
// duvar: çift çizgi; açıklıklar [t0,t1,'p'|'k']
function wall(x0,y0,x1,y1,t,ac=[]){const L=Math.hypot(x1-x0,y1-y0),dx=(x1-x0)/L,dy=(y1-y0)/L,nx=-dy*t/2,ny=dx*t/2,q=(s,k)=>[x0+dx*s+nx*k,y0+dy*s+ny*k];let s=0;const seg=(a,b)=>{if(b-a<0.01)return;for(const k of[1,-1])line('A-DUVAR',...q(a,k),...q(b,k));line('A-DUVAR',...q(a,1),...q(a,-1));line('A-DUVAR',...q(b,1),...q(b,-1))};
 ac.sort((a,b)=>a[0]-b[0]).forEach(([a,b,k])=>{seg(s,a);if(k==='p')for(const z of[1,0,-1])line('A-PENCERE',...q(a,z),...q(b,z));else{const h=q(a,0),r=b-a,A=Math.atan2(dy,dx)*180/Math.PI;arc('A-KAPI',...h,r,(A+360)%360,(A+90+360)%360);line('A-KAPI',...h,h[0]-dy*r,h[1]+dx*r)}s=b});seg(s,L)}
// L plan: 24x10 + 10x8 kanat; dış yüz ölçüsü. t=0.25
const T=0.25,h=T/2;const dis=[[0,0],[24,0],[24,18],[14,18],[14,10],[0,10]];
function kat(b){const p=(...a)=>a.map(x=>[x,x+1.6,'p']);if(b==='bodrum'){for(let i=0;i<6;i++){const a=dis[i],c=dis[(i+1)%6];line('A-DUVAR',...a,...c)}const ic=[[.25,.25],[23.75,.25],[23.75,17.75],[14.25,17.75],[14.25,9.75],[.25,9.75]];ic.forEach((a,i)=>line('A-DUVAR',...a,...ic[(i+1)%6]))}
 else{wall(0,h,24,h,T,b==='zemin'?[...p(2,6,16,20),[11,12.6,'k']]:p(2,5.5,10,15.5,20));wall(24-h,T,24-h,18-T,T,p(1.5,8,13));wall(24,18-h,14,18-h,T,p(2,6));wall(14+h,18-T,14+h,10-T,T,p(3));wall(14,10-h,0,10-h,T,p(2,6,10));wall(h,10-T,h,T,T,p(4));
 // iç: koridor duvarları
 wall(T,4.5,24-T,4.5,0.1,[[3,3.9,'k'],[9,9.9,'k'],[16,16.9,'k'],[20.5,21.4,'k']]);wall(T,6,14.2,6,0.1,[[3,3.9,'k'],[9,9.9,'k']]);wall(8,T,8,4.45,0.1);wall(15,T,15,4.45,0.1);wall(19,T,19,4.45,0.1);wall(7,6.05,7,9.75,0.1);
 text(3,2,'SALON');text(10.5,2,b==='zemin'?'GİRİŞ HOLÜ':'YATAK ODASI');text(16.3,2,'MUTFAK');text(20.5,2,'BANYO');text(6,5.1,'KORİDOR');text(3,8,'YATAK ODASI');text(10,8,'OTURMA ODASI');text(3,7.4,'18.45 m2',0.18)
 // merdiven
 for(let i=0;i<9;i++){line('A-MERDIVEN',19,10+i*0.28,20.4,10+i*0.28);line('A-MERDIVEN',20.6,10+i*0.28,22,10+i*0.28)}text(16,12,'MERDİVEN HOLÜ')}
 [[.4,.4],[8,.4],[16,.4],[23.6,.4],[.4,9.6],[8,9.6],[14.4,9.6],[23.6,9.6],[14.4,17.6],[23.6,17.6]].forEach(([x,y])=>poly('S-KOLON',[[x-.25,y-.25],[x+.25,y-.25],[x+.25,y+.25],[x-.25,y+.25]]));
 if(b==='normal')poly('A-BALKON',[[2,-1.5],[7,-1.5],[7,0],[2,0]]);
 line('A-OLCU',-2,-3,26,-3);}
P(0,'SECTION',2,'HEADER',9,'$INSUNITS',70,5,0,'ENDSEC',0,'SECTION',2,'ENTITIES');
const at=(x,y,t,f,w=24)=>{ox=x;oy=y;f();text(w/2-4,-4.5,t,0.5,'BASLIK')};
at(0,0,'BODRUM KAT PLANI',()=>{kat('bodrum');text(8,5,'OTOPARK')});at(45,0,'ZEMİN KAT PLANI',()=>kat('zemin'));at(90,0,'1-3. KAT PLANI',()=>kat('normal'));
at(0,-70,'VAZİYET PLANI',()=>{const a=20*Math.PI/180,D=([x,y])=>[18+x*Math.cos(a)-y*Math.sin(a),8+x*Math.sin(a)+y*Math.cos(a)];poly('PARSEL',[[0,0],[52,3],[50,40],[2,38]]);poly('BINA OTURUM',dis.map(D));text(5,34,'ADA 1 PARSEL 2')},52);
at(90,-70,'A-A KESİTİ',()=>{[-3.2,0,3.8,6.8,9.8,12.8].forEach(z=>{line('A-DUVAR',0,z+4,24,z+4);line('A-DUVAR',0,z+3.85,24,z+3.85);text(25,z+4,z===0?'±0.00':(z>0?'+':'-')+Math.abs(z).toFixed(2))});line('A-DUVAR',0,.8,0,16.8);line('A-DUVAR',24,.8,24,16.8);text(25,18,'+13.90')});
P(0,'ENDSEC',0,'EOF');module.exports=o.join('\n')+'\n';
