(() => {
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('reactorStage');
  const clock = document.getElementById('clock');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, particles = [], pointer = { x: -1000, y: -1000 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width * dpr; canvas.height = height * dpr;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(85, Math.floor(width * height / 14500));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22,
      r: Math.random() * 1.4 + .35, a: Math.random() * .5 + .15
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduceMotion) { p.x += p.vx; p.y += p.vy; }
      if (p.x < 0) p.x = width; if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height; if (p.y > height) p.y = 0;
      const dx = pointer.x - p.x, dy = pointer.y - p.y, dist = Math.hypot(dx, dy);
      if (dist < 115 && dist > 0 && !reduceMotion) { p.x -= dx / dist * .45; p.y -= dy / dist * .45; }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(91,225,255,${p.a})`; ctx.fill();
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 95) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(48,190,220,${(1 - d / 95) * .11})`; ctx.lineWidth = .6; ctx.stroke();
        }
      }
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }

  window.addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (stage && window.innerWidth > 850 && !reduceMotion) {
      const r = stage.getBoundingClientRect();
      const rx = (e.clientX - r.left - r.width / 2) / r.width;
      const ry = (e.clientY - r.top - r.height / 2) / r.height;
      stage.style.transform = `perspective(900px) rotateY(${rx * 5}deg) rotateX(${-ry * 5}deg)`;
    }
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -1000;
    if (stage) stage.style.transform = '';
  });
  function tick() {
    if (clock) clock.textContent = new Intl.DateTimeFormat([], { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }).format(new Date());
  }
  document.getElementById('year').textContent = new Date().getFullYear();
  tick(); setInterval(tick, 1000);
  resize(); draw();
  window.addEventListener('resize', resize, { passive: true });
})();