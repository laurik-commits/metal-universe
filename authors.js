// Finds articles by author. Plain name matching, no AI. authors/<n>.json holds [name, first article, steps to the next ones...].
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[øłđßæœıð]/g,c=>({ø:'o',ł:'l',đ:'d',ß:'ss',æ:'ae',œ:'oe',ı:'i',ð:'d'})[c]).replace(/['’`ʹ]/g,'').replace(/[‐‑–−]/g,'-');
// "Xiao-Ming" is kept as one word and as its two parts, because both spellings are common
const nameWords=s=>{const o=[];for(const w of fold(s).match(/[\p{L}\p{N}-]+/gu)||[]){const p=w.split('-').filter(Boolean);if(p.length)o.push(p.join(''));if(p.length>1)o.push(...p)}return o};
const queryWords=s=>(fold(s).match(/[\p{L}\p{N}-]+/gu)||[]).map(w=>w.replace(/-/g,'')).filter(Boolean);
const authorFile=w=>{let h=0;for(let i=0;i<w.length;i++)h=(h*31+w.charCodeAt(i))%65521;return'authors/'+h%64+'.json'};
// every word of the question must be a word of the name; one letter stands for any word it begins, on either side
const nameFits=(q,n)=>{const free=[...n];return q.every(w=>{let k=free.indexOf(w);if(k<0)k=free.findIndex(x=>w.length===1?x[0]===w:x.length===1&&x===w[0]);if(k<0)return false;free.splice(k,1);return true})};
const nameKey=s=>queryWords(s).sort().join(' ');
async function findPeople(q){
 const w=queryWords(q);if(w.length>8||!w.some(x=>x.length>1))return[];
 // Koerner also finds Körner, which is filed as korner
 const plain=w.map(x=>x.replace(/([aou])e/g,'$1')),asks=plain.join()===w.join()?[w]:[w,plain],seen=new Set(),by=new Map();
 for(const a of asks){const long=[...new Set(a.filter(x=>x.length>1))];
  for(const l of await Promise.all(long.map(x=>get(authorFile(x)))))for(const r of l){if(seen.has(r[0]))continue;const n=nameWords(r[0]);if(!long.some(x=>n.includes(x))||!nameFits(a,n))continue;
   seen.add(r[0]);let i=0;const ids=[];for(let k=1;k<r.length;k++)ids.push(i+=r[k]);
   // "Wei Zhang", "ZHANG Wei" and "Wei-Zhang" are one entry, under the commonest spelling
   const k=nameKey(r[0]),o=by.get(k);if(!o)by.set(k,{n:r[0],a:ids,m:ids.length,k});else{if(ids.length>o.m){o.n=r[0];o.m=ids.length}o.a=[...new Set([...o.a,...ids])]}}}
 // the full name exactly as asked comes first, then those with the most articles here
 const key=w.length>1?nameKey(q):'';for(const p of by.values())p.exact=p.k===key;
 return[...by.values()].sort((x,y)=>y.exact-x.exact||y.a.length-x.a.length)}
const articlesOf=people=>[...new Set(people.flatMap(p=>p.a))].sort((x,y)=>S[y].c-S[x].c);
