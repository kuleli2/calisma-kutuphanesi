// Sahnenin gölgelendirici parçaları.
export const GURULTU = `
float hs(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gr(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// Kürenin içindeki gök: arka yarı, yıldızlar ve gerçek evresiyle ay.
export const GOK = {
  vertexShader: `varying vec3 vY; void main(){ vY=normalize(mat3(modelViewMatrix)*position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vY; uniform vec3 uUst,uAlt; uniform float uGece,uEvre,uT,uPus; ${GURULTU}
  void main(){ vec3 d=normalize(vY); float h=clamp(d.y*.95+.32,0.,1.); vec3 c=mix(uAlt,uUst,pow(h,.75));
   vec3 bp=vec3(d.x*2.3+uT*.008,d.y*5.2,1.3); float bul=smoothstep(.46,.78,gr(bp)*.5+gr(bp*2.1+3.)*.27+gr(bp*4.3+7.)*.15+gr(bp*8.7)*.08); c=mix(c,mix(uAlt,vec3(1.),.35*(1.-uGece)),bul*.35*h);
   c=mix(c,uAlt*1.05,uPus*.35);
   vec2 q=d.xy*34., g=floor(q); float s=hs(vec3(g,7.)); vec2 o=vec2(hs(vec3(g,2.)),hs(vec3(g,3.)))*.6+.2; float y=smoothstep(.09,.0,length(fract(q)-o))*step(.8,s);
   c+=y*uGece*(.55+.45*sin(uT*(1.+s*2.)+s*40.))*smoothstep(.1,.4,h)*smoothstep(.95,.88,length(d.xy))*vec3(.85,.92,1.);
   vec2 m=(d.xy-vec2(-.47,.52))/.085; float r=length(m); if(r<1.6){ float yuz=smoothstep(1.,.94,r); float z=sqrt(max(0.,1.-r*r)); float a=uEvre*6.28318;
     float ay=smoothstep(-.06,.12,dot(vec3(m,z),vec3(sin(a),0.,-cos(a)))); float leke=.82+.18*gr(vec3(m*2.6,9.));
     c=mix(c,mix(uUst*1.25+.01,vec3(1.,.96,.86)*leke*1.15,ay),yuz*uGece); }
   c+=vec3(.55,.6,.7)*uGece*.16*(.5-.5*cos(uEvre*6.28318))*exp(-max(0.,r-1.)*1.15)*step(1.,r);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }` };

// Cam: kenarda parlayan ince kabuk ve pencere yansıması.
export const CAM_G = {
  vertexShader: `varying vec3 vN,vP; void main(){ vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vP=-normalize(p.xyz); gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec3 vN,vP; uniform float uGece; uniform vec3 uAlt;
  float kare(vec2 p,vec2 b){ vec2 d=abs(p)-b; return smoothstep(.012,-.012,max(d.x,d.y)); }
  void main(){ vec3 n=normalize(vN); float f=1.-max(0.,dot(n,vP)); float k=pow(f,3.2);
   vec2 q=vec2(n.x*.86-n.y*.18,n.y+n.x*.16); q-=vec2(-.66,.5); q.x+=q.y*q.y*.6; float p=kare(q-vec2(-.052,.07),vec2(.044,.062))+kare(q-vec2(.052,.07),vec2(.044,.062))+kare(q-vec2(-.052,-.07),vec2(.044,.062))+kare(q-vec2(.052,-.07),vec2(.044,.062));
   float yay=smoothstep(.86,.93,length(n.xy))*smoothstep(.985,.95,length(n.xy))*smoothstep(.25,.95,dot(normalize(n.xy),normalize(vec2(.7,-.75))));
   vec3 c=mix(vec3(.82,.92,.95),uAlt+.25,.3); float a=k*mix(.62,.42,uGece)+p*mix(.3,.13,uGece)+yay*.22; gl_FragColor=vec4(mix(c,vec3(1.),p),a);
   #include <colorspace_fragment>
  }` };

// Oda duvarı: lamba ışığı ve yılbaşı ampullerinin bulanık yuvarlakları.
export const DUVAR = {
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: `varying vec2 vU; uniform float uGece,uOran,uAmpul,uT,uUfuk; uniform vec3 uRenk; ${GURULTU}
  void main(){ vec2 p=(vU-vec2(.5,uUfuk))*vec2(uOran,1.); float l=exp(-dot(p-vec2(.0,.12),p-vec2(.0,.12))*2.6); vec3 c=uRenk*(.42+.8*l); c*=.97+.06*gr(vec3(vU*vec2(uOran,1.)*300.,1.));
   if(uAmpul>0.){ float o=max(uOran,.5); for(int i=0;i<15;i++){ float f=float(i); float x=(f/14.-.5)*1.16; float y=.30+.10*sin(f*1.9)+.17*x*x*4.; vec2 q=p-vec2(x*o,y); float r=.030+.016*hs(vec3(f,3.,1.)); float d=length(q);
      vec3 k=mod(f,4.)<1.?vec3(1.,.36,.2):mod(f,4.)<2.?vec3(1.,.72,.3):mod(f,4.)<3.?vec3(.35,.75,.5):vec3(1.,.82,.55);
      c+=k*uAmpul*(smoothstep(r,r*.86,d)*.17+smoothstep(r,r*.9,d)*smoothstep(r*.7,r,d)*.12)*(.72+.28*sin(uT*.7+f*2.3)); } }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }` };

// Masa: koyu ceviz, küpün altındaki gölge ve küreden vuran ışık.
export const MASA = {
  vertexShader: `varying vec3 vP; varying vec4 vS; void main(){ vP=position; vS=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=vS; }`,
  fragmentShader: `varying vec3 vP; uniform float uGece; uniform vec3 uRenk,uIsik; ${GURULTU}
  void main(){ float r=length(vP.xz); float dam=gr(vec3(vP.x*.5,vP.z*7.,2.))*.5+gr(vec3(vP.x*1.6,vP.z*26.,5.))*.35+gr(vec3(vP.x*3.,vP.z*60.,8.))*.15; float ek=smoothstep(.06,.0,abs(fract(vP.z/7.5+.31)-.5)*7.5-.0);
   vec3 c=mix(vec3(.105,.052,.028),vec3(.25,.135,.07),dam)*mix(1.25,.62,uGece); c*=1.-.55*ek; c*=mix(.16,1.,smoothstep(9.6,16.5,r));
   c+=uIsik*exp(-max(0.,r-10.5)*.16)*.055*smoothstep(10.4,13.,r); float u=smoothstep(26.,62.,r); gl_FragColor=vec4(mix(c,uRenk*.42,u),1.-smoothstep(56.,78.,r));
   #include <colorspace_fragment>
  }` };

export const TOZ = {
  vertexShader: `attribute float aTip,aFaz,aAlfa; uniform float uOlcek,uT,uGece; varying float vTip,vA,vF; varying vec2 vD;
  void main(){ vTip=aTip; vF=aFaz; vec4 p=modelViewMatrix*vec4(position,1.); float b=aTip<.5?.085+aFaz*.075:aTip<1.5?.19:aTip<2.5?mix(.09,.2,uGece):.24; gl_PointSize=max(1.6,b*uOlcek/-p.z);
   float a=uT*(aTip<.5?.0:1.6*(aFaz-.5))+aFaz*20.; vD=vec2(cos(a),sin(a)); vA=aAlfa*(aTip>1.5&&aTip<2.5?mix(.5,pow(max(0.,sin(uT*(1.1+aFaz)+aFaz*30.)),2.),uGece):1.); gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying float vTip,vA,vF; varying vec2 vD; uniform vec3 uIsik; uniform float uGece,uT;
  void main(){ vec2 q=gl_PointCoord*2.-1.; q=vec2(q.x*vD.x-q.y*vD.y,q.x*vD.y+q.y*vD.x); float a; vec3 c;
   if(vTip<.5){ a=smoothstep(1.,.35,length(q)); c=vec3(1.)*uIsik; }
   else if(vTip<1.5){ q.y*=1.+.8*abs(sin(uT*2.+vF*30.)); a=smoothstep(1.,.75,length(q*vec2(1.,1.7))); c=mix(vec3(.98,.72,.8),vec3(1.,.9,.93),vF)*uIsik; }
   else if(vTip<2.5){ float l=length(q); a=mix(smoothstep(1.,.2,l)*.7,smoothstep(.34,.1,l)+.42*exp(-l*l*4.),uGece)*step(l,1.); c=mix(vec3(1.),vec3(.86,1.,.42),uGece); }
   else { q.y*=1.+1.2*abs(sin(uT*1.7+vF*30.)); a=smoothstep(1.,.8,length(q*vec2(1.,1.9))); c=mix(vec3(.72,.24,.07),vec3(.88,.56,.13),vF)*uIsik; }
   if(a*vA<.01) discard; gl_FragColor=vec4(c,a*vA);
   #include <colorspace_fragment>
  }` };

// Yanan pencerelerin halesi
export const HALE = {
  vertexShader: `attribute float aG; attribute vec3 aR; uniform float uOlcek,uGece,uT; varying float vG; varying vec3 vR; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); float yon=dot(n,-normalize(p.xyz)); vR=aR; float titre=.93+.07*sin(uT*(1.3+fract(aG*7.3))+aG*60.);
   vG=(aG>1.5?1.5:aG>.99?2.6*smoothstep(-.05,.4,yon):smoothstep(.1,.6,yon))*step(.01,aG)*mix(.05,.3,uGece)*titre; gl_PointSize=(aG>1.5?6.:aG>.99?2.4:1.25)*uOlcek/-p.z; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying float vG; varying vec3 vR; void main(){ float l=length(gl_PointCoord*2.-1.); if(l>1.||vG<.004) discard; float a=exp(-l*l*5.5)*(1.-l)*mix(.22,1.,smoothstep(.05,.42,l)); gl_FragColor=vec4(vR*vec3(1.,.72,.55)*a*vG,1.);
   #include <colorspace_fragment>
  }` };

// Yedi penceresi de yanan evin bacası tüter.
export const DUMAN = {
  vertexShader: `attribute float aFaz,aVar; uniform float uOlcek,uT; varying float vA; void main(){ float t=fract(uT*.11+aFaz); vec3 q=position+vec3(sin(t*4.+aFaz*20.)*.12+t*t*.35,t*1.15,cos(t*3.+aFaz*9.)*.08); vec4 p=modelViewMatrix*vec4(q,1.); vA=aVar*smoothstep(0.,.12,t)*pow(1.-t,1.6)*.4; gl_PointSize=(.16+t*.62)*uOlcek/-p.z; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying float vA; uniform vec3 uIsik; void main(){ float l=length(gl_PointCoord*2.-1.); if(l>1.||vA<.004) discard; gl_FragColor=vec4(vec3(.9,.9,.92)*uIsik,vA*pow(1.-l,1.4));
   #include <colorspace_fragment>
  }` };

export const FISEK = {
  vertexShader: `attribute vec3 aR; attribute float aA; uniform float uOlcek; varying vec3 vR; varying float vA; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vR=aR; vA=aA; gl_PointSize=max(2.,.21*uOlcek/-p.z); gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec3 vR; varying float vA; void main(){ float l=length(gl_PointCoord*2.-1.); if(l>1.||vA<.01) discard; gl_FragColor=vec4(mix(vR,vec3(1.),exp(-l*l*14.)*.8)*vA*(1.-l),1.);
   #include <colorspace_fragment>
  }` };
