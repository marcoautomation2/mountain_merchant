import {makeWorld,places,trail} from './world.js';
import {Body,tune,names} from './body.js';
import {View} from './view.js';
import {sub,mad,norm,len,flat} from './vec.js';
const $=id=>document.getElementById(id),canvas=$('scene'),world=makeWorld(),view=new View(canvas,world);
const first=places[0],b=new Body(world.soup,trail(first.s,first.x),first.yaw,first.seat,world.folk.map(p=>p.at));
const goods={cheese:{name:'cheese',kg:2,have:2},cloth:{name:'wool cloth',kg:1.5,have:4},salt:{name:'salt',kg:3,have:0},nails:{name:'iron nails',kg:4,have:0}},all=Object.values(goods);
let coins=30,playing=false,slow=1,fade=0,note='',noteTill=0,met=false,locked=false;
const say=t=>{ note=t; noteTill=b.t+4; };
const load=()=>{ tune.pack=6+all.reduce((a,g)=>a+g.have*g.kg,0); };
load();
const codes={KeyA:2,KeyD:3},buttons={0:0,2:1},pads=['padq','pade','pada','padd'].map($);
let refused=!canvas.requestPointerLock;
const capture=()=>{ canvas.requestPointerLock?.()?.catch?.(()=>{ refused=true; }); };
const play=()=>{ if (b.rump && b.t<1){ say('Tap A and D together to stand up'); } playing=true; document.body.classList.add('playing'); canvas.focus(); capture(); };
const pause=()=>{ playing=false; b.cancel(); document.body.classList.remove('playing'); if (document.pointerLockElement){ document.exitPointerLock(); } };
const go=p=>{ b.place(trail(p.s,p.x),p.yaw,p.seat); b.view.pitch=-0.35; load(); play(); if (p.seat){ say('Tap A and D together to stand up'); } };
$('places').innerHTML=places.map((p,i)=>`<button id="place${i}">${p.name}</button>`).join('');
places.forEach((p,i)=>$('place'+i).onclick=()=>go(p));
$('play').onclick=play;
document.addEventListener('pointerlockchange',()=>{ const now=!!document.pointerLockElement; if (locked && !now && playing){ pause(); } locked=now; });
let told=0;
const turn=(dx,dy,k)=>{ if (Math.abs(dx)>2 && b.atLimit(-dx) && told<3 && b.t>noteTill+6){ told++; say('Move a foot to turn further'); } b.view.yaw-=Math.max(-0.5,Math.min(0.5,dx*k)); b.view.pitch=Math.max(-1.5,Math.min(1.4,b.view.pitch-dy*k)); };
let finger=null;
canvas.addEventListener('mousemove',e=>{ if (playing){ turn(e.movementX,e.movementY,0.0021); } });
canvas.addEventListener('mousedown',e=>{ e.preventDefault(); if (!playing){ return; } if (!locked && !refused){ capture(); return; } if (e.button in buttons){ b.press(buttons[e.button]); } });
addEventListener('mouseup',e=>{ if (e.button in buttons){ b.release(buttons[e.button]); } });
addEventListener('contextmenu',e=>{ if (playing){ e.preventDefault(); } });
canvas.addEventListener('touchstart',e=>{ finger=e.changedTouches[0]; e.preventDefault(); },{passive:false});
canvas.addEventListener('touchmove',e=>{ const t=[...e.changedTouches].find(t=>t.identifier===finger?.identifier); if (t){ turn(t.clientX-finger.clientX,t.clientY-finger.clientY,0.005); finger=t; } e.preventDefault(); },{passive:false});
pads.forEach((p,i)=>{ p.addEventListener('pointerdown',e=>{ if (playing){ b.press(i); p.setPointerCapture(e.pointerId); } }); for (const n of ['pointerup','pointercancel']){ p.addEventListener(n,()=>b.release(i)); } });
for (const p of world.folk){ p.offer={p:p.at,folk:p}; p.back=0; }
const meet=()=>{
  const busy=o=>b.limbs.some(l=>l.offer===o || l.swing?.to.offer===o); b.offers=[];
  for (const p of world.folk){
    const to=flat(sub(b.c,p.at)); p.open=b.t>=p.back; p.can=p.sells?coins>=p.price:goods[p.good].have>0; if (!p.open || !p.can || len(to)>2.4){ continue; }
    if (!busy(p.offer)){ p.offer.p=mad(mad(p.at,norm(to),0.46),[0,1,0],1.08); } b.offers.push(p.offer);
    if (!met){ met=true; say('Reach for the offered hand to agree'); }
  }
};
const deal=p=>{ const g=goods[p.good],k=p.sells?1:-1; g.have+=k; coins-=k*p.price; p.back=b.t+5; load(); say(`You ${p.sells?'bought':'sold'} ${g.name} for ${p.price} coins`); };
addEventListener('keydown',e=>{
  if (e.ctrlKey || e.metaKey || e.altKey){ return; }
  if (!playing){ if (e.code==='Enter' && e.target===document.body){ play(); } return; }
  if (e.code in codes){ e.preventDefault(); if (!e.repeat){ b.press(codes[e.code]); } return; }
  if (e.repeat){ return; }
  if (e.code==='KeyC'){ view.third=!view.third; }
  if (e.code==='KeyV'){ view.side=view.side===1?-1:view.side===-1?0:1; document.body.classList.toggle('aside',!!view.side); }
  if (e.code==='KeyF'){ view.physics=!view.physics; }
  if (e.code==='KeyR'){ b.place(b.safe.p,b.safe.yaw,b.safe.seat); }
  if (e.code==='KeyT'){ slow=slow===1?0.25:1; say(slow===1?'Normal speed':'Quarter speed'); }
  if (e.code==='Escape' && !locked){ pause(); }
});
addEventListener('keyup',e=>{ if (e.code in codes){ b.release(codes[e.code]); } });
addEventListener('blur',()=>b.cancel());
for (const [id,key] of [['forgive','forgiveness'],['sweep','sweep']]){ const i=$(id),o=$(id+'out'),f=()=>{ tune[key]=+i.value; o.textContent=(+i.value).toFixed(1); }; i.value=tune[key]; i.oninput=f; f(); }
const hud=()=>{
  $('coins').textContent=coins; $('kg').textContent=tune.pack.toFixed(1);
  b.limbs.forEach((l,i)=>{ const s=l.press!==null?'aim':l.state==='swing'||l.cmd?'swing':l.state; if (pads[i].dataset.s!==s){ pads[i].dataset.s=s; } pads[i].style.setProperty('--load',Math.min(1,l.load/900).toFixed(2)); });
  const have=all.filter(g=>g.have).map(g=>`${g.have} ${g.name}`).join(', ')||'no goods'; if ($('goods').textContent!==have){ $('goods').textContent=have; }
  $('note').textContent=b.t<noteTill?note:'';
};
const hurt=()=>{
  if (b.worst>5.5){ const g=all.filter(g=>g.have>0).sort((a,c)=>c.have-a.have)[0]; if (g){ g.have--; load(); say(`Hard fall: you lost some ${g.name}`); } else { say('Hard fall'); } }
  b.worst=0;
  if (!fade && b.c[1]<b.safe.p[1]-7){ fade=1; b.falls++; }
};
let last=0,left=0; const dt=1/120;
const size=()=>view.resize(innerWidth,innerHeight); addEventListener('resize',size); size();
const loop=now=>{
  requestAnimationFrame(loop); const passed=Math.min(0.05,(now-last)/1000||0); last=now;
  if (playing){ left+=passed*slow; while (left>=dt){ b.step(dt); left-=dt; } for (const e of b.events){ if (e.kind==='grab' && e.l.offer){ deal(e.l.offer.folk); } } b.events.length=0; meet(); hurt(); hud(); }
  if (fade){ fade+=passed*2.2; if (fade>2 && !b.back){ b.place(b.safe.p,b.safe.yaw,b.safe.seat); b.back=true; } if (fade>3){ fade=0; b.back=false; } }
  $('veil').style.opacity=fade?Math.max(0,1-Math.abs(fade-2)):0; view.frame(b,passed);
};
document.body.classList.add('aside'); hud(); $('loading').remove(); $('menu').hidden=false; requestAnimationFrame(loop);
window.game={b,view,go,play,tune,places,trail,world,goods,purse:()=>coins};
