'use strict';
// Coordinates in the mouse frame: X across, Y up, negative Z at the cable end.
(() => {
  const $ = s => document.querySelector(s);
  const canvas = $('#mouse3d'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {sin,cos,PI,sqrt,abs,min,max,pow,hypot} = Math, tau=2*PI;
  const clamp=x=>max(0,min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const shell=0x303138, rim=0x191a20, seam=0x090910, rubber=0x25262a, metal=0x71727a;
  const board=0x163734, chip=0x17191f, gold=0xc79954, ivory=0xbfc1bc;
  const vertices=[], triangles=[];
  // Each parametric patch has independent normals along its hard edges.
  function surface(group,color,nu,nv,pos,gloss=.16) {
    const base=vertices.length;
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,p=pos(u,v),d=.0001;
      const a=pos(min(1,u+d),v),b=pos(max(0,u-d),v);
      const c=pos(u,min(1,v+d)),e=pos(u,max(0,v-d));
      const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
      const l=c[0]-e[0],m=c[1]-e[1],n=c[2]-e[2];
      let nx=y*n-z*m,ny=z*l-x*n,nz=x*m-y*l;
      const k=1/(hypot(nx,ny,nz)||1);
      vertices.push([...p,nx*k,ny*k,nz*k,color>>16,color>>8&255,color&255,gloss,group]);
      if(i&&j){
        const t=vertices.length-1,s=t-nu-1;
        triangles.push(s-1,s,t,s-1,t,t-1);
      }
    }
  }
  function box(g,col,x,y,z,w,h,d){
    for(const sign of [-1,1]){
      surface(g,col,1,1,(u,v)=>[x+w*(u-.5),y+sign*h/2,z+d*(v-.5)]);
      surface(g,col,1,1,(u,v)=>[x+w*sign/2,y+h*(u-.5),z+d*(v-.5)]);
      surface(g,col,1,1,(u,v)=>[x+w*(u-.5),y+h*(v-.5),z+d*sign/2]);
    }
  }
  function tube(g,col,x,y,z,r,h,axis=false,N=20){
    const point=(a,b,c)=>axis?[x+b,y+a,z+c]:[x+a,y+b,z+c];
    surface(g,col,N,1,(u,v)=>point(r*cos(tau*u),h*(v-.5),r*sin(tau*u)),.32);
    for(const sign of [-1,1])surface(g,col,N,1,(u,v)=>point((.001+.999*v)*r*cos(tau*u),sign*h/2,(.001+.999*v)*r*sin(tau*u)));
  }
  const W=z=>sqrt(max(.00000001,1-pow(z/1.86,4)))*(.92+.067*sin(2.65*z-.8)+.022*z);
  const H=z=>edge(z)+(.874+.212*z)*sqrt(max(0,1-(z/1.86)**2));
  const edge=z=>.27+.025*cos(z*3);
  // Lower chassis, rubber strip and polished trim.
  function deck(g,col,scale,y,h){
    const p=(u,v,t)=>{const z=1.86*cos(PI*u);return [v*scale*W(z),y+t*h,z*scale]};
    surface(g,col,56,1,(u,v)=>p(u,2*v-1,1));
    surface(g,col,56,1,(u,v)=>p(u,2*v-1,0));
    for(const side of [-1,1])surface(g,col,56,1,(u,v)=>p(u,side,v));
  }
  deck(0,seam,.94,0,.064);
  deck(0,rim,.988,.064,.12);
  deck(0,metal,.992,.184,.026);
  deck(0,0x121318,.965,.21,.052);
  for(const x of [-.53,.53])for(const z of [-1.16,1.16]){
    tube(0,rim,x,.31,z,.094,.12);
    tube(0,metal,x,.373,z,.055,.018,false,12);
    box(0,seam,x,.384,z,.06,.008,.012);
  }
  // Optical module and lens.
  box(1,chip,0,.31,.04,.52,.09,.55);
  tube(1,metal,0,.37,.04,.218,.055);
  tube(1,0x35183a,0,.41,.04,.169,.04);
  tube(1,0xe42b5a,0,.441,.04,.108,.027);
  tube(1,0xffdbbf,-.034,.46,.008,.045,.016);
  // Main board with traces, contacts, IC and wrapped cell.
  deck(2,board,.78,.39,.066);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(.19+.071*i),z=-.46+.075*i;
      box(2,metal,x,.459,z,.013,.009,.76);
      box(2,gold,x,.464,z+.38,.047,.012,.054);
      box(2,metal,s*.225,.46,-.74+i*.08,.35,.008,.012);
    }
    for(let i=0;i<8;i++)box(2,ivory,s*.213,.5,-.15+i*.047,.086,.045,.022);
    for(let i=0;i<4;i++)box(2,chip,s*.49,.495,-.76+i*.18,.084,.073,.108);
  }
  box(2,chip,0,.515,.016,.39,.105,.426);
  tube(2,metal,-.126,.57,-.11,.023,.01,false,8);
  box(2,0x35373c,0,.552,.795,.83,.185,.78);
  box(2,0x85888e,0,.64,.795,.79,.061,.73);
  for(const z of [.55,1.05])box(2,seam,0,.67,z,.81,.027,.064);
  box(2,chip,0,.5,-1.32,.3,.094,.18);
  // Tactile micro-switches and a ridged rubber wheel on an axle.
  for(const s of [-1,1]){
    box(7,chip,s*.347,.535,-.965,.215,.161,.40);
    box(7,ivory,s*.347,.62,-.965,.217,.039,.40);
    box(7,0x6ec79c,s*.347,.662,-1.015,.10,.045,.126);
    box(3,seam,s*.173,.60,-.91,.058,.30,.22);
  }
  tube(3,metal,0,.774,-.91,.057,.49,true);
  tube(3,rim,0,.774,-.91,.325,.26,true,44);
  for(const s of [-1,1]){
    tube(3,metal,s*.133,.774,-.91,.263,.022,true);
    tube(3,seam,s*.148,.774,-.91,.172,.02,true);
    tube(3,metal,s*.165,.774,-.91,.065,.025,true);
  }
  surface(3,rubber,160,8,(u,v)=>{
    const r=.329+.009*cos(40*tau*u)+.014*sin(PI*v);
    return [(v-.5)*.248,.774+r*cos(tau*u),-.91+r*sin(tau*u)];
  },.26);
  // Palm cover and separate click paddles, including the cutout around the wheel.
  for(const part of [4,5,6]){
    const palm=part===4;
    for(const s of (palm?[-1,1]:[part===5?-1:1])){
      function cover(u,v,t=0){
        const z=palm?-.244+2.104*sin(u*PI/2):-1.86+1.595*(1-cos(u*PI/2));
        const w=W(z);
        const gap=palm?0:min(w*.88,.012+.137*sqrt(clamp(1-((z+.94)/.452)**8)));
        const angle=Math.asin(gap/w)*(1-v)+PI/2*v;
        return [s*(w-t*.025)*sin(angle),edge(z)+(H(z)-edge(z))*cos(angle)-t*.05,z];
      }
      surface(part,shell,60,26,cover,.25);
      surface(part,rim,60,1,(u,v)=>cover(u,1,v),.4);
      if(!palm)surface(part,seam,60,1,(u,v)=>cover(u,0,v));
      surface(part,seam,24,1,(u,v)=>cover(palm?0:1,u,v));
    }
  }
  for(const z of [.12,.66]){
    const w=W(z);
    box(4,seam,-w*.972,.524,z,.092,.145,.466);
    box(4,0x393a42,-w*.993,.542,z,.108,.115,.432);
  }

  // Narrow status light between the button panels.
  box(5,0x79d83c,0,H(-.392)+.002,-.392,.074,.015,.023);
  // A depth buffer keeps the parts correctly occluded at every viewing angle.
  // Render only when the rotation, size or scroll position changes.
  const projected=new Float32Array(vertices.length*6), faces=new Uint16Array(triangles);
  let frame,depth,width=0,height=0;
  function render(t,rotation,w,h){
    if(width!==w||height!==h){
      width=canvas.width=w;height=canvas.height=h;
      frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
    }
    const rgb=frame.data;
    rgb.fill(0);depth.fill(-10000);
    const open=smooth(t),lift=smooth(t/.38),wheel=smooth((t-.23)/.44),pcb=smooth((t-.52)/.48);
    const yaw=.695+open*.325+rotation,elev=.76-.43*open;
    const C=cos(yaw),S=sin(yaw),A=cos(elev),B=sin(elev);
    const offsets=[0,.21*pcb,.99*pcb,1.04*wheel+.99*pcb,1.19*lift+1.04*wheel+.99*pcb,1.32*lift+1.04*wheel+.99*pcb,1.32*lift+1.04*wheel+.99*pcb];
    let x0=100,x1=-100,y0=100,y1=-100;
    for(let i=0;i<vertices.length;i++){
      const p=vertices[i],g=p[10],k=i*6;
      const x=p[0]+(g===5?-.13:g===6?.13:0)*lift+(g===7?Math.sign(p[0])*.33*wheel:0);
      const y=p[1]+offsets[g===7?3:g],z=p[2]+(g===4?.15:g===5||g===6?-.15:0)*lift;
      const d=C*z-S*x;
      const X=C*x+S*z,Y=B*d-A*y;
      x0=min(x0,X);x1=max(x1,X);y0=min(y0,Y);y1=max(y1,Y);
      projected[k]=X;projected[k+1]=Y;projected[k+2]=A*d+B*y;
      const nd=C*p[5]-S*p[3];
      let nx=C*p[3]+S*p[5],ny=A*p[4]-B*nd,nz=A*nd+B*p[4];
      if(nz<0){nx=-nx;ny=-ny;nz=-nz}
      const key=max(0,-.54*nx+.77*ny+.34*nz);
      const edgeLight=pow(1-nz,3);
      const shine=p[9]*pow(max(0,-.325*nx+.469*ny+.819*nz),29);
      const matte=p[6]===48&&p[7]===49;
      const light=matte ? .29+.53*key+.17*max(0,nx)+.24*edgeLight
                        : .46+.52*key+.065*max(0,nx)+.13*edgeLight;
      const shadow=g===0?.82+.18*pcb:g===2?.9+.10*wheel:1;
      const strip=pow(max(0,.64*nx+.66*ny+.39*nz),13);
      const glint=matte ? shine*55+strip*17+edgeLight*14 : shine*117+edgeLight*12;
      projected[k+3]=min(255,p[6]*light*shadow+glint);
      projected[k+4]=min(255,p[7]*(light-.015*(1-key))*shadow+glint);
      projected[k+5]=min(255,p[8]*(light+.02*(1-key))*shadow+glint+3);
    }
    const scale=min(w*.9/max(3.65,x1-x0),h*.88/max(2.56,y1-y0));
    const dx=w*.5-scale*(x0+x1)/2,dy=h*(.47+.03*open)-scale*(y0+y1)/2;
    for(let i=0;i<projected.length;i+=6){
      projected[i]=projected[i]*scale+dx;projected[i+1]=projected[i+1]*scale+dy;
    }
    const v=projected;
    for(let j=0;j<faces.length;j+=3){
      const a=6*faces[j],b=6*faces[j+1],c=6*faces[j+2];
      const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const xMin=max(0,Math.ceil(min(ax,bx,cx))),xMax=min(w-1,max(ax,bx,cx)|0);
      const yMin=max(0,Math.ceil(min(ay,by,cy))),yMax=min(h-1,max(ay,by,cy)|0);
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(abs(det)<.00001||xMin>xMax)continue;
      const du=(cy-ay)/det,dv=(ay-by)/det;
      for(let y=yMin;y<=yMax;y++){
        let u=(xMin-ax)*du+(y-ay)*(ax-cx)/det;
        let f=(xMin-ax)*dv+(y-ay)*(bx-ax)/det;
        for(let x=xMin,idx=y*w+xMin;x<=xMax;x++,idx++,u+=du,f+=dv){
          const r=1-u-f;
          if(u<-.00001||f<-.00001||r<-.00001)continue;
          const z=r*v[a+2]+u*v[b+2]+f*v[c+2];
          if(z<=depth[idx])continue;
          depth[idx]=z;
          const n=idx*4;
          rgb[n]=r*v[a+3]+u*v[b+3]+f*v[c+3];
          rgb[n+1]=r*v[a+4]+u*v[b+4]+f*v[c+4];
          rgb[n+2]=r*v[a+5]+u*v[b+5]+f*v[c+5];
          rgb[n+3]=255;
        }
      }
    }
    // Fine, low-contrast surface grain and occlusion at seams.
    const radius=max(1,Math.round(scale*.028));
    for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
      const i=y*w+x,n=i*4;
      if(!rgb[n+3]) continue;
      const z=depth[i]+.036,dy=radius*w;
      const ao=(depth[i-radius]>z)+(depth[i+radius]>z)+(depth[i-dy]>z)+(depth[i+dy]>z);
      let hash=Math.imul(i,0x45d9f3b);
      hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
      const grain=((hash&255)/255-.5)*7;
      for(let c=n;c<n+3;c++)rgb[c]=rgb[c]*(1-.095*ao)+grain;
    }
    ctx.putImageData(frame,0,0);
  }
  const home=$('#home'),stage=$('.mouse-stage'),viewer=$('#viewer');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const photos=Array.from(viewer.querySelectorAll('.viper')),reset=$('.rotate-back');
  const turn=tau/photos.length;
  let active=0;
  const ready=p=>p.complete&&p.naturalWidth>0;
  photos.forEach(p=>p.addEventListener('load',schedule));
  let angle=0,manual=0,progress=0,step=-1,travel=0,raf=0,settle;
  function draw(final=false){
    raf=0;
    const t=progress=motion.matches?manual:clamp(($('#navbar').offsetHeight-home.getBoundingClientRect().top)/travel);
    step=Math.round(t*4);
    // Only scrolling into the teardown exposes the illustrative renderer.
    // Keep the last loaded shot while another angle decodes.
    const blend=smooth((t-.1)/.12);
    const pose=Math.round(angle/turn);
    const next=(pose%photos.length+photos.length)%photos.length;
    if(ready(photos[next]))active=next;
    else if(!ready(photos[active]))active=max(0,photos.findIndex(ready));
    photos.forEach((photo,i)=>{
      photo.style.opacity=i===active?1-blend:0;
      photo.setAttribute('aria-hidden',i!==active||blend===1);
      photo.style.transform=motion.matches?'none':'perspective(950px) rotateY('+((angle/turn-pose)*24)+'deg)';
    });
    canvas.style.opacity=blend;
    reset.hidden=abs(sin(angle/2))<.001;
    if(!blend){clearTimeout(settle);return}
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=final?min(devicePixelRatio*1.4,1250/max(w,h)):min(1.25,510/max(w,h));
    render(clamp((t-.06)/.94),angle,Math.round(w*ratio),Math.round(h*ratio));
    clearTimeout(settle);
    if(!final)settle=setTimeout(()=>draw(true),140);
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(()=>draw())}
  function layout(){
    const bar=$('#navbar').offsetHeight;
    const available=window.innerHeight-bar;
    const overflow=max(0,stage.offsetHeight-available);
    travel=motion.matches?0:Math.round(max(520,available*1.45));
    stage.style.top=(bar-overflow)+'px';
    home.style.height=stage.offsetHeight+travel+'px';
    step=-1;draw(true);
  }
  function go(i){
    manual=clamp(i/4);
    if(motion.matches)draw(true);
    else window.scrollTo({top:window.scrollY+home.getBoundingClientRect().top-$('#navbar').offsetHeight+manual*travel,behavior:'smooth'});
  }
  $('.rotate-back').onclick = ()=>{angle=0;schedule()};
  let drag=null;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,start:e.clientX,yaw:angle};
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    angle=drag.yaw+(e.clientX-drag.start)*tau/canvas.clientWidth;
    schedule();
  };
  canvas.onpointerup=e=>{
    if(drag&&e.pointerId===drag.id&&progress<=.1){
      const dx=e.clientX-drag.start;
      if(abs(dx)>12&&Math.round(angle/turn)===Math.round(drag.yaw/turn))
        angle=(Math.round(drag.yaw/turn)+Math.sign(dx))*turn;
    }
    if(drag&&e.pointerId===drag.id&&abs(e.clientX-drag.start)<5&&motion.matches)go(step===4?0:step+1);
  };
  canvas.onlostpointercapture=()=>{
    drag=null;
    if(progress<=.1){angle=Math.round(angle/turn)*turn;schedule()}
  };
  canvas.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){angle+=(e.key==='ArrowRight'?1:-1)*(progress<=.1?turn:.22);schedule()}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')go(step+(e.key==='ArrowDown'?1:-1));
    else return;
    e.preventDefault();
  };
  viewer.hidden=false;
  home.classList.add('interactive');
  try{layout()}catch(error){
    home.classList.remove('interactive');viewer.hidden=true;
    home.style.height='';stage.style.top='';return;
  }
  addEventListener('scroll',()=>{
    const top=home.getBoundingClientRect().top-$('#navbar').offsetHeight;
    if(!motion.matches&&!(top>=0&&progress===0)&&!(top<=-travel&&progress===1))schedule();
  },{passive:true});
  addEventListener('resize',layout);
  motion.addEventListener('change',layout);
  document.fonts.ready.then(layout);
})();
