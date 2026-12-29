'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const mice = window.HAVE_CATALOGUE || [];
  const products = [...mice,...(window.HAVE_GEAR || [])];
  const type = m => m.family || 'Mice';
  let family = 'Mice';
  const byId = id => products.find(m => m.id === Number(id));
  const fullName = m => m.name.startsWith(m.brand + ' ') ? m.name : m.brand + ' ' + m.name;
  const normalize = s => s.toLowerCase().replace(/[\s._-]+/g, '');
  const specs = [
    ['Weight','weight'],['Sensor','sensor'],['Max DPI','dpi'],['Connection','connection'],
    ['Battery life','battery'],['Shape','shape'],['Switches','switches'],
    ['Polling rate','pollingRate'],['Mouse feet','feet']
  ];
  function fields(m) {
    if (!m.family) return specs;
    return m.family === 'Keyboards'
      ? [['Layout','layout'],['Switch type','switches'],['Connection','connection'],['Lighting','light']]
      : [['Fit','fit'],['Driver','driver'],['Tuning','tone'],['Connection','connection']];
  }
  function node(tag, cls, value) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }
  function photo(m) {
    const img = node('img');
    img.alt = fullName(m);
    img.loading = 'lazy';
    img.width = 1024;
    img.height = 1024;
    if (/^images\/[a-zA-Z0-9_-]+\.(png|webp|jpe?g|avif)$/i.test(m.image)) img.src = m.image;
    if (m.family) {
      img.className = 'product-image';
      img.addEventListener('error', () => img.replaceWith(node('span','missing',fullName(m))),{once:true});
    }
    return img;
  }
  const menu = $('#menu');
  function setMenu(open) {
    $('#nav').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.onclick = () => setMenu(!$('#nav').classList.contains('open'));
  document.addEventListener('click', event => { if (!menu.contains(event.target)) setMenu(false); });
  const links = all('nav a');
  const sections = links.map(a => $(a.hash));
  function currentSection() {
    const section = sections.filter(el => el.getBoundingClientRect().top <= 115)
      .sort((a,b) => b.offsetTop - a.offsetTop)[0] || sections[0];
    links.forEach(a => {
      if (a.hash === '#' + section.id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', currentSection, {passive:true});
  currentSection();
  let timer;
  function toast(message) {
    clearTimeout(timer);
    $('#toast').textContent = message;
    $('#toast').hidden = false;
    timer = setTimeout(() => { $('#toast').hidden = true; }, 2400);
  }

  const key = 'have.favourites.v1';
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(ids)) saved = new Set(ids.filter(id => Number.isInteger(id) && byId(id)));
  } catch { /* Private browsing may block storage. Keep favourites in memory. */ }
  let savedOnly = false, category = 'all', limit = 8;
  const search = $('#search');
  function saveButton(m, large = false) {
    const button = node('button', large ? 'btn secondary' : 'save');
    button.dataset.save = m.id;
    button.append(icon('heart'));
    button.onclick = () => {
      const add = !saved.has(m.id);
      if (add) saved.add(m.id);
      else saved.delete(m.id);
      try { localStorage.setItem(key, JSON.stringify([...saved])); }
      catch { toast('Changes to your saved list will last for this visit.'); }
      if (savedOnly) render();
      syncSaved();
    };
    return button;
  }
  function syncSaved() {
    $('#count').textContent = saved.size;
    $('#saved').setAttribute('aria-pressed', String(savedOnly));
    all('[data-save]').forEach(btn => {
      const m = byId(btn.dataset.save);
      const active = saved.has(m.id);
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-label', (active ? 'Remove from saved: ' : 'Save ') + fullName(m));
      if (btn.classList.contains('btn')) btn.replaceChildren(icon('heart'),active ? 'Saved' : 'Save');
    });
  }
  function card(m) {
    const item = node('article','card');
    const figure = node('div','photo');
    figure.append(photo(m));
    const meta = node('div','meta');
    const rating = node('span','rating');
    rating.append(icon('star'), String(m.rating));
    rating.setAttribute('aria-label', m.rating + ' out of 5');
    meta.append(node('span','',m.brand), m.rating ? rating : node('span','',m.family));
    const heading = node('h3');
    const link = node('button','view',m.name);
    link.setAttribute('aria-label','View ' + fullName(m));
    link.onclick = () => openDetail(m);
    heading.append(link);
    const price = node('div','price',m.price);
    price.append(node('span','','View details'));
    item.append(figure,saveButton(m),meta,heading,node('p','mini',m.summary || (m.weight + " · " + m.connection)),price);
    return item;
  }
  const shortcuts = $('#quick-picks');
  const quickItems = node('div','pick-list');
  for (const [id,label,why] of [
    [17,'Budget','Wired USB keeps costs down and skips charging.'],
    [4,'Gaming','A 54 g wireless mouse for quick flicks.'],
    [3,'Work','Quiet clicks and a sculpted right-hand grip.']
  ]) {
    const m = byId(id);
    if (!m) continue;
    const button = node('button','quick-choice');
    button.type = 'button';
    const title = node('span','pick-label',label);
    const arrow = node('span','','↗');
    arrow.setAttribute('aria-hidden','true');
    title.append(arrow);
    button.append(title,node('strong','',m.name+' · '+m.price),node('span','pick-reason',why));
    button.onclick = () => openDetail(m);
    quickItems.append(button);
  }
  shortcuts.append(quickItems);
  function render() {
    shortcuts.hidden = !quickItems.childElementCount || family !== 'Mice' || savedOnly || category !== 'all' || !$("#search-bar").hidden;
    $('#mouse-filters').hidden = family !== 'Mice';
    all('[data-family]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.family===family)));
    const query = normalize(search.value.trim());
    const results = products.filter(m => (family === "All" || family === type(m)) && (!savedOnly || saved.has(m.id)) &&
      (category === 'all' || category === m.category) &&
      normalize([fullName(m),type(m),m.sensor,m.category,m.connection,m.summary,m.switches,m.tone,m.driver,m.light].join(' ')).includes(query));
    const visible = results.slice(0,limit);
    $('#grid').replaceChildren(...visible.map(card));
    $('#collection-title').textContent = savedOnly ? 'Saved' : family === 'All' ? 'The collection' : family;
    $('#empty').hidden = !!visible.length;
    $('#empty-message').textContent = !mice.length ? 'The catalogue could not load. Please reload the page.' :
      savedOnly && !saved.size ? 'Tap a heart to save a product on this device.' : 'No products match these filters.';
    $('#more').hidden = visible.length >= results.length;
    $('#progress').textContent = results.length ? visible.length + ' of ' + results.length + ' models' : '';
    $('#total').textContent = results.length;
    $('#result').textContent = results.length + ' models found';
    all('[data-cat]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.cat === category)));
    syncSaved();
  }
  function browse(only = false, showSearch = false) {
    family = only || showSearch ? 'All' : 'Mice'; savedOnly = only;
    category = 'all';
    search.value = '';
    $('#search-bar').hidden = !showSearch;
    limit = 8;
    render();
  }
  all('[data-cat]').forEach(b => { b.onclick = () => { category = b.dataset.cat; limit = 8; render(); }; });
  function changeFamily(value) {
    family = value;
    category = 'all';
    limit = 8;
    if (family !== 'All' && kind.value !== family) { kind.value = family; populate(); }
    render();
  }
  all('[data-family]').forEach(btn => btn.addEventListener('click',()=>changeFamily(btn.dataset.family)));
  all('a[href="#mice"]').forEach(a => { a.onclick = () => {
    browse();
    changeFamily(a.hasAttribute('data-open-gear') ? 'Headphones' : 'Mice');
  }; });
  $('#more').onclick = () => {
    const firstNew = limit;
    limit += 8;
    render();
    $('#grid').children[firstNew]?.querySelector('button.view')?.focus({preventScroll:true});
  };
  $('#saved').onclick = () => { browse(!savedOnly); $('#mice').scrollIntoView(); };
  $('#find').onclick = () => {
    browse(false, true);
    $('#mice').scrollIntoView();
    search.focus({preventScroll:true});
  };
  search.oninput = () => { limit = 8; render(); };
  $('#clear').onclick = () => { browse(savedOnly); $('#find').focus({preventScroll:true}); };
  $('#reset').onclick = () => browse();

  const [a,b] = [$('#compare-a'),$('#compare-b')];
  const kind = $('#kind');
  function populate() {
    const list = products.filter(m=>type(m)===kind.value);
    for (const select of [a,b]) {
      select.replaceChildren(new Option('Select a model',''));
      for (const m of list) select.add(new Option(fullName(m),String(m.id)));
      select.onchange=compare;
    }
    if (list.length>1) {
      a.value=list[0].id;
      b.value=list[1].id;
    }
    compare();
  }
  kind.onchange=populate;
  populate();
  function compare() {
    const left = byId(a.value), right = byId(b.value);
    const target = $('#comparison');
    if (!left || !right || left === right) {
      target.textContent = 'Choose two different models to compare.';
      return;
    }
    const table = node('table');
    const tr = table.createTHead().insertRow();
    for (const value of ['Spec',fullName(left),fullName(right)]) {
      const head = node('th','',value);
      head.scope = 'col';
      tr.append(head);
    }
    const body = table.createTBody();
    for (const [label,field] of [['Price','price'],...fields(left),...((left.rating || right.rating) ? [['Rating','rating']] : [])]) {
      const row = body.insertRow();
      const head = node('th','',label);
      head.scope = 'row';
      row.append(head);
      for (const m of [left,right]) row.insertCell().textContent = (m[field] || '—') + (field === 'rating' && m.rating ? ' / 5' : '');
    }
    target.replaceChildren(table);
  }
  const dialog = $('#detail');
  $('#detail .close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('#quiz')?.addEventListener('click', event => {
    const match = event.target.closest('[data-quiz-model]');
    if (match) {
      const model = byId(match.dataset.quizModel);
      if (model) openDetail(model);
    }
  });
  function openDetail(m) {
    const header = node('div','detail-head');
    const desc = node('div');
    const name = node('h2','',m.name);
    name.id = 'model';
    desc.append(node('span','brand',m.brand), name, node('strong','',m.price + (m.rating ? ' · ' + m.rating + ' / 5' : '')));
    header.append(photo(m),desc);
    const body = node('div','details');
    const dl = node('dl');
    for (const [title, field] of fields(m)) {
      const spec = node('div');
      spec.append(node('dt','',title),node('dd','',m[field] || '—'));
      dl.append(spec);
    }
    const pros = node('div','pros');
    for (const [title, items] of [['Pros',m.pros],['Cons',m.cons]]) {
      const block = node('div'), list = node('ul');
      items.forEach(text => list.append(node('li','',text)));
      block.append(node('h3','',title),list);
      pros.append(block);
    }
    const buttons = node('div','actions');
    const choose = node('button','btn primary','Compare');
    choose.onclick = () => {
      if (kind.value !== type(m)) { kind.value = type(m); populate(); }
      if (b.value === String(m.id)) b.value = a.value;
      a.value = m.id;
      if (a.value === b.value) b.value = '';
      compare();
      dialog.close();
      if (finder.open) finder.close();
      location.hash = 'compare';
      $('#compare').scrollIntoView();
      b.focus({preventScroll:true});
    };
    buttons.append(choose,saveButton(m,true));
    body.append(node('p','',m.tagline),dl,node('p','',m.description),pros,node('h3','','Verdict'),node('p','',m.verdict),buttons);
    $('#detail-content').replaceChildren(header,body);
    syncSaved();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  // The shortlist and the spotlight use only the published mouse data.
  const finder = $('#finder');
  function shortlist() {
    const purpose = $('#purpose').value, budget = Number($('#budget').value), wire = $('#wire').value;
    const found = mice.filter(m => {
      const use = purpose === 'all' || purpose === m.category || (purpose === 'gaming' && m.category === 'lightweight');
      const cost = Number(m.price.replace(/[^0-9]/g,''));
      const connection = wire === 'all' || m.connection.toLowerCase().includes(wire) ||
        (wire === 'wireless' && /bluetooth|tri-mode/i.test(m.connection));
      return use && (!budget || (cost > 0 && cost <= budget)) && connection;
    }).sort((x,y) => y.rating - x.rating || parseFloat(x.weight) - parseFloat(y.weight));
    $('#match-status').textContent = found.length
      ? 'Top ' + Math.min(3,found.length) + ' of ' + found.length + (found.length === 1 ? ' match' : ' matches') + ' by rating'
      : 'No matches. Try another connection or a higher budget.';
    const options = found.slice(0,3).map(m => {
      const pick = node('button','pick');
      const copy = node('span');
      copy.append(node('strong','',fullName(m)),node('span','',m.weight + ' · ' + m.connection));
      const thumb = photo(m);
      thumb.alt = '';
      pick.append(thumb,copy,node('b','',m.price));
      pick.onclick = () => openDetail(m);
      return pick;
    });
    $('#matches').replaceChildren(...options);
  }
  $('#match').onclick = () => { shortlist(); finder.showModal(); };
  all('#finder select').forEach(select => { select.onchange = shortlist; });
  $('#finder .close').onclick = () => finder.close();
  finder.onclick = e => { if (e.target === finder) finder.close(); };
  let highlight = 0;
  const picks = [byId(1),byId(3),byId(7)].filter(Boolean);
  if (!picks.length && mice.length) picks.push(mice[0]);
  function showPick() {
    if (!picks.length) { $('#spotlight').hidden = true; return; }
    const model = picks[highlight];
    $('#focus-type').textContent = model.category;
    $('#focus-name').textContent = fullName(model);
    $('#focus-copy').textContent = model.tagline;
    $('#feature-image').replaceChildren(photo(model));
    $('#focus-stats').replaceChildren(...[specs[0],specs[2],specs[4]].map(([label,field]) => {
      const pair = node('div');
      pair.append(node('dt','',label),node('dd','',model[field]));
      return pair;
    }));
    $('#focus-details').onclick = () => openDetail(model);
    $('#next-pick').hidden = picks.length < 2;
  }
  $('#next-pick').onclick = () => { highlight = (highlight + 1) % picks.length; showPick(); };
  showPick();

  // Forward only the fields the visitor knowingly submits. No duplicate public inbox.
  function connectForm(form, status) {
    form.onsubmit = async e => {
      e.preventDefault();
      const button = form.querySelector('button');
      if (button.disabled || !form.reportValidity()) return;
      const data = Object.fromEntries(new FormData(form));
      if (Object.values(data).some(v => !v.trim())) {
        status.textContent = 'Please fill in all five fields.';
        return;
      }
      button.disabled = true;
      status.textContent = 'Sending…';
      try {
        const response = await fetch('https://formsubmit.co/ajax/rajputaryan.0221@gmail.com', {
          method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json'},
          credentials:'omit', body:JSON.stringify(data), signal:AbortSignal.timeout(15000)
        });
        if (!response.ok || String((await response.json()).success) !== 'true') throw new Error();
        status.textContent = 'Thank you. Your suggestion was sent.';
        form.reset();
      } catch {
        status.textContent = 'Delivery could not be confirmed. Please try again later.';
      } finally { button.disabled = false; }
    };
  }
  connectForm($('#host-form'), $('#sent'));
  const guide = $('#guide'), question = $('#question'), toggle = $('#chat-toggle');
  function setGuide(open) {
    guide.hidden = !open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? 'Close mouse guide' : 'Open mouse guide');
    (open ? question : toggle).focus({preventScroll:true});
  }
  toggle.onclick = () => setGuide(guide.hidden);
  $('#guide .close').onclick = () => setGuide(false);
  document.addEventListener('keydown',e => {
    if (e.key !== 'Escape' || dialog.open || finder.open) return;
    if (!guide.hidden) setGuide(false);
    else if (menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); }
    else if (!$('#search-bar').hidden) $('#clear').click();
  });
  function reply(text) {
    const q = text.toLowerCase();
    if (!mice.length) return 'Please reload the catalogue to get recommendations.';
    const numeric = s => Number(s.replace(/[^0-9.]/g,'')) || Infinity;
    const best = list => [...list].sort((x,y) => y.rating-x.rating)[0];
    const pick = field => [...mice].sort((x,y) => numeric(x[field])-numeric(y[field]))[0];
    const facts = m => fullName(m) + ' · ' + m.weight + ' · ' + m.dpi + ' DPI · ' + m.price + '.';
    const names = mice.filter(m => normalize(q).includes(normalize(m.name)));
    if (names.length) return names.slice(0,2).map(m => facts(m) + ' Battery: ' + m.battery + '.').join(' ');
    if (/budget|cheap|low price|afford/.test(q)) return 'Lowest listed price: ' + facts(pick('price'));
    if (/light|weight/.test(q)) return 'One of our lightest picks: ' + facts(pick('weight'));
    if (/compare| vs /.test(q)) return 'Choose Compare in the menu to check two models side by side.';
    if (/battery|charge/.test(q)) return 'Compare battery life in the Compare section. Some models use replaceable cells and others recharge over USB.';
    if (/dpi|sensor/.test(q)) return 'DPI measures pointer movement per inch of mouse travel. Try 800 DPI as a starting point and tune it to your setup.';
    const choice = /gaming|game|fps/.test(q) ? 'gaming' : /office|work|productivity/.test(q) ? 'productivity' : '';
    const matches = mice.filter(m => choice ? m.category === choice : normalize(fullName(m)).includes(normalize(q)));
    if (matches.length) return facts(best(matches)) + ' ' + best(matches).tagline;
    return 'I can help with mouse specs. Ask about a brand, a model, your budget or how you plan to use it.';
  }
  function ask(text) {
    if (!text.trim()) return;
    const messages = $('#messages');
    messages.append(node('p','question',text),node('p','',reply(text)));
    while (messages.children.length > 25) messages.firstElementChild.remove();
    messages.scrollTop = messages.scrollHeight;
    question.value = '';
  }
  $('#chat-form').onsubmit = event => { event.preventDefault(); ask(question.value); };
  all('#prompts button').forEach(button => { button.onclick = () => ask(button.textContent); });
  render();
  compare();
})();


