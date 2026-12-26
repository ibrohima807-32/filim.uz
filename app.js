(() => {
  const catalog = window.CATALOG;
  const app = document.querySelector('#app');
  const search = document.querySelector('#search-dialog');
  const detail = document.querySelector('#detail-dialog');
  let favorites = [];
  try { favorites = JSON.parse(localStorage.getItem('filmuz-favorites') || '[]'); } catch {}
  if (!Array.isArray(favorites)) favorites = [];
  let page = 'home', genre = 'Barchasi', sort = 'default', slide = 0, objectUrl = null, toastTimer;
  const featured = ['dune-part-two','the-batman','interstellar'];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => {
    const paths = {
      play:'<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v1"/>',
      heart:'<path d="M20.8 8.7c0 4.3-8.8 10-8.8 10s-8.8-5.7-8.8-10a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
  };
  const get = id => catalog.find(item => item.id === id);
  const saved = id => favorites.includes(id);
  const itemGenres = item => Array.isArray(item.genres) && item.genres.length ? item.genres : [item.genre];
  const hasGenre = (item, name) => name==='Barchasi' || itemGenres(item).includes(name);
  const meta = item => '<div class="meta"><span class="rating">★ '+item.rating.toFixed(1)+'</span><span>•</span><span>'+item.year+'</span><span>•</span><span>'+esc(item.genre)+'</span>'+(item.age?'<span class="age">'+esc(item.age)+'</span>':'')+'</div>';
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
    render();
    document.querySelectorAll('[data-fav]').forEach(b => {
      const isSaved = saved(b.dataset.fav);
      b.classList.toggle('saved',isSaved);
      b.setAttribute('aria-pressed',String(isSaved));
      if (b.classList.contains('card-favorite')) b.textContent = isSaved ? '♥' : '♡';
      else b.innerHTML = icon('heart') + (isSaved ? ' Saqlangan' : ' Sevimlilarga');
    });
  }
  function card(item) {
    return '<article class="card"><button class="poster-button" data-detail="'+item.id+'" aria-label="'+esc(item.title)+' haqida"><img loading="lazy" src="'+esc(item.poster)+'" alt=""><span class="card-badge">★ '+item.rating.toFixed(1)+'</span></button>'+
      '<button class="card-favorite '+(saved(item.id)?'saved':'')+'" data-fav="'+item.id+'" aria-label="Sevimlilarga qo‘shish yoki olish" aria-pressed="'+saved(item.id)+'">'+(saved(item.id)?'♥':'♡')+'</button>'+
      '<span class="card-title">'+esc(item.title)+'</span><span class="card-meta">'+item.year+' · '+esc(item.genre)+'</span></article>';
  }
  function section(title, items, link, target) {
    return '<section class="section"><div class="section-head"><h2>'+title+'</h2><a class="text-link" href="#'+target+'">'+link+' →</a></div><div class="cards">'+items.map(card).join('')+'</div></section>';
  }
  function hero() {
    const item = get(featured[slide]) || catalog[0];
    const art = item.backdrop;
    return '<section class="hero"><div class="hero-art" style="background-image:url('+esc(art)+')"></div><div class="hero-inner">'+
      '<span class="eyebrow">Tavsiya etamiz</span><h1>'+esc(item.title)+'</h1>'+meta(item)+'<p>'+esc(item.description)+'</p>'+
      '<div class="actions"><button class="primary" data-play="'+item.id+'">'+icon('play')+' Tomosha qilish</button><button class="secondary" data-detail="'+item.id+'">'+icon('info')+' Batafsil</button></div></div>'+
      '<div class="hero-bottom" aria-label="Tavsiyalar">'+featured.map((id,i)=>'<button class="slide-dot '+(i===slide?'active':'')+'" data-slide="'+i+'" aria-label="'+esc(get(id).title)+'" aria-pressed="'+(i===slide)+'"></button>').join('')+'</div></section>';
  }
  function home() {
    return hero()+'<div class="content">'+
      section('Mashhur kinolar',catalog.filter(x=>x.type==='movie').slice(0,6),'Barchasi','movies')+
      section('Mashhur seriallar',catalog.filter(x=>x.type==='series').slice(0,6),'Barchasi','series')+
      section('Yana kinolar',catalog.filter(x=>x.type==='movie').slice(6,18),'Barchasi','movies')+
      section('Yana seriallar',catalog.filter(x=>x.type==='series').slice(6,18),'Barchasi','series')+
      section('Yangi qo‘shilgan kinolar',catalog.filter(x=>x.type==='movie' && x.batch===3).slice(0,12),'Barchasi','movies')+
      section('Yangi qo‘shilgan seriallar',catalog.filter(x=>x.type==='series' && x.batch===3).slice(0,12),'Barchasi','series')+'</div>';
  }
  function listing() {
    const items = page === 'favorites' ? catalog.filter(x=>saved(x.id)) : catalog.filter(x=>x.type === (page==='movies'?'movie':'series'));
    const genres = ['Barchasi',...new Set(items.flatMap(itemGenres))];
    genres.splice(1,genres.length-1,...genres.slice(1).sort((a,b)=>a.localeCompare(b,'uz')));
    if (!genres.includes(genre)) genre='Barchasi';
    const filtered = items.filter(x=>hasGenre(x,genre));
    if (sort==='rating') filtered.sort((a,b)=>b.rating-a.rating);
    if (sort==='year') filtered.sort((a,b)=>b.year-a.year);
    if (sort==='name') filtered.sort((a,b)=>a.title.localeCompare(b.title,'uz'));
    const title = {movies:'Kinolar',series:'Seriallar',favorites:'Sevimlilar'}[page];
    const subtitle = {movies:'Kino katalogini janr bo‘yicha tanlang.',series:'Seriallar va ularning fasllarini ko‘ring.',favorites:'Siz saqlagan kino va seriallar.'}[page];
    return '<div class="content"><div class="page-heading"><span class="eyebrow">Katalog</span><h1 class="page-title">'+title+'</h1><p>'+subtitle+' · '+items.length+' ta</p></div>'+
      '<div class="catalog-filters"><label for="genre-select">Janr bo‘yicha<select id="genre-select">'+genres.map(g=>'<option value="'+esc(g)+'" '+(genre===g?'selected':'')+'>'+esc(g)+' ('+(g==='Barchasi'?items.length:items.filter(x=>hasGenre(x,g)).length)+')</option>').join('')+'</select></label>'+
      '<label for="sort">Saralash<select id="sort"><option value="default">Standart</option><option value="rating">Reyting bo‘yicha</option><option value="year">Yil bo‘yicha</option><option value="name">Nom bo‘yicha</option></select></label><span class="filter-count">'+filtered.length+' ta natija</span></div>'+
      (filtered.length?'<div class="cards">'+filtered.map(card).join('')+'</div>':'<p class="empty">Hozircha hech narsa topilmadi.</p>')+'</div>';
  }
  function render() {
    app.innerHTML = page==='home' ? home() : listing();
    document.querySelectorAll('[data-nav]').forEach(a => {
      a.classList.toggle('active',a.dataset.nav===page);
      if (a.dataset.nav===page) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    });
    const select = document.querySelector('#sort'); if (select) select.value = sort;
  }
  function route() {
    const next = location.hash.slice(1);
    page = ['home','movies','series','favorites'].includes(next) ? next : 'home';
    genre='Barchasi'; sort='default'; render(); window.scrollTo(0,0);
  }
  function results() {
    const q = document.querySelector('#search-input').value.trim().toLocaleLowerCase();
    const items = q ? catalog.filter(x=>(x.title+' '+itemGenres(x).join(' ')).toLocaleLowerCase().includes(q)) : catalog.slice(0,5);
    document.querySelector('#search-results').innerHTML = items.length ? items.map(x=>
      '<button class="result" data-detail="'+x.id+'"><img src="'+esc(x.poster)+'" alt=""><span><strong>'+esc(x.title)+'</strong><small>'+x.year+' · '+(x.type==='movie'?'Kino':'Serial')+'</small></span></button>').join('') : '<p class="empty">Hech narsa topilmadi.</p>';
  }
  function openDetail(id, play=false) {
    const item = get(id); if (!item) return;
    if (search.open) search.close();
    cleanPlayer();
    document.querySelector('#detail-content').innerHTML =
      '<div class="detail-art" style="background-image:url('+esc(item.backdrop)+')"><button class="icon-button" data-close="detail-dialog" aria-label="Yopish">×</button></div>'+
      '<div class="detail-copy"><h2>'+esc(item.title)+'</h2>'+meta(item)+'<p>'+esc(item.description)+'</p>'+
      (item.type==='series'?'<p>'+item.seasons+' fasl mavjud</p>':'')+
      '<p><a class="text-link" href="'+esc(item.source)+'" target="_blank" rel="noopener noreferrer">IMDb sahifasi ↗</a></p>'+
      '<div class="actions"><button class="primary" data-play="'+id+'">'+icon('play')+' Tomosha qilish</button><button class="secondary" data-fav="'+id+'">'+icon('heart')+(saved(id)?' Saqlangan':' Sevimlilarga')+'</button></div><div id="player-slot"></div></div>';
    if (!detail.open) detail.showModal();
    if (play) showPlayer(item);
  }
  function cleanPlayer() {
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl=null; }
  }
  function showPlayer(item) {
    cleanPlayer();
    const slot = document.querySelector('#player-slot');
    if (!slot) return;
    let episode = '';
    if (item.type==='series') {
      episode = '<div class="filters"><label>Fasl <select id="season">'+Array.from({length:item.seasons},(_,i)=>'<option>'+(i+1)+'</option>').join('')+'</select></label><label>Qism <select id="episode">'+Array.from({length:item.episodes},(_,i)=>'<option>'+(i+1)+'</option>').join('')+'</select></label></div>';
    }
    slot.innerHTML = '<div class="player-area">'+episode+'<label for="video-file">Demo rejimi: qurilmangizdan video fayl tanlang.</label><input id="video-file" type="file" accept="video/*"><video controls playsinline hidden></video></div>';
    slot.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id==='open-search') { document.querySelector('#search-input').value=''; results(); search.showModal(); document.querySelector('#search-input').focus(); }
    else if (b.dataset.close) document.getElementById(b.dataset.close).close();
    else if (b.dataset.slide!==undefined) { slide=Number(b.dataset.slide); render(); }
    else if (b.dataset.genre) { genre=b.dataset.genre; render(); }
    else if (b.dataset.fav) toggleFavorite(b.dataset.fav);
    else if (b.dataset.detail) openDetail(b.dataset.detail);
    else if (b.dataset.play) {
      if (detail.open) showPlayer(get(b.dataset.play)); else openDetail(b.dataset.play,true);
    }
  });
  document.addEventListener('input', e => { if(e.target.id==='search-input') results(); });
  document.addEventListener('change', e => {
    if (e.target.id==='sort') { sort=e.target.value; render(); }
    if (e.target.id==='genre-select') { genre=e.target.value; render(); }
    if (e.target.id==='video-file' && e.target.files[0]) {
      cleanPlayer(); objectUrl=URL.createObjectURL(e.target.files[0]);
      const video=document.querySelector('.player-area video'); video.src=objectUrl; video.hidden=false;
    }
  });
  detail.addEventListener('close',cleanPlayer);
  [search,detail].forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
  window.addEventListener('hashchange',route); route();
})();
