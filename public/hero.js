'use strict';
(() => {
  const hero = document.querySelector('#home');
  const ink = document.querySelector('#pointer-ink');
  const toggle = document.querySelector('#click-sound');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const Audio = window.AudioContext || window.webkitAudioContext;
  let audio, enabled = false;
  function setSound(on) {
    enabled = on;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.querySelector('b').textContent = on ? 'On' : 'Off';
  }
  // A brief filtered noise burst. No audio resources until opt-in.
  function clickSound() {
    if (!enabled) return;
    try {
      audio ??= new Audio();
      if (audio.state !== 'running') audio.resume().catch(() => setSound(false));
      const source = audio.createBufferSource();
      const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .032), audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i=0; i<samples.length; i++) {
        const t = i / audio.sampleRate;
        samples[i] = (Math.random()*2-1)*.24*Math.exp(-t*210);
      }
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2350;
      source.buffer = buffer;
      source.connect(filter).connect(audio.destination);
      source.start();
    } catch { setSound(false); }
  }
  if (Audio) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => setSound(!enabled));
  }
  function mark(x, y, ring) {
    if (motion.matches || !ink.animate) return;
    const bounds = ink.getBoundingClientRect();
    const dot = document.createElement('i');
    if (ring) dot.className = 'ring';
    dot.style.left = (x - bounds.left) + 'px';
    dot.style.top = (y - bounds.top) + 'px';
    if (ink.childElementCount >= 32) ink.firstElementChild.remove();
    ink.append(dot);
    const fx = dot.animate([
      {opacity:ring ? .78 : .42, transform:ring ? 'scale(.12)' : 'scale(1)'},
      {opacity:0, transform:ring ? 'scale(1.3)' : 'scale(.12)'}
    ], {duration:ring ? 540 : 350,easing:'ease-out'});
    fx.onfinish = fx.oncancel = () => dot.remove();
  }
  let last = -100;
  hero.addEventListener('pointermove', e => {
    if (motion.matches || !e.isPrimary || (e.pointerType === 'touch' && !e.buttons)) return;
    if (e.timeStamp - last < 16) return;
    last = e.timeStamp;
    mark(e.clientX,e.clientY,false);
  }, {passive:true});
  hero.addEventListener('click', e => {
    clickSound();
    if (motion.matches) return;
    if (e.detail) mark(e.clientX,e.clientY,true);
    else {
      const r = e.target.getBoundingClientRect();
      mark(r.left+r.width/2,r.top+r.height/2,true);
    }
  });
  motion.addEventListener('change', () => ink.replaceChildren());
})();