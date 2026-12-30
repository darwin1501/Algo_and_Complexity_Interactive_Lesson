(() => {
  const subjects = window.HUB_DATA?.subjects || [];
  const main = document.querySelector('#main');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons = {
    code:'<path d="m8 8-5 4 5 4m8-8 5 4-5 4m-3-13-2 18"/>',
    book:'<path d="M4 5.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5v13c-3-1-5.5-.5-8 1.5-2.5-2-5-2.5-8-1.5zM12 7v13"/>',
    file:'<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h7"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    external:'<path d="M7 17 17 7M8 7h9v9"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    moon:'<path d="M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/>',
    layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const theme = document.querySelector('#theme');
  function themeLabel() {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.innerHTML = icon(dark ? 'sun' : 'moon');
    theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  theme.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('hub-theme', next); } catch {}
    themeLabel();
  };
  themeLabel();
  const normalize = p => decodeURIComponent(p).replace(/\/$/, '') || '/';
  const here = normalize(location.pathname);
  const subject = subjects.find(s => normalize(s.url) === here || s.terms.some(t => normalize(t.url) === here && here !== '/'));
  const term = subject?.terms.find(t => normalize(t.url) === here && normalize(subject.url) !== here);
  const all = subjects.flatMap(s => s.lessons.map(l => ({...l, subject:s.name, subjectUrl:s.url})));
  const count = n => n === 1 ? '1 lesson' : n + ' lessons';
  const art = '<img class="hero-art" src="/hub/explorer-art.svg" alt="" width="480" height="300">';
  function lessonRows(lessons) {
    if (!lessons.length) return '<div class="empty">No lessons found. Try a different search.</div>';
    return lessons.map(l => `<a class="lesson-row" href="${esc(l.url)}">
      <span class="file-icon">${icon('file')}</span><span class="lesson-text"><strong>${esc(l.title)}</strong><small>${esc(l.filename)}${subjects.length > 1 ? ' · ' + esc(l.subject) : ''}${l.description ? ' · ' + esc(l.description) : ''}</small></span>
      <span class="tag">${esc(l.term)}</span><span class="open-icon">${icon('external')}</span></a>`).join('');
  }
  function subjectCard(s) {
    return `<article class="subject-card"><div class="card-top"><span class="subject-icon">${icon('code')}</span><span class="count">${count(s.lessons.length)}</span></div>
      <h3>${esc(s.name)}</h3><p>${esc(s.description || 'Browse interactive lessons in this subject.')}</p>
      <div class="tags">${s.terms.map(t => `<a class="tag" href="${esc(t.url)}">${esc(t.name)}</a>`).join('')}</div>
      <a class="explore" href="${esc(s.url)}">Explore subject ${icon('arrow')}</a></article>`;
  }
  const searchBox = `<label class="search-box">${icon('search')}<span class="sr-only">Search lessons</span><input id="search" type="search" placeholder="Search lessons…" autocomplete="off"><kbd>/</kbd></label>`;
  if (!subject) {
    main.innerHTML = `<section class="hero"><div class="hero-copy"><div class="eyebrow"><span></span> INTERACTIVE LEARNING WORKSPACE</div>
      <h1>Tech Explorer Labs</h1><p>Explore programming concepts through interactive lessons, visual experiments, and hands-on code.</p>
      <div class="hero-actions"><a class="hero-primary" href="#lessons">Explore lessons ${icon('arrow')}</a><a class="hero-secondary" href="#subjects">Browse subjects</a></div>
      <div class="hero-stats"><span>${icon('layers')} <b>${subjects.length}</b> ${subjects.length === 1 ? 'subject' : 'subjects'}</span><i></i><span>${icon('book')} <b>${all.length}</b> ${all.length === 1 ? 'lesson' : 'lessons'}</span></div></div>${art}</section>
      <div class="home-library ${subjects.length === 1 ? 'single-subject' : ''}"><section class="section" id="subjects"><div class="section-head"><div><div class="kicker">COLLECTION</div><h2>Browse subjects</h2></div></div>
      <div class="subject-grid">${subjects.map(subjectCard).join('') || '<div class="empty">No subjects yet.</div>'}</div></section>
      <section class="section" id="lessons"><div class="section-head"><div><div class="kicker">LESSON LIBRARY</div><h2>All lessons <span class="heading-count">${all.length}</span></h2></div>${searchBox}</div>
      <div id="results" class="lesson-list">${lessonRows(all)}</div></section></div>`;
  } else {
    document.title = (term?.name || subject.name) + ' · Tech Explorer Labs';
    const lessons = term ? all.filter(l => l.subjectUrl === subject.url && l.termUrl === term.url) : all.filter(l => l.subjectUrl === subject.url);
    main.innerHTML = `<div class="crumbs"><a href="/">Library</a><span>›</span><a href="${esc(subject.url)}">${esc(subject.name)}</a>${term ? `<span>›</span><b>${esc(term.name)}</b>` : ''}</div>
      <div class="browse-title"><div class="kicker">SUBJECT LIBRARY</div><h1>${esc(term?.name || subject.name)}</h1><p>${esc(term ? subject.name : subject.description || 'Explore the lessons in this subject.')}</p></div>
      <nav class="term-nav" aria-label="Academic terms"><a class="${term ? '' : 'selected'}" href="${esc(subject.url)}">All terms</a>
      ${subject.terms.filter(t => t.url !== subject.url).map(t => `<a class="${term?.url === t.url ? 'selected' : ''}" href="${esc(t.url)}">${esc(t.name)}</a>`).join('')}</nav>
      <section class="section"><div class="section-head"><h2>Lessons <span class="heading-count">${lessons.length}</span></h2>${searchBox}</div>
      <div id="results" class="lesson-list">${lessonRows(lessons)}</div></section>`;
    window.hubLessons = lessons;
  }
  const search = document.querySelector('#search');
  const base = window.hubLessons || all;
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    document.querySelector('#results').innerHTML = lessonRows(base.filter(l => [l.title,l.filename,l.term,l.subject,l.description].join(' ').toLowerCase().includes(q)));
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); search.focus(); }
    if (e.key === 'Escape' && document.activeElement === search) { search.value = ''; search.dispatchEvent(new Event('input')); search.blur(); }
  });
})();
