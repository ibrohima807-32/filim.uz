'use strict';
const fs=require('fs').promises;
const path=require('path');
const crypto=require('crypto');
const vm=require('vm');
const root=__dirname;
const file=path.join(path.resolve(root,process.env.DATA_DIR || 'private-data'),'views.json');
let ids=new Set(), counts=Object.create(null), seen=Object.create(null);
let queue=Promise.resolve();
async function init() {
  const context={window:{}};
  vm.runInNewContext(await fs.readFile(path.join(root,'catalog.js'),'utf8'),context,{timeout:5000});
  ids=new Set(context.window.CATALOG.map(x=>x.id));
  try {
    const data=JSON.parse(await fs.readFile(file,'utf8'));
    if(!data.counts || !data.seen) throw Error('Invalid views file');
    for(const [id,n] of Object.entries(data.counts))
      if(ids.has(id) && Number.isSafeInteger(n) && n>0) counts[id]=n;
    seen=data.seen;
  } catch(e) { if(e.code!=='ENOENT') throw e; }
}
async function get() { await queue; return counts; }
function record(id,token) {
  if(!ids.has(id)) return Promise.reject(Object.assign(Error('Asar topilmadi'),{status:404}));
  const task=queue.then(async()=>{
    const now=new Date(), day=now.toISOString().slice(0,10);
    const yesterday=new Date(now.getTime()-86400000).toISOString().slice(0,10);
    const key=crypto.createHash('sha256').update(token+':'+id).digest('hex');
    if(seen[day]?.[key]) return counts[id]||0;
    const nextCounts={...counts,[id]:(counts[id]||0)+1};
    const nextSeen={[day]:{...(seen[day]||{}),[key]:true}};
    if(seen[yesterday]) nextSeen[yesterday]=seen[yesterday];
    await fs.writeFile(file+'.tmp',JSON.stringify({counts:nextCounts,seen:nextSeen}),{mode:0o600});
    await fs.rename(file+'.tmp',file);
    counts=nextCounts; seen=nextSeen;
    return counts[id];
  });
  queue=task.catch(()=>{});
  return task;
}
module.exports={init,get,record};
