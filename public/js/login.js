(() => {
  const $ = (i) => document.getElementById(i);
  const params = new URLSearchParams(location.search);
  const rawNext = params.get('next');
  const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/index.html'; // same-site paths only
  if (CB.token()) return location.replace(next);

  // poster collage in the background
  const demo = [['Neon Mumbai', 'sci-fi'], ['Dhoom Nagar', 'action'], ['Chai & Chaos', 'comedy'], ['The Last Monsoon', 'drama'], ['Starlight Express', 'animation'], ['Midnight Bazaar', 'horror'], ['Kabir\'s Road', 'romance'], ['Royal Heist', 'thriller'], ['Orbit 9', 'sci-fi'], ['Monsoon Melody', 'music'], ['Pind Da Munda', 'comedy'], ['Neon Nights', 'thriller']];
  $('collage').innerHTML = [0, 1, 2, 3].map((c) => `<div>${demo.filter((_, i) => i % 4 === c).map(([t, g]) => `<img style="margin-bottom:18px" alt="" src="${CB.artURI({ title: t, genres: [g], languages: ['Hindi'], certificate: 'UA' })}">`).join('')}</div>`).join('');

  fetch('/api/auth/github-enabled').then((r) => r.json()).then((d) => d.enabled && $('ghBox').classList.remove('hidden')).catch(() => {});
  if (params.get('error')) $('err').textContent = 'GitHub sign-in failed. Please try again.';

  let signup = false;
  function mode(up) {
    signup = up; $('tIn').classList.toggle('on', !up); $('tUp').classList.toggle('on', up);
    $('nameBox').classList.toggle('hidden', !up);
    $('h').textContent = up ? 'Create your account' : 'Welcome back';
    $('p').textContent = up ? 'It takes ten seconds.' : 'Sign in to book tickets.';
    $('go').textContent = up ? 'Create account' : 'Sign in'; $('err').textContent = '';
  }
  $('tIn').onclick = () => mode(false); $('tUp').onclick = () => mode(true);

  async function submit() {
    $('err').textContent = '';
    try {
      const body = { email: $('email').value, password: $('pw').value };
      if (signup) { body.name = $('name').value; body.city = CB.city(); }
      const d = await CB.api('/auth/' + (signup ? 'register' : 'login'), 'POST', body);
      localStorage.setItem(CB.TOKEN, d.token);
      location.href = next;
    } catch (e) { $('err').textContent = e.message; }
  }
  $('go').onclick = submit;
  document.addEventListener('keydown', (e) => e.key === 'Enter' && submit());
})();
