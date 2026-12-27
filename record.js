import {tune} from './body.js';
import {random} from './vec.js';
const outside=['soup','people','flesh','offers','events','restAt','safe'],caches=['b','soup','lists','rnd','shape','crowd','who','hit'],limbs=['left hand','right hand','left foot','right foot'],kept=10;
const f=v=>v.toFixed(2),pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
const photo=(b,n)=>{
  Object.assign(b.flesh,{rnd:random(n),lists:[],crowd:[],shape:null}); const own=Object.keys(b).filter(k=>!outside.includes(k)),link=(k,v)=>k==='offer'&&v?'folk '+b.people.indexOf(v.folk):v===Infinity?'inf':v;
  return JSON.stringify({n,body:pick(b,own),flesh:pick(b.flesh,Object.keys(b.flesh).filter(k=>!caches.includes(k))),tune,offers:b.offers.map(o=>b.people.indexOf(o.folk)),folk:b.people.map(p=>p.at)},link);
};
export const show=(b,text)=>{
  const s=JSON.parse(text,(k,v)=>k==='offer'&&v?b.people[+v.slice(5)].offer:v==='inf'?Infinity:v); s.folk.forEach((at,i)=>{ b.people[i].at=at; });
  for (const k of Object.keys(b)){ if (!outside.includes(k)){ delete b[k]; } }
  Object.assign(b,s.body); Object.assign(b.flesh,s.flesh,{rnd:random(s.n),lists:[],crowd:[],shape:null}); Object.assign(tune,s.tune); b.offers=s.offers.map(i=>b.people[i].offer); b.events=[]; return s.n;
};
export class Record{
  constructor(b,map){ this.b=b; this.map=map; this.n=0; this.restart(); }
  restart(){ this.pages=[]; this.page(); }
  page(){ const p=this.pages,busy=p.reduce((a,q)=>a+q.acts.length,0); while (p.length>kept && (p.length>60 || busy-p[0].acts.length>600)){ p.shift(); } p.push({photo:photo(this.b,this.n),acts:[]}); this.seen={...this.b.view}; }
  add(...a){ this.pages.at(-1).acts.push([this.n,...a]); }
  look(){ const v=this.b.view; if (v.yaw!==this.seen.yaw || v.pitch!==this.seen.pitch){ this.add('look',v.yaw,v.pitch); this.seen={...v}; } }
  act(kind,i){ this.look(); this.add(kind,i); this.b[kind](i); }
  step(dt){ this.look(); this.b.step(dt); this.n++; this.seen={...this.b.view}; if (this.n%120===0){ this.page(); } }
  async text(){
    const b=this.b,acts=this.pages.flatMap(p=>p.acts),data=JSON.stringify({map:this.map,start:this.pages[0].photo,acts,end:photo(b,this.n)}); this.add('copy');
    const bytes=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    return ['mountain merchant state, map '+this.map,`body ${b.c.map(f)}, torso yaw ${f(b.yaw)}, view yaw ${f(b.view.yaw)} pitch ${f(b.view.pitch)}, crouch ${f(b.crouch)}${b.seat?', sitting':''}${b.level?', level ground':''}`,
      ...b.limbs.map(l=>`${limbs[l.i]} ${l.state}${l.mat&&l.state==='planted'?' on '+l.mat:''} at ${l.p.map(f)}`),
      'keys '+acts.filter(a=>a[1]==='press' || a[1]==='release' && a[2]!==undefined).slice(-12).map(([n,k,i])=>`${f((n-this.n)/120)} ${k} ${limbs[i]??''}`.trim()).join(', '),'begin',btoa(Array.from(bytes,c=>String.fromCharCode(c)).join('')),'end'].join('\n');
  }
}
export const read=async text=>{
  const bytes=Uint8Array.from(atob(text.match(/begin\s+([A-Za-z0-9+/=\s]+?)\s+end/)[1].replace(/\s/g,'')),c=>c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
};
export const replay=(b,{start,acts,end},each=()=>{})=>{
  let n=show(b,start); const last=JSON.parse(end).n; let i=0;
  for (;;){ while (acts[i]?.[0]===n){ const [,k,x,y]=acts[i++]; if (k==='look'){ b.view={yaw:x,pitch:y}; } else if (k==='copy'){ show(b,photo(b,n)); } else { b[k](x); } } if (n===last){ return; } b.step(1/120); n++; if (n%120===0){ show(b,photo(b,n)); } each(n); }
};
