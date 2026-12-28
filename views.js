(() => {
  const storageKey='filmuz-local-views-v1';
  let counts=Object.create(null), localSeen={}, mode='local';
  function loadLocal() {
    try {
      const data=JSON.parse(localStorage.getItem(storageKey)||'{}');
      counts=data.counts||Object.create(null); localSeen=data.seen||{};
    } catch {}
  }
  const ready=(async()=>{
    try {
      if(!['http:','https:'].includes(location.protocol)) throw Error('Static page');
      const res=await fetch('/api/views',{cache:'no-store'});
      if(!res.ok) throw Error('Unavailable');
      const data=await res.json();
      if(!data.counts || typeof data.counts!=='object') throw Error('Invalid response');
      counts=data.counts; mode='server';
    } catch { loadLocal(); }
  })();
  function count(id) {
    const n=counts[id]; return Number.isSafeInteger(n)&&n>0?n:0;
  }
  async function record(id) {
    await ready;
    if(mode==='server') {
      try {
        const res=await fetch('/api/views',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
        if(!res.ok) return;
        const data=await res.json();
        if(Number.isSafeInteger(data.count)&&data.count>count(id)) {
          counts[id]=data.count; window.dispatchEvent(new Event('filmviewschange'));
        }
      } catch {}
      return;
    }
    const day=new Date().toISOString().slice(0,10);
    if(localSeen[id]===day) return;
    localSeen[id]=day; counts[id]=count(id)+1;
    try { localStorage.setItem(storageKey,JSON.stringify({counts,seen:localSeen})); } catch {}
    window.dispatchEvent(new Event('filmviewschange'));
  }
  window.FilmViews={ready,count,record,get mode(){return mode;}};
})();
