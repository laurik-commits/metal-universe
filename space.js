// The 3D view: WebGL2 drawn directly, no library.
const cv=document.getElementById('gl');
// calm: the device asks for less motion and the visitor has not turned it on here; still: motion is off right now
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;let calm=quiet;try{if(localStorage.getItem('motion')==='on')calm=false}catch(e){}
let still=calm;
const cam={x:0,y:0,z:0,yaw:.5,pitch:.42,d:900,ox:0,oy:0};let goal={ox:0,oy:0};
let W=1,H=1,dpr=Math.min(devicePixelRatio||1,2),vp=new Float32Array(16),vpOld=[],gl=null,fly=null,spin=.035,vel={yaw:0,pitch:0},lastTouch=0;
let year=2027,focusOn=0,focusT=0; // focusOn: 1 while a question or topic dims the rest
const G={};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
function matrix(){
 const f=1/Math.tan(.44),a=W/H,n=.5,fa=30000,cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const zx=sy*cp,zy=sp,zz=cy*cp,xx=cy,xz=-sy,yx=-sy*sp,yy=cp,yz=-cy*sp;// right, up, back
 const ex=cam.x+zx*cam.d,ey=cam.y+zy*cam.d,ez=cam.z+zz*cam.d;
 const tx=-(xx*ex+xz*ez),ty=-(yx*ex+yy*ey+yz*ez),tz=-(zx*ex+zy*ey+zz*ez),A=f/a,B=f,C=(fa+n)/(n-fa),D=2*fa*n/(n-fa);
 const o=cam.ox,p=cam.oy;
 vp=new Float32Array([A*xx-o*zx,B*yx-p*zx,C*zx,-zx, -o*zy,B*yy-p*zy,C*zy,-zy, A*xz-o*zz,B*yz-p*zz,C*zz,-zz, A*tx-o*tz,B*ty-p*tz,C*tz+D,-tz]);
 cam.right=[xx,0,xz];cam.up=[yx,yy,yz]}
function project(p){const w=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];if(w<1)return null;
 return[(( vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12])/w*.5+.5)*W,(.5-(vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13])/w*.5)*H,w]}
const home={c:[0,0,0],r:98};let hits=0,lod=1; // hits: how many stars are lit; lod: share of stars drawn from far away on a slow phone
const fit=r=>r/Math.sin(.44)/Math.min(1,W/H*1.15);
function go(p,d,ms=1900,yaw){
 const near=(t,c)=>c+Math.atan2(Math.sin(t-c),Math.cos(t-c));
 const b={x:p[0],y:p[1],z:p[2],d,yaw:yaw==null?cam.yaw+(still?0:.5):near(yaw,cam.yaw)};vel.yaw=vel.pitch=0;
 if(still){Object.assign(cam,b);return}
 const a={x:cam.x,y:cam.y,z:cam.z,d:cam.d,yaw:cam.yaw},hop=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 fly={a,b,t0:clock,ms,hop:hop*.55}}
let clock=0;
function step(dt){
 clock+=dt*1000;
 if(fly){const k=Math.min(1,(clock-fly.t0)/fly.ms),e=k*k*k*(k*(k*6-15)+10);for(const q of['x','y','z','yaw'])cam[q]=fly.a[q]+(fly.b[q]-fly.a[q])*e;
  cam.d=fly.a.d*Math.pow(fly.b.d/fly.a.d,e)+Math.sin(Math.PI*e)*fly.hop;if(k>=1)fly=null}
 else{cam.yaw+=vel.yaw*dt+(clock-lastTouch>2500&&!still?spin*dt:0);cam.pitch+=vel.pitch*dt;const k=Math.exp(-dt*3.2);vel.yaw*=k;vel.pitch*=k}
 cam.pitch=Math.max(-1.45,Math.min(1.45,cam.pitch));
 const s=still?1:1-Math.exp(-dt*5);cam.ox+=(goal.ox-cam.ox)*s;cam.oy+=(goal.oy-cam.oy)*s;focusT+=(focusOn-focusT)*s}

const VS={
star:`#version 300 es
in vec3 p;in vec3 c;in vec4 a;in float hl;uniform mat4 vp;uniform float px,yr,time,dist,foc,mn,mh;out vec3 vc;out float vs,vb;
void main(){vec4 q=vp*vec4(p,1.);gl_Position=q;float age=yr-a.y;float born=smoothstep(0.,.12,age);float flash=exp(-max(age,0.)*2.2)*step(yr,2026.4)*step(0.,age);
 float s=a.x*(1.+hl*.5*foc)*(1.+flash*1.6);float ps=s*px/q.w;float dim=mix(1.,mix(.09,1.25,hl),foc);
 vb=born*dim*(.86+.14*sin(time*1.3+a.z*40.))*clamp(1.55-q.w/(dist*1.55+60.),.28,1.)+flash*.6*dim;
 float m=mix(mn,mh,hl*foc);if(ps<m){vb*=mix(mix(.3,.6,foc*hl),1.,ps/m);ps=m;}vs=min(ps,170.);gl_PointSize=vs;vc=c;if(born<=0.||q.w<1.)gl_Position=vec4(9.,9.,9.,1.);}`,
fog:`#version 300 es
in vec3 p;in vec3 c;in vec2 a;uniform mat4 vp;uniform float px,foc,yr;out vec3 vc;out float vb;
void main(){vec4 q=vp*vec4(p,1.);gl_Position=q;float ps=a.x*px/q.w;gl_PointSize=clamp(ps,1.,420.);vc=c;vb=mix(1.,.22,foc)*smoothstep(2.,30.,q.w)*smoothstep(a.y,a.y+2.,yr);if(q.w<2.)gl_Position=vec4(9.,9.,9.,1.);}`,
dust:`#version 300 es
in vec4 p;uniform mat4 vp,vo;uniform float px;out float vb;void main(){vec4 q=vp*vec4(p.xyz,1.),o=vo*vec4(p.xyz,1.);gl_Position=p.w<.5?q:o;vb=(p.w<.5?.5:0.)*clamp(130./q.w,.12,1.);gl_PointSize=clamp(px*.35/q.w,1.,3.);if(q.w<1.||o.w<1.)gl_Position=vec4(9.,9.,9.,1.);}`,
line:`#version 300 es
in vec3 p;in vec4 c;in float t;uniform mat4 vp;uniform float foc;out vec4 vc;out float vt;void main(){vec4 q=vp*vec4(p,1.);gl_Position=q;vc=c;vt=t;}`,
quad:`#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`};
const FS={
star:`#version 300 es
precision highp float;in vec3 vc;in float vs,vb;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d);if(r>1.)discard;
 float core=exp(-r*r*34.)*1.5,halo=pow(1.-r,3.4)*.34,sp=0.;if(vs>26.){sp=(exp(-abs(d.x)*38.)+exp(-abs(d.y)*38.))*pow(1.-r,2.)*.5*smoothstep(26.,60.,vs);}
 vec3 k=mix(vc,vec3(1.),clamp(core*.42,0.,.62))*(core+halo+sp);o=vec4(k*vb,0.);}`,
fog:`#version 300 es
precision highp float;in vec3 vc;in float vb;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float a=1.-r*r;o=vec4(vc*a*a*.092*vb,0.);}`,
dust:`#version 300 es
precision mediump float;in float vb;out vec4 o;void main(){o=vec4(vec3(.62,.66,.72)*vb,0.);}`,
line:`#version 300 es
precision highp float;in vec4 vc;in float vt;uniform float time,flow,gain;out vec4 o;void main(){float k=1.;if(flow>.5){float f=fract(vt-time*.38);k=.34+3.4*pow(f,14.)*step(f,.995)+.5*smoothstep(.75,1.,vt);}o=vec4(vc.rgb*vc.a*k*gain,0.);}`,
quad:`#version 300 es
precision mediump float;in vec2 u;uniform sampler2D t;out vec4 o;void main(){o=vec4(texture(t,u).rgb,1.);}`};
function prog(n){const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS[n]],[gl.FRAGMENT_SHADER,FS[n]]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(n,gl.getShaderInfoLog(h));gl.attachShader(P,h)}
 gl.linkProgram(P);const u={};for(let i=0;i<gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i++){const q=gl.getActiveUniform(P,i).name;u[q]=gl.getUniformLocation(P,q)}return{P,u}}
function mesh(P,attrs){const v=gl.createVertexArray();gl.bindVertexArray(v);const m={v,n:0};for(const[k,n,data]of attrs){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);const l=gl.getAttribLocation(P.P,k);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)}m[k]=b;if(data)m.n=data.length/n}return m}
const put=(m,k,d)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m[k]);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)};
let col,colT,hl,hlT;
function setup(){
 gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
 for(const k in VS)G[k]=prog(k);
 const n=S.length,p=new Float32Array(n*3),a=new Float32Array(n*4);col=new Float32Array(n*3);colT=new Float32Array(n*3);hl=new Float32Array(n);hlT=new Float32Array(n);
 S.forEach((s,i)=>{p.set(s.p,i*3);col.set(s.col,i*3);colT.set(s.col,i*3);a.set([1.4+Math.sqrt(Math.min(s.c,3000))*.42,(s.y||2004)+hash(i)*.95,hash(i+9),0],i*4)});
 G.stars=mesh(G.star,[['p',3,p],['c',3,col],['a',4,a],['hl',1,hl]]);
 const f=[],fc=[],fa=[];S.forEach((s,i)=>{if(hash(i*3.3)<1700/n){f.push(...s.p);fc.push(...s.col);fa.push(26+hash(i)*34,s.y)}});
 G.fogs=mesh(G.fog,[['p',3,new Float32Array(f)],['c',3,new Float32Array(fc)],['a',2,new Float32Array(fa)]]);
 const d=[];for(let i=0;i<1300;i++){const r=70+home.r*2.6*Math.pow(hash(i+.5),1.3),u=hash(i+.2)*2-1,t=hash(i+.7)*6.283,q=Math.sqrt(1-u*u),v=[r*q*Math.cos(t),r*u*.7,r*q*Math.sin(t)];d.push(...v,0,...v,1)}
 G.dusts=mesh(G.dust,[['p',4,new Float32Array(d)]]);
 G.cons=mesh(G.line,[['p',3,new Float32Array(3)],['c',4,new Float32Array(4)],['t',1,new Float32Array(1)]]);G.cites=mesh(G.line,[['p',3,new Float32Array(3)],['c',4,new Float32Array(4)],['t',1,new Float32Array(1)]]);G.cites.n=0;
 G.q=mesh(G.quad,[['p',2,new Float32Array([-1,-1,3,-1,-1,3])]]);
 G.tex=gl.createTexture();G.fb=gl.createFramebuffer();gl.enable(gl.BLEND);return true}
function size(){W=innerWidth;H=innerHeight;cv.width=W*dpr|0;cv.height=H*dpr|0;if(gl){G.w=Math.max(1,cv.width>>2);G.h=Math.max(1,cv.height>>2);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,G.w,G.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,G.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,G.tex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}}
let moving=0;
function setLight(){moving=1.2}
function ease(dt){if(moving<=0)return;moving-=dt;const k=still||moving<=0?1:1-Math.exp(-dt*6);for(let i=0;i<hl.length;i++)hl[i]+=(hlT[i]-hl[i])*k;for(let i=0;i<col.length;i++)col[i]+=(colT[i]-col[i])*k;put(G.stars,'hl',hl);put(G.stars,'c',col)}
function draw(){
 matrix();vpOld.push(vp);if(vpOld.length>5)vpOld.shift();
 const use=(n,m)=>{const g=G[n];gl.useProgram(g.P);if(g.u.vp)gl.uniformMatrix4fv(g.u.vp,false,vp);gl.bindVertexArray(m.v);return g.u},px=cv.height/2/Math.tan(.44)*.75;
 gl.bindFramebuffer(gl.FRAMEBUFFER,G.fb);gl.viewport(0,0,G.w,G.h);gl.clearColor(.022,.026,.034,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE);
 let u=use('fog',G.fogs);gl.uniform1f(u.px,px/4);gl.uniform1f(u.foc,focusT);gl.uniform1f(u.yr,year);gl.drawArrays(gl.POINTS,0,G.fogs.n);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);use('quad',G.q);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.BLEND);
 u=use('dust',G.dusts);gl.uniformMatrix4fv(u.vo,false,vpOld[0]);gl.uniform1f(u.px,px);gl.drawArrays(gl.LINES,0,G.dusts.n);gl.drawArrays(gl.POINTS,0,G.dusts.n);
 u=use('line',G.cons);gl.uniform1f(u.flow,0);gl.uniform1f(u.gain,(1-focusT*.8)*(year>2026?1:.25));gl.drawArrays(gl.LINES,0,G.cons.n);
 if(G.cites.n){u=use('line',G.cites);gl.uniform1f(u.flow,1);gl.uniform1f(u.gain,1);gl.uniform1f(u.time,still?0:clock/1000);gl.drawArrays(gl.LINES,0,G.cites.n)}
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);u=use('star',G.stars);gl.uniform1f(u.px,px);gl.uniform1f(u.yr,year);gl.uniform1f(u.time,still?0:clock/1000);gl.uniform1f(u.dist,cam.d);gl.uniform1f(u.foc,focusT);gl.uniform1f(u.mn,cam.d>700?2.3:3.2);gl.uniform1f(u.mh,hits>4000?2.8:hits>800?4:5.5);gl.drawArrays(gl.POINTS,0,lod<1&&!focusOn&&cam.d>500?G.stars.n*lod|0:G.stars.n)}
// the points of one curved citation line; drawing and tapping share it
function curve(a,b,bend){const n=bend?24:1,L=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*.22;return Array.from({length:n+1},(_,i)=>{const e=i/n;return[0,1,2].map(j=>a[j]+(b[j]-a[j])*e+(bend&&j===1?Math.sin(Math.PI*e)*L:0))})}
function lines(m,segs){// segs: [a,b,[r,g,b],alpha,bend]
 const p=[],c=[],t=[];for(const[a,b,k,al,bend]of segs){const w=curve(a,b,bend),n=w.length-1;let q=null;for(let i=0;i<=n;i++){const e=i/n,z=w[i];if(q){p.push(...q,...z);c.push(...k,al,...k,al);t.push((i-1)/n,e)}q=z}}
 put(m,'p',new Float32Array(p));put(m,'c',new Float32Array(c));put(m,'t',new Float32Array(t));m.n=t.length}
