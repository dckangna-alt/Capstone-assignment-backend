(async () => {
  const user = await CB.init({ auth: 'required' });
  const $ = (i) => document.getElementById(i);
  $('pEmail').value = user.email; $('pName').value = user.name;
  $('pCity').innerHTML = CB.CITIES.map((c) => `<option ${c === (localStorage.getItem('cb_city') || user.city) ? 'selected' : ''}>${c}</option>`).join('');
  $('pSave').onclick = async () => {
    try {
      const body = { name: $('pName').value, city: $('pCity').value };
      if ($('pPw').value) body.password = $('pPw').value;
      await CB.api('/auth/me', 'PUT', body);
      localStorage.setItem('cb_city', body.city);
      CB.toast('Profile updated'); setTimeout(() => location.reload(), 700);
    } catch (e) { CB.toast(e.message, 'error'); }
  };
})();
