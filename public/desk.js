'use strict';
(() => {
  const root = document.getElementById('desk');
  const mice = window.HAVE_CATALOGUE || [];
  const gear = window.HAVE_GEAR || [];
  const group = family => gear.filter(m => m.family === family);
  const name = m => m.name.startsWith(m.brand + ' ') ? m.name : m.brand + ' ' + m.name;
  const amounts = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
  const fields = [
    ['mouse','Mouse',17, [['Mice',mice]]],
    ['keys','Keyboard',132, [['Keyboards',group('Keyboards')]]],
    ['audio','Headphones or IEMs',129, [['Headphones',group('Headphones')],['IEMs',group('IEMs')]]]
  ];
  if (fields.some(([, , ,groups]) => !groups.some(([,items]) => items.length))) return;
  const entries = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = root.querySelector('.desk-scene');
  const running = new Map();
  function play(el,frames,duration,delay=0) {
    if (motion.matches || !el.animate) return;
    running.get(el)?.cancel();
    const fx = el.animate(frames,{duration,delay,fill:'backwards',easing:'ease-out'});
    running.set(el,fx);
    fx.onfinish = fx.oncancel = () => {
      if (running.get(el) === fx) running.delete(el);
    };
  }
  motion.addEventListener('change', () => {
    if (motion.matches) for (const fx of running.values()) fx.cancel();
  });
  function land(slot,delay=0) {
    if (motion.matches) return;
    play(slot,[
      {translate:'0 -22%',scale:'.84',rotate:'-7deg',opacity:0},
      {translate:'0 3%',scale:'1.045',rotate:'2deg',opacity:1,offset:.58},
      {translate:'0 -1%',scale:'.99',rotate:'-1deg',offset:.82},
      {translate:'0 0',scale:'1',rotate:'0deg',opacity:1}
    ],460,delay);
    for (const star of slot.querySelectorAll('.desk-spark')) {
      play(star,[
        {transform:'scale(0) rotate(-28deg)',opacity:0},
        {transform:'scale(1.1) rotate(0)',opacity:1,offset:.32},
        {transform:'translateY(-12px) scale(.2) rotate(38deg)',opacity:0}
      ],530,delay+190);
    }
  }
  function total() {
    let sum = 0, starting = false;
    const missing = [];
    for (const {product} of entries) {
      const match = /^(From )?₹([\d,]+)$/i.exec(product.price || '');
      if (!match) { missing.push(name(product)); continue; }
      sum += Number(match[2].replaceAll(',',''));
      if (match[1]) starting = true;
    }
    root.querySelector('#desk-label').textContent = missing.length ? 'Subtotal' : 'Desk total';
    root.querySelector('#desk-price').textContent = (starting ? 'From ' : '') + amounts.format(sum);
    root.querySelector('#desk-note').textContent = [
      missing.length ? 'Excludes ' + missing.join(', ') + ' (price unavailable).' : '',
      starting ? 'Includes a starting price. Your final cost may vary.' : ''
    ].filter(Boolean).join(' ');
  }
  for (const [key,title,initial,groups] of fields) {
    const slot = root.querySelector('.desk-' + key);
    const select = document.createElement('select');
    const label = document.createElement('label');
    const price = document.createElement('span');
    select.id = 'choose-' + key;
    label.htmlFor = select.id;
    label.append(title, price);
    const products = new Map();
    for (const [family,items] of groups) {
      const list = groups.length > 1 ? document.createElement('optgroup') : select;
      if (list !== select) {list.label = family;select.append(list);}
      for (const m of items) {
        products.set(String(m.id),m);
        list.append(new Option(name(m),String(m.id)));
      }
    }
    if (products.has(String(initial))) select.value = String(initial);
    root.querySelector('#desk-fields').append(label,select);
    const entry = {};
    entries.push(entry);
    function show(changed=false) {
      const m = entry.product = products.get(select.value);
      price.textContent = m.price || 'Price unavailable';
      const img = new Image();
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = name(m);
      img.onerror = () => img.replaceWith(document.createTextNode(name(m)));
      const sparks = Array.from({length:3}, () => {
        const star = document.createElement('i');
        star.className = 'desk-spark';
        star.setAttribute('aria-hidden','true');
        return star;
      });
      slot.replaceChildren(img,...sparks);
      if (changed) img.onload = () => {
        if (slot.contains(img)) land(slot);
      };
      img.src = m.image;
    }
    select.addEventListener('change', () => {
      show(true);
      total();
      play(root.querySelector('#desk-price'),[
        {transform:'scale(1)'},{transform:'scale(1.09)',color:'#c43767',offset:.4},{transform:'scale(1)'}
      ],310);
    });
    show();
  }
  total();
  root.hidden = false;
  if ('IntersectionObserver' in window) {
    const entrance = new IntersectionObserver(([view]) => {
      if (!view.isIntersecting || view.intersectionRatio < .32) return;
      entrance.disconnect();
      scene.querySelectorAll('.desk-slot').forEach((slot,i) => land(slot,110*i));
    },{threshold:.32});
    entrance.observe(scene);
  }
})();