(() => {
  const catalog = window.CATALOG;
  const app = document.querySelector('#app');
  const search = document.querySelector('#search-dialog');
  const detail = document.querySelector('#detail-dialog');
  let favorites = [];
  try { favorites = JSON.parse(localStorage.getItem('filmuz-favorites') || '[]'); } catch {}
  if (!Array.isArray(favorites)) favorites = [];
  let page = 'home', genre = '', kind = 'all', sort = 'views', direction=-1, slide = 0, toastTimer;
  let watchId='', watchSeason=1, watchEpisode=1;
  const PAGE_SIZE=24;
  let routeBase='home', pageParams=new URLSearchParams();
  const featured = ["dune-part-two","interstellar","inception","oppenheimer","the-batman","avatar-water","house-of-dragon","last-of-us","wednesday","game-of-thrones","stranger-things","sherlock","breaking-bad","chernobyl","shawshank","godfather","dark-knight","arcane","better-call-saul","return-king","the-office","fellowship-ring","fight-club","forrest-gump","friends","succession","two-towers","true-detective","black-mirror","dark","peaky-blinders","matrix","severance","shogun","spirited-away","green-mile","mandalorian","gladiator","mr-robot","parasite","the-bear","the-boys","departed","expanse","prestige","queens-gambit","whiplash","infinity-war","spider-verse","westworld","fallout","joker","lost","prison-break","loki","money-heist","truman-show","top-gun-maverick","mad-max-fury-road","silo","grand-budapest","walking-dead","blade-runner-2049","dune-2021","martian","arrival","witcher","everything-everywhere","mission-fallout","foundation","john-wick","night-agent","band-of-brothers","the-wire","sopranos","attack-titan","death-note","pulp-fiction","goodfellas","house-md","invincible","narcos","ted-lasso","dexter","mindhunter","se7en","the-crown","silence-lambs","community","demon-slayer","django","hannibal","jujutsu-kaisen","modern-family","person-of-interest","last-kingdom","lion-king","usual-suspects","vikings","endgame","brooklyn-nine-nine","coco","inglourious-basterds","memento","ozark","dark-knight-rises","castlevania","how-i-met","narcos-mexico","one-piece","outlander","legend-korra","the-pacific","batman-begins","jurassic-park","shutter-island","mentalist","wolf-wall-street","deathly-hallows","inside-out","no-way-home","big-bang-theory","deadpool","dexter-new-blood","guardians-galaxy","lucifer","avengers","revenant","elementary","iron-man","thor-ragnarok","hobbit","harry-potter","godzilla-minus-one","greys-anatomy","deadpool-wolverine","doctor-strange","inside-out-2","spider-man-2","the-100","catching-fire","spider-man","black-panther","tenet","hunger-games","wheel-of-time","avatar-airbender","transformers","percy-jackson","jurassic-world","pacific-rim","rings-of-power","schindlers-list","crash-landing","1883","house-cards","saving-private-ryan","yellowstone","all-of-us-dead","sweet-home","hill-house","intouchables","pianist","the-shining","1923","a-separation","kingdom","handmaids-tale","beautiful-mind","green-book","the-glory","sixth-sense","black-bird","day-jackal","beef","la-la-land","good-doctor","imitation-game","kings-speech","night-manager","pursuit-happyness","reply-1988","squid-game","alice-borderland","get-out","hateful-eight","the-notebook","social-network","from","midnight-mass","striped-pajamas","theory-everything","yellowjackets","blind-side","the-sandman","the-whale","quiet-place","the-conjuring","bly-manor","insidious"];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => {
    const paths = {
      play:'<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v1"/>',
      heart:'<path d="M20.8 8.7c0 4.3-8.8 10-8.8 10s-8.8-5.7-8.8-10a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
  };
  const catalogById = new Map(catalog.map(item=>[item.id,item]));
  const get = id => catalogById.get(id);
  const saved = id => favorites.includes(id);
  const genreSlug = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f'’‘ʼʻ`]/g,'').trim().toLowerCase().replace(/\s+/g,'-');
  const labels = {'qorqinchli':'Qo‘rqinchli'};
  const genreLabel = value => labels[genreSlug(value)] || String(value || '').trim();
  const itemGenres = item => [...new Set([item.genre,...(Array.isArray(item.genres)?item.genres:[])].filter(Boolean).map(genreLabel))];
  const allGenres = [...new Map(catalog.map(x=>genreLabel(x.genre)).filter(Boolean).map(g=>[genreSlug(g),g])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'uz'));
  // Katalog filtri faqat asosiy janrni hisobga oladi.
  const hasGenre = (item, slug) => genreSlug(item.genre)===slug;
  const rating = item => Number.isFinite(item.imdbRating) && item.imdbRating>=1 && item.imdbRating<=10 ? item.imdbRating.toFixed(1) : '';
  const meta = item => '<div class="meta">'+(rating(item)?'<span class="rating">★ '+rating(item)+'</span><span>•</span>':'')+'<span>'+item.year+'</span><span>•</span><span>'+esc(genreLabel(item.genre))+'</span>'+(item.age?'<span class="age">'+esc(item.age)+'</span>':'')+'</div>';
  function toast(message) {
    const el = document.querySelector('#toast');
    el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function toggleFavorite(id) {
    if (!get(id)) return;
    favorites = saved(id) ? favorites.filter(x => x !== id) : [...favorites,id];
    try { localStorage.setItem('filmuz-favorites', JSON.stringify(favorites)); } catch { toast('Saqlash imkoni cheklangan'); return; }
    toast(saved(id) ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olindi');
    if(page!=='watch') render();
    document.querySelectorAll('[data-fav]').forEach(b => {
      const isSaved = saved(b.dataset.fav);
      b.classList.toggle('saved',isSaved);
      b.setAttribute('aria-pressed',String(isSaved));
      if (b.classList.contains('card-favorite')) b.textContent = isSaved ? '♥' : '♡';
      else b.innerHTML = icon('heart') + (isSaved ? ' Saqlangan' : ' Sevimlilarga');
    });
  }
  function card(item) {
    return '<article class="card" data-watch="'+item.id+'"><button class="poster-button" data-play="'+item.id+'" aria-label="'+esc(item.title)+' ni tomosha qilish"><img loading="lazy" src="'+esc(item.poster)+'" alt="">'+(rating(item)?'<span class="card-badge">IMDb ★ '+rating(item)+'</span>':'<span class="card-badge" title="IMDb bahosi tekshirilmagan">IMDb —</span>')+'<span class="poster-play" aria-hidden="true">▶</span></button>'+
      '<button class="card-favorite '+(saved(item.id)?'saved':'')+'" data-fav="'+item.id+'" aria-label="Sevimlilarga qo‘shish yoki olish" aria-pressed="'+saved(item.id)+'">'+(saved(item.id)?'♥':'♡')+'</button>'+
      '<button class="card-title title-play" data-play="'+item.id+'">'+esc(item.title)+'</button><span class="card-meta">'+item.year+' · '+esc(genreLabel(item.genre))+'</span>'+'<span class="card-views">◉ '+views.count(item.id).toLocaleString('uz')+' ko‘rish</span>'+'</article>';
  }
  function section(title, items, link, target) {
    return '<section class="section"><div class="section-head"><h2>'+title+'</h2><a class="text-link" href="#'+esc(target)+'">'+link+' →</a></div><div class="cards">'+items.map(card).join('')+'</div></section>';
  }
  function heroContent(item) {
    return '<span class="eyebrow">Tavsiya etamiz</span><h1>'+esc(item.title)+'</h1>'+meta(item)+
      '<p>'+esc(item.description||'')+'</p><div class="actions"><button class="primary" data-play="'+item.id+'">'+icon('play')+' Tomosha qilish</button>'+
      '<button class="secondary" data-detail="'+item.id+'">'+icon('info')+' Batafsil</button></div>';
  }
  function heroControls() {
    const start=Math.min(Math.max(slide-2,0),Math.max(featured.length-5,0));
    const dots=Array.from({length:Math.min(5,featured.length)},(_,i)=>start+i);
    return '<button class="hero-control" data-hero-control="prev" aria-label="Oldingi asar">‹</button>'+
      dots.map(i=>'<button class="slide-dot '+(i===slide?'active':'')+'" data-slide="'+i+'" aria-label="'+esc(get(featured[i]).title)+'" aria-pressed="'+(i===slide)+'"></button>').join('')+
      '<button class="hero-control" data-hero-control="next" aria-label="Keyingi asar">›</button>'+
      '<span class="hero-count">'+(slide+1)+' / '+featured.length+'</span>'+
      '<button class="hero-control hero-pause" data-hero-control="pause" aria-label="'+(heroPaused?'Aylantirishni davom ettirish':'Aylantirishni to‘xtatish')+'">'+(heroPaused?'Davom':'Pauza')+'</button>';
  }
  function hero() {
    const item=get(featured[slide]);
    return '<section class="hero" aria-label="Tavsiyalar">'+
      '<div class="hero-art hero-layer is-visible" style="background-image:url('+esc(item.backdrop)+')"></div>'+
      '<div class="hero-art hero-layer" aria-hidden="true"></div>'+
      '<div class="hero-inner">'+heroContent(item)+'</div>'+
      '<div class="hero-bottom" role="group" aria-label="Tavsiyalarni boshqarish">'+heroControls()+'</div></section>';
  }
  const HERO_DELAY=4000;
  let heroTimer, heroRequest=0;
  const failedHeroSlides=new Set();
  let heroPaused=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  function scheduleHero() {
    clearTimeout(heroTimer);
    const hero=document.querySelector('.hero');
    if(page!=='home'||!hero||heroPaused||document.hidden||failedHeroSlides.size>=featured.length-1||
      (hero.contains(document.activeElement)&&document.activeElement?.matches(':focus-visible')))return;
    heroTimer=setTimeout(()=>goToSlide(slide+1),HERO_DELAY);
  }
  function goToSlide(index,manual=false) {
    if(page!=='home')return;
    const next=(index+featured.length)%featured.length;
    if(next===slide){scheduleHero();return;}
    if(failedHeroSlides.has(next)){
      if(failedHeroSlides.size<featured.length-1)goToSlide(next+1,manual);
      else scheduleHero();
      return;
    }
    const item=get(featured[next]),request=++heroRequest, image=new Image();
    clearTimeout(heroTimer);
    image.onload=()=>{
      if(request!==heroRequest||page!=='home')return;
      const hero=document.querySelector('.hero');if(!hero)return;
      const layers=[...hero.querySelectorAll('.hero-layer')];
      const current=layers.find(el=>el.classList.contains('is-visible')),target=layers.find(el=>el!==current);
      if(!current||!target)return;
      const focus=document.activeElement;
      const control=manual&&hero.contains(focus)?focus?.dataset?.heroControl:null;
      const dot=manual&&hero.contains(focus)&&focus?.dataset?.slide!==undefined;
      target.style.backgroundImage='url('+JSON.stringify(item.backdrop)+')';
      target.classList.add('is-visible');current.classList.remove('is-visible');
      slide=next;
      hero.querySelector('.hero-inner').innerHTML=heroContent(item);
      const controls=hero.querySelector('.hero-bottom');controls.innerHTML=heroControls();
      if(control)controls.querySelector('[data-hero-control="'+control+'"]')?.focus({preventScroll:true});
      else if(dot)controls.querySelector('[data-slide="'+slide+'"]')?.focus({preventScroll:true});
      preloadHero();scheduleHero();
    };
    image.onerror=()=>{if(request===heroRequest){failedHeroSlides.add(next);if(manual)scheduleHero();else goToSlide(next+1);}};
    image.src=item.backdrop;
  }
  function preloadHero() {
    for(const offset of [1,2]) {
      const img=new Image();img.src=get(featured[(slide+offset)%featured.length]).backdrop;
    }
  }
  function toggleHeroPause() {
    heroPaused=!heroPaused;
    const controls=document.querySelector('.hero-bottom');
    if(controls){controls.innerHTML=heroControls();controls.querySelector('[data-hero-control="pause"]')?.focus({preventScroll:true});}
    scheduleHero();
  }

  function recent(type='all') {
 const year=new Date().getFullYear();
 return catalog.filter(x=>(type==='all'||x.type===type)&&Number(x.year)>=year-2&&Number(x.year)<=year);
}
  function pageNumber(key,total) {
 const n=Number(pageParams.get(key));
 return Math.min(Math.max(1,Number.isSafeInteger(n)?n:1),Math.max(1,Math.ceil(total/PAGE_SIZE)));
}
  function pageSlice(items,key='p') {
 const n=pageNumber(key,items.length);
 return items.slice((n-1)*PAGE_SIZE,n*PAGE_SIZE);
}
  function pageHref(key,n) {
 const params=new URLSearchParams(pageParams);
 if(n===1)params.delete(key);else params.set(key,String(n));
 params.set('s',sort);params.set('d',String(direction));
 return '#'+routeBase+'?'+params.toString();
}
  function pager(total,key='p') {
 const count=Math.ceil(total/PAGE_SIZE), current=pageNumber(key,total);
 if(count<2)return '';
 const pages=new Set([1,count,current-1,current,current+1]);
 if(current<=3){pages.add(2);pages.add(3);}
 if(current>=count-2){pages.add(count-1);pages.add(count-2);}
 const nums=[...pages].filter(n=>n>=1&&n<=count).sort((a,b)=>a-b);
 const link=(n,label,aria)=>'<a class="page-link" href="'+esc(pageHref(key,n))+'" aria-label="'+aria+'">'+label+'</a>';
 let buttons=current>1?link(current-1,'‹','Oldingi sahifa'):'<span class="page-link disabled" aria-hidden="true">‹</span>';
 let last=0;
 for(const n of nums) {
   if(last&&n-last>1)buttons+='<span class="page-gap" aria-hidden="true">…</span>';
   buttons+=n===current?'<span class="page-link active" aria-current="page">'+n+'</span>':link(n,String(n),'Sahifa '+n);
   last=n;
 }
 buttons+=current<count?link(current+1,'›','Keyingi sahifa'):'<span class="page-link disabled" aria-hidden="true">›</span>';
 return '<nav class="pagination" aria-label="Sahifalar">'+buttons+'</nav>';
}
  function newPage() {
 const type=kind==='movie'?'movie':kind==='series'?'series':'all';
 const added=routeBase==='new/added';
 const items=sorted(added?catalog.filter(x=>x.addedBatch===14):recent(type));
 const tabs=[['new','Barchasi',kind==='all'&&!added],['new/movies','Kinolar',kind==='movie'],['new/series','Seriallar',kind==='series'],['new/added','Yangi qo‘shilgan',added]];
 return '<div class="content catalog-page"><div class="page-heading"><span class="eyebrow">Katalog</span>'+
    '<h1 class="page-title">'+(added?'Yangi qo‘shilganlar':'Yangi chiqqanlar')+'</h1><p>'+(added?'Katalogga oxirgi qo‘shilgan kino va seriallar.':'So‘nggi uch yil ichida chiqqan kino va seriallar.')+'</p></div>'+
   '<nav class="new-tabs" aria-label="Asar turi">'+tabs.map(([url,label,active])=>'<a class="'+(active?'active':'')+'" href="#'+url+'" '+(active?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'+
   '<div class="catalog-toolbar"><div><h2>Yangi asarlar</h2><span class="filter-count">'+items.length+' ta natija</span></div>'+sortControl(items)+'</div>'+
   (items.length?'<div class="cards">'+pageSlice(items).map(card).join('')+'</div>'+pager(items.length):'<p class="empty">Hozircha yangi asarlar yo‘q.</p>')+'</div>';
}
  function home() {
 const popular=type=>byMetric(catalog.filter(x=>x.type===type && rating(x)),'rating').slice(0,12);
 const viewed=type=>byMetric(catalog.filter(x=>x.type===type),'views').slice(0,12);
 const hasViews=type=>catalog.some(x=>x.type===type&&views.count(x.id)>0);
 return hero()+'<div class="content">'+
   section('Katalogga yangi qo‘shilganlar',byMetric(catalog.filter(x=>x.addedBatch===14),'year').slice(0,12),'Barchasi','new/added')+
   section('Yangi chiqqan kinolar',byMetric(recent('movie'),'year').slice(0,12),'Barchasi','new/movies')+
   section('Yangi chiqqan seriallar',byMetric(recent('series'),'year').slice(0,12),'Barchasi','new/series')+
   section('Yuqori IMDb reytingli kinolar',popular('movie'),'Barchasi','movies?s=rating')+
   section('Yuqori IMDb reytingli seriallar',popular('series'),'Barchasi','series?s=rating')+
   (hasViews('movie')?section('Eng ko‘p ko‘rilgan kinolar',viewed('movie'),'Barchasi','movies?s=views'):'')+
   (hasViews('series')?section('Eng ko‘p ko‘rilgan seriallar',viewed('series'),'Barchasi','series?s=views'):'')+
   section('Yana kinolar',catalog.filter(x=>x.type==='movie').slice(6,18),'Barchasi','movies')+
   section('Yana seriallar',catalog.filter(x=>x.type==='series').slice(6,18),'Barchasi','series')+'</div>';
}
  const views=window.FilmViews;
  function value(item,key) {
 return key==='views'?views.count(item.id):key==='rating'?(Number(rating(item))||0):(Number(item.year)||0);
}
  function byMetric(items,key,dir=-1) {
 return [...items].sort((a,b)=>{
   const av=value(a,key), bv=value(b,key);
   if(key==='rating' && (!av || !bv) && av!==bv) return av? -1:1;
   return dir*(av-bv) || a.title.localeCompare(b.title,'uz') || a.id.localeCompare(b.id);
 });
}
  function sorted(items) { return byMetric(items,sort,direction); }
  function sortControl(items=catalog) {
 const options=[['year','Sana','◷','Chiqqan yili'],['rating','IMDb reytingi','☆','IMDb reytingi'],['views','Ko‘rishlar','◉','Saytdagi ochilishlar']];
 const hasViews=items.some(x=>views.count(x.id)>0);
 const note=sort==='views'
   ? (hasViews?(views.mode==='local'?'Shu brauzerdagi ochilishlar bo‘yicha. Teng sonlarda nom bo‘yicha.':'Saytdagi ochilishlar bo‘yicha. Teng sonlarda nom bo‘yicha.'):'Hali ko‘rishlar qayd etilmagan. Hozir nom bo‘yicha tartiblangan.')
   : sort==='rating'?'Tekshirilgan IMDb baholari avval, bahosi tekshirilmaganlar oxirida.':'Chiqqan yil bo‘yicha tartiblangan.';
 return '<div class="sort-group"><nav class="sort-controls" aria-label="Saralash">'+options.map(([key,label,icon,hint])=>
   '<button type="button" class="sort-chip '+(sort===key?'active':'')+'" data-sort="'+key+'" aria-pressed="'+(sort===key)+'" title="'+hint+'">'+
   '<span aria-hidden="true">'+icon+'</span> '+label+(sort===key?' <span aria-hidden="true">'+(direction<0?'↓':'↑')+'</span>':'')+'</button>').join('')+'</nav>'+
   '<small class="sort-note">'+note+'</small></div>';
}
  function genreLinks(items=catalog,scope='') {
    return '<nav class="genre-links" aria-label="Janr tanlash">'+
      (scope?'<a class="genre-link '+(!genre?'active':'')+'" href="#'+scope+'" '+(!genre?'aria-current="page"':'')+'>Barchasi</a>':'')+
      allGenres.filter(([s])=>items.some(x=>hasGenre(x,s))).map(([s,label])=>
        '<a class="genre-link '+(scope&&genre===s?'active':'')+'" href="#'+(scope?scope+'/genre/':'genre/')+encodeURIComponent(s)+'" '+(scope&&genre===s?'aria-current="page"':'')+'>'+esc(label)+'</a>').join('')+'</nav>';
  }
  function listing() {
    const items=page==='favorites'?catalog.filter(x=>saved(x.id)):catalog.filter(x=>x.type===(page==='movies'?'movie':'series'));
    const filtered=genre?items.filter(x=>hasGenre(x,genre)):items;
    const title={movies:'Kinolar',series:'Seriallar',favorites:'Sevimlilar'}[page];
    const label=allGenres.find(([s])=>s===genre)?.[1];
    return '<div class="content catalog-page"><div class="page-heading"><span class="eyebrow">Katalog</span><h1 class="page-title">'+title+'</h1><p>'+items.length+' ta asar</p></div>'+
      (page==='favorites'?'':'<section class="genre-panel"><div class="genre-panel-head"><h2>Janrlar</h2><span>Asosiy janr bo‘yicha</span></div>'+genreLinks(items,page)+'</section>')+
      '<div class="catalog-toolbar"><div><h2>'+esc(label||'Barcha asarlar')+'</h2><span class="filter-count">'+filtered.length+' ta natija</span></div>'+sortControl(filtered)+'</div>'+
      (filtered.length?'<div class="cards">'+pageSlice(sorted(filtered)).map(card).join('')+'</div>'+pager(filtered.length):'<p class="empty">Hozircha hech narsa topilmadi.</p>')+'</div>';
  }
  function watchPage() {
    const item=get(watchId);
    if(!item) return '<div class="content"><h1>Asar topilmadi</h1><a class="text-link" href="#home">Bosh sahifa</a></div>';
    const series=item.type==='series';
    return '<div class="content watch-page"><a class="watch-back" href="#'+(series?'series':'movies')+'">← '+(series?'Seriallar':'Kinolar')+' katalogi</a>'+
      '<div class="watch-stage" id="watch-stage"></div>'+
      (series?'<div class="watch-episodes"><label>Fasl <input id="watch-season" type="number" min="1" max="'+(item.seasons||999)+'" value="'+watchSeason+'"></label>'+
        '<label>Qism <input id="watch-episode" type="number" min="1" max="'+(item.episodeCounts?.[watchSeason]||item.episodes||9999)+'" value="'+watchEpisode+'"></label></div>':'')+
      '<div class="watch-info"><img class="watch-poster" src="'+esc(item.poster)+'" alt=""><div><span class="eyebrow">'+(series?'Serial':'Kino')+'</span><h1>'+esc(item.title)+'</h1>'+meta(item)+
      (item.description?'<p>'+esc(item.description)+(item.descriptionLanguage==='en'?' <small>(inglizcha tavsif)</small>':'')+'</p>':'')+
      '<div class="actions"><button class="secondary" data-fav="'+item.id+'">'+icon('heart')+(saved(item.id)?' Saqlangan':' Sevimlilarga')+'</button>'+
      '<button class="secondary" data-detail="'+item.id+'">'+icon('info')+' Batafsil</button></div></div></div></div>';
  }
  function renderWatchStage() {
    const stage=document.querySelector('#watch-stage'), item=get(watchId);
    if(page!=='watch' || !stage || !item) return;
    const source=window.FilmPlayer.getSource(item,watchSeason,watchEpisode);
    const old=stage.querySelector('video');
    if(old) { old.pause(); old.removeAttribute('src'); old.load(); }
    stage.replaceChildren();
    if(source) {
      const video=document.createElement('video');
      video.controls=true; video.playsInline=true; video.src=source;
      stage.append(video); video.play().catch(()=>{});
      video.addEventListener('error',()=>{
        if(stage.contains(video)) stage.innerHTML='<div class="watch-message">Video ochilmadi. Fayl yo‘lini tekshiring. <button class="primary" data-open-player>Videoni ulash</button></div>';
      },{once:true});
      return;
    }
    const art=document.createElement('img'); art.src=item.backdrop; art.alt=''; art.className='watch-backdrop';
    stage.append(art);
    const message=document.createElement('div'); message.className='watch-message';
    message.innerHTML='<strong>To‘liq video hali ulanmagan</strong><span>Qurilmangizdagi videoni tanlab ulang.</span><button class="primary" data-open-player>'+icon('play')+' Videoni ulash</button>';
    stage.append(message);
  }
  function genresPage() {
    return '<div class="content"><div class="page-heading"><span class="eyebrow">Katalog</span><h1 class="page-title">Janrlar</h1><p>Har bir asar bitta asosiy janrda ko‘rsatiladi. Qo‘shimcha teglar tafsilotlarda mavjud.</p></div>'+
      '<div class="genre-grid">'+allGenres.map(([s,label])=>{
        const matches=catalog.filter(x=>hasGenre(x,s));
        return '<a class="genre-tile" href="#genre/'+encodeURIComponent(s)+'"><strong>'+esc(label)+'</strong><span>'+matches.filter(x=>x.type==='movie').length+' ta kino · '+matches.filter(x=>x.type==='series').length+' ta serial</span></a>';
      }).join('')+'</div></div>';
  }
  function genrePage() {
    const label=allGenres.find(([s])=>s===genre)?.[1];
    if(!label) return '<div class="content"><h1>Janr topilmadi</h1><a class="text-link" href="#genres">Barcha janrlar →</a></div>';
    const matches=catalog.filter(x=>hasGenre(x,genre));
    const movies=sorted(matches.filter(x=>x.type==='movie'));
    const series=sorted(matches.filter(x=>x.type==='series'));
    const group=(name,items,key)=>'<section class="section"><div class="section-head"><h2>'+name+' ('+items.length+')</h2></div>'+
      (items.length?'<div class="cards">'+pageSlice(items,key).map(card).join('')+'</div>'+pager(items.length,key):'<p class="empty">Bu janrda hozircha asar yo‘q.</p>')+'</section>';
    return '<div class="content"><div class="page-heading"><a class="text-link" href="#genres">← Barcha janrlar</a><h1 class="page-title">'+esc(label)+'</h1><p>'+movies.length+' ta kino · '+series.length+' ta serial</p></div>'+
      '<div class="catalog-filters">'+sortControl(matches)+'</div>'+
      (kind==='series'?'':group('Kinolar',movies,'mp'))+(kind==='movie'?'':group('Seriallar',series,'sp'))+'</div>';
  }
  function render() {
    app.innerHTML = page==='home' ? home() : page==='genres' ? genresPage() : page==='genre' ? genrePage() : page==='new' ? newPage() : page==='watch' ? watchPage() : listing();
    scheduleHero();
    if(page==='home') preloadHero();
    if(page==='watch') {
      renderWatchStage();
      const id=watchId;
      window.FilmPlayer.ready.then(()=>{if(page==='watch' && watchId===id && window.FilmPlayer.getSource(get(id),watchSeason,watchEpisode) && !document.querySelector('#watch-stage video')) renderWatchStage();});
    }
    document.querySelectorAll('[data-nav]').forEach(a => {
      const active=a.dataset.nav===page || (page==='new' && a.dataset.nav==='new') || (page==='genre' && a.dataset.nav==='genres') ||
        (page==='watch' && a.dataset.nav===(get(watchId)?.type==='series'?'series':'movies'));
      a.classList.toggle('active',active);
      if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    });
  }
  function route() {
 const [base,query='']=location.hash.slice(1).split('?');
 const next=base||'home';
 routeBase=next;pageParams=new URLSearchParams(query);
 genre='';kind='all';
 if(next.startsWith('watch/')) {
   page='watch';
   try {watchId=decodeURIComponent(next.slice(6));} catch {watchId='';}
   watchSeason=1;watchEpisode=1;
 } else if(/^(movies|series)\/genre\//.test(next)) {
   const [scope,,slug]=next.split('/');page=scope;
   try {genre=decodeURIComponent(slug||'');} catch {genre='';}
 } else if(next.startsWith('genre/')) {
   page='genre';try {genre=decodeURIComponent(next.slice(6));} catch {genre='';}
 } else if(['new','new/movies','new/series','new/added'].includes(next)) {
   page='new';kind=next==='new/movies'?'movie':next==='new/series'?'series':'all';
 } else {
   page=['home','movies','series','favorites','genres'].includes(next)?next:'home';
 }
 const requested=pageParams.get('s');
 sort=['views','rating','year'].includes(requested)?requested:(page==='new'?'year':'views');
 direction=pageParams.get('d')==='1'?1:-1;
 render();
 if(page==='watch' && get(watchId)) views.record(watchId);
 window.scrollTo(0,0);
}
  function results() {
    const q = document.querySelector('#search-input').value.trim().toLocaleLowerCase();
    const items = q ? catalog.filter(x=>(x.title+' '+itemGenres(x).join(' ')).toLocaleLowerCase().includes(q)) : catalog.slice(0,5);
    document.querySelector('#search-results').innerHTML = items.length ? items.slice(0,60).map(x=>
      '<button class="result" data-play="'+x.id+'"><img src="'+esc(x.poster)+'" alt=""><span><strong>'+esc(x.title)+'</strong><small>'+x.year+' · '+(x.type==='movie'?'Kino':'Serial')+'</small></span></button>').join('')+(items.length>60?'<p class="empty">Birinchi 60 ta natija. Qidiruvni aniqlashtiring.</p>':'') : '<p class="empty">Hech narsa topilmadi.</p>';
  }
  function openDetail(id, play=false) {
    const item = get(id); if (!item) return;
    if (search.open) search.close();
    document.querySelector('#detail-content').innerHTML =
      '<div class="detail-art" style="background-image:url('+esc(item.backdrop)+')"><button class="icon-button" data-close="detail-dialog" aria-label="Yopish">×</button></div>'+
      '<div class="detail-copy"><h2>'+esc(item.title)+'</h2>'+meta(item)+(item.description?'<p>'+esc(item.description)+(item.descriptionLanguage==='en'?' <small>(inglizcha tavsif)</small>':'')+'</p>':'')+
      '<p>Janrlar: '+itemGenres(item).map(esc).join(' · ')+'</p>'+
      (item.type==='series' && item.seasons?'<p>'+item.seasons+' fasl mavjud</p>':'')+
      '<p><a class="text-link" href="'+esc(item.source)+'" target="_blank" rel="noopener noreferrer">IMDb sahifasi ↗</a></p>'+
      '<div class="actions"><button class="primary" data-play="'+id+'">'+icon('play')+' Tomosha qilish</button><button class="secondary" data-fav="'+id+'">'+icon('heart')+(saved(id)?' Saqlangan':' Sevimlilarga')+'</button></div><div id="player-slot"></div></div>';
    if (!detail.open) detail.showModal();
    if (play) window.FilmPlayer.open(item);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if(!b) {
      const card=e.target.closest('[data-watch]');
      if(card) location.hash='watch/'+encodeURIComponent(card.dataset.watch);
      return;
    }
    if (b.id==='open-search') { document.querySelector('#search-input').value=''; results(); search.showModal(); document.querySelector('#search-input').focus(); }
    else if (b.dataset.sort) {
      if(sort===b.dataset.sort) direction*=-1; else { sort=b.dataset.sort; direction=-1; }
      ['p','mp','sp'].forEach(k=>pageParams.delete(k));
      pageParams.set('s',sort);pageParams.set('d',String(direction));
      history.replaceState(null,'','#'+routeBase+'?'+pageParams.toString());render();
      document.querySelector('[data-sort="'+sort+'"]')?.focus();
    }
    else if (b.dataset.close) document.getElementById(b.dataset.close).close();
    else if (b.dataset.slide!==undefined) goToSlide(Number(b.dataset.slide),true);
    else if (b.dataset.heroControl==='prev') goToSlide(slide-1,true);
    else if (b.dataset.heroControl==='next') goToSlide(slide+1,true);
    else if (b.dataset.heroControl==='pause') toggleHeroPause();
    else if (b.dataset.fav) toggleFavorite(b.dataset.fav);
    else if (b.dataset.detail) openDetail(b.dataset.detail);
    else if (b.dataset.play) {
      if (search.open) search.close();
      if (detail.open) detail.close();
      location.hash='watch/'+encodeURIComponent(b.dataset.play);
    }
    else if(b.hasAttribute('data-open-player')) {
      document.querySelector('#watch-stage video')?.pause();
      window.FilmPlayer.open(get(watchId),watchSeason,watchEpisode);
    }
  });
  document.addEventListener('input', e => { if(e.target.id==='search-input') results(); });
  document.addEventListener('change', e => {
    if(page==='watch' && (e.target.id==='watch-season' || e.target.id==='watch-episode')) {
      const n=Math.min(Number(e.target.max)||9999,Math.max(1,Math.floor(Number(e.target.value)||1)));
      e.target.value=String(n);
      if(e.target.id==='watch-season') { watchSeason=n; watchEpisode=1; render(); }
      else { watchEpisode=n; renderWatchStage(); }
    }
  });
  window.addEventListener('filmvideochange',()=>{if(page==='watch') renderWatchStage();});
  [search,detail].forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
  document.addEventListener('error',e=>{
    const img=e.target;
    if(img?.tagName==='IMG' && !img.dataset.fallback) { img.dataset.fallback='1'; img.src='assets/poster-placeholder.svg'; }
  },true);
  window.addEventListener('filmviewschange',()=>{ if(page!=='watch') render(); });
  views.ready.then(()=>{ if(page!=='watch') render(); });
  document.addEventListener('visibilitychange',scheduleHero);
  document.addEventListener('focusin',scheduleHero);
  document.addEventListener('focusout',()=>setTimeout(scheduleHero,0));
  window.addEventListener('hashchange',route); route();
})();
