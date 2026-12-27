import {add,sub,mul,mad,dot,cross,len,dist,norm,lerp,flat,mix,clamp,smooth,limit,onPlane,up,forward,right,yawOf,wrap} from './vec.js';
import {friction,grab} from './world.js';
import {Flesh,boneCaps,trunkCaps,folkCaps,tall,most} from './flesh.js';
export const tune={forgiveness:1,sweep:2.4,pack:18};
export const size={thigh:0.46,shin:0.46,ankle:0.095,hipSide:0.1,shoulder:0.19,shoulderUp:0.47,upperArm:0.30,foreArm:0.27,stand:0.95,centre:0.13,butt:0.13,girth:0.2};
const legMax=0.915,legMin=0.36,armMax=0.61,g=9.81,person=68,twist=0.65,neck=1.25,toeIn=0.38,toeOut=1.3,together=0.1;
export const names=['left arm','right arm','left foot','right foot'];
const soles=[[-0.035,0.13],[0.035,0.13],[-0.042,0.04],[0.042,0.04],[-0.03,-0.11],[0.03,-0.11]],bulk=[0.1,0.03,-0.075];
const up0=up;
const nearSegment=(p,a,b)=>{ const e=sub(b,a),t=clamp(dot(sub(p,a),e)/(dot(e,e)+1e-9),0,1); return mad(a,e,t); };
export class Body{
  constructor(soup,stand,yaw,seat,people=[]){
    this.steady=0; this.soup=soup; this.people=people; this.flesh=new Flesh(this); this.offers=[]; this.t=0; this.view={yaw,pitch:-0.25}; this.falls=0; this.events=[]; this.groups=0;
    this.place(stand,yaw,seat);
  }
  place(stand,yaw,seat){
    const y=this.soup.supports(stand[0],stand[2]).filter(h=>h.y<stand[1]+0.6).at(-1).y,base=[stand[0],y,stand[2]];
    Object.assign(this,{yaw,shock:0,lean:[0,0,0],leanV:[0,0,0],v:[0,0,0],cruise:[0,0,0],energy:0,crouch:0,seat:null,anchor:null,spine:[0,0,0],arched:[0,0,0],edged:{t:-9,seen:-9},jump:0,hop:0,shift:null,tuck:false,level:true,poise:-9,rising:-9,glide:0,climb:0,away:[0,0,0],dodge:[0,0,0],lookedAt:-9,lastHand:-9,lastCommit:-9,lastFoot:-9,lastPress:-9,beat:0.5,lastReflex:this.t,air:0,off:0,worst:0,wobble:0,error:[0,0,0],torque:[0,0,0],goalAt:null,rump:null});
    this.view.yaw=yaw; this.c=mad(base,up,size.stand+size.centre);
    this.limbs=[0,1,2,3].map(i=>({i,hand:i<2,side:i%2?1:-1,state:'free',p:[0,0,0],n:[0,1,0],fwd:forward(yaw),contacts:[],load:0,press:null,group:0,cmd:null,swing:null,slip:0,strain:0,clash:0,ease:0,qual:1,rest:0,bend:0,curls:[0.55,0.62,0.68,0.72]}));
    for (const l of this.limbs){
      if (l.hand){ l.p=this.hang(l); continue; }
      const f=this.foothold(mad(base,right(yaw),l.side*size.hipSide),yaw,0.1,()=>0,l); if (f){ this.plant(l,f); }
    }
    if (seat){ const s=this.findSeat(); this.seat=s; this.crouch=1; this.c=add(mad(s.p,up,size.butt),this.offset); this.rump=null; }
    this.wake();
    this.eye=this.eyeGoal(); this.safe={p:base,yaw,seat};
  }
  get mass(){ return person+tune.pack; }
  get axis(){ return norm(add(up,this.lean)); }
  get offset(){ return mad(mul(this.axis,size.centre),forward(this.yaw),0.2*this.spine[0]-0.14*tune.pack/this.mass); }
  get pelvis(){ return sub(this.c,this.offset); }
  hip(l){ return mad(this.pelvis,right(this.yaw),l.side*size.hipSide); }
  shoulder(l){ return this.flesh.at()(size.shoulderUp,l.side*size.shoulder); }
  root(l){ return l.hand?this.shoulder(l):this.hip(l); }
  ankle(f){ return mad(mad(f.p,f.n,tall.foot),f.fwd,-0.045); }
  fits(l,h,most){
    let q=this.tilt({...h,hand:l.hand}); const from=q.p; for (let k=0;k<5;k++){ const e=this.flesh.end(l,q,[-0.3,-0.3,-0.3,-0.3],24+l.i,0); if (e){ return {e,move:sub(q.p,from)}; } const hit=this.flesh.hit; q={...q,p:mad(q.p,hit.n,hit.deep+0.001)}; if (dist(q.p,from)>most){ return null; } }
    return null;
  }
  hang(l){ const s=this.shoulder(l); return add(mad(mad(s,right(this.yaw),l.side*(0.1+0.25*this.wobble+0.2*this.crouch)),forward(this.yaw),0.05+0.1*this.crouch),[0,-0.56+0.12*this.wobble+0.3*this.crouch,0]); }
  look(){ const c=Math.cos(this.view.pitch); return [-Math.sin(this.view.yaw)*c,Math.sin(this.view.pitch),-Math.cos(this.view.yaw)*c]; }
  eyeGoal(){ const head=this.flesh.at().neck(0.7),d=this.look(),h=this.soup.ray(head,d,0.2); return mad(head,d,h?Math.max(0,h.d-0.05):0.14); }
  over(){ const h=!this.face||this.level||this.seated?[]:this.grips().filter(l=>!l.offer),d=h.length?sub(mul(h.reduce((a,l)=>add(a,l.p),[0,0,0]),1/h.length),this.pelvis):[0,0,0]; const o=norm(flat(d)); return h.length && d[1]<0.3 && len(flat(d))>0.05 && !this.soup.ray(add(this.pelvis,[0,Math.max(0.6,d[1]+0.3),0]),o,0.8)?o:null; }
  get cling(){ const h=!this.face||this.level||this.seated?[]:this.grips().filter(l=>!l.offer && l.p[1]>this.pelvis[1]-0.1),d=h.length?flat(sub(this.c,mul(h.reduce((a,l)=>add(a,l.p),[0,0,0]),1/h.length))):[0,0,0]; return len(d)>0.05?norm(d):null; }
  inView(){
    const at=this.flesh.at(),d=this.look(),eye=mad(at.neck(0.7),d,0.14); let v=0; for (const [h,s,k,r] of [[0.47,-0.19,0,0.09],[0.47,0.19,0,0.09],[0.42,0,0.09,0.08],[0.28,0,0.09,0.09],[0.13,-0.07,0.09,0.09],[0.13,0.07,0.09,0.09],[0,-0.1,0.09,0.09],[0,0.1,0.09,0.09]]){ const q=sub(at(h,s,k),eye),l=len(q); v+=smooth(0.75,0,Math.acos(clamp(dot(q,d)/l,-1,1))-Math.asin(Math.min(1,r/l))); } return v;
  }
  curl(dt){
    const x=clamp(wrap(this.view.yaw-this.yaw),-1.6,1.6),down=smooth(0.3,1.35,-this.view.pitch),w=this.face,room=w?1-smooth(0.3,0.8,-dot(w.n,forward(this.yaw)))*smooth(0.75,0.4,w.d):1,hips=mad(this.pelvis,this.cling||up,this.cling?0.25:0),hung=this.cling && this.ledge===null && !this.soup.supports(hips[0],hips[2]).some(s=>s.y<hips[1] && s.y>hips[1]-1.1),rest=[(hung?-0.3:this.cling?-0.1:0.75*room)*down,0.25*x,0.65*down],cost=s=>{ const old=this.spine; this.spine=s; const v=hung?0:0.5*this.inView(); this.spine=old; return v+s.reduce((a,k,i)=>a+(k-rest[i])**2,0); };
    const s=this.arched,now=cost(s),hill=[0,1,2].map(i=>cost(s.map((k,j)=>k+(i===j?0.03:0)))-now); this.arched=s.map((k,i)=>clamp(k-clamp(hill[i]/0.03*dt*5,-4*dt,4*dt),...[[-0.35,1.1],[-0.8,0.8],[-0.1,0.95]][i]));
    this.spine=lerp(this.spine,this.arched,1-Math.exp(-dt*10));
  }
  aim(){ const d=this.look(),h=this.soup.ray(this.eye,d,40);
    let o=null,miss=0.32; for (const k of this.offers){ for (const q of [k.p,mad(k.folk.at,up,1.1),mad(k.folk.at,up,1.5)]){ const v=sub(q,this.eye),t=dot(v,d),m=len(mad(v,d,-t)); if (t>0 && m<miss){ miss=m; o=k; } } }
    if (o){ return {d:dist(o.p,this.eye),p:o.p,n:mul(d,-1),offer:o}; }
    return h||{d:40,p:mad(this.eye,d,40),n:up,far:true}; }
  facing(l){ return yawOf(flat(l.smear&&len(flat(l.fwd))<0.2?mul(l.n,-1):l.fwd)); }
  stance(){
    const feet=this.feet();
    return feet.length?yawOf(norm(feet.reduce((a,l)=>add(a,forward(this.facing(l))),[0,0,0]))):this.yaw;
  }

  pressed(p,r){
    const s=this.soup.nearest(p,r); let hit=null;
    if (s){ const d=sub(p,s.p),behind=dot(d,s.n)<-0.02*s.d; hit=behind||s.d<1e-6?{n:s.n,deep:r+s.d}:{n:mul(d,1/s.d),deep:r-s.d}; }
    for (const q of this.people){ const h=this.bumped(q.at,p,r); if (h && (!hit || h.deep>hit.deep)){ hit=h; } }
    return hit;
  }
  bumped(q,p,r){
    if (Math.abs(p[0]-q[0])>1 || Math.abs(p[2]-q[2])>1){ return null; }
    const d=sub(p,[q[0],clamp(p[1],q[1]+0.2,q[1]+1.55),q[2]]),l=len(d); return l<r+size.girth?{n:l>1e-6?mul(d,1/l):[1,0,0],deep:r+size.girth-l}:null;
  }
  soleAt(x,z,yaw,y){
    const f=forward(yaw),r=right(yaw); let blocked=0; const s=[];
    for (const [a,b] of soles){
      const sx=x+r[0]*a+f[0]*b,sz=z+r[2]*a+f[2]*b,h=this.soup.supports(sx,sz).filter(h=>h.y<y+0.3 && h.y>y-0.4).at(-1);
      if (h){ s.push({p:[sx,h.y,sz],n:h.n,mat:h.mat}); continue; }
      if (this.soup.inside(sx,y+0.06,sz)){ blocked++; }
    }
    if (!s.length || blocked){ return null; }
    const top=Math.max(...s.map(k=>k.p[1])),near=s.filter(k=>k.p[1]>top-0.1);
    const m=mul(near.reduce((a,k)=>add(a,k.p),[0,0,0]),1/near.length),n0=norm(near.reduce((a,k)=>add(a,k.n),[0,0,0]));
    const e=0.004,gx=-n0[0]/n0[1],gz=-n0[2]/n0[1]; let xx=e,xz=0,zz=e,xy=e*gx,zy=e*gz;
    for (const k of near){ const d=sub(k.p,m); xx+=d[0]*d[0]; xz+=d[0]*d[2]; zz+=d[2]*d[2]; xy+=d[0]*d[1]; zy+=d[2]*d[1]; }
    const det=xx*zz-xz*xz,sx=clamp((xy*zz-zy*xz)/det,-1.8,1.8),sz=clamp((zy*xx-xy*xz)/det,-1.8,1.8);
    const n=norm([-sx,1,-sz]),plane=p=>m[1]+sx*(p[0]-m[0])+sz*(p[2]-m[2]),lift=Math.max(...near.map(k=>k.p[1]-plane(k.p)));
    const contacts=near.filter(k=>k.p[1]-plane(k.p)>lift-0.022).map(k=>({p:[k.p[0],plane(k.p)+lift,k.p[2]],n:norm(lerp(n,k.n,0.3)),mu:friction[k.mat],adh:0,f:[0,0,0]}));
    let p=[x,plane([x,0,z])+lift,z]; const fwd=norm(onPlane(f,n)),mu=friction[near[0].mat]*this.grip,tan=Math.hypot(sx,sz);
    for (const k of bulk){
      const hit=this.pressed(mad(mad(p,n,0.052),fwd,k),0.044);
      if (!hit){ continue; }
      if (dot(hit.n,n)<0.6 && hit.deep>0.006 || hit.deep>0.045){ return null; }
      p=mad(p,n,Math.max(0,hit.deep-0.002));
    }
    const wide=contacts.length/soles.length,qual=clamp(wide*1.25,0,1)*clamp((mu-tan)/0.35+0.15,0,1);
    return {p,n,fwd,contacts,qual,mat:near[0].mat,yaw};
  }
  foothold(q,yaw,snap,cost=()=>0,l=this.limbs[2]){
    const all=[],free=this.level&&!this.face; let score=-9;
    const test=(dx,dz,turn)=>{
      const s=this.soleAt(q[0]+dx,q[2]+dz,yaw+turn,q[1]);
      if (!s){ return; }
      let v=s.qual-1.2*Math.hypot(dx,dz)-1.1*Math.max(0,Math.abs(s.p[1]-q[1])-0.05)-(free?0.12:0.45)*Math.abs(turn); if (v<score-0.4){ return; } v-=cost(s);
      all.push({s,v}); score=Math.max(score,v);
    };
    const ring=turn=>{
      for (const r of [0.5,1]){ for (let k=0;k<8;k++){ const a=k*Math.PI/4+r; test(Math.cos(a)*snap*r,Math.sin(a)*snap*r,turn); } }
    };
    test(0,0,0);
    if (score<0.85){ ring(0); }
    for (const turn of free?[0.6,-0.6,1.2,-1.2]:[-0.5*l.side,-1*l.side,0.5*l.side,-1.4*l.side]){ if (score<(free?0.6:0.85)){ test(0,0,turn); ring(turn); } }
    const sure=a=>{ const f=a.s.qual>0.12&&this.fits(l,a.s,0.03); return f?{...a.s,p:add(a.s.p,f.move)}:null; }; for (const a of all.filter(a=>a.v>-9).sort((a,b)=>b.v-a.v).slice(0,8)){ const s=sure(a); if (s){ return s; } }
    const s=this.smear(q,yaw,cost); return s && this.fits(l,s,0.03)?s:null;
  }
  smear(q,yaw,cost=()=>0){
    const s=this.soup.nearest(q,0.25);
    if (!s || Math.abs(s.n[1])>0.75){ return null; }
    const down=s.n[1]>0.4 && dot(forward(yaw),s.n)>0.2,fwd=norm(onPlane(down?forward(yaw):add(up,mul(s.n,-0.2)),s.n)),side=cross(fwd,s.n),toe=mad(s.p,fwd,down?-0.08:0.08);
    if (bulk.some(k=>(this.pressed(mad(mad(s.p,s.n,0.055),fwd,k),0.044)?.deep||0)>0.02)){ return null; }
    const contacts=[-0.035,0.035].map(k=>({p:mad(toe,side,k),n:s.n,mu:friction[s.mat],adh:0,f:[0,0,0]}));
    const h={p:mad(s.p,s.n,0.006),n:s.n,fwd,contacts,qual:0.3,mat:s.mat,yaw,smear:true}; return cost(h)<3?h:null;
  }
  apart(l,p,yaw){
    const o=this.other(l),at=o.swing?o.swing.to.p:o.p,oy=this.facing(o.swing?{...o.swing.to}:o),mid=oy+wrap(yaw-oy)*0.5,r=right(mid),d=sub(p,at);
    const lat=dot(d,r)*l.side,fore=Math.abs(dot(d,forward(mid)));
    return {lack:Math.abs(d[1])>0.5?0:Math.max(0,mix(0.15,0.03,smooth(0.24,0.42,fore))-lat),push:mul(r,l.side)};
  }
  yawRange(l,yaw){ return l.side>0?[yaw-toeIn,yaw+toeOut]:[yaw-toeOut,yaw+toeIn]; }
  tangled(l){ const o=this.other(l),bare=o.state==='free',f=o.swing?o.swing.to:o; return s=>{
    const lack=bare?0:this.apart(l,s.p,s.smear?this.facing(s):s.yaw).lack;
    const tight=bare?0:Math.max(0,...[0.12,0,-0.09].map(k=>{ const at=mad(s.p,s.fwd,k); return 0.115-dist(at,nearSegment(at,mad(f.p,f.fwd,-0.09),mad(f.p,f.fwd,0.12))); }));
    if (lack>0.07 || tight>0.02){ return Infinity; }
    let gap=0,yaw=this.yaw;
    if (!bare && !s.smear && !f.smear){ const oy=this.facing(f),[a,b]=this.yawRange(l,oy+wrap(s.yaw-oy)),[c,d]=this.yawRange(o,oy); gap=Math.max(0,a-d,c-b); yaw=(Math.max(a,c)+Math.min(b,d))/2; }
    const hip=mad(mad(lerp(s.p,bare?s.p:f.p,0.5),up,size.stand*(1-0.35*this.crouch)),right(yaw),l.side*size.hipSide),b=this.ankle(s); let worst=9;
    if (!bare){ hip[1]=Math.min(hip[1],Math.min(s.p[1],f.p[1])+size.stand); } if (!this.level || this.face){ const w=this.soup.nearest(hip,0.24),out=w&&flat(sub(hip,w.p)),k=len(out||up); if (w && k>0.02){ const v=mul(out,(0.24-k)/k); hip[0]+=v[0]; hip[2]+=v[2]; } } const fold=Math.max(0,legMin+0.04-dist(b,hip))+Math.max(0,b[1]+0.2-hip[1]);
    const heel=this.level&&!this.face?0.3:this.arch(l,s,hip); for (const t of [0,0.4,0.8,1.2,-0.3]){ const m=this.fold(l,hip,b,yaw,s.fwd)(t); worst=Math.min(worst,this.trouble(l,hip,m,b)+4*this.flesh.joint(l,this.tilt({...s,hand:false,heel}),hip,m,b)); if (worst<0.01){ break; } }
    return lack*5+tight*12+gap*2.5+fold*5+Math.min(1.5,worst);
  }; }
  awkward(l,p,yaw=this.yaw){
    const d=sub(p,this.shoulder(l)),x=dot(d,right(yaw))*l.side,z=dot(d,forward(yaw)); return Math.max(0,-0.18-x)+Math.max(0,-(this.rump?0.5:0.28)-z)+(x<0.02?Math.max(0,0.14-z):0);
  }
  natural(l,s,from,yaw){
    const fwd=this.along(norm(sub(s.p,from)),s.n,yaw),b=mad(mad(s.p,s.n,tall.hand),fwd,-0.055),bend=Math.asin(clamp(dot(norm(sub(b,this.fold(l,from,b,yaw,fwd)(0))),s.n),-1,1));
    return {fwd,heel:clamp(-bend-0.75,0,1)};
  }
  openly(l,q){
    if (!l.hand){ return {n:up,fwd:forward(this.holding?this.tread(l,this.yaw):this.yaw)}; }
    const fwd=norm(sub(q,this.shoulder(l))); return {n:norm(onPlane(add(up,mul(forward(this.yaw),-Math.abs(fwd[1]))),fwd)),fwd};
  }
  along(arm,n,yaw=this.yaw){
    const ahead=norm(onPlane(add(forward(yaw),[0,0.7,0]),n)),x=cross(ahead,n),d=mad(arm,ahead,0.35),most=mix(2.6,0.9,smooth(0.3,0.6,Math.abs(n[1]))),a=clamp(Math.atan2(dot(d,x),dot(d,ahead)),-most,most);
    return add(mul(ahead,Math.cos(a)),mul(x,Math.sin(a)));
  }
  handhold(q,from,l=this.limbs[0],near0=0){
    const yaw=l?this.yaw+clamp(wrap(this.view.yaw-this.yaw),-0.5,0.5):0,near=this.soup.nearest(q,0.24);
    if (!near){ return null; }
    const a=norm(Math.abs(near.n[1])>0.9?onPlane([1,0,0],near.n):cross(up,near.n)),b=cross(near.n,a);
    let best=null,score=-9; const away=l?.state==='planted'&&!near0?dist(l.p,q):0,F=this.flesh,spots=[near],other=l&&this.other(l),taken=other&&(other.swing?.to.none===undefined&&other.swing?other.swing.to.p:other.state==='planted'?other.p:null),list=[];
    for (const r of [0.07,0.14,0.22]){ for (let k=0;k<8;k++){ const t=k*Math.PI/4+r*3,s=this.soup.nearest(mad(mad(near.p,a,Math.cos(t)*r),b,Math.sin(t)*r),0.12); if (s){ spots.push(s); } } }
    for (const s of spots){
      if (dist(s.p,from)>armMax+0.3 || taken && dist(taken,s.p)<0.13 || away>0.15 && dist(s.p,l.p)<0.1){ continue; }
      const u=norm(Math.abs(s.n[1])>0.9?onPlane([1,0,0],s.n):cross(up,s.n)),w=cross(s.n,u); let open=0;
      for (let k=0;k<8;k++){ const t=k*Math.PI/4; if (!this.soup.ray(add(mad(s.p,s.n,0.03),add(mul(u,Math.cos(t)*0.1),mul(w,Math.sin(t)*0.1))),mul(s.n,-1),0.1)){ open++; } }
      const adh=Math.max(90+610*clamp(open/3,0,1),grab[s.mat]||0),hand=this.natural(l,s,from,this.yaw);
      list.push({v:1.3*adh/700+0.35*s.n[1]-(2.2+8*near0)*dist(s.p,q)-4*this.awkward(l,s.p,yaw),h:{p:s.p,n:s.n,...hand,qual:clamp(adh/600,0.15,1),mat:s.mat,adh}});
    }
    const k=l||this.limbs[0];
    let tries=0,sure=false; for (const {v,h} of list.sort((a,b)=>b.v-a.v)){
      if (v<=score || ++tries>(sure?9:25)){ break; } const near=l && F.trunk,x=cross(h.fwd,h.n),lack=Math.max(0,dist(h.p,from)-0.56),root=lack?mad(from,norm(sub(h.p,from)),lack):from;
      for (const a of near?[0,0.5,-0.5,1,-1]:[0]){
        const g={...h,fwd:norm(add(mul(h.fwd,Math.cos(a)),mul(x,Math.sin(a))))},f=this.fits(k,g,0.04); if (!f){ continue; } let w=v-6*dist([0,0,0],f.move)-0.15*Math.abs(a),cost=near?3:0;
        for (const t of near?[0,0.8,-0.5,1.4]:[]){ const j=F.probe(l,f.e,t,lack?[]:F.trunk,[],1e-6,0.05,root); if (j){ cost=Math.min(cost,j.over*60+0.25*F.unease(f.e,j)); } if (cost<0.2){ break; } } w-=cost;
        if (w>score){ score=w; sure=cost<3; best={...g,sure,p:add(g.p,f.move),contacts:[{p:g.p,n:g.n,mu:1,adh:g.adh,f:[0,0,0]}]}; } if (cost<0.2){ break; }
      }
    }
    return best;
  }
  onTheWay(q,from,l){ const h=this.handhold(q,from,l); if (h?.sure || !h && this.aim().far){ return h; } for (const k of [0.8,0.6,0.45]){ const g=this.handhold(lerp(from,q,k),from,l); if (g?.sure){ return g; } } return h; }
  clasp(l,o){ const fwd=norm(flat(sub(o.p,this.shoulder(l)))),n=norm(onPlane(mul(right(this.yaw),l.side),fwd)); return {p:o.p,n,fwd,qual:1,mat:'cloth',offer:o,contacts:[{p:o.p,n,mu:1,adh:40,f:[0,0,0]}]}; }
  findSeat(){
    const feet=this.feet();
    if (!feet.length){ return null; }
    const m=mul(feet.reduce((a,l)=>add(a,l.p),[0,0,0]),1/feet.length),yaw=this.stance(),f=forward(yaw),r=right(yaw); let best=null;
    for (const back of [0.3,0.36,0.24,0.42,0.18]){
      const at=mad(m,f,-back),s=[-0.09,0,0.09].map(k=>this.soup.supports(at[0]+r[0]*k,at[2]+r[2]*k).filter(h=>h.y<m[1]+0.72 && h.y>m[1]-0.3).at(-1));
      if (s.some(h=>!h || h.n[1]<0.6) || Math.max(...s.map(h=>h.y))-Math.min(...s.map(h=>h.y))>0.14){ continue; }
      const y=Math.max(...s.map(h=>h.y)); if (!best || y>best.p[1]+0.08){ best={p:[at[0],y,at[2]],n:s[1].n,mat:s[1].mat,high:y-m[1]}; }
    }
    return best;
  }
  get seated(){ return this.rump||this.seat&&dist(this.pelvis,this.rest(this.seat))<0.2; }
  rest(s){ return mad(s.p,up,size.butt/Math.max(0.6,s.n[1])); }
  hips(held){
    if (this.seated && held>0.27){
      const h=forward(this.view.yaw),far=this.grips().length?0.42:0.2,d=clamp(-far+(held-0.27)*0.9,-far,far),q=mad(this.pelvis,h,d),s=this.soup.supports(q[0],q[2]).filter(s=>s.n[1]>0.45 && Math.abs(s.y-this.pelvis[1])<0.6).at(-1);
      if (s){ const at={p:[q[0],s.y,q[2]],n:s.n,mat:s.mat,high:0}; return {k:1,seat:at,p:this.rest(at),shift:true}; }
    }
    const k=clamp(-0.35+1.3*held,0,1),seat=k>0?this.findSeat():null,high=mix(size.stand,0.16,k),feet=this.feet(),m=feet.length?mul(feet.reduce((a,l)=>add(a,l.p),[0,0,0]),1/feet.length):mad(this.pelvis,up,-size.stand);
    const sit=seat && (k===1 || high<=seat.high+size.butt+0.05)?seat:null;
    return {k:sit?1:k,seat:sit,p:sit?this.rest(sit):add(m,[0,high,0])};
  }
  other(l){ return this.limbs[l.i^1]; }
  mates(l){ return this.limbs.filter(o=>o!==l && o.press!==null && o.group===l.group); }
  both(l){ return !l.hand && this.mates(l).includes(this.other(l)); }
  aligned(){ const [a,b]=this.limbs; return [a,b].every(l=>l.state==='planted' && !l.offer) && dot(norm(sub(a.p,this.shoulder(a))),norm(sub(b.p,this.shoulder(b))))>0.55; }
  hauls(l){ return l.hand && l.press!==null && this.mates(l).includes(this.other(l)) && (this.aligned() || !!this.brink); }
  get hoist(){ return !!this.brink && (this.tuck || this.hauls(this.limbs[0]) && this.t-this.limbs[0].press>0.2); }
  get tucked(){ return this.aligned() && (this.tuck || this.hauls(this.limbs[0]) && this.t-this.limbs[0].press>0.2); }
  get brink(){
    if (this.brinkAt===this.t){ return this.verge; } this.brinkAt=this.t; const old=this.verge&&this.t-this.verge.t<0.4&&!this.level&&this.grips().length?this.verge:null; this.verge=old; const h=this.grips().filter(l=>!l.offer); if (!h.length || this.level || !this.face){ return old; }
    const m=mul(h.reduce((a,l)=>add(a,l.p),[0,0,0]),1/h.length),out=this.face.n,wall=[-0.35,-0.6,-0.2,-0.8].map(k=>this.soup.ray(add(mad(this.pelvis,out,0.6),[0,k,0]),mul(out,-1),1.6)).find(r=>r && Math.abs(r.n[1])<0.7); if (!wall || this.soup.ray(add(mad(m,out,0.3),[0,0.35,0]),mul(out,-1),0.9)){ return old; }
    return this.verge={t:this.t,out,m,wall:wall.p,deep:-dot(sub(m,wall.p),out),rise:this.pelvis[1]-m[1],x:h.length===1?-h[0].side*0.2:0};
  }
  perch(){
    const [a,b]=this.limbs,mid=lerp(a.p,b.p,0.5),n=flat(add(a.n,b.n)),out=len(n)>0.5?norm(n):mul(forward(this.yaw),-1),head=add(mad(mid,out,0.24),[0,0.04,0]),p=mad(head,this.axis,-0.7),floor=this.soup.supports(p[0],p[2]).filter(s=>s.y<head[1]).at(-1);
    if (floor){ p[1]=Math.max(p[1],floor.y+0.3); } const e=this.brink; if (e){ const x=cross(up,e.out),over=smooth(0.12,0.24,e.rise),q=mad(mad(e.wall,x,dot(sub(e.m,e.wall),x)-e.x),e.out,mix(0.27,-Math.max(0.3,e.deep-0.3),over)); q[1]=e.m[1]+clamp(e.rise+0.05,-0.35,mix(0.05,0.26,smooth(0.1,0.2,e.deep))); return {head,c:add(q,this.offset)}; } return {head,c:add(p,this.offset)};
  }
  pace(){ return dot(add(mul(flat(this.v),0.5),mul(this.cruise,0.5)),forward(this.view.yaw)); }
  ghost(l,aim=this.aim()){
    const held=this.t-l.press,o=this.other(l),mates=this.mates(l),head=forward(this.view.yaw),swinging=l.state==='swing'&&!l.swing.carry,from=this.root(l);
    if (l.hand){
      const back=this.seated && held<0.17?mad(mad(from,forward(this.yaw),-0.34),right(this.yaw),l.side*0.1):null;
      if (back){ const g=this.soup.supports(back[0],back[2]).filter(s=>s.y<from[1]).at(-1); if (g && from[1]-g.y<armMax+0.25){ const q=[back[0],g.y,back[2]]; return {start:l.p,q,line:q,hold:this.handhold(q,from,l),aim}; } }
      const start=swinging?l.swing.to.p:l.p,at=mates.includes(o)?mad(aim.p,right(this.view.yaw),l.side*0.16):aim.p,to=sub(at,start),d=(held-0.147)*tune.sweep*1.5;
      if (d<0){ return {start,q:mad(start,norm(sub(this.hang(l),start)),Math.min(0.15,dist(start,this.hang(l)))),line:start,hold:null,letGo:true,aim}; }
      let q=mad(start,norm(to),Math.min(d,aim.far?9:len(to))); const r=sub(q,from),max=armMax+(mates.length?0.35:0.14); if (len(r)>max){ q=mad(from,norm(lerp(norm(r),norm(sub(at,from)),0.6)),max); }
      const yaw=this.yaw+clamp(wrap(this.view.yaw-this.yaw),-0.5,0.5),k=sub(q,from),x=dot(k,right(yaw))*l.side,z=dot(k,forward(yaw)); q=mad(mad(q,right(yaw),l.side*Math.max(0,-0.16-x)),forward(yaw),Math.max(0,(x<0.02?0.14:-0.25)-z));
      return {start,q,line:mad(start,norm(to),Math.min(len(to),1.1)),hold:aim.offer && held>0.18 && dist(aim.offer.p,from)<max+0.3?this.clasp(l,aim.offer):this.clutch(l,this.onTheWay(q,from,l)),aim};
    }
    const start=swinging?l.swing.to.p:l.swing?l.swing.from:l.state==='free'?mad(this.hip(l),up,-0.93):l.p,arm=mates.find(m=>m.hand&&dist(aim.p,this.shoulder(m))<1.3),hauling=mates.filter(m=>m.hand&&m.state==='planted').length===2;
    const point=arm&&!hauling?add(start,limit(sub(aim.p,mad(this.shoulder(arm),up,-0.25)),1.5)):aim.p,to=sub(point,start);
    const near=aim.far?0:1-smooth(1.25,1.9,dist(point,from)),speed=clamp(this.pace(),0,1.8); let dir=norm(lerp(head,norm(to),near));
    const reach=near>0.5?Math.max(0.02,len(to)):9,back=mix(-0.46,0.1,smooth(0.25,0.95,speed)*(1-near)),d=Math.min(back+(tune.sweep+1.2*speed)*held,reach);
    let q=mad(start,dir,d); if (this.post && l.state!=='free'){ q=this.around(start,q,d<0,l); const v=flat(sub(q,start)); if (len(v)>0.03){ dir=mul(norm(v),Math.sign(d)); } }
    if (near<0.5 && l.state!=='free'){ const ahead=dot(sub(q,this.pelvis),dir),most=this.gentle()?mix(0.66,0.2+0.29*Math.max(speed,len(this.cruise)),smooth(0.15,0.5,speed)):0.3*speed+mix(0.66,0.36,smooth(0.6,1.5,speed)); if (ahead>most){ q=mad(q,dir,most-ahead); } const least=0.12+0.1*speed; if (ahead<least){ q=mad(q,dir,(least-ahead)*smooth(0.45,0.75,speed)*smooth(0.4,0.8,this.glide)); } }
    const planted=o.state==='planted',ref=planted?o.p:o.swing?o.swing.to.p:mad(this.hip(o),up,-0.93),side=right(yawOf(flat(dir)));
    if (near<0.5){ const off=dot(sub(q,ref),side); q=mad(q,side,(l.side*0.2-off)*clamp(Math.abs(d)/0.3,0,1)*(1-2*near)); }
    const split=Math.min(1.08,0.76+0.25*speed),r=sub(q,ref),h=flat(r),hl=len(h);
    if (hl>split){ q=add(ref,[h[0]*split/hl,r[1],h[2]*split/hl]); }
    q[1]=clamp(q[1],ref[1]-0.75,ref[1]+(hauling?0.95:this.grips().length?0.75:0.62));
    const base=planted?this.facing(o):this.yaw,yaw=this.holding?this.tread(l,base):base+clamp(wrap((this.hugging()?this.yaw:this.view.yaw)-l.side*0.08-base),l.side>0?-1.15:-0.7,l.side>0?0.7:1.15);
    if (o.state!=='free'){ const a=this.apart(l,q,yaw); q=mad(q,a.push,a.lack); }
    if (near<0.5){
      const levels=this.floors(q).filter(s=>s.y<q[1]+0.55 && s.y>q[1]-0.6);
      if (levels.length){ q[1]=levels.reduce((a,b)=>Math.abs(b.y-q[1])<Math.abs(a.y-q[1])?b:a).y; }
    }
    const hold=this.foothold(q,yaw,near>0.5?0.07:0.12,this.tangled(l),l),low=this.brink&&held>0.2&&!(hold&&!hold.smear&&dist(hold.p,q)<0.2&&this.hip(l)[1]-hold.p[1]>0.3)?this.rung(l):null; if (low){ return {start,q:low.p,line:low.p,hold:low,aim,pace:0,dir}; }
    return {start,q,line:mad(start,dir,Math.min(near>0.5?len(to):1.3,1.6)),hold,aim,pace:near<0.5&&d>0&&this.gentle()?(0.3+Math.min(0.44,held))*smooth(0,0.3,d):0,dir};
  }
  striding(){ return this.limbs.some(l=>!l.hand&&(l.press!==null||l.cmd||l.state==='swing')); }
  atLimit(side){ return wrap(this.view.yaw-this.stance())*Math.sign(side)>twist+neck-0.03; }
  leanOut(dt){
    const holds=this.grips().filter(l=>!l.offer && l.press===null),chest=this.flesh.at()(0.38),near=holds.length&&!this.tucked&&!this.rump&&!this.seat?this.soup.nearest(chest,0.7):null,d=near?flat(sub(chest,near.p)):[0,0,0];
    const wall=len(d)>0.6*near?.d,now=len(this.away),out=norm(wall?add(mul(norm(d),0.1),now>0.02?norm(this.away):mul(norm(d),0.1)):this.away),most=wall?0.14+(holds.length>1?0.1*holds.filter(l=>l.qual>0.4).length:0):0;
    const room=l=>{ const r=sub(this.shoulder(l),l.p),x=dot(r,out),side=len(sub(r,mul(out,x))); return Math.sqrt(Math.max(0,0.58*0.58-side*side))-x; };
    const lack=most?clamp(Math.min(...holds.map(room)),-0.3,0.3):-0.15,slow=now-dt*0.6; this.away=mul(out,clamp(now+lack*dt*4,0,Math.max(most,slow)));
  }
  get face(){ if (this.faced!==this.t){ this.faced=this.t; const at=this.flesh.at(),w=(this.facet||!this.level&&this.grips().length?[0.3,0,-0.35]:[0.3]).map(h=>this.soup.nearest(at(h),0.7)).find(w=>w && w.mat!=='bark' && w.mat!=='wood' && Math.abs(w.n[1])<0.6); if (w){ this.facet={n:norm(flat(w.n)),d:w.d,t:this.t}; } else if (this.facet && (this.t-this.facet.t>1 || !this.grips().length)){ this.facet=null; } } return this.facet; }
  get ledge(){
    const e=this.edged; if (this.t-e.t>0.1){ e.t=this.t; const at=this.flesh.at(),w=this.seated?null:[0.3,0,-0.35].map(h=>this.soup.nearest(at(h),0.8)).find(w=>w && w.mat!=='bark' && w.mat!=='wood' && Math.abs(w.n[1])<0.6),low=Math.min(...this.feet().map(l=>l.p[1])),wall=!this.seated && (w||e.n)?this.flank(e.n||norm(flat(sub(at(0),w.p)))):null;
      if (wall && low<99){ const {n,d}=wall,q=mad(this.pelvis,n,Math.max(0.35,1-d)); if (!this.soup.supports(q[0],q[2]).some(s=>s.y>low-0.7 && s.y<low+0.6)){ if (!e.n){ e.back=Math.abs(wrap(yawOf(mul(n,-1))-this.yaw))>1.9; } e.n=norm(lerp(e.n||n,n,0.25)); e.seen=this.t; } }
      if (this.t-e.seen>0.8){ e.n=null; } if (this.limbs.some(l=>l.hand && (l.state==='planted' && !l.offer || l.press!==null))){ e.back=false; } }
    return e.n?yawOf(mul(e.n,e.back?1:-1)):null;
  }
  flank(n){
    const at=this.flesh.at(),x=norm(cross(up,n)),hits=[0.3,-0.1].flatMap(h=>[-0.4,-0.2,0,0.2,0.4].map(k=>({k,r:this.soup.ray(mad(at(h),x,k),mul(n,-1),1.1)}))).filter(o=>o.r && Math.abs(o.r.n[1])<0.65); if (hits.length<6){ return null; }
    const mean=f=>hits.reduce((a,o)=>a+f(o),0)/hits.length,k=mean(o=>o.k),d=mean(o=>o.r.d),slope=mean(o=>(o.k-k)*(o.r.d-d))/mean(o=>(o.k-k)**2); return {n:norm(mad(n,x,slope)),d};
  }
  get holding(){ return this.ledge!==null || this.grips().some(l=>!l.offer && !this.leaving(l) && (!this.level || Math.abs(l.n[1])<0.8)); }
  get heading(){
    if (this.ledge!==null){ return this.ledge; }
    if (this.post){ const most=this.grips().length>1?0.8:1.3; return this.post.yaw+clamp(wrap(this.view.yaw-this.post.yaw),-most,most); }
    const hands=this.grips().filter(l=>!l.offer && (Math.abs(l.n[1])<0.8 || l.p[1]>this.c[1] || !this.level)); if (!hands.length){ return this.view.yaw; }
    return yawOf(norm(hands.reduce((a,l)=>add(a,mad(norm(flat(sub(l.p,this.c))),flat(l.n),-0.7-smooth(0.8,0.5,Math.abs(l.n[1])))),[0,0,0])));
  }
  pull(p){
    const hands=this.grips().filter(l=>!l.offer && !this.leaving(l)),x=right(this.heading); if (!hands.length || !this.holding || this.post || this.ledge===null && !this.face && !this.level){ return [0,0,0]; }
    return mul(x,clamp(hands.reduce((a,l)=>a+dot(sub(l.p,p),x)-l.side*0.2,0)/hands.length,-0.35,0.35));
  }
  tread(l,base){ return base+clamp(wrap(this.heading-l.side*(this.ledge!==null || this.face?0.9:0.2)-base),l.side>0?-2.2:-0.3,l.side>0?0.3:2.2); }
  hugging(){ return this.limbs.some(l=>l.hand && l.state==='planted' && Math.abs(l.n[1])<0.8); }
  press(i){
    if (i<2 && this.limbs[i].state==='planted' && this.limbs[i].auto){ this.limbs[i].auto=false; }
    const l=this.limbs[i],mate=this.limbs.find(o=>o.press!==null && this.t-o.press<together);
    if (!l.hand && !mate){ this.beat=clamp(this.t-this.lastPress,0.25,1.2); this.lastPress=this.t; }
    l.press=this.t; l.group=mate?mate.group:++this.groups; l.energy=mate?mate.energy:clamp(1-(this.t-this.lastCommit-0.12)/0.6,0,1);
  }
  release(i){
    const l=this.limbs[i];
    if (l.press===null){ return; }
    const all=[l,...this.mates(l)],aim=this.aim(),pull=all.length>2&&all.filter(a=>a.hand&&a.state==='planted').length===2;
    const haul=this.hauls(l)&&all.length===2,tap=this.t-l.press<0.2,plan=all.map(a=>this.both(a)?{a,hips:true}:{a,k:pull&&a.hand?null:haul?tap?{letGo:true}:null:this.ghost(a,aim)});
    if (haul && !tap){ this.tuck=true; } if (l.hand){ this.lastHand=this.t; if (!haul && !this.brink){ this.tuck=false; } }
    if (plan.some(p=>p.hips)){ this.posture(this.hips(this.t-l.press),l.energy); }
    for (const {a,k} of plan){
      if (k?.letGo){ this.free(a); a.cmd=null; } else if (k){ a.cmd={hold:k.hold,q:k.q,pace:k.pace,dir:k.dir,energy:a.energy,wait:0,lean:all.length>1?0.45:0.35}; }
      a.press=null;
    }
    this.lastCommit=this.t;
  }
  posture(h,energy){
    if (h.shift){ this.shift={from:this.pelvis,t:0}; }
    if (h.k===0 && !this.seated && this.feet().length===2){ if (this.crouch>0.3 && energy>0.5){ this.jump=0.4; } else if (this.crouch<0.15){ this.hop=0.26; this.crouch=0.6; this.seat=null; this.lastReflex=this.t; return; } }
    if (h.k===0){ this.rising=this.t; for (const l of this.grips()){ if (l.auto){ this.free(l); } } }
    this.crouch=h.k; this.seat=h.seat; this.cruise=[0,0,0]; this.lastReflex=this.t; this.off=0;
  }
  cancel(){ for (const l of this.limbs){ l.press=null; } }
  caught(l,h){
    const x=this.capture(),off=this.balance.d; if (off<0.3 || dist(flat(h.p),flat(x))<0.3 || this.grips().length || this.rump){ return h; }
    const k=this.foothold(mad([x[0],h.p[1],x[2]],norm(this.balance.dir),0.08),h.smear?this.yaw:h.yaw,0.15,this.tangled(l),l); return k && !k.smear && k.qual>0.35 && k.p[1]-h.p[1]<0.3 && dist(k.p,l.p)<1.5?k:h;
  }
  turns(l,h){ const yaw=this.facing(h); return [0,-0.5,-1,0.4].map(t=>t?this.soleAt(h.p[0],h.p[2],yaw+t*l.side,h.p[1]):h).filter(s=>s && s.qual>h.qual*0.6 && dist(s.p,h.p)<0.05).map(s=>({...s,yaw:this.facing(s),heel:this.arch(l,s,this.hip(l))})); }
  begin(l,cmd,fast){
    this.anchor=null;
    if (!l.hand && !fast && cmd.hold && this.balance){ cmd.hold=this.caught(l,cmd.hold); }
    const room=!l.hand && this.face && !this.level && !this.seat && !this.rump && cmd.hold && !cmd.hold.smear?this.flesh.room(l,this.turns(l,cmd.hold)):null; if (room){ cmd.hold=room.hold; }
    const to=cmd.hold||{p:cmd.q,...this.openly(l,cmd.q),contacts:[],qual:0,none:true};
    const d=dist(l.p,to.p),o=this.other(l); let clear=l.hand?0.05+0.12*d:0.045+0.04*d,bulge=0;
    if (!l.hand){
      const r=right(yawOf(flat(to.smear?mul(to.n,-1):to.fwd)));
      for (let k=0.1;k<0.95;k+=0.1){
        const at=this.course(k),m=lerp(l.p,to.p,at.go),f=norm(flat(lerp(l.fwd,to.fwd,at.go)));
        const y=Math.max(...[0.12,0,-0.1].map(b=>this.soup.supports(m[0]+f[0]*b,m[2]+f[2]*b).filter(h=>h.y<Math.max(l.p[1],to.p[1])+0.6).at(-1)?.y??-99));
        clear=Math.max(clear,Math.min(0.9,(y+0.03-m[1])/Math.max(0.2,at.lift)));
        if (o.state==='planted' && Math.abs(o.p[1]-m[1])<0.5){
          const c=nearSegment(m,mad(o.p,o.fwd,-0.1),mad(o.p,o.fwd,0.12)),gap=len(flat(sub(m,c))); bulge=Math.max(bulge,Math.min(0.2,(0.14-gap)/Math.max(0.35,Math.sin(Math.PI*k))));
        }
      }
      bulge=mul(r,l.side*bulge); if (this.face && to.p[1]>l.p[1]-0.3){ bulge=mad(bulge,this.face.n,0.24); }
      const step=flat(sub(to.p,l.swing?.carry?l.swing.from:l.p)),time=Math.max(this.beat,clamp(this.t-this.lastFoot,0.25,1.2));
      if (fast){ this.cruise=mul(this.cruise,0.5); } else { this.cruise=cmd.own?mul(this.cruise,0.6):limit(lerp(this.cruise,cmd.pace?mul(norm(flat(cmd.dir)),cmd.pace/time):mul(step,0.55/time),0.3+0.3*cmd.energy),(2+0.3*this.energy)*(1-0.4*this.crouch)); }
      this.lastFoot=this.t;
      if (!this.rump && !this.seat && !fast){ this.crouch=Math.min(this.crouch,0.7); this.seat=null; }
    }
    const e=cmd.energy,time=l.swing?.carry?clamp(0.45*d,0.12,0.2):(fast?0.2:mix(0.52,0.23,e))*(0.65+0.45*Math.min(1.3,d)+(l.hand?0:0.5*clear))*(1-0.12*clamp(this.pace(),0,1.5));
    const home=l.state==='planted'?l.offer||l.smear?null:{p:l.p,n:l.n,fwd:l.fwd,qual:l.qual,contacts:l.contacts,mat:l.mat,heel:l.heel}:l.swing&&l.swing.home!==to?l.swing.home:null;
    l.swing={home,from:l.p,fromN:l.n,fromF:l.fwd,to,t:0,time,clear,bulge,energy:e,lean:cmd.lean||0.1,fast,pace:cmd.pace||cmd.own,room:room?.c,tilt:room?.lean}; l.state='swing'; l.contacts=[]; l.cmd=null; l.load=0; l.slip=0; l.smear=false;
    if (l.hand){ l.curls=[0.12,0.12,0.12,0.15]; }
    this.energy=Math.max(this.energy,e);
  }
  course(t){ return {go:smooth(0.1,0.93,t),lift:smooth(0,0.3,t)*(1-smooth(0.72,1,t))}; }
  plant(l,h){
    const auto=!!l.swing?.fast && !l.swing.kept; this.flesh.block[l.i]=0; Object.assign(l,{state:'planted',p:h.p,n:h.n,fwd:h.fwd,qual:h.qual,contacts:h.contacts.map(k=>({...k,f:[0,0,0]})),swing:null,slip:0,strain:0,clash:0,rest:this.t,smear:!!h.smear,mat:h.mat,offer:h.offer||null,auto,ease:0});
    l.heel=h.heel||0; if (l.hand){ l.curls=h.offer?[0.75,0.75,0.75,0.75]:[1,1,1,1]; } else { this.off=0; }
    this.events.push({kind:l.hand?'grab':'step',mat:h.mat,l});
  }
  free(l){ Object.assign(l,{state:'free',contacts:[],load:0,rest:this.t,swing:null,smear:false,offer:null}); if (l.hand){ l.curls=[0.55,0.62,0.68,0.72]; } }
  feet(){ return this.limbs.filter(l=>!l.hand && l.state==='planted'); }
  grips(){ return this.limbs.filter(l=>l.hand && l.state==='planted'); }
  spot(l){ return l.contacts.length?mul(l.contacts.reduce((a,k)=>add(a,k.p),[0,0,0]),1/l.contacts.length):l.p; }

  outside(q,skip){
    const pts=[...this.feet().filter(l=>l!==skip),...(this.rump?[this.rump]:[])].flatMap(l=>l.contacts.map(k=>[k.p[0],k.p[2]]));
    if (!pts.length){ return {d:9,dir:[0,0,0]}; }
    let w=pts.map(()=>1/pts.length),cx=0,cz=0; const x=q[0],z=q[2];
    for (let k=0;k<40;k++){
      cx=0; cz=0; pts.forEach((p,i)=>{ cx+=p[0]*w[i]; cz+=p[1]*w[i]; });
      let bi=0,bv=-1e9; pts.forEach((p,i)=>{ const v=(p[0]-cx)*(x-cx)+(p[1]-cz)*(z-cz); if (v>bv){ bv=v; bi=i; } });
      const ex=pts[bi][0]-cx,ez=pts[bi][1]-cz,ee=ex*ex+ez*ez;
      if (ee<1e-9 || bv<1e-6){ break; }
      const s=clamp(bv/ee,0,1); w=w.map((a,i)=>a*(1-s)+(i===bi?s:0));
    }
    return {d:Math.hypot(x-cx,z-cz),dir:[x-cx,0,z-cz]};
  }
  capture(){ return mad(this.c,flat(this.v),0.32*(1-0.3*this.crouch)); }
  get held(){ return this.grips().reduce((a,l)=>a+(l.offer?0:smooth(0.12,0.6,l.qual)),0); }
  get grip(){ return 1+0.4*this.crouch+0.8*Math.max(this.held,this.steady); }

  step(dt){
    this.t+=dt; this.energy*=Math.exp(-dt/0.5); this.jump=Math.max(0,this.jump-dt);
    if (this.hop>0){ this.hop-=dt; if (this.hop<=0){ this.hop=0; this.jump=0.4; this.crouch=0; } }
    if (this.shift){ this.shift.t+=dt/0.55; if (this.shift.t>=1 || !this.seat){ this.shift=null; } }
    const calm=this.t-this.lastFoot,aiming=this.limbs.some(l=>!l.hand&&(l.press!==null||l.cmd));
    if (calm>(aiming?0.9:0.38)){ this.cruise=mul(this.cruise,Math.exp(-dt/0.2)); }
    if (this.seat && !this.shift && !this.rump && this.t-this.lastReflex>1.5 && dist(this.pelvis,this.rest(this.seat))>0.45){ this.seat=null; }
    if (this.t-this.lookedAt>0.15){ this.lookedAt=this.t; this.level=this.flatHere()&&!(this.face&&this.grips().length); } if (this.tuck && !this.aligned() && !this.brink){ this.tuck=false; }
    this.sit(); this.leanOut(dt); this.commands(dt); this.stride(dt); this.swings(dt); this.reflexes(dt);
    this.forces(this.goal(),dt); this.move(dt); this.letGo(dt); this.turn(dt);
    this.gate(dt);
    const eye=this.eyeGoal(); this.eye=add(eye,limit(mul(sub(mad(this.eye,this.v,dt),eye),Math.exp(-dt*15)),0.02));
  }
  leaving(l){ const e=this.level&&!l.auto&&l.mat==='bark'?this.post:null; if (e){ return this.limbs.slice(2).some(o=>len(flat(sub(o.swing?.to?.p||o.p,e.c)))>e.r+0.85); } return this.level && (l.auto || this.lastPress>l.rest+0.1); }
  get post(){
    if (this.postAt===this.t){ return this.trunk; } this.postAt=this.t; this.trunk=null; if (this.rump || this.seat || !this.feet().length || this.feet().some(l=>l.n[1]<0.8)){ return null; }
    for (const l of this.grips()){
      const e=l.mat==='bark'?this.stem(l):null; if (e){ return this.trunk={...e,yaw:yawOf(norm(flat(sub(e.c,this.pelvis))))}; }
    }
    return null;
  }
  stem(k){
    let c=null,r=0,best=0.05; for (const [a,b,r1,r2] of this.soup.poles){ const h=b[1]-a[1],t=(k.p[1]-a[1])/h; if (h<0.9*dist(a,b) || t<0 || t>1){ continue; } const q=lerp(a,b,t),s=mix(r1,r2,t),off=Math.abs(dist(q,k.p)-s); if (off<best){ best=off; c=q; r=s; } }
    if (!c){ return null; }
    return [-0.35,0.35].every(y=>{ const w=this.soup.nearest(add(c,[0,y,0]),r+0.12); return w && w.mat==='bark' && Math.abs(w.n[1])<0.6; })?{c,r}:null;
  }
  clutch(l,h){
    const s=this.shoulder(l),e=h?.mat==='bark' && this.level && len(flat(sub(h.p,s)))<0.45?this.stem(h):null; if (!e){ return h; }
    const out=norm(flat(sub(s,e.c))),to=mad(mul(out,Math.cos(1)),right(yawOf(mul(out,-1))),Math.sin(1)*l.side),k=this.handhold(add(mad(e.c,to,e.r),[0,clamp(h.p[1],s[1]-0.35,s[1])-e.c[1],0]),s,l,0.4); return k?.mat==='bark'?k:h;
  }
  around(start,q,back,l){
    const e=this.post,s=wrap(this.view.yaw-e.yaw),d=flat(sub(start,e.c)),far=len(d),out=norm(d),left=mul(right(yawOf(mul(out,-1))),-1),k=(back?-1:1)*len(flat(sub(q,start))),away=-Math.cos(s)*k,turn=clamp(1.5*Math.sin(s),-1,1)*k/Math.max(0.3,far),most=clamp(turn,-0.9,0.9);
    const ideal=e.r+0.42-l.side*0.1*Math.sin(clamp(s,-1.2,1.2)),to=away>0.05&&Math.abs(s)>1.7?far+away:mix(far,ideal,Math.min(1,Math.abs(k)*3));
    const p=mad(e.c,add(mul(out,Math.cos(most)),mul(left,Math.sin(most))),to); return [p[0],q[1],p[2]];
  }
  relay(o){
    if (o.state!=='free' || o.press!==null || o.cmd || this.t-o.rest<0.4){ return; }
    const e=this.post,s=this.shoulder(o),to=norm(flat(sub(s,e.c))),h=this.handhold(add(mad(e.c,to,e.r),[0,s[1]-0.05-e.c[1],0]),s,o,0.4); if (h?.mat==='bark' && this.awkward(o,h.p)<0.1){ this.begin(o,{hold:h,energy:0.8},true); o.swing.kept=true; } else { o.rest=this.t; }
  }
  slide(l,dt){
    const e=this.post; if (!e || l.mat!=='bark' || l.offer || len(sub(flat(l.p),flat(e.c)))>e.r+0.1){ return; }
    const s=this.shoulder(l),out=norm(flat(sub(s,e.c))),x=right(yawOf(mul(out,-1))),d=flat(sub(l.p,e.c)),off=wrap(Math.atan2(dot(d,x),dot(d,out))-l.side); const high=s[1]-0.05-l.p[1],rise=high-clamp(high,-0.2,0.2); if (Math.abs(off)<(l.sliding?0.08:0.4) && !rise){ l.sliding=false; return; } l.sliding=true;
    const a=Math.atan2(dot(d,x),dot(d,out))-clamp(off,-4*dt,4*dt),to=add(mul(out,Math.cos(a)),mul(x,Math.sin(a))),h=add(mad(e.c,to,e.r+0.12),[0,l.p[1]+clamp(rise,-0.6*dt,0.6*dt)-e.c[1],0]),w=this.soup.ray(h,mul(to,-1),0.2); if (!w || w.mat!=='bark'){ return; }
    const q=mad(mad(h,to,-w.d),w.n,0.006),v=sub(q,l.p); l.p=q; l.n=w.n; l.fwd=norm(onPlane(l.fwd,w.n)); for (const k of l.contacts){ k.p=add(k.p,v); k.n=w.n; }
  }
  flatHere(){
    const y=this.pelvis[1]-(this.rump?size.butt:size.stand*(1-0.4*this.crouch)); let good=0;
    for (let k=0;k<8;k++){ const a=k*Math.PI/4,h=this.soup.supports(this.c[0]+Math.cos(a)*0.55,this.c[2]+Math.sin(a)*0.55).find(h=>Math.abs(h.y-y)<0.35 && h.n[1]>0.8); if (h){ good++; } }
    return good>4;
  }
  sit(){
    const p=this.pelvis,r=right(this.yaw),s=this.jump||this.shift&&this.shift.t<0.75||!(this.rump||this.seat||this.crouch>0.9||!this.feet().length)?null:this.soup.nearest(p,size.butt+0.03);
    if (!s || s.n[1]<0.45){ this.rump=null; return; }
    const old=this.rump?.contacts,at=mad(p,s.n,-s.d);
    this.rump={i:4,n:s.n,contacts:[-0.09,0.09].map((k,i)=>({p:mad(at,r,k),n:s.n,mu:friction[s.mat],adh:0,f:old?old[i].f:[0,0,0]})),qual:1};
  }
  commands(dt){
    for (const l of this.limbs){
      if (!l.cmd){ continue; }
      const o=this.other(l); l.cmd.wait+=dt;
      if (!l.hand && l.swing && !l.swing.carry && this.glide>0.3){ l.cmd=null; continue; }
      if (!l.hand && (o.state==='swing' || o.state==='free' && l.state==='planted' && !this.level && l.cmd.wait<1.2)){ continue; }
      const held=this.grips().filter(h=>h!==l).length,rest=l.hand||l.state!=='planted'?0:this.outside(this.capture(),l).d;
      if (l.hand || l.state!=='planted' || rest<0.05+0.09*held || l.cmd.wait>mix(0.5,0.04,l.cmd.energy)){ this.begin(l,l.cmd); }
    }
  }
  gentle(){ return !this.grips().length && this.feet().every(l=>!l.smear && l.n[1]>0.8); }
  floors(p){ const all=[[0,0],[0.05,0.03],[-0.03,0.05]].flatMap(([a,b])=>this.soup.supports(p[0]+a,p[2]+b)); return all.filter(s=>!all.some(t=>t.y>s.y+0.1 && t.y<s.y+1.2)); }
  under(p,y){ return this.floors(p).find(h=>Math.abs(h.y-y)<0.6)?.y; }
  stride(dt){
    const v=flat(this.v),pace=len(v),f=norm(v),feet=this.feet(),legs=this.limbs.slice(2),up=legs.find(l=>l.swing?.carry),p=this.pelvis,behind=l=>dot(sub(p,l.p),f);
    const want=!this.gentle()||this.rump||this.seat||this.jump||!feet.length&&!up||dot(f,forward(this.yaw))<0.5?0:smooth(0.25,0.6,len(this.cruise))*smooth(0.25,0.6,pace);
    this.glide=want>this.glide?Math.min(want,this.glide+dt*5):Math.max(want,this.glide-dt*5);
    if (up){ this.carry(up,feet[0],pace,f,behind,dt); return; }
    const air=legs.find(l=>l.swing?.pace && l.swing.t<0.95); if (air && this.glide>0.3){ this.meet(air,feet[0],pace,f,behind); }
    const limp=legs.find(l=>l.state==='free'); if (limp && this.glide>0.4 && feet.length){ this.lift(limp,Math.max(0,behind(limp)),pace); return; }
    if (this.glide<0.4 || feet.length<2){ return; }
    const l=behind(feet[0])>behind(feet[1])?feet[0]:feet[1],o=this.other(l);
    if (l.cmd || behind(l)<0.24 || behind(o)>0.2 || this.t-o.rest<0.05){ return; }
    this.lift(l,behind(l),pace);
  }
  lift(l,back,pace){
    l.swing={from:l.p,fromN:l.n,fromF:l.fwd,to:{p:l.p,n:up0,fwd:forward(this.yaw),contacts:[],qual:0,none:true},t:0,time:0.42-0.05*pace,back,clear:0,bulge:[0,0,0],energy:0,lean:0,carry:true}; l.state='swing'; l.contacts=[]; l.load=0; l.slip=0; l.smear=false;
  }
  meet(l,o,pace,f,behind){
    const s=l.swing,left=(1-s.t)*s.time,soon=o?Math.max(0.06,this.spare(o,f)):0.06; if (left>soon){ s.time=soon/(1-s.t); }
    const x=-behind(s.to)-pace*Math.min(left,soon),least=0.1+0.09*pace; if (x>least || s.to.none){ return; }
    const q=mad(s.to.p,f,least+0.08-x),y=this.under(q,s.to.p[1]),h=y===undefined?null:this.foothold([q[0],y,q[2]],s.to.yaw??this.yaw,0.08,this.tangled(l),l); if (h && !h.smear && h.qual>0.3){ s.to=h; }
  }
  reach(x){ return legMax-0.012+0.13*smooth(0.05,0.4,x); }
  spare(l,f){
    const a=this.ankle(l),d=sub(this.hip(l),a),v=add(flat(this.v),[0,Math.max(0,this.climb),0]);
    for (let t=0;t<0.6;t+=0.02){ const q=mad(d,v,t); if (len(q)>this.reach(dot(q,f))){ return t; } }
    return 0.6;
  }
  carry(l,o,pace,f,behind,dt){
    const s=l.swing,p=this.pelvis; s.t=Math.min(1,s.t+dt/s.time); if (l.cmd){ return; }
    const k=smooth(0,1,s.t),q=mad(mad(p,f,mix(-s.back,0.16+0.1*pace,k)),right(this.yaw),l.side*size.hipSide),g=this.under(q,(o||l).p[1])??(o||l).p[1]; q[1]=Math.max(g,mix(s.from[1],g,k))+0.02+0.11*Math.sin(Math.PI*Math.min(0.85,s.t)); s.to.p=q;
    l.n=norm(lerp(s.fromN,mad(up0,f,0.35*Math.sin(Math.PI*s.t)),Math.min(1,s.t*3))); l.fwd=norm(onPlane(lerp(s.fromF,forward(this.yaw),k),l.n)); l.p=this.toward(l,this.inReach(l,q).p,dt);
    if (o && this.spare(o,f)>0.2 && this.glide>0.3){ return; }
    if (l.press!==null){ const h=this.ghost(l).hold; this.events.push({kind:'early',l}); this.release(l.i); if (h && h.qual>0.3 && dot(sub(h.p,p),f)>0.05){ return; } }
    const x=mad(mad(p,f,0.12+0.24*pace),right(this.yaw),l.side*size.hipSide),y=this.under(x,(o||l).p[1]),h=y===undefined?null:this.foothold([x[0],y,x[2]],this.yaw,0.12,this.tangled(l),l);
    if (h){ l.cmd={hold:h,q:h.p,energy:0.8,wait:0,lean:0.1,own:true}; } else { this.free(l); }
  }
  toward(l,p,dt){ return add(l.p,limit(sub(p,l.p),(6+len(this.v))*dt)); }
  inReach(l,p){
    const from=this.root(l); if (!l.hand && !l.swing?.room){ p=[p[0],Math.min(p[1],Math.max(from[1]-0.42,l.p[1]-0.02)),p[2]]; }
    const j=l.hand?p:this.ankle({p,n:up,fwd:l.fwd}),r=sub(j,from),far=len(r)-(l.hand?armMax:legMax),near=l.hand?0:Math.max(0,legMin-len(r));
    return {p:far>0?mad(p,norm(r),-far):near?mad(p,norm(add(norm(r),add(mul(forward(this.yaw),0.6),mul(up,-0.6)))),near):p,far};
  }
  swings(dt){
    for (const l of this.limbs){
      const s=l.swing;
      if (!s){ continue; }
      if (s.carry){ continue; }
      s.t+=dt/s.time; const k=Math.min(1,s.t),c=l.hand?{go:smooth(0,1,k),lift:4*k*(1-k)}:this.course(k);
      const lift=l.hand?mul(norm(add(s.to.n,mul(this.look(),-0.4))),s.clear*c.lift):add([0,s.clear*c.lift,0],mul(s.bulge,Math.sin(Math.PI*k)));
      if (!l.hand && !s.to.none && !this.level && !s.room){ s.to.heel=mix(s.to.heel||0,this.arch(l,s.to,this.hip(l)),0.2); }
      const end=this.tilt({...s.to,hand:l.hand}),near=dist(l.p,end.p)<0.02; l.n=norm(lerp(s.fromN,end.n,c.go)); l.fwd=norm(onPlane(lerp(s.fromF,end.fwd,c.go),l.n));
      const {p,far}=this.inReach(l,add(lerp(s.from,end.p,c.go),lift)); l.p=this.toward(l,p,dt);
      if (s.t<1){ continue; }
      if (s.to.none){ this.airborne(l,s); continue; }
      if (far<0.02 && near && (l.hand || this.tangled(l)(s.to)<9)){ this.plant(l,s.to); if (s.energy>0.6 && s.to.qual<0.3 && !l.hand){ l.slip=0.5; } continue; }
      if (s.room && (s.t-1)*s.time>0.15 && dist(l.p,s.to.p)<0.12){ const q=this.soleAt(l.p[0],l.p[2],this.facing(l),l.p[1]); if (q && q.qual>0.3 && Math.abs(q.p[1]-l.p[1])<0.06){ this.plant(l,q); continue; } }
      if ((s.t-1)*s.time<(s.room?1.6:0.45)){ continue; }
      const h=l.hand?this.handhold(l.p,this.shoulder(l),l):this.foothold(l.p,yawOf(flat(l.fwd)),0.12,this.tangled(l),l);
      if (h && dist(h.p,l.p)<0.1){ this.plant(l,h); } else if (s.home && !this.level){ this.begin(l,{hold:s.home,energy:1},true); } else { this.free(l); }
    }
  }
  airborne(l,s){
    const h=l.hand?this.handhold(l.p,this.shoulder(l),l):this.foothold(l.p,this.yaw,0.12,this.tangled(l),l);
    if (h && dist(h.p,l.p)<(l.hand?0.12:0.1)){ this.plant(l,h); return; }
    if (l.hand && this.level){ this.poise=this.t; } if (l.hand || (s.t-1)*s.time>0.15){ this.free(l); }
  }
  arch(l,s,hip){
    let heel=0; for (let k=0;k<3;k++){ const t=this.tilt({...s,hand:false,heel}),b=mad(mad(t.p,t.n,0.095),t.fwd,-0.045),d=norm(sub(this.fold(l,hip,b,this.yaw,t.fwd)(0.2),b)); heel=clamp(heel+Math.atan2(dot(d,t.fwd),dot(d,t.n))-0.55,0,1.1); } return heel;
  }
  rung(l){
    if (this.t-l.sought<0.2){ return l.rung; } l.sought=this.t; const hip=this.hip(l),out=this.brink.out,x=mul(cross(up,out),-l.side),o=this.other(l),all=[],yaw=yawOf(mul(out,-1)),wall=add(hip,mul(out,-dot(sub(hip,this.brink.wall),out)));
    for (const z of [-0.07,-0.02,0.04,-0.2]){ for (const a of [0.1,0.2,0.3,0.4,0.5,0]){ for (const y of [-0.3,-0.42,-0.54,-0.66]){ const q=add(mad(mad(wall,x,a),out,-z),[0,y,0]),s=this.soleAt(q[0],q[2],this.tread(l,yaw),q[1]); if (s && s.qual>0.25 && Math.abs(s.p[1]-q[1])<0.07 && s.p[1]>l.p[1]+0.12 && (o.state!=='planted' || dist(o.p,s.p)>0.16) && !all.some(k=>dist(k.s.p,s.p)<0.08)){ all.push({s,v:s.qual-Math.abs(s.p[1]-hip[1]+0.46)-0.5*Math.abs(a-0.25)}); } } } }
    l.rung=null; for (const {s} of all.sort((a,b)=>b.v-a.v).slice(0,5)){ const r=this.flesh.room(l,this.turns(l,s)); if (r){ l.rung=r.hold; break; } } return l.rung;
  }
  footing(l){
    const F=this.flesh,hip=this.hip(l),f=forward(this.yaw),r=mul(right(this.yaw),l.side),others=F.now.map((o,i)=>i===l.i?null:o),bad=l.swing&&!l.swing.to.none?l.swing.to.p:null,all=[];
    for (const z of [0.02,0.16,0.3,0.44]){ for (const x of this.face?[0.02,0.16,-0.08,0.3,0.44]:[0.02,0.16,-0.08]){ for (const y of [-0.88,-0.66,-0.44,-0.2]){ const q=add(mad(mad(hip,r,x),f,z),[0,y,0]),s=this.soleAt(q[0],q[2],this.holding?this.tread(l,this.yaw):this.yaw+l.side*-0.1,q[1]); if (s && s.qual>0.25 && Math.abs(s.p[1]-q[1])<0.14 && (!bad || dist(bad,s.p)>0.05)){ all.push({s,v:s.qual-0.8*Math.abs(s.p[1]-hip[1]+0.72)-0.4*Math.abs(x)}); } } } }
    for (const {s} of all.sort((a,b)=>b.v-a.v).slice(0,12)){ s.heel=this.arch(l,s,hip); let e=null; for (const heel of [s.heel,0.35,0.8]){ s.heel=heel; e=F.end(l,this.tilt({...s,hand:false}),[]); if (e){ break; } } if (e && [0,0.4,0.8,-0.3].some(t=>F.probe(l,e,t,F.trunk,others,1e-6,0))){ return s; } }
    return null;
  }
  kneel(){
    if (this.seat || this.feet().length || this.v[1]<-1.5 || !this.limbs.slice(2).some(l=>this.flesh.block[l.i]>0.1)){ return; }
    const s=this.soup.supports(this.pelvis[0],this.pelvis[2]).filter(s=>s.y<this.pelvis[1]).at(-1); if (s && s.n[1]>0.8 && this.pelvis[1]-s.y<0.72){ this.rump=null; this.v=[this.v[0]*0.9,Math.max(this.v[1],0.8),this.v[2]*0.9]; }
  }
  reflexes(dt){
    this.kneel();
    const sure=this.limbs.some(l=>l.swing?.room && (l.swing.t-1)*l.swing.time<1.5) && (this.feet().length || this.grips().length);
    if ((!this.level && !this.rump || !this.feet().length) && !sure && !this.seat && this.v[1]>-1){ for (const l of this.limbs.slice(2)){ if (l.state!=='planted' && (l.press===null || !this.feet().length) && this.flesh.block[l.i]>0.15 && this.t>(l.retry||0)){ l.retry=this.t+0.35; const h=this.footing(l); if (h){ this.begin(l,{hold:h,energy:1},true); return; } } } }
    const b=this.balance=this.outside(this.capture()),fall=norm(b.dir),held=this.grips().filter(h=>h.qual>0.6||h.qual>0.1&&this.face).reduce((a,h)=>a+1+1.4*smooth(0,0.7,-dot(fall,norm(flat(sub(h.p,this.c))))),0);
    this.off=b.d>0.07+0.25*held+(this.t-this.poise<0.6?0.12:0)?this.off+dt:0;
    if (this.t-this.lastReflex<0.12){ return; }
    const act=(l,hold)=>{ this.lastReflex=this.t; this.begin(l,{hold,energy:1},true); this.events.push({kind:'reflex',l}); return true; };
    const feet=this.limbs.slice(2);
    if (this.v[1]<-0.8 && !this.rump && !this.jump && !this.level){
      for (const l of this.limbs.slice(0,2)){
        if (l.state!=='free' || l.cmd){ continue; }
        const s=this.shoulder(l),f=forward(this.yaw);
        for (const q of [mad(s,f,0.4),mad(mad(s,f,0.35),up,-0.35),mad(s,right(this.yaw),l.side*0.45)]){ const h=this.handhold(q,s,l); if (h && h.qual>0.3 && this.awkward(l,h.p)<0.05 && dist(h.p,s)<armMax+0.1 && act(l,h)){ return; } }
      }
    }
    for (const l of feet){
      if (l.state!=='free' || l.cmd || this.t-l.rest<0.15 || this.v[1]>0.4 || this.rump&&(this.crouch>0.5||this.t-l.rest<0.5)){ continue; }
      const hip=this.hip(l),q=add(mad(hip,up,-size.stand-0.02),mul(flat(this.v),0.12)),floor=this.soup.supports(q[0],q[2]).filter(s=>s.y<hip[1]+0.05).at(-1);
      if (floor && floor.y>q[1]){ const low=clamp(1-(hip[1]-floor.y)/0.75,0,1); q[0]+=forward(this.yaw)[0]*0.42*low; q[2]+=forward(this.yaw)[2]*0.42*low; q[1]=floor.y; }
      if (this.t<(l.again||0)){ continue; } l.again=this.t+0.05; const h=this.foothold(q,this.holding?this.tread(l,this.yaw):this.yaw,0.22,this.tangled(l),l);
      if (h && !h.smear && h.qual>0.3 && dist(this.ankle(h),hip)>0.2 && dist(this.ankle(h),this.hip(l))<legMax+0.05 && act(l,h)){ return; }
    }
    if (sure || this.follow(feet,act)){ return; }
    if (this.glide>0.3 && b.d<0.7){ return; }
    const busy=feet.some(l=>l.press!==null||l.cmd);
    if (this.off<(busy?0.2:0.18) && b.d<0.42+0.25*held || !this.off || this.seat || feet.some(l=>l.state==='swing') || this.t-this.lastReflex<0.22 || !this.feet().length){ return; }
    const mine=feet.find(l=>l.press!==null&&l.state==='planted'&&!this.both(l));
    if (mine){
      const x=this.capture(),o=this.other(mine),good=h=>h && h.qual>0.35 && dist(h.p,mine.p)>0.12 && dist(flat(h.p),flat(x))<b.d+0.2; let h=this.ghost(mine).hold;
      if (!good(h)){ h=this.foothold(mad(mad([x[0],o.p[1],x[2]],norm(b.dir),0.12),right(this.yaw),mine.side*0.08),o.state==='planted'?this.facing(o):this.yaw,0.15,this.tangled(mine),mine); }
      if (good(h)){ this.lastReflex=this.t; this.events.push({kind:'early',l:mine}); this.release(mine.i); mine.cmd={...mine.cmd,hold:h,energy:1}; return; }
    }
    const x=this.capture(),dir=norm(b.dir),side=right(this.yaw);
    const order=feet.filter(l=>l.press===null).sort((a,c)=>dot(sub(a.p,c.p),dir));
    for (const l of order){
      const o=this.other(l),y=o.state==='planted'?o.p[1]:l.p[1],base=o.state==='planted'?this.facing(o):this.yaw,yaw=this.holding?this.tread(l,base):base; let best=null;
      for (const [along,across] of [[0.16,0.09],[0.05,0.05],[0.28,0.1],[-0.1,0],[0.05,0.25],[0.05,-0.15]]){
        const q=mad(mad([x[0],y,x[2]],dir,along),side,l.side*across),a=this.apart(l,q,yaw),h=this.foothold(mad(q,a.push,a.lack),yaw,0.15,this.tangled(l),l);
        if (!h || h.smear || h.qual<0.35 || h.p[1]-y>0.42 || y-h.p[1]>0.6 || dist(this.ankle(h),this.hip(l))<legMin-0.04 || dist(flat(h.p),flat(o.p))>1.15 || this.apart(l,h.p,yaw).lack>0.05){ continue; }
        const left=dist(flat(h.p),flat(x))+0.2*Math.abs(h.p[1]-y);
        if (left<b.d+0.2 && (!best || left<best.left)){ best={h,left}; }
      }
      if (best && act(l,best.h)){ return; }
    }
    if (this.level || this.t-this.rising<1.5){ return; }
    for (const l of this.limbs.slice(0,2)){
      if (l.state!=='free' || l.press!==null || l.cmd){ continue; }
      const s=this.shoulder(l);
      for (const q of [mad(s,forward(this.yaw),0.45),mad(s,side,l.side*0.45),mad(s,dir,0.4),mad(mad(s,forward(this.yaw),0.35),up,-0.35)]){
        const h=this.handhold(q,s,l); if (h && this.awkward(l,h.p)<0.05 && dist(h.p,s)<armMax && act(l,h)){ return; }
      }
    }
  }
  follow(feet,act){
    if ((this.tucked || this.hoist) && !this.level && this.t-this.lastReflex>0.3 && !feet.some(l=>l.press!==null || l.cmd || l.state==='swing')){
      const l=feet.filter(l=>l.state==='planted' && dist(this.ankle(l),this.hip(l))>legMax-0.08).sort((a,b)=>a.p[1]-b.p[1])[0],h=l&&this.footing(l); if (h && h.p[1]>l.p[1]+0.12){ return act(l,h); } if (l && this.brink?.rise>0.1){ this.free(l); }
    }
    if (!this.grips().some(l=>!l.auto&&!l.offer) || this.t-this.lastHand>2.5 || this.lastHand-this.lastPress<1.2 || this.t-this.lastHand<0.35 || this.t-this.lastReflex<0.45 || this.rump || this.seat || feet.some(l=>l.press!==null || l.cmd || l.state!=='planted')){ return false; }
    const wall=this.hugging()?norm(flat(this.grips().reduce((a,l)=>add(a,l.n),[0,0,0]))):null,want=l=>{ const h=mad(mad(this.pelvis,this.pull(this.pelvis),0.6),right(this.heading),l.side*(wall?0.15:size.hipSide)),low=mad(h,up,wall&&!this.level?-0.7:-0.9); return wall?mad(low,wall,-0.15):low; },yaw=l=>this.holding?this.tread(l,this.facing(this.other(l))):this.facing(this.other(l)),off=l=>this.holding && !l.smear?Math.max(0,Math.abs(wrap(this.facing(l)-yaw(l)))-0.6):0,lag=l=>{ const d=sub(l.p,want(l)); return len(flat(d))+Math.max(0,-d[1]-0.12)+0.5*off(l); };
    const l=feet.filter(l=>l.led!==this.lastHand && lag(l)>=0.3).sort((a,b)=>lag(b)-lag(a))[0]; if (!l){ return false; }
    const o=this.other(l),turn=off(l)>0.2,h=this.foothold(turn&&dist(l.p,want(l))<0.3?l.p:want(l),yaw(l),0.2,this.tangled(l),l); if (!h || h.qual<0.28 || h.qual<l.qual-0.45 || !turn && dist(h.p,want(l))>lag(l)-0.15 || turn && Math.abs(wrap(this.facing(h)-yaw(l)))>Math.abs(wrap(this.facing(l)-yaw(l)))-0.2 || dist(this.ankle(h),this.hip(l))<legMin){ return false; }
    l.led=this.lastHand; return act(l,h);
  }
  goal(){
    const feet=this.feet(),hands=this.grips(),legs=this.limbs.slice(2),sw=legs.find(l=>l.state==='swing'&&!l.swing.to.none),pend=legs.find(l=>l.cmd&&l.state==='planted'),soon=legs.find(l=>l.press!==null&&l.state==='planted'&&!this.both(l));
    const plan=legs.find(l=>this.both(l)),want=plan?this.hips(this.t-plan.press):null,off=this.offset;
    if (this.tucked || this.hoist){ this.seat=null; return this.ease(sw?.swing.room||this.perch().c); }
    if (this.seat && this.shift){ const k=smooth(0.1,0.8,this.shift.t); return add(mad(lerp(this.shift.from,this.rest(this.seat),k),up,0.35*k*(1-k)),off); }
    if (this.seat){ return this.ease(add(mad(this.rest(this.seat),up,-0.012),off)); }
    if (this.glide>0.02){ const walk=this.roll(feet,sw); if (this.glide>0.98){ return this.ease(walk); } this.walk=walk; }
    if (sw?.swing.room){ return this.ease(sw.swing.room); } if (this.anchor){ return this.ease(this.anchor); }
    let base; const run=smooth(0.6,1.5,len(flat(this.v)));
    if (feet.length===2){
      const [a,b]=feet[0].rest<feet[1].rest?feet:[feet[1],feet[0]];
      base=lerp(this.spot(a),this.spot(b),0.55+0.1*this.energy);
      if (pend){ base=this.spot(this.other(pend)); } else if (soon){ base=lerp(base,this.spot(this.other(soon)),0.45); }
      else if (Math.abs(a.p[1]-b.p[1])>0.22){ base=lerp(base,this.spot(b.p[1]>a.p[1]?b:a),0.45); }
    } else if (feet.length===1){
      base=this.spot(feet[0]); if (sw){ base=lerp(base,sw.swing.to.p,mix(0.12,0.5+0.4*run,clamp(sw.swing.t,0,1))*(0.6+0.4*Math.max(run,sw.swing.energy))); }
    } else if (hands.length){ const m=mul(hands.reduce((a,l)=>add(a,l.p),[0,0,0]),1/hands.length),n=norm(flat(hands.reduce((a,l)=>add(a,l.n),[0,0,0]))); base=mad(m,n,0.25); }
    else { return null; }
    base=add(base,this.pull(base)); const p=mad(base,flat(this.cruise),0.16); let y=Infinity;
    const fit=(f,slack)=>{ const a=this.ankle(f),d=Math.hypot(a[0]-p[0],a[2]-p[2]),r=legMax-0.035+slack; y=Math.min(y,a[1]+Math.sqrt(Math.max(0.05,r*r-Math.max(0,d-0.05)**2))); };
    const top=feet.length?Math.max(...feet.map(l=>l.p[1])):0;
    for (const l of feet){ fit(l,l.p[1]<top-0.05||feet.length===2&&l.rest<this.other(l).rest?0.05:0); }
    if (sw && sw.swing.t>0.25){ fit(sw.swing.to,0.03); }
    if (feet.length){ y=Math.max(y,top+0.5); const k=want&&want.k>this.crouch?mix(this.crouch,want.k,0.25):this.crouch; y=mix(y,Math.min(y,top+mix(0.64,0.3,smooth(0.7,1,k))),Math.min(1,k/0.7)); }
    else { y=Math.max(...hands.map(l=>l.p[1]))-mix(0.62,0.95,this.crouch); }
    let c=add([p[0],y,p[2]],[off[0],size.centre,off[2]]); c=mad(c,flat(off),-1);
    if (this.rump){ const away=dist(flat(this.c),flat(c)); c[1]=mix(c[1],Math.min(c[1],this.c[1]+0.05),smooth(0.1,0.24,away)); }
    c=add(mad(c,this.away,0.6),this.dodge);
    const bad=feet.reduce((a,l)=>a+l.qual*(l.smear?0.3:1),0)<0.7,keep=(at,l,slack)=>{ const s=add(this.shoulder(l),sub(c,this.c)),r=sub(s,at),far=len(r)-armMax+0.03; if (far>0){ c=mad(c,norm(r),-Math.min(far,slack)); } };
    for (let k=0;k<3;k++){ for (const l of hands){ if (!l.offer && !this.leaving(l)){ keep(l.p,l,bad?9:0.3); } } }
    for (const l of this.limbs.slice(0,2)){ if (l.swing && !l.swing.to.none && !l.swing.fast){ keep(l.swing.to.p,l,l.swing.lean); } }
    if (!this.level && !this.rump && !this.tucked){ const q=sub(c,off),s=this.soup.nearest(mad(q,up,-0.05),0.44); if (s && s.n[1]<0.8){ const out=norm(add(s.n,[0,0.15,0])); c=mad(c,out,(0.44-s.d)*smooth(0.8,0.6,s.n[1])); } }
    if (!this.level){ for (const l of feet){ const r=sub(add(this.hip(l),sub(c,this.c)),this.ankle(l)),far=len(r)-legMax-0.02; if (far>0){ c=mad(c,norm(r),-far); } } }
    return this.ease(this.glide>0.02?lerp(c,this.walk,this.glide):c);
  }
  roll(feet,sw){
    const v=flat(this.v),f=norm(v),r=right(yawOf(f)),p=this.pelvis,o=feet.length>1?feet.reduce((a,b)=>a.rest>b.rest?a:b):feet[0],y0=o?o.p[1]:p[1]-size.stand,hs=[-0.25,0,0.25,0.5].map(k=>this.under(mad(p,f,k),y0+k*0)).filter(y=>y!==undefined); let tall=false,y=(hs.length?hs.reduce((a,b)=>a+b,0)/hs.length:y0)+size.stand-0.01;
    if (o){ const a=this.ankle(o),d=sub(p,a),x=dot(d,f),reach=this.reach(x),top=a[1]+Math.sqrt(Math.max(0.3,reach*reach-x*x)); tall=top<y; y=Math.min(y,top); }
    if (sw && !sw.swing.carry){ const a=this.ankle(sw.swing.to),x=Math.min(0.36,Math.abs(dot(sub(p,a),f))),low=a[1]+Math.sqrt(legMax*legMax-x*x); if (low<y){ y=mix(y,low,smooth(0,0.6,sw.swing.t)); } }
    const rise=!tall&&hs.length>3?clamp((hs[3]+hs[2]-hs[1]-hs[0])/1,-0.7,0.7)*len(v):0; this.climb=mix(this.climb,rise,0.08);
    y=mix(y,Math.min(y,y0+0.64),Math.min(1,this.crouch/0.7)); const lat=o?dot(sub(this.spot(o),p),r)-o.side*0.07:0;
    return add([p[0]+r[0]*lat,y,p[2]+r[2]*lat],mul(up,dot(this.offset,up))).map((k,i)=>i===1?k:k+this.offset[i]);
  }
  ease(c){ return this.goalAt?lerp(this.glide>0.02?add(this.goalAt,mul([this.v[0],this.climb,this.v[2]],this.glide/120)):this.goalAt,c,0.1):c; }
  forces(goal,dt){
    const all=[...this.limbs.filter(l=>l.state==='planted'),...(this.rump?[this.rump]:[])],m=this.mass,feet=this.feet(); this.goalAt=goal;
    this.air=all.length?0:this.air+dt;
    if (!all.length || !goal){ this.error=[0,m*g,0]; this.v=mad(this.v,up,-g*dt); return; }
    const w=mix(5,7.5,this.energy),k=[w*w,60,w*w],e=sub(goal,this.c),z=1.7,wish=mul(flat(this.cruise),this.striding()?1:clamp(1-this.balance.d/0.08,0,1)),G=this.glide,a=[0,1,2].map(i=>k[i]*e[i]-z*Math.sqrt(k[i])*(this.v[i]-wish[i]));
    if (G>0){ for (const i of [0,2]){ a[i]=mix(a[i],14*e[i]+5*(this.cruise[i]-this.v[i]),G); } a[1]+=z*Math.sqrt(k[1])*this.climb*G; }
    let h=limit(flat(a),7),rise=clamp(a[1],-7,8); const run=norm(flat(this.v)),push=dot(h,run); if (len(flat(this.v))>1.5+0.3*this.energy && push>0){ h=mad(h,run,-push); }
    if (this.jump && feet.length){
      rise=15; const a=this.aim(); h=mul(sub(mul(forward(this.view.yaw),clamp(dist(flat(a.p),flat(this.c))/0.6,0,2)),flat(this.v)),8);
      if (feet.every(l=>dist(this.ankle(l),this.hip(l))>legMax-0.03) || this.jump<0.02){ this.jump=0; for (const l of feet){ this.free(l); } this.events.push({kind:'jump'}); return; }
    }
    const F=[m*h[0],m*(g+rise),m*h[2]],W=[0.4,1,0.4],tw=2.2,slack=(70+90*tune.forgiveness)*(1+0.5*this.crouch)*(this.seat||this.jump?2.2:1);
    const cs=all.flatMap(l=>l.contacts.map(c=>({c,r:sub(c.p,this.c),l})));
    let sum=[0,0,0],tau=[0,0,0]; const apply=(r,d)=>{ sum=add(sum,d); tau=add(tau,cross(r,d)); };
    for (const {c,r} of cs){ apply(r,c.f); }
    for (let n=0;n<14;n++){
      for (const {c,r,l} of cs){
        const eF=sub(F,sum),tl=len(tau),eT=tl>slack?mul(tau,-(tl-slack)/tl):[0,0,0],s=1/(1+tw*dot(r,r)+0.02);
        let f=add(mul(c.f,1-0.02*s),mul(add([W[0]*eF[0],W[1]*eF[1],W[2]*eF[2]],mul(cross(eT,r),tw)),s));
        const weak=l.hand||l.i===4?1:clamp((legMax+0.09-dist(this.ankle(l),this.hip(l)))/0.05,0,1),cap=(l.hand?520:850)*weak;
        const fn=clamp(dot(f,c.n),-c.adh,cap),ft=onPlane(f,c.n),max=c.mu*(l.hand?1:this.grip)*Math.max(0,fn)+c.adh;
        f=add(mul(c.n,fn),limit(ft,max)); if (l.hand){ f=limit(f,720); }
        c.full=len(ft)>max*0.98; apply(r,sub(f,c.f)); c.f=f;
      }
    }
    for (const l of all){ l.load=len(l.contacts.reduce((a,c)=>add(a,c.f),[0,0,0])); }
    this.error=sub(F,sum); this.torque=tau;
    const firm=feet.reduce((a,l)=>Math.max(a,l.smear?0:l.qual),this.rump?1:0),braking=dot(flat(this.error),flat(this.v))<0;
    const help=limit(flat(mul(this.error,1/m)),(braking?feet.length===2?4.2:3:this.rump?3:1.2)*firm*tune.forgiveness);
    this.v=mad(this.v,add(add(mul(sum,1/m),[0,-g,0]),help),dt);
    this.wobble=mix(this.wobble,clamp((this.balance.d-0.05)*4*(this.cruise[0]**2+this.cruise[2]**2>0.2?0.3:1)+Math.max(0,len(tau)-slack)/300,0,1),1-Math.exp(-dt*7));
  }
  spheres(){
    const at=this.flesh.at(),s=0.13+0.05*clamp(tune.pack/30,0,1);
    return [[at(0),size.butt],[at(0.2),0.125],[at(0.4),0.135],[at.neck(0.68),0.19],[at(this.seated?0.28:0.18,0,-0.16-s*0.5),s],[at(0.42,0,-0.16-s*0.5),s]];
  }
  move(dt){
    this.v=limit(this.v,16); this.c=mad(this.c,this.v,dt); this.touch=false;
    for (const {at:p} of this.people){
      const d=flat(sub(this.c,p)),l=len(d),n=norm(d); if (l>0.44 || Math.abs(this.c[1]-p[1]-1)>1){ continue; }
      this.c=mad(this.c,n,Math.min(0.44-l,0.01)); this.v=mad(this.v,n,Math.max(0,-dot(this.v,n)));
    }
    this.spheres().forEach(([p,r],i)=>{
      const h=this.pressed(p,r);
      if (!h){ return; }
      this.c=mad(this.c,h.n,Math.min(h.deep,0.12)*0.8);
      if (i>1){ this.lean=mad(this.lean,flat(h.n),Math.min(h.deep,0.05)*0.5); }
      const vn=dot(this.v,h.n);
      if (vn<0){
        this.worst=Math.max(this.worst,-vn); const vt=onPlane(this.v,h.n); this.v=mul(vt,1-Math.min(1,0.5*-vn/(len(vt)+1e-6)+dt*2));
      }
      if (h.n[1]>0.4){ this.touch=true; }
    });
  }
  letGo(dt){
    this.steady=Math.max(this.held,this.steady-dt*0.8);
    const F=this.flesh,stable=this.balance.d<0.06 && (this.rump || this.feet().some(l=>l.qual>0.5)),lack=this.error[1]/(this.mass*g);
    for (const l of this.limbs){
      if (l.state!=='planted'){ if (l.state==='free'){ this.dangle(l,dt); } continue; }
      if (l.hand){
        const far=dist(l.p,this.shoulder(l));
        l.strain=Math.max(0,l.strain+(l.contacts[0].full && lack>0.15?dt:-dt*2));
        if (l.offer){ l.p=mad(l.offer.p,up,0.03*Math.sin((this.t-l.rest)*15)); if (this.t-l.rest>0.9){ this.free(l); } continue; }
        const over=far-armMax,wrong=this.awkward(l,l.p)>0.3 || over>0.07 || F.block[l.i]>0.15; l.ease=(this.leaving(l)||l.auto&&this.rump)&&this.balance.d<0.06?l.ease+dt:0; if (l.ease>0.3 && !this.tucked && (l.auto || over>0.015)){ this.free(l); continue; } l.clash=wrong?l.clash+dt:Math.max(0,l.clash-2*dt);
        if (over>0 && !this.leaving(l) && l.contacts[0].adh>200){ const to=norm(sub(l.p,this.shoulder(l))); this.c=mad(this.c,to,Math.min(0.02,over)*0.3); this.v=mad(this.v,to,Math.max(0,-dot(this.v,to))*0.5); }
        if (over>0.3 || l.clash>4 || l.strain>2+tune.forgiveness){ this.free(l); continue; }
        if (l.clash>0.15 && !l.auto && this.post){ const o=this.limbs[1-l.i]; if (l.clash>0.5 && o.state==='planted' && o.mat==='bark' && o.clash<0.1){ this.free(l); continue; } this.relay(o); }
        if (l.clash>0.3 && (stable||this.limbs[1-l.i].state==='planted') && this.t-(l.moved||0)>0.7 && !this.limbs[1-l.i].swing){
          l.moved=this.t; const s=this.shoulder(l),q=lerp(l.p,add(s,mul(norm(add(sub(l.p,s),mul(right(this.yaw),l.side*0.15))),0.45)),0.6),h=this.handhold(q,s,l,0.25);
          if (h && h.qual>Math.min(0.3,l.qual-0.1) && this.awkward(l,h.p)<0.05){ const kept=!l.auto && !!this.post; this.begin(l,{hold:h,energy:1},true); l.swing.kept=kept; } else if (stable && l.clash>1){ this.free(l); }
        }
        continue;
      }
      const leg=sub(this.ankle(l),this.hip(l)),far=len(leg)-legMax,o=this.other(l),trailing=leg[1]>-0.36 && dot(leg,forward(this.yaw))<-0.35;
      if ((trailing || far>0.09) && this.glide>0.4 && this.other(l).state==='planted'){ this.lift(l,Math.max(0,-dot(leg,norm(flat(this.v)))),len(flat(this.v))); continue; }
      if (F.block[l.i]>0.25 && this.face && !this.level && !this.anchor && this.grips().length && !this.limbs.some(k=>k.swing)){ this.anchor=this.c; F.block[l.i]=0; }
      if (trailing || F.block[l.i]>(this.face && !this.level && this.grips().length?3:0.6) || far>0.14 || far>0.09 && o.state==='planted' || this.ankle(l)[1]>this.hip(l)[1]+(this.rump?0.22:-0.02)){ this.free(l); continue; }
      const steep=l.contacts.length && !l.smear?Math.max(0,Math.hypot(l.n[0],l.n[2])/l.n[1]-l.contacts[0].mu*this.grip):0,full=l.contacts.every(c=>c.full);
      if (steep>0 || l.smear && full && lack>0.2){ l.slip+=dt*(l.smear?3:g*steep*l.n[1]*3); } else { l.slip=Math.max(0,l.slip-dt*3); }
      if (l.slip>0.05){
        const q=mad(l.p,norm(onPlane([0,-1,0],l.n)),l.slip*dt),yaw=this.facing(l),h=l.smear?this.smear(q,yaw):this.soleAt(q[0],q[2],yaw,q[1]);
        if (!h || dist(h.p,l.p)>0.15){ if (l.slip>0.8){ this.free(l); } else { l.slip=0; } continue; }
        const slip=l.slip,rest=l.rest; this.plant(l,h); this.events.pop(); l.slip=slip; l.rest=rest; if (Math.random()<0.1){ this.events.push({kind:'slip',l}); }
      }
    }
  }
  dangle(l,dt){
    const o=this.limbs[2+(l.i^1)],f=forward(this.yaw),low=this.rump||this.crouch>0.42&&this.t-this.lastFoot>0.7;
    let goal;
    if (l.hand){
      const pace=clamp(len(flat(this.v))/1.4,0,1),ahead=clamp(dot(sub(o.p,this.other(o).p),f)/0.7,-1,1)*(0.1+0.42*pace)+0.1,out=0.045+0.3*smooth(0.45,1,this.wobble)+0.2*this.crouch,reach=0.575-0.07*pace*Math.max(0,ahead)-0.2*this.crouch;
      goal=add(mad(mad(this.shoulder(l),right(this.yaw),l.side*out),f,Math.sin(ahead)*reach+0.1*this.crouch),[0,-Math.cos(ahead)*reach,0]);
      const leg=this.limbs[2+l.i],w=this.rump?1:smooth(0.3,0.55,this.crouch)*smooth(0.5,1,this.t-this.lastFoot)*(this.striding()?0:1); if (w>0 && leg.m){ const t=norm(sub(leg.m,leg.a)); goal=lerp(goal,mad(mad(lerp(leg.a,leg.m,0.78),norm(onPlane(up,t)),0.115),right(this.yaw),l.side*0.02),w); }
    } else {
      const hip=this.hip(l),floor=this.soup.supports(hip[0]+f[0]*0.2,hip[2]+f[2]*0.2).filter(s=>s.y<hip[1]).at(-1),h=floor?Math.min(0.86,hip[1]-floor.y-0.01):0.86; goal=mad(mad(hip,up,-h),f,0.05+0.75*Math.sqrt(Math.max(0,0.74-h*h)));
    }
    const was=mad(l.p,this.v,dt),p=lerp(was,goal,1-Math.exp(-dt*(l.hand?11:12)));
    l.n=norm(lerp(l.n,l.hand?low?up:mul(right(this.yaw),l.side):up,1-Math.exp(-dt*8))); l.fwd=norm(onPlane(lerp(l.fwd,l.hand&&!low?sub(l.p,l.m):f,1-Math.exp(-dt*8)),l.n));
    l.p=this.toward(l,this.inReach(l,p).p,dt);
  }
  turn(dt){
    this.curl(dt);
    const stance=this.stance();
    this.view.yaw=stance+clamp(wrap(this.view.yaw-stance),-twist-neck,twist+neck); let goal=this.heading;
    const room=this.level&&!this.face?twist:toeOut; let lo=-room,hi=room; for (const l of this.feet()){ if (!l.smear){ const [a,b]=this.yawRange(l,wrap(this.facing(l)-stance)); lo=Math.max(lo,a); hi=Math.min(hi,b); } }
    goal=stance+(lo>hi?(lo+hi)/2:clamp(wrap(goal-stance),lo,hi));
    this.yaw=wrap(this.yaw+wrap(goal-this.yaw)*(1-Math.exp(-dt*6)));
    const f=forward(this.yaw),planted=this.rump||this.limbs.some(l=>l.state==='planted'),pull=limit(flat(this.error),500),fold=this.seated?0.05:0.55*this.crouch,slope=this.seated?flat((this.rump||this.seat).n):[0,0,0];
    const want=planted?add(mad(mul(slope,0.9),f,0.05+0.16*tune.pack/40+fold),add(add(add(mul(flat(this.cruise),0.1),this.bow()),mul(this.away,0.9)),add(mul(pull,0.0004),mul(this.cling||this.face?.n||up,(this.cling?0.2*smooth(0.1,0.4,this.grips().reduce((a,l)=>Math.max(a,l.p[1]),-99)-this.pelvis[1]):this.face?0.25*smooth(0.65,0.4,this.face.d):0)*smooth(0.5,1.2,-this.view.pitch))))):this.touch?mul(this.lean,0.6):mad(this.lean,flat(this.v),0.5);
    const to=this.limbs.find(l=>l.swing?.tilt)?.swing.tilt||(this.over()?mad(want,this.over(),clamp(4*Math.max(...this.grips().map(l=>dist(mad(mad(this.pelvis,up,size.shoulderUp),right(this.yaw),l.side*size.shoulder),l.p)-armMax+0.05)),0,0.9)):want);
    this.leanV=add(this.leanV,add(mul(sub(to,this.lean),(planted?55:6)*dt),mul(this.leanV,-(planted?11:2)*dt)));
    this.lean=limit(flat(mad(this.lean,this.leanV,dt)),1.6);
  }
  bow(){
    let w=[0,0,0]; for (const l of this.limbs.slice(0,2)){
      const p=l.offer?null:l.state==='planted'?l.p:l.swing&&!l.swing.fast&&!l.swing.to.none&&this.flesh.block[l.i]<0.1&&l.swing.t<1.4?l.swing.to.p:null; if (!p){ continue; }
      const v=sub(p,mad(mad(this.pelvis,up,size.shoulderUp),right(this.yaw),l.side*size.shoulder)),h=flat(v),more=clamp((len(v)-(l.state==='planted'&&len(this.away)>0.02?0.58:0.5))*2.2,0,1.2)*smooth(0.05,0.2,len(h)); if (more>len(w)){ w=mul(norm(h),more); }
    }
    const e=this.brink; if (this.hoist){ w=mul(e.out,-mix(0.3,mix(0.6,1.2,smooth(0.1,0.25,e.deep)),smooth(-0.2,0.05,e.rise))); } else if (this.tucked){ const d=flat(sub(lerp(this.limbs[0].p,this.limbs[1].p,0.5),this.pelvis)); w=mul(norm(d),clamp(len(d)*1.3-0.3,0,1.1)); }
    return w;
  }
  tilt(l){
    const a=l.heel||0; if (Math.abs(a)<0.001){ return {p:l.p,n:l.n,fwd:l.fwd}; }
    const pivot=l.hand?0.105:0.135,n=norm(add(mul(l.n,Math.cos(a)),mul(l.fwd,Math.sin(a)))),fwd=norm(sub(mul(l.fwd,Math.cos(a)),mul(l.n,Math.sin(a)))); return {p:mad(mad(mad(l.p,l.fwd,pivot),fwd,-pivot),l.n,l.hand?0:0.02*Math.sin(a)),n,fwd};
  }
  fold(l,a,b,yaw,toe){
    const f=forward(yaw),r=right(yaw),p=l.hand?size.upperArm:size.thigh,q=l.hand?size.foreArm+0.03:size.shin,d=clamp(dist(a,b),Math.abs(p-q)+0.02,p+q-0.002),axis=norm(sub(b,a)),x=(p*p-q*q+d*d)/(2*d),h=Math.sqrt(Math.max(0,p*p-x*x)),mid=mad(a,axis,x);
    const pole=l.hand?add(add(mul(up,-0.8),mul(r,l.side*0.7)),mul(f,-0.5)):add(add(mul(f,0.8),mul(r,l.side*0.18)),add(mul(flat(toe),0.9),mul(up,0.7))),e1=norm(onPlane(pole,axis)),e2=mul(cross(axis,e1),l.side);
    return t=>mad(mad(mid,e1,Math.cos(t)*h),e2,Math.sin(t)*h);
  }
  trouble(l,a,m,b){ const d=Math.max(0,this.flesh.world(9+l.i,boneCaps(l.hand,a,m,b)).deep-0.004); return d*d*2500+d*6; }
  gate(dt){
    if (!this.level && this.glide<0.4 && len(this.v)<1.5 && !this.jump){ for (const l of this.feet()){ const r=sub(this.hip(l),this.ankle(l)),far=len(r)-legMax-0.05; if (far>0){ const d=norm(r); this.c=mad(this.c,d,-Math.min(far,0.02)); this.v=mad(this.v,d,-Math.max(0,dot(this.v,d))); } } }
    const F=this.flesh,to={c:this.c,lean:this.lean,yaw:this.yaw,spine:this.spine},was=F.was; for (const l of this.limbs){ const j=F.now[l.i]; if (l.state==='planted' && dist(j.a,j.b)>(l.hand?most.hand:most.foot)+0.12){ this.free(l); } } Object.assign(this,was); F.crowd=this.people.filter(p=>Math.hypot(p.at[0]-to.c[0],p.at[2]-to.c[2])<1.8).map(p=>({who:p,caps:folkCaps(p),arms:p.arms||[]}));
    F.order=[2,3,0,1].sort((a,b)=>(this.limbs[b].state==='planted')-(this.limbs[a].state==='planted')); F.debt=F.measure()+1e-9; F.owed=F.owes()+1e-9; F.swell(); const {walls,held,shut}=F.carry(to);
    const speed=this.v; if (held){ const lost=sub(to.c,this.c); for (const w of walls){ this.v=mad(this.v,w,Math.max(0,-dot(this.v,w))); } if (shut.size){ this.v=mad(this.v,lost,-0.5/dt); } this.leanV=mul(this.leanV,0.5); }
    this.shock=this.shock*Math.exp(-dt*5)+Math.max(0,len(speed)-len(this.v)); this.worst=Math.max(this.worst,this.shock);
    for (const l of this.limbs){
      if (l.hand && l.state==='planted' && !l.offer){ this.slide(l,dt); this.regrip(l,dt); }
      let to=this.tilt(l),sway=l.hand && l.state==='planted'?F.open(l):0; if (l.state==='planted' || l.path && F.block[l.i]>0.4){ l.path=l.search=null; }
      if (l.path){ let e=F.now[l.i]; while (l.path.length>1 && dist(l.path[0].p,e.end.pose.p)<0.012){ l.path.shift(); } to=l.path[0]; sway=clamp(to.bend-e.bend,-0.1,0.1); if (l.path.length===1 && dist(to.p,e.end.pose.p)<0.012){ l.path=null; F.block[l.i]=0; } }
      else if (F.block[l.i]>0.08 && l.state!=='planted' && F.seek(l,[to,...this.homes(l)])){ }
      else if (F.block[l.i]>0.08){ const old=l.flee; if (!old || this.t>old.t){ l.flee={t:this.t+0.12+0.2*F.rnd(),d:F.any(F.why[l.i]),sway:(F.rnd()-0.5)*0.16,on:!old?.on}; } sway=l.flee.sway; if (l.flee.on && l.state!=='planted'){ const e=F.now[l.i].end.pose; to={...to,p:mad(e.p,l.flee.d,0.016)}; } } else { l.flee=null; l.search=null; }
      if (!l.hand && l.m && !l.path){ const w=this.soup.nearest(l.m,0.17); if (w && Math.abs(w.n[1])<0.7){ sway=0.07; } }
      if (!l.hand && l.state!=='planted'){ to=F.relax(l,to); }
      if (l.hand && !l.path && (l.state==='free' || l.state==='swing' && F.block[l.i]>0.08)){ const at=F.now[l.i].end.pose,eased=F.loose(l,at,8*dt); if (dist(eased.fwd,at.fwd)>4*dt){ to=eased; sway=0; l.search=l.flee=null; } else { to=F.loose(l,to); } } const stuck=F.reach(l,to,l.curls,sway),j=F.now[l.i]; F.block[l.i]=shut.has(l.i)||l.flee?.on||l.search||stuck&&dist(j.end.pose.p,l.p)>0.03?F.block[l.i]+dt:Math.max(0,F.block[l.i]-dt); l.pose=j.end.pose; l.a=j.a; l.m=j.m; l.b=j.b; l.bend=j.bend; l.grip=j.end.curls; if (l.state!=='planted'){ Object.assign(l,l.pose,{heel:0}); }
      if (!l.hand){ this.brace(l); }
    }
    F.was={c:this.c,lean:this.lean,yaw:this.yaw,spine:this.spine}; const near=F.block.some(x=>x>0.12)&&!this.rump?this.soup.nearest(this.pelvis,0.8):null,off=near?flat(sub(this.pelvis,near.p)):[0,0,0]; this.dodge=len(off)>0.05?limit(mad(this.dodge,norm(off),dt*0.4),0.08):mul(this.dodge,Math.exp(-dt*1.5));
  }
  homes(l){ const f=forward(this.yaw),r=mul(right(this.yaw),l.side),at=(x,y,z)=>add(mad(mad(this.root(l),r,x),f,z),[0,y,0]); return l.hand?[[0.05,-0.56,0.05],[0.1,-0.3,0.3],[0.3,-0.3,-0.05],[0.2,0.3,0.2],[0.05,-0.15,0.25]].map(q=>{ const p=at(...q),d=norm(sub(p,this.root(l))); return {p,n:norm(onPlane(r,d)),fwd:d}; }):[[0,-0.85,0.05],[0,-0.7,0.2],[0,-0.5,0.4],[0.15,-0.6,-0.2],[0.2,-0.5,0.2]].map(q=>({p:at(...q),n:up,fwd:f})); }
  regrip(l,dt){
    const F=this.flesh,j=F.now[l.i],w=F.wrist(j.end,j.m,j.b),d=this.along(norm(sub(j.b,j.a)),l.n),x=cross(l.fwd,l.n),aim=Math.atan2(dot(d,x),dot(d,l.fwd)),turn=Math.abs(aim)>2.8?Math.abs(aim)*l.side:aim,heel=l.heel||0; if (Math.abs(turn)>0.12){ const a=clamp(turn*0.1,-0.03,0.03); l.fwd=norm(add(mul(l.fwd,Math.cos(a)),mul(x,Math.sin(a)))); }
    l.heel=clamp(heel+clamp((-w.bend-0.6)*0.2,-0.02,0.03),0,1); l.ache=Math.abs(w.bend)>0.75||w.side>0.4||F.block[l.i]>0.08?(l.ache||0)+dt:0;
    if (l.ache>0.12){ l.ache=0; const h=this.handhold(l.p,this.shoulder(l),l,0.5); if (h?.sure && dist(h.p,l.p)<0.12 && dist(h.p,l.p)>0.01 && h.qual>l.qual*0.7){ Object.assign(l,{p:h.p,n:h.n,fwd:h.fwd,heel:h.heel,qual:h.qual,contacts:h.contacts.map((k,i)=>({...k,f:l.contacts[i].f}))}); } }
  }
  wake(){
    const F=this.flesh,grid=[]; F.debt=0; F.owed=0; F.crowd=[]; for (const h of [-1,-0.7,-0.3,0,0.4]){ for (let k=0;k<8;k++){ grid.push([Math.cos(k*Math.PI/4)*Math.sqrt(1-h*h),h,Math.sin(k*Math.PI/4)*Math.sqrt(1-h*h)]); } } const bends=[0,0.25,-0.25,0.5,0.8,1.1,1.5];
    const find=(l,trunk,others)=>{ const poses=[this.tilt(l)]; if (l.state!=='planted'){ for (const r of [0.8,0.62,0.45]){ for (const d of grid){ poses.push({p:mad(this.root(l),d,r*(l.hand?0.66:1)),n:l.hand?norm(onPlane(right(this.yaw),d)):up,fwd:l.hand?d:forward(this.yaw)}); } } } for (const p of poses){ const e=F.end(l,p,[0.5,0.5,0.5,0.5]); if (!e){ continue; } for (const t of bends){ const j=F.probe(l,e,clamp(t,-0.9,l.hand?1.7:1.25),trunk,others); if (j){ return j; } } } return null; };
    const c=this.c,near=this.soup.nearest(mad(this.pelvis,up,0.4),0.8),out=near?norm(flat(sub(c,near.p))):up;
    for (let k=0;k<48;k++){
      this.c=mad(mad(c,up,0.03*(k%8)),out,0.06*(k>>3)); let trunk=trunkCaps(F.at(),F.bag),h=F.world(4,trunk); for (let q=0;q<12&&h.deep>0;q++){ this.c=mad(this.c,h.n,h.deep+0.001); trunk=trunkCaps(F.at(),F.bag); h=F.world(4,trunk); } if (h.deep===0){ F.trunk=trunk; const now=[null,null,null,null]; for (const i of [2,3,0,1]){ const l=this.limbs[i]; now[i]=find(l,trunk,now); if (!now[i] && l.state==='planted'){ this.free(l); now[i]=find(l,trunk,now); } if (!now[i]){ break; } } if (now.every(j=>j)){ F.now=now; F.was={c:this.c,lean:this.lean,yaw:this.yaw,spine:this.spine}; for (const l of this.limbs){ const j=now[l.i]; Object.assign(l,{pose:j.end.pose,a:j.a,m:j.m,b:j.b,bend:j.bend,grip:j.end.curls}); if (l.state!=='planted'){ Object.assign(l,l.pose); } } return; } }
    }
    throw new Error('No room for a body');
  }
  splay(l){
    const k=flat(sub(l.m,l.a)),far=this.holding?0.2:9,to=this.tread(l,this.yaw),d=len(k)>0.15?wrap(to+clamp(wrap(yawOf(k)-to),-far,far)-this.facing(l)):0; if (this.t<(l.turned||0) || Math.abs(d)<0.3 || l.smear || len(this.v)>0.6){ return; }
    l.turned=this.t+0.05; const s=this.soleAt(l.p[0],l.p[2],this.facing(l)+clamp(d,-0.06,0.06),l.p[1]); if (s && s.qual>=Math.min(0.5,l.qual-0.02) && dist(s.p,l.p)<0.03){ Object.assign(l,{p:s.p,n:s.n,fwd:s.fwd,qual:s.qual,contacts:s.contacts.map((c,i)=>({...c,f:l.contacts[i]?.f||[0,0,0]}))}); }
  }
  brace(l){
    const {a,b,pose}=l,cramp=l.state==='planted'?legMin-0.2*smooth(0.75,0.95,this.crouch)-dist(b,a):0; if (cramp>0){ this.v=mad(this.v,norm(add(norm(sub(a,b)),mul(up,0.5))),Math.min(0.02,cramp)*8); }
    if (l.state!=='planted'){ return; }
    this.splay(l); const shin=norm(sub(l.m,b)),flex=Math.atan2(dot(shin,pose.fwd),dot(shin,pose.n)),heel=l.heel||0,far=clamp((dist(this.ankle(l),a)-legMax+0.005)/0.17,0,1);
    l.heel=heel+clamp(clamp(Math.max(flex>0.52?heel+flex-0.52:Math.max(0,heel+Math.max(-0.05,flex-0.52)),far),0,1.15)-heel,-0.06,0.09);
  }
}
