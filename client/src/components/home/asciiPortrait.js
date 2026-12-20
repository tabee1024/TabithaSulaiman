// V15 optical field, ported from the approved HTML. Native canvas; no animation dependency.
function sampleGrid(stage, portraitImage){
  if(!stage.isConnected||!portraitImage.complete||!portraitImage.naturalWidth)return null;
  const w=stage.clientWidth,h=stage.clientHeight;if(w<5||h<5)return null;
  const cell=Math.max(5,Math.min(8,w/90)),cw=cell*.67,ch=cell*1.12,cols=Math.floor(w/cw),rows=Math.floor(h/ch),sample=document.createElement('canvas');
  sample.width=cols;sample.height=rows;const cx=sample.getContext('2d',{willReadFrequently:true});cx.fillStyle='#f5f0e9';cx.fillRect(0,0,cols,rows);
  const r=Math.min(w/portraitImage.naturalWidth,h/portraitImage.naturalHeight)*.94,dw=portraitImage.naturalWidth*r/cw,dh=portraitImage.naturalHeight*r/ch;cx.drawImage(portraitImage,(cols-dw)/2,(rows-dh)/2,dw,dh);
  const pixels=cx.getImageData(0,0,cols,rows).data,chars='@%#*+=-:. ',glyphs=[];const dpr=Math.min(devicePixelRatio||1,2);
  const mono=stage.querySelector('.ascii-mono'),overlay=stage.querySelector('.ascii-color');
  for(const cv of [mono,overlay]){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.font=`${cell}px monospace`;c.textBaseline='top'}
  const m=mono.getContext('2d'),c=overlay.getContext('2d');m.fillStyle='#45362c';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=(y*cols+x)*4,R=pixels[i],G=pixels[i+1],B=pixels[i+2],lum=.2126*R+.7152*G+.0722*B,letter=chars[Math.min(chars.length-1,Math.floor(lum/256*chars.length))];if(letter===' '||lum>237)continue;glyphs[y*cols+x]={x,y,letter,R,G,B};m.fillText(letter,x*cw,y*ch)}
  return {w,h,cw,ch,cols,rows,glyphs,c,cell};
}

export function mountAsciiPortrait(stage, button, imageSrc, onColorChange) {
  const portraitImage = new Image();
  const mono=stage.querySelector('.ascii-mono'),overlay=stage.querySelector('.ascii-color');
  let disposed=false;
  let grid=null,base=null,colorBase=null,locked=false,frame=0,inside=false,initialized=false,field=0,lastFrame=0;
  let x=0,y=0,tx=0,ty=0,rawVX=0,rawVY=0,vx=0,vy=0,prevX=0,prevY=0,prevTime=0;
  let levels=new Map();
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const mix=(a,b,t)=>Math.round(a+(b-a)*t);
  function clear(){if(!grid)return;if(locked){paintFull();return}grid.c.clearRect(0,0,grid.w,grid.h);mono.style.opacity='1'}
  function color(g){return `rgb(${Math.round(g.R*.83)},${Math.round(g.G*.83)},${Math.round(g.B*.83)})`}
  function paintFull(){if(!grid)return;const {c,w,h,cw,ch,glyphs}=grid;c.clearRect(0,0,w,h);mono.style.opacity='0';c.globalAlpha=1;c.font=`${grid.cell}px monospace`;for(const g of glyphs){if(!g)continue;c.fillStyle=color(g);c.fillText(g.letter,g.x*cw,g.y*ch)}}
  function reset(){if(disposed)return;if(frame)cancelAnimationFrame(frame);frame=0;grid=sampleGrid(stage, portraitImage);levels.clear();initialized=false;inside=false;field=0;lastFrame=0;vx=vy=rawVX=rawVY=0;if(!grid)return;base=document.createElement('canvas');base.width=mono.width;base.height=mono.height;base.getContext('2d').drawImage(mono,0,0);paintFull();colorBase=document.createElement('canvas');colorBase.width=overlay.width;colorBase.height=overlay.height;colorBase.getContext('2d').drawImage(overlay,0,0);clear()}
  function animate(now){frame=0;if(disposed||!stage.isConnected||!grid)return;
    const dt=lastFrame?clamp(now-lastFrame,1,40):16.7;lastFrame=now;
    const follow=1-Math.exp(-dt/44),vis=1-Math.exp(-dt/(inside?75:125));
    x+=(tx-x)*follow;y+=(ty-y)*follow;field+=((inside?1:0)-field)*vis;
    if(now-prevTime>70){rawVX*=Math.exp(-dt/65);rawVY*=Math.exp(-dt/65)}
    const ve=1-Math.exp(-dt/85);vx+=(rawVX-vx)*ve;vy+=(rawVY-vy)*ve;
    const speed=clamp(Math.hypot(vx,vy),0,2.5),speedFactor=speed/2.5,heading=Math.atan2(vy,vx);
    const radius=clamp(grid.w*.155,48,127)*(0.93+.17*speedFactor),stretch=1+speedFactor*.30;
    const ca=Math.cos(heading),sa=Math.sin(heading),{c,w,h,cw,ch,cols,rows,glyphs,cell}=grid;
    if(!inside&&field<.012&&levels.size===0){clear();lastFrame=0;initialized=false;return}
    // Smooth radius in pixel space, not Manhattan distance. Velocity elongates the field briefly.
    const reach=radius*stretch+cell*3;
    const next=new Map();
    for(let gy=Math.max(0,Math.floor((y-reach)/ch));gy<=Math.min(rows-1,Math.ceil((y+reach)/ch));gy++){
      for(let gx=Math.max(0,Math.floor((x-reach)/cw));gx<=Math.min(cols-1,Math.ceil((x+reach)/cw));gx++){
        const idx=gy*cols+gx,g=glyphs[idx];if(!g)continue;
        const dx=(gx+.5)*cw-x,dy=(gy+.5)*ch-y,u=dx*ca+dy*sa,v=-dx*sa+dy*ca;
        const d=Math.hypot(u/stretch,v)/radius;
        const target=field*(1-smooth((d-.14)/.86));
        if(target>.001)next.set(idx,{target,dx,dy,d});
      }
    }
    // Glyphs respond at different rates, so the edge ripples from cell to cell.
    for(const [idx,a] of levels){if(!next.has(idx))next.set(idx,{target:0,dx:a.dx,dy:a.dy,d:1})}
    const fresh=new Map();
    for(const [idx,a] of next){const old=levels.get(idx),value=old?.value||0;const tau=a.target>value?34+Math.min(1,a.d)*65:95;const strength=value+(a.target-value)*(1-Math.exp(-dt/tau));if(strength>.008)fresh.set(idx,{...a,value:strength})}
    levels=fresh;
    // Use the selected resting palette; the same optical field animates both modes.
    mono.style.opacity='0';c.clearRect(0,0,w,h);c.globalAlpha=1;c.drawImage(locked?colorBase:base,0,0,w,h);
    for(const [idx,a] of levels){const g=glyphs[idx];c.clearRect(g.x*cw,g.y*ch,cw+.18,ch+.18)}
    for(const [idx,a] of levels){const g=glyphs[idx],t=clamp(a.value,0,1);const dist=Math.hypot(a.dx,a.dy)||1;
      // Slight optical lift and compression, stronger when sweeping quickly.
      const depth=t*(.65+.75*speedFactor),offset=depth*Math.min(1.6,dist*.035);
      const ox=a.dx/dist*offset-vx*depth*.45,oy=a.dy/dist*offset-vy*depth*.45;
      const dark=.76-.11*t,rr=mix(locked?g.R*.83:69,g.R*dark,t),gg=mix(locked?g.G*.83:54,g.G*dark,t),bb=mix(locked?g.B*.83:44,g.B*dark,t);
      const fs=cell*(1+depth*.13);c.font=`${t>.64?'bold ':''}${fs}px monospace`;c.fillStyle=`rgb(${rr},${gg},${bb})`;
      c.fillText(g.letter,g.x*cw+ox-(fs-cell)*.28,g.y*ch+oy-(fs-cell)*.45);
    }
    frame=requestAnimationFrame(animate);
  }
  function activate(ev){if(!grid||motionPreference.matches||ev.pointerType==='touch')return;const b=stage.getBoundingClientRect(),nx=ev.clientX-b.left,ny=ev.clientY-b.top,now=performance.now();
    if(!initialized){x=tx=nx;y=ty=ny;prevX=nx;prevY=ny;prevTime=now;initialized=true;}
    const dt=Math.max(8,now-prevTime);rawVX=clamp((nx-prevX)/dt,-3,3);rawVY=clamp((ny-prevY)/dt,-3,3);prevX=nx;prevY=ny;prevTime=now;tx=nx;ty=ny;inside=true;if(!frame){lastFrame=0;frame=requestAnimationFrame(animate)}
  }
  function leave(){inside=false;rawVX=rawVY=0;if(!frame&&levels.size)frame=requestAnimationFrame(animate)}
  function toggle(){locked=!locked;onColorChange(locked);if(!frame)clear()}
  function motionChanged(){if(motionPreference.matches){if(frame)cancelAnimationFrame(frame);frame=0;inside=false;initialized=false;field=0;levels.clear();if(locked)paintFull();else clear();}}
  function imageFailed(){if(!disposed)stage.dataset.failed='true'}
  portraitImage.addEventListener('load',reset);
  portraitImage.addEventListener('error',imageFailed);
  portraitImage.src=imageSrc;
  if(portraitImage.complete&&portraitImage.naturalWidth)reset();
  const ro=new ResizeObserver(reset);ro.observe(stage);
  stage.addEventListener('pointermove',activate);
  stage.addEventListener('pointerleave',leave);
  button.addEventListener('click',toggle);
  motionPreference.addEventListener('change',motionChanged);
  return ()=>{disposed=true;if(frame)cancelAnimationFrame(frame);ro.disconnect();portraitImage.removeEventListener('load',reset);portraitImage.removeEventListener('error',imageFailed);stage.removeEventListener('pointermove',activate);stage.removeEventListener('pointerleave',leave);button.removeEventListener('click',toggle);motionPreference.removeEventListener('change',motionChanged);};
}
