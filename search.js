// Turns a question into matching articles. Plain word rules, no AI.
let S=[],M={},NAMES=[],GN=[];
const files=new Map();
function get(f){if(!files.has(f)){const p=fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()});files.set(f,p);p.catch(()=>files.delete(f));}return files.get(f)}
const detail=async i=>{const r=(await get('detail/'+(i/M.dc|0)+'.json'))[i%M.dc];return{doi:r[0],oa:r[1],cites:r[2],cited:r[3]}};
const name=i=>NAMES[i]||['Title is still loading','',0];
const has=(s,k)=>s.m[k/30|0]>>(k%30)&1;
const Q=SUBJ.map(s=>s[1]),TX=SUBJ.map(s=>new RegExp(s[2],'i'));
const word=re=>new RegExp('(^|[^a-z0-9õäöüšž])((?:'+re+')[a-z0-9õäöüšž]*)','i');
function understand(q){
 let rest=' '+q.toLowerCase().replace(/[–−]/g,'-')+' ';const subj=[],metals=[];
 // metals in the order they are named
 for(;;){let b=null;GAL.forEach((g,k)=>{if(!g[3])return;const m=rest.match(word(g[3]));if(m&&(!b||m.index<b.x||m.index===b.x&&m[2].length>b.w.length))b={x:m.index,w:m[2],k}});if(!b)break;rest=rest.replace(b.w,' ');if(!metals.includes(b.k))metals.push(b.k)}
 if(metals.includes(2)&&metals.includes(3)&&!/teised|other|muud/.test(q))metals.splice(metals.indexOf(3),1);
 const sets=metals.map(k=>(MW[k]||[k]).filter(x=>x===k||!metals.includes(x)));
 // the longest phrase first, so "energy density" is not read as "density"
 for(;;){let b=null;Q.forEach((re,k)=>{const m=rest.match(word(re));if(m&&(!b||m[2].length>b.w.length))b={w:m[2],k}});if(!b)break;rest=rest.replace(b.w,' ');if(!subj.includes(b.k))subj.push(b.k)}
 const free=[...new Set((rest.match(/[a-z0-9õäöüšž][a-z0-9õäöüšž-]+/gi)||[]).filter(w=>!STOP.has(w)&&w.length>2).map(w=>w.replace(/(?<=\w{3}[^s])s$/,'')))];
 return{subj,sets,free}}
async function lookup(w){ // articles whose title or abstract has a word that starts with w
 const l=await get('words/'+(w.charCodeAt(0)*31+w.charCodeAt(1))%M.sh+'.json'),o=new Set();
 for(const r of l)if(r[0].startsWith(w)){let i=0;for(let k=1;k<r.length;k++){i+=r[k];o.add(i)}}return o}
async function find(q,scope,given){
 const u=given||understand(q),unknown=[],lists=[];
 for(const w of u.free){const o=/^[a-z0-9]/.test(w)?await lookup(w):new Set();o.size?lists.push([w,o]):unknown.push(w)}
 const only=u.sets.length?new Set(u.sets.flat()):scope!=null?new Set([scope]):null,total=u.subj.length+lists.length,out=[];
 if(total||u.sets.length)for(let i=0;i<S.length;i++){const s=S[i];if(only&&!only.has(s.g))continue;let n=0;for(const k of u.subj)n+=has(s,k);for(const l of lists)n+=l[1].has(i)?1:0;if(n||!total)out.push([i,n])}
 let need=total;while(need>1&&!out.some(o=>o[1]>=need))need--;
 const hit=out.filter(o=>o[1]>=need).map(([i])=>{const t=name(i)[0];let v=Math.log1p(S[i].c)*.15;for(const k of u.subj)v+=TX[k].test(t)?2:0;for(const l of lists)v+=t.toLowerCase().includes(l[0])?2:0;return[i,v]}).sort((a,b)=>b[1]-a[1]);
 return{q,u,scope:only?[...only]:null,unknown,list:hit,partial:need<total}}
// What is studied for A and rarely for B: B's count set against A's rate.
function compare(A,B){const inA=new Set(A),inB=new Set(B),a=SUBJ.map(()=>0),b=SUBJ.map(()=>0);let na=0,nb=0;
 for(const s of S){const x=inA.has(s.g),y=inB.has(s.g);if(!x&&!y)continue;x?na++:nb++;const t=x?a:b;for(let k=0;k<SUBJ.length;k++)if(has(s,k))t[k]++}
 return{A,B,na,nb,rows:SUBJ.map((_,k)=>({k,a:a[k],b:b[k],e:a[k]/na*nb})).filter(r=>r.a>=15&&r.e>=5&&r.b<r.e*.6).sort((x,y)=>(y.e-y.b)/Math.sqrt(y.e)-(x.e-x.b)/Math.sqrt(x.e)),all:(k)=>({k,a:a[k],b:b[k],e:a[k]/na*nb})}}
