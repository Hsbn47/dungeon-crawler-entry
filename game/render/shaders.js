// Every GLSL program: the four floors' own ground and walls, crystal and slime, ink outlines, sprites, decals, beams, bloom.
'use strict';

const MAX_LIGHTS = 24;
const MATERIAL = { matte: 0, flagstone: 1, brick: 2, water: 3, lava: 4, metal: 5, crystal: 6, slime: 7, cap: 8, bridge: 9 };

const GLSL_NOISE = `
float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vnoise(p)*.55+vnoise(p*2.1+7.)*.3+vnoise(p*4.3+3.)*.15; }
`;

const VS_MODEL = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aHull;
layout(location=3) in vec4 iRow0; layout(location=4) in vec4 iRow1; layout(location=5) in vec4 iRow2;
layout(location=6) in vec4 iColor; layout(location=7) in vec4 iFx;
uniform mat4 uView; uniform float uOutline;
out vec3 vWorld; out vec3 vNormal; out vec4 vColor; out vec4 vFx;
vec3 turn(vec3 n){
  vec3 c0=vec3(iRow0.x,iRow1.x,iRow2.x), c1=vec3(iRow0.y,iRow1.y,iRow2.y), c2=vec3(iRow0.z,iRow1.z,iRow2.z);
  return normalize(c0*n.x/max(dot(c0,c0),1e-8)+c1*n.y/max(dot(c1,c1),1e-8)+c2*n.z/max(dot(c2,c2),1e-8));
}
void main(){
  vec4 p=vec4(aPos,1.);
  vec3 w=vec3(dot(iRow0,p),dot(iRow1,p),dot(iRow2,p));
  if(uOutline>0.){ if(iFx.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } w+=turn(aHull)*iFx.w*uOutline; }
  vWorld=w; vNormal=turn(aNormal); vColor=iColor; vFx=iFx;
  gl_Position=uView*vec4(w,1.);
}`;

const VS_ROOM = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec4 aColor;
uniform mat4 uView;
out vec3 vWorld; out vec3 vNormal; out vec4 vColor; out vec4 vFx;
void main(){ vWorld=aPos; vNormal=aNormal; vColor=vec4(aColor.rgb,0.); vFx=vec4(0.,aColor.a,0.,0.); gl_Position=uView*vec4(aPos,1.); }`;

const FS_LIT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vWorld; in vec3 vNormal; in vec4 vColor; in vec4 vFx;
uniform vec3 uEye,uSunDir,uSunColor,uSky,uBounce,uStoneA,uStoneB,uMoss,uGlassA,uGlassB,uGlassC;
uniform mat4 uShadowMat; uniform sampler2DShadow uShadow; uniform float uShadowTexel,uTime,uReveal;
uniform int uLightCount; uniform vec4 uLightPos[${MAX_LIGHTS}]; uniform vec4 uLightColor[${MAX_LIGHTS}];
uniform vec4 uRoomRect,uRosette; uniform vec3 uBrook; uniform int uStyle; uniform float uCover,uClear;
out vec4 outColor;
${GLSL_NOISE}
float shadowAt(vec3 w,vec3 n){
  vec4 s=uShadowMat*vec4(w+n*.045,1.); vec3 c=s.xyz*.5+.5;
  if(c.x<=0.||c.y<=0.||c.x>=1.||c.y>=1.||c.z>=1.) return 1.;
  c.z-=.0012; float t=uShadowTexel*1.4,o=0.;
  o+=texture(uShadow,c+vec3(-t,-t,0.)); o+=texture(uShadow,c+vec3(t,-t,0.));
  o+=texture(uShadow,c+vec3(-t,t,0.)); o+=texture(uShadow,c+vec3(t,t,0.)); o+=texture(uShadow,c);
  return o*.2;
}
// Splits the plane into uneven cells: distance to the nearest edge, the cell's own number, and the way to its heart.
vec4 cells(vec2 p,float loose){
  vec2 i=floor(p),f=fract(p),near=vec2(0.),id=vec2(0.); float m=8.,e=8.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=i+g,r=g+.5+loose*(vec2(hash21(c),hash21(c+17.3))-.5)-f; float d=dot(r,r); if(d<m){ m=d; near=r; id=c; } }
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=i+g,r=g+.5+loose*(vec2(hash21(c),hash21(c+17.3))-.5)-f; vec2 w=r-near; if(dot(w,w)>1e-4) e=min(e,dot(.5*(near+r),normalize(w))); }
  return vec4(e,hash21(id+7.3),near);
}
// Floor 1: rounded cobbles sunk in moss, with a shallow brook winding over them.
vec3 mossCobbles(vec2 p,inout vec3 N,inout vec3 glow,out float gloss){
  vec4 v=cells(p*.88,.8); float grain=fbm(p*2.4),fine=vnoise(p*14.),stone=smoothstep(.02,.11,v.x);
  vec3 c=mix(uStoneA,uStoneB,clamp(v.y*.75+grain*.45-.16,0.,1.))*(.80+.26*grain+.10*fine);
  N=normalize(vec3(-v.z*.55+(fine-.5)*.12,1.,-v.w*.55+(grain-.5)*.2));
  float moss=smoothstep(.70-uCover*.4,.90-uCover*.4,fbm(p*.42+11.)+(1.-stone)*.16); vec3 green=uMoss*(.36+.50*fine);
  c=mix(mix(uStoneA*.26,uMoss*.20,.5),c,stone); c=mix(c,green,moss*.72); gloss=stone*.35*(1.-moss);
  if(uBrook.z>0.){
    float mid=uRosette.y+uBrook.x+sin(p.x*.34+uBrook.y)*1.35+sin(p.x*.81+uBrook.y*2.)*.35,off=abs(p.y-mid)/uBrook.z,wet=smoothstep(1.06,.90,off+(grain-.5)*.22);
    float a=vnoise(vec2(p.x*1.3-uTime*1.1,p.y*2.6)),b=vnoise(vec2(p.x*2.2-uTime*1.7,p.y*4.+4.)),shine=smoothstep(.62,.80,a*.55+b*.55),shore=wet*(1.-smoothstep(.70,.94,off+(grain-.5)*.22));
    vec3 water=mix(c*vec3(.35,.80,.76),vec3(.02,.42,.40),.50+.30*shore); c=mix(c*mix(.62,1.,smoothstep(.95,1.35,off)),water,wet); c=mix(c,vec3(.72,.95,.84),wet*shine*.42+wet*(1.-shore)*.22);
    N=normalize(mix(N,vec3((a-.5)*.7,1.,(b-.5)*.7),wet*.8)); gloss=mix(gloss,1.3,wet);
  }
  return c;
}
// Floor 2: broad plates of ice, split by white cracks, snow blown against the walls.
vec3 crackedIce(vec2 p,float edge,inout vec3 N,out float gloss){
  vec4 v=cells(p*.36+vec2(vnoise(p*.9),vnoise(p*.9+5.))*.22,.95); float grain=fbm(p*1.5),fine=vnoise(p*13.);
  vec3 c=mix(uStoneA,uStoneB,clamp(v.y*.45+grain*.75-.12,0.,1.)); c*=mix(.70,1.,smoothstep(0.,.20,v.x));
  float split=1.-smoothstep(.006,.026,v.x),hair=(1.-smoothstep(.0,.016,abs(vnoise(p*.95+v.y*40.)-.5)))*step(.45,v.y);
  c=mix(c,vec3(.86,.94,1.),split*.9+hair*.38); c+=.05*smoothstep(.55,.8,vnoise(p*vec2(.5,2.6)+3.));
  float snow=smoothstep(.62,.80,fbm(p*.38+4.)*.85+(1.-smoothstep(.2,2.8,edge))*uCover*.62); c=mix(c,uMoss*(.80+.12*fine),snow);
  N=normalize(vec3((grain-.5)*.16+(v.y-.5)*.09,1.,(fine-.5)*.10*snow+(v.y-.5)*.07)); gloss=mix(1.25,.05,snow); return c;
}
// Floor 3: great slabs of white marble, cloudy grey veins, and thin lines of inlaid gold.
vec3 gildedMarble(vec2 p,float edge,inout vec3 N,out float gloss){
  vec2 g=p/2.5,id=floor(g),f=fract(g),e2=min(f,1.-f)*2.5; float d=min(e2.x,e2.y),k=hash21(id+3.7),pair=mod(id.x+id.y,2.);
  float cloud=fbm(p*.8+id*3.1),warp=fbm(p*1.1+id*7.+cloud*2.2),vein=abs(warp-.5);
  vec3 c=mix(uStoneB,uStoneA,pair*.50+.20*k)*(.84+.24*cloud); c*=mix(.70,1.,smoothstep(.0,.045,vein));
  float thread=(1.-smoothstep(.002,.011,abs(fbm(p*.55+21.)-.49)))*uCover,line=1.-smoothstep(.022,.040,d),stud=1.-smoothstep(.20,.23,e2.x+e2.y),rail=1.-smoothstep(.05,.07,abs(edge-.62));
  float gold=clamp(max(max(thread,line),max(stud,rail*step(0.,edge))),0.,1.); c=mix(c,uMoss*(.62+.45*vnoise(p*9.)),gold); N=normalize(vec3((k-.5)*.05,1.,(hash21(id)-.5)*.05)); gloss=mix(.85,1.6,gold); return c;
}
// Floor 4: heavy slabs of black stone, plain on purpose.
vec3 blackSlabs(vec2 p,inout vec3 N,out float gloss){
  vec2 g=p/vec2(2.7,1.8); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),f=fract(g),e2=min(f,1.-f)*vec2(2.7,1.8); float d=min(e2.x,e2.y),k=hash21(id+1.9),grain=fbm(p*2.2),fine=vnoise(p*16.);
  vec3 c=mix(uStoneA,uStoneB,clamp(k*.7+grain*.5-.15,0.,1.))*(.84+.22*grain+.10*fine); if(k>.68) c*=mix(.5,1.,smoothstep(.004,.03,abs(vnoise(p*1.4+id*9.)-.5)));
  c=mix(uStoneA*.30,c,smoothstep(.015,.06,d)); N=normalize(vec3((k-.5)*.10+(fine-.5)*.10,1.,(hash21(id)-.5)*.10)); gloss=.35+.3*k; return c;
}
// The one rune circle of the last floor, drawn as the plan of a cut gem: table, facets and girdle, with glyphs round it.
vec3 runeCircle(vec2 q,vec3 under,inout vec3 glow,inout float gloss){
  float R=uRosette.z,r=length(q); if(R<=0.||r>R*1.05) return under; float a=atan(q.y,q.x)/6.2831853+.5,w=.05;
  float g=smoothstep(w*1.6,w*.5,abs(r-R*.99))+smoothstep(w*1.4,w*.4,abs(r-R*.80));
  float n=28.,s=a*n,id=floor(s),f=(fract(s)-.5)*6.2831853*r/n,h=(r-R*.895)/(R*.065),pick=hash21(vec2(id,4.));
  g+=smoothstep(.055,.025,abs(f-(pick-.5)*.3*h))*step(abs(h),.8)+step(.5,pick)*smoothstep(.05,.02,abs(abs(f)-.17))*step(abs(h),.45)+step(pick,.35)*smoothstep(.09,.05,length(vec2(f-.2,h*.3)));
  float seg=6.2831853/8.,t=mod(atan(q.y,q.x)+seg*.5,seg)-seg*.5,flat8=r*cos(t),side=r*abs(sin(t)),half8=tan(seg*.5);
  g+=smoothstep(w,w*.3,abs(flat8-R*.36)); float k=(flat8-R*.36)/(R*.44); if(k>0.&&r<R*.80) g+=smoothstep(w,w*.3,abs(side-mix(flat8*half8,0.,clamp(k,0.,1.))))+smoothstep(w,w*.3,abs(side-flat8*half8))*.8;
  g=clamp(g,0.,1.); glow+=uMoss*g*(.12+uRosette.w*.6); gloss=max(gloss,g); return mix(under,uMoss*.8,g*.9);
}
// The stained-glass rosette of the first boon shrine: petals of three glass colours in dark leading.
vec3 rosette(vec2 q,vec3 under,inout vec3 N,inout vec3 glow,inout float gloss){
  float R=uRosette.z; float r=length(q)/R; if(R<=0.||r>1.04) return under;
  float a=atan(q.y,q.x)/6.2831853+.5; float rr=r+.045*cos(a*6.2831853*12.)*smoothstep(.2,.6,r)*(1.-smoothstep(.8,.95,r));
  float ring=rr<.17?0.:rr<.42?1.:rr<.70?2.:rr<.93?3.:4.;
  float n=ring<.5?1.:ring<1.5?6.:ring<2.5?12.:ring<3.5?24.:48.;
  float s=a*n+(ring==2.?.5:0.),seg=floor(mod(s,n)),fs=fract(s);
  float inner=ring<.5?0.:ring<1.5?.17:ring<2.5?.42:ring<3.5?.70:.93,outer=ring<.5?.17:ring<1.5?.42:ring<2.5?.70:ring<3.5?.93:1.04;
  float e=min(min(rr-inner,outer-rr)*R,min(fs,1.-fs)/n*6.2831853*r*R); if(ring<.5) e=(outer-rr)*R;
  float lead=smoothstep(.028,.075,e);
  float pick=mod(seg+ring,3.); vec3 glass=ring<.5?vec3(1.,.93,.7):pick<.5?uGlassA:pick<1.5?uGlassB:uGlassC;
  if(ring>3.5) glass=mix(uGlassA,vec3(1.,.8,.4),.6)*.7;
  float swirl=.75+.5*vnoise(q*3.+seg*3.);
  vec3 c=mix(vec3(.04,.028,.07),glass*.44*swirl,lead);
  glow+=glass*lead*swirl*uRosette.w; N=normalize(vec3(0.,1.,0.)+vec3(vnoise(q*5.)-.5,0.,vnoise(q*5.+9.)-.5)*.22*lead);
  gloss=max(gloss*.6,lead*.4); return c;
}
// Each floor builds its walls differently: mossy rubble, ice blocks, gilded panels, black ashlar.
vec3 bricks(vec2 p,vec3 axis,inout vec3 N,inout float gloss){
  vec2 size=uStyle==0?vec2(1.15,.62):uStyle==1?vec2(2.1,1.05):uStyle==2?vec2(1.7,4.):vec2(1.9,.92); vec2 g=p/size; if(uStyle!=2) g.x+=.5*mod(floor(g.y),2.);
  vec2 id=floor(g),f=fract(g),e=min(f,1.-f)*size; float d=min(e.x,e.y),k=hash21(id+2.7),grain=fbm(p*3.),soft=uStyle==0?.2:.1;
  float joint=smoothstep(.01,uStyle==0?.09:.045,d),bev=1.-smoothstep(.02,soft,d); vec2 dir=e.x<e.y?vec2(f.x<.5?-1.:1.,0.):vec2(0.,f.y<.5?-1.:1.);
  N=normalize(N+axis*dir.x*bev*.7+vec3(0.,dir.y*bev*.7,0.)+axis*(k-.5)*.12); vec3 c=mix(uStoneA,uStoneB,clamp(k*.7+grain*.35-.1,0.,1.))*(.72+.38*grain);
  if(uStyle==0){ float drip=smoothstep(.30,.75,p.y/3.1+fbm(vec2(p.x*1.6,p.y*.35))*.85-.45); c=mix(uStoneA*.25,c,joint); return mix(c,uMoss*(.25+.42*vnoise(p*12.)),drip*.6); }
  if(uStyle==1){ c*=mix(.8,1.12,smoothstep(0.,.5,d)); c=mix(vec3(.80,.90,.98),c,joint); gloss=1.; return mix(c,uMoss*.85,smoothstep(.72,.95,p.y/3.1+vnoise(vec2(p.x*2.,0.))*.28)*.9); }
  if(uStyle==2){ float vein=abs(fbm(p*1.1+id*7.)-.5); c=mix(uStoneB,c,.35)*mix(.72,1.,smoothstep(0.,.05,vein)); float band=max(1.-smoothstep(.02,.04,e.x),smoothstep(.09,.07,abs(p.y-2.55))+smoothstep(.05,.03,abs(p.y-.42))); gloss=.8; return mix(c,uMoss*.75,clamp(band,0.,1.)); }
  return mix(uStoneA*.3,c,joint);
}
void main(){
  vec3 N=normalize(vNormal),V=normalize(uEye-vWorld),base=vColor.rgb,glow=base*vColor.a; float gloss=.12,mat=floor(vFx.y+.5),rim=vFx.z,ao=1.;
  if(mat==1.){
    vec2 q=vWorld.xz; float d=min(min(q.x-uRoomRect.x,uRoomRect.z-q.x),min(q.y-uRoomRect.y,uRoomRect.w-q.y));
    if(uStyle==0){ base*=mossCobbles(q,N,glow,gloss); base=rosette(q-uRosette.xy,base,N,glow,gloss); }
    else if(uStyle==1) base*=crackedIce(q,d,N,gloss); else if(uStyle==2) base*=gildedMarble(q,d,N,gloss);
    else { base*=blackSlabs(q,N,gloss); base=runeCircle(q-uRosette.xy,base,glow,gloss); }
    ao=mix(.5,1.,smoothstep(-.1,1.5,d)); if(d<0.) ao=.85;
  } else if(mat==2.){
    vec3 axis=abs(N.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.); vec2 p=abs(N.x)>.5?vWorld.zy:vWorld.xy;
    base*=bricks(p,axis,N,gloss); ao=mix(.42,1.,smoothstep(0.,1.3,vWorld.y))*mix(.25,1.,smoothstep(-3.2,-.2,vWorld.y));
  } else if(mat==8.){
    float k=fbm(vWorld.xz*1.7),fine=vnoise(vWorld.xz*9.); base*=mix(uStoneA,uStoneB,.55+.5*k)*(1.0+.3*fine);
    base=mix(base,uMoss*(.45+.40*fine),uStyle==1?.92:uStyle==0?smoothstep(.44,.60,k)*.8:uStyle==2?smoothstep(.52,.56,k)*.25:0.);
  } else if(mat==9.){
    vec2 q=vWorld.xz; float grain=fbm(q*vec2(1.2,5.)),k;
    if(uStyle==0){ k=hash21(vec2(floor(q.y/.42),3.)); float gap=min(fract(q.y/.42),1.-fract(q.y/.42)); base*=mix(vec3(.16,.09,.04),vec3(.36,.23,.11),grain*.7+k*.4)*smoothstep(.03,.12,gap); }
    else if(uStyle==1){ vec2 f=fract(q/1.5); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*1.5,glare=smoothstep(.10,.0,abs(fract((q.x+q.y)*.22)-.5)-.12); base=mix(vec3(.10,.24,.38)+.10*glare,vec3(.78,.89,.97),1.-smoothstep(.05,.08,e)); gloss=1.8; }
    else if(uStyle==2){ float rib=min(fract(q.y*.8),1.-fract(q.y*.8))*1.25; base*=mix(uMoss*.8,uStoneB*(.8+.3*grain),smoothstep(.05,.07,rib)); gloss=1.1; } else base*=blackSlabs(q,N,gloss);
  } else if(mat==3.||mat==4.){
    // One sunken channel per room, four natures: brook water, live current, a magenta chasm, burning gold.
    vec2 p=vWorld.xz; float a=fbm(p*1.1+vec2(uTime*.22,uTime*.13)),b=fbm(p*2.3-vec2(uTime*.17,-uTime*.2)),c;
    if(uStyle==0){ c=pow(max(1.-abs(a-b)*2.2,0.),6.); base=mix(vec3(.01,.20,.20),vec3(.04,.50,.44),a); glow=vec3(.30,.80,.62)*c*.30; gloss=.9; }
    else if(uStyle==1){ float arc=1.-smoothstep(.0,.030,abs(a-b*.9-.03)); base=mix(vec3(.01,.03,.08),vec3(.03,.13,.26),a); glow=vec3(2.6,1.95,.12)*arc*step(.35,vnoise(vec2(uTime*5.,floor(p.y*.7)))); gloss=1.; }
    else if(uStyle==2){ float s=smoothstep(.46,.82,a*.6+b*.5); base=vec3(.02,.004,.014); glow=mix(vec3(.022,.004,.016),vec3(.62,.02,.27),pow(s,1.8))+vec3(1.,.25,.6)*pow(max(1.-abs(a-b)*3.,0.),20.)*.32; }
    else { c=smoothstep(.36,.70,a*.6+b*.5); base=mix(vec3(.6,.3,.04),vec3(.03,.025,.02),c); glow=mix(vec3(1.7,.95,.25),vec3(.07,.04,.01),c); }
    N=normalize(vec3((a-.5)*.7,1.,(b-.5)*.7));
  } else if(mat==5.){
    vec3 R=reflect(-V,N); float env=smoothstep(-.2,.9,R.y)*.75+smoothstep(.35,.5,R.y)*smoothstep(.8,.5,R.y)*.8; base*=.50+env; gloss=1.5;
  } else if(mat==6.){
    float f=pow(1.-abs(dot(N,V)),1.6),inner=.5+.5*sin(vWorld.y*5.+N.x*4.+N.z*6.);
    glow+=base*(.35+.9*f+.22*inner)*max(vColor.a,.12); base=mix(base,vec3(1.),.06*inner+.14*f); gloss=2.4;
  } else if(mat==7.){
    float f=pow(1.-max(dot(N,V),0.),2.); glow+=base*(.16+.55*f); base*=.75+.4*smoothstep(-.4,1.,N.y); gloss=2.6;
  }
  float sh=shadowAt(vWorld,normalize(vNormal)); float nd=dot(N,uSunDir);
  float toon=mat==1.||mat==9.?max(nd,0.):smoothstep(-.12,.30,nd)*.62+.38*max(nd,0.);
  vec3 light=mix(uBounce,uSky,N.y*.5+.5)*ao+uSunColor*toon*sh; vec3 H=normalize(uSunDir+V);
  vec3 spec=uSunColor*pow(max(dot(N,H),0.),40.)*gloss*sh*.3;
  for(int i=0;i<uLightCount;i++){
    vec3 d=uLightPos[i].xyz-vWorld; float r=uLightPos[i].w,l=length(d); if(l>=r) continue;
    d/=max(l,.001); float x=l/r; float at=(1.-x*x); at*=at; at/=(1.+l*l*.22);
    float w=max(dot(N,d)*.78+.22,0.); light+=uLightColor[i].rgb*at*w*mix(ao,1.,.5);
    spec+=uLightColor[i].rgb*pow(max(dot(N,normalize(d+V)),0.),36.)*gloss*at*.55;
  }
  // Lamps add up without bleaching: past a point, more light deepens colour instead of whitening it.
  float peak=max(light.r,max(light.g,light.b)); if(peak>1.35) light*=(1.35+(peak-1.35)*.22)/peak; spec=min(spec,vec3(.9));
  vec3 c=base*light+spec+glow;
  if(rim>0.) c+=mix(vec3(.85,.88,.95),base*2.,.45)*pow(1.-max(dot(N,V),0.),3.)*rim*(.35+.65*smoothstep(-.3,.6,N.y));
  c=mix(c,base*1.5+vec3(.75,.62,.5),clamp(vFx.x,0.,1.)*.7);
  float edge=mat==1.||mat==2.||mat==8.||mat==3.||mat==4.||mat==9.?uReveal:1.;
  if(uClear>.5){ float f=1.-abs(dot(normalize(vNormal),V)),a=clamp(.13+.66*pow(f,1.5)+.35*max(spec.r,0.),0.,.92); outColor=vec4((c*(.75+.5*f)+spec*.6)*a,a); return; }
  outColor=vec4(c*edge,1.);
}`;

const FS_OUTLINE = `#version 300 es
precision highp float; in vec4 vColor; in vec4 vFx; in vec3 vWorld; in vec3 vNormal; out vec4 outColor;
void main(){ vec3 ink=vec3(.012,.011,.016); outColor=vec4(mix(ink,vColor.rgb*2.2+.25,clamp(vFx.w*4.-.24,0.,1.)*step(.06,vFx.w)),1.); }`;

const FS_DEPTH = `#version 300 es
precision mediump float; void main(){}`;

// Camera-facing sprites. kind: 0 glow, 1 streak, 2 star, 3 smoke, 4 ring, 5 flame, 6 glass splinter, 7 plus.
const VS_SPRITE = `#version 300 es
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 iPosSize; layout(location=2) in vec4 iColor; layout(location=3) in vec4 iShape;
uniform mat4 uView; uniform vec3 uRight,uUp; out vec2 vUv; out vec4 vColor; flat out float vKind; out float vSeed;
void main(){ float c=cos(iShape.y),s=sin(iShape.y); vec2 q=aCorner*vec2(iShape.z,1.); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*iPosSize.w;
  vUv=aCorner; vColor=iColor; vKind=iShape.x; vSeed=iShape.w; gl_Position=uView*vec4(iPosSize.xyz+uRight*q.x+uUp*q.y,1.); }`;
const FS_SPRITE = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vColor; flat in float vKind; in float vSeed; out vec4 outColor;
${GLSL_NOISE}
void main(){ float r=length(vUv),a=0.; float k=floor(vKind+.5);
  if(k==0.) a=pow(max(1.-r,0.),2.2);
  else if(k==1.) a=pow(max(1.-abs(vUv.y),0.),2.5)*pow(max(1.-abs(vUv.x),0.),1.2);
  else if(k==2.){ float s=max(1.-abs(vUv.x*vUv.y)*26.,0.)*max(1.-r,0.); a=s*1.3+pow(max(1.-r,0.),5.)*1.4; }
  else if(k==3.){ float n=fbm(vUv*2.2+vSeed); a=smoothstep(1.,.25,r+n*.55-.2)*.55; }
  else if(k==4.) a=smoothstep(.16,.0,abs(r-.82));
  else if(k==5.){ vec2 q=vUv; q.x+=(vnoise(vec2(q.y*2.-vSeed*3.,vSeed))-.5)*.7*(q.y+1.); float w=mix(.62,.05,smoothstep(-.7,1.,q.y)); a=smoothstep(w,w*.2,abs(q.x))*smoothstep(-1.,-.55,q.y)*smoothstep(1.,.2,q.y); }
  else if(k==6.){ vec2 q=vUv; float t=max(abs(q.x)*1.8+q.y*.6,-q.y); a=smoothstep(.62,.5,t)*(.6+.4*step(0.,q.x)); }
  else { float p=min(max(abs(vUv.x)*3.4,abs(vUv.y)),max(abs(vUv.y)*3.4,abs(vUv.x))); a=smoothstep(1.,.75,p); }
  vec3 c=vColor.rgb*a; if(k==0.||k==5.) c+=vColor.rgb*vColor.rgb*a*a*.35; outColor=vec4(c,a*vColor.a); }`;

// Shapes laid on the floor (or stood upright): telegraphs, rune circles, slash arcs, shockwaves, portals.
const VS_DECAL = `#version 300 es
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 iPosSize; layout(location=2) in vec4 iColor; layout(location=3) in vec4 iShape; layout(location=4) in vec4 iMore;
uniform mat4 uView; out vec2 vUv; out vec4 vColor; flat out vec4 vShape; flat out vec4 vMore;
void main(){ float c=cos(iShape.y),s=sin(iShape.y); vec2 q=aCorner*iPosSize.w*vec2(1.,iMore.y); vec3 p;
  if(iMore.x>.5) p=iPosSize.xyz+vec3(q.x*c,q.y,-q.x*s); else p=iPosSize.xyz+vec3(q.x*c+q.y*s,0.,-q.x*s+q.y*c);
  vUv=aCorner; vColor=iColor; vShape=iShape; vMore=iMore; gl_Position=uView*vec4(p,1.); }`;
const FS_DECAL = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vColor; flat in vec4 vShape; flat in vec4 vMore; uniform float uTime; out vec4 outColor;
${GLSL_NOISE}
float band(float r,float at,float w){ return smoothstep(w,0.,abs(r-at)); }
void main(){ float k=floor(vShape.x+.5),t=vShape.z,span=vShape.w,r=length(vUv),a=0.,solid=vColor.a; vec3 c=vColor.rgb; float ang=atan(vUv.x,vUv.y);
  if(k==0.) a=pow(max(1.-r,0.),1.6);
  else if(k==1.) a=band(r,.9,.09)+.18*step(r,.9);
  else if(k==2.){ float edge=band(r,.95,.05)*1.2,fill=step(r,t*.95)*(.34+.16*sin(r*26.-uTime*9.)); a=(edge+fill+.13)*step(r,1.); }
  else if(k==3.){ float in1=step(abs(ang),span)*step(r,1.); float e=band(r,.97,.04)+smoothstep(.05,.0,(span-abs(ang))*r); a=in1*(.16+e+step(r,t)*.36); }
  else if(k==4.){ vec2 q=abs(vUv); float e=max(smoothstep(.82,1.,q.x),smoothstep(.97,1.,q.y)); a=.16+e*.9+step(vUv.y*.5+.5,t)*.34; }
  else if(k==5.){ float seg=abs(fract(ang/6.2831853*12.+uTime*.05)-.5); a=band(r,.95,.035)+band(r,.72,.025)+step(.72,r)*step(r,.95)*smoothstep(.32,.36,seg)*.55;
    float tri=abs(cos(ang*3.+uTime*.35)); a+=band(r*(.55+.45*tri),.40,.03)*.9+pow(max(1.-r,0.),2.)*.35; }
  else if(k==6.){ a=smoothstep(1.,.25,r); outColor=vec4(vec3(0.),a*solid); return; }
  else if(k==7.){ float lead=mix(-span,span,t); float behind=lead-ang; float body=smoothstep(0.,.12,behind)*smoothstep(span*1.7,0.,behind)*step(abs(ang),span+.05);
    float cres=smoothstep(.42,.86,r)*smoothstep(1.,.93,r); float streak=.6+.4*vnoise(vec2(r*22.,ang*3.)); a=body*(cres*streak*1.5+band(r,.93,.05)*1.8); }
  else if(k==8.){ a=band(r,.86,.13)*(.7+.5*vnoise(vec2(ang*9.,uTime*3.)))+.22*smoothstep(.2,.86,r)*step(r,.86); a*=1.-t; }
  else if(k==9.){ float n=fbm(vUv*4.+span*9.); a=smoothstep(1.,.1,r+n*.5-.15); outColor=vec4(c*a*(1.-t)*.4,a*solid*(1.-t)); return; }
  else if(k==10.){ float sw=ang+r*7.-uTime*2.2; float arms=.5+.5*sin(sw*3.); float n=fbm(vec2(sw*1.5,r*5.-uTime*.8)); a=smoothstep(1.,.82,r)*(.35+arms*.75*n+pow(max(1.-r,0.),2.)*1.6)+band(r,.93,.07)*1.7; }
  else if(k==11.){ float sp=abs(cos(ang*4.)); a=smoothstep(1.,.0,r/(.25+.75*pow(sp,9.)))*(1.-t); }
  a*=vMore.z; outColor=vec4(c*a,min(a*solid,1.)); }`;

// Light beams between two points: a white-hot core in a coloured sheath with travelling pulses.
const VS_BEAM = `#version 300 es
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 iFrom; layout(location=2) in vec4 iTo; layout(location=3) in vec4 iColor;
uniform mat4 uView; uniform vec3 uEye; out vec2 vUv; out vec4 vColor; out float vLen; flat out float vKind;
void main(){ vec3 a=iFrom.xyz,b=iTo.xyz,d=b-a,m=mix(a,b,aCorner.y*.5+.5); vec3 s=normalize(cross(d,uEye-m)); vLen=length(d); vKind=iTo.w;
  vUv=aCorner; vColor=iColor; gl_Position=uView*vec4(m+s*aCorner.x*iFrom.w,1.); }`;
const FS_BEAM = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vColor; in float vLen; flat in float vKind; uniform float uTime; out vec4 outColor;
${GLSL_NOISE}
void main(){ float along=(vUv.y*.5+.5)*vLen,x=vUv.x; if(vKind>.5) x+=(vnoise(vec2(along*2.4-uTime*14.,uTime*9.))-.5)*1.1;
  float d=abs(x),core=smoothstep(.16,.03,d),sheath=pow(max(1.-d,0.),2.4),pulse=.75+.35*sin(along*3.2-uTime*26.);
  // Partly solid, so a beam keeps its colour over white marble as well as over black stone.
  outColor=vec4((vColor.rgb*(sheath*pulse+.6*smoothstep(1.,.45,d))+vec3(1.1)*core)*vColor.a,smoothstep(1.,.5,d)*min(vColor.a,1.)*.96); }`;

const VS_SCREEN = `#version 300 es
layout(location=0) in vec2 aCorner; out vec2 vUv; void main(){ vUv=aCorner*.5+.5; gl_Position=vec4(aCorner,0.,1.); }`;
const FS_ABYSS = `#version 300 es
precision highp float; in vec2 vUv; uniform float uTime; uniform vec2 uScroll; uniform vec3 uAbyssA,uAbyssB,uGlassA; out vec4 outColor;
${GLSL_NOISE}
void main(){ vec2 p=vUv*vec2(3.2,2.)+uScroll*.02; float n=fbm(p*1.4+uTime*.01),m=fbm(p*3.1-uTime*.02); vec2 g=p*9.; float s=hash21(floor(g)); float star=step(.93,s)*smoothstep(.16,.0,length(fract(g)-.5))*(.5+.5*sin(uTime*1.5+s*90.));
  outColor=vec4(mix(uAbyssA,uAbyssB,clamp(n*m*2.4,0.,1.))+uGlassA*star*.22,1.); }`;
const FS_BLOOM_DOWN = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; out vec4 outColor;
vec3 tap(vec2 o){ vec3 c=min(texture(uTex,vUv+o*uTexel).rgb,vec3(12.)); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.2,2.8,l); } return c; }
void main(){ outColor=vec4(tap(vec2(0.))*.25+(tap(vec2(-1.))+tap(vec2(1.))+tap(vec2(-1.,1.))+tap(vec2(1.,-1.)))*.125+(tap(vec2(-2.,0.))+tap(vec2(2.,0.))+tap(vec2(0.,2.))+tap(vec2(0.,-2.)))*.0625,1.); }`;
const FS_BLOOM_UP = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uGain; out vec4 outColor;
vec3 t(vec2 o){ return texture(uTex,vUv+o*uTexel).rgb; }
void main(){ outColor=vec4((t(vec2(0.))*4.+(t(vec2(1.,0.))+t(vec2(-1.,0.))+t(vec2(0.,1.))+t(vec2(0.,-1.)))*2.+t(vec2(1.))+t(vec2(-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.)))/16.*uGain,1.); }`;
const FS_COMPOSITE = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uScene,uBloom; uniform float uBloomGain,uHurt,uFlash,uExposure; uniform vec3 uTint; out vec4 outColor;
vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uScene,vUv).rgb+texture(uBloom,vUv).rgb*uBloomGain; c*=uExposure; vec2 q=vUv-.5; float v=dot(q,q);
  c=film(c); float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,1.05); c=mix(c,c*uTint*1.12,.5*(1.-l)); c*=1.-v*.62;
  c=mix(c,vec3(.75,.02,.08),clamp(uHurt*v*2.6,0.,.7)); c+=uFlash*vec3(.9,.85,1.); outColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`;
