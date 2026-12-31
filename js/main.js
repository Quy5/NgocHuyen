(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = (n) => String(Math.max(0, Math.floor(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const f1 = (v) => (+v).toFixed(1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BD = /^\d{4}-\d{2}-\d{2}$/.test(CONFIG.birthDate) ? CONFIG.birthDate.split('-').map(Number) : null;
  const today = new Date();
  const AGE = CONFIG.age || (BD ? Math.max(1, today.getFullYear() - BD[0]) : 1);
  const fill = (s) =>
    String(s)
      .replace(/\{name\}/g, CONFIG.name)
      .replace(/\{age\}/g, AGE);

  document.querySelectorAll('[data-bind]').forEach((el) => {
    el.textContent = CONFIG[el.dataset.bind];
  });
  const daysLine = $('#daysLine'),
    hi = document.createElement('b');
  if (BD) {
    hi.textContent = num((today - new Date(BD[0], BD[1] - 1, BD[2])) / 864e5);
    daysLine.replaceChildren('Bạn đã có mặt trên đời ', hi, ' ngày rồi đó.');
  } else {
    hi.textContent = AGE;
    daysLine.replaceChildren('Tuổi ', hi, ' thật rực rỡ nhé!');
  }
  $('#age').textContent = AGE;
  $('#tagAge').textContent = AGE;

  // Ảnh
  const photo = (i) => CONFIG.photos[i].src;
  const photoFull = (i) => CONFIG.photos[i].full || CONFIG.photos[i].src;
  const portrait = $('#portrait');
  if (portrait.getAttribute('src') !== CONFIG.portrait) portrait.src = CONFIG.portrait;
  portrait.alt = 'Ảnh chân dung ' + CONFIG.name;

  // Âm thanh: hộp nhạc Happy Birthday
  const Sound = (() => {
    let ctx = null,
      master = null,
      bus = null,
      looping = false,
      on = false,
      next = 0;
    const BEAT = 60 / 104,
      LOOP = 28;
    const F = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
    const MEL = [
      ['G4', 0.75],
      ['G4', 0.25],
      ['A4', 1],
      ['G4', 1],
      ['C5', 1],
      ['B4', 2],
      ['G4', 0.75],
      ['G4', 0.25],
      ['A4', 1],
      ['G4', 1],
      ['D5', 1],
      ['C5', 2],
      ['G4', 0.75],
      ['G4', 0.25],
      ['G5', 1],
      ['E5', 1],
      ['C5', 1],
      ['B4', 1],
      ['A4', 1],
      ['F5', 0.75],
      ['F5', 0.25],
      ['E5', 1],
      ['C5', 1],
      ['D5', 1],
      ['C5', 3],
    ];
    const CH = {
      C: [130.81, [164.81, 196]],
      C7: [130.81, [164.81, 233.08]],
      G: [98, [174.61, 246.94]],
      F: [87.31, [220, 261.63]],
    };
    const HARM = 'C C C G G G G G G C C C C C7 C7 F F F C C G C C C'.split(' ');
    const safe = (p) => {
      if (p && p.catch) p.catch(() => {});
    };
    function init() {
      if (ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
      } catch (e) {
        return false;
      }
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
      bus = ctx.createGain();
      bus.connect(master);
      const rev = ctx.createConvolver(),
        wet = ctx.createGain(),
        len = Math.floor(ctx.sampleRate * 2.4),
        ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
      rev.buffer = ir;
      wet.gain.value = 0.25;
      bus.connect(rev);
      rev.connect(wet);
      wet.connect(master);
      document.addEventListener('visibilitychange', () => {
        if (on) safe(document.hidden ? ctx.suspend() : ctx.resume());
      });
      return true;
    }
    function tone(f, t, dur, vol, type = 'sine', dest = bus) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    function bell(f, t, v = 0.15, len = 1.5) {
      tone(f, t, len, v);
      tone(f * 2, t, len * 0.55, v * 0.3);
      tone(f * 3.01, t, len * 0.3, v * 0.12);
      tone(f * 4.98, t, 0.14, v * 0.06);
    }
    function loopAt(t0) {
      let t = t0;
      for (const [n, b] of MEL) {
        bell(F[n], t);
        t += b * BEAT;
      }
      HARM.forEach((s, i) => {
        const [bass, dy] = CH[s],
          tt = t0 + (i + 1) * BEAT;
        if (i % 3 === 0) tone(bass, tt, 1.2, 0.1, 'triangle');
        else dy.forEach((f) => tone(f, tt, 0.5, 0.03, 'triangle'));
      });
    }
    function pump() {
      if (!looping || !on || ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
      while (next < ctx.currentTime + 1.5) {
        loopAt(next);
        next += LOOP * BEAT;
      }
    }
    const ok = () => ctx && on && ctx.state === 'running';
    function noise(dur) {
      const len = Math.floor(ctx.sampleRate * dur),
        b = ctx.createBuffer(1, len, ctx.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource();
      s.buffer = b;
      return s;
    }
    return {
      get on() {
        return on;
      },
      play() {
        try {
          if (!init()) return false;
          on = true;
          safe(ctx.resume());
          if (!looping) {
            looping = true;
            next = ctx.currentTime + 0.3;
            setInterval(pump, 300);
          }
          pump();
          return true;
        } catch (e) {
          return false;
        }
      },
      stop() {
        on = false;
        if (ctx) safe(ctx.suspend());
      },
      chime(soft) {
        if (!ok()) return;
        const t = ctx.currentTime + 0.02;
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, t + i * 0.085, soft ? 0.05 : 0.09, 1.3));
      },
      blip(i = 0) {
        if (!ok()) return;
        bell([1046.5, 1174.66, 1318.5, 1396.9, 1568, 1760][Math.abs(i) % 6], ctx.currentTime + 0.01, 0.08, 0.9);
      },
      pop(v = 1) {
        if (!ok()) return;
        const t = ctx.currentTime,
          s = noise(0.12),
          f = ctx.createBiquadFilter(),
          g = ctx.createGain();
        f.type = 'bandpass';
        f.frequency.value = 1500;
        f.Q.value = 0.7;
        g.gain.setValueAtTime(0.45 * v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        s.connect(f);
        f.connect(g);
        g.connect(master);
        s.start(t);
        tone(300, t, 0.09, 0.1 * v, 'sine', master);
      },
      puff() {
        if (!ok()) return;
        const t = ctx.currentTime,
          s = noise(0.45),
          f = ctx.createBiquadFilter(),
          g = ctx.createGain();
        f.type = 'lowpass';
        f.frequency.value = 850;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        s.connect(f);
        f.connect(g);
        g.connect(master);
        s.start(t);
      },
    };
  })();

  // Hiệu ứng: pháo giấy, trái tim, pháo hoa
  const FX = (() => {
    const cv = $('#fx'),
      cx = cv.getContext('2d');
    let W = 0,
      H = 0,
      P = [],
      raf = 0;
    const COLS = ['#ff5c93', '#ff8fb7', '#ffd1e1', '#e2a93b', '#ffffff', '#b9a2ff', '#ffb4a2', '#c2185b'];
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth;
      H = innerHeight;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    addEventListener('resize', size);
    const heart = (s) => {
      cx.beginPath();
      cx.moveTo(0, s * 0.35);
      cx.bezierCurveTo(-s * 1.1, -s * 0.3, -s * 0.45, -s * 1.05, 0, -s * 0.45);
      cx.bezierCurveTo(s * 0.45, -s * 1.05, s * 1.1, -s * 0.3, 0, s * 0.35);
      cx.closePath();
    };
    const mk = (k, x, y, vx, vy, o) =>
      Object.assign(
        {
          k,
          x,
          y,
          vx,
          vy,
          g: 0.2,
          drag: 0.975,
          rot: rand(0, 6.28),
          vr: rand(-0.2, 0.2),
          s: rand(6, 11),
          c: pick(COLS),
          life: rand(150, 230) | 0,
          fade: 45,
        },
        o,
      );
    const PALS = [
      ['#ff5c93', '#ffd1e1', '#ffffff'],
      ['#e2a93b', '#ffe8a8', '#ffffff'],
      ['#b9a2ff', '#efe6ff', '#ffffff'],
      ['#ff8fb7', '#e2a93b', '#ffffff'],
    ];
    function burst(x, y, pal) {
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * 6.2832 + rand(-0.05, 0.05),
          v = rand(2, 5.8);
        P.push(
          mk('spark', x, y, Math.cos(a) * v, Math.sin(a) * v, {
            c: pick(pal),
            s: rand(1.3, 2.4),
            g: 0.045,
            drag: 0.962,
            life: rand(55, 90) | 0,
            fade: 40,
          }),
        );
      }
      for (let i = 0; i < 14; i++)
        P.push(
          mk('heart', x, y, rand(-2.4, 2.4), rand(-3, 1), { c: pal[0], s: rand(5, 8), g: 0.05, drag: 0.97, life: 90, fade: 45 }),
        );
      Sound.pop(0.4);
    }
    function frame() {
      cx.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        if (--p.life <= 0) {
          P.splice(i, 1);
          if (p.k === 'rocket') burst(p.x, p.y, p.pal);
          continue;
        }
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        const a = Math.min(1, p.life / p.fade);
        cx.globalAlpha = a;
        cx.fillStyle = p.c;
        if (p.k === 'rect') {
          cx.save();
          cx.translate(p.x, p.y);
          cx.rotate(p.rot);
          cx.scale(1, Math.cos(p.rot * 2.2));
          cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
          cx.restore();
        } else if (p.k === 'dot') {
          cx.beginPath();
          cx.arc(p.x, p.y, p.s * 0.32, 0, 6.2832);
          cx.fill();
        } else if (p.k === 'heart') {
          cx.save();
          cx.translate(p.x, p.y);
          cx.rotate(p.rot * 0.25);
          heart(p.s);
          cx.fill();
          cx.restore();
        } else {
          cx.beginPath();
          cx.arc(p.x, p.y, p.s, 0, 6.2832);
          cx.fill();
          cx.globalAlpha = a * 0.22;
          cx.beginPath();
          cx.arc(p.x, p.y, p.s * 3.2, 0, 6.2832);
          cx.fill();
          if (p.k === 'rocket' && Math.random() < 0.7)
            P.push(
              mk('spark', p.x + rand(-1, 1), p.y + 4, rand(-0.3, 0.3), rand(0.3, 1), {
                c: '#ffe3a3',
                s: 1.1,
                g: 0.02,
                drag: 0.95,
                life: 24,
                fade: 24,
              }),
            );
        }
      }
      cx.globalAlpha = 1;
      raf = P.length ? requestAnimationFrame(frame) : 0;
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    function confetti(x, y, o = {}) {
      const {
        count = 100,
        power = 12,
        angle = -Math.PI / 2,
        spread = Math.PI * 0.8,
        colors = COLS,
        kinds = ['rect', 'rect', 'dot', 'heart'],
      } = o;
      if (reduce || P.length > 1100) return;
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread,
          v = power * rand(0.45, 1.1);
        P.push(mk(pick(kinds), x, y, Math.cos(a) * v, Math.sin(a) * v, { c: pick(colors) }));
      }
      kick();
    }
    function firework(tx, ty) {
      const x0 = tx + rand(-70, 70),
        n = 46;
      P.push(
        mk('rocket', x0, H + 10, (tx - x0) / n, (ty - H - 10) / n, {
          g: 0,
          drag: 1,
          life: n,
          s: 2,
          c: '#ffe3a3',
          fade: 1,
          pal: pick(PALS),
        }),
      );
      kick();
    }
    return {
      confetti,
      cannons() {
        confetti(-10, H * 0.9, { count: 110, power: 21, angle: -Math.PI / 3.1, spread: 0.75 });
        confetti(W + 10, H * 0.9, { count: 110, power: 21, angle: -Math.PI + Math.PI / 3.1, spread: 0.75 });
      },
      hearts(x, y) {
        confetti(x, y, {
          count: 16,
          power: 6,
          spread: Math.PI * 2,
          kinds: ['heart'],
          colors: ['#ff5c93', '#ff8fb7', '#c2185b', '#ffd1e1'],
        });
      },
      show(n = 4) {
        if (reduce) return;
        for (let i = 0; i < n; i++)
          setTimeout(() => firework(rand(W * 0.15, W * 0.85), rand(H * 0.12, H * 0.42)), i * 450 + rand(0, 180));
      },
    };
  })();

  // Cánh hoa rơi
  (() => {
    if (reduce) return;
    const cv = $('#petals'),
      cx = cv.getContext('2d');
    let W = 0,
      H = 0;
    const COLS = ['#ffb3cc', '#ff9fc2', '#ffc8da', '#ffd9e6', '#f7a6c8', '#ffe3ee'];
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth;
      H = innerHeight;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    addEventListener('resize', size);
    const make = (y) => ({
      x: rand(0, W),
      y,
      s: rand(5, 9.5),
      vy: rand(0.35, 0.95),
      vx: rand(-0.25, 0.25),
      sw: rand(0, 6.28),
      sws: rand(0.008, 0.02),
      r: rand(0, 6.28),
      vr: rand(-0.02, 0.02),
      f: rand(0, 6.28),
      vf: rand(0.015, 0.04),
      c: pick(COLS),
      h: Math.random() < 0.2,
      a: rand(0.55, 0.9),
    });
    const items = Array.from({ length: W < 640 ? 16 : 28 }, () => make(rand(-H * 0.2, H)));
    const petal = (s) => {
      cx.beginPath();
      cx.moveTo(0, s);
      cx.bezierCurveTo(s * 0.95, s * 0.35, s * 0.8, -s * 0.7, s * 0.4, -s);
      cx.lineTo(0, -s * 0.7);
      cx.lineTo(-s * 0.4, -s);
      cx.bezierCurveTo(-s * 0.8, -s * 0.7, -s * 0.95, s * 0.35, 0, s);
      cx.closePath();
    };
    const heart = (s) => {
      cx.beginPath();
      cx.moveTo(0, s * 0.35);
      cx.bezierCurveTo(-s * 1.1, -s * 0.3, -s * 0.45, -s * 1.05, 0, -s * 0.45);
      cx.bezierCurveTo(s * 0.45, -s * 1.05, s * 1.1, -s * 0.3, 0, s * 0.35);
      cx.closePath();
    };
    (function tick() {
      cx.clearRect(0, 0, W, H);
      for (const p of items) {
        p.sw += p.sws;
        p.x += p.vx + Math.sin(p.sw) * 0.55;
        p.y += p.vy;
        p.r += p.vr;
        p.f += p.vf;
        if (p.y > H + 20) Object.assign(p, make(-20));
        if (p.x < -20) p.x = W + 20;
        else if (p.x > W + 20) p.x = -20;
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.r);
        cx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.f)));
        cx.globalAlpha = p.a;
        cx.fillStyle = p.c;
        if (p.h) heart(p.s * 0.95);
        else petal(p.s);
        cx.fill();
        cx.restore();
      }
      requestAnimationFrame(tick);
    })();
  })();

  // Bóng bay (bay ra từ hộp quà khi mở)
  const Balloons = (() => {
    const host = $('#balloons');
    const COLS = [
      ['#ffa3c4', '#ff5c93'],
      ['#ffd1e1', '#ff8fb7'],
      ['#ffe08a', '#e2a93b'],
      ['#ddd0ff', '#a98bff'],
      ['#ffd0c2', '#ff8a72'],
      ['#ffffff', '#ffc2d6'],
    ];
    let made = false;
    function setup(b, burst) {
      const [c1, c2] = pick(COLS),
        dur = rand(9, 15);
      b.style.cssText = `left:${rand(3, 88).toFixed(1)}%;--c1:${c1};--c2:${c2};--k:${rand(0.75, 1.1).toFixed(2)};--sw:${rand(12, 32).toFixed(0)}px;--dur:${dur.toFixed(1)}s;--delay:${(burst ? rand(0, 2.4) : rand(0, 1)).toFixed(2)}s`;
    }
    function pop(b) {
      if (b.dataset.pop) return;
      b.dataset.pop = '1';
      const r = b.getBoundingClientRect(),
        m = getComputedStyle(b).transform,
        base = m === 'none' ? '' : m;
      const c1 = b.style.getPropertyValue('--c1'),
        c2 = b.style.getPropertyValue('--c2');
      b.style.animation = 'none';
      b.style.transform = base;
      void b.offsetWidth;
      b.style.transition = 'transform .2s ease-out, opacity .2s ease-out';
      b.style.transform = base + ' scale(1.5)';
      b.style.opacity = '0';
      FX.confetti(r.left + r.width / 2, r.top + r.height / 2, {
        count: 26,
        power: 6,
        spread: Math.PI * 2,
        colors: [c1, c2, '#ffffff'],
      });
      Sound.pop();
      setTimeout(() => {
        b.classList.remove('out');
        setup(b, false);
        delete b.dataset.pop;
      }, 320);
    }
    return {
      release(from) {
        if (reduce) return;
        const first = !made;
        made = true;
        const n = innerWidth < 600 ? 7 : 11,
          k = from ? (innerWidth < 600 ? 5 : 7) : 0,
          hr = host.getBoundingClientRect();
        for (let i = 0, total = first ? n : k; i < total; i++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'balloon';
          b.setAttribute('aria-label', 'Bóng bay, chạm để làm nổ');
          setup(b, true);
          if (i < k) {
            const x = from.left - hr.left + from.width * (0.16 + (0.68 * (i + 0.5)) / k) - 29,
              y = from.top - hr.top + from.height * 0.3;
            b.classList.add('out');
            b.style.left = x.toFixed(0) + 'px';
            b.style.top = y.toFixed(0) + 'px';
            b.style.bottom = 'auto';
            b.style.setProperty('--up', (y + 280).toFixed(0) + 'px');
            b.style.setProperty('--delay', (i * 0.14).toFixed(2) + 's');
            b.style.setProperty('--outdur', rand(3.1, 4.2).toFixed(1) + 's');
            b.addEventListener(
              'animationend',
              () => {
                if (!b.classList.contains('out')) return;
                if (first) {
                  b.classList.remove('out');
                  setup(b, false);
                } else b.remove();
              },
              { once: true },
            );
          }
          b.addEventListener('pointerdown', () => pop(b));
          b.addEventListener('click', (e) => {
            if (e.detail === 0) pop(b);
          });
          host.appendChild(b);
        }
      },
    };
  })();

  // Dây đèn đom đóm
  (() => {
    const host = $('#lights');
    let lastW = 0,
      tm = 0;
    function build() {
      const W = Math.round(host.clientWidth);
      if (!W || W === lastW) return;
      lastW = W;
      const n = Math.max(2, Math.round(W / 400)),
        sag = Math.round(Math.min(62, Math.max(30, W * 0.045))),
        H = sag + 16;
      let wire = '',
        bulbs = '';
      for (let i = 0; i < n; i++) {
        const x0 = (W * i) / n,
          x1 = (W * (i + 1)) / n,
          xm = (x0 + x1) / 2,
          m = Math.max(6, Math.round((x1 - x0) / 26));
        wire += `M${f1(x0)} -2Q${f1(xm)} ${f1(sag * 2 - 2)} ${f1(x1)} -2`;
        for (let j = 1; j < m; j++) {
          const t = j / m,
            x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xm + t * t * x1,
            y = f1(4 * sag * t * (1 - t));
          const tw = Math.random() < 0.55 ? ` class="t" style="animation-delay:${(-Math.random() * 2.6).toFixed(2)}s"` : '';
          bulbs += `<g${tw}><circle class="g" fill="url(#bulbGlow)" cx="${f1(x)}" cy="${y}" r="9"/><circle class="b" cx="${f1(x)}" cy="${y}" r="2.1"/></g>`;
        }
      }
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true"><defs><radialGradient id="bulbGlow"><stop offset="0" stop-color="#ffeab4" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd07a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd07a" stop-opacity="0"/></radialGradient></defs><path class="w" d="${wire}"/>${bulbs}</svg>`;
    }
    build();
    addEventListener('resize', () => {
      clearTimeout(tm);
      tm = setTimeout(build, 150);
    });
  })();

  // Album + xem ảnh lớn
  const LB = (() => {
    const box = $('#lb'),
      track = $('#lbTrack'),
      count = $('#lbCount'),
      n = CONFIG.photos.length;
    track.innerHTML = CONFIG.photos
      .map(
        (p, i) =>
          `<div class="lb-slide"><figure class="lb-card"><img data-src="${esc(photoFull(i))}" alt="${esc(p.caption)}" decoding="async"><figcaption>${esc(p.caption)}</figcaption></figure></div>`,
      )
      .join('');
    let last = null;
    const idx = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const go = (i, smooth = true) =>
      track.scrollTo({
        left: Math.max(0, Math.min(n - 1, i)) * track.clientWidth,
        behavior: smooth && !reduce ? 'smooth' : 'auto',
      });
    const upd = () => {
      count.textContent = `${idx() + 1} / ${n}`;
    };
    track.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    function open(i) {
      track.querySelectorAll('img[data-src]').forEach((im) => {
        im.src = im.dataset.src;
        im.removeAttribute('data-src');
      });
      last = document.activeElement;
      box.classList.add('on');
      box.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      go(i, false);
      upd();
      $('#lbClose').focus({ preventScroll: true });
    }
    function close() {
      box.classList.remove('on');
      box.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (last) last.focus({ preventScroll: true });
    }
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => go(idx() - 1));
    $('#lbNext').addEventListener('click', () => go(idx() + 1));
    box.addEventListener('click', (e) => {
      if (e.target.classList.contains('lb-slide')) close();
    });
    addEventListener('keydown', (e) => {
      if (!box.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(idx() - 1);
      else if (e.key === 'ArrowRight') go(idx() + 1);
    });
    return { open };
  })();
  const TAPE = ['rgba(255,143,183,.6)', 'rgba(185,162,255,.6)', 'rgba(226,169,59,.5)'];
  const ROT = [-3, 2.5, -1.5, 3, -2.5, 1.5, -3.5, 2, -1];
  $('#pols').innerHTML = CONFIG.photos
    .map(
      (p, i) =>
        `<li><button class="pol" type="button" data-i="${i}" style="--r:${ROT[i % ROT.length]}deg;--t:${i % 2 ? 6 : -5}deg;--tape:${TAPE[i % 3]}"><img src="${esc(photo(i))}" alt="${esc(p.caption)}" width="800" height="1000" loading="lazy" decoding="async"><span>${esc(p.caption)}</span></button></li>`,
    )
    .join('');
  $('#pols').addEventListener('click', (e) => {
    const b = e.target.closest('.pol');
    if (b) LB.open(+b.dataset.i);
  });

  // Nhạc + mở quà
  const musicBtn = $('#music');
  const setMusic = (onNow) => {
    musicBtn.classList.toggle('off', !onNow);
    musicBtn.setAttribute('aria-pressed', String(onNow));
    musicBtn.setAttribute('aria-label', onNow ? 'Tắt nhạc' : 'Bật nhạc');
  };
  musicBtn.addEventListener('click', () => {
    if (Sound.on) {
      Sound.stop();
      setMusic(false);
    } else setMusic(Sound.play());
  });

  const gift = $('#gift'),
    bow = $('#bow'),
    cue = $('#cue'),
    cueText = $('#cueText');
  let opened = false;
  function unwrap() {
    if (opened) return;
    opened = true;
    setMusic(Sound.play());
    setTimeout(() => Sound.chime(), 80);
    gift.classList.add('open');
    const r = bow.getBoundingClientRect();
    FX.confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 120, power: 11, spread: Math.PI * 2 });
    setTimeout(() => Balloons.release(gift.getBoundingClientRect()), 380);
    setTimeout(() => FX.cannons(), 900);
    cueText.textContent = 'Kéo xuống xem tiếp';
    cue.classList.add('go');
  }
  function rewrap() {
    opened = false;
    gift.classList.remove('open');
    cueText.textContent = 'Chạm vào nơ để mở quà';
    cue.classList.remove('go');
  }
  gift.addEventListener('click', unwrap);
  cue.addEventListener('click', (e) => {
    if (!opened) {
      e.preventDefault();
      unwrap();
    }
  });

  // Bánh kem + nến số
  (() => {
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, at, parent) => {
      const e = document.createElementNS(NS, tag);
      for (const k in at) e.setAttribute(k, at[k]);
      parent.appendChild(e);
      return e;
    };
    const ey = (cy, rx, ry, x) => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - 160) / rx) ** 2));
    const D1 = [14, 26, 18, 31, 12, 22, 28, 16, 24, 13, 27, 19, 30, 15, 21],
      D2 = [10, 16, 12, 20, 9, 15, 18, 11, 14, 17];
    let k = 0;
    for (let x = 56; x <= 252; x += 14)
      mk(
        'rect',
        { x, y: f1(ey(196, 108, 14, x + 6) - 4), width: 12, height: D1[k++ % D1.length], rx: 6, fill: '#fff4f8' },
        $('#drips1'),
      );
    k = 0;
    for (let x = 95; x <= 212; x += 13)
      mk(
        'rect',
        { x, y: f1(ey(134, 68, 10, x + 5.5) - 3), width: 11, height: D2[k++ % D2.length], rx: 5.5, fill: '#fff' },
        $('#drips2'),
      );
    const SC = ['#e2a93b', '#ffffff', '#b9a2ff', '#6fd0bd', '#c2185b'];
    for (let i = 0; i < 30; i++) {
      const x = 64 + ((i * 53) % 192),
        y = 246 + ((i * 29) % 30);
      mk(
        'rect',
        { x, y, width: 3, height: 8, rx: 1.5, fill: SC[i % 5], transform: `rotate(${(i * 47) % 180} ${x + 1.5} ${y + 4})` },
        $('#sprinkles'),
      );
    }
    for (let x = 58; x <= 262; x += 10)
      mk('circle', { cx: x, cy: f1(ey(280, 108, 14, x)), r: 4.2, fill: '#fff', stroke: '#ffc2d6' }, $('#pearls1'));
    for (let x = 96; x <= 224; x += 8)
      mk('circle', { cx: x, cy: f1(ey(194, 68, 10, x)), r: 3.3, fill: '#fff', stroke: '#ffc2d6' }, $('#deco2'));
    [116, 160, 204].forEach((x) =>
      mk(
        'path',
        { d: 'M0,4 C-7,-2 -4,-8 0,-4 C4,-8 7,-2 0,4 Z', transform: `translate(${x} 176) scale(1.5)`, fill: '#ff5c93' },
        $('#deco2'),
      ),
    );

    const DIG = {
      0: 'M16 4C6 4 4 16 4 26s2 22 12 22 12-12 12-22S26 4 16 4z',
      1: 'M9 12l9-8v44',
      2: 'M5 14C5 7 10 4 16 4c7 0 11 4 11 10 0 8-9 16-22 34h23',
      3: 'M5 9c3-3 6-5 11-5 7 0 11 4 11 9 0 6-5 10-12 10 8 0 13 4 13 11 0 8-6 14-14 14-5 0-9-2-12-5',
      4: 'M21 48V4L4 34h25',
      5: 'M27 4H9L7 23c3-2 6-3 9-3 8 0 12 6 12 14 0 9-6 14-13 14-5 0-8-2-11-5',
      6: 'M25 7c-2-2-5-3-9-3C8 4 4 13 4 28c0 13 5 20 12 20s12-5 12-13-5-13-12-13c-6 0-10 4-12 8',
      7: 'M4 4h24L13 48',
      8: 'M16 25c-7 0-11-4-11-10S9 4 16 4s11 5 11 11-4 10-11 10zm0 0c-8 0-12 5-12 11 0 7 5 12 12 12s12-5 12-12c0-6-4-11-12-11z',
      9: 'M28 21c-1 5-5 9-12 9-7 0-12-5-12-13S9 4 16 4c8 0 12 7 12 18 0 16-5 26-14 26-3 0-6-1-8-3',
    };
    const WX = { 1: 18, 4: 21, 5: 18 };
    const digits = String(AGE).split(''),
      s = digits.length > 2 ? 0.9 : 1.15,
      gap = 40 * s,
      host = $('#candles');
    digits.forEach((d, i) => {
      const cx = 160 + (i - (digits.length - 1) / 2) * gap,
        top = 140 - 52 * s;
      const g = mk('g', { class: 'candle', tabindex: '0', role: 'button', 'aria-label': `Thổi nến số ${d}` }, host);
      mk('rect', { x: f1(cx - 26), y: f1(top - 44), width: 52, height: f1(52 * s + 48), fill: 'transparent' }, g);
      const body = mk('g', { transform: `translate(${f1(cx - 16 * s)} ${f1(top)}) scale(${s})` }, g);
      mk(
        'path',
        {
          d: DIG[d],
          class: 'wax',
          fill: 'none',
          stroke: '#d63f7e',
          'stroke-width': 12,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        body,
      );
      mk(
        'path',
        {
          d: DIG[d],
          fill: 'none',
          stroke: 'url(#pStripe)',
          'stroke-width': 7.5,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        body,
      );
      const wx = cx + ((WX[d] || 16) - 16) * s,
        wy = top - 2 * s;
      mk(
        'line',
        { x1: f1(wx), y1: f1(wy), x2: f1(wx), y2: f1(wy - 7), stroke: '#5b3a29', 'stroke-width': 1.8, 'stroke-linecap': 'round' },
        g,
      );
      const pos = mk('g', { transform: `translate(${f1(wx)} ${f1(wy - 6)})` }, g);
      const fl = mk('g', { class: 'fl' }, pos);
      mk('circle', { class: 'glow', cx: 0, cy: -11, r: 19, fill: 'url(#gGlow)' }, fl);
      const fm = mk('g', { class: 'flame' }, fl);
      mk('path', { d: 'M0,2 C6.5,-4 6,-13 0,-24 C-6,-13 -6.5,-4 0,2 Z', fill: 'url(#gFlame)' }, fm);
      mk('path', { d: 'M0,1 C2.8,-2 2.6,-6.5 0,-11 C-2.6,-6.5 -2.8,-2 0,1 Z', fill: '#fffbe8', opacity: '.9' }, fm);
      const sm = mk('g', { class: 'smoke' }, pos);
      [
        [0, -3, 3, '4px'],
        [2, -7, 2.6, '-6px'],
        [-1, -11, 2.2, '7px'],
      ].forEach(([x, y, r, sx]) => mk('circle', { cx: x, cy: y, r, style: `--sx:${sx}` }, sm));
    });

    const candles = Array.from(host.querySelectorAll('.candle')),
      status = $('#status'),
      blowAll = $('#blowAll'),
      relight = $('#relight');
    let wished = false;
    const lit = () => candles.filter((c) => !c.classList.contains('out')).length;
    const say = () => {
      const n = lit();
      status.textContent =
        n === candles.length
          ? `Nến số ${AGE} đang cháy, ước đi nào!`
          : n
            ? `Còn ${n} ngọn nến nữa thôi.`
            : 'Điều ước đã bay lên các vì sao rồi! Lá thư bên dưới đã mở khóa.';
    };
    function blow(c) {
      if (c.classList.contains('out')) return;
      c.classList.add('out');
      Sound.puff();
      say();
      if (!wished && !lit()) {
        wished = true;
        document.dispatchEvent(new Event('candles-out'));
        setTimeout(() => {
          FX.cannons();
          Sound.chime();
          blowAll.hidden = true;
          relight.hidden = false;
          $('#toLetter').hidden = false;
        }, 500);
      }
    }
    candles.forEach((c) => {
      c.addEventListener('click', () => blow(c));
      c.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          blow(c);
        }
      });
    });
    blowAll.addEventListener('click', () => candles.forEach((c, i) => setTimeout(() => blow(c), i * 160)));
    relight.addEventListener('click', () => {
      candles.forEach((c) => c.classList.remove('out'));
      wished = false;
      relight.hidden = true;
      blowAll.hidden = false;
      say();
      Sound.blip(4);
    });
    say();
  })();

  // Lá thư
  (() => {
    const env = $('#env'),
      wrap = $('#envWrap'),
      paper = $('#paper'),
      hint = $('#envHint');
    let opened = false,
      skip = false,
      unlocked = false;
    document.addEventListener('candles-out', () => {
      if (unlocked) return;
      unlocked = true;
      env.classList.remove('locked');
      env.removeAttribute('aria-disabled');
      env.setAttribute('aria-label', 'Mở lá thư');
      env.classList.add('unlocking');
      setTimeout(() => env.classList.remove('unlocking'), 700);
      hint.textContent = 'Chạm vào phong thư để mở';
    });
    async function write() {
      const parts = CONFIG.letter.map(fill);
      for (let i = 0; i < parts.length; i++) {
        const p = document.createElement('p');
        if (i === 0) p.className = 'greet';
        else if (i === parts.length - 1) p.className = 'end';
        paper.appendChild(p);
        if (skip || reduce) {
          p.textContent = parts[i];
          continue;
        }
        for (const ch of parts[i]) {
          if (skip) {
            p.textContent = parts[i];
            break;
          }
          p.textContent += ch;
          await sleep(i && i < parts.length - 1 ? 24 : 60);
        }
        if (!skip) await sleep(320);
      }
    }
    env.addEventListener('click', () => {
      if (!unlocked) {
        env.classList.remove('shake');
        void env.offsetWidth;
        env.classList.add('shake');
        hint.classList.remove('nudge');
        void hint.offsetWidth;
        hint.classList.add('nudge');
        return;
      }
      if (opened) return;
      opened = true;
      env.classList.add('open');
      Sound.chime(true);
      const r = env.getBoundingClientRect();
      setTimeout(() => FX.hearts(r.left + r.width / 2, r.top + r.height * 0.25), 650);
      setTimeout(() => wrap.classList.add('fade'), 1500);
      setTimeout(() => {
        wrap.hidden = true;
        paper.hidden = false;
        void paper.offsetWidth;
        paper.classList.add('show');
        write();
      }, 1900);
    });
    paper.addEventListener('click', () => {
      skip = true;
    });
  })();

  // Thẻ lời chúc
  (() => {
    const ICON = {
      flower:
        '<circle cx="12" cy="6.6" r="3.4"/><circle cx="17.1" cy="10.3" r="3.4"/><circle cx="15.2" cy="16.3" r="3.4"/><circle cx="8.8" cy="16.3" r="3.4"/><circle cx="6.9" cy="10.3" r="3.4"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
      heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
      clover:
        '<circle cx="12" cy="7.6" r="3.4"/><circle cx="16.4" cy="12" r="3.4"/><circle cx="12" cy="16.4" r="3.4"/><circle cx="7.6" cy="12" r="3.4"/><path d="M14.5 18.5c1.4 1.6 2.8 2.5 4.6 3"/>',
      cap: '<path d="M2 9.5 12 4.5l10 5-10 5z"/><path d="M6 11.6V16c3.2 2.4 8.8 2.4 12 0v-4.4"/><path d="M21 10v5.5"/>',
      cup: '<path d="M6.5 8.5h11L16 21H8z"/><path d="M5 8.5h14"/><path d="M13 8.5 15 2.5"/><circle cx="10" cy="17.6" r="1" fill="currentColor"/><circle cx="13" cy="18.4" r="1" fill="currentColor"/><circle cx="13.6" cy="15.4" r="1" fill="currentColor"/>',
      star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    };
    const TG = ['#ffd3e2', '#fff0d4', '#ebe0ff'];
    const ul = $('#tags');
    ul.innerHTML = CONFIG.wishes
      .map(
        ([ic, t, w], i) =>
          `<li><button class="tag" type="button" aria-pressed="false" style="--tg:${TG[i % 3]}"><span class="tag-in"><span class="face front"><svg viewBox="0 0 24 24" fill="rgba(255,92,147,.16)" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[ic] || ICON.heart}</svg><b>${esc(t)}</b><small>Chạm để lật</small></span><span class="face back">${esc(w)}</span></span></button></li>`,
      )
      .join('');
    ul.addEventListener('click', (e) => {
      const b = e.target.closest('.tag');
      if (!b) return;
      const on = b.classList.toggle('flip');
      b.setAttribute('aria-pressed', String(on));
      if (on) {
        const r = b.getBoundingClientRect();
        FX.hearts(r.left + r.width / 2, r.top + r.height / 2);
        Sound.blip(Array.from(ul.children).indexOf(b.parentNode));
      }
    });
  })();

  // Pháo hoa cuối trang
  (() => {
    const wall = $('#wall'),
      wallBox = wall.parentElement;
    let wallCols = 0,
      wallTimer = 0;
    function buildWall() {
      const w = wallBox.clientWidth,
        h = wallBox.clientHeight;
      if (!w || !h) return;
      const cols = Math.max(3, Math.min(12, Math.round(w / 190)));
      if (cols !== wallCols) {
        wall.innerHTML = '';
        wallCols = cols;
        wall.style.columnCount = cols;
      }
      let n = wall.children.length,
        guard = 0;
      while (wall.scrollHeight < h && guard++ < 40) {
        let html = '';
        for (let k = 0; k < cols * 2; k++, n++) {
          const [src, iw, ih] = CONFIG.wall[n % CONFIG.wall.length];
          html += `<img src="${esc(src)}" width="${iw}" height="${ih}" alt="" loading="lazy" decoding="async">`;
        }
        wall.insertAdjacentHTML('beforeend', html);
      }
    }
    buildWall();
    const wallObserver = new ResizeObserver(() => {
      clearTimeout(wallTimer);
      wallTimer = setTimeout(buildWall, 150);
    });
    wallObserver.observe(wallBox);
    const title = $('#finale h2');
    if ('IntersectionObserver' in window) {
      const fio = new IntersectionObserver(
        (es) => {
          if (es.some((e) => e.isIntersecting)) {
            fio.disconnect();
            setTimeout(() => FX.show(3), 350);
          }
        },
        { threshold: 0.7 },
      );
      fio.observe(title);
    }
    const reel = $('#reel');
    let musicWasOn = false;
    reel.addEventListener('play', () => {
      document.body.classList.add('watching');
      if (Sound.on) {
        musicWasOn = true;
        Sound.stop();
        setMusic(false);
      }
    });
    const resume = () => {
      document.body.classList.remove('watching');
      if (musicWasOn) {
        musicWasOn = false;
        setMusic(Sound.play());
      }
    };
    reel.addEventListener('pause', resume);
    reel.addEventListener('ended', resume);
    $('#fw').addEventListener('click', () => FX.show(5));
    $('#again').addEventListener('click', () => {
      scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(rewrap, 400);
    });
  })();
})();
