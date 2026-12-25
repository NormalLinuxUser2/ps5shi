import {reportServer} from './serve.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
test('refuses wildcard, public and nonnumeric binds',()=>{
  for(const host of ['0.0.0.0','8.8.8.8','::','example.org'])assert.throws(()=>reportServer(host),/private IPv4/);
});
test('serves fixed reports only and rejects writes',async t=>{
  const host='127.0.0.1', s=reportServer(host);
  s.listen(0,host);
  await once(s,'listening');
  t.after(()=>s.close());
  const url='http://'+host+':'+s.address().port;
  assert.match(await (await fetch(url)).text(),/14\.42/);
  assert.equal((await (await fetch(url+'/manifest.json')).json()).consoleTested,false);
  assert.equal(await (await fetch(url+'/SHA256SUMS')).text(),readFileSync(new URL('../dist/SHA256SUMS',import.meta.url),'utf8'));
  assert.equal(await (await fetch(url,{method:'HEAD'})).text(),'');
  for(const path of ['/config-check.exe','/../.git/config','/%2e%2e%2fsecret','/dist/manifest.json','/config.ini','/?file=foo'])assert.equal((await fetch(url+path)).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,405);
});
