import {add,sub,mul,mad,dot,len,dist,norm,lerp,flat,clamp,up,forward,right,yawOf,wrap} from './vec.js';
import {handCaps} from './flesh.js';
const ink='#2a1c10',shape=(c,fill,pts)=>{ c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); c.fillStyle=fill; c.fill(); c.stroke(); };
const disc=(c,fill,x,y,rx,ry=rx)=>{ c.beginPath(); c.ellipse(x,y,rx,ry,0,0,7); c.fillStyle=fill; c.fill(); c.stroke(); };
const icons={
  cheese(c){ shape(c,'#f3c53c',[[-52,8],[40,-34],[54,2],[54,40],[-52,40]]); shape(c,'#ffe07a',[[-52,8],[40,-34],[54,2]]); disc(c,'#d39a1e',-18,26,8); disc(c,'#d39a1e',24,20,10); disc(c,'#d39a1e',6,-4,8,4); },
  cloth(c){ for (const [y,f] of [[24,'#7d2f2a'],[0,'#a8443a'],[-24,'#c25a4c']]){ c.beginPath(); c.roundRect(-52,y-12,104,24,12); c.fillStyle=f; c.fill(); c.stroke(); disc(c,'#e8b9a8',40,y,8,10); disc(c,f,40,y,3,4); } },
  salt(c){ shape(c,'#c9b48c',[[-40,44],[-50,6],[-30,-18],[30,-18],[50,6],[40,44]]); disc(c,'#ffffff',0,-20,32,12); shape(c,'#ffffff',[[-26,-22],[-6,-46],[4,-34],[14,-42],[26,-22]]); },
  nails(c){ for (const [x,a] of [[-30,-0.35],[2,0.05],[32,0.4]]){ c.save(); c.translate(x,0); c.rotate(a); shape(c,'#8d949b',[[-7,-34],[7,-34],[1,44],[-1,44]]); shape(c,'#b9c0c6',[[-17,-44],[17,-44],[17,-33],[-17,-33]]); c.restore(); } },
  fish(c){ shape(c,'#7f9fb0',[[24,0],[56,-26],[50,0],[56,26]]); disc(c,'#9dbccb',-10,0,44,22); disc(c,'#ffffff',-34,-5,6); disc(c,ink,-34,-5,2); c.beginPath(); c.arc(-46,0,24,-0.8,0.8); c.stroke(); },
  bread(c){ disc(c,'#b9752e',0,8,54,30); disc(c,'#d99a4a',0,2,54,27); for (const x of [-24,0,24]){ c.beginPath(); c.moveTo(x-9,-14); c.lineTo(x+9,14); c.stroke(); } },
  coins(c,n){ disc(c,'#c08a1c',0,8,48); disc(c,'#f2c84b',0,0,48); c.beginPath(); c.arc(0,0,38,0,7); c.stroke(); c.fillStyle=ink; c.font='bold 50px Georgia,serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(n,0,3); }
};
export const drawDeal=(canvas,p,can)=>{
  const c=canvas.getContext('2d'),put=(x,name)=>{ c.save(); c.translate(x,84); icons[name](c,p.price); c.restore(); }; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,384,224); c.lineWidth=5; c.lineJoin='round'; c.strokeStyle=ink;
  c.beginPath(); c.roundRect(8,8,368,152,34); c.fillStyle='#fffaf0'; c.fill(); c.stroke(); shape(c,'#fffaf0',[[166,158],[222,158],[192,214]]); c.fillRect(169,150,50,11);
  put(86,p.sells?p.good:'coins'); shape(c,'#4b7a3a',[[158,74],[196,74],[196,56],[228,84],[196,112],[196,94],[158,94]]);
  if (!can){ c.globalAlpha=0.3; } put(298,p.sells?'coins':p.good); c.globalAlpha=1;
  if (!can){ c.lineWidth=11; c.strokeStyle='#b3261e'; c.beginPath(); c.moveTo(246,132); c.lineTo(350,36); c.stroke(); }
};
export class Folk{
  constructor(T,scene,list,{Tube,cloth,makeHand}){
    this.list=list; const skin=[0.78,0.58,0.45];
    for (const p of list){
      const g=new T.Group(),arms=new T.Group(),coat=cloth(p.coat,0.14),mesh=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{ const o=new T.Mesh(geo,m); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.castShadow=o.receiveShadow=true; g.add(o); return o; },ball=new T.SphereGeometry(1,18,14);
      mesh(new T.LatheGeometry([[0.25,0.03],[0.245,0.2],[0.215,0.6],[0.165,0.9],[0.14,1],[0.15,1.12],[0.165,1.28],[0.13,1.4],[0.055,1.46]].map(a=>new T.Vector2(...a)),24),coat,0,0,0,1.08,1,0.92); mesh(ball,coat,0,1.36,0,0.225,0.075,0.09);
      mesh(new T.CylinderGeometry(0.152,0.156,0.05,22),cloth([0.22,0.14,0.09],0.05),0,1,0,1.08,1,0.92); for (const s of [-1,1]){ mesh(ball,cloth([0.2,0.13,0.09],0.05),s*0.09,0.04,-0.17,0.05,0.04,0.1); }
      mesh(new T.CylinderGeometry(0.05,0.055,0.12,14),cloth(skin,0.04),0,1.48,0); mesh(ball,cloth(skin,0.04),0,1.62,0,0.09,0.117,0.105); mesh(ball,cloth(skin,0.04),0,1.61,-0.108,0.016,0.024,0.018); for (const s of [-1,1]){ mesh(ball,cloth([0.12,0.09,0.07],0.01),s*0.034,1.64,-0.094,0.011,0.013,0.01); }
      if (p.skirt){ mesh(ball,cloth([0.92,0.89,0.82],0.1),0,1.665,0.022,0.112,0.12,0.115); mesh(new T.PlaneGeometry(0.26,0.72,4,8),cloth([0.88,0.85,0.77],0.1,{side:T.DoubleSide}),0,0.63,-0.2).rotation.x=0.13; }
      else { mesh(ball,cloth([0.27,0.19,0.12],0.1),0,1.55,-0.05,0.07,0.085,0.065); mesh(new T.CylinderGeometry(0.16,0.17,0.014,26),cloth([0.2,0.17,0.14],0.1),0,1.69,0); mesh(new T.CylinderGeometry(0.085,0.112,0.13,22),cloth([0.2,0.17,0.14],0.1),0,1.755,0); }
      scene.add(g,arms);
      const canvas=document.createElement('canvas'); canvas.width=384; canvas.height=224; const map=new T.CanvasTexture(canvas); map.encoding=T.sRGBEncoding; const bubble=new T.Sprite(new T.SpriteMaterial({map,fog:false,toneMapped:false})); bubble.scale.set(0.96,0.56,1); scene.add(bubble);
      p.yaw=p.at[0]>0?Math.PI/2:-Math.PI/2; p.body={g,arms,bubble,canvas,map,arm:[-1,1].map(side=>({side,at:null,a:new Tube(arms,0.056,0.045,coat),b:new Tube(arms,0.045,0.034,coat),end:arms.add(makeHand(side))&&arms.children.at(-1)}))};
    }
  }
  frame(b,dt,seat){
    for (const p of this.list){
      const {g,arms,bubble,canvas,map,arm}=p.body,to=sub(b.c,p.at),far=len(flat(to)); g.visible=arms.visible=far<60; bubble.visible=p.open && far<26; if (!g.visible){ continue; } g.position.set(...p.at); bubble.position.set(p.at[0],p.at[1]+2.2,p.at[2]);
      if (p.open && p.drawn!==p.can){ drawDeal(canvas,p,p.can); map.needsUpdate=true; p.drawn=p.can; }
      const held=b.limbs.find(l=>l.offer===p.offer),mine=held||b.limbs.find(l=>l.hand && l.swing?.to.offer===p.offer)||b.limbs.find(l=>l.hand && l.press!==null),out=held||b.offers.includes(p.offer);
      if (far<7){ p.yaw=wrap(p.yaw+wrap(yawOf(flat(to))-p.yaw)*(1-Math.exp(-dt*4))); } g.rotation.y=p.yaw; const f=forward(p.yaw),r=right(p.yaw);
      for (const k of arm){
        const old={...k},sh=add(mad(p.at,r,k.side*0.2),[0,1.36,0]),offers=out && k.side===(mine?.side||1),rest=add(mad(mad(p.at,r,k.side*0.13),f,0.2),[0,1.03,0]); k.at=lerp(k.at||rest,offers?held?held.p:p.offer.p:rest,1-Math.exp(-dt*(held?30:7)));
        const curl=offers?held?0.75:0.12:0.6,n=offers?mul(held?held.n:mul(r,-k.side),-1):norm(add(mul(up,0.5),f)),fwd=offers?f:norm(mad(mul(r,-k.side),f,0.3)),wrist=mad(mad(k.at,n,0.02),fwd,-0.05),d=dist(sh,wrist),mid=mad(add(lerp(sh,wrist,0.5),mul(r,k.side*0.05)),up,-Math.sqrt(Math.max(0,0.29**2-d*d/4)));
        k.caps=[[sh,mid,0.056],[mid,wrist,0.045],...handCaps(k.side,{p:k.at,n,fwd},curl)];
        if (old.caps && !held && b.flesh.meets(k.caps)){ k.at=old.at; k.caps=old.caps; continue; }
        k.a.set(sh,mid); k.b.set(mid,wrist); seat(k.end,k.at,n,fwd); k.end.curl([curl,curl,curl,curl]);
      }
      p.arms=arm.flatMap(k=>k.caps);
    }
  }
}
