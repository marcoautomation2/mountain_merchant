import {footCaps,palmCaps,bagCaps,bagBack,rollUp} from './flesh.js';
import {add,sub,mul,mad,dot,cross,len,dist,norm,lerp,flat,mix,clamp,smooth,up,forward,right,noise} from './vec.js';
import {size} from './body.js';
import {centre} from './world.js';
import {rivers} from './land.js';
import {Folk} from './folk.js';
export const lensShift=0.36;
const T=window.THREE,V=a=>new T.Vector3(a[0],a[1],a[2]);
const lin=c=>c.map(x=>Math.pow(clamp(x,0,1),2.2)),tone=c=>new T.Color(...lin(c));
const grain=(scale,bump,color)=>shader=>{
  shader.vertexShader='varying vec3 vWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','vWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  shader.fragmentShader=`varying vec3 vWorld;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x),f=clamp(x-i,0.,1.); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float grain(vec3 p){ return n3(p)*.5+n3(p*2.7)*.3+n3(p*7.3)*.2; }
`+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      float away=1.-smoothstep(6.,45.,length(vViewPosition)); float g0=grain(vWorld*${scale.toFixed(1)});
      diffuseColor.rgb*=mix(1.,${(1-color).toFixed(2)}+${(2*color).toFixed(2)}*g0,.35+.65*away);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { vec2 e=vec2(.02,0.); vec3 q=vWorld*${scale.toFixed(1)}; vec3 d=vec3(grain(q+e.xyy),grain(q+e.yxy),grain(q+e.yyx))-g0;
        normal=normalize(normal-(viewMatrix*vec4(clamp(d/.02,-3.,3.),0.)).xyz*${bump.toFixed(2)}*away); }`);
};
const cloth=(c,bump=0.12,extra={})=>{ const m=new T.MeshStandardMaterial({color:tone(c),roughness:0.92,...extra}); m.onBeforeCompile=grain(38,bump,0.22); m.customProgramCacheKey=()=>'cloth'+bump; return m; };
const colors={linen:[0.83,0.78,0.67],wool:[0.36,0.25,0.18],doublet:[0.42,0.16,0.12],stocking:[0.74,0.70,0.60],leather:[0.26,0.16,0.10],sole:[0.13,0.09,0.07],skin:[0.78,0.57,0.45],canvas:[0.55,0.46,0.31],strap:[0.33,0.20,0.12],brass:[0.72,0.55,0.25],blanket:[0.24,0.32,0.38]};
const shadow=m=>{ m.traverse(o=>{ if (o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); return m; };
class Tube{
  constructor(parent,r1,r2,mat,squash=1,bulge=0){
    this.r=[r1,r2]; this.squash=squash; const profile=[];
    for (let k=0;k<=5;k++){ const a=-Math.PI/2+k/5*Math.PI/2; profile.push([Math.cos(a)*r1,Math.sin(a)*r1,0]); }
    for (let k=1;k<6;k++){ profile.push([r1+(r2-r1)*k/6+bulge*r1*Math.sin(k/6*Math.PI),0,k/6]); }
    for (let k=0;k<=5;k++){ const a=k/5*Math.PI/2; profile.push([Math.cos(a)*r2,Math.sin(a)*r2,1]); }
    this.profile=profile; this.geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(Math.max(p[0],1e-4),p[1]+p[2])),18);
    this.base=this.geo.attributes.position.array.slice(); this.mesh=new T.Mesh(this.geo,mat); this.mesh.castShadow=this.mesh.receiveShadow=true; this.length=1; parent.add(this.mesh); this.mat=mat;
  }
  set(a,b,side){
    const d=sub(b,a),l=len(d);
    if (Math.abs(l-this.length)>0.004){
      const p=this.geo.attributes.position.array,rows=this.profile.length;
      for (let i=0;i<p.length;i+=3){ const r=this.profile[(i/3)%rows]; p[i+1]=r[1]+r[2]*l; }
      this.geo.attributes.position.needsUpdate=true; this.length=l;
    }
    const y=norm(d),x=norm(cross(y,side?cross(side,y):Math.abs(y[1])<0.95?up:[1,0,0])),z=cross(x,y);
    this.mesh.matrixAutoUpdate=false; this.mesh.matrix.makeBasis(V(x),V(y),V(mul(z,this.squash))); this.mesh.matrix.setPosition(...a); this.mesh.frustumCulled=false;
  }
}
const fit=(g,caps)=>{ for (const o of g.children){ if (!o.isMesh){ continue; } o.updateMatrix(); o.geometry.applyMatrix4(o.matrix); o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.set(1,1,1); const p=o.geometry.attributes.position; for (let i=0;i<p.count;i++){ const v=[p.getX(i),p.getY(i),p.getZ(i)]; let out=9,q=v; for (const [a,b,r] of caps){ const e=sub(b,a),c=mad(a,e,clamp(dot(sub(v,a),e)/(dot(e,e)+1e-12),0,1)),R=r-0.0015,d=dist(v,c)-R; if (d<out){ out=d; q=d>0?mad(c,norm(sub(v,c)),R):v; } } p.setXYZ(i,...q); } o.geometry.computeVertexNormals(); } return g; };
const outline=[[0,0.15],[0.028,0.143],[0.044,0.115],[0.05,0.07],[0.042,0],[0.036,-0.07],[0.03,-0.108],[0,-0.12],[-0.03,-0.108],[-0.036,-0.07],[-0.04,0],[-0.043,0.07],[-0.036,0.115],[-0.02,0.143]];
const footShape=k=>{ const s=new T.Shape(); s.splineThru; const p=outline.map(a=>new T.Vector2(a[0]*k,a[1])); s.moveTo(p[0].x,p[0].y); s.splineThru([...p.slice(1),p[0]]); return s; };
const makeFoot=(side,ghost)=>{
  const g=new T.Group(),m=c=>ghost||cloth(c,0.06,{roughness:0.62}),flip=side;
  const sole=new T.Mesh(new T.ExtrudeGeometry(footShape(flip),{depth:0.018,bevelEnabled:true,bevelSize:0.003,bevelThickness:0.003,bevelSegments:2,curveSegments:5}),m(colors.sole));
  sole.rotation.x=-Math.PI/2; sole.position.y=0.003; g.add(sole);
  const heel=new T.Mesh(new T.CylinderGeometry(0.034,0.036,0.02,14),m(colors.sole)); heel.position.set(0,0.012,0.078); g.add(heel);
  const upper=new T.BufferGeometry(),rows=[[0.018,1,0],[0.035,1.02,0],[0.05,0.93,0.004],[0.064,0.78,0.016],[0.078,0.62,0.034],[0.095,0.60,0.046],[0.115,0.62,0.052]],pts=[],idx=[],n=outline.length;
  rows.forEach(([y,k,back])=>outline.forEach(([x,z])=>{ const front=Math.max(0,z),drop=y>0.03?front*clamp((y-0.03)*12,0,1):0; pts.push(x*k*flip,y-(y>0.05?front*0.12:0),-(z*k-drop*0.75)+back*0.5); }));
  for (let r=0;r<rows.length-1;r++){ for (let i=0;i<n;i++){ const a=r*n+i,b=r*n+(i+1)%n; idx.push(...(flip>0?[a,a+n,b,b,a+n,b+n]:[a,b,a+n,b,b+n,a+n])); } }
  upper.setAttribute('position',new T.Float32BufferAttribute(pts,3)); upper.setIndex(idx); upper.computeVertexNormals();
  g.add(new T.Mesh(upper,ghost||cloth(colors.leather,0.06,{roughness:0.6,side:T.DoubleSide})));
  const buckle=new T.Mesh(new T.TorusGeometry(0.014,0.0032,6,4),m(colors.brass)); buckle.rotation.set(-0.95,0,Math.PI/4); buckle.position.set(0,0.071,-0.034); g.add(buckle);
  const strap=new T.Mesh(new T.BoxGeometry(0.074,0.005,0.022),m(colors.strap)); strap.rotation.x=0.55; strap.position.set(0,0.066,-0.03); g.add(strap);
  return shadow(fit(g,footCaps(side,(x,y,f)=>[x,y,-f])));
};
const makeHand=(side,ghost)=>{
  const g=new T.Group(),skin=ghost||cloth(colors.skin,0.04,{roughness:0.7}),fingers=[];
  const palm=new T.Mesh(new T.SphereGeometry(1,16,12),skin); palm.scale.set(0.046,0.019,0.056); palm.position.set(0,0.018,0.012); g.add(palm); fit(g,palmCaps(side,(x,y,f)=>[x,y,-f]).slice(0,3));
  const bone=(parent,l,r)=>{ const m=new T.Mesh(new T.CapsuleGeometry(r,l,4,8),skin); m.rotation.x=Math.PI/2; m.position.z=-l/2; parent.add(m); const end=new T.Group(); end.position.z=-l; parent.add(end); return end; };
  for (let k=0;k<4;k++){
    const root=new T.Group(),l=[0.88,1,0.95,0.78][k]; root.position.set((k-1.5)*0.0195*side*-1,0.018,-0.034); root.rotation.order='YXZ'; root.rotation.y=(1.5-k)*0.07*side; g.add(root);
    const a=bone(root,0.036*l,0.0088),b=bone(a,0.026*l,0.0081); bone(b,0.018*l,0.0074); fingers.push([root,a,b]);
  }
  const thumb=new T.Group(); thumb.position.set(-side*0.034,0.0165,0.012); thumb.rotation.y=side*0.75; g.add(thumb); const t=bone(thumb,0.034,0.0102); bone(t,0.026,0.009);
  g.curl=c=>{ fingers.forEach((f,i)=>{ const k=c[i]; f[0].rotation.x=-k*0.55; f[1].rotation.x=-k*1.05; f[2].rotation.x=-k*0.8; }); };
  t.rotation.y=side*0.35;
  return shadow(g);
};
const seat=(g,p,n,fwd)=>{ const z=mul(norm(sub(fwd,mul(n,dot(fwd,n)))),-1),x=norm(cross(n,z)); g.matrixAutoUpdate=false; g.matrix.makeBasis(V(x),V(n),V(z)); g.matrix.setPosition(...p); g.matrixWorldNeedsUpdate=true; };
export class View{
  constructor(canvas,world){
    this.world=world; this.third=false; this.physics=false; this.side=1; this.only=null; this.paper=tone([0.74,0.80,0.84]); this.sideCamera=new T.OrthographicCamera(-1,1,1,-1,0.01,60);
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); r.setPixelRatio(Math.min(devicePixelRatio,1.5));
    r.outputEncoding=T.sRGBEncoding; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=1.05; r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap;
    this.scene=new T.Scene(); this.camera=new T.PerspectiveCamera(74,1,0.03,900); this.scene.fog=new T.Fog(tone([0.80,0.82,0.82]),35,330);
    this.sun=new T.DirectionalLight(tone([1,0.90,0.74]),2.7); this.sunDir=norm([-0.62,0.62,0.42]); const c=this.sun.shadow.camera; c.left=c.bottom=-14; c.right=c.top=14; c.near=1; c.far=90;
    this.sun.castShadow=true; this.sun.shadow.mapSize.set(2048,2048); this.sun.shadow.bias=-0.0004; this.sun.shadow.normalBias=0.012; this.scene.add(this.sun,this.sun.target,new T.HemisphereLight(tone([0.66,0.78,0.92]),tone([0.45,0.38,0.30]),0.85));
    this.land(); this.sky(); this.person(); this.overlay(); this.folk=new Folk(T,this.scene,world.folk,{Tube,cloth,makeHand});
  }
  land(){
    const s=this.world.soup,parts=new Map(); for (let t=0;t<s.mat.length;t++){ const k=Math.floor(s.pos[t*9]/32)*1000+Math.floor(s.pos[t*9+2]/32); if (!parts.has(k)){ parts.set(k,[]); } parts.get(k).push(t); }
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.95,flatShading:true}); mat.onBeforeCompile=grain(9,0.16,0.42);
    for (const list of parts.values()){
      const p=new Float32Array(list.length*9),c=new Float32Array(list.length*9); list.forEach((t,i)=>{ for (let k=0;k<9;k++){ p[i*9+k]=s.pos[t*9+k]; c[i*9+k]=Math.pow(clamp(s.color[t*9+k],0,1),2.2); } });
      const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(p,3)); geo.setAttribute('color',new T.BufferAttribute(c,3)); geo.computeVertexNormals(); const mesh=new T.Mesh(geo,mat); mesh.castShadow=mesh.receiveShadow=true; this.scene.add(mesh);
    }
    const blade=new T.BufferGeometry(),p=[]; for (let k=0;k<7;k++){ const a=k*0.9,x=Math.cos(a),z=Math.sin(a),h=0.08+0.07*((k*7)%5)/5; p.push(x*0.03-z*0.008,-0.03,z*0.03+x*0.008,x*0.03+z*0.008,-0.03,z*0.03-x*0.008,x*(0.08+0.03*(k%3)),h,z*(0.08+0.03*(k%3))); }
    blade.setAttribute('position',new T.Float32BufferAttribute(p,3)); blade.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));
    const grass=new T.InstancedMesh(blade,this.grass=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}),(this.tufts=[...this.world.tufts,...this.world.clumps.flatMap(([x,y,z,r])=>[0,1,2,3,4].map(i=>[x+Math.cos(i*2.4)*r*0.45*Math.sqrt(i),y+r*0.55,z+Math.sin(i*2.4)*r*0.45*Math.sqrt(i),i/5,1.1+r*5]))]).length),m=new T.Matrix4(),q=new T.Quaternion();
    this.grass.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 geometryNormal=normal;'); };
    this.tufts.forEach(([x,y,z,k,big=0],i)=>{ q.setFromAxisAngle(V(up),k*40); const f=big||0.7+k*1.1; m.compose(new T.Vector3(x,y,z),q,new T.Vector3(f,f*(0.8+k*0.5),f)); grass.setMatrixAt(i,m); grass.setColorAt(i,tone(big?[0.60+0.16*k,0.58+0.08*k,0.22]:[0.36+0.2*k,0.42+0.08*k,0.18])); }); grass.receiveShadow=true; this.scene.add(grass);
    const w=this.world.water,wg=new T.PlaneGeometry(1,1,70,34),wp=wg.attributes.position,wc=[]; this.waterBase=[];
    for (let i=0;i<wp.count;i++){
      const across=-13+(wp.getX(i)+0.5)*19,s=w.s0+(wp.getY(i)+0.5)*(w.s1-w.s0),x=centre(s)+across,out=Math.max(0,Math.abs(across)-1.4),pinch=smooth(0,1.1,out)*0.84,z=-(s+((w.s0+w.s1)/2-s)*pinch),g=this.world.soup.supports(x,z).map(h=>h.y).filter(y=>y<w.y+6).at(-1)??w.y;
      const y=out>0?(across<0?Math.min(w.y,g+0.09):Math.max(w.y,g+0.07)):w.y,foam=smooth(0,0.8,out); wp.setXYZ(i,x,y,z); this.waterBase.push(y); wc.push(...lin(lerp([0.30,0.42,0.42],[0.82,0.88,0.88],foam*0.75)));
    }
    wg.setAttribute('color',new T.Float32BufferAttribute(wc,3)); const water=new T.Mesh(wg,this.waterMat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.12,metalness:0.1,transparent:true,opacity:0.74,flatShading:true,side:T.DoubleSide})); water.receiveShadow=true; this.water=water; this.scene.add(water); this.streams(); this.posts();
  }
  streams(){
    this.flow=this.waterMat.clone(); this.flow.flatShading=false; this.flow.onBeforeCompile=s=>{ s.uniforms.time=this.clock={value:0}; s.vertexShader='uniform float time; attribute vec2 course;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position; transformed.y+=.02*sin(course.x*2.6-time*3.)+.014*sin(course.x*5.3+course.y*4.-time*4.4);'); };
    for (const r of rivers){
      const p=[],c=[],q=[],idx=[],n=8; r.pts.forEach((a,i)=>{ const u=r.pts[Math.max(0,i-1)],v=r.pts[Math.min(r.pts.length-1,i+1)],d=norm(flat(sub(v,u))),drop=clamp(Math.abs(v[1]-u[1])*1.6,0,0.55); for (let k=0;k<=n;k++){ const o=(k/n*2-1)*(r.half+0.75); p.push(a[0]+d[2]*o,a[1],a[2]-d[0]*o); q.push(i,o); c.push(...lin(lerp([0.27,0.41,0.42],[0.80,0.87,0.87],clamp(drop+0.35*Math.max(0,noise(i*0.5,k*0.8,4))+0.3*Math.abs(o/r.half)**4,0,0.9)))); if (i && k){ const b=i*(n+1)+k; idx.push(b-1,b-n-2,b,b,b-n-2,b-n-1); } } });
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('course',new T.Float32BufferAttribute(q,2)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); g.setIndex(idx); g.computeVertexNormals(); const m=new T.Mesh(g,this.flow); m.receiveShadow=true; this.scene.add(m);
    }
  }
  posts(){
    const wood=cloth([0.44,0.32,0.2],0.12),post=(p,h,r)=>{ const m=new T.Mesh(new T.CylinderGeometry(r,r*1.15,h,9),wood); m.position.set(p[0],p[1]+h/2-0.2,p[2]); m.castShadow=true; this.scene.add(m); };
    for (const s of this.world.signs){
      post(s.p,2.5,0.05); s.to.forEach((t,i)=>{
        const c=document.createElement('canvas'),x=c.getContext('2d'); c.width=512; c.height=96; x.fillStyle='#b08a5c'; x.beginPath(); x.moveTo(0,0); x.lineTo(460,0); x.lineTo(512,48); x.lineTo(460,96); x.lineTo(0,96); x.fill(); x.fillStyle='#2a1a0e'; x.font='50px "IM Fell English",Georgia,serif'; x.textBaseline='middle'; const w=x.measureText(t.text).width; x.save(); x.translate(24,50); x.scale(Math.min(1,430/w),1); x.fillText(t.text,0,0); x.restore();
        const back=document.createElement('canvas'),y=back.getContext('2d'); back.width=512; back.height=96; y.translate(512,0); y.fillStyle='#b08a5c'; y.beginPath(); y.moveTo(0,0); y.lineTo(-460,0); y.lineTo(-512,48); y.lineTo(-460,96); y.lineTo(0,96); y.fill(); y.fillStyle='#2a1a0e'; y.font=x.font; y.textBaseline='middle'; y.translate(-24-Math.min(430,w),50); y.scale(Math.min(1,430/w),1); y.fillText(t.text,0,0);
        const d=norm(flat(sub(t.at,s.p))),yaw=Math.atan2(-d[2],d[0]); [c,back].forEach((k,j)=>{ const map=new T.CanvasTexture(k); map.encoding=T.sRGBEncoding; map.anisotropy=8; const m=new T.Mesh(new T.PlaneGeometry(1.15,0.216),new T.MeshStandardMaterial({map,transparent:true,alphaTest:0.5,roughness:0.9})); m.position.set(s.p[0]+d[0]*0.5,s.p[1]+2.12-i*0.25,s.p[2]+d[2]*0.5); m.rotation.y=yaw+(j?Math.PI:0); m.translateZ(0.056); m.castShadow=true; this.scene.add(m); });
      });
    }
    this.banners=this.world.rests.map(r=>{ const f=forward(r.yaw),s=right(r.yaw),p=mad(mad(r.p,f,-0.42),s,0.98); post(p,2,0.022); const g=new T.PlaneGeometry(0.34,0.46,6,6); g.translate(0.17,0,0); const m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:0.9})); m.position.set(p[0],p[1]+1.5,p[2]); m.castShadow=true; this.scene.add(m); return m; });
  }
  sky(){
    const dome=new T.Mesh(new T.SphereGeometry(800,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:V(this.sunDir)}},vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:`varying vec3 d; uniform vec3 sun; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(vec3(.90,.86,.78),vec3(.42,.61,.80),smoothstep(0.,.35,y)); c=mix(c,vec3(.22,.42,.68),smoothstep(.3,1.,y));
      vec2 p=v.xz/(y+.12)*1.4; float k=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08; c=mix(c,vec3(.98,.96,.92),smoothstep(.52,.8,k)*smoothstep(.02,.25,y)*.8);
      float s=max(dot(v,sun),0.); c+=vec3(1.,.8,.5)*(pow(s,900.)*3.+pow(s,14.)*.16); gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
      #include <encodings_fragment>
      }`})); dome.frustumCulled=false; this.dome=dome; this.scene.add(dome);
    [[680,150,[0.66,0.72,0.79],1],[520,95,[0.52,0.60,0.66],5],[390,48,[0.40,0.49,0.50],9]].forEach(([R,H,c,seed])=>{
      const p=[],k=[],n=150,peak=i=>{ const a=i/n*6.2832,x=Math.cos(a)*4,z=Math.sin(a)*4; return H*(0.45+0.5*noise(x+seed,seed,z)+0.28*noise(x*3,seed,z*3)+0.13*noise(x*9,seed,z*9)); },at=(i,y)=>[Math.cos(i/n*6.2832)*R,y,Math.sin(i/n*6.2832)*R-70];
      const haze=lerp(c,[0.84,0.85,0.83],0.55),snow=[0.88,0.90,0.92],cut=0.68;
      for (let i=0;i<n;i++){ const t0=peak(i),t1=peak((i+1)%n),lit=1+0.13*noise(i*0.9,seed,1),band=(y0,y1,z0,z1,q0,q1)=>{ p.push(...at(i,y0),...at(i,z0),...at(i+1,y1),...at(i+1,y1),...at(i,z0),...at(i+1,z1)); for (const q of [q0,q1,q0,q0,q1,q1]){ k.push(...lin(mul(q,lit))); } };
        const m0=Math.min(t0,H*cut+8*noise(i*1.3,seed,3)),m1=Math.min(t1,H*cut+8*noise(((i+1)%n)*1.3,seed,3)); band(-120,-120,m0,m1,haze,c); band(m0,m1,t0,t1,snow,snow); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('color',new T.Float32BufferAttribute(k,3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide,toneMapped:false})); m.frustumCulled=false; this.scene.add(m);
    });
    const ground=new T.Mesh(new T.CircleGeometry(400,40),new T.MeshStandardMaterial({color:tone([0.40,0.45,0.30]),roughness:1})); ground.rotation.x=-Math.PI/2; ground.position.set(0,-45,-70); this.scene.add(ground);
  }
  person(){
    this.grip=[0,0];
    const g=this.body=new T.Group(); this.scene.add(g);
    this.mats=[0,1,2,3].map(i=>i<2?[cloth(colors.linen),cloth(colors.linen)]:[cloth(colors.wool,0.16),cloth(colors.stocking)]);
    this.parts=[0,1,2,3].map(i=>{
      const side=i%2?1:-1,[m1,m2]=this.mats[i];
      if (i<2){ return {a:new Tube(g,0.047,0.041,m1),b:new Tube(g,0.041,0.029,m2),cuff:new Tube(g,0.037,0.036,cloth(colors.doublet)),end:g.add(makeHand(side))&&g.children.at(-1)}; }
      return {a:new Tube(g,0.08,0.06,m1),b:new Tube(g,0.055,0.036,m2),cuff:new Tube(g,0.062,0.056,cloth(colors.strap,0.06)),end:g.add(makeFoot(side))&&g.children.at(-1)};
    });
    const red=cloth(colors.doublet,0.14);
    this.pelvis=new Tube(g,0.124,0.124,cloth(colors.wool,0.16),0.82); this.belly=new Tube(g,0.11,0.118,red,0.72); this.chest=new Tube(g,0.118,0.096,red,0.71); this.shoulders=new Tube(g,0.068,0.068,red); this.belt=new Tube(g,0.127,0.127,cloth(colors.leather,0.05),0.8);
    this.straps=[0,1].map(()=>[0,1,2].map(()=>new Tube(g,0.011,0.011,cloth(colors.strap,0.05)))); this.skirt=[0,1].map(()=>new Tube(g,0.09,0.1,red,0.8));
    this.buttons=Array.from({length:6},()=>{ const m=new T.Mesh(new T.SphereGeometry(0.0085,10,8),cloth(colors.brass,0.01,{metalness:0.6,roughness:0.4})); m.castShadow=true; g.add(m); return m; });
    this.headMats=[]; const hm=c=>{ const m=cloth(c); this.headMats.push(m); return m; }; this.neck=new Tube(g,0.05,0.046,hm(colors.skin)); this.head=new T.Group(); g.add(this.head);
    const skull=new T.Mesh(new T.SphereGeometry(0.105,20,16),hm(colors.skin)); skull.scale.set(0.86,1.12,1); const brim=new T.Mesh(new T.TorusGeometry(0.108,0.017,10,32),hm(colors.wool)); brim.rotation.x=Math.PI/2+0.12; brim.position.y=0.045; const crown=new T.Mesh(new T.SphereGeometry(0.126,24,12,0,Math.PI*2,0,1.25),hm(colors.wool)); crown.position.y=0.002; const beard=new T.Mesh(new T.SphereGeometry(0.066,14,10),hm([0.30,0.20,0.13])); beard.position.set(0,-0.075,-0.045); const nose=new T.Mesh(new T.SphereGeometry(0.018,10,8),hm(colors.skin)); nose.position.set(0,-0.005,-0.105); const hair=new T.Mesh(new T.SphereGeometry(0.108,20,14,0,Math.PI),hm([0.30,0.20,0.13])); hair.scale.set(0.92,1.1,0.95); hair.position.set(0,0,0.012); this.head.add(skull,brim,crown,beard,nose,hair); fit(this.head,[[[0,0,0],[0,0,0],0.131]]); fit(this.head,[[[0,0,0],[0,0,0],0.13]]); shadow(this.head);
    this.pack=new T.Group(); g.add(this.pack); const bag=new T.Mesh(this.bagGeo(),cloth(colors.canvas,0.2)),roll=new T.Mesh(new T.CapsuleGeometry(0.061,0.24,6,16),cloth(colors.blanket,0.2)); roll.rotation.z=Math.PI/2; roll.position.set(0,0.33,0.02); const pot=new T.Mesh(new T.SphereGeometry(0.06,16,10,0,6.3,0,1.9),cloth([0.18,0.17,0.17],0.05,{metalness:0.5,roughness:0.5,side:T.DoubleSide})); pot.rotation.x=2.2; pot.position.set(0.06,-0.13,0.085);
    const flap=new T.Mesh(new T.BoxGeometry(0.05,0.36,0.012),cloth(colors.strap,0.05)); flap.position.set(0,0.02,0.12); this.bag=new T.Group(); this.bag.add(bag,flap,pot); fit(this.bag,bagCaps(1,(x,y,z)=>[x,y,-z])); this.roll=roll; this.pack.add(this.bag,roll); shadow(this.pack);
  }
  bagGeo(){ const g=new T.BoxGeometry(0.38,0.52,0.28,10,12,8),p=g.attributes.position; for (let i=0;i<p.count;i++){ const x=p.getX(i)/0.19,y=p.getY(i)/0.26,z=p.getZ(i)/0.14,k=1/Math.pow(Math.abs(x)**4+Math.abs(y)**4+Math.abs(z)**4,0.25)*Math.max(Math.abs(x),Math.abs(y),Math.abs(z)),b=1+0.05*noise(x*2,y*2,z*2); p.setXYZ(i,x*0.19*k*b*(1-0.1*y),y*0.26*k*b,z*0.14*k*b*(1-0.15*y)); } g.computeVertexNormals(); return g; }
  overlay(){
    this.ghosts=[0,1,2,3].map(i=>{
      const solid=new T.MeshStandardMaterial({transparent:true,opacity:0.62,roughness:0.8,toneMapped:false}),veil=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.22,depthTest:false,depthWrite:false,toneMapped:false});
      const make=i<2?makeHand:makeFoot,side=i%2?1:-1,g=new T.Group(),a=make(side,solid),b=make(side,veil); if (i<2){ a.curl([0.3,0.3,0.3,0.3]); b.curl([0.3,0.3,0.3,0.3]); }
      g.add(a,b); g.traverse(o=>{ o.castShadow=o.receiveShadow=false; o.renderOrder=5; }); g.matrixAutoUpdate=false; this.scene.add(g);
      const rod=(r,o)=>{ const m=new T.Mesh(new T.CylinderGeometry(r,r,1,8),new T.MeshBasicMaterial({transparent:true,opacity:o,depthTest:false,toneMapped:false})); m.renderOrder=6; m.matrixAutoUpdate=false; this.scene.add(m); return m; };
      const dots=Array.from({length:6},()=>{ const m=new T.Mesh(new T.SphereGeometry(0.009,8,6),new T.MeshBasicMaterial({depthTest:false,transparent:true,toneMapped:false})); m.renderOrder=7; this.scene.add(m); return m; });
      return {g,solid,veil,near:rod(0.0045,0.95),far:rod(0.0018,0.6),dots};
    });
    const hm=new T.MeshStandardMaterial({transparent:true,opacity:0.7,roughness:0.8,toneMapped:false}),hv=new T.MeshBasicMaterial({transparent:true,opacity:0.25,depthTest:false,depthWrite:false,toneMapped:false}),hg=new T.Group();
    for (const m of [hm,hv]){ for (const s of [-1,1]){ const o=new T.Mesh(new T.SphereGeometry(0.1,18,14),m); o.scale.set(0.95,0.8,1.15); o.position.set(s*0.07,-0.045,0); o.renderOrder=5; hg.add(o); } }
    hg.matrixAutoUpdate=false; this.scene.add(hg); const hr=new T.Mesh(new T.CylinderGeometry(0.0045,0.0045,1,8),new T.MeshBasicMaterial({transparent:true,opacity:0.9,depthTest:false,toneMapped:false})); hr.renderOrder=6; hr.matrixAutoUpdate=false; this.scene.add(hr); this.hipGhost={g:hg,hm,hv,rod:hr};
    this.arrows=Array.from({length:16},()=>{ const m=new T.Mesh(new T.CylinderGeometry(0.004,0.016,1,8),new T.MeshBasicMaterial({color:0xffd23c,depthTest:false,transparent:true,opacity:0.95,toneMapped:false})); m.renderOrder=8; m.matrixAutoUpdate=false; this.scene.add(m); return m; });
    const ball=(r,c)=>{ const m=new T.Mesh(new T.SphereGeometry(r,14,10),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:0.9,toneMapped:false})); m.renderOrder=9; this.scene.add(m); return m; };
    this.headGhost=ball(0.1,0x8ff0c0); this.headGhost.material.opacity=0.35; this.rings=[0,1].map(()=>{ const m=new T.Mesh(new T.TorusGeometry(0.052,0.0035,8,28),new T.MeshBasicMaterial({color:0x8ff0c0,transparent:true,depthTest:false,toneMapped:false})); m.renderOrder=7; m.matrixAutoUpdate=false; this.scene.add(m); return m; });
    this.com=ball(0.035,0xffffff); this.goal=ball(0.022,0x49d17c); this.cap=ball(0.028,0xff5a3c);
  }
  rod(m,a,b){ const d=sub(b,a),l=len(d); m.visible=l>0.01; if (!m.visible){ return; } const y=norm(d),x=norm(cross(y,Math.abs(y[1])<0.95?up:[1,0,0])); m.matrix.makeBasis(V(x),V(d),V(cross(x,y))); m.matrix.setPosition(...lerp(a,b,0.5)); m.matrixWorldNeedsUpdate=true; }
  pose(b){
    const at=b.flesh.at(),u=b.axis,p=b.pelvis,f=sub(at(0,0,1),p),r=sub(at(0,1),p);
    this.pelvis.set(at(0,-0.055),at(0,0.055),f); this.belt.set(at(0.085,-0.028),at(0.085,0.028),f); this.belly.set(at(0.09),at(0.27),r); this.chest.set(at(0.27),at(0.43,0,-0.01),r); this.shoulders.set(at(0.465,-0.15,-0.01),at(0.465,0.15,-0.01));
    this.skirt.forEach((t,i)=>t.set(at(0.05,(i*2-1)*0.045),at(-0.02,(i*2-1)*0.075),r)); this.buttons.forEach((m,i)=>m.position.set(...at(0.13+i*0.056,0,0.081-(i===5?0.01:0))));
    this.straps.forEach((s,i)=>{ const x=(i*2-1)*0.105,pts=[at(0.47,x*0.95,-0.15),at(0.522,x,-0.01),at(0.40,x*0.9,0.053),at(0.14,x*0.95,-0.03)]; s.forEach((t,k)=>t.set(pts[k],pts[k+1],r)); });
    this.neck.set(at(0.5),at(0.6,0,0.01)); const look=b.look(),hf=norm(mad(look,u,0.0001)),hr=right(b.view.yaw); this.head.matrixAutoUpdate=false; const hz=mul(hf,-1),hx=hr,hy=cross(hz,hx); this.head.matrix.makeBasis(V(hx),V(hy),V(hz)); this.head.matrix.setPosition(...at(0.70));
    this.pack.matrixAutoUpdate=false; const back=mul(f,-1); this.pack.matrix.makeBasis(V(r),V(u),V(back)); this.pack.matrix.setPosition(...at(0.27,0,bagBack(b.flesh.bag))); this.roll.position.set(0,rollUp(b.flesh.bag)-0.27,0); this.bag.scale.setScalar(b.flesh.bag);
    for (const l of b.limbs){
      const k=this.parts[l.i],j=l;
      if (l.hand){
        seat(k.end,l.pose.p,l.pose.n,l.pose.fwd); k.end.curl(l.grip); k.a.set(j.a,j.m); k.b.set(j.m,j.b); k.cuff.set(lerp(j.m,j.b,0.80),lerp(j.m,j.b,0.93)); continue;
      }
      seat(k.end,l.pose.p,l.pose.n,l.pose.fwd); const ankle=l.b; k.a.set(j.a,j.m,f); k.b.set(j.m,ankle,f); k.cuff.set(mad(j.m,norm(sub(j.a,j.m)),0.05),mad(j.m,norm(sub(ankle,j.m)),0.03));
    }
  }
  frame(b,dt){
    this.pose(b); this.folk.frame(b,dt,seat); const first=!this.third; this.headMats.forEach(m=>{ m.colorWrite=!first; m.depthWrite=!first; });
    const look=b.look(); let eye=b.eye;
    if (this.third){ const side=mad(mad(mul(look,-2.5),right(b.view.yaw),0.55),up,0.25),d=len(side),n=norm(side),h=this.world.soup.ray(eye,n,d+0.2); eye=mad(eye,n,h?Math.max(0.2,h.d-0.2):d); }
    this.camera.position.set(...eye); this.camera.up.set(0,1,0); this.camera.lookAt(...add(eye,look)); this.dome.position.copy(this.camera.position);
    this.sun.position.set(...mad(b.c,this.sunDir,45)); this.sun.target.position.set(...b.c); const w=this.water.geometry.attributes.position; for (let i=0;i<w.count;i++){ w.setY(i,this.waterBase[i]+0.016*Math.sin(w.getX(i)*5+b.t*2.4)+0.012*Math.sin(w.getZ(i)*7-b.t*3.1+w.getX(i)*2)); } w.needsUpdate=true;
    const aim=b.aim(),sitting=b.limbs.find(l=>l.press!==null&&b.both(l)),hips=this.hipGhost; hips.g.visible=!!sitting; hips.rod.visible=false;
    if (sitting){ const h=b.hips(b.t-sitting.press),c=h.seat?0x8ff0c0:h.k===0?0x9fd2ff:0xffffff; seat(hips.g,h.p,up,forward(b.yaw)); hips.hm.color.set(c); hips.hm.emissive.set(c).multiplyScalar(0.45); hips.hv.color.set(c); hips.rod.material.color.set(c); this.rod(hips.rod,b.pelvis,h.p); }
    b.limbs.forEach((l,i)=>{
      const o=this.ghosts[i],on=l.press!==null&&!b.both(l)&&!b.hauls(l)||l.cmd; let k=null,q=null;
      if (l.press!==null && !b.both(l) && !b.hauls(l)){ const g=b.ghost(l,aim); k=g.hold; q=g; } else if (l.cmd){ k=l.cmd.hold; q={q:l.cmd.q}; } else if (l.swing){ k=l.swing.to.none?null:l.swing.to; }
      o.g.visible=!!(on||l.swing&&k); o.near.visible=o.far.visible=false; o.dots.forEach(d=>{ d.visible=false; });
      if (!o.g.visible){ return; }
      const n=k?k.n:l.hand?mul(look,-1):up,fw=k?k.fwd:l.hand?mad(up,look,0.1):forward(b.view.yaw),pos=k?k.p:q.q,qual=k?k.qual:0; seat(o.g,pos,n,fw);
      const c=!k?0xb9c4cc:qual>0.7?0x8ff0c0:qual>0.35?0xffd75e:0xff7a4d; o.solid.color.set(c); o.solid.emissive.set(c).multiplyScalar(0.45); o.veil.color.set(c); o.solid.opacity=on?0.8:0.25; o.veil.opacity=on?0.22:0.08; o.near.material.color.set(c); o.far.material.color.set(0xffffff);
      if (l.press!==null && q){ const from=l.hand?mad(l.p,l.n,0.03):mad(q.start,up,0.05); this.rod(o.near,from,mad(pos,n,0.03)); this.rod(o.far,mad(pos,n,0.03),mad(q.line,up,l.hand?0:0.03)); }
      if (k && !l.hand && on){ k.contacts.forEach((x,j)=>{ const d=o.dots[j]; d.visible=true; d.position.set(...x.p); d.material.color.set(c); }); }
    });
    this.headGhost.visible=b.tucked; if (b.tucked){ this.headGhost.position.set(...b.perch().head); }
    b.limbs.slice(0,2).forEach((l,i)=>{
      const held=l.state==='planted' && !l.offer,age=b.t-l.rest,m=this.rings[i],grow=held?Math.max(0,1-age/0.35):0; m.visible=held; this.grip[i]+=((held?1:0)-this.grip[i])*Math.min(1,dt*14);
      if (held){ const k=1+grow*1.6,z=l.n,x=norm(cross(Math.abs(z[1])<0.9?up:[1,0,0],z)),y=cross(z,x); m.matrix.makeBasis(V(mul(x,k)),V(mul(y,k)),V(z)); m.matrix.setPosition(...mad(l.p,l.n,0.012)); m.matrixWorldNeedsUpdate=true; m.material.opacity=0.5+0.5*grow; m.material.color.set(l.qual>0.6?0x8ff0c0:l.qual>0.3?0xffd75e:0xff7a4d); }
      this.parts[i].cuff.mat.emissive.setRGB(0.10*this.grip[i],0.62*this.grip[i],0.34*this.grip[i]);
    });
    if (this.clock){ this.clock.value=b.t; } this.banners.forEach((m,i)=>{ const on=this.world.rests[i]===b.restAt; m.material.color.set(on?0xc8321e:0x8d8778); const p=m.geometry.attributes.position; if (on || !m.still){ for (let k=0;k<p.count;k++){ p.setZ(k,(on?0.05:0.015)*Math.sin(p.getX(k)*14-b.t*(on?5:1))*p.getX(k)*4); } p.needsUpdate=true; m.still=!on; } });
    this.com.visible=this.goal.visible=this.cap.visible=this.physics; this.arrows.forEach(a=>{ a.visible=false; });
    if (this.physics){
      let i=0; for (const l of b.limbs){ if (l.load>8){ const at=b.spot(l),f=l.contacts.reduce((a,c)=>add(a,c.f),[0,0,0]); this.rod(this.arrows[i],at,mad(at,f,0.0012)); this.arrows[i++].material.color.set(l.contacts.every(c=>c.full)?0xff5a3c:0xffd23c); } }
      this.com.position.set(...b.c); if (b.goalAt){ this.goal.position.set(...b.goalAt); } const feet=b.feet(),cap=b.capture(); this.cap.position.set(cap[0],feet.length?Math.max(...feet.map(l=>l.p[1]))+0.02:cap[1]-1,cap[2]);
    }
    this.mats.forEach((m,i)=>m.forEach(x=>{ const k=this.physics?clamp(b.limbs[i].load/900,0,1):0; x.emissive.setRGB(k*0.7,k*0.12,0); }));
    const {width,height}=this.r.domElement,wide=width/this.r.getPixelRatio(),high=height/this.r.getPixelRatio(),full=this.only==='side';
    this.r.setViewport(0,0,wide,high); this.r.shadowMap.autoUpdate=true;
    if (!full){ this.r.render(this.scene,this.camera); }
    if (this.side && document.body.classList.contains('playing') || full){ this.aside(b,full?{x:0,y:0,w:wide,h:high}:this.inset(wide,high),full); }
  }
  inset(w,h){ const s=clamp(w*0.21,128,270),t=Math.min(s*1.2,h*0.46); return {x:14,y:h-14-t,w:s,h:t}; }
  aside(b,q,full){
    const c=this.sideCamera,s=this.side||1,out=mul(right(b.yaw),s),feet=b.feet(),low=feet.length?Math.min(...feet.map(l=>l.p[1])):b.c[1]-1.1,tall=1.12,wide=tall*q.w/q.h,at=[b.c[0],mix(low,b.c[1]-1.08,0.5)+0.93,b.c[2]];
    Object.assign(c,{left:-wide,right:wide,top:tall,bottom:-tall}); c.position.set(...mad(at,out,0.75)); c.up.set(0,1,0); c.lookAt(...at); c.updateProjectionMatrix();
    this.headMats.forEach(m=>{ m.colorWrite=m.depthWrite=true; }); const fog=this.scene.fog; this.scene.fog=null; this.dome.position.set(...at);
    this.r.setScissorTest(true); this.r.setViewport(q.x,q.y,q.w,q.h); this.r.setScissor(q.x,q.y,q.w,q.h); this.r.shadowMap.autoUpdate=full; const back=this.scene.background; this.scene.background=this.paper; this.dome.visible=false; this.r.render(this.scene,c);
    this.scene.background=back; this.dome.visible=true; this.scene.fog=fog; this.r.setScissorTest(false);
  }
  resize(w,h){ this.r.setSize(w,h,false); this.camera.aspect=w/h; this.camera.fov=w<h?92:80; this.camera.updateProjectionMatrix(); this.camera.projectionMatrix.elements[9]=-lensShift; this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert(); }
}
