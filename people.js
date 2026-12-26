import {add,sub,mul,mad,dot,len,norm,flat} from './vec.js';
import {folkCaps} from './flesh.js';
const room=(soup,p)=>{ const g=soup.supports(p[0],p[2]).filter(h=>Math.abs(h.y-p[1])<0.35).at(-1); return g && g.n[1]>0.8 && !soup.nearest([p[0],g.y+0.95,p[2]],0.26)?[p[0],g.y,p[2]]:null; };
export const mingle=(world,b,dt)=>{
  const wanted=b.limbs.some(k=>k.hand && k.press!==null)?b.aim().offer:null;
  for (const p of world.folk){
    const d=flat(sub(p.at,mad(b.c,flat(b.v),0.3))),l=len(d),home=flat(sub(p.home,p.at));
    if (l>9 && len(home)<0.05 || b.limbs.some(k=>k.offer===p.offer)){ continue; }
    let v=[0,0,0]; const pace=flat(b.v);
    if (l<0.95){ v=mul(norm(d),Math.min(1.5,(0.95-l)*6)); if (len(pace)>0.3){ const s=[pace[2],0,-pace[0]]; v=add(v,mul(norm(s),dot(s,d)<0?-0.8:0.8)); } }
    for (const k of b.limbs){ const e=flat(sub(p.at,k.p)),near=len(e); if (near<0.36 && k.swing?.to.offer!==p.offer){ v=mad(v,norm(e),(0.36-near)*6); } }
    if (wanted && wanted===p.offer && l>1.1){ v=mul(norm(d),-1.3); }
    if (len(v)<0.02 && len(home)>0.05 && len(flat(sub(p.home,b.c)))>1.5){ v=mul(norm(home),Math.min(0.7,len(home)*3)); }
    if (len(v)<0.02){ continue; }
    for (const a of [0,0.9,-0.9,1.7,-1.7]){ const c=Math.cos(a),s=Math.sin(a),q=room(world.soup,mad(p.at,[v[0]*c+v[2]*s,0,v[2]*c-v[0]*s],dt)); if (q && !b.flesh.meets(folkCaps({at:q}))){ p.at=q; break; } }
  }
};
