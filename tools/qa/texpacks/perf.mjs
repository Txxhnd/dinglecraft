// Start a dedicated muted QA browser with tools/qa/chrome.sh before running this script.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {args,connect,defaultBuild,REPO} from '../lib/cdp.mjs';

const a=args(),frames=Number(a.frames||600),warmup=Number(a.warmup||120);
const build=path.join(REPO,defaultBuild());
const helper=fs.readFileSync(new URL('./tB_browser.js',import.meta.url),'utf8');
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:REPO,encoding:'utf8'}).trim();
const runs=[],client=await connect(Number(a.port||9461));
try{
  await client.open(pathToFileURL(build).href);
  for(let i=0;i<3;i++){
    if(i)await client.reload();
    const row=await client.ev(`${helper}
      const v=__vox;
      v.setRD(4,true);
      await bqa.start();
      if(paused)resumeGame();
      const [data]=await bqa.perf({frames:${frames},warmup:${warmup},tiers:[]});
      const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      if(!playing||paused||v.getTP().hr||gl.getError())throw Error('Invalid OG benchmark state');
      return {...data,renderer:THREE.REVISION,version:v.GAME_VERSION,rd:v.getRD(),
        browser:navigator.userAgent,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};`);
    if(client.logs.some(l=>/^(exception|error)/.test(l)))throw Error(client.logs.join('\n'));
    console.log(row);
    runs.push(row);
  }
}finally{client.close();}
const out=path.join(REPO,'out/qa/perf');
fs.mkdirSync(out,{recursive:true});
const file=path.join(out,'idle-'+Date.now()+'.json');
const medianP95=runs.map(r=>r.p95).sort((a,b)=>a-b)[1];
fs.writeFileSync(file,JSON.stringify({commit,cpu:os.cpus()[0].model,scene:'OG idle',seed:1337,
  frames,warmup,medianP95,runs},null,2)+'\n');
console.log('Median p95',medianP95,'ms',file);
