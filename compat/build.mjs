import {resolve,join} from 'node:path';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const root=resolve('upstream');
const source=join(root,'Source Code');
const zig=resolve('.tools/zig-x86_64-windows-0.14.1/zig.exe');
const sdk=resolve('.tools/ps5-payload-sdk');
Object.assign(process.env,{ZIG:zig,PS5_PAYLOAD_SDK:sdk,ZIG_GLOBAL_CACHE_DIR:join(root,'build/zig-cache'),SOURCE_DATE_EPOCH:'1790640000'});
const {common,cxx}=await import('../upstream/scripts/toolchain.mjs');
function run(cmd,args,options={}) {
  const r=spawnSync(cmd,args,{encoding:'utf8',...options});
  if(r.error || r.status!==0) throw r.error || Error(r.stdout+r.stderr);
  return r.stdout.trim();
}
const sha=b=>createHash('sha256').update(b).digest('hex');
const commit=run('git',['-C',root,'rev-parse','HEAD']);
if(commit!=='b604e37a47dab2da840b5c859531de1eceda0ea1'||run(zig,['version'])!=='0.14.1'||process.versions.node.split('.')[0]!=='24')throw Error('Unexpected toolchain or revision');
const baseline=process.argv.includes('--baseline');
if(baseline && run('git',['-C',root,'status','--porcelain']))throw Error('Baseline requires original checkout');
const out=resolve(baseline?'baseline':'dist');
mkdirSync(out,{recursive:true});
const dirs=['include','fps_native/include','shellui/include','libNidResolver/include'].flatMap(dir=>['-I',join(source,dir)]);
const files=[];
function compile(name,input,flags) {
  const output=join(out,name);
  run(zig,['cc',...flags,'-g0','-c',input,'-o',output]);
  const b=readFileSync(output);
  if(b.readUInt32BE()!==0x7f454c46||b[4]!==2||b[5]!==1||b.readUInt16LE(16)!==1||b.readUInt16LE(18)!==62)throw Error('Unexpected object format');
  console.log(name,b.length,sha(b));
  files.push(name);
}
compile('config.o','compat/config.c',[...common,...dirs,'-std=c11']);
compile('fps_formula.o',join(source,'fps_native/source/fps_formula.cpp'),[...cxx,...common,...dirs]);
compile('overlay-ui.o',join(source,'shellui/src/overlay-ui.cpp'),[...cxx,...common,'-fexceptions',...dirs]);

if (!baseline) {
  run(zig,['cc','-std=c11','-O2','-g0','-s','-Wall','-Werror','-I',join(source,'include'),'compat/check.c','-o',join(out,'config-check.exe')]);
  files.push('config-check.exe');
  for (const unit of ['shellui/src/hde64.cpp','shellui/src/MonoUtils.cpp','util/source/main.cpp','util/source/msg.cpp']) {
    const dir=unit.split('/')[0];
    const includes=['include',dir+'/include','libNidResolver/include','fps_native/include'].flatMap(p=>['-I',join(source,p)]);
    const r=spawnSync(zig,['clang','-nostdlibinc','-resource-dir',resolve('.tools/zig-x86_64-windows-0.14.1/lib'),...cxx,...common,'-fexceptions',...includes,'-fsyntax-only',join(source,unit)],{encoding:'utf8'});
    console.log('Syntax',unit,r.status===0?'OK':'FAILED', (r.stderr.match(/warning:/g)||[]).length,'warnings');
    if (r.status!==0) {console.error(r.stderr.slice(-3000));process.exitCode=1;}
  }
}



if (!baseline && !process.exitCode) {
  const changes=spawnSync('git',['-C',root,'diff','--binary','--no-ext-diff','HEAD']);
  if (changes.status!==0) throw Error('Patch export failed');
  writeFileSync(join(out,'components.patch'),changes.stdout);
  files.push('components.patch');
  const manifest={
    base:commit,tag:'v2.5B-14x-experimental.1',node:process.version,zig:'0.14.1',sdk:'v0.43',
    archives:{sdk:sha(readFileSync('.tools/sdk.zip')),zig:sha(readFileSync('.tools/zig.zip'))},
    target:'14.42',supported:false,consoleTested:false,linkedPayload:false,
    files:files.map(name=>{const b=readFileSync(join(out,name));return {name,bytes:b.length,sha256:sha(b)};})
  };
  writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  files.push('manifest.json');
}
if (!process.exitCode) {
  writeFileSync(join(out,'SHA256SUMS'),files.map(f=>sha(readFileSync(join(out,f)))+'  '+f+'\n').join(''));
}
