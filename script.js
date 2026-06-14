/* ============ NAV scroll state ============ */
const nav=document.getElementById('nav');
addEventListener('scroll',()=>nav.classList.toggle('scrolled',scrollY>40),{passive:true});

/* ============ Hamburger / mobile menu ============ */
(function(){
  const burger=document.getElementById('burger');
  const menu=document.getElementById('mobileMenu');
  function toggle(open){
    const willOpen=open!==undefined?open:!menu.classList.contains('open');
    menu.classList.toggle('open',willOpen);
    burger.classList.toggle('open',willOpen);
    burger.setAttribute('aria-expanded',willOpen);
    document.body.style.overflow=willOpen?'hidden':'';
  }
  burger.addEventListener('click',()=>toggle());
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>toggle(false)));
  addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false);});
})();

/* ============ Hero title letter drop ============ */
(function(){
  const el=document.getElementById('heroTitle');
  if(!el)return;
  const text=el.textContent.trim();
  el.innerHTML='';
  [...text].forEach((c,i)=>{
    const s=document.createElement('span');
    s.className='ch';s.textContent=c;
    s.style.animationDelay=(0.45+i*0.08)+'s';
    el.appendChild(s);
  });
})();

/* ============ Reveal on scroll ============ */
const io=new IntersectionObserver((entries)=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
},{threshold:.18});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ============ Highlight today's hours ============ */
(function(){
  const d=new Date().getDay(); // 0 Sun .. 6 Sat
  document.querySelectorAll('#hoursTable tr').forEach(tr=>{
    const spec=tr.dataset.day;let days=[];
    if(spec.includes('-')){const[a,b]=spec.split('-').map(Number);for(let i=a;i<=b;i++)days.push(i);}
    else days=spec.split(',').map(Number);
    if(days.includes(d))tr.classList.add('today');
  });
})();

/* ============================================================
   SCROLL-DRIVEN COFFEE BEAN POUR
   Beans fall in from the top and fill the entire hero from the
   bottom up as you scroll DOWN; scroll UP and they spill back.
   Position is a pure function of scroll progress -> reverses
   perfectly.
   ============================================================ */
(function(){
  const canvas=document.getElementById('beanCanvas');
  const ctx=canvas.getContext('2d');
  const heroScroll=document.querySelector('.hero-scroll');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

  let W=0,H=0,DPR=1,beans=[],spout={x:0,y:0};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  function build(){
    DPR=Math.min(devicePixelRatio||1,2);
    W=canvas.clientWidth;H=canvas.clientHeight;
    canvas.width=W*DPR;canvas.height=H*DPR;
    ctx.setTransform(DPR,0,0,DPR,0,0);

    spout.x=W*0.5; spout.y=-H*0.05;
    const rnd=mulberry(2024);
    beans=[];
    // Jittered brick grid of targets covering the ENTIRE hero, so a
    // full scroll buries the viewport with beans from top to bottom.
    const cell=Math.max(34,Math.min(W,H)*0.05);
    const cols=Math.ceil(W/cell)+2;
    const rows=Math.ceil(H/cell)+2;
    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        const offset=(r%2)*cell*0.5;                       // brick stagger
        const tx=c*cell+offset-cell*0.5+(rnd()-0.5)*cell*0.7;
        const ty=r*cell-cell*0.5+(rnd()-0.5)*cell*0.7;
        const yNorm=clamp(ty/H,0,1);
        // fill from the bottom up: lower beans settle first
        const start=clamp((1-yNorm)*0.8+(rnd()-0.5)*0.07,0,0.96);
        const dur=0.12+rnd()*0.12;
        beans.push({tx,ty,start,dur,
          size:cell*0.5+rnd()*cell*0.28,
          rot:rnd()*Math.PI,
          spin:(rnd()*2-1)*5,
          hue:rnd()});
      }
    }
    // draw lower beans first so beans above overlap them on top
    beans.sort((a,b)=>b.ty-a.ty);
  }

  function easeIn(t){return t*t;}
  function easeOut(t){return 1-(1-t)*(1-t);}

  function drawBean(x,y,size,rot,hue){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(rot);
    const w=size,h=size*1.4;
    const g=ctx.createLinearGradient(-w,-h,w,h);
    g.addColorStop(0,'#7d5230');g.addColorStop(.5,hue>.5?'#4a2c15':'#5a3618');g.addColorStop(1,'#311d0c');
    ctx.fillStyle=g;
    ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(232,209,176,.22)';
    ctx.beginPath();ctx.ellipse(-w*0.3,-h*0.35,w*0.4,h*0.35,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(28,17,8,.85)';ctx.lineWidth=Math.max(1,size*0.16);
    ctx.beginPath();
    ctx.moveTo(0,-h*0.78);
    ctx.quadraticCurveTo(w*0.5,0,0,h*0.78);
    ctx.stroke();
    ctx.restore();
  }

  function frame(progress){
    ctx.clearRect(0,0,W,H);
    const p=reduce?1:progress;

    for(const b of beans){
      let lp=(p-b.start)/b.dur;
      if(lp<=0) continue;
      if(lp>1)lp=1;
      const ex=easeOut(lp), ey=easeIn(lp);
      const x=spout.x + (b.tx-spout.x)*ex;
      const y=spout.y + (b.ty-spout.y)*ey;
      const rot=b.rot + b.spin*lp;
      ctx.globalAlpha=Math.min(1,lp*4);
      drawBean(x,y,b.size,rot,b.hue);
    }
    ctx.globalAlpha=1;
  }

  function onScroll(){
    const rect=heroScroll.getBoundingClientRect();
    const total=heroScroll.offsetHeight-innerHeight;
    let prog=total>0 ? (-rect.top)/total : 0;
    prog=Math.max(0,Math.min(1,prog));
    frame(prog);
  }

  function init(){build();onScroll();}
  addEventListener('resize',init);
  addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});
  init();
  setTimeout(init,300);
})();
