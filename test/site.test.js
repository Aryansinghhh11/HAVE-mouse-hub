const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { prepare, build } = require('../build');
const { startServer } = require('../server');
const rows = require('../database.json');

test('Each model is built with its original ID and a valid, local product image', () => {
  assert.equal(build(),rows.length);
  assert.deepEqual(JSON.parse(fs.readFileSync('public/catalogue.json','utf8')),prepare(rows));
  assert.throws(()=>prepare([...rows,rows[0]]), /id/);
  assert.throws(()=>prepare([{...rows[0],image:'../outside.png'}]),/image/);
  assert.equal(prepare([{...rows[0],privateField:'test'}])[0].privateField, undefined);
});
test('No hidden access triggers, client-side login or unsafe HTML rendering', () => {
  const source = ['index.html','script.js','catalogue.js'].map(name=>fs.readFileSync('public/'+name,'utf8')).join('\n');
  assert.doesNotMatch(source,/dblclick|ctrlKey|shiftKey|host_token|host_logged_in|sessionStorage|JWT_SECRET|ADMIN_PASSWORD|host-admin|auth-modal|innerHTML|insertAdjacentHTML|document\.write|onerror=|onclick=|eval\s*\(/i);
  const home = source.match(/<a class="logo" href="#home"/g);
  assert.equal(home.length,2);
});
test('Preview allows reading the catalogue and denies writes, private files and retired endpoints',async t=>{
  const server=startServer().listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port;
  function request(path,method='GET'){return fetch(root+path,{method})}
  const list=await request('/api/mice');
  assert.equal(list.status,200);
  assert.equal((await list.json()).length,rows.length);
  for (const path of ['/server.js','/api/auth/login','/api/security/logs','/api/submissions','/submissions.json','/tools/catalogue.html','/database.json','/.env']) {
    assert.equal((await request(path)).status,404);
  }
  for (const [url,method] of [['/api/mice','POST'],['/api/auth/login','POST'],['/api/mice/1','DELETE'],['/api/security/config','POST'],['/api/submissions','POST'],['/api/mice/reset','POST']]) {
    assert.equal((await request(url,method)).status,405);
  }
  const page=await request('/');
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(page.headers.get('x-content-type-options'),'nosniff');
  assert.equal(page.headers.get('access-control-allow-origin'),null);
});

test('Shared collection supports every family without retailer links',()=>{
  const html=fs.readFileSync('public/index.html','utf8');
  const gear=require('node:vm').runInNewContext(fs.readFileSync('public/gear.js','utf8'),{window:{}});
  const ids=new Set(rows.map(m=>m.id));
  const rewrites=require('../vercel.json').rewrites;
  assert.doesNotMatch(html,/amazon\.in|flipkart\.com|headphonezone\.in|target="_blank"/);
  for(const family of ['Mice','Headphones','IEMs','Keyboards']){
    assert.ok(html.includes('data-family="'+family+'"'));
    if (family!=='Mice') assert.ok(gear.filter(m=>m.family===family).length>=2);
  }
  for(const m of gear) {
    assert.ok(!ids.has(m.id));
    ids.add(m.id);
    assert.ok(m.name && m.summary && m.pros.length && m.cons.length && m.verdict);
    assert.ok(m.family==='Keyboards'?m.layout && m.switches:m.driver && m.tone);
    assert.ok(fs.existsSync('public/'+m.image)||rewrites.some(r=>r.source==='/'+m.image && r.destination.startsWith('https://www.headphonezone.in/cdn/shop/files/')));
  }
});
