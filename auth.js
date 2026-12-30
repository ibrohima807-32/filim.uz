(() => {
  const trigger=document.querySelector('#account-trigger');
  const dialog=document.createElement('dialog');
  dialog.className='account-dialog';
  dialog.setAttribute('aria-labelledby','account-title');
  document.body.append(dialog);
  let user=null, mode='login';
  const close='<button type="button" class="account-close" aria-label="Yopish">×</button>';
  const mark='<div class="account-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M10 6 26 16 10 26Z" fill="currentColor"/></svg></div>';
  function update() {
    trigger.textContent=user?user.name:'Kirish';
    trigger.title=user?'Akkaunt':'Kirish yoki ro‘yxatdan o‘tish';
  }
  function view() {
    if(user) {
      dialog.innerHTML=close+'<div class="account-heading">'+mark+'<h2 id="account-title">Profilingiz</h2><p>Film.uz akkauntingiz</p></div>'+
        '<div class="account-profile"><strong class="account-name"></strong><span class="account-email"></span></div>'+
        '<button class="account-submit" id="logout">Chiqish</button><p class="account-error" role="alert"></p>';
      dialog.querySelector('.account-name').textContent=user.name;
      dialog.querySelector('.account-email').textContent=user.email;
      return;
    }
    const register=mode==='register';
    dialog.innerHTML=close+'<div class="account-heading">'+mark+'<span class="account-kicker">FILM.UZ PROFILI</span>'+
      '<h2 id="account-title">'+(register?'Akkaunt yaratish':'Tizimga kirish')+'</h2>'+
      '<p>'+(register?'Kino va seriallaringizni bir joyda saqlang.':'Profilingizga kirib, tomosha qilishni davom ettiring.')+'</p></div>'+
      '<form class="account-form">'+(register?'<label>Ismingiz<input name="name" autocomplete="name" minlength="2" maxlength="40" required></label>':'')+
      '<label>Email manzil<input name="email" type="email" autocomplete="email" maxlength="254" placeholder="email@example.com" required></label>'+
      '<label>Parol<span class="password-field"><input name="password" type="password" autocomplete="'+(register?'new-password':'current-password')+'" minlength="8" maxlength="128" required>'+
      '<button type="button" class="password-toggle" aria-pressed="false">Ko‘rsatish</button></span></label>'+
      (register?'':'<label class="remember-choice"><input name="remember" type="checkbox"> Meni eslab qolish</label>')+
      '<p class="account-error" role="alert"></p><button class="account-submit" type="submit">'+(register?'Ro‘yxatdan o‘tish':'Kirish')+'</button></form>'+
      '<div class="account-switch-line"><span>'+(register?'Akkauntingiz bormi?':'Akkauntingiz yo‘qmi?')+'</span> '+
      '<button class="account-switch" type="button">'+(register?'Kirish':'Ro‘yxatdan o‘tish')+'</button></div>'+
      (location.protocol==='file:'?'<p class="account-hint">Akkaunt uchun sayt serverini ishga tushiring.</p>':'');
  }
  async function request(url,data) {
    if(location.protocol==='file:') throw Error('Akkaunt uchun sayt serverini ishga tushiring.');
    const response=await fetch(url,data===undefined?{credentials:'same-origin'}:{
      method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    });
    const result=await response.json();
    if(!response.ok) throw Error(result.error || 'So‘rov bajarilmadi');
    return result;
  }
  function focusField() { dialog.querySelector('input')?.focus(); }
  trigger.addEventListener('click',()=>{mode='login';view();dialog.showModal();if(!user) focusField();});
  dialog.addEventListener('click',async e=>{
    if(e.target===dialog || e.target.closest('.account-close')) { dialog.close();return; }
    if(e.target.closest('.account-switch')) { mode=mode==='login'?'register':'login';view();focusField();return; }
    const toggle=e.target.closest('.password-toggle');
    if(toggle) {
      const input=dialog.querySelector('[name=password]'), show=input.type==='password';
      input.type=show?'text':'password';toggle.textContent=show?'Yashirish':'Ko‘rsatish';toggle.setAttribute('aria-pressed',String(show));return;
    }
    if(e.target.closest('#logout')) {
      try { await request('/api/logout',{});user=null;update();dialog.close(); }
      catch(err) { dialog.querySelector('.account-error').textContent=err.message; }
    }
  });
  dialog.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.target, button=form.querySelector('button[type=submit]'), error=form.querySelector('.account-error');
    const data=Object.fromEntries(new FormData(form));data.remember=form.querySelector('[name=remember]')?.checked||false;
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
