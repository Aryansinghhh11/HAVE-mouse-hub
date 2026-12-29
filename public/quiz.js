'use strict';
(() => {
 const root=document.querySelector('#quiz');
 const stage=root.querySelector('#quiz-stage'), title=root.querySelector('h2'), intro=root.querySelector('#quiz-intro');
 const initial=[title.textContent,intro.textContent];
 const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const catalogue=[...window.HAVE_CATALOGUE,...window.HAVE_GEAR];
 const questions=[
  ['What gets you to your desk?', 'One more ranked match','A long project','A quiet reset','My favourite playlist'],
  ['What would you upgrade first?', 'A lighter mouse','A more comfortable grip','A smaller keyboard','Bigger bass'],
  ['Pick a desk look.', 'Wide open for swipes','Everything within reach','Just the essentials','Colour on every key'],
  ['What breaks your flow?', 'Missing a quick shot','A noisy mouse click','Running out of space','Flat sound'],
  ['Choose your ideal evening.', 'Chasing a high score','Getting lost in a story','Tidying my setup','Gaming with the volume up']
 ];
 const types=[
  ['The Flicker','Fast rounds and big swipes. You like a light mouse and plenty of room to move.','#ffad8d',[[4,'54 g wireless mouse for quick swipes.'],[144,'60% layout leaves room for your mouse.'],[117,'IEMs designed for fast changes in game audio.']]],
  ['The Marathoner','You settle in for the long haul. Comfort and familiar controls come first.','#c8d7ac',[[3,'Quiet clicks and a sculpted right-handed shape.'],[141,'Full-size layout with tactile switches.'],[119,'Neutral IEMs with a clear midrange.']]],
  ['The Minimalist','Every inch of desk space counts. You keep the gear compact and the setup simple.','#cfbef3',[[20,'Slim shape with Bluetooth connectivity.'],[132,'A 61-key layout for small desks.'],[104,'In-ear fit with balanced tuning.']]],
  ['The Headliner','Your desk doubles as a stage. Colour and deep bass set the mood.','#ffacc8',[[29,'11 zones of RGB lighting.'],[130,'RGB lighting and red linear switches.'],[129,'Bass-focused headphones for punchy lows.']]]
 ];
 const full=m=>m.name.startsWith(m.brand+' ')?m.name:m.brand+' '+m.name;
 let winner=-1,answers=[],step=0,result=null,cardUrl;
 function node(tag,cls,text) {
   const n=document.createElement(tag); n.className=cls;
   if(text!=null)n.textContent=text;
   return n;
 }
 function button(cls,label,fn){
   const b=node('button',cls,label); b.type='button'; b.onclick=fn;return b;
 }
 function animate(el,frames,duration,delay=0){
   if(!motion.matches && el.animate)el.animate(frames,{duration,delay,easing:'cubic-bezier(.18,.78,.22,1)',fill:'backwards'});
 }
 motion.addEventListener('change',()=>{if(motion.matches)root.getAnimations({subtree:true}).forEach(a=>a.cancel())});
 function focus(el){
   el.tabIndex=-1;el.focus({preventScroll:true});
   if (el===title) {
     root.scrollIntoView({block:'start',behavior:'instant'});
     return;
   }
   const y=el.getBoundingClientRect().top;
   if(y<85||y>innerHeight*.6)el.scrollIntoView({block:'center',behavior:'instant'});
 }
 function paint(){
   const c=ctx,ink='#291724',paper='#fff7e6';
   const [name,,accent,picks]=result||['Who are you?',null,'#ffb5bf',[]];
   const text=(str,y,size,serif=false,col=ink,limit=920)=>{
     c.font='bold '+size+'px '+(serif?'Fraunces, Georgia, serif':'DM, Arial, sans-serif');
     c.fillStyle=col;c.textAlign='center';c.fillText(str,540,y,limit);
   };
   function shape(points,fill,line=0) {
     c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
     if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}
   }
   function star(x,y,r,fill){
     shape([[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],[x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]],fill,5);
   }
   c.fillStyle=accent;c.fillRect(0,0,1080,1350);
   c.lineJoin='round';c.lineCap='round';
   c.beginPath();c.roundRect(32,32,1016,1286,62);c.strokeStyle=ink;c.lineWidth=6;c.stroke();
   text('HAVE',134,84,true);
   text('D E S K   P E R S O N A L I T Y',193,25);
   c.save();c.translate(540,470);c.rotate([-.18,.12,-.09,.2][winner]||-.16);
   const edge=[];
   for(let i=0;i<360;i++){
     const a=i*Math.PI/180,r=205+Math.cos(a*([12,8,6,16][winner]||12))*15;
     edge.push([Math.cos(a)*r,Math.sin(a)*r]);
   }
   c.translate(10,15);shape(edge,ink);c.translate(-10,-15);shape(edge,paper,9);
   c.lineWidth=13;c.strokeStyle=ink;c.fillStyle=ink;
   for(const x of [-65,65]){
     c.beginPath();
     if(winner===1){c.arc(x,-48,30,.1,Math.PI-.1);c.stroke()}
     else if(winner===0&&x<0){c.moveTo(-95,-55);c.lineTo(-44,-33);c.lineTo(-95,-14);c.stroke()}
     else if(winner===3)star(x,-36,44,ink);
     else{c.ellipse(x,-38,17,44,0,0,7);c.fill()}
   }
   c.beginPath();c.arc(0,5,109,.28,Math.PI-.28);c.stroke();
   c.restore();
   for(const [x,y,r] of [[192,355,66],[860,540,77],[260,588,33],[822,299,36]])star(x,y,r,paper);
   text(name,838,109,true);
   c.fillStyle=ink;c.beginPath();c.roundRect(79,900,922,297,38);c.fill();
   if(result){
     picks.forEach(([m],i)=>text(full(m),984+75*i,43,false,paper,842));
   }else{
     text('YOUR GEAR MATCH',1007,48,false,paper);
     text('5 questions   /   3 picks',1111,58,true,accent);
   }
   text('have-mouse-hub.vercel.app/#quiz',1271,32);
 }

 function ask(move=true){
   stage.replaceChildren();
   const meter=node('div','quiz-meter');
   questions.forEach((_,i)=>meter.append(node('span',i<=step?'lit':'')));
   meter.append(node('b','',(step+1)+' / 5'));
   const q=questions[step], heading=node('h3','',q[0]), choices=node('div','quiz-choices');
   stage.append(meter,heading,choices);
   [0,1,2,3].forEach((i,pos)=>{
     const value=(i+step)%4;
     const b=button('',null,()=>{
       answers[step]=value;
       if(++step===questions.length) reveal();else ask();
     });
     const letter=node('b','',String.fromCharCode(65+pos));letter.ariaHidden='true';
     b.append(letter,q[value+1]);
     b.setAttribute('aria-pressed',String(answers[step]===value));
     choices.append(b);
     if(move)animate(b,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],240,pos*38);
   });
   if(step)stage.append(button('quiz-back','← Back',()=>{step--;ask()}));
   if(move){
     focus(heading);
     animate(canvas,[{rotate:'-6deg'},{rotate:'3deg'},{rotate:'0deg'}],430);
   }
 }
 function reveal(){
   const counts=types.map((_,i)=>answers.filter(a=>a===i).length);
   winner=answers.slice().reverse().find(i=>counts[i]===Math.max(...counts));
   const [name,desc,color,ids]=types[winner];
   const matches=ids.map(([id,why])=>[catalogue.find(m=>m.id===id),why]);
   result=[name,desc,color,matches];
   root.classList.add('done');
   title.textContent=name;intro.textContent=desc;
   stage.replaceChildren(node('h3','','Your three picks'));
   matches.forEach(([m,why],i)=>{
     const row=node('button','quiz-match');
     row.type='button'; row.dataset.quizModel=m.id;
     const img=new Image();img.alt='';img.src=m.image;
     const copy=node('span','',full(m));copy.append(node('small','',why));
     row.append(img,copy);stage.append(row);
     animate(row,[{opacity:0,transform:'translateX(-18px)'},{opacity:1,transform:'none'}],390,80+i*100);
   });
   const tools=node('div','quiz-tools');
   const download=node('a','btn primary','Download card ↓');
   download.download='HAVE-'+name.replaceAll(' ','-')+'.png';
   const retake=button('quiz-back','Retake quiz',()=>{
     if(cardUrl)URL.revokeObjectURL(cardUrl);
     result=null;winner=-1;answers=[];step=0;root.classList.remove('done');
     title.textContent=initial[0];intro.textContent=initial[1];
     paint();ask(false);focus(title);
   });
   tools.append(download,retake);stage.append(tools);
   paint();
   const active=result;
   download.textContent='Preparing PNG…';
   document.fonts.ready.then(()=>{
     if(result!==active)return;
     paint();
     canvas.toBlob(blob=>{
       if(result!==active)return;
       download.href=blob?(cardUrl=URL.createObjectURL(blob)):canvas.toDataURL();
       download.textContent='Download card ↓';
     },'image/png');
   });
   focus(title);
   animate(canvas,[{opacity:0,rotate:'-16deg',scale:'.72'},{opacity:1,rotate:'4deg',scale:'1.04',offset:.72},{rotate:'0deg',scale:'1'}],680);
 }
 root.hidden=false;
 ask(false);
 paint();
 document.fonts.ready.then(paint);
})();