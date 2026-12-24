{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),low=s=>s[0].toLowerCase()+s.slice(1),nf=n=>n.toLocaleString('en');
const GOLD=[1,.72,.25],BLUE=[.25,.58,1];
// gal: the galaxy we are inside; topic, res (a question), cmp (two metals), sel (a star) are what the card shows
let gal=null,topic=null,res=null,cmp=null,sel=null,D=null,route=null,routes=[],near=[],tops=[],hist=[],playing=false,asked=0,intro=false,tour=null;
const EX=['Titanium vs 316L','Hydrogen','Green laser','Aluminium vs copper','Hot cracking','Powder reuse titanium'];
$('chips').innerHTML=EX.map(e=>`<button type="button">${esc(e)}</button>`).join('');$('chips').insertAdjacentHTML('afterbegin','<button type="button" id="tour">Take a tour</button>'+(quiet?'<button type="button" id="motion"></button>':'')+'<button type="button" id="byname">Find an author</button>');
const motion=()=>{if(quiet)$('motion').textContent=calm?'Turn motion on':'Turn motion off'};motion();

// far enough to see all galaxies, whether the screen is tall or wide
const far=()=>Math.max(home.h/(W/H)*.92,home.v*1.25)/Math.tan(.44)+home.h*.25;
async function boot(){
 M=await get('meta.json');
 // a long file: show how much of it has arrived
 const r=await fetch('stars.json');if(!r.ok)throw Error(r.status);let a;
 if(r.body){const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;$('bytes').textContent=Math.min(99,Math.round(n/M.bytes*100))+'%'}a=JSON.parse(await new Blob(parts).text())}else a=await r.json();
 S=a.map((s,i)=>({p:[s[0],s[1],s[2]],y:s[3],c:s[4],g:s[5],k:s[6],ab:s[7],m:[s[8],s[9],s[10]],nc:s[12],nd:s[13],col:GAL[s[5]][2].map((v,j)=>Math.min(1,Math.max(0,v+(hash(i+j*.1)-.5)*.2)))}));
 GN=GAL.map(()=>0);S.forEach(s=>GN[s.g]++);
 // the round shape of all galaxies together
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];M.q.forEach((q,g)=>q.forEach((v,j)=>{lo[j]=Math.min(lo[j],v-M.rad[g]);hi[j]=Math.max(hi[j],v+M.rad[g])}));home.c=lo.map((v,j)=>(v+hi[j])/2);home.r=Math.max(...M.q.map((q,g)=>Math.hypot(...q.map((v,j)=>v-home.c[j]))+M.rad[g]))*.9;
 home.h=Math.max(...M.q.map((q,g)=>Math.hypot(q[0]-home.c[0],q[2]-home.c[2])+M.rad[g]*.9));home.v=Math.max(...M.q.map((q,g)=>Math.abs(q[1]-home.c[1])+M.rad[g]*.7));
 size();const ok=setup();size();
 if(!ok){$('load').textContent='This browser cannot draw 3D. Questions still work below.'}
 else{links0();[cam.x,cam.y,cam.z]=home.c;cam.d=far();cam.yaw=.5;
  // opening scene: start inside the titanium galaxy and pull back while the stars light up in the order they were published
  if(!still){const q=M.q[1];intro=true;document.body.classList.add('touring');year=2006;playing=true;fly={a:{x:q[0],y:q[1],z:q[2],d:M.rad[1]*.45,yaw:-2.3},b:{x:home.c[0],y:home.c[1],z:home.c[2],d:far(),yaw:.5},t0:clock,ms:10500,hop:0};Object.assign(cam,fly.a)}
  requestAnimationFrame(loop);$('load').style.opacity=0}
 count();makeLabels();
 // titles come in parts, the most cited articles first
 for(let k=0;k*M.nc<M.n;k++)get('names/'+k+'.json').then(l=>{l.forEach((x,j)=>NAMES[k*M.nc+j]=x);clearTimeout(boot.t);boot.t=setTimeout(refresh,300)}).catch(()=>{});
}
function refresh(){if($('panel').hidden)return;const y=$('body').scrollTop;if(sel!=null&&!route)openStar();else if(route)return;else if(res)panelQ();else if(cmp&&cmp.k!=null)cmpSubject(cmp.k,false);else if(topic!=null)topicPanel();else if(gal!=null&&$('crumb').textContent==='Galaxy')galPanel();$('body').scrollTop=y}
// faint arcs between galaxies: how much they cite each other for their size
function links0(){const l=[];for(let i=0;i<GAL.length;i++)for(let j=0;j<i;j++)l.push([(M.flow[i][j]+M.flow[j][i])/Math.sqrt(GN[i]*GN[j]),i,j]);l.sort((a,b)=>b[0]-a[0]);
 lines(G.cons,l.slice(0,22).map(([v,i,j])=>[M.q[i],M.q[j],GAL[i][2].map((x,k)=>(x+GAL[j][2][k])/2),.12+.4*v/l[0][0],1]))}
function count(){let n=0;if(year>=2026.9)n=S.length;else for(let i=0;i<S.length;i++)if((S[i].y||2004)+hash(i)*.95<=year)n++;$('count').textContent=nf(n)+(year>=2026.9?' articles in '+GAL.length+' galaxies':' articles by '+Math.min(2026,Math.floor(year)))}

// ---- frame loop
// drawing rests after 90 seconds without a touch, to spare the battery
let last=0,slow=0,frames=0,input=0;for(const e of['pointerdown','pointermove','wheel','keydown'])addEventListener(e,()=>input=performance.now(),{passive:true,capture:true});
function loop(t){const dt=Math.min(.05,(t-last)/1000||.016);last=t;requestAnimationFrame(loop);if(document.hidden||t-input>90000&&!fly&&!tour&&!playing)return;
 if(++frames>40){slow=slow*.96+dt*1000*.04;if(slow>30&&frames>120){if(dpr>1)dpr=Math.max(1,dpr-.5);else if(lod>.35)lod*=.7;frames=0;slow=0;size()}}
 tick(dt)}
function tick(dt){step(dt);if(playing){year+=dt*(year<2014?3.2:1.25)*(intro?1.45:1);if(year>=2027){year=2027;play(false);if(intro){intro=false;document.body.classList.remove('touring')}}yearUI()}if(tour)tourStep();ease(dt);draw();enter();placeLabels()}
window.__tick=tick;window.__st=()=>({gal,sel,route,routes,res,cmp,lod,tops});
// a flight past five galaxies that ends at the most cited star and everything that cites it
const cap=$('cap');
function say(a,b){cap.hidden=false;cap.innerHTML=`<b>${esc(a)}</b><span>${esc(b)}</span>`;cap.style.animation='none';cap.offsetWidth;cap.style.animation=''}
function startTour(){still=false;clear();hide();setGal(null);relight();skip();document.body.classList.add('touring');
 const share=(g,k)=>{let a=0;for(const s of S)if(s.g===g&&has(s,k))a++;return a},k=n=>SUBJ.findIndex(x=>x[0]===n),pc=(g,n)=>Math.round(share(g,k(n))/GN[g]*100);
 const best=S.findIndex(s=>s.nd===S.reduce((m,x)=>Math.max(m,x.nd),0));
 tour={n:-1,t:0,l:[[1,'Ti-6Al-4V',`${nf(GN[1])} articles, ${pc(1,'Implants and bone')}% mention implants, bone or scaffolds`],[5,'Aluminium',`${nf(GN[5])} articles, ${pc(5,'Hot cracking')}% deal with cracking`],[4,'Nickel superalloys',`${nf(GN[4])} articles, ${pc(4,'Turbines')}% mention turbines`],[2,'316L stainless steel',`${nf(GN[2])} articles, ${pc(2,'Corrosion')}% mention corrosion`],[7,'High-entropy alloys',`${nf(GN[7])} articles, ${nf(S.filter(s=>s.g===7&&s.y>=2024).length)} of them since 2024`]],best}}
function tourStep(){if(clock<tour.t)return;tour.n++;const s=tour.l[tour.n];
 if(s){tour.t=clock+5200;const[g,a,b]=s;go(M.q[g],Math.min(fit(M.rad[g])*.62,M.rad[g]*2),still?0:2600,cam.yaw+1.1);say(a,b)}
 else if(tour.n===tour.l.length){tour.t=clock+9000;const i=tour.best;say(name(i)[0],`${S[i].y}. ${nf(S[i].nd)} articles on this map cite it`);pick(i,true,true)}
 else{endTour();clear();relight();still=false;go(home.c,far(),3200);still=calm}}
function endTour(){if(!tour)return;tour=null;still=calm;cap.hidden=true;document.body.classList.remove('touring')}
function skip(){if(!intro)return;intro=false;document.body.classList.remove('touring');year=2027;play(false);yearUI()}
// flying close to a galaxy opens it, flying away closes it
function enter(){if(tour||intro||fly||res||cmp||sel!=null||topic!=null||frames%8)return;
 if(gal!=null){if(cam.d>fit(M.rad[gal])*1.7||dist3([cam.x,cam.y,cam.z],M.q[gal])>M.rad[gal]*1.5){setGal(null);if($('crumb').textContent==='Galaxy')hide()}return}
 let b=null,bd=1e9;M.q.forEach((q,g)=>{const d=dist3([cam.x,cam.y,cam.z],q)/M.rad[g];if(d<1&&d<bd){bd=d;b=g}});if(b!=null&&cam.d<fit(M.rad[b])*1.2)setGal(b)}
const dist3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

// ---- labels
const L=$('labels');let nearEls=[],numEls=[],galEls=[],ret,ret2,tag;
function makeLabels(){GAL.forEach((g,k)=>{const b=document.createElement('button');b.className='gal';b.innerHTML=esc(g[1])+`<small>${nf(GN[k])}</small>`;b.style.color=hex(g[2].map(v=>v*.7+.3));b.onclick=()=>showGal(k);L.append(b);galEls.push({el:b,k,w:b.offsetWidth})});
 for(let i=0;i<5;i++){const d=document.createElement('div');d.className='near';L.append(d);nearEls.push(d)}
 for(let i=0;i<12;i++){const b=document.createElement('button');b.className='num';b.textContent=i+1;b.hidden=true;L.append(b);numEls.push(b)}
 ret=document.createElement('div');ret.className='ret';ret.hidden=true;L.append(ret);ret2=ret.cloneNode();L.append(ret2);tag=document.createElement('div');tag.className='near';tag.style.color='#f1efe9';L.append(tag)}
// the subjects of one galaxy, worked out when it is entered
function setGal(g){if(g===gal)return;gal=g;for(const t of tops)t.el?.remove();tops=[];
 if(g==null){links0();relight();return}
 const by=TOPICS.map(()=>[]);S.forEach((s,i)=>{if(s.g===g)by[s.k].push(i)});const seg=[];
 by.forEach((m,k)=>{const t={k,m,n:TOPICS[k]};tops.push(t);if(m.length<10||k===22)return;
  t.med=[0,1,2].map(j=>m.map(i=>S[i].p[j]).sort((x,y)=>x-y)[m.length>>1]);t.r=m.map(i=>dist3(S[i].p,t.med)).sort((x,y)=>x-y)[m.length*.6|0];
  const b=document.createElement('button');b.className='topic';b.textContent=t.n;b.style.color=hex(FAM[TF[k]].map(v=>v*.65+.35));b.onclick=()=>showTopic(k);L.append(b);t.el=b;t.w=b.offsetWidth;
  const core=m.filter(i=>dist3(S[i].p,t.med)<=t.r).slice(0,12),inn=[core[0]],out=core.slice(1);// already ordered by citations
  while(out.length){let q=[1e9];for(const x of inn)out.forEach((y,o)=>{const d=dist3(S[x].p,S[y].p);if(d<q[0])q=[d,x,y,o]});seg.push([S[q[1]].p,S[q[2]].p,FAM[TF[k]],.28]);inn.push(q[2]);out.splice(q[3],1)}});
 tops.order=tops.filter(t=>t.el).sort((a,b)=>b.m.length-a.m.length);
 if(gl)lines(G.cons,seg);relight()}
const at=(e,x,y)=>e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
let fc=0,nearSet=[];
function freeBox(){const p=!$('panel').hidden,wide=W>=860,min=$('panel').classList.contains('min');return{x:wide&&p?W-420:W,y0:58,y1:p&&!wide&&!min?H*.53-86:H-(p&&!wide?136:150)}}
function placeLabels(){const box=freeBox(),used=[],hit=(x,y,w,h)=>used.some(u=>x<u[0]+u[2]&&u[0]<x+w&&y<u[1]+u[3]&&u[1]<y+h);
 const inside=(x,y,w,h)=>x>4&&x+w<box.x-4&&y>box.y0&&y+h<box.y1;
 const top12=res&&sel==null?res.list:null;
 numEls.forEach((e,n)=>{const i=top12?.[n]?.[0],q=i!=null&&S[i].y<=year?project(S[i].p):null,x=q&&q[0]+8,y=q&&q[1]-26;if(!q||!inside(x,y,26,24)||hit(x,y,26,24)){e.hidden=true;return}e.hidden=false;at(e,x,y);used.push([x,y,26,24]);e.onclick=()=>pick(i)});
 const q=sel!=null&&project(S[sel].p);ret.hidden=!q;if(q){at(ret,q[0]-22,q[1]-22);used.push([q[0]-22,q[1]-22,44,44])}
 const e2=route&&project(S[route.j].p);ret2.hidden=tag.hidden=!e2;if(e2){ret2.style.borderColor=hex(route.out?GOLD:BLUE);at(ret2,e2[0]-22,e2[1]-22);tag.textContent=name(route.j)[0];tag.style.maxWidth='200px';const lx=Math.max(8,Math.min(box.x-208,e2[0]-100));at(tag,lx,e2[1]+24);used.push([lx,e2[1]-22,200,66])}
 const show=(t,p,h,o)=>{let v=0;if(p){const x=Math.max(5,Math.min(box.x-t.w-5,p[0]-t.w/2)),y=p[1]-h/2;at(t.el,x,y);if(o&&p[0]>0&&p[0]<box.x&&inside(x,y,t.w,h)&&!hit(x,y+5,t.w,h-10)){v=o;used.push([x,y+5,t.w,h-10])}}t.el.style.opacity=v;t.on=v>0;t.el.tabIndex=v?0:-1};
 // galaxy names: the biggest first, faint while something is lit
 const out=gal==null||cam.d>fit(M.rad[gal])*1.25;
 for(const t of galEls)show(t,project([M.q[t.k][0],M.q[t.k][1]+M.rad[t.k]*.25,M.q[t.k][2]]),48,!out||intro?0:sel!=null?.55:cmp?(cmp.A.includes(t.k)||cmp.B.includes(t.k)?1:0):res?(!res.scope||res.scope.includes(t.k)?.6:0):gal!=null?(t.k===gal?0:.5):1);
 for(const t of tops.order||[])show(t,project(t.med),44,sel!=null||res||cmp?0:topic==null?1:topic===t.k?1:0);
 // titles of the closest bright stars once the camera is near
 if(fc++%6===0){nearSet=[];if(cam.d<95&&!fly){const c=[],m=cam.d*1.6;for(let i=0;i<S.length;i++){const s=S[i];if(Math.abs(s.p[0]-cam.x)>m||Math.abs(s.p[1]-cam.y)>m||Math.abs(s.p[2]-cam.z)>m||i===sel||s.y>year||(focusOn&&!hlT[i]))continue;const p=project(s.p);if(p&&p[2]<cam.d*1.5&&p[0]>10&&p[0]<box.x&&p[1]>box.y0&&p[1]<box.y1)c.push([Math.log1p(s.c)*12/p[2],i])}c.sort((a,b)=>b[0]-a[0]);nearSet=c.slice(0,5).map(x=>x[1])}
  nearEls.forEach((e,n)=>{const i=nearSet[n];e.hidden=i==null;if(i!=null)e.textContent=name(i)[0]})}
 nearEls.forEach((e,n)=>{const i=nearSet[n];if(i==null)return;const p=project(S[i].p);if(!p){e.hidden=true;return}const x=p[0]+12,y=p[1]-10;if(hit(x,y,200,20)||!inside(x,y,120,20)){e.hidden=true;return}e.hidden=false;e.style.maxWidth=Math.min(220,box.x-x-8)+'px';used.push([x,y,200,20]);at(e,x,y)})}

// ---- what is lit
const own=i=>S[i].g===gal?FAM[TF[S[i].k]].map((v,j)=>Math.min(1,Math.max(0,v+(hash(i+j*.1)-.5)*.16))):S[i].col;
function light(set){hits=set?set.size:0;focusOn=set?1:0;for(let i=0;i<S.length;i++){const v=set?set.get(i):0;hlT[i]=v?v.w||v:0;const c=v?.c||(gal!=null&&!res&&!cmp?own(i):S[i].col);colT[i*3]=c[0];colT[i*3+1]=c[1];colT[i*3+2]=c[2]}setLight()}
function frame(ids){if(!ids.length)return;ids=ids.slice(0,400);const c=[0,1,2].map(j=>ids.map(i=>S[i].p[j]).sort((a,b)=>a-b)[ids.length>>1]),r=ids.map(i=>dist3(S[i].p,c)).sort((a,b)=>a-b)[ids.length*.9|0];go(c,Math.min(far(),fit(Math.max(14,r*1.1))))}
function relight(){
 if(!gl)return;
 if(sel!=null&&D){const m=new Map([[sel,1]]);for(const r of routes)m.set(r.j,{w:.8,c:r.out?GOLD:BLUE});light(m);drawRoutes();return}
 G.cites.n=0;
 if(sel!=null)light(new Map([[sel,1]]));
 else if(res)light(new Map(res.list.map(([i])=>[i,1])));
 else if(cmp)light(new Map(cmpHits().map(i=>[i,1])));
 else if(topic!=null)light(new Map(tops[topic].m.map(i=>[i,1])));else light(null)}
const ends=r=>r.out?[S[sel].p,S[r.j].p]:[S[r.j].p,S[sel].p];
function setRoutes(){// every line runs from the citing article to the cited one; at most 150 each way, the most cited first
 routes=[...D.cites.slice(0,150).map(j=>({j,out:true})),...D.cited.slice(0,150).map(j=>({j,out:false}))];for(const r of routes)r.pts=curve(...ends(r),1)}
function drawRoutes(){const g=[],e=cam.d*.0011;for(const r of routes){const on=route===r,c=r.out?GOLD:BLUE,a=on?1.3:route?.09:routes.length>120?.32:.5,[p,q]=ends(r);
  // screens draw lines one pixel wide, so the chosen one is drawn several times side by side
  for(const[x,y]of on?[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,-.7]]:[[0,0]]){const o=v=>v.map((w,k)=>w+(cam.right[k]*x+cam.up[k]*y)*e);g.push([o(p),o(q),c,a,1])}}
 lines(G.cites,g)}
// ---- one citation line
function linesAt(x,y,r){const s=project(S[sel].p),out=[];for(const t of routes){if(S[t.j].y>year)continue;let b=1e9,q=null;for(const p3 of t.pts){const p=project(p3);if(p&&q){const dx=p[0]-q[0],dy=p[1]-q[1],k=Math.max(0,Math.min(1,((x-q[0])*dx+(y-q[1])*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(q[0]+dx*k-x,q[1]+dy*k-y))}q=p}if(b<=r)out.push([b,t])}
 return s&&Math.hypot(s[0]-x,s[1]-y)<24?[]:out.sort((a,b)=>a[0]-b[0])}
const line2=i=>`${esc(who(i))}${S[i].y?', '+S[i].y:''}`;
function showRoute(t){route=t;for(let i=0;i<S.length;i++)hlT[i]=i===sel||i===t.j?1:hlT[i]?.3:0;setLight();drawRoutes();
 const[a,b]=t.out?[sel,t.j]:[t.j,sel],rest=near.filter(r=>r!==t),au=name(t.j)[1];
 const row=(i,w)=>`<p style="margin:0 0 12px"><span class="mut">${w}</span><br><b style="font-weight:${i===t.j?600:400};${i===t.j?'color:'+hex(t.out?GOLD:BLUE):''}">${esc(name(i)[0])}</b><br><span class="mut">${line2(i)}, ${esc(GAL[S[i].g][1])}, cited ${nf(S[i].c)} times</span></p>`;
 panel('Citation line',row(a,a===sel?'The star you opened':'This article')+row(b,b===sel?'cites the star you opened':'cites')+`<button class="act" id="goto">Fly to ${esc(au?au+(S[t.j].y?', '+S[t.j].y:''):'the other article')}</button>`
  +(rest.length?`<h3>Other lines under your finger</h3>`+rest.slice(0,8).map((r,n)=>`<button class="art" data-r="${n}"><i style="color:${hex(r.out?GOLD:BLUE)}">${r.out?'→':'←'}</i><span>${esc(name(r.j)[0])}<small>${line2(r.j)}${r.out?', cited by the star you opened':', cites the star you opened'}</small></span></button>`).join(''):''));
 $('goto').onclick=()=>pick(t.j);$('body').querySelectorAll('[data-r]').forEach(e=>e.onclick=()=>showRoute(rest[+e.dataset.r]))}

// ---- card
function panel(crumb,html){$('panel').hidden=false;$('panel').classList.remove('min');document.body.classList.add('open');$('crumb').textContent=crumb;$('body').innerHTML=html;$('body').scrollTop=0;shift()}
function hide(){$('panel').hidden=true;document.body.classList.remove('open');shift()}
function shift(){const p=!$('panel').hidden,wide=W>=860,min=$('panel').classList.contains('min');goal=wide?{ox:p?-406/W:0,oy:0}:{ox:0,oy:p&&!min?.5:.06}}
// one step back: line, star, subject of a comparison, question, topic, galaxy
function close(){if(route){route=null;relight();openStar();return}
 if(sel!=null){sel=D=null;routes=[];if(res){relight();return panelQ()}if(cmp){relight();return cmp.k!=null?cmpSubject(cmp.k,false):cmpPanel()}if(topic!=null){relight();return topicPanel()}if(gal!=null){relight();return galPanel()}relight();return hide()}
 if(cmp&&cmp.k!=null){cmp.k=null;relight();return cmpPanel()}
 if(topic!=null){topic=null;relight();return galPanel()}
 asked++;res=cmp=null;relight();hide()}
const who=i=>{const n=name(i);return n[1]?(n[2]>1?n[1]+' et al.':n[1]):'Author not recorded'};
const artRow=(i,n)=>`<button class="art" data-i="${i}"><i>${n}</i><span>${esc(name(i)[0])}<small>${line2(i)}${S[i].c?', cited '+nf(S[i].c)+' times':''}</small></span></button>`;
function wire(){$('body').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>pick(+b.dataset.i));$('body').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>showTopic(+b.dataset.k));$('body').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>cmpSubject(+b.dataset.s))}
const years=(l,c)=>{const y={};l.forEach(i=>y[S[i].y]=(y[S[i].y]||0)+1);const r=Array.from({length:17},(_,j)=>2010+j),mx=Math.max(1,...r.map(j=>y[j]||0));return`<div class="yrs" style="--c:${hex(c)}" role="img" aria-label="Articles per year, ${y[2026]||0} in 2026">${r.map(j=>`<i style="height:${(y[j]||0)/mx*100}%"></i>`).join('')}</div><div class="ends"><span>2010</span><span>${nf(y[2026]||0)} articles in 2026</span></div>`};
function clear(){skip();asked++;play(false);year=2027;yearUI();sel=D=route=topic=res=cmp=null;routes=[]}
function showGal(g){clear();setGal(g);relight();if(gl)go(M.q[g],fit(M.rad[g]*.95));galPanel()}
function galPanel(){const m=S.map((s,i)=>i).filter(i=>S[i].g===gal);
 panel('Galaxy',`<h2>${esc(GAL[gal][0])}</h2><p>${nf(m.length)} articles.${gal===0?' These name no metal, or several without a main one: reviews, monitoring, simulation, machines.':''}</p>${years(m,GAL[gal][2])}
 ${gal?`<button class="act" id="cmpb">Compare with another metal</button>`:''}
 <h3>Subjects in this galaxy</h3>${[...tops].filter(t=>t.m.length>9&&t.k!==22).sort((a,b)=>b.m.length-a.m.length).map(t=>`<button class="top" data-k="${t.k}"><span class="key" style="font-size:16px"><span><i style="background:${hex(FAM[TF[t.k]])}"></i>${esc(t.n)}</span></span><small>${nf(t.m.length)}</small></button>`).join('')}
 <h3>Most cited</h3>${m.slice(0,20).map((i,n)=>artRow(i,n+1)).join('')}`);wire();if($('cmpb'))$('cmpb').onclick=()=>startCmp([gal],[gal===2?1:2])}
function showTopic(k){clear();topic=k;relight();if(gl)frame(tops[k].m);topicPanel()}
function topicPanel(){const t=tops[topic];panel(GAL[gal][1],`<h2>${esc(t.n)}</h2><p>${nf(t.m.length)} articles on ${esc(GAL[gal][0])}.</p>${years(t.m,FAM[TF[topic]])}<h3>Most cited</h3>`+t.m.slice(0,30).map((i,n)=>artRow(i,n+1)).join(''));wire()}

// ---- two metals side by side
const gname=l=>l.length>1?(l.includes(1)?'Titanium':'Steels'):GAL[l[0]][1];
function startCmp(A,B,ks){clear();setGal(null);cmp={...compare(A,B),k:null,ks:ks||[]};relight();if(gl)frameGal([...A,...B]);cmpPanel()}
function frameGal(l){const c=[0,1,2].map(j=>l.reduce((a,g)=>a+M.q[g][j],0)/l.length);go(c,Math.min(far(),fit(Math.max(...l.map(g=>dist3(M.q[g],c)+M.rad[g]*.9)))))}
const cmpHits=()=>{const o=[];S.forEach((s,i)=>{if((cmp.A.includes(s.g)||cmp.B.includes(s.g))&&(cmp.k==null||has(s,cmp.k)))o.push(i)});return o};
function cmpRow(r){const{na,nb,A,B}=cmp,pa=r.a/na,pb=r.b/nb,m=Math.max(pa,pb,1e-9);return`<button class="row" data-s="${r.k}"><b>${esc(SUBJ[r.k][0])}</b><small>${nf(r.a)} for ${esc(gname(A))}, ${nf(r.b)} for ${esc(gname(B))}; about ${nf(Math.round(r.e))} expected</small><span class="duo"><i style="width:${pa/m*100}%;background:${hex(GAL[A[0]][2])}"></i><i style="width:${pb/m*100}%;background:${hex(GAL[B[0]][2])}"></i></span></button>`}
function cmpPanel(){const{A,B,na,nb,rows,all,ks}=cmp,sets=[...GAL.map((g,k)=>[k]).slice(1),[1,6],[2,3]],opt=X=>sets.map((s,n)=>`<option value="${n}"${s.join()===X.join()?' selected':''}>${esc(s.length>1?(s[0]===1?'All titanium':'All steels'):GAL[s[0]][1])}</option>`).join('');
 panel('Two metals',`<h2>Studied for ${esc(gname(A))}, rarely for ${esc(gname(B))}</h2><div class="pick"><label>Studied for<select id="sa">${opt(A)}</select></label><label>rarely for<select id="sb">${opt(B)}</select></label></div>
 ${ks.length?`<h3>You asked about</h3>${ks.map(k=>cmpRow(all(k))).join('')}<h3>Widest gaps</h3>`:''}
 ${rows.length?rows.slice(0,14).map(cmpRow).join(''):'<p>No clear gap: every subject here is studied at a similar rate for both.</p>'}
 <button class="act" id="swap">Swap the two</button><p class="mut">“Expected” is how many articles the second metal would have if the subject were as common as for the first (${nf(na)} and ${nf(nb)} articles). Bars compare those shares. Subjects are found by words in titles and abstracts, and ${Math.round(M.noabs*100)}% of articles have a title only, so a gap is a hint to check in full texts. Some gaps exist because the question makes no sense for that metal.</p>`);wire();
 const ch=()=>{const a=sets[$('sa').value],b=sets[$('sb').value];if(!a.some(x=>b.includes(x)))startCmp(a,b,ks)};$('sa').onchange=$('sb').onchange=ch;$('swap').onclick=()=>startCmp(B,A,ks)}
function cmpSubject(k,move=true){cmp.k=k;relight();const l=cmpHits(),a=l.filter(i=>cmp.A.includes(S[i].g)),b=l.filter(i=>cmp.B.includes(S[i].g));if(gl&&move)frameGal([...cmp.A,...cmp.B]);
 const part=(X,m)=>`<h3 style="color:${hex(GAL[X[0]][2])}">${esc(gname(X))}: ${nf(m.length)}${m.length>12?', 12 most cited':''}</h3>${m.length?m.slice(0,12).map((i,n)=>artRow(i,n+1)).join(''):'<p>None found by title or abstract.</p>'}`;
 panel(SUBJ[k][0],`<h2>${esc(SUBJ[k][0])}</h2>`+part(cmp.B,b)+part(cmp.A,a));wire()}

// ---- questions
async function ask(q,move=true,given,scope,also){q=q.trim();if(!q||!S.length)return;const u=given||understand(q);let p=also||[];
 if(!given){const my=++asked,byName=naming;nameMode(false);try{p=await findPeople(q)}catch(e){if(my===asked&&byName){clear();relight();panel(q,'<h2>The author list did not load</h2><p>Check the connection and try again.</p>');return}}
  if(my!==asked)return;
  // several words that all fit one name are a person, unless every one of them is a known metal or subject
  if(byName||p.length&&queryWords(q).length>1&&(u.free.length||!u.subj.length&&!u.sets.length))return showPeople(q,p,undefined,move)}
 if(u.sets.length===2&&!u.free.length)return startCmp(u.sets[0],u.sets[1],u.subj);
 const my=++asked;if(scope===undefined)scope=gal;let r;try{r=await find(q,scope,u)}catch(e){if(my!==asked)return;clear();relight();panel(q,'<h2>The word list did not load</h2><p>Check the connection and ask again.</p>');return}
 if(my!==asked)return;if(!given&&p.length&&!u.subj.length&&!u.sets.length&&articlesOf(p).length>=r.list.length)return showPeople(q,p,undefined,move);const g=gal;clear();res=r;res.from=scope;res.also=p;if(!r.scope)setGal(null);else if(g!=null&&!r.scope.includes(g))setGal(null);relight();panelQ();if(gl&&move)r.list.length>1500&&r.scope?frameGal(r.scope):frame(r.list.map(x=>x[0]))}
// authors whose name fits the question; k is the one chosen, null for all of them together
function showPeople(q,p,k=p.length===1||p[0]?.exact?0:null,move=true){clear();setGal(null);const l=articlesOf(k==null?p:[p[k]]);res={q,u:{subj:[],sets:[],free:[]},scope:null,unknown:[],partial:false,from:null,people:p,k,list:l.map(i=>[i,0])};relight();panelA();if(gl&&move&&l.length)frame(l)}
const alsoBtn=()=>res.also?.length?`<button class="act" id="also">Authors named “${esc(res.q)}”</button>`:'';
function panelA(){const{q,people:p,k,list}=res,l=list.map(x=>x[0]),words=`<button class="act" id="astext">Search titles and abstracts for “${esc(q)}”</button>`;
 if(!p.length){panel('Author',`<h2>No author found for “${esc(q)}”</h2><p>Try the surname alone, or another spelling. The map holds articles on 3D printing of metals only.</p>${words}`);wireA();return}
 const total=p.length,one=k!=null;let h=`<h2>${one?esc(p[k].n):`${nf(total)} authors match “${esc(q)}”`}</h2><p>${nf(l.length)} article${l.length===1?'':'s'} here, as first author or co-author.</p>`;
 if(l.length>4)h+=years(l,[.9,.88,.8]);
 if(one&&total>1)h+=`<button class="act" id="allp">All ${nf(total)} authors matching “${esc(q)}”</button>`;
 if(!one)h+=`<h3>Choose an author</h3>`+p.slice(0,40).map((x,n)=>`<button class="top" data-p="${n}"><span>${esc(x.n)}</span><small>${nf(x.a.length)}</small></button>`).join('')+(total>40?'<p class="mut" style="margin-top:8px">The first 40 are listed. Add a first name to narrow it down.</p>':'');
 h+=`<h3>${l.length>60?'60 most cited articles':'Articles'}</h3>`+l.slice(0,60).map((i,n)=>artRow(i,n+1)).join('')+`<p class="mut" style="margin-top:12px">Names come from OpenAlex. People with the same name are counted together, and one person can appear under several spellings.</p>`+words;
 panel('Author',h);wireA()}
function wireA(){wire();const r=res;$('body').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>showPeople(r.q,r.people,+b.dataset.p));if($('allp'))$('allp').onclick=()=>showPeople(r.q,r.people,null);$('astext').onclick=()=>ask(r.q,true,understand(r.q),null,r.people)}
// the "Find an author" button: the next question is read as a name
let naming=false;const PH=$('q').placeholder,nameMode=on=>{naming=on;$('q').placeholder=on?'Author’s surname or full name':PH};
function panelQ(){if(res.people)return panelA();const{list,u,scope,unknown,partial,from}=res,where=scope?(scope.length>1&&(scope.includes(1)||scope.includes(2))?gname(scope).toLowerCase():scope.map(g=>GAL[g][1]).join(', ')):'';let h='';
 const wide=from!=null&&!u.sets.length?`<button class="act" id="wide">Search all galaxies</button>`:'';
 if(!list.length){panel(res.q,`<h2>No star matches this question${where?' for '+esc(where):''}</h2>${unknown.length?`<p>Not found in any title or abstract: ${esc(unknown.join(', '))}.</p>`:''}<p>Try a metal, a property or a process word, such as fatigue, porosity or green laser.</p>${wide}${alsoBtn()}`);wireQ();return}
 h+=`<h2>${nf(list.length)} articles${where?' on '+esc(where):''}</h2>`;
 const seen=[...u.subj.map(k=>SUBJ[k][0]),...u.free.filter(w=>!unknown.includes(w))];if(seen.length||unknown.length)h+=`<p class="mut">${seen.length?`Looked for: ${esc(seen.join(', '))}.`:''}${unknown.length?` Not found anywhere: ${esc(unknown.join(', '))}.`:''}${partial?' No article matches everything, so these match most of it.':''}</p>`;
 h+=years(list.map(x=>x[0]),scope?GAL[scope[0]][2]:[.9,.88,.8]);
 if(!scope||scope.length>1){const n={};list.forEach(([i])=>n[S[i].g]=(n[S[i].g]||0)+1);const e=Object.entries(n).map(([g,c])=>[+g,c,c/GN[g]]).sort((a,b)=>b[2]-a[2]),mx=e[0][2];
  h+=`<h3>Share of each galaxy</h3>`+e.map(([g,c,s])=>`<button class="row" data-g="${g}"><b>${esc(GAL[g][1])}</b><small>${nf(c)} articles, ${s*100<1?(s*100).toFixed(1):Math.round(s*100)}% of the galaxy</small><span class="duo"><i style="width:${s/mx*100}%;background:${hex(GAL[g][2])}"></i></span></button>`).join('')}
 h+=wide+alsoBtn();
 h+=`<h3>Closest matches</h3>`+list.slice(0,30).map((x,n)=>artRow(x[0],n+1)).join('');panel(res.q,h);wireQ()}
function wireQ(){wire();if($('also'))$('also').onclick=()=>showPeople(res.q,res.also);$('body').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=+b.dataset.g,r=res;ask(r.q,true,{...r.u,sets:[[g]]})});
 if($('wide'))$('wide').onclick=()=>ask(res.q,true,undefined,null)}

// ---- one star
async function pick(i,back,quiet){const open=quiet?()=>{}:openStar;if(!back&&sel!=null&&sel!==i)hist.push(sel);if(sel==null)hist=[];sel=i;D=route=null;routes=[];relight();open();if(gl)go(S[i].p,fit(30),1500);
 let d;try{d=await detail(i)}catch(e){if(sel===i&&!route)open('The citations did not load. Tap the star again.');return}
 if(sel!==i)return;D=d;setRoutes();relight();open();
 // stand far enough back to see where most of the lines end
 if(gl&&routes.length){const l=routes.map(r=>S[r.j].p),me=S[i].p,at=[0,1,2].map(k=>{const v=l.map(p=>p[k]).sort((a,b)=>a-b),n=v.length-1;return(Math.min(me[k],v[n*.1|0])+Math.max(me[k],v[Math.ceil(n*.9)]))/2}),r=l.map(p=>dist3(p,at)).sort((a,b)=>a-b);
  go(at,fit(Math.max(17,Math.min(home.r,Math.max(dist3(me,at),r[Math.ceil((r.length-1)*.85)])*1.08))))}}
function openStar(msg){const s=S[sel],n=name(sel),d=D,url=d&&(/^10\.\d{4,}\//.test(d.doi)?'https://doi.org/'+encodeURI(d.doi):'https://openalex.org/'+encodeURIComponent(d.oa));
 panel(GAL[s.g][1]+(s.k===22?'':': '+low(TOPICS[s.k])),`<h2>${esc(n[0])}</h2><p class="mut">${line2(sel)}. Cited ${nf(s.c)} times overall.</p>
 <p class="key">${s.nc?`<button id="j1"><i style="background:${hex(GOLD)}"></i><u>Cites ${nf(s.nc)} here</u></button>`:'<span>Cites none here</span>'}${s.nd?`<button id="j2"><i style="background:${hex(BLUE)}"></i><u>Cited by ${nf(s.nd)} here</u></button>`:'<span>Cited by none here</span>'}</p>${routes.length?`<p class="mut">Tap a line to see where it leads.${s.nc>150||s.nd>150?' Lines go to the 150 most cited articles each way.':''}</p>`:''}${hist.length?`<button class="act" id="prev">Back to the previous article</button>`:''}
 ${d?`<a class="act" style="text-decoration:none;display:grid;place-items:center" href="${esc(url)}" target="_blank" rel="noopener">${url.startsWith('https://doi')?'Open the article':'Open the OpenAlex record'}</a>`:''}
 ${d?'':`<p>${esc(msg||'Loading…')}</p>`}
 <p class="mut">Metal and subject were labelled by a script.</p>${d?links('Cites',d.cites,s.nc,'l1',GOLD)+links('Cited by',d.cited,s.nd,'l2',BLUE):''}`);wire();
 if($('prev'))$('prev').onclick=()=>pick(hist.pop(),true);for(const n of[1,2])if($('j'+n))$('j'+n).onclick=()=>$('l'+n)?.scrollIntoView({behavior:still?'auto':'smooth'})}
function links(t,l,n,id,c){return l.length?`<h3 id="${id}" style="color:${hex(c)}">${t}${n>30?', 30 most cited of '+nf(n):''}</h3>`+l.slice(0,30).map((i,n)=>artRow(i,n+1)).join(''):''}

function info(){clear();relight();panel('How to read this map',`<h2>Every metal is a galaxy, every star an article</h2>
<p>${nf(M.n)} articles on 3D printing of metals. Tap a galaxy, or pinch until you are inside it, and its subjects and titles appear. Drag to turn, move two fingers to slide.</p>
<p>Inside a galaxy, close stars use similar words in title and abstract. Star size follows the number of citations from all literature. The axes have no meaning, and the flat, twisted shape is only for looks.</p>
<p>Ask a question in Estonian or English. Name two metals, such as “titanium vs 316L”, to see what has been studied for one but rarely for the other. Type an author’s name to light up their articles, co-authored ones included.</p>
<h3>Lines</h3><p>Lines from an opened star are real citations. Light runs from the citing article to the cited one: gold lines lead to what the star cites, blue lines come from articles that cite it. The faint arcs between galaxies join the metals that cite each other most for their size. ${Math.round(M.cross*100)}% of all ${nf(M.edges)} citations here cross from one galaxy to another.</p>
<h3>Colours inside a galaxy</h3>${[['straw','Strength, fatigue, toughness, creep'],['copper','Process, pores, powder, surface'],['violet','Structure, lattices, mixtures, joining'],['blue','Corrosion, hydrogen, wear'],['steel','Everything else']].map(c=>`<p class="key"><span><i style="background:${hex(FAM[c[0]])}"></i>${c[1]}</span></p>`).join('')}
<h3>How far to trust it</h3><p>Articles were chosen and sorted by word rules. In 100 random articles checked by title, 3 were not about metal printing and 2 sat in the wrong galaxy; the rules were adjusted afterwards. An AI (Claude) did that check; no person has checked the map. An article on several metals sits in the galaxy of the one named first. In an earlier check of the same subject rules on 316L, 7 of 50 subjects were clearly wrong.</p>
<p>${Math.round(M.noabs*100)}% of the stars have no abstract and are placed and labelled by title only. Squeezing texts into three dimensions loses detail: about ${Math.round(M.kept*100)}% of an article’s ten closest texts are also among its ten closest stars.</p>
<p>On a slow phone the far view draws only the most cited stars. All of them appear as you fly closer.</p><p class="mut">Made by Lauri Kollo (TalTech) with the help of AI, as an early experiment. Articles and citations: <a href="https://openalex.org" target="_blank" rel="noopener">OpenAlex</a>, December 2026. Abstracts are not shown here; each star links to its article.</p>`)}

// ---- years
function yearUI(){$('yr').value=Math.min(2026,year);$('yr').style.setProperty('--f',(Math.min(2026,year)-2005)/21*100+'%');$('yo').textContent=Math.min(2026,Math.floor(year));count()}
function play(on){playing=on;$('play').setAttribute('aria-label',on?'Pause the years':'Play the years');$('play').firstElementChild.innerHTML=on?'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>':'<path d="M7 4l13 8-13 8z"/>'}
$('play').onclick=()=>{if(!playing&&year>=2026.9)year=2005;play(!playing)};
$('yr').oninput=e=>{play(false);const v=+e.target.value;year=v>=2026?2027:v;yearUI()};

// ---- touch, mouse, keys
const P=new Map();let moved=0,pinch=null;
cv.onpointerdown=e=>{if(tour||intro){const q=sel;if(intro){skip();go(home.c,far(),1200)}else{fly=null;endTour();if(q!=null)openStar()}return}cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)moved=0;else moved=99;pinch=null;fly=null;vel.yaw=vel.pitch=0;lastTouch=clock;document.activeElement?.blur?.()};
function slide(dx,dy){const k=cam.d*2*Math.tan(.44)/H;for(const[j,a]of[['x',0],['y',1],['z',2]])cam[j]+=(-dx*cam.right[a]+dy*cam.up[a])*k}
cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);lastTouch=clock;moved+=Math.abs(dx)+Math.abs(dy);
 if(P.size===1){if(e.shiftKey||e.buttons===2)slide(dx,dy);else{cam.yaw-=dx*.0055;cam.pitch+=dy*.0055;if(!still){vel.yaw=vel.yaw*.6-dx*.13;vel.pitch=vel.pitch*.6+dy*.13}}}
 else if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){zoom(pinch.d/d,m[0],m[1]);slide(m[0]-pinch.m[0],m[1]-pinch.m[1])}pinch={d,m}}};
// zooming keeps what is under the fingers in place, so a pinch leads into the galaxy it is made on
const under=(x,y)=>{let b=null,bs=1;M.q.forEach((q,k)=>{const p=project(q);if(!p)return;const rr=M.rad[k]*H/2/Math.tan(.44)/p[2],d=Math.hypot(p[0]-x,p[1]-y)/Math.max(rr*.9,24);if(d<bs){bs=d;b=k}});return b};
const pull=(q,f)=>{for(const[j,a]of[['x',0],['y',1],['z',2]])cam[j]+=(q[a]-cam[j])*Math.min(1,f)};
const zoom=(k,x,y)=>{if(!S.length)return;const d=Math.max(8,Math.min(far()*1.6,cam.d*k)),f=1-d/cam.d;
 if(f>0&&x!=null){const g=gal==null&&cam.d>260?under(x,y):null;if(g!=null)pull(M.q[g],f*1.8);else{const cx=W*(.5+cam.ox/2),cy=H*(.5-cam.oy/2);slide(-(x-cx)*f,-(y-cy)*f)}}
 else if(f<0&&gal==null)pull(home.c,-f*.6);cam.d=d};
const up=e=>{if(!P.delete(e.pointerId))return;pinch=null;if(e.type==='pointerup'&&moved<9)tap(e.clientX,e.clientY,e.pointerType==='mouse'?14:26)};cv.onpointerup=up;cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault();
cv.addEventListener('wheel',e=>{e.preventDefault();fly=null;lastTouch=clock;zoom(Math.exp(e.deltaY*.0012),e.clientX,e.clientY)},{passive:false});
// labels let drags through to the canvas, so a tap checks them by position first
const over=(e,x,y,m)=>{const q=e.getBoundingClientRect();return x>q.left-m&&x<q.right+m&&y>q.top-m&&y<q.bottom+m};
function tap(x,y,r){if(!S.length||!gl)return;const n=numEls.find(e=>!e.hidden&&over(e,x,y,6));if(n)return n.onclick();
 const t=(tops.order||[]).find(t=>t.on&&over(t.el,x,y,0));if(t)return showTopic(t.k);
 // a linked star wins if it is closer to the finger than any line, then a line, then the nearest star
 let lit=false,sd=1e9;if(sel!=null&&routes.length){for(const t of routes){const p=project(S[t.j].p);if(p&&S[t.j].y<=year)sd=Math.min(sd,Math.hypot(p[0]-x,p[1]-y))}
  const l=linesAt(x,y,r);lit=sd<=r*.5&&(!l.length||sd<=l[0][0]+1);if(!lit&&l.length){near=l.map(a=>a[1]);return showRoute(near[0])}}
 const g=galEls.find(t=>t.on&&over(t.el,x,y,0));if(g&&!lit)return showGal(g.k);
 // from far away a tap means the galaxy, not one star among thousands
 if(gal==null&&!focusOn&&cam.d>420){const b=under(x,y);if(b!=null)return showGal(b);return}
 let b=null,bs=1e9;for(let i=0;i<S.length;i++){if(S[i].y>year||focusOn&&(lit||hits<4000)&&!hlT[i]&&cam.d>200||lit&&!hlT[i])continue;const p=project(S[i].p);if(!p)continue;const d=Math.hypot(p[0]-x,p[1]-y);if(d>r)continue;const s=d+p[2]/cam.d*5-Math.log1p(S[i].c)*.8+(focusOn&&!hlT[i]?18:0);if(s<bs){bs=s;b=i}}if(b!=null)pick(b)}
cv.onkeydown=e=>{const k={ArrowLeft:()=>cam.yaw-=.12,ArrowRight:()=>cam.yaw+=.12,ArrowUp:()=>cam.pitch+=.1,ArrowDown:()=>cam.pitch-=.1,'+':()=>zoom(.85),'=':()=>zoom(.85),'-':()=>zoom(1.18)}[e.key];if(k){k();lastTouch=clock;e.preventDefault()}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panel').hidden)close()});
$('ask').onsubmit=e=>{e.preventDefault();$('q').blur();ask($('q').value)};
$('chips').onclick=e=>{const b=e.target.closest('button');if(b?.id==='tour'){if(S.length&&gl)startTour();return}if(b?.id==='motion'){still=calm=!calm;vel.yaw=vel.pitch=0;try{localStorage.setItem('motion',calm?'off':'on')}catch(e){}motion();return}if(b?.id==='byname'){nameMode(true);$('q').value='';$('q').focus();return}if(b&&S.length){nameMode(false);$('q').value=b.textContent;ask(b.textContent,true,undefined,null)}};
$('close').onclick=close;$('info').onclick=()=>S.length&&info();$('mini').onclick=()=>{$('panel').classList.toggle('min');shift()};
$('home').onclick=()=>{if(!S.length)return;nameMode(false);$('q').value='';clear();hide();setGal(null);relight();if(gl)go(home.c,far(),1700)};
addEventListener('resize',()=>{size();shift();if(gl&&S.length)draw()});
shift();$('yr').style.setProperty('--f','100%');
boot().catch(e=>{$('load').textContent='The articles could not be loaded. Please reload the page.';console.error(e)});
}
