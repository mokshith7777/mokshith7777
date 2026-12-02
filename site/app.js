(() => {
  const canvas = document.getElementById('particles');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  const stage = document.getElementById('reactorStage');
  const clock = document.getElementById('clock');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modeToggle = document.getElementById('modeToggle');
  const modeReadout = document.getElementById('modeReadout');
  const progress = document.getElementById('scrollProgress');
  let width = 0, height = 0, dpr = 1, particles = [], pointer = { x: -1000, y: -1000 };
  let frame = 0, visible = !document.hidden;

  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width * dpr; canvas.height = height * dpr;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(58, Math.floor(width * height / 21000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18,
      r: Math.random() * 1.25 + .35, a: Math.random() * .42 + .12
    }));
    draw();
  }

  function draw() {
    if (!ctx || !visible) return;
    ctx.clearRect(0, 0, width, height);
    const crimson = document.body.classList.contains('overdrive');
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduceMotion) { p.x += p.vx; p.y += p.vy; }
      if (p.x < 0) p.x = width; if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height; if (p.y > height) p.y = 0;
      const dx = pointer.x - p.x, dy = pointer.y - p.y, dist = Math.hypot(dx, dy);
      if (dist < 105 && dist > 0 && !reduceMotion) { p.x -= dx / dist * .35; p.y -= dy / dist * .35; }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = crimson ? `rgba(255,80,110,${p.a})` : `rgba(91,225,255,${p.a})`;
      ctx.fill();
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 90) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = crimson ? `rgba(255,49,80,${(1 - d / 90) * .09})` : `rgba(48,190,220,${(1 - d / 90) * .09})`;
          ctx.lineWidth = .55; ctx.stroke();
        }
      }
    }
  }

  function animate() {
    if (!visible || reduceMotion || !ctx) { frame = 0; return; }
    draw();
    frame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (!visible || reduceMotion || frame || !ctx) return;
    frame = requestAnimationFrame(animate);
  }
  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function updateClock() {
    if (clock) clock.textContent = new Intl.DateTimeFormat([], {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(new Date());
  }
  function updateProgress() {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
  }

  window.addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (stage && window.innerWidth > 850 && !reduceMotion) {
      const r = stage.getBoundingClientRect();
      const rx = (e.clientX - r.left - r.width / 2) / r.width;
      const ry = (e.clientY - r.top - r.height / 2) / r.height;
      stage.style.transform = `perspective(1000px) rotateY(${rx * 6}deg) rotateX(${-ry * 6}deg)`;
    }
    if (!reduceMotion && e.target.closest) {
      const card = e.target.closest('.project-card, .stack-panel, .service-grid article');
      if (card && window.innerWidth > 850) {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
      }
    }
  }, { passive: true });

  window.addEventListener('pointerout', e => {
    const card = e.target && e.target.closest ? e.target.closest('.project-card, .stack-panel, .service-grid article') : null;
    if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) card.style.transform = '';
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -1000;
    if (stage) stage.style.transform = '';
  });
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', () => { resize(); updateProgress(); }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (!visible) stopAnimation();
    else if (!reduceMotion) startAnimation();
    else draw();
  });

  if (modeToggle) {
    modeToggle.addEventListener('click', () => {
      const enabled = document.body.classList.toggle('overdrive');
      modeToggle.setAttribute('aria-pressed', String(enabled));
      modeToggle.innerHTML = enabled ? 'STABLE MODE <span>↗</span>' : 'OVERDRIVE <span>↗</span>';
      if (modeReadout) modeReadout.textContent = enabled ? 'OVERDRIVE' : 'STABLE';
      draw();
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.topbar nav a'));
  const observedSections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => {
            const active = link.getAttribute('href') === '#' + entry.target.id;
            if (active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        }
      });
    }, { rootMargin: '-25% 0px -60% 0px' });
    observedSections.forEach(section => observer.observe(section));
  }

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  updateClock();
  window.setInterval(updateClock, 1000);
  updateProgress();
  resize();
  if (!reduceMotion) startAnimation();
})();