import {add,sub,mul,mad,dot,cross,len,dist,norm,lerp,clamp,onPlane,up,forward,wrap,random} from './vec.js';
const mixed=(a,b,k)=>a+(b-a)*k;
export const tall={foot:0.095,hand:0.04},least={hand:0.19,foot:0.27},most={hand:0.6,foot:0.92};
const none={deep:0,n:up},gap=0.0005,sole=[[0,0.02,-0.1,0.13,0.02],[-0.024,0.02,-0.09,0.09,0.02],[0.028,0.02,-0.085,0.1,0.02],[0.002,0.052,-0.075,0.055,0.042]];
const long=[0.88,1,0.95,0.78],joints=[0.036,0.026,0.018],turns=[0.55,1.05,0.8],thick=[0.009,0.0083,0.0076];
const local=(p,x,n,f)=>(a,b,c)=>[p[0]+x[0]*a+n[0]*b+f[0]*c,p[1]+x[1]*a+n[1]*b+f[1]*c,p[2]+x[2]*a+n[2]*b+f[2]*c];
export const footCaps=(side,at)=>sole.map(([x,y,a,b,r])=>[at(x*side,y,a),at(x*side,y,b),r]);
export const palmCaps=(side,at)=>{ const t=at(-side*0.034,0.0165,-0.012),k=at(-side*(0.034+0.034*Math.sin(0.75)),0.0165,-0.012+0.034*Math.cos(0.75)),e=at(-side*(0.034+0.034*Math.sin(0.75)+0.026*Math.sin(1.1)),0.0165,-0.012+0.034*Math.cos(0.75)+0.026*Math.cos(1.1));
  return [...[[-0.045,0.02],[-0.012,0.026],[0.022,0.024]].map(([z,w])=>[at(-w,0.018,z),at(w,0.018,z),0.0175]),[t,k,0.0104],[k,e,0.0092]]; };
export const fingerCaps=(side,at,k,c)=>{ const s=(1.5-k)*0.07*side,out=[]; let x=(k-1.5)*-0.0195*side,y=0.018,z=0.034,a=0,p=at(x,y,z); for (let i=0;i<3;i++){ a+=c*turns[i]; const l=joints[i]*long[k]; x-=Math.sin(s)*Math.cos(a)*l; z+=Math.cos(s)*Math.cos(a)*l; y-=Math.sin(a)*l; const q=at(x,y,z); out.push([p,q,thick[i]]); p=q; } return out; };
export const handCaps=(side,{p,n,fwd},c)=>{ const f=norm(onPlane(fwd,n)),at=local(p,cross(f,n),n,f); return [...palmCaps(side,at),...[0,1,2,3].flatMap(k=>fingerCaps(side,at,k,c))]; };
export const boneCaps=(hand,a,m,b)=>hand?[[a,lerp(a,m,0.6),0.048],[lerp(a,m,0.6),m,0.046],[m,lerp(m,b,0.5),0.042],[lerp(m,b,0.5),b,0.038]]:[[a,lerp(a,m,0.6),0.084],[lerp(a,m,0.6),m,0.071],[m,lerp(m,b,0.5),0.057],[lerp(m,b,0.5),b,0.047]];
export const bagSize=mass=>0.82+0.3*clamp((mass-74)/30,0,1.2);
export const bagCaps=(k,at)=>[-0.035,0.035].map(x=>[at(x*k,-0.14*k,0),at(x*k,0.14*k,0),0.125*k]);
export const bagBack=k=>-0.1-0.125*k,rollUp=k=>0.32+0.265*k;
export const trunkCaps=(at,k)=>[[at(0,-0.055),at(0,0.055),0.127],[at(0.08,-0.03),at(0.08,0.03),0.13],[at(0.465,-0.15,-0.01),at(0.465,0.15,-0.01),0.07],[at(0.5),at.neck(0.68),0.055],[at.neck(0.7),at.neck(0.7),0.131],
  ...bagCaps(k,(x,y,z)=>at.back(0.27+y,x,bagBack(k)-z)),[at.back(rollUp(k),-0.12,bagBack(k)),at.back(rollUp(k),0.12,bagBack(k)),0.062],...[-0.033,0.033].flatMap(x=>[0.1,0.21,0.32].map(h=>[at(h,x),at(h+0.11,x),0.092]))];
export const folkCaps=p=>{ const y=(a,b,r)=>[add(p.at,[0,a,0]),add(p.at,[0,b,0]),r]; return [y(0.02,0.3,0.28),y(0.55,0.6,0.245),y(0.85,1.66,0.18),y(1.02,1.3,0.3)]; };

const segment=(A,B,C,D,out)=>{
  const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-C[0],vy=D[1]-C[1],vz=D[2]-C[2],rx=A[0]-C[0],ry=A[1]-C[1],rz=A[2]-C[2];
  const a=ux*ux+uy*uy+uz*uz,e=vx*vx+vy*vy+vz*vz,f=vx*rx+vy*ry+vz*rz,c=ux*rx+uy*ry+uz*rz,k=ux*vx+uy*vy+uz*vz,den=a*e-k*k; let s=den>1e-14?clamp((k*f-c*e)/den,0,1):a>1e-14&&e<=1e-14?clamp(-c/a,0,1):0,t=e>1e-14?(k*s+f)/e:0;
  if (t<0){ t=0; s=a>1e-14?clamp(-c/a,0,1):0; } else if (t>1){ t=1; s=a>1e-14?clamp((k-c)/a,0,1):0; }
  const x=rx+ux*s-vx*t,y=ry+uy*s-vy*t,z=rz+uz*s-vz*t; out[0]=x; out[1]=y; out[2]=z; return Math.sqrt(x*x+y*y+z*z);
};
const tmp=[0,0,0],V0=[0,0,0],V1=[0,0,0],V2=[0,0,0],N=[0,0,0],tri=[V0,V1,V2];
const within=(x,y,z)=>{ for (let j=0;j<3;j++){ const p=tri[j],q=tri[(j+1)%3],ex=q[0]-p[0],ey=q[1]-p[1],ez=q[2]-p[2],wx=x-p[0],wy=y-p[1],wz=z-p[2]; if ((ey*wz-ez*wy)*N[0]+(ez*wx-ex*wz)*N[1]+(ex*wy-ey*wx)*N[2]<0){ return false; } } return true; };
const against=(soup,t,A,B,r,hit)=>{
  const P=soup.pos,M=soup.normal,i=t*9; N[0]=M[t*3]; N[1]=M[t*3+1]; N[2]=M[t*3+2]; V0[0]=P[i]; V0[1]=P[i+1]; V0[2]=P[i+2];
  const da=(A[0]-V0[0])*N[0]+(A[1]-V0[1])*N[1]+(A[2]-V0[2])*N[2],db=(B[0]-V0[0])*N[0]+(B[1]-V0[1])*N[1]+(B[2]-V0[2])*N[2];
  if (da>=r && db>=r || da<=-r && db<=-r){ return; }
  V1[0]=P[i+3]; V1[1]=P[i+4]; V1[2]=P[i+5]; V2[0]=P[i+6]; V2[1]=P[i+7]; V2[2]=P[i+8]; const w=r-hit.deep; for (let a=0;a<3;a++){ const lo=A[a]<B[a]?A[a]:B[a],hi=A[a]<B[a]?B[a]:A[a],p=V0[a],q=V1[a],o=V2[a]; if (p>hi+w && q>hi+w && o>hi+w || p<lo-w && q<lo-w && o<lo-w){ return; } }
  let best=w,x=0,y=0,z=0,found=false;
  if (da*db<0){ const k=da/(da-db); if (within(A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k)){ const deep=r-Math.min(da,db); if (deep>hit.deep){ hit.deep=deep; hit.n=[N[0],N[1],N[2]]; } return; } }
  if (Math.abs(da)<best && within(A[0]-N[0]*da,A[1]-N[1]*da,A[2]-N[2]*da)){ best=Math.abs(da); const s=Math.sign(da)||1; x=N[0]*s; y=N[1]*s; z=N[2]*s; found=true; }
  if (Math.abs(db)<best && within(B[0]-N[0]*db,B[1]-N[1]*db,B[2]-N[2]*db)){ best=Math.abs(db); const s=Math.sign(db)||1; x=N[0]*s; y=N[1]*s; z=N[2]*s; found=true; }
  for (let j=0;j<3;j++){ const d=segment(A,B,tri[j],tri[(j+1)%3],tmp); if (d<best){ best=d; const k=1/Math.max(d,1e-12); x=tmp[0]*k; y=tmp[1]*k; z=tmp[2]*k; found=true; } }
  if (found){ hit.deep=r-best; hit.n=[x,y,z]; }
};
const pairs=(as,bs,hit,from=0)=>{ for (let i=from;i<as.length;i++){ const [a,b,r]=as[i],l=dist(a,b); for (const [c,d,R] of bs){ const far=l+dist(c,d)+2*(r+R),x=a[0]+b[0]-c[0]-d[0],y=a[1]+b[1]-c[1]-d[1],z=a[2]+b[2]-c[2]-d[2]; if (x*x+y*y+z*z>far*far){ continue; } const g=segment(a,b,c,d,tmp); if (r+R-g>hit.deep){ hit.deep=r+R-g; hit.n=g>1e-9?[tmp[0]/g,tmp[1]/g,tmp[2]/g]:up; } } } return hit; };
const span=caps=>{ const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]; for (const [a,b,r] of caps){ for (let k=0;k<3;k++){ lo[k]=Math.min(lo[k],a[k]-r,b[k]-r); hi[k]=Math.max(hi[k],a[k]+r,b[k]+r); } } return [lo,hi]; };
const apart=(e,f)=>dist(e.mid,f.mid)>e.wide+f.wide;
const spin=(v,a)=>{ const c=Math.cos(a),s=Math.sin(a); return [v[0]*c+v[2]*s,v[1],v[2]*c-v[0]*s]; };
const shifts=[0,0.1,-0.1,0.2,-0.2].flatMap(x=>[0,0.1,-0.1,0.2,0.3,0.4].flatMap(y=>[0,-0.1,0.1,-0.2,-0.3,-0.4].map(z=>[x,y,z])));
export class Flesh{
  constructor(body){ this.b=body; this.soup=body.soup; this.lists=[]; this.now=[null,null,null,null]; this.trunk=null; this.debt=0; this.owed=0; this.block=[0,0,0,0]; this.why=[up,up,up,up]; this.rnd=random(7); this.hit=null; this.crowd=[]; this.bag=bagSize(body.mass); }
  swell(){ const old=this.bag; this.bag=bagSize(this.b.mass); if (this.bag!==old && !this.attempt({c:this.b.c})){ this.bag=old; } }
  tris(key,caps){
    const [lo,hi]=span(caps),old=this.lists[key]; if (old && [0,1,2].every(k=>lo[k]>=old.lo[k] && hi[k]<=old.hi[k])){ return old; }
    const s=this.soup,w=key==='all'?0.4:0.1,L={lo:lo.map(x=>x-w),hi:hi.map(x=>x+w),id:[],at:[]},q=s.pos,c=s.cell; let all=this.lists.all; const inside=()=>all && [0,1,2].every(k=>L.lo[k]>=all.lo[k] && L.hi[k]<=all.hi[k]);
    if (key!=='all'){ if (!inside() && this.trunk){ this.tris('all',[[add(this.b.c,[-0.7,-1.1,-0.7]),add(this.b.c,[0.7,1.1,0.7]),0.15]]); all=this.lists.all; }
      if (inside()){ const A=all.at,[x0,y0,z0]=L.lo,[x1,y1,z1]=L.hi; for (let i=0,j=0;i<all.id.length;i++,j+=4){ const r=A[j+3]; if (A[j]+r>x0 && A[j]-r<x1 && A[j+1]+r>y0 && A[j+1]-r<y1 && A[j+2]+r>z0 && A[j+2]-r<z1){ L.id.push(all.id[i]); L.at.push(A[j],A[j+1],A[j+2],r); } } return this.lists[key]=L; } }
    const seen=s.seen,stamp=++s.stamp;
    for (let z=Math.floor((L.lo[2]-s.z0)/c);z<=Math.floor((L.hi[2]-s.z0)/c);z++){ for (let x=Math.floor((L.lo[0]-s.x0)/c);x<=Math.floor((L.hi[0]-s.x0)/c);x++){ s.each(x,z,t=>{
      if (seen[t]===stamp){ return; } seen[t]=stamp; const i=t*9; for (let a=0;a<3;a++){ if (Math.min(q[i+a],q[i+a+3],q[i+a+6])>L.hi[a] || Math.max(q[i+a],q[i+a+3],q[i+a+6])<L.lo[a]){ return; } }
      const m=[0,1,2].map(a=>(q[i+a]+q[i+a+3]+q[i+a+6])/3),R=Math.max(...[0,3,6].map(k=>Math.hypot(q[i+k]-m[0],q[i+k+1]-m[1],q[i+k+2]-m[2]))); L.id.push(t); L.at.push(m[0],m[1],m[2],R); }); } }
    return this.lists[key]=L;
  }
  world(key,caps,hit={deep:0,n:up},limit=9){
    const L=this.tris(key,caps),n=L.id.length,at=L.at;
    for (const [a,b,r] of caps){
      if (hit.deep>limit){ return hit; }
      const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2,h=dist(a,b)/2+r;
      for (let i=0;i<n;i++){ const j=i*4,dx=at[j]-x,dy=at[j+1]-y,dz=at[j+2]-z,R=h+at[j+3]; if (dx*dx+dy*dy+dz*dz<R*R){ against(this.soup,L.id[i],a,b,r,hit); } }
    }
    return hit;
  }
  touches(key,mid,r){ const L=this.tris(key,[[mid,mid,r]]),at=L.at; for (let j=0;j<at.length;j+=4){ if ((at[j]-mid[0])**2+(at[j+1]-mid[1])**2+(at[j+2]-mid[2])**2<(r+at[j+3])**2){ return true; } } return false; }
  chest(){ return this.at().frame(0.5); }
  at(){ const b=this.b,k=[b.c,b.lean,b.yaw,b.spine,b.view.yaw,b.mass]; if (this.shape && this.shape.k.every((x,i)=>x===k[i])){ return this.shape.at; } const at=this.arc(); this.shape={k,at}; return at; }
  arc(){
    const b=this.b,u=b.axis,f=norm(onPlane(forward(b.yaw),u)),r=cross(f,u),[a,t,n]=b.spine,bent=k=>{ const x=a*(1.35*k-0.35),y=t*k,g=sub(mul(f,Math.cos(y)),mul(r,Math.sin(y))); return {u:add(mul(u,Math.cos(x)),mul(g,Math.sin(x))),f:sub(mul(g,Math.cos(x)),mul(u,Math.sin(x))),r:cross(g,u)}; };
    const low={p:b.pelvis,u,f,r},bones=[]; let p=mad(b.pelvis,u,0.1); for (let i=0;i<=4;i++){ bones.push({p,...bent(i/4)}); p=mad(p,bent(i/4+0.125).u,0.1); }
    const frame=h=>{ if (h<0.1){ return {...low,p:mad(low.p,u,h)}; } const x=Math.min(3.9999,(h-0.1)*10),i=Math.floor(x),k=x-i,A=bones[i],B=bones[i+1],o={p:lerp(A.p,B.p,k),u:lerp(A.u,B.u,k),f:lerp(A.f,B.f,k),r:lerp(A.r,B.r,k)}; if (h>0.5){ o.p=mad(o.p,o.u,h-0.5); } return o; };
    const place=(o,s,k)=>[o.p[0]+o.r[0]*s+o.f[0]*k,o.p[1]+o.r[1]*s+o.f[1]*k,o.p[2]+o.r[2]*s+o.f[2]*k],at=(h,s=0,k=0)=>place(frame(h),s,k),top=bones[4],back=frame(0.34),d=norm(add(mul(top.u,Math.cos(n)),mul(forward(b.view.yaw),Math.sin(n))));
    at.frame=frame; at.neck=h=>mad(top.p,d,h-0.5); at.back=(h,s,k)=>place({...back,p:mad(back.p,back.u,h-0.34)},s,k); return at;
  }
  end(l,pose,curls,key=20+l.i,limit=this.debt){
    const f=norm(onPlane(pose.fwd,pose.n)),at=local(pose.p,cross(f,pose.n),pose.n,f),e={pose:{p:pose.p,n:pose.n,fwd:f},mid:at(0,0.03,l.hand?0.02:0.015),wide:l.hand?0.135:0.155,curls}; this.hit=none;
    if (!l.hand){ e.caps=footCaps(l.side,at); this.hit=this.world(key,e.caps); this.folk(l,e.caps,this.hit); return this.hit.deep>limit?null:e; }
    const palm=palmCaps(l.side,at),near=this.touches(key,e.mid,e.wide),clear=caps=>{ const h=near?this.world(key,caps,{deep:0,n:up},limit):{deep:0,n:up}; this.folk(l,caps,h); if (h.deep>limit){ this.hit=h; return false; } return true; };
    if (!clear(palm)){ return null; }
    const tips=[]; e.curls=[]; for (let k=0;k<4;k++){ let done=null; for (const o of [0,0.06,0.15,0.3,0.6,1]){ const c=Math.max(-0.3,curls[k]-o),caps=fingerCaps(l.side,at,k,c); if (clear(caps)){ done=caps; e.curls.push(c); break; } if (c===-0.3){ break; } } if (!done){ return null; } tips.push(...done); }
    e.caps=[...palm,...tips]; return e;
  }
  folk(l,caps,hit){ const h={deep:this.owed,n:up}; for (const p of this.crowd){ pairs(caps,p.caps,h); if (l.offer?.folk!==p.who && l.swing?.to.offer?.folk!==p.who){ pairs(caps,p.arms,h); } } if (h.deep>this.owed && h.deep>hit.deep){ hit.deep=h.deep; hit.n=h.n; } }
  owes(){ this.owed=0; const h={deep:0,n:up}; this.folk({},this.trunk,h); for (const l of this.b.limbs){ const j=this.now[l.i]; this.folk(l,[...j.caps,...j.end.caps],h); } return h.deep; }
  meets(caps){ const h={deep:0,n:up}; if (this.trunk){ pairs(caps,this.trunk,h); for (const j of this.now){ pairs(caps,j.caps,h); pairs(caps,j.end.caps,h); } } return h.deep>0; }
  wrist(e,m,b){ const {n,fwd}=e.pose,d=norm(sub(b,m)),bend=Math.asin(clamp(dot(d,n),-1,1)),side=Math.abs(Math.atan2(dot(d,cross(fwd,n)),dot(d,fwd)))*Math.cos(bend); return {bend,side,over:Math.max(0,-bend-1.25,bend-1.1)+Math.max(0,side-0.6)}; }
  unease(e,q){ const w=this.wrist(e,q.m,q.b); return (w.bend/0.6)**2+(w.side/0.3)**2+0.2*(q.bend-0.3)**2; }
  open(l){ const j=this.now[l.i],at=k=>this.unease(j.end,this.bones(l,j.end,clamp(j.bend+k,-0.9,1.7))),[a,b,c]=[-0.1,0,0.1].map(at); return b<=a&&b<=c?0:clamp((a-c)*0.1,-0.03,0.03); }
  joint(l,pose,a,m,b){
    const c=l.hand?this.chest():null,u=c?c.u:this.b.axis,f=c?c.f:norm(onPlane(forward(this.b.yaw),u)),r=cross(f,u),A=norm(sub(m,a)),B=norm(sub(b,m)),x=dot(A,r)*l.side,y=-dot(A,u),z=dot(A,f),pos=v=>Math.max(0,v);
    if (l.hand){ return pos(-0.8-z)+pos(-0.65-x)+pos(Math.min(-y,-0.35-z)); }
    const ax=cross(A,u),q=add(add(mul(r,y),cross(ax,r)),mul(ax,dot(ax,r)/(1+y+1e-6))),R=norm(onPlane(q,A)),h=norm(onPlane(cross(B,A),A)),turn=Math.atan2(dot(cross(R,h),A),dot(R,h))*l.side,bent=clamp((Math.acos(clamp(dot(A,B),-1,1))-0.35)*3,0,1),pitch=-Math.atan2(dot(B,pose.fwd),-dot(B,pose.n)),roll=Math.abs(dot(B,cross(pose.fwd,pose.n)));
    return pos(-0.42-z)+pos(Math.min(-0.1-z,x-0.5))+pos(-0.6-y)+pos(x-0.94)+pos(-0.45-x)+pos(Math.min(0.35-y,0.17-0.5*y-z))+pos(Math.max(turn-1.3-0.7*clamp(1.1-y,0,1),-turn-0.8))*bent*0.5+pos(Math.abs(pitch)-0.95)*0.5+pos(roll-0.6-0.15*clamp(1.1-y,0,1));
  }
  loose(l,to,most=9){
    const j=this.now[l.i],d=norm(sub(j.b,j.m)),x=cross(to.fwd,d),s=len(x),a=Math.min(most,Math.atan2(s,dot(to.fwd,d))-0.45); if (a<=0 || s<1e-6){ return to; }
    const k=mul(x,1/s),turn=v=>add(add(mul(v,Math.cos(a)),mul(cross(k,v),Math.sin(a))),mul(k,dot(k,v)*(1-Math.cos(a)))),w=mad(mad(to.p,to.n,tall.hand),to.fwd,-0.055),n=turn(to.n),fwd=turn(to.fwd); return {p:mad(mad(w,n,-tall.hand),fwd,0.055),n,fwd};
  }
  relax(l,to){
    const j=this.now[l.i],s=norm(sub(j.m,j.b)); let {n,fwd}=to; const x=cross(fwd,n),pitch=Math.atan2(dot(s,fwd),dot(s,n)),a=pitch-clamp(pitch,-0.8,0.8),n1=add(mul(n,Math.cos(a)),mul(fwd,Math.sin(a))); fwd=sub(mul(fwd,Math.cos(a)),mul(n,Math.sin(a))); n=n1;
    const roll=Math.atan2(dot(s,x),dot(s,n)),c=roll-clamp(roll,-0.45,0.45); return {...to,n:norm(add(mul(n,Math.cos(c)),mul(x,Math.sin(c)))),fwd};
  }
  bones(l,e,bend,a=this.b.root(l)){
    const b=this.b,end=mad(mad(e.pose.p,e.pose.n,l.hand?tall.hand:tall.foot),e.pose.fwd,l.hand?-0.055:-0.045),m=b.fold(l,a,end,b.yaw,e.pose.fwd)(bend); return {a,m,b:end,bend,caps:boneCaps(l.hand,a,m,end)};
  }
  probe(l,e,bend,trunk,others,limit=this.debt,bent=this.now[l.i]?.over||0,root){
    const j=this.bones(l,e,bend,root),h={deep:0,n:up},far=dist(j.a,j.b),tight=(l.hand?least.hand:least.foot)-far; j.end=e; this.inner=true;
    if (tight>0){ this.hit={deep:tight,n:norm(sub(j.b,j.a))}; if (tight>limit){ this.inner=false; return null; } }
    const old=this.now[l.i],long=far-Math.max((l.hand?most.hand:most.foot)+0.15,old?dist(old.a,old.b)+1e-9:0); if (long>limit){ this.hit={deep:-long,n:norm(sub(j.b,j.a))}; this.inner=false; return null; }
    const strain=q=>((l.hand?this.wrist(e,q.m,q.b).over:0)+this.joint(l,e.pose,q.a,q.m,q.b))*0.05; j.over=strain(j); if (j.over>Math.max(limit,bent)){ this.hit={deep:0.004,joint:true,n:norm(add([0,1,2].map(k=>j.over-strain(this.bones(l,e,bend,j.a.map((v,i)=>i===k?v+0.004:v)))),[0,1e-9,0]))}; return null; }
    this.world(l.i,j.caps,h,limit); this.folk(l,j.caps,h); if (h.deep>limit){ this.hit=h; return null; }
    pairs(j.caps,trunk,h,1); if (l.hand && trunk.length){ pairs([j.caps[0]],trunk.slice(4,8),h); } if (h.deep>limit){ this.hit=h; return null; }
    pairs(e.caps,trunk,h); if (h.deep>limit){ this.hit=h; this.inner=false; return null; }
    for (const o of others){ if (!o){ continue; }
      pairs(j.caps,o.caps,h); if (Math.min(...[o.a,o.m,o.b].map(q=>dist(e.mid,q)))<0.5+e.wide){ pairs(e.caps,o.caps,h); } if (Math.min(...[j.a,j.m,j.b].map(q=>dist(o.end.mid,q)))<0.5+o.end.wide){ pairs(j.caps,o.end.caps,h); } if (!apart(e,o.end)){ pairs(e.caps,o.end.caps,h); }
      if (h.deep>limit){ this.hit=h; return null; } }
    return j;
  }
  settle(l,e,bend,trunk,others,wide){
    for (const o of wide||[l.hand&&l.state==='planted'?0:-0.015*bend,this.now[l.i].bend-bend,0.06,-0.06,0.18,-0.18]){ const t=clamp(bend+o,l.hand?-0.9:-0.35,l.hand?1.7:1.25),j=this.probe(l,e,t,trunk,others); if (j){ return j; } if (!this.inner){ return null; } }
    return null;
  }
  ease(l,pose,curls,bend,trunk,others,tries=4){
    let p=pose; for (let k=0;k<tries;k++){ const e=this.end(l,p,curls),j=e&&this.settle(l,e,bend,trunk,others); if (j){ return j; } const h=this.hit; p={...p,p:mad(p.p,h.n,h.joint?-0.0045:Math.min(0.03,h.deep)+gap)}; }
    return null;
  }
  refit(l,was,trunk,placed){
    const b=this.b,old=this.now[l.i],others=placed; if (l.state==='planted' && !l.offer){ return this.settle(l,old.end,old.bend,trunk,others)||this.shift(l,old,trunk,others); }
    const turn=wrap(b.yaw-was.yaw),{p,n,fwd}=old.end.pose,moved={p:add(b.root(l),spin(sub(p,old.a),turn)),n:spin(n,turn),fwd:spin(fwd,turn)};
    const j=this.ease(l,moved,old.end.curls,old.bend,trunk,others)||this.ease(l,old.end.pose,old.end.curls,old.bend,trunk,others,3); if (j){ return j; } const h=this.hit;
    if (this.block[l.i]>0.03){ for (let k=0;k<3;k++){ const s=this.ease(l,{...moved,p:mad(moved.p,this.any(h.n),0.012)},old.end.curls,old.bend+(this.rnd()-0.5)*0.4,trunk,others,2); if (s){ return s; } } } this.hit=h; return null;
  }
  shift(l,old,trunk,others){
    const h=this.hit,{p,n,fwd}=old.end.pose,x=cross(fwd,n),s=0.05,tries=[p,...[h.n,x,mul(x,-1),fwd,mul(fwd,-1),n].map(d=>mad(p,d,0.006))].filter(q=>dist(q,this.b.tilt(l).p)<0.045).map(q=>({p:q,n,fwd})); if (l.hand){ for (const a of [s,-s]){ tries.push({p,n,fwd:norm(mad(fwd,x,a))},{p,n:norm(mad(n,fwd,a)),fwd:norm(mad(fwd,n,-a))}); } }
    for (const q of tries.slice(1)){ const e=this.end(l,q,old.end.curls),j=e&&this.settle(l,e,old.bend,trunk,others); if (j){ return j; } }
    if (this.block[l.i]>0.04){ const j=this.settle(l,old.end,old.bend,trunk,others,[0.4,-0.4,0.7,-0.7,1.1,-1.1]); if (j){ return j; } } this.hit=h; return null;
  }
  any(n){ const v=[this.rnd()-0.5,this.rnd()-0.5,this.rnd()-0.5]; return norm(mad(v,n,Math.max(0,0.1-dot(v,n)))); }
  attempt(to){
    const b=this.b,was={c:b.c,lean:b.lean,yaw:b.yaw,spine:b.spine}; Object.assign(b,to); const caps=trunkCaps(this.at(),this.bag),h=this.world(4,caps); this.folk({},caps,h); this.who=-1; let hit=h.deep>this.debt?h:null;
    if (!hit){ const placed=[null,null,null,null]; for (const i of this.order){ placed[i]=this.refit(b.limbs[i],was,caps,placed); if (!placed[i]){ this.who=i; hit=this.hit; this.why[i]=hit.n; break; } } if (!hit){ this.now=placed; this.trunk=caps; return true; } }
    Object.assign(b,was); this.hit=hit; return false;
  }
  carry(to){
    const b=this.b,go=sub(to.c,b.c),dl=sub(to.lean,b.lean),dy=wrap(to.yaw-b.yaw),ds=sub(to.spine,b.spine),n=Math.max(1,Math.ceil(Math.max(len(go),0.8*len(dl),0.4*Math.abs(dy),0.6*len(ds))/0.016)),walls=[],shut=new Set(); let held=false;
    for (let i=0;i<n;i++){
      const c=()=>walls.reduce((d,w)=>mad(d,w,Math.max(0,-dot(d,w))),mul(go,1/n)),lean=mad(b.lean,dl,1/n),yaw=b.yaw+dy/n,spine=mad(b.spine,ds,1/n),step=(l,y,s=b.spine)=>{ let at=add(b.c,c()); for (let k=0;k<4;k++){ if (this.attempt({c:at,lean:l,yaw:y,spine:s})){ return true; } if (this.who>=0){ shut.add(this.who); } walls.push(this.hit.n); at=this.who<0?mad(at,this.hit.n,Math.min(0.02,this.hit.deep)+gap):add(b.c,c()); if (dist(at,b.c)<1e-5){ return false; } } return false; };
      if (step(lean,yaw,spine)){ continue; }
      held=true; if (!step(b.lean,b.yaw) && len(go)>1e-5){ const d=norm(go); for (let k=0;k<4;k++){ const v=this.any(d); if (this.attempt({c:mad(b.c,v,Math.min(0.004,len(go)/n+0.001)),lean:mad(b.lean,[v[0],0,v[2]],-0.004),yaw:b.yaw+(this.rnd()-0.5)*0.01})){ break; } } }
      if (len(ds)>1e-6){ this.attempt({spine}); }
      if (len(dl)>1e-6){ this.attempt({c:b.c,lean,yaw:b.yaw}); }
      if (Math.abs(dy)>1e-6){ this.attempt({c:b.c,lean:b.lean,yaw}); }
    }
    return {walls,held,shut};
  }
  reach(l,pose,curls,sway=0){
    const old=this.now[l.i],from=old.end.pose,n=Math.max(1,Math.ceil(Math.max(dist(from.p,pose.p),0.12*dist(from.fwd,pose.fwd),0.12*dist(from.n,pose.n))/(l.hand?0.015:0.034))),others=this.now.map((o,i)=>i===l.i?null:o); let blocked=false;
    for (let i=0;i<n;i++){
      const at=this.now[l.i],e=at.end.pose,k=1/(n-i),turn={n:norm(lerp(e.n,pose.n,k)),fwd:norm(lerp(e.fwd,pose.fwd,k))},p=lerp(e.p,pose.p,k),fingers=at.end.curls.map((c,q)=>c+clamp(curls[q]-c,-0.08,0.05)),go=(x,cs=fingers)=>this.ease(l,x,cs,at.bend+sway,this.trunk,others);
      const j=go({p,...turn}); if (j){ this.now[l.i]=j; continue; }
      blocked=true; this.why[l.i]=this.hit.n; const next=go({...e,p})||go({...turn,p:e.p})||go(e); if (!next){ break; } this.now[l.i]=next;
    }
    return blocked;
  }
  seek(l,goals){
    const old=this.now[l.i],others=this.now.filter((_,i)=>i!==l.i),b=this.b,lo=l.hand?-0.9:-0.35,hi=l.hand?1.7:1.25,key=24+l.i,curls=[0,0,0,0]; let s=l.search;
    const good=(x,s)=>{ const e=this.end(l,{p:x.slice(0,3),n:norm(lerp(s.a.n,s.z.n,x[4]/0.15)),fwd:norm(lerp(s.a.fwd,s.z.fwd,x[4]/0.15))},curls,key),j=e&&this.probe(l,e,x[3]/0.15,this.trunk,others); return j; };
    if (!s){
      s={a:old.end.pose,z:null,tree:[],n:0}; for (const g of goals){ s.z=g; for (const t of [0,0.4,-0.3,0.8,1.2]){ const x=[...g.p,clamp(t,lo,hi)*0.15,0.15]; if (dist(g.p,b.root(l))<(l.hand?0.62:0.95) && good(x,s)){ s.goal=x; break; } } if (s.goal){ break; } }
      if (!s.goal){ return false; } s.tree=[{x:[...old.end.pose.p,old.bend*0.15,0],up:-1}]; l.search=s;
    }
    const far=(x,y)=>Math.sqrt((x[0]-y[0])**2+(x[1]-y[1])**2+(x[2]-y[2])**2+(x[3]-y[3])**2+(x[4]-y[4])**2),root=b.root(l),R=l.hand?0.62:0.93;
    for (let k=0;k<6;k++){
      s.n++; let to=s.goal; if (this.rnd()>0.3){ const d=this.any(up),r=R*Math.cbrt(this.rnd()),v=this.rnd()<0.5?-1:1; to=[root[0]+d[0]*r*v,root[1]+d[1]*r*v,root[2]+d[2]*r*v,mixed(lo,hi,this.rnd())*0.15,this.rnd()*0.15]; }
      let i=0,best=9; s.tree.forEach((n,q)=>{ const d=far(n.x,to); if (d<best){ best=d; i=q; } });
      for (let q=0;q<12;q++){ const x=s.tree[i].x,d=far(x,to); if (d<1e-6){ break; } const y=x.map((v,a)=>v+(to[a]-v)*Math.min(1,0.025/d)); if (!good(y,s)){ break; } s.tree.push({x:y,up:i}); i=s.tree.length-1; }
      if (far(s.tree[i].x,s.goal)<1e-6){ const path=[]; for (let q=i;q>=0;q=s.tree[q].up){ const x=s.tree[q].x; path.unshift({p:x.slice(0,3),n:norm(lerp(s.a.n,s.z.n,x[4]/0.15)),fwd:norm(lerp(s.a.fwd,s.z.fwd,x[4]/0.15)),bend:x[3]/0.15}); } l.search=null; l.path=path; this.block[l.i]=0; return true; }
    }
    if (s.n>90){ l.search=null; } return true;
  }
  room(l,holds){
    const b=this.b,old=b.lean,over=b.over(); let r=null; for (const lean of over?[old,mul(over,0.5),mul(over,0.95)]:[old]){ b.lean=lean; r=this.fits(l,holds); if (r){ r.lean=lean; break; } } b.lean=old; return r;
  }
  fits(l,holds){
    const b=this.b,trunk=trunkCaps(this.at(),this.bag),f=b.face?mul(b.face.n,-1):forward(b.yaw),r=cross(f,up),rest=b.limbs.filter(o=>o!==l&&o.state==='planted'&&!o.offer),ends=holds.map(h=>this.end(l,b.tilt({...h,hand:false}),[],28)),lo=l.hand?0.6:0.92,o=b.other(l),rise=o.state==='planted'?clamp(o.p[1]+0.88-b.pelvis[1],-0.1,0.3):0,far=([x,y,z])=>Math.hypot(x,y-rise,z);
    for (const [x,y,z] of shifts.slice().sort((a,b)=>far(a)-far(b))){
      const d=add(mad(mul(r,x),f,z),[0,y,0]),at=o=>add(b.root(o),d); if (rest.some(o=>dist(at(o),this.now[o.i].b)>(o.hand?0.62:0.93))){ continue; }
      const t=trunk.map(([p,q,s])=>[add(p,d),add(q,d),s]); if (this.world(29,t).deep>1e-6){ continue; }
      const put=[]; if (!rest.every(o=>{ const j=[0,0.3,-0.3,0.7].map(k=>this.now[o.i].bend+k).reduce((a,k)=>a||this.probe(o,this.now[o.i].end,k,t,put,1e-6,this.now[o.i].over,at(o)),null); put.push(j); return j; })){ continue; }
      for (let k=0;k<holds.length;k++){ if (ends[k] && dist(at(l),holds[k].p)<lo+0.08 && [0.4,0,0.8,1.2,-0.3].some(q=>this.probe(l,ends[k],q,t,put,1e-6,0,at(l)))){ return {c:add(b.c,d),hold:holds[k]}; } }
    }
    return null;
  }
  measure(){
    const crowd=this.crowd; this.crowd=[]; let deep=this.world(4,this.trunk).deep; const all=this.now; this.now=[null,null,null,null];
    for (const l of this.b.limbs){ const o=all[l.i],e=this.end(l,o.end.pose,o.end.curls,20+l.i,9); deep=Math.max(deep,this.hit.deep); const j=this.probe(l,e,o.bend,this.trunk,all.filter((_,i)=>i<l.i),9); if (j){ const q={deep:0,n:up}; this.world(l.i,j.caps,q); pairs(j.caps,this.trunk,q,1); if (l.hand){ pairs([j.caps[0]],this.trunk.slice(4,8),q); } pairs(e.caps,this.trunk,q); for (const k of all.slice(0,l.i)){ pairs(j.caps,k.caps,q); pairs(e.caps,k.caps,q); pairs(j.caps,k.end.caps,q); pairs(e.caps,k.end.caps,q); } deep=Math.max(deep,q.deep); } }
    this.now=all; this.crowd=crowd; return deep;
  }
}
