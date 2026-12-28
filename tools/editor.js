'use strict';
const entries = window.HAVE_CATALOGUE.slice();
const menu = document.querySelector('#models');
const form = document.querySelector('#edit');
const statusText = document.querySelector('#status');
const fields = {
  name:'Model',brand:'Brand',category:'Category',price:'Price in rupees (₹)',weight:'Weight',
  rating:'Rating out of five',connection:'Connection',image:'Product photo (images/filename.png)',
  sensor:'Sensor',dpi:'Max DPI',pollingRate:'Polling rate',battery:'Battery life',shape:'Shape',
  switches:'Switches',feet:'Feet',tagline:'Short summary',description:'Description',
  verdict:'Verdict',pros:'Pros, one per line',cons:'Cons, one per line'
};
const inputs = new Map();
let nextId = Math.max(0,...entries.map(m=>m.id))+1;
let dirty = false;
for (const [key, title] of Object.entries(fields)) {
  const label = document.createElement('label');
  const field = document.createElement(key === 'category' ? 'select' :
    ['description','verdict','pros','cons'].includes(key) ? 'textarea' : 'input');
  label.textContent = title;
  field.name = key;
  if (key === 'category') for (const kind of ['gaming','productivity','lightweight']) field.add(new Option(kind,kind));
  if (key === 'rating') Object.assign(field,{type:'number',min:'1',max:'5',step:'0.1'});
  if (key === 'image') field.pattern = 'images/[a-zA-Z0-9_\\-]+\\.(png|webp|jpg|jpeg|avif)';
  if (key === 'price') field.pattern = '₹[0-9,]+';
  field.required = true;
  if (field.tagName === 'TEXTAREA') field.rows = 5;
  label.append(field);
  document.querySelector('#fields').append(label);
  inputs.set(key,field);
}
let selected;
function display(id) {
  selected = id;
  const item = entries.find(m=>m.id===id);
  menu.replaceChildren(...entries.map(m=>new Option(m.brand + ' · ' + m.name, String(m.id))));
  if (!item) menu.add(new Option('New model','0'));
  menu.value = String(id);
  for (const [key, field] of inputs) {
    const value = item?.[key] ?? (key==='category' ? 'gaming' : '');
    field.value = Array.isArray(value) ? value.join('\n') : value;
  }
  document.querySelector('#remove').disabled = !item || entries.length === 1;
  dirty = false;
  statusText.textContent = '';
}
const maySwitch = () => !dirty || confirm('Discard unsaved changes to this model?');
menu.onchange = () => { if (maySwitch()) display(Number(menu.value)); else menu.value=String(selected); };
document.querySelector('#add').onclick = () => { if (maySwitch()) display(0); };
document.querySelector('#remove').onclick = () => {
  const i = entries.findIndex(m=>m.id===selected);
  if (i===-1 || entries.length<2 || !confirm('Remove ' + entries[i].name + ' from the working copy?')) return;
  entries.splice(i,1);
  display(entries[0].id);
  statusText.textContent = 'Removed from the working copy. Export to keep this change.';
};
form.oninput = () => { dirty = true; statusText.textContent = 'Unsaved changes'; };
form.onsubmit = e => {
  e.preventDefault();
  const row = {id:selected || nextId};
  for (const [key, field] of inputs) {
    const text = field.value.trim();
    if (!text) { field.focus(); statusText.textContent = 'Complete the highlighted field.'; return; }
    row[key] = ['pros','cons'].includes(key) ? text.split('\n').map(s=>s.trim()).filter(Boolean) :
        key === 'rating' ? Number(text) : text;
  }
  if (!selected) { entries.push(row); nextId++; }
  else entries[entries.findIndex(m=>m.id===selected)] = row;
  display(row.id);
  statusText.textContent = 'Saved in this tab. Export to keep your changes.';
};
document.querySelector('#export').onclick = () => {
  if (dirty) { statusText.textContent='Save the current model in this tab before exporting.'; return; }
  const link = document.createElement('a');
  link.download = 'database.json';
  link.href = URL.createObjectURL(new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};
display(entries[0].id);
