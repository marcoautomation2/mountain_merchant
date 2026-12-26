import {sub,mul,mad,dist,norm,flat,mix,clamp,smooth,noise,cross} from './vec.js';
import {palette,shade,rock,box,pole,house,tree,bench,log} from './props.js';
const places={mill:[-72,-2.4,-60],bridge:[-58,7,-125],shepherds:[-150,12.5,-95],fishers:[-131,-6.2,5]};
export const names={lower:'Lower village',upper:'Upper village',mill:'Mill',bridge:'Stonebridge',shepherds:'Shepherds',fishers:'Fishers'};
export const towns=[['lower',[0,0,-3.5]],['upper',[0,24,-179]],...Object.entries(places)].map(([id,p])=>({id,p,name:names[id]}));
const curve=(nodes,step)=>{
  const out=[]; for (let i=0;i<nodes.length-1;i++){
    const a=nodes[Math.max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[Math.min(nodes.length-1,i+2)],n=Math.ceil(dist(b,c)/step);
    for (let k=0;k<n;k++){ const t=k/n,p=[0,1,2].map(j=>0.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)); p[1]=mix(b[1],c[1],t); out.push(p); }
  }
  return [...out,nodes.at(-1)];
};
const {mill,bridge,shepherds,fishers}=places;
const road=(from,to,w,nodes)=>({from,to,w,pts:curve(nodes,1)});
export const roads=[
  road('lower','mill',1.5,[[0,0,-20.5],[-6.5,-0.08,-21.5],[-14,-1.1,-25],[-30,-3,-33],[-45,-3.7,-42],[-57,-3.6,-50],[-65,-2.7,-56],mill]),
  road('mill','bridge',1.3,[mill,[-79,-0.4,-76],[-73,2.4,-95],[-63,5.4,-112],bridge]),
  road('bridge','upper',1.3,[bridge,[-46,10.5,-138],[-33,14.5,-149],[-21,18.8,-157],[-10,22.4,-160.5],[-2,24.15,-163]]),
  road('lower','fishers',1.4,[[0,-0.03,13],[-8.5,-0.06,13.5],[-18,-1.4,14],[-45,-4,9],[-75,-6,4],[-98,-6.6,2],[-120,-6.5,3],fishers]),
  road('fishers','shepherds',1.2,[fishers,[-141,-4,-12],[-147,-0.5,-30],[-148.6,1.25,-41],[-149.6,1.3,-51],[-151,4,-60],[-154,8.5,-76],shepherds]),
  road('shepherds','bridge',1.2,[shepherds,[-132,11.5,-108],[-112,8.7,-117],[-92,6.4,-121],[-72,6.7,-124],bridge]),
  road('mill','shepherds',1.2,[mill,[-88,-2,-62],[-108,-1.9,-62],[-124,2,-68],[-140,8,-80],shepherds]),
  road('mill','upper',1.1,[[-73,2.4,-95],[-55,3.4,-98],[-38,4.8,-99],[-24,6.8,-99.5],[-12,9,-99.5],[-3.6,10.4,-99.2]])
];
const river=(half,nodes)=>({half,pts:curve(nodes,1)});
export const rivers=[
  river(2.1,[[-95,15,-250],[-90,10,-180],[-82,5,-130],[-100,-1,-85],[-98,-3.4,-62],[-96,-5.4,-42],[-109,-8,2],[-100,-11,70]]),
  river(1.4,[[-230,11,-64],[-180,4.6,-55],[-149,0.9,-46],[-120,-3.2,-44],[-97,-5.3,-43]]),
  river(1.0,[[-9,-4.2,-53],[-25,-4.45,-51],[-51,-4.8,-46],[-72,-5.2,-36],[-97.5,-5.75,-37]])
];
const spans=[[0,2],[3,0],[5,0],[6,0]];
export const along=(line,x,z)=>{
  let best={d:1e9}; const p=line.pts;
  for (const i of line.near(x,z)){ const a=p[i],b=p[i+1],ex=b[0]-a[0],ez=b[2]-a[2],t=clamp(((x-a[0])*ex+(z-a[2])*ez)/(ex*ex+ez*ez),0,1),d=Math.hypot(a[0]+ex*t-x,a[2]+ez*t-z); if (d<best.d){ best={d,y:mix(a[1],b[1],t),i:i+t}; } }
  return best;
};
const reach=26,box8=12;
for (const l of [...roads,...rivers]){
  const cells=new Map(); l.pts.slice(0,-1).forEach((p,i)=>{ const r=Math.ceil(reach/box8)+1,cx=Math.floor(p[0]/box8),cz=Math.floor(p[2]/box8); for (let a=-r;a<=r;a++){ for (let b=-r;b<=r;b++){ const k=(cx+a)*1000+cz+b; if (!cells.has(k)){ cells.set(k,[]); } cells.get(k).push(i); } } });
  const none=[]; l.near=(x,z)=>cells.get(Math.floor(x/box8)*1000+Math.floor(z/box8))||none;
}
const level=(z,n)=>{ const p=rivers[0].pts; let i=p.findIndex(q=>q[2]>=z); i=clamp(i<0?p.length-1:i,1,p.length-1); const a=p[i-1],b=p[i],t=clamp((z-a[2])/(b[2]-a[2]),0,1); return mix(a[n],b[n],t); };
const blobs=[...Object.values(places).map(p=>({p,r:8.5})),{p:[0,-0.07,6],r:12},{p:[0,-0.07,-10],r:12},{p:[0,23.93,-171],r:11},{p:[0,23.93,-186],r:11}];
export const valley=(soup,rnd,passAt,centre)=>{
  const cap=(x,z)=>{ const s=-z,open=1-smooth(18,30,s)*(1-smooth(152,162,s)); return passAt(s).y-8+Math.max(0,-15-x)*0.9+open*14; };
  const base=(x,z)=>{
    const d=Math.abs(x-level(z,0)),far=Math.max(0,-172-x)*0.7+Math.max(0,z-42)*0.6+Math.max(0,-222-z)*0.6;
    return Math.min(level(z,1)+1.4+d*0.065+far+2.2*noise(x*0.045,3,z*0.045)*smooth(4,30,d)+0.8*noise(x*0.17,5,z*0.17),cap(x,z));
  };
  const height=(x,z)=>{
    let sum=1/150,h=base(x,z)*sum,mat='grass',fine=0; const w=(q,k=1)=>k*Math.max(0,1-q/24)**2/(q*q+0.03),put=(y,v)=>{ h+=y*v; sum+=v; };
    let wet=1; for (const r of rivers){ const a=along(r,x,z); if (a.d>reach){ continue; } wet=Math.min(wet,smooth(r.half+0.5,r.half+1.7,a.d)); put(a.y+mix(-0.42,0.5,smooth(r.half-0.7,r.half+0.9,a.d)),w(Math.max(0,a.d-r.half-0.9))); if (a.d<r.half+0.15){ mat='wet'; } if (a.d<r.half+2){ fine=3; } }
    for (const r of roads){ const a=along(r,x,z); if (a.d>reach){ continue; } put(a.y,w(Math.max(0,a.d-r.w),wet)); if (a.d<r.w*0.8+0.25*noise(x*0.9,1,z*0.9) && mat!=='wet'){ mat='dirt'; } if (a.d<r.w+2){ fine=5; } }
    for (const b of blobs){ const d=Math.hypot(x-b.p[0],z-b.p[2]); if (d<b.r+24){ put(b.p[1],w(Math.max(0,d-b.r),wet*0.03)); } if (d<b.r*0.55+noise(x*0.6,2,z*0.6) && mat==='grass'){ mat='dirt'; } }
    const near=mat==='dirt'?0.05:0.13; const s=-z,pass=s>24&&s<158?passAt(s):null,most=pass?Math.min(pass.y,passAt(s-2).y,passAt(s+2).y)-0.3+Math.max(0,centre(s)-x-pass.w-1)*1.2:99; return {y:Math.min(most,h/sum+near*(0.65*noise(x*1.6,7,z*1.6)+0.35*noise(x*4.1,8,z*4.1))),mat,fine};
  };
  const x0=-202,z0=-232,nx=105,nz=146,size=2,memo=new Map(),at=(x,z)=>{ const k=Math.round((x+300)*1000)*1e7+Math.round((z+300)*1000); let v=memo.get(k); if (!v){ v=height(x,z); v.p=[x,v.y,z]; memo.set(k,v); } return v; };
  const subs=[]; for (let j=0;j<nz;j++){ for (let i=0;i<nx;i++){ let f=1; for (const [a,b] of [[0,0],[1,0],[0,1],[1,1],[0.5,0.5]]){ f=Math.max(f,at(x0+(i+a)*size,z0+(j+b)*size).fine); } subs.push(f); } }
  const parts=(i,j)=>i<0||j<0||i>=nx||j>=nz?1:subs[j*nx+i];
  const tint=v=>{ const p=v.p,n=noise(p[0]*0.13,1,p[2]*0.13),m=noise(p[0]*1.7,p[1],p[2]*1.7); return shade(palette[v.mat],1+0.16*n+0.12*m); };
  for (let j=0;j<nz;j++){
    for (let i=0;i<nx;i++){
      const n=parts(i,j),X=x0+i*size,Z=z0+j*size,g=[];
      const edge=(a,b,m)=>{ if (m>=n){ return at(X+a*size,Z+b*size); } const alongX=b===0||b===1,t=alongX?a:b,k=Math.min(m-1,Math.floor(t*m+1e-9)),f=t*m-k,q=u=>alongX?at(X+u/m*size,Z+b*size):at(X+a*size,Z+u/m*size),u=q(k),v=q(k+1); return {...at(X+a*size,Z+b*size),p:[X+a*size,mix(u.p[1],v.p[1],f),Z+b*size]}; };
      for (let b=0;b<=n;b++){ for (let a=0;a<=n;a++){ const m=a===0&&b>0&&b<n?parts(i-1,j):a===n&&b>0&&b<n?parts(i+1,j):b===0&&a>0&&a<n?parts(i,j-1):b===n&&a>0&&a<n?parts(i,j+1):n; g.push(edge(a/n,b/n,m)); } }
      const tri=(a,b,c)=>{ const flatness=norm(cross(sub(b.p,a.p),sub(c.p,a.p)))[1],k=a.mat==='grass'&&flatness<0.66?'stone':a.mat,col=v=>k==='stone'?shade(palette.stone,0.95+0.2*noise(v.p[0],v.p[1],v.p[2])):tint(v); soup.tri(a.p,b.p,c.p,k,[...col(a),...col(b),...col(c)]); };
      for (let b=0;b<n;b++){ for (let a=0;a<n;a++){ const p=g[b*(n+1)+a],q=g[b*(n+1)+a+1],r=g[(b+1)*(n+1)+a],s=g[(b+1)*(n+1)+a+1]; if ((a+b+i+j)%2){ tri(p,r,q); tri(q,r,s); } else { tri(p,r,s); tri(p,s,q); } } }
    }
  }
  const ground=(x,z)=>height(x,z).y,free=(x,z,road,water)=>roads.every(r=>along(r,x,z).d>road+r.w) && rivers.every(r=>along(r,x,z).d>water+r.half);
  let seed=5000; const rests=[],folk=[],signs=[];
  for (const [a,b] of spans){
    const r=roads[a],w=rivers[b]; let best=0; r.pts.forEach((p,i)=>{ if (along(w,p[0],p[2]).d<along(w,r.pts[best][0],r.pts[best][2]).d){ best=i; } });
    const c=r.pts[best],dir=norm(flat(sub(r.pts[best+1],r.pts[best-1]))),side=[dir[2],0,-dir[0]],yaw=Math.atan2(dir[0],dir[2]); let l=1; while (along(w,c[0]+dir[0]*l,c[2]+dir[2]*l).d<w.half+2.3 || along(w,c[0]-dir[0]*l,c[2]-dir[2]*l).d<w.half+2.3){ l+=0.2; }
    const y0=ground(c[0]-dir[0]*l,c[2]-dir[2]*l),y1=ground(c[0]+dir[0]*l,c[2]+dir[2]*l),deck=t=>[c[0]+dir[0]*t,mix(y0,y1,(t+l)/(2*l))+0.09+0.3*(1-(t/l)**2),c[2]+dir[2]*t],n=Math.round(2*l/0.3);
    for (let k=0;k<n;k++){ const t=-l+(k+0.5)*2*l/n; box(soup,mad(deck(t),[0,1,0],-0.04),[1.7,0.08,2*l/n-0.012],yaw+(rnd()-0.5)*0.02,shade([0.45,0.32,0.2],0.85+rnd()*0.3)); }
    for (const s of [-0.9,0.9]){ for (const t of [-l*0.95,-l*0.5,0,l*0.5,l*0.95]){ const p=mad(deck(t),side,s); pole(soup,mad(p,[0,1,0],-0.7),mad(p,[0,1,0],1),0.05,0.045,'bark',[0.36,0.26,0.17]); } for (const [u,v] of [[-0.95,-0.5],[-0.5,0],[0,0.5],[0.5,0.95]]){ pole(soup,mad(mad(deck(u*l),side,s),[0,1,0],0.94),mad(mad(deck(v*l),side,s),[0,1,0],0.94),0.042,0.042,'bark',[0.42,0.31,0.2]); } pole(soup,mad(mad(deck(-l),side,s*0.8),[0,1,0],-0.17),mad(mad(deck(l),side,s*0.8),[0,1,0],-0.17),0.09,0.09,'bark',[0.33,0.24,0.16]); }
  }
  for (let k=0;k<9;k++){ const t=k/8,p=[mix(-148.75,-149.35,t)+(k%2?0.13:-0.13),1.02,mix(-43.6,-48.6,t)]; rock(soup,[p[0],p[1]-0.18,p[2]],[0.36,0.42,0.33],seed++,'stone',0.9); }
  for (const r of roads){
    for (let i=0;i<r.pts.length;i++){ const p=r.pts[i],o=(rnd()*2-1)*r.w*1.3,s=0.05+rnd()*rnd()*0.17,x=p[0]+(rnd()-0.5),z=p[2]+o; if (rnd()<0.5 && rivers.every(w=>along(w,x,z).d>w.half+1)){ rock(soup,[x,ground(x,z)+s*0.1,z],[s*1.3,s*0.7,s],seed++); } }
  }
  for (const w of rivers){ for (let i=4;i<w.pts.length-1;i+=2){ const p=w.pts[i],o=(rnd()*2-1)*(w.half+0.5),s=0.12+rnd()*0.3,x=p[0]+o,z=p[2]+(rnd()-0.5); if (Math.abs(z+46)<4&&x<-145&&x>-153||z>50||z<-225){ continue; } rock(soup,[x,ground(x,z)+s*0.15,z],[s*1.2,s*0.9,s],seed++,'stone',0.85); } }
  const rest=(x,y,z,yaw,make)=>{ const f=[-Math.sin(yaw),0,-Math.cos(yaw)]; make(soup,[x-f[0]*0.4,y,z-f[2]*0.4],yaw); rests.push({p:[x,y,z],yaw}); };
  const spot=(c,r,size,road,water,from)=>{ for (let k=0;k<288;k++){ if (k%72===0 && k){ r+=0.7; } const a=from+(k%2?-1:1)*Math.ceil(k%72/2)*0.0873,x=c[0]+Math.cos(a)*r,z=c[2]-Math.sin(a)*r; if (free(x,z,road,water) && taken.every(t=>Math.hypot(t[0]-x,t[1]-z)>t[2]+size)){ taken.push([x,z,size]); return [x,ground(x,z),z]; } } throw new Error('no room'); };
  const taken=[],trade={mill:[['bread',true,3,[0.62,0.55,0.42]],['nails',false,18,[0.30,0.26,0.36],true]],bridge:[['fish',false,9,[0.26,0.36,0.30]],['bread',false,7,[0.44,0.24,0.18],true]],shepherds:[['cheese',true,3,[0.46,0.42,0.34]],['salt',false,15,[0.24,0.30,0.40],true]],fishers:[['fish',true,4,[0.20,0.34,0.42]],['cloth',false,13,[0.42,0.34,0.20],true]]};
  for (const [id,c] of Object.entries(places)){
    let turn=rnd()*6; for (let k=0;k<3;k++){ const h=spot(c,8.8,3.6,3.7,3.8,turn+k*2.1); house(soup,h,5.2+rnd(),2.6+rnd()*0.7,3.6,Math.atan2(c[0]-h[0],c[2]-h[2]),rnd); }
    const b=spot(c,4.4,1,0.7,1.5,turn+1); rest(b[0],b[1],b[2],Math.atan2(-(c[0]-b[0]),-(c[2]-b[2])),bench);
    trade[id].forEach(([good,sells,price,coat,skirt],k)=>{ const p=spot(c,3.1,0.8,0.35,1.5,turn+2.4+k*2.2); folk.push({at:p,good,sells,price,coat,skirt}); });
    const s=spot(c,2.7,0.4,0.2,1,turn+4); signs.push({p:s,to:roads.filter(r=>r.from===id||r.to===id).map(r=>{ const k=r.from===id?6:r.pts.length-7; return {text:names[r.from===id?r.to:r.from],at:r.pts[k]}; })});
  }
  for (const [i,k] of [[1,30],[2,40],[3,55],[4,62],[5,48],[6,58],[7,42]]){ const p=roads[i].pts[k],q=roads[i].pts[k+1],d=norm(flat(sub(q,p))),n=[d[2],0,-d[0]],w=roads[i].w+0.75,s=height(p[0]+n[0]*(w+1.5),p[2]+n[2]*(w+1.5)).y>height(p[0]-n[0]*(w+1.5),p[2]-n[2]*(w+1.5)).y?1:-1,x=p[0]+n[0]*s*w,z=p[2]+n[2]*s*w; rest(x,ground(x,z),z,Math.atan2(n[0]*s,n[2]*s),log); }
  const trees=[],tufts=[]; for (const r of roads){ for (let i=8,s=1;i<r.pts.length-8;i+=5){ const a=r.pts[i],b=r.pts[i+3],d=norm(flat(sub(b,a))),n=[d[2]*s,0,-d[0]*s],o=r.w+1.05,x=a[0]+n[0]*o,z=a[2]+n[2]*o; if (Math.abs(b[1]-a[1])/dist(flat(a),flat(b))<0.12 || height(x,z).mat!=='grass' || !free(x,z,0.6,1.5) || rests.some(p=>Math.hypot(p.p[0]-x,p.p[2]-z)<3)){ continue; } s=-s; trees.push([x,ground(x,z),z]); tree(soup,[x,ground(x,z),z],9+rnd()*4,rnd,{toward:Math.atan2(n[2],-n[0])}); } } const beside=trees.length;
  for (let i=0;i<6000 && trees.length<330+beside;i++){ const x=-200+rnd()*192,z=-228+rnd()*280,h=height(x,z); if (h.mat!=='grass' || h.y>30 || x>-24&&z<-26&&z>-150 || Math.hypot(x,z+4)<24 || Math.hypot(x,z+179)<24 || noise(x*0.05,9,z*0.05)<-0.1 || !free(x,z,2.6,2) || Object.values(places).some(p=>Math.hypot(p[0]-x,p[2]-z)<15) || rests.some(p=>Math.hypot(p.p[0]-x,p.p[2]-z)<3) || trees.some(t=>Math.hypot(t[0]-x,t[2]-z)<2.6)){ continue; } trees.push([x,h.y,z]); tree(soup,[x,h.y,z],9+rnd()*5,rnd); }
  for (const r of roads){ for (const p of r.pts){ for (let k=0;k<9;k++){ const x=p[0]+(rnd()*2-1)*7,z=p[2]+(rnd()*2-1)*7,h=height(x,z); if (h.mat==='grass'){ tufts.push([x,h.y,z,rnd()]); } } } }
  signs.push({p:[-2.6,ground(-2.6,-22.6),-22.6],to:[{text:'Upper village, high pass',at:[0,0,-30]},{text:names.mill,at:[-14,0,-25]}]},{p:[-1.9,0,15],to:[{text:names.fishers,at:[-18,0,14]}]},{p:[-3.4,23.9,-164.6],to:[{text:names.bridge,at:[-20,0,-158]},{text:'Lower village, high pass',at:[0,0,-150]}]});
  return {rests,folk,signs,tufts,ground};
};
