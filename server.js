'use strict';
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const viewStore = require('./views-store');
const {promisify} = require('util');
const {pipeline} = require('stream/promises');
const {Transform} = require('stream');
const scrypt = promisify(crypto.scrypt);
const ROOT = __dirname;
const DATA = path.resolve(ROOT, process.env.DATA_DIR || 'private-data');
const origins=new Set();
for(const raw of [process.env.PUBLIC_ORIGIN,process.env.RENDER_EXTERNAL_URL].filter(Boolean)) {
  const u=new URL(raw);
  if(u.protocol!=='https:' || u.pathname!=='/' || u.search || u.hash || u.username || u.password) throw Error('PUBLIC_ORIGIN must be an HTTPS origin');
  origins.add(u.origin);
}
const publicMode=origins.size>0;
const secureCookie=publicMode?'; Secure':'';
const ACCOUNTS = path.join(DATA, 'accounts.json');
const VIDEO_DIR = path.join(ROOT, 'videos', 'local');
const videoIndex = Object.create(null);
const pendingVideos = new Set();
const PORT = Number(process.env.PORT || (publicMode?10000:4173));
const sessions = new Map();
const attempts = new Map();
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const publicFiles = new Set(['index.html','styles.css','app.js','catalog.js','player.js','player.css','trailers.js','videos.js','auth.js','auth.css','views.js']);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.mov':'video/quicktime','.m4v':'video/mp4','.vtt':'text/vtt; charset=utf-8'};
let accounts = [];
let writes = Promise.resolve();
const fail = (res,code,message) => json(res,code,{error:message});
function json(res,code,value,headers={}) {
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
  res.end(JSON.stringify(value));
}
function publicUser(a) { return {name:a.name,email:a.email}; }
function tokenFrom(req) {
  return (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('film_session='))?.slice(13) || '';
}
function current(req) {
  const token=tokenFrom(req), s=sessions.get(token);
  if(!s || s.expires<Date.now()) { if(s)sessions.delete(token); return null; }
  return accounts.find(a=>a.id===s.userId) || null;
}
function newSession(res,a,remember=false) {
  const token=crypto.randomBytes(32).toString('hex');
  sessions.set(token,{userId:a.id,expires:Date.now()+(remember?SESSION_MS:12*60*60*1000)});
  json(res,200,{user:publicUser(a)},{'Set-Cookie':'film_session='+token+'; HttpOnly; SameSite=Strict; Path=/'+(remember?'; Max-Age=604800':'')+secureCookie});
}
function saveChange(fn) {
  const task=writes.then(async()=>{
    const next=accounts.map(a=>({...a}));
    const result=fn(next);
    await fsp.writeFile(ACCOUNTS+'.tmp',JSON.stringify(next,null,2),{mode:0o600});
    await fsp.rename(ACCOUNTS+'.tmp',ACCOUNTS);
    accounts=next;
    return result;
  });
  writes=task.catch(()=>{});
  return task;
}
async function body(req) {
  if(!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) throw new Error('JSON kerak');
  let data='';
  for await(const chunk of req) { data+=chunk; if(Buffer.byteLength(data)>16384) throw new Error('So‘rov juda katta'); }
  return JSON.parse(data);
}
function allowedAttempt(req) {
  const ip=req.socket.remoteAddress, now=Date.now();
  let entry=attempts.get(ip);
  if(!entry || now-entry.since>15*60*1000) { entry={since:now,count:0}; attempts.set(ip,entry); }
  return ++entry.count<=40;
}
function videoKey(name) {
  const m=/^([a-z0-9-]{1,90}?)(?:--s([1-9]\d{0,2})e([1-9]\d{0,3}))?\.(mp4|webm|m4v|mov)$/.exec(name);
  return m ? (m[2]?m[1]+':'+m[2]+':'+m[3]:m[1]) : null;
}
async function saveVideo(req,res,url) {
  const key=url.searchParams.get('key') || '', ext=url.searchParams.get('ext') || '';
  const m=/^([a-z0-9-]{1,90})(?::([1-9]\d{0,2}):([1-9]\d{0,3}))?$/.exec(key);
  if(!m || !['mp4','webm','m4v','mov'].includes(ext)) return fail(res,400,'Video nomi yoki formati noto‘g‘ri');
  if(videoIndex[key] || pendingVideos.has(key)) return fail(res,409,'Bu qism uchun video allaqachon saqlangan yoki saqlanmoqda');
  const length=Number(req.headers['content-length'] || 0), limit=8*1024**3;
  if(!length || length>limit) return fail(res,400,'Video hajmi 8 GB dan oshmasin');
  const name=m[1]+(m[2]?'--s'+m[2]+'e'+m[3]:'')+'.'+ext;
  await fsp.mkdir(VIDEO_DIR,{recursive:true});
  const dest=path.join(VIDEO_DIR,name);
  let handle;
  pendingVideos.add(key);
  try { handle=await fsp.open(dest,'wx'); }
  catch(e) { pendingVideos.delete(key); if(e.code==='EEXIST') return fail(res,409,'Video allaqachon mavjud'); throw e; }
  let bytes=0;
  const limiter=new Transform({transform(chunk,enc,cb){bytes+=chunk.length;cb(bytes>limit?Error('Video too large'):null,chunk);}});
  try {
    await pipeline(req,limiter,handle.createWriteStream());
    if(bytes!==length) throw Error('Incomplete upload');
  } catch(e) {
    await fsp.unlink(dest).catch(()=>{});
    throw e;
  } finally {
    pendingVideos.delete(key);
  }
  videoIndex[key]='videos/local/'+name;
  return json(res,200,{url:videoIndex[key]});
}
async function handleViews(req,res) {
 let b; try { b=await body(req); } catch { return fail(res,400,'So‘rov noto‘g‘ri'); }
 if(typeof b.id!=='string') return fail(res,400,'Asar ID kerak');
 const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('film_viewer='))?.slice(12);
 const token=/^[a-f0-9]{64}$/.test(cookie||'')?cookie:crypto.randomBytes(32).toString('hex');
 let count;
 try { count=await viewStore.record(b.id,token); } catch(e) { if(e.status===404) return fail(res,404,'Asar topilmadi'); throw e; }
 return json(res,200,{id:b.id,count},cookie===token?{}:{'Set-Cookie':'film_viewer='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000'+secureCookie});
}
async function api(req,res,url) {
  if(req.method==='GET' && url.pathname==='/api/config') return json(res,200,{uploadsEnabled:!publicMode});
  if(req.method==='GET' && url.pathname==='/api/views') return json(res,200,{counts:await viewStore.get()});
  if(req.method==='GET' && url.pathname==='/api/video-index') return json(res,200,videoIndex);
  if(req.method==='GET' && url.pathname==='/api/session') {
    const a=current(req); return json(res,200,{user:a?publicUser(a):null});
  }
  if(req.method!=='POST') return fail(res,404,'Topilmadi');
  const origin=req.headers.origin || '';
  const allowed=publicMode ? origins.has(origin) && new URL(origin).host===req.headers.host : origin==='http://'+req.headers.host;
  if(!allowed) return fail(res,403,'So‘rov rad etildi');
  if(url.pathname==='/api/views') return handleViews(req,res);
  if(url.pathname==='/api/video') {
    if(publicMode) return fail(res,403,'Ommaviy serverda video yuklash o‘chirilgan');
    return saveVideo(req,res,url);
  }
  if(url.pathname==='/api/logout') {
    sessions.delete(tokenFrom(req));
    return json(res,200,{user:null},{'Set-Cookie':'film_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+secureCookie});
  }
  if(!['/api/register','/api/login'].includes(url.pathname)) return fail(res,404,'Topilmadi');
  if(!allowedAttempt(req)) return fail(res,429,'Keyinroq qayta urinib ko‘ring');
  let b;
  try { b=await body(req); } catch { return fail(res,400,'So‘rov noto‘g‘ri'); }
  const email=String(b.email || '').trim().toLowerCase();
  const password=String(b.password || '');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || password.length<8 || password.length>128)
    return fail(res,400,'Email va kamida 8 belgili parol kiriting');
  if(url.pathname==='/api/register') {
    const name=String(b.name || '').trim();
    if(name.length<2 || name.length>40) return fail(res,400,'Ism 2–40 belgidan iborat bo‘lsin');
    const salt=crypto.randomBytes(16).toString('hex');
    const hash=(await scrypt(password,salt,64)).toString('hex');
    const a={id:crypto.randomUUID(),name,email,salt,hash};
    try {
      await saveChange(list=>{ if(list.some(x=>x.email===email)) throw new Error('duplicate'); list.push(a); });
    } catch(e) { if(e.message==='duplicate') return fail(res,409,'Bu email bilan akkaunt mavjud'); throw e; }
    return newSession(res,a);
  }
  const a=accounts.find(x=>x.email===email);
  const actual=await scrypt(password,a?.salt || '00000000000000000000000000000000',64);
  const expected=a ? Buffer.from(a.hash,'hex') : Buffer.alloc(64);
  if(!a || expected.length!==actual.length || !crypto.timingSafeEqual(actual,expected)) return fail(res,401,'Email yoki parol noto‘g‘ri');
  return newSession(res,a,b.remember===true);
}
async function serve(req,res,url) {
  if(!['GET','HEAD'].includes(req.method)) return fail(res,405,'Usul qo‘llanmaydi');
  let name;
  try { name=decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; } catch { return fail(res,400,'Manzil noto‘g‘ri'); }
  if(name.includes('\\') || name.split('/').some(x=>x==='..'||x.startsWith('.'))) return fail(res,403,'Ruxsat yo‘q');
  if(!publicFiles.has(name) && !/^(assets|videos)\/[a-zA-Z0-9_./ -]+$/.test(name)) return fail(res,404,'Topilmadi');
  const file=path.resolve(ROOT,name);
  let real,stat;
  try { real=await fsp.realpath(file); stat=await fsp.stat(real); } catch { return fail(res,404,'Topilmadi'); }
  const relative=path.relative(ROOT,real);
  if(relative==='..' || relative.startsWith('..'+path.sep) || path.isAbsolute(relative) || !stat.isFile()) return fail(res,403,'Ruxsat yo‘q');
  const type=mime[path.extname(real).toLowerCase()];
  if(!type) return fail(res,404,'Topilmadi');
  const headers={'Content-Type':type,'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
  let start=0,end=stat.size-1,status=200;
  if(req.headers.range) {
    const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(!match || (!match[1]&&!match[2])) { res.writeHead(416,{'Content-Range':'bytes */'+stat.size}); return res.end(); }
    if(!match[1]) start=Math.max(0,stat.size-Number(match[2]));
    else start=Number(match[1]);
    if(match[1] && match[2]) end=Math.min(end,Number(match[2]));
    if(start>end || start>=stat.size) { res.writeHead(416,{'Content-Range':'bytes */'+stat.size}); return res.end(); }
    status=206; headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
  }
  headers['Content-Length']=Math.max(0,end-start+1);
  res.writeHead(status,headers);
  if(req.method==='HEAD' || stat.size===0) return res.end();
  const stream=fs.createReadStream(real,{start,end});
  stream.on('error',()=>res.destroy()); stream.pipe(res);
}
async function main() {
  await fsp.mkdir(DATA,{recursive:true,mode:0o700});
  await viewStore.init();
  try {
    for(const folder of ['videos/local','videos']) {
      let names;
      try { names=await fsp.readdir(path.join(ROOT,folder),{withFileTypes:true}); }
      catch(e) { if(e.code==='ENOENT') continue; throw e; }
      for(const entry of names) {
        if(!entry.isFile()) continue;
        const key=videoKey(entry.name);
        if(key && !videoIndex[key]) videoIndex[key]=folder+'/'+entry.name;
      }
    }
  } catch(e) { if(e.code!=='ENOENT') throw e; }
  try { accounts=JSON.parse(await fsp.readFile(ACCOUNTS,'utf8')); if(!Array.isArray(accounts)) throw Error('Invalid accounts file'); }
  catch(e) { if(e.code!=='ENOENT') throw e; }
  const server=http.createServer(async(req,res)=>{
    try {
      const host=req.headers.host || '';
      const hosts=publicMode?Array.from(origins,o=>new URL(o).host):['127.0.0.1:'+PORT,'localhost:'+PORT];
      if(!hosts.includes(host)) return fail(res,403,'Host rad etildi');
      const url=new URL(req.url,(publicMode?'https://':'http://')+host);
      if(url.pathname.startsWith('/api/')) await api(req,res,url); else await serve(req,res,url);
    } catch(e) { console.error(e.message); if(!res.headersSent) fail(res,500,'Server xatosi'); else res.destroy(); }
  });
  server.listen(PORT,publicMode?'0.0.0.0':'127.0.0.1',()=>{
    const url=publicMode?Array.from(origins)[0]:'http://127.0.0.1:'+PORT;
    if(publicMode && !process.env.DATA_DIR) console.warn('DATA_DIR is unset; use persistent storage for accounts and views.');
    console.log('Film.uz: '+url);
    if(process.argv.includes('--open') && process.platform==='win32') {
      require('child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],err=>{
        if(err) console.log('Brauzerda oching: '+url);
      });
    }
  });
}
main().catch(e=>{console.error(e);process.exitCode=1;});
