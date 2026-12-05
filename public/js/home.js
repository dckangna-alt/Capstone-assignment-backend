(async () => {
  await CB.init();
  const [{ data: now }, { data: soon }] = await Promise.all([CB.api('/movies?status=now_showing'), CB.api('/movies?status=coming_soon')]);
  CB.remember(now); CB.remember(soon);

  // ----- hero carousel -----
  const feat = now.filter((m) => m.featured);
  const slides = (feat.length ? feat : now).slice(0, 5);
  const hero = document.getElementById('hero');
  hero.innerHTML = slides.map((m, i) => `
    <div class="slide ${i === 0 ? 'on' : ''}">
      <div class="bg" data-i="${i}"></div><div class="shade"></div>
      <div class="wrap in">
        <div class="txt">
          <span class="pill-tag">NOW SHOWING</span><h1>${CB.esc(m.title)}</h1>
          <div class="meta">&#9733; ${m.rating.toFixed(1)}/10 &nbsp;|&nbsp; ${CB.dur(m.durationMins)} &nbsp;|&nbsp; ${m.genres.map((g) => CB.cap(g)).join(', ')} &nbsp;|&nbsp; ${CB.esc(m.certificate)}</div>
          <p class="muted" style="margin:-8px 0 24px;max-width:46ch">${CB.esc(m.description)}</p>
          <a class="btn btn-red" href="/shows.html?movie=${m._id}">Book tickets</a> <a class="btn" href="/movie.html?id=${m._id}">View details</a>
        </div>
        ${CB.posterImg(m, 'poster-big')}
      </div>
    </div>`).join('') + `<div class="dots">${slides.map((_, i) => `<button aria-label="Slide ${i + 1}" class="${i === 0 ? 'on' : ''}"></button>`).join('')}</div>`;
  hero.querySelectorAll('.bg').forEach((el) => (el.style.backgroundImage = `url("${CB.posterSrc(slides[el.dataset.i])}")`));

  let cur = 0, timer;
  const go = (n) => {
    cur = (n + slides.length) % slides.length;
    hero.querySelectorAll('.slide').forEach((s, i) => s.classList.toggle('on', i === cur));
    hero.querySelectorAll('.dots button').forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  const auto = () => { clearInterval(timer); timer = setInterval(() => go(cur + 1), 5500); };
  hero.querySelectorAll('.dots button').forEach((d, i) => (d.onclick = () => { go(i); auto(); }));
  auto();

  // ----- rows -----
  document.getElementById('rec').innerHTML = now.map(CB.card).join('');
  document.getElementById('soon').innerHTML = soon.length ? soon.map(CB.card).join('') : '<p class="muted">Nothing announced yet.</p>';
  document.getElementById('langs').innerHTML = ['Hindi', 'English', 'Tamil', 'Telugu', 'Punjabi'].map((l) => `<a class="chip" href="/movies.html?lang=${l}">${l}</a>`).join('');
})();
