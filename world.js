import {add,sub,mul,mad,cross,dot,norm,mix,clamp,smooth,random,noise} from './vec.js';
import {Soup} from './soup.js';
export const friction={paving:0.95,stone:0.95,dirt:0.85,grass:0.75,scree:0.6,wet:0.6,wood:0.9,wall:0.8,bark:0.9,tuft:0.85,cloth:0.7};
export const grab={bark:700,tuft:520,grass:240};
const degrees=Math.PI/180;
const keys=[
  {s:-40,y:-1,w:7,inner:32,outer:30,rough:0.10,mat:'grass'},
  {s:-14,y:0,w:7,inner:32,outer:30,rough:0.03,mat:'dirt'},
  {s:20,y:0,w:7,inner:36,outer:32,rough:0.03,mat:'dirt'},
  {s:26,y:0.5,w:1.5,inner:48,outer:42,rough:0.05,mat:'dirt'},
  {s:40,y:3.1,w:1.2,inner:55,outer:48,rough:0.09,mat:'dirt'},
  {s:49,y:4.2,w:1.3,inner:55,outer:50,rough:0.10,mat:'dirt'},
  {s:51,y:3.5,w:1.5,inner:55,outer:50,rough:0.06,mat:'wet'},
  {s:56,y:3.5,w:1.5,inner:55,outer:50,rough:0.06,mat:'wet'},
  {s:58,y:4.3,w:1.3,inner:60,outer:55,rough:0.08,mat:'dirt'},
  {s:72,y:7.2,w:1.2,inner:70,outer:62,rough:0.10,mat:'scree'},
  {s:75,y:7.4,w:0.9,inner:84,outer:84,rough:0.03,mat:'stone'},
  {s:76.5,y:7.4,w:0.3,inner:97,outer:87,rough:0.015,mat:'wet',bank:38},
  {s:80,y:7.45,w:0.26,inner:99,outer:88,rough:0.015,mat:'wet',bank:42},
  {s:81.6,y:7.5,w:0.26,inner:97,outer:88,rough:0.015,mat:'wet',bank:42},
  {s:81.65,y:5.6,w:0.26,inner:97,outer:88,rough:0.015,mat:'stone',bank:42},
  {s:82.0,y:5.6,w:0.26,inner:97,outer:88,rough:0.015,mat:'stone',bank:42},
  {s:82.05,y:7.5,w:0.26,inner:97,outer:88,rough:0.015,mat:'wet',bank:42},
  {s:86.5,y:7.5,w:0.3,inner:96,outer:87,rough:0.015,mat:'wet',bank:38},
  {s:88,y:7.5,w:1.4,inner:75,outer:75,rough:0.06,mat:'dirt'},
  {s:95.74,y:7.7,w:1.6,inner:82,outer:78,rough:0.05,mat:'dirt'},
  {s:95.75,y:7.72,w:1.6,inner:82,outer:78,rough:0.05,mat:'stone'},
  {s:96,y:10.2,w:1.6,inner:80,outer:78,rough:0.04,mat:'stone'},
  {s:98,y:10.35,w:1.5,inner:62,outer:62,rough:0.08,mat:'dirt'},
  {s:100.6,y:10.5,w:2.6,inner:58,outer:55,rough:0.07,mat:'dirt'},
  {s:101,y:10.7,w:3.1,inner:64,outer:58,rough:0.09,mat:'slab'},
  {s:106.2,y:18.1,w:3.1,inner:64,outer:58,rough:0.09,mat:'slab'},
  {s:106.6,y:18.3,w:2.6,inner:60,outer:55,rough:0.07,mat:'dirt'},
  {s:109.6,y:18.5,w:1.4,inner:55,outer:50,rough:0.07,mat:'dirt'},
  {s:111,y:18.6,w:0.9,inner:46,outer:46,rough:0.07,mat:'grass',bank:40},
  {s:119,y:19,w:0.9,inner:46,outer:46,rough:0.07,mat:'grass',bank:42},
  {s:120.4,y:19.1,w:1.3,inner:55,outer:55,rough:0.07,mat:'dirt'},
  {s:122.6,y:19.2,w:1.5,inner:60,outer:60,rough:0.06,mat:'dirt'},
  {s:123.3,y:15,w:1.5,inner:60,outer:60,rough:0.12,mat:'stone'},
  {s:126.3,y:15,w:1.5,inner:60,outer:60,rough:0.12,mat:'stone'},
  {s:127,y:19.3,w:1.6,inner:60,outer:60,rough:0.06,mat:'dirt'},
  {s:129.2,y:19.4,w:2.4,inner:62,outer:58,rough:0.07,mat:'dirt'},
  {s:129.6,y:19.7,w:2.8,inner:68,outer:60,rough:0.09,mat:'slab'},
  {s:134.6,y:29,w:2.8,inner:68,outer:60,rough:0.09,mat:'slab'},
  {s:135,y:29.2,w:2.4,inner:60,outer:55,rough:0.07,mat:'dirt'},
  {s:139,y:29.4,w:1.5,inner:58,outer:55,rough:0.08,mat:'dirt'},
  {s:152,y:26.4,w:1.2,inner:52,outer:50,rough:0.11,mat:'scree'},
  {s:160,y:24.4,w:1.6,inner:45,outer:42,rough:0.08,mat:'dirt'},
  {s:166,y:24,w:7,inner:34,outer:32,rough:0.03,mat:'dirt'},
  {s:194,y:24,w:7,inner:32,outer:30,rough:0.03,mat:'dirt'},
  {s:222,y:25,w:7,inner:32,outer:30,rough:0.10,mat:'grass'},
];
const at=s=>{
  let i=keys.findIndex(k=>k.s>=s); i=clamp(i,1,keys.length-1);
  const a=keys[i-1],b=keys[i],t=clamp((s-a.s)/(b.s-a.s),0,1),e=t*t*(3-2*t),m=f=>mix(a[f]||0,b[f]||0,e);
  return {s,y:mix(a.y,b.y,t),w:m('w'),inner:m('inner'),outer:m('outer'),rough:m('rough'),bank:Math.tan(m('bank')*degrees),mat:t<0.5?a.mat:b.mat};
};
export const centre=s=>2.6*Math.sin(s*0.047)*smooth(16,40,s)*(1-smooth(146,166,s));
export const trail=(s,x=0)=>{ const k=at(s); return [centre(s)+x,k.y+clamp(x,-k.w,k.w)*k.bank,-s]; };
const ground=(mat,k,s)=>{ const e=k+0.25*noise(k*2,s*0.7,3); return mat!=='slab'?mat:e<-0.36?'grass':e>0.38?'dirt':'stone'; };
const palette={grass:[0.33,0.40,0.19],dirt:[0.43,0.33,0.23],scree:[0.47,0.44,0.40],stone:[0.50,0.48,0.45],wet:[0.24,0.25,0.25],cliff:[0.52,0.49,0.45]};
const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const spread=[0.12,0.25,0.4,0.55,0.7,0.85,1,1.15,1.3,1.45,1.6,1.8,2.05,2.4,3,4,5.5,8,12,18,27,40,58];
const sheet=soup=>{
  const rows=[];
  for (let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i],far=a.w>5&&b.w>5,step=far?0.8:(b.inner>80||a.inner>80?0.16:0.26);
    const n=Math.max(1,Math.ceil(Math.hypot(b.s-a.s,b.y-a.y)/step));
    for (let k=0;k<n;k++){ rows.push(at(a.s+(b.s-a.s)*k/n)); }
  }
  const grid=rows.map((r,i)=>{
    const q=rows[Math.min(i+1,rows.length-1)],p=rows[Math.max(i-1,0)],l=Math.hypot(q.s-p.s,q.y-p.y);
    const lift=[0,(q.s-p.s)/l,(q.y-p.y)/l],cells=[];
    const put=(x,y,out,amp,mat)=>{
      const base=[centre(r.s)+x,y,-r.s],b=noise(base[0]*1.9,base[1]*1.9,base[2]*1.9)*0.65+noise(base[0]*5.3,base[1]*5.3,base[2]*5.3)*0.35;
      cells.push({p:mad(base,out,b*amp),mat});
    };
    const side=(sign,angle)=>{
      let x=r.w,y=r.y+sign*r.w*r.bank,before=0; const list=[];
      for (const d of spread){
        const steep=d>6?Math.min(angle,sign>0?44:40):angle,a=mix(angle,steep,smooth(5,14,d))*degrees;
        x+=Math.cos(a)*(d-before); y+=sign*Math.sin(a)*(d-before); before=d;
        const rough=mix(r.rough*0.8,0.9,smooth(2.2,16,d));
        list.push([sign*x,y,[-Math.sin(a),Math.cos(a),0],rough,angle>58&&d<9?'cliff':'grass']);
      }
      return list;
    };
    const outer=side(-1,r.outer).reverse(),inner=side(1,r.inner);
    outer.forEach(o=>put(...o));
    for (let j=0;j<=16;j++){ const k=j/16*2-1; put(k*r.w,r.y+k*r.w*r.bank,lift,r.rough*(1-0.6*smooth(0.8,1,Math.abs(k))),ground(r.mat,k,r.s)); }
    inner.forEach(o=>put(...o));
    return cells;
  });
  const tint=c=>{ const n=noise(c.p[0]*0.7,c.p[1]*0.7,c.p[2]*0.7),m=noise(c.p[0]*3,c.p[1]*3,c.p[2]*3); return shade(palette[c.mat],1+0.16*n+0.1*m); };
  for (let i=1;i<grid.length;i++){
    for (let j=1;j<grid[i].length;j++){
      const a=grid[i-1][j-1],b=grid[i-1][j],c=grid[i][j-1],d=grid[i][j],mat=m=>m.mat==='cliff'?'stone':m.mat;
      const put=(x,y,z)=>soup.tri(x.p,y.p,z.p,mat(x),[...tint(x),...tint(y),...tint(z)]);
      if ((i+j)%2){ put(a,b,c); put(b,d,c); } else { put(a,b,d); put(a,d,c); }
    }
  }
};
const ico=(()=>{
  const g=(1+Math.sqrt(5))/2,v=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(norm);
  const f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(t=>t.map(i=>v[i]));
  const split=([a,b,c])=>{ const ab=norm(add(a,b)),bc=norm(add(b,c)),ca=norm(add(c,a)); return [[a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]]; };
  return f.flatMap(split);
})();
const rock=(soup,c,r,seed,mat='stone',tone=1)=>{
  const turn=seed*2.4,cs=Math.cos(turn),sn=Math.sin(turn);
  const move=d=>{
    const k=1+0.2*noise(d[0]*1.7+seed*7,d[1]*1.7,d[2]*1.7),x=d[0]*k*r[0],y=clamp(d[1]*k,-1,0.62+0.05*d[0])*r[1],z=d[2]*k*r[2];
    return [c[0]+x*cs+z*sn,c[1]+y,c[2]-x*sn+z*cs];
  };
  const base=shade(palette[{wet:'scree',tuft:'grass'}[mat]||'stone'],tone*(0.92+0.2*(seed*0.618%1)));
  for (const [a,b,d] of ico){ soup.tri(move(a),move(b),move(d),mat,shade(base,1+0.08*noise(a[0]*9+seed,a[1]*9,a[2]*9))); }
};
const box=(soup,c,size,yaw,color,mat='wood',solid=true,taper=1)=>{
  const cs=Math.cos(yaw),sn=Math.sin(yaw),v=(x,y,z)=>{
    const k=y>0?taper:1,a=x*size[0]/2*k,b=z*size[2]/2*k; return [c[0]+a*cs+b*sn,c[1]+y*size[1]/2,c[2]-a*sn+b*cs];
  };
  const quad=(a,b,d,e,k)=>{ soup.tri(a,b,d,mat,shade(color,k),solid); soup.tri(a,d,e,mat,shade(color,k),solid); };
  quad(v(-1,1,1),v(1,1,1),v(1,1,-1),v(-1,1,-1),1.06); quad(v(-1,-1,-1),v(1,-1,-1),v(1,-1,1),v(-1,-1,1),0.8);
  quad(v(-1,-1,1),v(1,-1,1),v(1,1,1),v(-1,1,1),1); quad(v(1,-1,-1),v(-1,-1,-1),v(-1,1,-1),v(1,1,-1),1);
  quad(v(1,-1,1),v(1,-1,-1),v(1,1,-1),v(1,1,1),0.94); quad(v(-1,-1,-1),v(-1,-1,1),v(-1,1,1),v(-1,1,-1),0.94);
};
const pole=(soup,a,b,r1,r2,mat,color,n=7)=>{
  const y=norm(sub(b,a)),x=norm(cross(y,Math.abs(y[1])<0.9?[0,1,0]:[1,0,0])),z=cross(x,y),ring=(c,r)=>Array.from({length:n},(_,i)=>{ const t=i/n*6.283; return mad(mad(c,x,Math.cos(t)*r),z,Math.sin(t)*r); });
  const p=ring(a,r1),q=ring(b,r2),face=(u,v,w,out,k)=>{ const good=dot(cross(sub(v,u),sub(w,u)),out)>0; soup.tri(u,good?v:w,good?w:v,mat,shade(color,k)); };
  for (let i=0;i<n;i++){ const j=(i+1)%n,out=sub(p[i],a),k=0.9+0.2*(i%2); face(p[i],p[j],q[j],out,k); face(p[i],q[j],q[i],out,k); face(a,p[i],p[j],mul(y,-1),0.8); face(b,q[i],q[j],y,1.2); }
};
const house=(soup,c,w,h,d,yaw,rnd)=>{
  const cs=Math.cos(yaw),sn=Math.sin(yaw),g=(x,y,z)=>[c[0]+x*cs+z*sn,c[1]+y,c[2]-x*sn+z*cs];
  const plaster=shade([0.74,0.67,0.54],0.88+rnd()*0.2),timber=[0.24,0.16,0.10],stone=[0.47,0.45,0.41];
  box(soup,g(0,0.2,0),[w+0.2,1.6,d+0.2],yaw,stone,'wall');
  box(soup,g(0,0.6+h/2,0),[w,h,d],yaw,plaster,'wall');
  const top=0.6+h,ridge=top+d*0.42,o=0.45,tile=shade([0.40,0.20,0.13],0.85+rnd()*0.3);
  const tri=(a,b,e,k,m)=>soup.tri(a,b,e,'wood',shade(k,m));
  const e1=g(-w/2-o,top-0.18,d/2+o),e2=g(w/2+o,top-0.18,d/2+o),e3=g(w/2+o,top-0.18,-d/2-o),e4=g(-w/2-o,top-0.18,-d/2-o),r1=g(-w/2-o,ridge,0),r2=g(w/2+o,ridge,0);
  tri(e1,e2,r2,tile,1); tri(e1,r2,r1,tile,1); tri(e3,e4,r1,tile,0.8); tri(e3,r1,r2,tile,0.8);
  tri(e2,e1,e4,timber,0.8); tri(e2,e4,e3,timber,0.8); tri(e2,e3,r2,plaster,0.9); tri(e4,e1,r1,plaster,0.9);
  for (const x of [-1,-0.33,0.33,1]){ box(soup,g(x*(w/2-0.08),0.6+h/2,d/2+0.02),[0.16,h,0.08],yaw,timber,'wood',false); }
  for (const y of [1.05,0.6+h*0.62,top-0.2]){ box(soup,g(0,y,d/2+0.02),[w,0.14,0.07],yaw,timber,'wood',false); }
  box(soup,g(0,1.35,d/2+0.09),[0.95,1.9,0.1],yaw,[0.30,0.17,0.09],'wood',false);
  for (const x of [-w*0.33,w*0.33]){ box(soup,g(x,2.1,d/2+0.04),[0.7,0.75,0.08],yaw,[0.10,0.11,0.13],'wood',false); box(soup,g(x,1.68,d/2+0.12),[0.9,0.08,0.2],yaw,timber,'wood',false); }
};
const stall=(soup,c,yaw,cloth)=>{
  const cs=Math.cos(yaw),sn=Math.sin(yaw),g=(x,y,z)=>[c[0]+x*cs+z*sn,c[1]+y,c[2]-x*sn+z*cs],wood=[0.42,0.28,0.17];
  box(soup,g(0,0.82,0),[2.4,0.08,0.9],yaw,wood);
  for (const [x,z] of [[-1.1,-0.35],[1.1,-0.35],[-1.1,0.35],[1.1,0.35]]){ box(soup,g(x,0.4,z),[0.09,0.8,0.09],yaw,wood); }
  for (const x of [-1.15,1.15]){ box(soup,g(x,1.25,-0.42),[0.08,2.5,0.08],yaw,wood); box(soup,g(x,1.1,0.55),[0.07,2.2,0.07],yaw,wood); }
  for (let i=0;i<8;i++){
    const a=-1.3+i*0.325,b=a+0.325,k=i%2?cloth:[0.80,0.74,0.62];
    for (const [p,q,r] of [[g(a,2.5,-0.6),g(a,2.15,0.8),g(b,2.15,0.8)],[g(a,2.5,-0.6),g(b,2.15,0.8),g(b,2.5,-0.6)]]){ soup.tri(p,q,r,'wood',k,false); soup.tri(p,r,q,'wood',shade(k,0.7),false); }
  }
  const tones=[[0.86,0.72,0.35],[0.80,0.80,0.78],[0.36,0.44,0.62],[0.35,0.34,0.36]];
  for (let i=0;i<10;i++){ box(soup,g(-1+i*0.22,0.95,(i%3-1)*0.24),[0.18,0.18,0.18],yaw+i,tones[i%4],'wood',false,0.8); }
  box(soup,g(-1.7,0.28,0.1),[0.6,0.56,0.6],yaw+0.2,wood); box(soup,g(1.75,0.22,-0.1),[0.5,0.44,0.7],yaw-0.3,wood);
};
const tree=(soup,c,h,rnd)=>{
  const ring=(y,r,k,n=7)=>Array.from({length:n},(_,i)=>{ const a=i/n*6.283+k; return [c[0]+Math.cos(a)*r,c[1]+y,c[2]-Math.sin(a)*r]; });
  const trunk=ring(-0.4,0.16+h*0.012,0),tip=[c[0],c[1]+h*0.9,c[2]];
  trunk.forEach((p,i)=>soup.tri(p,trunk[(i+1)%7],tip,'bark',[0.25,0.17,0.11]));
  const green=shade([0.13,0.23,0.13],0.8+rnd()*0.5);
  for (let k=0;k<5;k++){
    const y=h*(0.2+k*0.155),r=h*0.21*(1-k*0.17),a=ring(y,r,k+rnd()),t=[c[0],c[1]+y+h*0.27,c[2]],u=[c[0],c[1]+y+h*0.05,c[2]];
    a.forEach((p,i)=>{ const q=a[(i+1)%7],s=0.8+0.12*k+(i%2)*0.12; soup.tri(p,q,t,'wood',shade(green,s),false); soup.tri(q,p,u,'wood',shade(green,0.5),false); });
  }
};
export const makeWorld=()=>{
  const soup=new Soup(),rnd=random(1604); sheet(soup);
  const village=(s0,s1,y,cloth)=>{
    for (let s=s0;s<s1;s+=0.62){
      for (let x=-2.3;x<2.3;x+=0.58){
        const j=()=>(rnd()-0.5)*0.05,h=0.035+rnd()*0.018;
        box(soup,[x+0.29+j()+(Math.round(s/0.62)%2)*0.12,y+h-0.06,-s-0.31+j()],[0.55,0.12,0.58],(rnd()-0.5)*0.07,shade([0.50,0.48,0.45],0.82+rnd()*0.34),'paving',true,0.95);
      }
    }
    const m=(s0+s1)/2;
    for (const [s,x,yaw,w,h] of [[m-9,5.4,-Math.PI/2,6,2.9],[m+1,5.6,-Math.PI/2,7,3.4],[m+9.5,5.4,-Math.PI/2,5.5,2.7],[m-8,-5.5,Math.PI/2,6.5,3.2],[m+7,-5.6,Math.PI/2,6,2.8]]){ house(soup,[x,y,-s],w,h,3.8,yaw,rnd); }
    stall(soup,[-3.6,y,-m],Math.PI/2,cloth);
    return [-3.6,y,-m];
  };
  const bench=(x,y,z)=>{ box(soup,[x,y+0.44,z],[0.4,0.06,1.5],0,[0.40,0.27,0.17]); for (const k of [-0.6,0.6]){ box(soup,[x,y+0.2,z+k],[0.34,0.44,0.1],0,[0.33,0.22,0.14]); } };
  bench(2.78,0,-3); bench(-2.9,24,-173);
  village(-13,20,0,[0.60,0.16,0.12]); village(166,192,24,[0.16,0.27,0.45]);
  let seed=1; const floor=(x,z)=>soupHeight(x,z),soupHeight=(x,z)=>trail(-z,x-centre(-z))[1];
  const place=(s,x,r,sink=0.35,mat='stone')=>{ const c=trail(s,x); rock(soup,[c[0],floor(c[0],c[2])+r[1]*(0.62-1)*sink+r[1]*0.1,c[2]],r,seed++,mat); };
  for (let i=0;i<70;i++){ const s=27+rnd()*21,w=at(s).w,r=0.07+rnd()*rnd()*0.28; place(s,(rnd()*2-1)*w*1.05,[r*(1+rnd()*0.5),r*0.7,r],0.4); }
  for (let i=0;i<9;i++){ const s=50.7+i*0.66,r=0.27+rnd()*0.08; const c=trail(s,(i%2?0.16:-0.16)+(rnd()-0.5)*0.12); rock(soup,[c[0],3.62,c[2]],[r*1.1,0.42,r],seed++,'stone',0.85); }
  for (let i=0;i<34;i++){ const s=50.4+rnd()*6.2,side=rnd()<0.5?-1:1,r=0.1+rnd()*0.22; place(s,side*(0.65+rnd()*0.9),[r*1.2,r*0.8,r],0.4,'wet'); }
  for (let i=0;i<24;i++){
    const s=58.8+i*0.56,c=trail(s,(rnd()-0.5)*0.5),rise=[0,0.16,0.3][i%3]+rnd()*0.1;
    rock(soup,[c[0],c[1]+rise-0.12,c[2]],[0.75+rnd()*0.35,0.4,0.42+rnd()*0.1],seed++);
  }
  for (let i=0;i<46;i++){ const s=58.5+rnd()*15,r=0.12+rnd()*0.3; place(s,(rnd()<0.5?-1:1)*(0.6+rnd()*0.7),[r*1.2,r,r],0.2); }
  for (let s=75.6;s<88;s+=0.27){
    for (const y of [0.8,1.15]){
      const w=at(s),r=0.075+rnd()*0.035,h=y+(rnd()-0.5)*0.2,level=(s>81.4&&s<82.2?7.5:w.y)+w.w*w.bank;
      rock(soup,[centre(s)+w.w+h*Math.cos(w.inner*degrees)+0.015,level+h,-s+(rnd()-0.5)*0.12],[r,r*0.75,r*1.6],seed++);
    }
  }
  for (const [s0,s1,h] of [[77.2,79.6,1.02],[80.9,82.9,1.08],[84,86,0.95]]){
    const on=(s,k)=>{ const w=at(s),y=h+0.07*Math.sin(s*5); return [centre(s)+w.w+y*Math.cos(w.inner*degrees)-0.045-k,(s>81.4&&s<82.2?7.5:w.y)+w.w*w.bank+y,-s]; };
    let a=on(s0-0.15,-0.12); for (let s=s0;s<=s1+0.01;s+=0.2){ const b=on(s,s>s1-0.1?-0.12:0); pole(soup,a,b,0.034,0.032,'bark',[0.36,0.25,0.16]); a=b; }
  }
  for (let y=0.3;y<2.45;y+=0.33){
    for (let x=-1.35;x<1.4;x+=0.4){
      const r=0.075+rnd()*0.045,jx=x+(rnd()-0.5)*0.2,jy=y+(rnd()-0.5)*0.12,s=95.75+0.25*jy/2.5;
      rock(soup,[centre(s)+jx,7.7+jy,-s+0.02],[r*1.5,r*0.8,r*1.15],seed++,'stone',1.08);
    }
  }
  const clumps=[],tuft=(s,x,r)=>{ const c=trail(s,x); rock(soup,[c[0],c[1]+r*0.25,c[2]],[r,r*0.9,r],seed++,'tuft'); clumps.push([...c,r]); };
  const sapling=(s,x,h)=>{ const c=trail(s,x),t=[c[0]+(rnd()-0.5)*0.15,c[1]+h,c[2]]; pole(soup,[c[0],c[1]-0.3,c[2]],t,0.055,0.035,'bark',[0.36,0.27,0.18]); for (let k=0;k<3;k++){ const y=t[1]-0.35+k*0.3,r=0.55-k*0.14,g=shade([0.24,0.35,0.15],0.8+rnd()*0.4),ring=Array.from({length:7},(_,i)=>{ const a=i/7*6.283+k; return [t[0]+Math.cos(a)*r,y+(i%2)*0.08,t[2]-Math.sin(a)*r]; }); ring.forEach((p,i)=>{ const q=ring[(i+1)%7]; soup.tri(p,q,[t[0],y+0.42,t[2]],'bark',shade(g,0.9+0.2*(i%2)),false); soup.tri(q,p,[t[0],y+0.05,t[2]],'bark',shade(g,0.55),false); }); } };
  const root=(s,x,l)=>{ let a=trail(s,x); for (let k=0;k<4;k++){ const b=trail(s+(k+1)*l/4,x+(rnd()-0.5)*0.3); pole(soup,mad(a,[0,1,0],k%2?0.05:-0.02),mad(b,[0,1,0],k%2?-0.02:0.05),0.045,0.04,'bark',[0.33,0.23,0.15]); a=b; } };
  for (const [s0,s1,w] of [[101.1,106.1,2.7],[129.7,134.5,2.4]]){
    for (let s=s0;s<s1;s+=0.21){
      for (let k=0;k<2;k++){ const x=(k?0.5:-0.5)+(rnd()-0.5)*0.9,r=0.075+rnd()*0.05,c=trail(s+rnd()*0.1,x); rock(soup,[c[0],c[1]+0.01,c[2]],[r*1.5,r,r*1.2],seed++,'stone',1.1); }
      tuft(s+rnd()*0.1,-w*(0.45+0.5*rnd()),0.09+rnd()*0.05); if (rnd()<0.6){ tuft(s,-w*(0.45+0.5*rnd()),0.08+rnd()*0.05); }
    }
    for (let s=s0;s<s1-0.9;s+=0.42){ root(s,w*(0.5+0.4*rnd()),0.9); if (rnd()<0.5){ sapling(s+0.2,w*(0.45+0.5*rnd()),1.3+rnd()*0.8); } }
  }
  for (let s=111;s<119.4;s+=0.55){ tuft(s,0.35+rnd()*0.5,0.1+rnd()*0.05); tuft(s+0.25,-0.5+rnd()*0.7,0.08+rnd()*0.05); if (Math.round(s/0.55)%2){ sapling(s,0.55+rnd()*0.2,1.6+rnd()*0.6); } }
  const span=(x,y,r1,r2,s0,s1)=>pole(soup,[centre(s0)+x,y,-s0],[centre(s1)+x,y+0.08,-s1],r1,r2,'bark',[0.35,0.26,0.18],10);
  span(-0.1,19.16,0.21,0.17,121.7,127.9); span(0.42,20.05,0.075,0.05,122,127.7);
  for (const s of [122,127.7]){ const c=trail(s,0.42); pole(soup,mad(c,[0,1,0],-0.3),[c[0],20.14,c[2]],0.06,0.05,'bark',[0.35,0.26,0.18]); }
  for (let i=0;i<120;i++){ const s=137+rnd()*22,w=at(s).w,r=0.05+rnd()*rnd()*0.3; place(s,(rnd()*2-1)*w*1.1,[r*(1+rnd()*0.6),r*0.7,r],0.4); }
  const trees=[],early=new Soup(); early.pos=[...soup.pos]; early.mat=[...soup.mat]; early.solid=[...soup.solid]; early.build();
  for (let i=0;i<520 && trees.length<230;i++){
    const s=-30+rnd()*245,k=at(s),side=rnd()<0.5?-1:1,x=centre(s)+side*(k.w+3+rnd()*30),y=early.supports(x,-s).at(-1);
    if (!y || y.n[1]<0.62){ continue; }
    trees.push([x,y.y,-s]); tree(soup,[x,y.y,-s],4+rnd()*6,rnd);
  }
  const tufts=[];
  for (let i=0;i<13000 && tufts.length<6000;i++){
    const s=-14+rnd()*208,k=at(s),x=centre(s)+(rnd()<0.5?-1:1)*(k.w*(k.bank||k.mat==='slab'?rnd():0.86+0.14*rnd())+rnd()*rnd()*9),h=early.supports(x,-s).at(-1);
    if (h && h.mat==='grass'){ tufts.push([x,h.y,-s,rnd()]); }
  }
  for (const p of folk){ const c=trail(p.s,p.x); p.at=c; pole(soup,mad(c,[0,1,0],0.02),mad(c,[0,1,0],1.36),0.2,0.12,'cloth',p.coat); }
  return {soup:soup.build(),tufts,clumps,folk,water:{y:3.78,s0:49.9,s1:57.1}};
};
export const folk=[
  {s:3.2,x:-1.75,good:'cheese',sells:true,price:4,coat:[0.24,0.32,0.38]},{s:8.2,x:1.9,good:'cloth',sells:true,price:9,coat:[0.42,0.30,0.16],skirt:true},
  {s:12.5,x:-1.9,good:'salt',sells:false,price:14,coat:[0.30,0.36,0.22]},{s:16.5,x:1.8,good:'nails',sells:false,price:20,coat:[0.35,0.16,0.14],skirt:true},
  {s:137.6,x:0.85,good:'cheese',sells:false,price:12,coat:[0.40,0.36,0.28]},
  {s:170,x:1.8,good:'cheese',sells:false,price:9,coat:[0.45,0.34,0.14],skirt:true},{s:174.5,x:-1.8,good:'cloth',sells:false,price:17,coat:[0.20,0.26,0.36]},
  {s:180,x:-1.75,good:'salt',sells:true,price:6,coat:[0.38,0.20,0.22],skirt:true},{s:184,x:1.9,good:'nails',sells:true,price:11,coat:[0.27,0.27,0.25]}
];
export const places=[
  {name:'Village bench',s:3,x:2.38,yaw:Math.PI/2,seat:true},{name:'Lower village',s:3,x:0,yaw:0},{name:'Stony trail',s:27,x:0,yaw:0},{name:'Stream',s:49.3,x:0,yaw:0},
  {name:'Boulders',s:58,x:0,yaw:0},{name:'Slanting ledge',s:74.6,x:0.2,yaw:0},{name:'Rock wall',s:94.9,x:0,yaw:0},{name:'First scramble',s:100.2,x:0,yaw:0},
  {name:'Grass traverse',s:109.8,x:0,yaw:0},{name:'Fallen trunks',s:121.4,x:-0.1,yaw:0},{name:'Second scramble',s:128.8,x:0,yaw:0},{name:'Upper village',s:168,x:0,yaw:0}
];
