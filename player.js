(() => {
  const dialog=document.createElement('dialog');
  dialog.className='film-player-dialog';
  dialog.innerHTML='<div class="player-header"><div><span class="player-kicker">Film.uz pleer</span><h2 id="player-title"></h2></div><button class="player-close" aria-label="Yopish">×</button></div>'+
    '<div class="player-stage"></div><div class="player-tools"><div class="episode-controls" hidden><label>Fasl <select id="player-season"></select></label><label>Qism <select id="player-episode"></select></label></div>'+
    '<p class="player-status" role="status"></p><label class="file-label">Qurilmadan video tanlash<input class="player-file" type="file" accept="video/*"></label>'+
    '<button class="save-video" hidden>Saytga saqlash</button><button class="play-trailer" hidden>Treylerni ko‘rish</button><a class="trailer-link" target="_blank" rel="noopener noreferrer" hidden>YouTube’da treyler ↗</a></div>';
  document.body.append(dialog);
  const stage=dialog.querySelector('.player-stage'), status=dialog.querySelector('.player-status');
  let season=dialog.querySelector('#player-season'), episode=dialog.querySelector('#player-episode');
  const trailerLink=dialog.querySelector('.trailer-link'), file=dialog.querySelector('.player-file');
  const saveButton=dialog.querySelector('.save-video');
  const trailerButton=dialog.querySelector('.play-trailer');
  const localFiles=new Map();
  let index={}, serverAvailable=false;
  const ready=location.protocol!=='file:' ? Promise.all([
    fetch('/api/video-index').then(r=>{if(!r.ok) throw Error('Server');return r.json();}),
    fetch('/api/config').then(r=>r.ok?r.json():{}).catch(()=>({}))
  ]).then(([data,config])=>{index=data;serverAvailable=config.uploadsEnabled===true;}).catch(()=>{}) : Promise.resolve();
  let item=null;
  const key=()=>item.type==='series'?item.id+':'+season.value+':'+episode.value:item.id;
  function options(el,count) {
    if(el.tagName==='INPUT') { el.value='1'; return; }
    el.replaceChildren();
    for(let i=1;i<=Math.max(1,Number(count)||1);i++) el.add(new Option(String(i),String(i)));
  }
  function setControls(numeric) {
    for(const [id,old,max] of [['player-season',season,999],['player-episode',episode,9999]]) {
      if((old.tagName==='INPUT')===numeric) continue;
      const el=document.createElement(numeric?'input':'select');
      el.id=id;
      if(numeric) { el.type='number'; el.min='1'; el.max=String(max); el.value='1'; }
      old.replaceWith(el);
      if(id==='player-season') season=el; else episode=el;
    }
  }
  function episodeCount() {
    return item.episodeCounts?.[season.value] || item.episodes || 1;
  }
  function clear() {
    const v=stage.querySelector('video');
    if(v) { v.pause(); v.removeAttribute('src'); v.load(); }
    stage.replaceChildren();
  }
  function configuredFor(entry,s=1,e=1) {
    const value=window.FILM_VIDEOS?.[entry.id];
    const source=typeof value==='string' ? (entry.type==='movie'?value:null) : value?.[s+':'+e];
    if(typeof source!=='string') return null;
    try {
      const url=new URL(source,location.href);
      return ['https:','http:','file:'].includes(url.protocol)?url.href:null;
    } catch { return null; }
  }
  function getSource(entry,s=1,e=1) {
    if(!entry) return null;
    const k=entry.type==='series'?entry.id+':'+s+':'+e:entry.id;
    return index[k] || localFiles.get(k)?.url || configuredFor(entry,s,e);
  }
  function showVideo(url) {
    clear();
    const video=document.createElement('video');
    video.controls=true; video.playsInline=true; video.src=url;
    stage.append(video);
    status.textContent='To‘liq video · '+(item.type==='series'?'Fasl '+season.value+', qism '+episode.value:item.title);
    video.addEventListener('error',()=>{
      if(stage.contains(video)) {
        status.textContent='Video ochilmadi. Fayl yo‘lini yoki formatini tekshiring.';
      }
    },{once:true});
    video.play().catch(()=>{});
  }
  function show() {
    clear();
    const local=localFiles.get(key()), source=getSource(item,season.value,episode.value);
    saveButton.hidden=!(serverAvailable && local?.file && !index[key()]);
    const yt=window.FILM_TRAILERS?.[item.id];
    const validYt=typeof yt==='string' && /^[A-Za-z0-9_-]{11}$/.test(yt);
    trailerLink.hidden=!validYt;
    trailerButton.hidden=!validYt || location.protocol==='file:';
    if(validYt) trailerLink.href='https://www.youtube.com/watch?v='+yt;
    if(source) { showVideo(source); return; }
    {
      const message=document.createElement('div');
      message.className='player-placeholder';
      message.textContent='To‘liq videoni qurilmangizdan tanlang.';
      stage.append(message);
      status.textContent=validYt && location.protocol==='file:'?'Treyler uchun start.bat orqali saytni oching.':'To‘liq video manbasi hali ulanmagan.';
    }
  }
  trailerButton.addEventListener('click',()=>{
    const yt=window.FILM_TRAILERS?.[item?.id];
    if(typeof yt==='string' && /^[A-Za-z0-9_-]{11}$/.test(yt)) {
      clear();
      const frame=document.createElement('iframe');
      frame.title=item.title+' — treyler';
      frame.src='https://www.youtube-nocookie.com/embed/'+yt+'?autoplay=1&playsinline=1';
      frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      stage.append(frame);
      status.textContent='Treyler · To‘liq video hali ulanmagan.';
    }
  });
  function open(next,initialSeason=1,initialEpisode=1) {
    if(!next) return;
    item=next;
    dialog.querySelector('#player-title').textContent=item.title;
    dialog.querySelector('.episode-controls').hidden=item.type!=='series';
    setControls(item.type==='series' && !item.seasons);
    options(season,item.seasons || 1); options(episode,episodeCount());
    season.value=String(initialSeason);
    if(!season.value) season.value='1';
    if(episode.tagName!=='INPUT') options(episode,episodeCount());
    episode.value=String(initialEpisode);
    if(!episode.value) episode.value='1';
    file.value='';
    if(!dialog.open) dialog.showModal();
    show();
  }
  dialog.querySelector('.episode-controls').addEventListener('change',e=>{
    if(e.target!==season && e.target!==episode) return;
    if(e.target.tagName==='INPUT') {
      const n=Math.min(Number(e.target.max),Math.max(1,Math.floor(Number(e.target.value)||1)));
      e.target.value=String(n);
    }
    if(e.target===season && episode.tagName!=='INPUT') options(episode,episodeCount());
    file.value=''; show();
  });
  file.addEventListener('change',()=>{
    if(!file.files[0] || !item) return;
    const k=key(), old=localFiles.get(k);
    if(old) URL.revokeObjectURL(old.url);
    const chosen=file.files[0], url=URL.createObjectURL(chosen); localFiles.set(k,{url,file:chosen});
    showVideo(url);
    status.textContent='Mahalliy video · Tanlov shu sahifa ochiq turguncha saqlanadi.';
    saveButton.hidden=!serverAvailable || !!index[k];
  });
  saveButton.addEventListener('click',async()=>{
    if(!item) return;
    const k=key(), selected=localFiles.get(k)?.file;
    const ext=selected?.name.split('.').pop().toLowerCase();
    if(!selected || !['mp4','webm','m4v','mov'].includes(ext)) { status.textContent='MP4, WebM, M4V yoki MOV fayl tanlang.'; return; }
    saveButton.disabled=true; status.textContent='Video mahalliy serverga saqlanmoqda…';
    try {
      const r=await fetch('/api/video?'+new URLSearchParams({key:k,ext}),{
        method:'POST',headers:{'Content-Type':'application/octet-stream'},body:selected
      });
      const data=await r.json();
      if(!r.ok) throw Error(data.error || 'Saqlash amalga oshmadi');
      index[k]=data.url;
      if(item && key()===k) { status.textContent='Video saqlandi. Keyingi safar avtomatik ochiladi.'; saveButton.hidden=true; }
    } catch(e) { if(item && key()===k) status.textContent=e.message || 'Saqlash amalga oshmadi'; }
    finally { saveButton.disabled=false; }
  });
  dialog.querySelector('.player-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{clear();item=null;window.dispatchEvent(new Event('filmvideochange'));});
  window.addEventListener('beforeunload',()=>{for(const value of localFiles.values())URL.revokeObjectURL(value.url);});
  window.FilmPlayer={open,getSource,ready};
})();
