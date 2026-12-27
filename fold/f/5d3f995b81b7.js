// The drawing engine: layers of lit paper, cut-out pictures, folded facets, and the sheet that refolds.
(function(root){
'use strict';
const HN=512,HR=20;
const NOISE=`
uniform sampler2D uFib;
float fib(vec2 p){return texture(uFib,p).r-.502;}`;
const VS_Q=`#version 300 es
layout(location=0) in vec2 a;uniform vec4 uRect;uniform vec2 uView;out vec2 v;
void main(){v=mix(uRect.xy,uRect.zw,a);gl_Position=vec4(v/uView*2.-1.,0.,1.);}`;
// one strip of paper whose top edge is the height row it is given
const FS_LAYER=`#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;
uniform highp sampler2D uH;${NOISE}
uniform int uRow,uRowB;uniform vec2 uView;uniform float uPx,uSoft,uShade,uAlpha,uSeed,uWob,uTime,uWater,uFlat;
uniform vec3 uC[5];uniform vec4 uOff;uniform vec3 uSh;uniform vec2 uOrg;
float HB(float x){float f=clamp((x/uView.x*.8+.1)*${HN-1}.,0.,${HN-2}.);int i=int(f);return mix(texelFetch(uH,ivec2(i,uRowB),0).r,texelFetch(uH,ivec2(i+1,uRowB),0).r,fract(f));}
float H(float x){float f=clamp((x/uView.x*.8+.1)*${HN-1}.,0.,${HN-2}.);int i=int(f);return mix(texelFetch(uH,ivec2(i,uRow),0).r,texelFetch(uH,ivec2(i+1,uRow),0).r,fract(f));}
void main(){
  vec2 w=v+uOrg;float h=H(v.x);float d=h-v.y;
  float cov=clamp(d/uPx+.5,0.,1.);
  float s=0.;
  if(cov<1.){for(int i=0;i<5;i++){float k=float(i);float hh=H(v.x-uSoft*(k*.34-.30));s+=smoothstep(uSoft*(1.1+k*.16),-uSoft*.35,v.y-hh);}s/=5.;}
  float sa=s*s*uShade;
  vec3 c=uC[0];float q=d;
  if(uFlat<.5){
    vec4 e;for(int j=0;j<4;j++){float a=float(j)*2.1+uSeed;e[j]=uOff[j]+uWob*(.55+.25*float(j))*(sin(w.x*(.23-.03*float(j))+a)+.45*sin(w.x*.61+a*1.7));}
    for(int j=0;j<4;j++){float t=d-e[j];float in_=clamp(t/uPx+.5,0.,1.);
      float sh=exp(-max(-t,0.)*max(-t,0.)/(.10+.05*float(j)))*(1.-in_);
      c*=1.-sh*uShade*.62;c=mix(c,uC[j+1],in_);
      c+=.075*in_*(1.-smoothstep(0.,uPx*2.4,t));}
  }
  c+=(.13-.05*uWater)*(1.-smoothstep(uPx*.6,uPx*2.8,d));
  float g=fib(w*.62+uSeed*.137),g2=fib(w*.11+uSeed*.31);
  c*=1.+g*.15+g2*.16;
  c=mix(c,c*.90,smoothstep(0.,16.,d)*(1.-uWater));
  float a=cov*uAlpha;if(uRowB>=0){float fl=clamp((v.y-HB(v.x))/uPx+.5,0.,1.);a*=fl;sa*=fl;}
  o=vec4(c*a+uSh*sa*(1.-a),a+sa*(1.-a));
}`;
const FS_SKY=`#version 300 es
precision highp float;in vec2 v;out vec4 o;${NOISE}
uniform vec2 uView,uSun;uniform vec3 uS[3],uR[4];uniform float uSunR,uPx,uTime,uNight;uniform vec2 uOrg;uniform vec3 uSh;
void main(){
  float t=v.y/uView.y;vec3 c=mix(uS[2],uS[1],smoothstep(.30,.62,t));c=mix(c,uS[0],smoothstep(.58,1.,t));
  vec2 p=v-uSun;float r=length(p);
  for(int i=0;i<4;i++){float R=uSunR*(2.35-float(i)*.45)+.05*sin(uTime*.5+float(i));if(i==3)R=uSunR;
    float d=R-r;float dd=R-length(p-vec2(.10,-.13));
    c*=1.-(1.-clamp(d/uPx+.5,0.,1.))*smoothstep(-.42,.10,dd)*.17;
    float in_=clamp(d/uPx+.5,0.,1.);c=mix(c,uR[i],in_);c+=.05*in_*(1.-smoothstep(0.,uPx*2.5,d));}
  if(uNight>.02){vec2 q=v+uOrg;vec2 id=floor(q*1.1);float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5);vec2 f=fract(q*1.1)-.5-vec2(fract(h*7.)-.5,fract(h*13.)-.5)*.6;
    float tw=.6+.4*sin(uTime*1.7+h*40.);if(h>.72&&r>uSunR*2.4)c+=vec3(1.,.93,.75)*smoothstep(.075,.03,abs(f.x)+abs(f.y))*tw*uNight*smoothstep(.4,.7,t);}
  float ray=.5+.5*sin(atan(p.y,p.x)*9.+uTime*.05);c+=vec3(1.,.95,.85)*.016*ray*smoothstep(16.,2.,r);
  c*=1.+fib((v+uOrg)*.62)*.09+fib((v+uOrg)*.09)*.10;
  o=vec4(c,1.);}`;
const VS_S=`#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec2 b;layout(location=2) in vec4 c;uniform vec2 uView;out vec2 u;out vec4 k;
void main(){u=b;k=c;gl_Position=vec4(a/uView*2.-1.,0.,1.);}`;
const FS_S=`#version 300 es
precision mediump float;in vec2 u;in vec4 k;out vec4 o;uniform sampler2D uT;void main(){vec4 t=texture(uT,u);o=vec4(t.rgb*k.rgb,t.a)*k.a;}`;
const VS_T=`#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec4 c;layout(location=2) in vec3 b;uniform vec2 uView;uniform vec2 uOffs;out vec4 k;out vec3 e;out vec2 p;
void main(){k=c;e=b;p=a;gl_Position=vec4((a+uOffs)/uView*2.-1.,0.,1.);}`;
const FS_T=`#version 300 es
precision highp float;in vec4 k;in vec3 e;in vec2 p;out vec4 o;${NOISE}uniform vec4 uTint;
void main(){vec3 fw=fwidth(e);vec3 q=smoothstep(vec3(0.),fw*1.6,e);float ed=1.-min(q.x,min(q.y,q.z));
 vec3 c=k.rgb*(1.+fib(p*.9)*.10)+ed*.055;c=mix(c,uTint.rgb,uTint.a);o=vec4(c*k.a,k.a);}`;
// the world refolding: one sheet pleats itself outwards from the fox. Each pleat has two faces, the old world on one and
// the new on the other. As the pleat turns, one face narrows while the other opens, so the paper never has a hole in it.
const FS_F=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uView,uFrom;uniform float uT;uniform int uM;${NOISE}
float tri(float x){return abs(fract(x)-.5)*2.;}
// a page folded away: its corner is lifted at the bottom left and drawn across to the top right along one straight crease.
// You see the back of the paper, with the picture faintly showing through, and the new page lies underneath
vec3 page(){
  float t=uT*uT*(3.-2.*uT);t=mix(t,uT,.25);float a=mix(.92,.16,t);vec2 n=vec2(cos(a),sin(a));float d=dot(v,n)-t*1.02*(uView.x*n.x+uView.y*n.y);
  vec2 q=v-2.*d*n,h=uView*.5,e=abs(q-h)-h;float out_=length(max(e,0.))+min(max(e.x,e.y),0.),px=fwidth(v.x)*1.2,far=length(uView)*.045;
  if(d<0.){vec3 c=texture(uB,v/uView).rgb;return c*(1.-.50*exp(d/far*1.1)*smoothstep(0.,.10,uT)*smoothstep(1.,.86,uT));}
  vec3 c=texture(uA,v/uView).rgb*(1.-.46*exp(-max(out_,0.)/far*1.5));
  // the back: pale, a little darker towards the crease where it bends away, and a bright cut edge
  vec3 b=mix(vec3(.965,.937,.885),texture(uA,clamp(q/uView,0.,1.)).rgb,.13);b*=1.+fib(q*.62)*.16+fib(q*.11)*.12;b*=1.-.26*exp(-d/far*1.0);b+=.10*exp(-d/far*9.);b=mix(b,vec3(1.,.985,.95),smoothstep(.085,.05,-out_));
  return mix(c,b,smoothstep(px,-px,out_));}
// two ways to pleat a sheet: chevrons side to side, and chevrons rising
void main(){
  if(uM==2){o=vec4(page(),1.);return;}
  vec2 V=uM==1?uView.yx:uView,F=uM==1?uFrom.yx:uFrom,p=uM==1?v.yx:v;
  float W=max(uView.x/7.,uView.y*.075),H=W*1.25,amp=W*.62;
  float z=tri(p.y/H*.5),side=fract(p.y/H*.5)<.5?-1.:1.;float sx=p.x+z*amp;
  float c=floor(sx/W),f=sx/W-c,far=length(V*vec2(1.,.75));
  vec2 m=vec2((c+.5)*W-z*amp,p.y);
  float d=length((m-F)*vec2(1.,.72))/far;
  float t=clamp((uT*1.52-d*1.06)/.46,0.,1.);float a=t*t*t*(t*(t*6.-15.)+10.),lift=sin(a*3.14159);
  p.y+=lift*(z-.5)*.34;
  float b=1.-a;vec3 col;float x0=c*W-z*amp;
  float ridge=abs(f-b)*W;
  if(f<b){float u=f/max(b,.0001);vec2 q=vec2(x0+u*W,p.y);col=texture(uA,(uM==1?q.yx:q)/uView).rgb;col*=mix(1.,.62,a)*(1.+side*.07*lift);col*=1.-.30*lift*exp(-f*W*3.5);}
  else{float u=(f-b)/max(a,.0001);vec2 q=vec2(x0+u*W,p.y);col=texture(uB,(uM==1?q.yx:q)/uView).rgb;col*=mix(1.16,1.,a)*(1.+side*.07*lift);col*=1.-.34*lift*exp(-(1.-f)*W*3.);}
  col+=vec3(1.,.97,.9)*.34*lift*exp(-ridge*26.);
  float cr=min(z,1.-z)*H;col*=1.-.10*lift*exp(-cr*14.);
  o=vec4(col,1.);}`;

const ONE=[1,1,1];
class Draw{
  constructor(cv){
    const gl=this.gl=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
    if(!gl)throw new Error('webgl2');
    this.cv=cv;this.fall=this.at=0;this.lt=ONE;this.init();
  }
  prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(q));gl.attachShader(p,q)}
    gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}return{p,u}}
  init(){
    const gl=this.gl;
    this.pL=this.prog(VS_Q,FS_LAYER);this.pK=this.prog(VS_Q,FS_SKY);this.pS=this.prog(VS_S,FS_S);this.pT=this.prog(VS_T,FS_T);this.pF=this.prog(VS_Q,FS_F);
    this.q=gl.createVertexArray();gl.bindVertexArray(this.q);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    const dyn=(at,st)=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);let o=0;at.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st*4,o*4);o+=n});return{v,b,a:new Float32Array(st*24000),n:0,st}};
    this.S=dyn([2,2,4],8);this.T=dyn([2,4,3],9);
    this.hd=new Float32Array(HN*HR);this.ht=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.ht);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R32F,HN,HR);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
    const f=root.FoldCutouts.fibre||root.FoldCutouts.makeFibre();this.ft=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.ft);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,f.n,f.n,0,gl.RGBA,gl.UNSIGNED_BYTE,f.d);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.fb=[null,null,null];
  }
  // a sheet handed to the graphics chip one strip at a time while it is still being drawn, so the run never stutters.
  // a browser saves drawings up until somebody looks at them, so each strip also makes it do the ones so far.
  // give it how many rows are finished; it gives the texture back when all of them have gone over
  slowly(cv){const gl=this.gl,W=cv.width,H=cv.height,S=256,c=document.createElement('canvas');c.width=W;c.height=S;const g=c.getContext('2d');let t=null,y=0;
    return done=>{if(!t){t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(W,H)))+1,gl.RGBA8,W,H);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
      gl.bindTexture(gl.TEXTURE_2D,t);if(y<H){if(y+S>done)return null;g.clearRect(0,0,W,S);g.drawImage(cv,0,-y);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);y+=S;return null}
      gl.generateMipmap(gl.TEXTURE_2D);c.width=c.height=1;return t}}
  atlas(cv){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}
  size(w,h){if(this.w===w&&this.h===h)return;this.w=w;this.h=h;this.cv.width=w;this.cv.height=h;for(const f of this.fb)if(f){this.gl.deleteFramebuffer(f.f);this.gl.deleteTexture(f.t)}this.fb=[null,null,null]}
  // k: a sheet may be a little coarser than the screen, where everything on it is moving
  target(i,k){const gl=this.gl,w=k?Math.round(this.w*k):this.w,h=k?Math.round(this.h*k):this.h;if(i==null){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.w,this.h);return}
    if(!this.fb[i]){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);this.fb[i]={f,t}}
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb[i].f);gl.viewport(0,0,w,h)}
  // draw only inside this part of the page
  only(x0,y0,x1,y1){const gl=this.gl;if(x0==null){gl.disable(gl.SCISSOR_TEST);return}const c=(v,m)=>Math.max(0,Math.min(m,v)),X=this.w/this.vw,Y=this.h/this.vh,a=c(Math.floor(x0*X),this.w),b=c(Math.floor(y0*Y),this.h);gl.enable(gl.SCISSOR_TEST);gl.scissor(a,b,c(Math.ceil(x1*X),this.w)-a,c(Math.ceil(y1*Y),this.h)-b)}
  view(vw,vh){this.vw=vw;this.vh=vh;this.px=vw/this.w;this.fall=0}
  // how steeply the page you run on falls away to the right, measured from where he stands. The hills behind stay level
  slope(fall,at){this.fall=fall;this.at=at}
  heights(){const gl=this.gl;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.ht);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,HN,HR,gl.RED,gl.FLOAT,this.hd);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.ft);gl.activeTexture(gl.TEXTURE0)}
  // x (in view units) of a height sample
  hx(i){return((i/(HN-1))-.1)/.8*this.vw}
  sky(w,org,sun,time){const gl=this.gl,{p,u}=this.pK;gl.useProgram(p);gl.uniform2f(u.uView,this.vw,this.vh);gl.uniform4f(u.uRect,0,0,this.vw,this.vh);gl.uniform1i(u.uFib,2);gl.uniform3fv(u.uS,w.Sky);gl.uniform3fv(u.uR,w.Sun);gl.uniform2f(u.uSun,sun[0],sun[1]);gl.uniform1f(u.uSunR,sun[2]);gl.uniform1f(u.uPx,this.px);gl.uniform1f(u.uTime,time);gl.uniform1f(u.uNight,w.stars||0);gl.uniform2f(u.uOrg,org[0],org[1]);if(u.uSh)gl.uniform3fv(u.uSh,w.Sh);
    gl.bindVertexArray(this.q);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.BLEND)}
  layer(row,o){const gl=this.gl,{p,u}=this.pL;gl.useProgram(p);gl.uniform2f(u.uView,this.vw,this.vh);
    let top=-99;for(let i=0;i<HN;i++){const h=this.hd[row*HN+i];if(h>top)top=h}top=Math.min(this.vh,top+(o.soft||.5)*1.8);if(top<=0)return;
    gl.uniform4f(u.uRect,0,Math.max(0,o.bottom||0),this.vw,top);gl.uniform1i(u.uH,1);gl.uniform1i(u.uFib,2);gl.uniform1i(u.uRow,row);gl.uniform1i(u.uRowB,o.floor==null?-1:o.floor);gl.uniform1f(u.uPx,this.px);gl.uniform1f(u.uSoft,o.soft||.5);gl.uniform1f(u.uShade,o.shade==null?.4:o.shade);gl.uniform1f(u.uAlpha,o.alpha==null?1:o.alpha);gl.uniform1f(u.uSeed,o.seed||0);gl.uniform1f(u.uWob,o.wob||0);if(u.uTime)gl.uniform1f(u.uTime,o.time||0);gl.uniform1f(u.uWater,o.water||0);gl.uniform1f(u.uFlat,o.flat?1:0);
    gl.uniform3fv(u.uC,o.c);gl.uniform4fv(u.uOff,o.off||[1.2,3,6,10]);gl.uniform3fv(u.uSh,o.sh);gl.uniform2f(u.uOrg,o.org[0],o.org[1]);gl.bindVertexArray(this.q);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  // pictures
  spr(a,x,y,sx,sy,rot,al,tint){if(!a)return;const S=this.S,A=S.a;if(x+9*Math.abs(sx)<0||x-9*Math.abs(sx)>this.vw)return;y+=this.fall*(this.at-x);const c=Math.cos(rot||0),s=Math.sin(rot||0),l=-a.ox*sx,r=(a.w-a.ox)*sx,b=-a.oy*sy,t=(a.h-a.oy)*sy;let n=S.n;al=al==null?1:al;const l3=this.lt,R=(tint?tint[0]:1)*l3[0],G=(tint?tint[1]:1)*l3[1],B=(tint?tint[2]:1)*l3[2];
    const P=[[l,b,a.u0,a.v1],[r,b,a.u1,a.v1],[l,t,a.u0,a.v0],[l,t,a.u0,a.v0],[r,b,a.u1,a.v1],[r,t,a.u1,a.v0]];
    for(const q of P){A[n++]=x+q[0]*c-q[1]*s;A[n++]=y+q[0]*s+q[1]*c;A[n++]=q[2];A[n++]=q[3];A[n++]=R;A[n++]=G;A[n++]=B;A[n++]=al}S.n=n}
  flushS(tex){const S=this.S,gl=this.gl;if(!S.n)return;gl.useProgram(this.pS.p);gl.uniform2f(this.pS.u.uView,this.vw,this.vh);gl.uniform1i(this.pS.u.uT,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.bindVertexArray(S.v);gl.bindBuffer(gl.ARRAY_BUFFER,S.b);gl.bufferData(gl.ARRAY_BUFFER,S.a.subarray(0,S.n),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,S.n/8);S.n=0}
  // facets
  tri(x0,y0,x1,y1,x2,y2,r,g,b,a){const T=this.T,A=T.a;let n=T.n;if(n>A.length-40)return;const f=this.fall,V=[x0,y0,x1,y1,x2,y2];for(let i=0;i<3;i++){A[n++]=V[i*2];A[n++]=V[i*2+1]+f*(this.at-V[i*2]);A[n++]=r;A[n++]=g;A[n++]=b;A[n++]=a;const pl=this.plain?5:0;A[n++]=pl+(i===0?1:0);A[n++]=pl+(i===1?1:0);A[n++]=pl+(i===2?1:0)}T.n=n}
  flushT(shadow,sh,keep){const T=this.T,gl=this.gl;if(!T.n)return;const{p,u}=this.pT;gl.useProgram(p);gl.uniform2f(u.uView,this.vw,this.vh);gl.uniform1i(u.uFib,2);gl.bindVertexArray(T.v);gl.bindBuffer(gl.ARRAY_BUFFER,T.b);gl.bufferData(gl.ARRAY_BUFFER,T.a.subarray(0,T.n),gl.DYNAMIC_DRAW);const n=T.n/9;
    if(shadow){ // a soft shadow: the same shape laid down faintly many times
      gl.uniform4f(u.uTint,sh[0],sh[1],sh[2],1);gl.blendColor(0,0,0,shadow);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
      // facets overlap, so darkening uses the depth of colour only once per pass
      for(let i=0;i<9;i++){const a=i*2.4,r=.05*Math.sqrt(i);gl.uniform2f(u.uOffs,.07+Math.cos(a)*r,-.11+Math.sin(a)*r);gl.drawArrays(gl.TRIANGLES,0,n)}
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
    gl.uniform4f(u.uTint,0,0,0,0);gl.uniform2f(u.uOffs,0,0);gl.drawArrays(gl.TRIANGLES,0,n);if(!keep)T.n=0}
  // an empty sheet, to be folded away
  blank(c){const gl=this.gl;this.target(0);gl.clearColor(c[0],c[1],c[2],1);gl.clear(gl.COLOR_BUFFER_BIT)}
  refold(t,from,kind,old){const gl=this.gl,{p,u}=this.pF;gl.useProgram(p);gl.uniform2f(u.uView,this.vw,this.vh);if(u.uRect)gl.uniform4f(u.uRect,0,0,this.vw,this.vh);gl.uniform2f(u.uFrom,from[0],from[1]);gl.uniform1f(u.uT,t);gl.uniform1i(u.uM,kind||0);gl.uniform1i(u.uFib,2);gl.uniform1i(u.uA,0);gl.uniform1i(u.uB,3);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.fb[1].t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fb[old||0].t);gl.bindVertexArray(this.q);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.BLEND)}
}
root.FoldDraw={Draw,HN,HR,ONE};
})(window);
