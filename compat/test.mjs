import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
process.env.ZIG=resolve('.tools/zig-x86_64-windows-0.14.1/zig.exe');
process.env.PS5_PAYLOAD_SDK=resolve('.tools/ps5-payload-sdk');
const subset=['build-embed','elf','fps','overlay-ui','plugin-format','toolbox-buttons','toolbox-route'].map(name=>'tests/'+name+'.test.mjs');
for(const [dir,files] of [['upstream',subset],['.',['compat/components.test.mjs','compat/serve.test.mjs']]]) {
  const r=spawnSync(process.execPath,['--test','--test-concurrency=1',...files],{cwd:dir,stdio:'inherit'});
  if (r.error||r.status!==0) process.exitCode=1;
}
