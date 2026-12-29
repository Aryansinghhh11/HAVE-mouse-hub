'use strict';
(() => {
  const viewer = document.querySelector('#viewer');
  const control = viewer.querySelector('#mouse3d');
  const reset = viewer.querySelector('.rotate-back');
  const photos = Array.from(viewer.querySelectorAll('.viper'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ready = pose => pose.firstElementChild.complete && pose.firstElementChild.naturalWidth > 0;
  let pose = 0, active = 0, drag = null;

  function show(position) {
    const nearest = Math.round(position);
    pose = (nearest % photos.length + photos.length) % photos.length;
    if (ready(photos[pose])) active = pose;
    else if (!ready(photos[active])) active = Math.max(0, photos.findIndex(ready));
    const tilt = (position - nearest) * 24;
    photos.forEach((photo, i) => {
      photo.style.opacity = i === active ? 1 : 0;
      photo.setAttribute('aria-hidden', i !== active);
      photo.style.transform = motion.matches ? 'none' : 'perspective(950px) rotateY(' + tilt + 'deg)';
    });
    reset.hidden = pose === 0;
  }

  photos.forEach(photo => photo.firstElementChild.addEventListener('load', () => show(pose)));
  let timer = null, startPose = 0;
  function stopPreview(restore = true) {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    if (restore) show(startPose);
  }
  function advance() {
    show(pose + 1);
    timer = setTimeout(advance, 1150);
  }
  control.onpointerenter = event => {
    if (event.pointerType !== 'mouse' || event.buttons || motion.matches || drag || timer !== null) return;
    startPose = pose;
    timer = setTimeout(advance, 350);
  };
  control.onpointerleave = () => stopPreview();
  window.addEventListener('blur', () => stopPreview());
  motion.addEventListener('change', () => stopPreview());
  reset.onclick = () => { stopPreview(false); show(0); };
  control.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    stopPreview(false);
    control.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, pose };
  };
  control.onpointermove = event => {
    if (drag && drag.id === event.pointerId) {
      show(drag.pose + (event.clientX - drag.x) * photos.length / control.clientWidth);
    }
  };
  control.onpointerup = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const steps = Math.round(dx * photos.length / control.clientWidth);
    show(drag.pose + (steps || (Math.abs(dx) > 12 ? Math.sign(dx) : 0)));
    drag = null;
  };
  control.onlostpointercapture = () => {
    if (drag) show(drag.pose);
    drag = null;
  };
  control.onkeydown = event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    stopPreview(false);
    event.preventDefault();
    show(pose + (event.key === 'ArrowRight' ? 1 : -1));
  };
  viewer.hidden = false;
  document.querySelector('#home').classList.add('interactive');
  show(0);
})();
