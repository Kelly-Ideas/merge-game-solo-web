// The Dive landing page's behaviour, shared by landing.html (uk) and landing-en.html (en).
// All the content is already in the HTML (scripts/build-landing.mjs); this only brings it to life.
// The few words it writes itself (the depth gauge) come from the page's #page-data.
(()=>{
const PAGE=JSON.parse(document.getElementById('page-data').textContent);
const S='./landing/sprites/';
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement;
const sheet=document.getElementById('sheet');
const fmt=n=>n.toLocaleString(PAGE.numberLocale);
const restart=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);};

// ---------- language switch ----------
// It goes to the other page and remembers the pick (the head script reads it on the next visit).
// The reader keeps their place: the section on screen and how far into it, restored on arrival.
const PLACE='inwater-landing-place';
document.addEventListener('click',e=>{
 const a=e.target.closest('a.lang-toggle');if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 try{
  localStorage.setItem('inwater-landing-lang',a.hreflang);
  const sec=[...document.querySelectorAll('main section[id]')].findLast(s=>s.getBoundingClientRect().top<=innerHeight*.3);
  if(sec)sessionStorage.setItem(PLACE,JSON.stringify({id:sec.id,off:scrollY-(sec.getBoundingClientRect().top+scrollY)}));
 }catch{}
});
try{
 const place=JSON.parse(sessionStorage.getItem(PLACE)||'null');sessionStorage.removeItem(PLACE);
 const sec=place&&document.getElementById(place.id);
 if(sec&&!location.hash){history.scrollRestoration='manual';scrollTo({top:sec.getBoundingClientRect().top+scrollY+place.off,behavior:'instant'});}
}catch{}

// the phone menu closes once a section is picked
sheet.addEventListener('click',e=>{if(e.target.closest('a'))sheet.hidePopover?.();});

// ---------- visitors: a tap shows the visitor's other pose and pops its reward ----------
document.addEventListener('click',e=>{
 const card=e.target.closest('.vis');if(!card)return;
 const on=card.classList.toggle('on');card.querySelector('.art').setAttribute('aria-pressed',String(on));
 if(on){const f=document.createElement('span');f.className='floater';f.setAttribute('aria-hidden','true');f.textContent=card.dataset.reward;card.querySelector('.art').append(f);setTimeout(()=>f.remove(),1200);}
});

// ---------- how it plays ----------
// The three scenes take turns while the gate is on screen; a tap (or the pointer) plays one right away,
// and a tap also moves that scene on to the next creature.
const stepsEl=document.getElementById('steps'),stepEls=[...stepsEl.children];
const REEF=PAGE.reef,stepTier=[2,2];
let stepI=-1,stepTimer=0;
function playStep(i){
 stepI=i;
 if(reduceMotion.matches)return;
 stepsEl.classList.add('live');
 stepEls.forEach((s,j)=>{s.classList.toggle('on',j===i);if(j!==i)s.classList.remove('play');});
 restart(stepEls[i],'play');
}
function queueStep(wait){
 clearTimeout(stepTimer);
 if(reduceMotion.matches)return;
 stepTimer=setTimeout(()=>{playStep((stepI+1)%stepEls.length);queueStep(2700);},wait);
}
function nextCreature(i){
 if(i>1)return;
 const k=stepTier[i]=(stepTier[i]+1)%(REEF.length-1),s=stepEls[i];
 if(i===0)s.querySelector('.faller').src=`${S}${REEF[k]}.webp`;
 else{
  for(const img of s.querySelectorAll('.l,.r'))img.src=`${S}${REEF[k]}.webp`;
  s.querySelector('.big').src=`${S}${REEF[k+1]}.webp`;
  s.querySelector('.plus').textContent='+'+10*2**k;
 }
}
stepEls.forEach((s,i)=>{
 s.addEventListener('click',()=>{nextCreature(i);playStep(i);queueStep(2700);});
 s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&stepI!==i){playStep(i);queueStep(2700);}});
});
new IntersectionObserver(([e])=>{if(e.isIntersecting)queueStep(350);else clearTimeout(stepTimer);},{threshold:.3}).observe(stepsEl);

// ---------- reveal on scroll ----------
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}},{rootMargin:'0px 0px -8% 0px'});
for(const el of document.querySelectorAll('.reveal'))io.observe(el);

// ---------- glowing specks in the deep ----------
for(const box of document.querySelectorAll('[data-specks]')){
 for(let i=+box.dataset.specks;i--;){
  const s=document.createElement('i');
  s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:${-Math.random()*4}s;transform:scale(${.5+Math.random()})`;
  box.append(s);
 }
}

// ---------- the island: the depth reading follows the scroll between the sections' depths ----------
const island=document.getElementById('island');
const gaugeM=document.getElementById('gauge-m'),gaugeWhere=document.getElementById('gauge-where');
const navLinks=[...document.querySelectorAll('[data-sec]')];
const SEC={how:'how',reef:'worlds',lake:'worlds',treasure:'worlds',abyss:'worlds',visitors:'visitors',safe:'safe'};
const cssProgress=CSS.supports('animation-timeline','scroll()');
const depthEls=[...document.querySelectorAll('[data-depth]')],worldsEl=document.getElementById('worlds');
let anchors=[],deepAt=0,lastWhere='';
// section positions only change on resize (and once the fonts and pictures settle), not on every scroll
function measure(){
 anchors=[{y:innerHeight*.45,m:0,where:'surface'},...depthEls.map(el=>({y:el.getBoundingClientRect().top+scrollY,m:+el.dataset.depth,where:el.dataset.where}))].sort((a,b)=>a.y-b.y);
 deepAt=worldsEl.getBoundingClientRect().top+scrollY-innerHeight*.3;
}
function updateGauge(){
 const a=anchors,y=scrollY+innerHeight*.45;
 let i=0;while(i<a.length-1&&a[i+1].y<=y)i++;
 const p=a[i],q=a[i+1]||p,t=q===p?0:Math.min(1,Math.max(0,(y-p.y)/(q.y-p.y)));
 const m=Math.round(p.m+(q.m-p.m)*t);
 const where=PAGE.where[t>.5?q.where:p.where]||'';
 gaugeM.textContent=(m?'−':'')+fmt(m)+' '+PAGE.m;
 gaugeWhere.textContent=where;
 if(!cssProgress)island.style.setProperty('--p',Math.min(1,scrollY/Math.max(1,root.scrollHeight-innerHeight)));
 const compact=scrollY>Math.min(innerHeight*.4,280);
 island.classList.toggle('compact',compact);
 // a new place on the dive gives the island a small nudge, like a live activity
 if(compact&&lastWhere&&where!==lastWhere&&!reduceMotion.matches)restart(island,'bump');
 lastWhere=where;
 const sec=SEC[p.where];
 for(const l of navLinks){if(l.dataset.sec===sec)l.setAttribute('aria-current','true');else l.removeAttribute('aria-current');}
 document.body.classList.toggle('deep',scrollY>deepAt);
}
island.addEventListener('animationend',e=>{if(e.animationName==='bump')island.classList.remove('bump');});
let ticking=false;
const onScroll=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;updateGauge();});}};
const remeasure=()=>{measure();updateGauge();};
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',remeasure);
new ResizeObserver(remeasure).observe(document.body);
remeasure();

// ---------- a few bubbles rising through the page ----------
if(!reduceMotion.matches){
 const box=document.getElementById('bubbles');
 for(let i=0;i<14;i++){const b=document.createElement('span');const s=6+Math.random()*16;b.style.cssText=`left:${Math.random()*100}%;width:${s}px;height:${s}px;animation-duration:${12+Math.random()*14}s;animation-delay:${-Math.random()*20}s;--dx:${(Math.random()*60-30).toFixed(0)}px`;box.append(b);}
}

// ---------- live light shafts over the hero painting ----------
(()=>{
 const sea=document.querySelector('.sea'),cv=sea?.querySelector('.godrays'),img=sea?.querySelector('img');
 if(!cv||reduceMotion.matches)return;
 const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'low-power'});
 if(!gl)return;
 const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const FS=`precision mediump float;
 uniform vec2 uRes,uSun;uniform float uT,uK;
 float h(float n){return fract(sin(n)*43758.5453);}
 float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
 float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float k=dot(i,vec2(1.,57.));
  return mix(mix(h(k),h(k+1.),f.x),mix(h(k+57.),h(k+58.),f.x),f.y);}
 void main(){
  vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 d=q-uSun;float r=length(d)+1.,a=atan(d.y,d.x);
  /* shafts: noise along the angle, two speeds, so beams drift, split and merge */
  float s1=n1(a*34.+uT*.32)*n1(a*15.-uT*.19+3.7);
  float s2=n1(a*84.-uT*.55+11.);
  float rays=pow(s1,1.7)*1.5+pow(s2,3.)*.55;
  float down=smoothstep(-.25,.55,d.y/r);
  float fall=exp(-r/(uRes.y*.55));
  float breathe=.85+.15*sin(uT*.9)+.05*sin(uT*2.3);
  float glow=(exp(-r/(uRes.y*.07))*.8+exp(-r/(uRes.y*.3))*.22)*breathe;
  /* caustic sparkle along the surface */
  float y=q.y/uRes.y;
  float c=n2(q*.016*uK+vec2(uT*.22,uT*.08))*n2(q*.029*uK-vec2(uT*.16,-uT*.06));
  float caus=smoothstep(.24,.46,c)*smoothstep(.2,0.,y)*.4;
  float I=clamp(rays*fall*down*.6+glow+caus,0.,1.);
  vec3 col=mix(vec3(.8,1.,1.),vec3(1.,.97,.84),clamp(glow*1.4,0.,1.));
  gl_FragColor=vec4(col*I,I);
 }`;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return gl.getShaderParameter(o,gl.COMPILE_STATUS)?o:null;};
 const vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);if(!vs||!fs)return;
 const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
 gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const U={res:gl.getUniformLocation(pr,'uRes'),sun:gl.getUniformLocation(pr,'uSun'),t:gl.getUniformLocation(pr,'uT'),k:gl.getUniformLocation(pr,'uK')};
 // where the sun is in the painting (take b): 36.4% across, 8.6% down; the phone crop starts 3700 px in, so it is off to the left
 const SUN={wide:[.364,.086],m:[(2306-3700)/1344,.086]};
 let scale=1,sun=[0,0],lean=[0,0],aim=[0,0],run=false,raf=0;
 const t0=performance.now();
 function layout(){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  scale=Math.min(devicePixelRatio||1,2)*.5;
  cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);gl.viewport(0,0,cv.width,cv.height);
  const nw=img.naturalWidth,nh=img.naturalHeight;
  if(nw){
   const cw=img.clientWidth,ch=img.clientHeight,k=Math.max(cw/nw,ch/nh),dw=nw*k,dh=nh*k;
   const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
   const [u,v]=/-m\./.test(img.currentSrc)?SUN.m:SUN.wide;
   sun=[(cw-dw)*px+u*dw,(ch-dh)*py+v*dh];
  }
 }
 function frame(now){
  raf=0;if(!run)return;
  lean[0]+=(aim[0]-lean[0])*.04;lean[1]+=(aim[1]-lean[1])*.04;
  gl.uniform2f(U.res,cv.width,cv.height);
  gl.uniform2f(U.sun,(sun[0]+lean[0])*scale,(sun[1]+lean[1])*scale);
  gl.uniform1f(U.t,(now-t0)/1000);gl.uniform1f(U.k,1/scale);
  gl.drawArrays(gl.TRIANGLES,0,3);
  raf=requestAnimationFrame(frame);
 }
 const go=on=>{run=on&&!document.hidden;if(run&&!raf)raf=requestAnimationFrame(frame);};
 let seen=true;
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;go(seen);}).observe(sea);
 document.addEventListener('visibilitychange',()=>go(seen));
 addEventListener('resize',layout);
 // the picture can load late, or swap source when the screen crosses the phone breakpoint
 img.addEventListener('load',layout);
 // the sun leans a little toward the pointer
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;aim=[(e.clientX/innerWidth-.5)*60,(e.clientY/innerHeight-.5)*24];},{passive:true});
 layout();sea.classList.add('gl');go(true);
})();

// ---------- kinetic scroll ----------
// The wheel glides: each notch moves a target and the page eases toward it (exponential, no overshoot). Phones keep
// their own native momentum. The scroll speed also drives --kv, so the creatures trail behind and spring back.
(()=>{
 if(reduceMotion.matches)return;
 const fine=matchMedia('(pointer:fine)');
 const max=()=>root.scrollHeight-innerHeight;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 let cur=scrollY,tgt=scrollY,gliding=false,t0=0;
 function glide(now){
  const dt=Math.min(64,now-(t0||now));t0=now;
  cur+=(tgt-cur)*(1-Math.exp(-dt/120));
  if(Math.abs(tgt-cur)<.5){cur=tgt;gliding=false;}
  scrollTo({top:cur,behavior:'instant'});
  if(gliding)requestAnimationFrame(glide);else t0=0;
 }
 function glideTo(y){tgt=clamp(y,0,max());if(!gliding){cur=scrollY;gliding=true;requestAnimationFrame(glide);}}
 // does something under the pointer scroll this way on its own (the menu sheet, a tall box)?
 function ownScroller(el,dy){
  for(el=el instanceof Element?el:null;el&&el!==document.body;el=el.parentElement){
   const cs=getComputedStyle(el);
   if(/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+1){
    if(dy>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>0)return true;
   }
  }
  return false;
 }
 addEventListener('wheel',e=>{
  if(!fine.matches||e.ctrlKey||e.defaultPrevented)return;
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;           // sideways: the creature ladders scroll themselves
  if(ownScroller(e.target,e.deltaY))return;
  e.preventDefault();
  const unit=e.deltaMode===1?40:e.deltaMode===2?innerHeight:1;
  glideTo((gliding?tgt:scrollY)+e.deltaY*unit);
 },{passive:false});
 // keyboard, scrollbar, find-in-page: follow wherever the page went
 addEventListener('scroll',()=>{if(!gliding){cur=tgt=scrollY;}},{passive:true});
 // in-page links glide too
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
  const id=a.getAttribute('href').slice(1),el=id?document.getElementById(id):null;if(!el)return;
  e.preventDefault();
  const pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0;
  glideTo(el.getBoundingClientRect().top+scrollY-pad);
  history.pushState(null,'','#'+id);
 });
 // kinetic drag from scroll speed, on every device
 let prevY=scrollY,kv=0,last=0,running=false;
 function drag(now){
  const dt=Math.min(64,now-(last||now)||16);last=now;
  const v=(scrollY-prevY)/dt;prevY=scrollY;               // px per ms
  kv+=(clamp(v*22,-46,46)-kv)*(1-Math.exp(-dt/160));
  root.style.setProperty('--kv',kv.toFixed(2));
  if(Math.abs(kv)>.05||Math.abs(v)>.001)requestAnimationFrame(drag);
  else{running=false;last=0;root.style.setProperty('--kv','0');}
 }
 addEventListener('scroll',()=>{if(!running){running=true;prevY=scrollY;requestAnimationFrame(drag);}},{passive:true});
})();
})();
