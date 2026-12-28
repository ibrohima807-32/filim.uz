(() => {
  const trigger=document.querySelector('#account-trigger');
  const dialog=document.createElement('dialog');
  dialog.className='account-dialog';
  document.body.append(dialog);
  let user=null, mode='login';
  function update() {
    trigger.textContent=user?user.name:'Kirish';
    trigger.title=user?'Akkaunt':'Kirish yoki ro‘yxatdan o‘tish';
  }
  function view() {
    if(user) {
      dialog.innerHTML='<div class="account-head"><h2>Akkaunt</h2><button class="account-close" aria-label="Yopish">×</button></div><p class="account-name"></p><p class="account-email"></p><button class="account-submit" id="logout">Chiqish</button><p class="account-error" role="alert"></p>';
      dialog.querySelector('.account-name').textContent=user.name;
      dialog.querySelector('.account-email').textContent=user.email;
    } else {
      const register=mode==='register';
      dialog.innerHTML='<div class="account-head"><h2>'+(register?'Ro‘yxatdan o‘tish':'Akkauntga kirish')+'</h2><button class="account-close" aria-label="Yopish">×</button></div>'+
        '<form class="account-form">'+(register?'<label>Ism<input name="name" autocomplete="name" minlength="2" maxlength="40" required></label>':'')+
        '<label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>'+
        '<label>Parol<input name="password" type="password" autocomplete="'+(register?'new-password':'current-password')+'" minlength="8" maxlength="128" required></label>'+
        '<p class="account-error" role="alert"></p><button class="account-submit" type="submit">'+(register?'Akkaunt yaratish':'Kirish')+'</button></form>'+
        '<button class="account-switch" type="button">'+(register?'Akkauntingiz bormi? Kirish':'Akkauntingiz yo‘qmi? Ro‘yxatdan o‘ting')+'</button>'+
        (location.protocol==='file:'?'<p class="account-hint">Akkaunt uchun start.bat orqali saytni oching.</p>':'');
    }
  }
  async function request(url,data) {
    if(location.protocol==='file:') throw Error('Akkaunt uchun start.bat orqali saytni oching.');
    const response=await fetch(url,data===undefined?{credentials:'same-origin'}:{
      method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    });
    const result=await response.json();
    if(!response.ok) throw Error(result.error || 'So‘rov bajarilmadi');
    return result;
  }
  trigger.addEventListener('click',()=>{mode='login';view();dialog.showModal();});
  dialog.addEventListener('click',async e=>{
    if(e.target===dialog || e.target.closest('.account-close')) { dialog.close(); return; }
    if(e.target.closest('.account-switch')) { mode=mode==='login'?'register':'login';view();return; }
    if(e.target.closest('#logout')) {
      try { await request('/api/logout',{});user=null;update();dialog.close(); }
      catch(err) { dialog.querySelector('.account-error').textContent=err.message; }
    }
  });
  dialog.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.target, button=form.querySelector('button[type=submit]'), error=form.querySelector('.account-error');
    const data=Object.fromEntries(new FormData(form));
    button.disabled=true;error.textContent='';
    try {
      const result=await request('/api/'+mode,data);
      user=result.user;update();form.reset();dialog.close();
    } catch(err) { error.textContent=err.message || 'Serverga ulanib bo‘lmadi'; }
    finally { button.disabled=false; }
  });
  if(location.protocol!=='file:') request('/api/session').then(r=>{user=r.user;update();}).catch(()=>{});
  update();
})();
