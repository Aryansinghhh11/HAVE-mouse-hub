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

test('Gear links go directly to the expected stores with isolated new tabs', () => {
  const html = fs.readFileSync('public/index.html','utf8');
  const gear = html.split('id="gear"')[1].split('</section>')[0];
  const counts = {};
  for (const [,attrs,href] of gear.matchAll(/<a ([^>]*?)href="([^"]+)"/g)) {
    const url = new URL(href);
    assert.equal(url.protocol, 'https:');
    assert.match(attrs, /rel="noopener noreferrer"/);
    assert.match(attrs, /target="_blank"/);
    counts[url.hostname] = (counts[url.hostname] || 0) + 1;
  }
  assert.deepEqual(counts, {'www.headphonezone.in':6,'www.flipkart.com':2,'www.amazon.in':2});
  for (const [,id] of gear.matchAll(/aria-controls="([^"]+)"/g)) assert.ok(gear.includes('id="'+id+'"'));
});
