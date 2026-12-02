import {requestUpstream} from './upstream-request.ts';
import type {AnyNode} from 'acorn';
import {ast,literal,maybeName,nodesOf} from './source.ts';
import {buildId,version} from '../types/release.ts';

export function versionForBuild(tree:AnyNode,build:string) {
  const matches=nodesOf(tree,'ObjectExpression',n=>n.properties.some(p=>p.type==='Property'&&maybeName(p.key)==='build'&&literal(p.value)===build));
  const versions=matches.map(n=>{
    const entry=n.properties.find(p=>p.type==='Property'&&maybeName(p.key)==='version');
    return version(entry?.type==='Property'?literal(entry.value):undefined);
  });
  const unique=[...new Set(versions)];
  if(unique.length>1)throw new Error('Conflicting upstream versions for build');
  return unique[0];
}
export async function discoverUpstream(request:(url:string)=>Promise<Response>=requestUpstream) {
  const origin='https://pokebonk.com';
  const get=async(url:string)=>{
    const response=await request(url);
    if(!response.ok)throw new Error(`Upstream request: ${response.status}`);
    if(Number(response.headers.get('content-length'))>4*1024*1024)throw new Error('Upstream module too large');
    const source=await response.text();
    if(Buffer.byteLength(source)>4*1024*1024)throw new Error('Upstream module too large');
    return source;
  };
  const html=await get(origin+'/index.html?offline-check='+Date.now());
  const build=buildId(html.match(/name="pokebonk-build" content="([\w-]+)"/)?.[1]);
  const urls=[...html.matchAll(/(?:src|href)=["']([^"']+\.js)["']/g)].map(match=>new URL(match[1]??'',origin).href);
  const dynamicUrls:string[]=[];
  const seen=new Set<string>();
  // Drain eager dependencies before spending the shared budget on lazy branches.
  while(urls.length||dynamicUrls.length) {
    const url=urls.length?urls.shift():dynamicUrls.shift();if(!url||seen.has(url))continue;
    const parsed=new URL(url);
    if(parsed.origin!==origin||!/^\/assets\/[\w.-]+\.js$/.test(parsed.pathname))throw new Error('Unsupported upstream module URL');
    seen.add(url);if(seen.size>48)throw new Error('Upstream module graph exceeded limit');
    const tree=ast(await get(url));
    const upstreamVersion=versionForBuild(tree,build);
    if(upstreamVersion)return {build,upstreamVersion};
    for(const node of nodesOf(tree,'ImportDeclaration')) {
      const target=literal(node.source);if(typeof target==='string')urls.push(new URL(target,url).href);
    }
    // Search startup expressions before loader tables declared in the same module.
    const deferred:string[]=[];
    for(const statement of tree.body) {
      const queue=statement.type==='ExpressionStatement'?dynamicUrls:deferred;
      for(const node of nodesOf(statement,'ImportExpression')) {
        const target=literal(node.source);if(typeof target==='string')queue.push(new URL(target,url).href);
      }
    }
    for(const url of deferred)dynamicUrls.push(url);
  }
  throw new Error('No upstream version matches HTML build');
}
