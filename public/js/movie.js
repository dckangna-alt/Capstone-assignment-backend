(async () => {
  await CB.init();
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return (location.href = '/index.html');
  let m;
  try { m = (await CB.api('/movies/' + id)).data; } catch (e) { CB.toast(e.message, 'error'); return setTimeout(() => (location.href = '/index.html'), 1200); }
  CB.remember([m]);
  document.title = m.title + ' - CineBuzz';

  const soon = m.status === 'coming_soon';
  document.getElementById('mhero').innerHTML = `
    <div class="bg"></div><div class="shade"></div>
    <div class="wrap in">
      <div class="pimg">${CB.posterImg(m)}${soon ? '' : '<div class="soon" style="color:#fff;background:rgba(0,0,0,.7)">In cinemas</div>'}</div>
      <div>
        <h1>${CB.esc(m.title)}</h1>
        ${soon ? `<div class="badge-rate">Releasing on ${CB.dateLong(m.releaseDate)}</div>`
               : `<div class="badge-rate"><span class="star">&#9733;</span> ${m.rating.toFixed(1)}/10 <small>${CB.votes(m.votes)} Votes</small></div>`}
        <div class="tags">${m.languages.map((l) => `<span class="tag">${CB.esc(l)}</span>`).join('')}<span class="tag">2D</span><span class="tag">3D</span><span class="tag">IMAX</span></div>
        <div style="font-weight:600;color:#d7dae4;margin:12px 0 22px">${CB.dur(m.durationMins)} &bull; ${m.genres.map(CB.cap).join(', ')} &bull; ${CB.esc(m.certificate)} &bull; ${CB.dateLong(m.releaseDate)}</div>
        ${soon ? '<button class="btn" disabled>Coming soon</button>' : `<a class="btn btn-red" href="/shows.html?movie=${m._id}" style="padding:13px 34px;font-size:1.05rem">Book tickets</a>`}
      </div>
    </div>`;
  document.querySelector('#mhero .bg').style.backgroundImage = `url("${CB.posterSrc(m)}")`;
  document.getElementById('about').textContent = m.description || 'No description yet.';

  const people = [m.director ? { name: m.director, role: 'Director' } : null, ...m.cast.map((c) => ({ name: c, role: 'Cast' }))].filter(Boolean);
  const hue = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  document.getElementById('cast').innerHTML = people.map((x) => `
    <div><div class="av" style="--c1:hsl(${hue(x.name)} 70% 52%);--c2:hsl(${hue(x.name) + 50} 60% 28%)">${CB.esc(x.name.replace(/^Voices: /, '')[0])}</div>
    <span>${CB.esc(x.name)}</span><br><small class="muted">${x.role}</small></div>`).join('') || '<p class="muted">Cast details coming soon.</p>';
})();
