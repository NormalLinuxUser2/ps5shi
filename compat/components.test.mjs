import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const work=resolve('upstream/build/components');
mkdirSync(work,{recursive:true});
const src=resolve('upstream/Source Code');
const zig=resolve('.tools/zig-x86_64-windows-0.14.1/zig.exe');
const file=join(work,'sample.ini');
const cli=resolve('dist/config-check.exe');
const run=(exe,args)=>spawnSync(exe,args,{cwd:work,encoding:'utf8',env:{...process.env,ZIG_GLOBAL_CACHE_DIR:resolve('upstream/build/zig-cache')}});
const check=(content,expected=0)=>{
  writeFileSync(file,content);
  const r=run(cli,[file]);
  assert.equal(r.status,expected,r.error?.message||r.stdout+r.stderr);
  return r.stdout+r.stderr;
};
test('BOM, CRLF, leading whitespace, comments, empty lines and unterminated last record',()=>{
  assert.match(check('\ufeff  [ Settings ]\r\n   # skip\r\n ; skip\r\n\r\n  overlay_cpu  = \t1 \r\n Overlay_pos= 3'), /Checked settings 2/);
});
test('split reads and 255-byte lines',()=>{
  const long=';'+ 'z'.repeat(254);
  assert.match(check(long+'\n;'+ 'x'.repeat(249)+'\n[Settings]\noverlay_ram=0\n'), /Entries 1/);
  check('[Settings]\nFTP=0\n'+long+'x\n',1);
});
test('combined section and key limit',()=>{
  const first='[Settings]\nFTP=0\n['+'a'.repeat(250)+']\n';
  check(first+'bbbb=1');
  check(first+'bbbbb=1',1);
});
test('reject malformed, empty, NUL, and unrecognized configurations',()=>{
  for(const tail of ['[broken','no delimiter','=value','a=b\0other','[]','[a]junk']) check('[Settings]\nFTP=0\n'+tail,1);
  for(const input of ['', ';comment', '[Extra]\nkey=value'])check(input,1);
  assert.equal(run(cli,[join(work,'no-such-config')]).status,1);
  assert.equal(run(cli,[]).status,2);
});
test('exact pair capacity and excess record rejection',()=>{
  const full='[Settings]\nFTP=0\n'+Array.from({length:99},(_,i)=>'K'+i+'=v\n').join('');
  check(full);
  check(full+'excess=1',1);
});
test('diagnoses duplicates, invalid booleans and overlay position without printing raw values',()=>{
  assert.match(check('[Settings]\nFTP=0\nFTP=1',1),/Duplicate/);
  for(const bad of ['Overlay_pos=4','Overlay_pos=-1','overlay_ram=','FTP=1PRIVATE','discord_rpc=01']){
    const result=check('[Settings]\n'+bad,1);
    assert.match(result,/Invalid setting/);
    assert.doesNotMatch(result,/PRIVATE/);
  }
});
function between(text,a,b){
  const start=text.indexOf(a),end=text.indexOf(b,start+a.length);
  assert.ok(start>=0&&end>start,a);
  return text.slice(start,end);
}
function native(name,body) {
  const input=join(work,name+'.cpp'), exe=join(work,name+'.exe');
  writeFileSync(input,body);
  const compiled=run(zig,['c++','-std=c++17','-I',join(src,'include'),input,'-o',exe]);
  assert.equal(compiled.status,0,compiled.stderr);
  const result=run(exe,[]);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout,'');
}
test('C++ utility loads, reload failure, IPC response and optional worker lifetime',()=>{
  const utility=readFileSync(join(src,'util/source/main.cpp'),'utf8');
  const msg=readFileSync(join(src,'util/source/msg.cpp'),'utf8');
  const harness=readFileSync('compat/mocks.cpp','utf8')
    .replace('// SETTINGS',between(utility,'bool LoadSettings(void) {','bool patchShellActi();'))
    .replace('// JOIN',between(utility,'static atomic_bool discord_started','static void cleanup(void)'))
    .replace('// START',between(utility,'if (global_conf.discord_rpc && network_status','if (global_conf.DPI) {'))
    .replace('// REPLY',between(msg,'case BREW_RELOAD_SETTINGS: {','default:'));
  native('utility',harness);
});
test('ShellUI uses the common parser, handles read faults and validates the overlay enum',()=>{
  const ui=readFileSync(join(src,'shellui/src/MonoUtils.cpp'),'utf8');
  const reader=readFileSync(join(src,'shellui/src/hde64.cpp'),'utf8');
  const harness=readFileSync('compat/shell.cpp','utf8')
    .replace('// READER',between(reader,'#define ETAHEN_SHELL_INI','#endif // HDE_DECODE_ONLY').replace('../../include/ini.h','ini.h'))
    .replace('// POSITION',between(ui,'global_conf.overlay_pos =','if (global_conf.overlay_pos =='));
  native('shell',harness);
});
