'use strict';
(() => {
  const viewer = document.querySelector('#viewer');
  const control = viewer.querySelector('#mouse3d');
  const reset = viewer.querySelector('.rotate-back');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {PI, sin, cos, sqrt, abs, min, max, hypot, pow} = Math;
  const tau = 2 * PI;
  const vertices = [], indices = [];
  const black = [5,6,10], shell = [39,41,48], key = [40,42,49], rubber = [24,26,31];
  const signed = (x,n) => Math.sign(x)*pow(abs(x),n);
  // Build the shell and controls once, with independent normals across panel gaps.
  function patch(n,m,point,color,shine=1) {
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,h=.0001;
      const p=point(u,v),a=point(min(1,u+h),v),b=point(max(0,u-h),v);
      const c=point(u,min(1,v+h)),d=point(u,max(0,v-h));
      const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
      const l=c[0]-d[0],k=c[1]-d[1],r=c[2]-d[2];
      const nx=y*r-z*k,ny=z*l-x*r,nz=x*k-y*l;
      const scale=1/(hypot(nx,ny,nz)||1);
      vertices.push(...p,nx*scale,ny*scale,nz*scale,...color,shine);
      if(i&&j){
        const t=vertices.length/10-1,s=t-n-1;
        indices.push(s-1,s,t,s-1,t,t-1);
      }
    }
  }
  // Longitudinal profiles, in units of half the body length.
  const halfWidth=z=>(.48+.025*sin(z*4.2-1.05))*
    pow(max(.000001,1-pow(abs(z),z<0?14:4)),z<0?.33:.51);
  const crest=z=>.143+(.474+.13*z)*sqrt(max(0,1-z*z*(z<0?.87:1)));
  function skin(z,a,scale=1){
    const u=sin(a),v=max(0,cos(a));
    const x=halfWidth(z)*u;
    const y=.119+(crest(z)-.119)*pow(v,.71)-.022*sin(PI*u)**2*max(0,-z);
    return [x*scale,y*scale,z];
  }
  // A recessed dark core shows through the individual moving-button seams.
  patch(72,36,(u,v)=>skin(-cos(PI*u),(v-.5)*PI,.977),black,.15);
  for(const side of [-1,1]){
    for(const palm of [true,false]){
      const cover=(u,v)=>{
        const edge=-.042-.043*v*v;
        const z=palm?edge+.006+(1-edge-.006)*sin(u*PI/2):
          -1+(edge+.994)*(1-cos(u*PI/2));
        const slot=.009+.07*pow(max(0,1-((z+.56)/.21)**6),.3);
        const a0=palm?0:Math.asin(min(.99,slot/halfWidth(z)));
        const a=side*(a0+(PI/2-a0)*v);
        const p=skin(z,a);
        if(!palm) p[1]-=.004*max(0,1-v*35);
        return p;
      };
      patch(60,32,cover,palm?shell:key);
      const lip=(u,v)=>{
        const p=cover(palm?0:1,u);
        return [p[0]*(1-v*.04),p[1]-v*.027,p[2]];
      };
      patch(32,1,lip,black,.15);
      if(!palm)patch(60,1,(u,v)=>{
        const p=cover(u,0);return [p[0],p[1]-v*.05,p[2]];
      },black,.15);
    }
    // Base bevel and inset trim.
    for(const [a,b,h0,h1,col] of [[1,.998,.12,.083,rubber],[.998,.988,.083,.066,black],[.988,.94,.066,.005,[20,22,27]]]){
      patch(80,1,(u,v)=>{
        const z=-cos(PI*u),s=a+v*(b-a);
        return [side*s*halfWidth(z),h0+(h1-h0)*v,z*(1-(1-s)*.55)];
      },col,.64);
    }
  }
  // Thumb keys, USB socket and indicator.
  function rounded(x,y,z,w,h,d,col,gloss,curve=0){
    patch(24,12,(u,v)=>{
      const a=tau*u,b=PI*(v-.5);
      const dz=d*signed(sin(b),.34),f=signed(cos(b),.34);
      return [x+w*f*signed(cos(a),.4)+curve*dz,y+h*f*signed(sin(a),.4),z+dz];
    },col,gloss);
  }
  for(const z of [-.24,.035]){
    const x=-halfWidth(z)+.019,y=.352+.15*z;
    rounded(x,y,z,.039,.053,.14,black,.18,-.035);
    rounded(x-.024,y+.002,z,.032,.038,.122,[29,30,37],1.23,-.035);
  }
  rounded(0,.141,-.999,.103,.045,.008,black,.1);
  rounded(0,.141,-1.008,.062,.007,.003,[70,71,76],.34);
  rounded(0,crest(-.85),-.85,.023,.007,.009,[89,183,45],.5);
  const wy=crest(-.56)-.047;
  for(const side of [-1,1])patch(48,1,(u,v)=>[side*.069,wy+.155*cos(tau*u)*v,-.56+.155*sin(tau*u)*v],black,.23);
  patch(256,12,(u,v)=>{
    const a=tau*u,r=.154+.009*sin(v*PI)-.004*pow(.5+.5*cos(32*a),3);
    return [.138*(v-.5),wy+r*cos(a),-.56+r*sin(a)];
  },rubber,.85);
  const points=new Float32Array(vertices),faces=new Uint16Array(indices);
  const projected=new Float32Array(points.length/10*6);
  function project(angle,w,h){
    const C=cos(angle),S=sin(angle),A=cos(.66),B=sin(.66);
    const scale=min(w*.438,h*.49);
    for(let i=0,k=0;i<points.length;i+=10,k+=6){
      const p=points,x=p[i],y=p[i+1]-.29,z=p[i+2];
      const d=C*z-S*x;
      projected[k]=w*.5+scale*(C*x+S*z);
      projected[k+1]=h*.47+scale*(B*d-A*y);
      projected[k+2]=A*d+B*y;
      const nd=C*p[i+5]-S*p[i+3];
      let nx=C*p[i+3]+S*p[i+5],ny=A*p[i+4]-B*nd,nz=A*nd+B*p[i+4];
      if(nz<0){nx=-nx;ny=-ny;nz=-nz}
      const key=max(0,-.57*nx+.74*ny+.35*nz);
      const rim=1-nz;
      const light=(.24+.75*key+.12*max(0,nx))*(.71+.29*min(1,p[i+1]*5));
      const spot=max(0,-.44*nx+.46*ny+.77*nz);
      const strip=max(0,.72*nx+.66*ny+.21*nz);
      const glint=p[i+9]*(spot**20*42+strip**8*46+rim**4*24);
      // White paper coverage, darkened at grazing angles for a pen outline.
      const tone=min(.94,(p[i+6]*light+glint)*.012)*(1-rim**6);
      projected[k+3]=projected[k+4]=projected[k+5]=255*tone;
    }
  }
  function software(ctx){
    let frame,depth;
    return (w,h)=>{
      if(!frame||frame.width!==w||frame.height!==h){
        frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
      }
      depth.fill(-10);
      const rgb=frame.data,v=projected;
      rgb.fill(0);
      for(let j=0;j<faces.length;j+=3){
        const a=6*faces[j],b=6*faces[j+1],c=6*faces[j+2];
        const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
        const left=max(0,Math.ceil(min(ax,bx,cx))),right=min(w-1,max(ax,bx,cx)|0);
        const top=max(0,Math.ceil(min(ay,by,cy))),bottom=min(h-1,max(ay,by,cy)|0);
        const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if(abs(det)<.00001||left>right)continue;
        const du=(cy-ay)/det,dv=(ay-by)/det;
        for(let y=top;y<=bottom;y++){
          let u=(left-ax)*du+(y-ay)*(ax-cx)/det;
          let f=(left-ax)*dv+(y-ay)*(bx-ax)/det;
          for(let x=left,idx=y*w+left;x<=right;x++,idx++,u+=du,f+=dv){
            const r=1-u-f;
            if(u<-.00001||f<-.00001||r<-.00001)continue;
            const z=r*v[a+2]+u*v[b+2]+f*v[c+2];
            if(z<=depth[idx])continue;
            depth[idx]=z;
            const n=idx*4,grain=((Math.imul(idx^(Math.imul(idx,0x45d9f3b)>>>16),0x45d9f3b)>>>24)/255-.5)*5;
            for(let i=0;i<3;i++)rgb[n+i]=r*v[a+3+i]+u*v[b+3+i]+f*v[c+3+i]+grain;
            rgb[n+3]=255;
          }
        }
      }
      // Match the WebGL engraving in browsers using the CPU rasterizer.
      const pitch=max(4,min(w,h)*.008);
      for(let y=0;y<h;y++){
        const bend=.11*sin(y*26/h)+.05*sin(y*69/h);
        for(let x=0,n=y*w*4;x<w;x++,n+=4){
          if(!rgb[n+3])continue;
          const t=rgb[n]/255;
          const a=(x+y)/pitch+bend, b=(x-y)/(pitch*1.23)-bend;
          const main=abs(a-Math.floor(a)-.5)*2;
          const cross=abs(b-Math.floor(b)-.5)*2;
          const paper=min(1,max(0,.5+(t+.085-main)*pitch*.46),
            max(0,.5+(.46+2.6*t-cross)*pitch*.46));
          rgb[n]=rgb[n+1]=rgb[n+2]=255*paper;
        }
      }
      ctx.putImageData(frame,0,0);
    };
  }
  function hardware(gl){
    const program=gl.createProgram();
    for(const [type,code] of [
      [gl.VERTEX_SHADER,`
        attribute vec3 point, color;
        uniform vec2 size;
        varying vec3 tint;
        void main(){
          gl_Position=vec4(point.xy/size*vec2(2.,-2.)+vec2(-1.,1.),-point.z*.7,1.);
          tint=color/255.;
        }`],
      [gl.FRAGMENT_SHADER,`
        precision highp float;
        uniform vec2 size;
        varying vec3 tint;
        void main(){
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          // Screen-space pen strokes stay fine as the shell rotates.
          float pitch=max(4.,min(size.x,size.y)*.008);
          float x=gl_FragCoord.x, y=size.y-gl_FragCoord.y;
          float bend=.11*sin(y*26./size.y)+.05*sin(y*69./size.y);
          float t=tint.r+(noise-.5)*.105;
          float line=abs(fract((x+y)/pitch+bend)-.5)*2.;
          float hatch=abs(fract((x-y)/(pitch*1.23)-bend)-.5)*2.;
          float paper=clamp(.5+min(t+.085-line,.46+2.6*t-hatch)*pitch*.46,0.,1.);
          gl_FragColor=vec4(vec3(paper),1.);
        }`]
    ]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const size=gl.getUniformLocation(program,'size');
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,projected.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,offset] of [['point',0],['color',12]]){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
    }
    gl.enable(gl.DEPTH_TEST);
    return (w,h)=>{
      gl.viewport(0,0,w,h);
      gl.uniform2f(size,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,projected);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    };
  }
  let canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
  let draw=gl && hardware(gl);
  const accelerated=!!draw;
  if(!draw){
    canvas=document.createElement('canvas');
    draw=software(canvas.getContext('2d'));
  }
  canvas.style.filter='none';
  viewer.querySelector('.floor').hidden=true;
  control.append(canvas);
  const home=.72;
  let angle=home, start=home, drag=null, mode='', last=0, frame=0;
  let width=0,height=0;
  function paint(){
    if(!width||!height)return;
    const ratio=min(window.devicePixelRatio||1,(accelerated?1500:mode||drag?580:1050)/max(width,height));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    project(angle,w,h);
    draw(w,h);
    reset.hidden=mode==='spin'||abs(sin((angle-home)/2))<.002;
  }
  const shortest=delta=>Math.atan2(sin(delta),cos(delta));
  function tick(now){
    frame=0;
    const seconds=last?min(.065,(now-last)/1000):0;
    last=now;
    if(mode==='spin') angle=(angle+seconds*tau/7)%tau;
    if(mode==='return'){
      const delta=shortest(start-angle);
      angle+=delta*(1-Math.exp(-seconds*9));
      if(abs(delta)<.003){angle=start;mode=''}
    }
    paint();
    if(mode) request();
  }
  function request(){
    if(!frame) frame=requestAnimationFrame(tick);
  }
  function settle(target){
    start=target;
    mode=motion.matches?'':'return';
    if(!mode)angle=start;
    last=0;
    request();
  }
  function leave(){
    if(mode==='spin')settle(start);
  }
  control.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||e.buttons||drag||motion.matches||mode==='spin')return;
    if(!mode)start=angle;
    mode='spin';last=0;request();
  };
  control.onpointerleave=leave;
  window.addEventListener('blur',leave);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
  motion.addEventListener('change',()=>{if(mode)settle(start)});
  reset.onclick=()=>settle(home);
  control.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    mode='';
    control.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,angle};
  };
  control.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    angle=drag.angle+(e.clientX-drag.x)*tau/control.clientWidth;
    request();
  };
  control.onlostpointercapture=()=>{drag=null;request()};
  control.onkeydown=e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    e.preventDefault();
    mode='';
    angle+=(e.key==='ArrowRight'?1:-1)*tau/24;
    request();
  };
  canvas.addEventListener('webglcontextrestored',()=>{draw=hardware(gl);request()});
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height;
    request();
  }).observe(control);
  viewer.hidden=false;
  document.querySelector('#home').classList.add('interactive');
})();

