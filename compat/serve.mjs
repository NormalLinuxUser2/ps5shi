import {createServer} from 'node:http';
import {networkInterfaces} from 'node:os';
import {BlockList,isIPv4} from 'node:net';
import {readFileSync} from 'node:fs';

const privateRanges=new BlockList();
for (const [base,prefix] of [['10.0.0.0',8],['172.16.0.0',12],['192.168.0.0',16]]) privateRanges.addSubnet(base,prefix);
export function reportServer(host) {
  const addr=Object.values(networkInterfaces()).flat().find(a=>a.address===host);
  const local=host==='127.0.0.1';
  if (!local && (!isIPv4(host)||!privateRanges.check(host)||!addr?.cidr))
    throw Error('Select a private IPv4 address assigned to this PC.');
  const subnet=new BlockList();
  subnet.addSubnet(host,local?32:Number(addr.cidr.split('/')[1]));
  const reports=new Map([
    ['/',readFileSync(new URL('../COMPATIBILITY.md',import.meta.url))],
    ['/SHA256SUMS',readFileSync(new URL('../dist/SHA256SUMS',import.meta.url))],
    ['/manifest.json',readFileSync(new URL('../dist/manifest.json',import.meta.url))]
  ]);
  return createServer((req,res)=>{
    const ip=req.socket.remoteAddress;
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','text/plain; charset=utf-8');
    if (!isIPv4(ip)||!subnet.check(ip)||(!local&&!privateRanges.check(ip))) return res.writeHead(403).end();
    if (req.method!=='GET'&&req.method!=='HEAD') return res.writeHead(405,{Allow:'GET, HEAD'}).end();
    const data=reports.get(req.url);
    if (!data) return res.writeHead(404).end();
    if (req.url==='/manifest.json') res.setHeader('Content-Type','application/json');
    res.setHeader('Content-Length',data.length);
    res.end(req.method==='HEAD'?undefined:data);
  });
}
if (import.meta.main) {
  const host=process.argv[2]||'127.0.0.1';
  try {
    const server=reportServer(host);
    server.on('error',err=>{console.error(err.message);process.exitCode=1;});
    server.listen(8080,host,()=>console.log('Report available at http://'+host+':8080/  |  Ctrl+C to stop'));
  } catch(err) {console.error(err.message);process.exitCode=1;}
}
