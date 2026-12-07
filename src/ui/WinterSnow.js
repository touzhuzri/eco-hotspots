/**
 * 冬日全界面飘雪：Canvas 2D 轻量覆盖层，位于 UI 之上但低于抽屉/弹窗。
 * 仅在 body.season-winter 时运行，尊重 reduced-motion 与页面可见性。
 */
export function mountWinterSnow(canvas) {
  if (!canvas) return { setEnabled() {} };
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let enabled = false;
  let mode = "winter";
  let raf = 0;
  let last = 0;
  let flakes = [];
  let W = 1;
  let H = 1;
  let dpr = 1;

  const rand = (a, b) => a + Math.random() * (b - a);
  const makeFlake = (seedY = true) => {
    if (mode === "spring") {
      const roll = Math.random();
      const kind = roll < 0.58 ? "petal" : roll < 0.84 ? "leaf" : "pollen";
      const colors = kind === "leaf"
        ? ["126,205,135", "170,225,142", "210,238,153"]
        : kind === "pollen"
          ? ["255,220,126", "255,236,170", "248,205,109"]
          : ["244,176,193", "255,210,218", "247,190,205"];
      return {
        x: rand(0, W),
        y: seedY ? rand(0, H) : rand(-70, -12),
        r: kind === "pollen" ? rand(1.3, 2.7) : rand(3.2, 7.0),
        vy: kind === "pollen" ? rand(8, 18) : rand(12, 30),
        vx: rand(-8, 8),
        phase: rand(0, Math.PI * 2),
        drift: rand(0.5, 1.35),
        alpha: kind === "pollen" ? rand(0.35, 0.72) : rand(0.45, 0.82),
        color: colors[(Math.random() * colors.length) | 0],
        kind,
        rot: rand(0, Math.PI * 2),
        spin: rand(-1.7, 1.7),
        star: false,
      };
    }
    const newYear = mode === "newyear";
    const star = Math.random() < (newYear ? 0.05 : 0.16);
    const warm = newYear && Math.random() < 0.68;
    return {
      x: rand(0, W),
      y: seedY ? rand(0, H) : newYear ? rand(H + 8, H + 40) : rand(-40, -6),
      r: star ? rand(2.1, 3.9) : rand(1.2, 3.0),
      vy: newYear ? rand(-30, -12) : star ? rand(10, 22) : rand(18, 38),
      vx: rand(-6, 6) + (newYear ? rand(-4, 4) : 0),
      phase: rand(0, Math.PI * 2),
      drift: rand(0.35, 1.0),
      alpha: star ? rand(0.45, 0.76) : rand(0.32, 0.62),
      color: newYear ? (warm ? "255,214,126" : "255,142,86") : "225,246,255",
      star,
    };
  };

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, canvas.clientWidth || window.innerWidth);
    H = Math.max(320, canvas.clientHeight || window.innerHeight);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const areaTarget = Math.round(Math.min(130, Math.max(54, (W * H) / 17000)));
    const target = mode === "spring" ? Math.round(areaTarget * 0.72) : areaTarget;
    if (flakes.length < target) while (flakes.length < target) flakes.push(makeFlake());
    else if (flakes.length > target) flakes.length = target;
    if (reduced?.matches) draw(0);
  }

  function drawStar(f) {
    const size = f.r * 2.5;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.strokeStyle = `rgba(${f.color || "225,246,255"}, ${f.alpha})`;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.lineTo(-Math.cos(a) * size, -Math.sin(a) * size);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSpringMote(f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot || 0);
    if (f.kind === "pollen") {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r * 4.2);
      g.addColorStop(0, `rgba(${f.color},${f.alpha})`);
      g.addColorStop(0.35, `rgba(${f.color},${f.alpha * 0.45})`);
      g.addColorStop(1, `rgba(${f.color},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, f.r * 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === "leaf") {
      ctx.fillStyle = `rgba(${f.color},${f.alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, -f.r);
      ctx.bezierCurveTo(f.r * 0.9, -f.r * 0.55, f.r * 0.9, f.r * 0.55, 0, f.r);
      ctx.bezierCurveTo(-f.r * 0.45, f.r * 0.52, -f.r * 0.45, -f.r * 0.52, 0, -f.r);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${f.alpha * 0.32})`;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(0, -f.r * 0.72);
      ctx.lineTo(0, f.r * 0.72);
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(-f.r, -f.r, f.r, f.r);
      g.addColorStop(0, `rgba(255,246,249,${f.alpha * 0.84})`);
      g.addColorStop(0.48, `rgba(${f.color},${f.alpha})`);
      g.addColorStop(1, `rgba(${f.color},${f.alpha * 0.56})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.r * 1.15, f.r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${f.alpha * 0.2})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  let sparks = [];
  let flashes = [];
  let nextBurst = 0.25;
  let nextCracker = 1.2;
  const sparkRgb = ["255,221,137", "255,171,80", "255,112,78", "255,239,194"];
  const burstPalettes = [
    ["255,216,116", "255,145,70"],
    ["92,207,255", "119,255,213"],
    ["255,116,184", "255,217,145"],
    ["255,150,66", "255,237,170"],
    ["166,146,255", "111,229,255"],
  ];

  function spawnBurst() {
    const cx = rand(W * 0.38, W * 0.62);
    const cy = rand(H * 0.1, H * 0.34);
    const count = Math.round(Math.min(190, Math.max(120, W / 8)));
    const palette = burstPalettes[(Math.random() * burstPalettes.length) | 0];
    flashes.push({ x: cx, y: cy, life: 0, maxLife: 0.48, radius: rand(39, 70), color: palette[0] });
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(65, 170);
      const life = rand(1.6, 2.7);
      sparks.push({
        x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0, maxLife: life,
        size: rand(1.0, 2.0),
        color: i % 7 === 0 ? "255,239,194" : palette[i % palette.length],
      });
    }
  }

  function spawnCracker() {
    const side = Math.random() < 0.5;
    const cx = side ? rand(W * 0.32, W * 0.42) : rand(W * 0.58, W * 0.68);
    const cy = rand(H * 0.62, H * 0.82);
    const count = 56;
    flashes.push({ x: cx, y: cy, life: 0, maxLife: 0.22, radius: 19, color: "255,188,94" });
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI * 0.86, -Math.PI * 0.14);
      const speed = rand(65, 140);
      const life = rand(0.7, 1.3);
      sparks.push({
        x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0, maxLife: life,
        size: rand(0.9, 1.7),
        color: sparkRgb[(Math.random() * sparkRgb.length) | 0],
      });
    }
  }

  function updateSparks(dt) {
    if (mode !== "newyear" || reduced?.matches) return;
    nextBurst -= dt;
    nextCracker -= dt;
    if (nextBurst <= 0) {
      spawnBurst();
      nextBurst = rand(1.1, 2.1);
    }
    if (nextCracker <= 0) {
      spawnCracker();
      nextCracker = rand(0.9, 2.0);
    }
    for (const s of sparks) {
      s.px = s.x;
      s.py = s.y;
      s.life += dt;
      s.vx *= 1 - Math.min(0.8, dt * 0.9);
      s.vy += 42 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    sparks = sparks.filter((s) => s.life < s.maxLife);
    for (const f of flashes) f.life += dt;
    flashes = flashes.filter((f) => f.life < f.maxLife);
  }

  function drawSparks() {
    for (const f of flashes) {
      const fade = Math.max(0, 1 - f.life / f.maxLife);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      g.addColorStop(0, `rgba(${f.color},${fade * 0.72})`);
      g.addColorStop(0.3, `rgba(${f.color},${fade * 0.22})`);
      g.addColorStop(1, `rgba(${f.color},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of sparks) {
      const fade = Math.max(0, 1 - s.life / s.maxLife);
      ctx.strokeStyle = `rgba(${s.color},${fade * 0.92})`;
      ctx.lineWidth = s.size * 1.1;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = `rgba(${s.color},${fade})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    if (!enabled) return;
    ctx.globalCompositeOperation = mode === "spring" ? "source-over" : "screen";
    for (const f of flakes) {
      if (!reduced?.matches && dt > 0) {
        if (mode === "spring") {
          f.phase += dt * 0.78;
          f.rot = (f.rot || 0) + (f.spin || 0) * dt;
          f.x += (f.vx + Math.sin(f.phase) * f.drift * 9) * dt;
          f.y += f.vy * dt;
          if (f.y > H + 18 || f.x < -32 || f.x > W + 32) {
            Object.assign(f, makeFlake(false), { x: rand(0, W) });
          }
        } else {
          f.phase += dt * 0.55;
          f.x += (f.vx + Math.sin(f.phase) * f.drift * 8) * dt;
          f.y += f.vy * dt;
          if ((mode === "newyear" ? f.y < -20 : f.y > H + 12) || f.x < -24 || f.x > W + 24) {
            Object.assign(f, makeFlake(false), { x: rand(0, W) });
          }
        }
      }
      if (mode === "spring") {
        drawSpringMote(f);
      } else if (f.star) {
        drawStar(f);
      } else {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.6);
        g.addColorStop(0, `rgba(${mode === "newyear" ? "255,220,145" : "255,255,255"},${f.alpha})`);
        g.addColorStop(0.38, `rgba(${f.color || "219,242,255"},${f.alpha * 0.55})`);
        g.addColorStop(1, `rgba(${f.color || "219,242,255"},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    updateSparks(dt);
    drawSparks();
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    if (!enabled) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (enabled) return;
    enabled = true;
    last = 0;
    canvas.classList.add("is-on");
    if (reduced?.matches) draw(0);
    else raf = requestAnimationFrame(frame);
  }

  function stop() {
    enabled = false;
    cancelAnimationFrame(raf);
    raf = 0;
    ctx.clearRect(0, 0, W, H);
    canvas.classList.remove("is-on");
    sparks = [];
    flashes = [];
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (enabled && !reduced?.matches) {
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
  });

  return {
    setMode(value) {
      const next = value === "spring" ? "spring" : value === "newyear" ? "newyear" : "winter";
      canvas.dataset.mode = next;
      if (next === mode) return;
      mode = next;
      flakes = [];
      sparks = [];
      flashes = [];
      nextBurst = 0.25;
      nextCracker = 1.2;
      resize();
    },
    setEnabled(value) {
      if (value) start();
      else stop();
    },
  };
}
