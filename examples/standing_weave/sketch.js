// Two opposite traveling waves make a standing weave.
// Shared by the showcase, gallery and standalone page.
function standingWeaveSketch(p, host) {
  const names = ['classic sine', 'sine', 'bumpy sine', 'wobble sine', 'spike sine'];
  const samplers = [];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let weaveTime = 0;
  let paused = motion.matches;
  let visible = false;
  let traveling = false;
  let lastTick = 0;
  const controls = host.parentElement.querySelector('[data-weave-controls]');
  const pauseButton = controls.querySelector('button');

  function syncPlayback() {
    lastTick = p.millis();
    if (visible && !document.hidden && !paused) p.loop();
    else p.noLoop();
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    pauseButton.setAttribute('aria-pressed', String(paused));
  }

  p.setup = function() {
    const size = Math.max(1, host.clientWidth);
    const canvas = p.createCanvas(size, size);
    canvas.elt.setAttribute('role', 'img');
    canvas.elt.setAttribute('aria-label', 'Blue wave lines with fixed black nodes in standing mode.');
    p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    p.frameRate(30);
    for (let i = 0; i < names.length; i++) {
      samplers.push(Waves.createSampler({
        wave: names[i],
        amplitude: 1
      }));
    }
    controls.querySelector('select').addEventListener('change', function(event) {
      traveling = event.target.value === 'traveling';
      p.redraw();
    });
    pauseButton.addEventListener('click', function() {
      paused = !paused;
      syncPlayback();
    });
    const observer = new IntersectionObserver(function(entries) {
      visible = entries[0].isIntersecting;
      syncPlayback();
    });
    observer.observe(host);
    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', function(event) {
      paused = event.matches;
      syncPlayback();
      p.redraw();
    });
    syncPlayback();
  };

  p.draw = function() {
    const now = p.millis();
    if (!paused && visible && !document.hidden) weaveTime += Math.min(now - lastTick, 80) / 1000;
    lastTick = now;
    p.background(245);
    // Hold each shape for 3 seconds, then morph for 3 seconds.
    const cycleTime = weaveTime % 30;
    const slot = Math.floor(cycleTime / 6);
    const progress = Math.max(0, (cycleTime % 6 - 3) / 3);
    const morphAmount = (1 - Math.cos(Math.PI * progress)) / 2;
    const first = samplers[slot];
    const next = samplers[(slot + 1) % names.length];
    const motionPhase = weaveTime * Math.PI * 2;
    const ctx = p.drawingContext;
    const scale = p.width / 1080;
    const columns = Math.max(360, Math.ceil(936 * scale));
    ctx.save();
    ctx.scale(scale, scale);
    ctx.strokeStyle = 'rgb(0, 0, 255)';
    ctx.lineWidth = 1.65;
    for (let layer = 0; layer < 2; layer++) {
      const rows = layer === 0 ? 25 : 24;
      for (let row = 0; row < rows; row++) {
        const rowUnit = (row + layer * 0.5) / 24;
        const baseline = 280 + rowUnit * 520;
        const rowPhase = rowUnit * 28 + layer * Math.PI * 5;
        ctx.globalAlpha = (layer === 0 ? 0.8 : 0.42) * (0.55 + 0.45 * Math.sin(Math.PI * rowUnit));
        ctx.beginPath();
        for (let column = 0; column <= columns; column++) {
          const coordinate = column / columns * Math.PI * 40;
          const ahead = coordinate + motionPhase + rowPhase;
          const behind = coordinate - motionPhase - rowPhase;
          const forward = first.sample(ahead, 0) * (1 - morphAmount) + next.sample(ahead, 0) * morphAmount;
          const backward = first.sample(behind, 0) * (1 - morphAmount) + next.sample(behind, 0) * morphAmount;
          const value = traveling ? forward : (forward + backward) / 2;
          const px = 72 + column / columns * 936;
          const py = baseline + value * 155;
          if (column === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    if (!traveling) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'black';
      for (let knot = 0; knot <= 4; knot++) {
        const knotX = 72 + knot / 4 * 936;
        ctx.beginPath();
        ctx.arc(knotX, 280, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(knotX, 800, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  p.windowResized = function() {
    const size = Math.max(1, host.clientWidth);
    p.resizeCanvas(size, size);
    if (paused || !visible) p.redraw();
  };
}

const standingWeaveHosts = document.querySelectorAll('[data-standing-weave]');
for (let i = 0; i < standingWeaveHosts.length; i++) {
  const host = standingWeaveHosts[i];
  new p5(function(p) { standingWeaveSketch(p, host); }, host);
}
