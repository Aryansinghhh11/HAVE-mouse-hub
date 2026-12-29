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
    function show() {
      const m = entry.product = products.get(select.value);
      price.textContent = m.price || 'Price unavailable';
      const img = new Image();
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = name(m);
      img.onerror = () => img.replaceWith(document.createTextNode(name(m)));
      img.src = m.image;
      slot.replaceChildren(img);
    }
    select.addEventListener('change', () => {show();total();});
    show();
  }
  total();
  root.hidden = false;
})();