// Motorul cerului: poziții reale (elemente JPL), stele căzătoare și trei scene. Fără biblioteci.
const Cer = (() => {
  const R = Math.PI / 180, mod = x => ((x % 360) + 360) % 360;
  // a, e, i, L, varpi, Omega + variația pe secol (JPL, 1800-2050)
  const EL = {
    mercur: [.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593, .00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081],
    venus: [.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255, .0000039,-.00004107,-.0007889,58517.81538729,.00268329,-.27769418],
    pamant: [1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0, .00000562,-.00004392,-.01294668,35999.37244981,.32327364,0],
    marte: [1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891, .00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343],
    jupiter: [5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909, -.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],
    saturn: [9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448, -.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],
    uranus: [19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503, -.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589],
    neptun: [30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574, .00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664],
    pluto: [39.48211675,.2488273,17.14001206,238.92903833,224.06891629,110.30393684, -.00031596,.0000517,.00004818,145.20780515,-.04062942,-.01183482]
  };
  const J2000 = Date.UTC(2000, 0, 1, 12), zi = (y, m, d) => (Date.UTC(y, m, d, 12) - J2000) / 864e5;
  const helio = (n, d) => {
    const k = EL[n], T = d / 36525, v = i => k[i] + k[i + 6] * T;
    const a = v(0), e = v(1), I = v(2) * R, w = (v(4) - v(5)) * R, O = v(5) * R;
    let M = mod(v(3) - v(4)); if (M > 180) M -= 360; M *= R;
    let E = M + e * Math.sin(M); for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I);
    return [(cw * cO - sw * sO * cI) * x + (-sw * cO - cw * sO * cI) * y, (cw * sO + sw * cO * cI) * x + (-sw * sO + cw * cO * cI) * y];
  };
  const geo = (n, d) => { const e = helio("pamant", d); if (n === "soare") return [-e[0], -e[1]]; const p = helio(n, d); return [p[0] - e[0], p[1] - e[1]]; };
  const lon = (n, d) => {
    if (n === "luna") {
      const L = 218.316 + 13.176396 * d, m = (134.963 + 13.064993 * d) * R, F = (93.272 + 13.22935 * d) * R, D = (297.85 + 12.190749 * d) * R, S = (357.529 + .98560028 * d) * R, s = Math.sin;
      return mod(L + 6.289 * s(m) + 1.274 * s(2 * D - m) + .658 * s(2 * D) + .214 * s(2 * m) - .186 * s(S) - .114 * s(2 * F) + .059 * s(2 * D - 2 * m) + .057 * s(2 * D - S - m) + .053 * s(2 * D + m) + .046 * s(2 * D - S));
    }
    const g = geo(n, d); return mod(Math.atan2(g[1], g[0]) / R + 1.39697 * d / 36525); // + precesia
  };
  const PL = [["soare","☉",1.5],["luna","☽",1.35],["mercur","☿",.85],["venus","♀",1.1],["marte","♂",1],["jupiter","♃",1.3],["saturn","♄",1.15],["uranus","♅",.95],["neptun","♆",.95],["pluto","♇",.8]];
  const ZOD = [..."♈♉♊♋♌♍♎♏♐♑♒♓"], VS = "\uFE0E", SYM = '"Noto Sans Symbols","Apple Symbols","Segoe UI Symbol",serif';
  const LUNI = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  const LUNG = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const ASP = [[60, 3, 0], [90, 4, 1], [120, 4, 0], [180, 5, 1]];
  const aspects = L => { const o = []; for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { let a = Math.abs(L[i] - L[j]); if (a > 180) a = 360 - a; for (const [g, orb, h] of ASP) { const q = Math.abs(a - g); if (q < orb) o.push([i, j, h, 1 - q / orb]); } } return o; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  const start = (cv, onCaption) => {
    const ctx = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W, H, P, T = 0, last = 0, mx = 0, my = 0, sx = 0, sy = 0, stars = [], met = [], nextMet = 1.2, cap = "", glow = {}, heroH = 900;
    const say = (s) => { if (s !== cap) { cap = s; onCaption(s); } };
    const spr = c => glow[c] || (glow[c] = (() => { const o = document.createElement("canvas"); o.width = o.height = 64; const g = o.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c + "cc"); r.addColorStop(.3, c + "44"); r.addColorStop(1, c + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return o; })());
    const halo = (x, y, r, c, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(spr(c), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
    const text = (s, x, y, px, c, a = 1, f = SYM) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.font = px + "px " + f; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); ctx.globalAlpha = 1; };
    const line = (p, c, w, a) => { ctx.beginPath(); let up = true; for (const q of p) { if (!q) { up = true; continue; } up ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]); up = false; } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = a; ctx.stroke(); ctx.globalAlpha = 1; };
    const planet = (x, y, i, k = 1) => { const r = PL[i][2] * k, c = P.pl[i]; halo(x, y, r * 26, c, P.light ? .5 : .9); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * 4.6, 0, 7); ctx.fill(); };

    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      stars = Array.from({ length: Math.min(420, W * H / 3400 | 0) }, () => [rnd() * W, rnd() * H, .35 + Math.pow(rnd(), 4) * 1.7, rnd() * 7, .4 + rnd() * 1.4]);
    };
    const meteor = (x, y, l) => met.push({ x: x ?? W * (.15 + Math.random()), y: y ?? H * (Math.random() * .45 - .08), a: 2.5 + Math.random() * .28, v: 480 + Math.random() * 420, l: l || 130 + Math.random() * 190, t: 0, d: .9 + Math.random() * .7 });
    const sky = dt => {
      ctx.fillStyle = P.star;
      for (const [x, y, r, ph, sp] of stars) { ctx.globalAlpha = (P.light ? .5 : .85) * (.45 + .55 * Math.sin(T * sp + ph) ** 2); ctx.beginPath(); ctx.arc(x + sx * r * 5, y + sy * r * 5, r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (!still && (nextMet -= dt) < 0) { meteor(); if (Math.random() < .25) meteor(); nextMet = 1.4 + Math.random() * 2.6; }
      met = met.filter(m => (m.t += dt) < m.d);
      for (const m of met) {
        const k = m.t / m.d, x = m.x + Math.cos(m.a) * m.v * m.t, y = m.y + Math.sin(m.a) * m.v * m.t, l = m.l * Math.min(1, k * 4), X = x - Math.cos(m.a) * l, Y = y - Math.sin(m.a) * l;
        const g = ctx.createLinearGradient(x, y, X, Y); g.addColorStop(0, P.meteor); g.addColorStop(1, P.meteor + "00"); ctx.globalAlpha = Math.sin(Math.PI * k); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y); ctx.stroke(); halo(x, y, 13, P.meteor, Math.sin(Math.PI * k));
      }
      ctx.globalAlpha = 1;
    };

    // --- 1. Tunelul anului: roata e ziua de azi, iar drumurile planetelor curg prin luni
    const D0 = zi(2027, 0, 1), SPAN = 210, tab = PL.map(([n]) => { const o = []; let p = null; for (let k = 0; k <= 365 + SPAN + 2; k++) { let l = lon(n, D0 + k); if (p !== null) { while (l - p > 180) l -= 360; while (l - p < -180) l += 360; } o.push(l); p = l; } return o; });
    const at = (i, k) => { const f = k | 0; return tab[i][f] + (tab[i][f + 1] - tab[i][f]) * (k - f); };
    const tunel = scroll => {
      const nar = W < 820, S = nar ? Math.min(W * .36, H * .19) : Math.min(W * .165, H * .32), cx = nar ? W * .42 : W * .675, cy = nar ? H * .3 : H * .53;
      const day = (T * 7 + scroll * 130) % 365, yaw = -.78 + Math.sin(T * .13) * .34 + sx * .5, pit = -.2 + Math.sin(T * .1 + 1) * .13 + sy * .35;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), F = 5.4, LEN = 5.2;
      const pr = (x, y, z) => { const X = x * cyw - z * syw, Z = x * syw + z * cyw, Y = y * cp - Z * sp, Q = y * sp + Z * cp, d = F - Q; if (d < .5) return null; const k = F / d; return [cx + X * k * S, cy + Y * k * S, k]; };
      const pol = (l, r, z) => pr(-Math.cos(l * R) * r, Math.sin(l * R) * r, z);
      const ring = (r, z, c, w, a) => { const p = []; for (let i = 0; i <= 96; i++) p.push(pol(i * 3.75, r, z)); line(p, c, w, a); };
      for (let m = 0; m < 20; m++) {
        const k = zi(2027, m, 1) - D0 - day; if (k < 0 || k > SPAN) continue;
        const z = k / SPAN * LEN, a = (1 - k / SPAN) * Math.min(1, k / 8); ring(1, z, P.line, 1, .6 * a);
        const q = pol(270, 1.12, z); if (q && q[2] < 3) text(LUNI[m % 12] + (m % 12 ? "" : " " + (2027 + (m / 12 | 0))), q[0], q[1], Math.min(22, 11 * Math.sqrt(q[2])), P.ink, .85 * a, "Outfit,sans-serif");
      }
      const N = 12, L = PL.map((_, i) => at(i, day)), gr = Array(10).fill(.68), od = [...L.keys()].sort((a, b) => mod(L[a]) - mod(L[b])); od.forEach((p, k) => { if (k && mod(L[p]) - mod(L[od[k - 1]]) < 11) gr[p] = gr[od[k - 1]] > .45 ? gr[od[k - 1]] - .12 : .68; });
      for (let i = 9; i >= 0; i--) for (let s = 0; s < N; s++) {
        const p = []; const Q = i === 1 ? 40 : 14; for (let q = 0; q <= Q; q++) { const k = (s + q / Q) / N * SPAN; p.push(pol(at(i, day + k), .8, k / SPAN * LEN)); }
        line(p, P.pl[i], (i === 1 ? .8 : 1.7) * (1 + s * .07), (i === 1 ? .4 : .92) * Math.pow(1 - s / N, 1.1));
      }
      ring(1.0, 0, P.line, 3, 1); ring(1.22, 0, P.line, 1.6, .9); ring(.8, 0, P.line, 1.2, .7); ring(.96, 0, P.line, .8, .5);
      for (let k = 0; k < 72; k++) line([pol(k * 5, 1, 0), pol(k * 5, k % 6 ? 1.035 : 1.22, 0)], P.line, 1, k % 6 ? .5 : .75);
      ZOD.forEach((g, k) => { const q = pol(k * 30 + 15, 1.11, 0); if (q) text(g + VS, q[0], q[1], S * .135 * q[2], P.ink, .95); });
      for (const [i, j, h, f] of aspects(L.map(mod))) line([pol(L[i], .8, 0), pol(L[j], .8, 0)], h ? P.hard : P.easy, 1.7, .35 + .6 * f);
      L.forEach((l, i) => { const q = pol(l, .8, 0), g = pol(l, gr[i], 0); if (q) { planet(q[0], q[1], i, .95); text(PL[i][1] + VS, g[0], g[1], S * .1, P.ink, .95); } });
      const dt = new Date(Date.UTC(2027, 0, 1 + (day | 0))); say("The sky on " + dt.getUTCDate() + " " + LUNG[dt.getUTCMonth()] + " 2027");
    };

    const frame = now => {
      const dt = still ? 0 : Math.min((now - (last || now)) / 1000, .05); last = now; T += dt; sx += (mx - sx) * .05; sy += (my - sy) * .05;
      const sc = scrollY / innerHeight; ctx.clearRect(0, 0, W, H); sky(dt);
      if (scrollY < heroH) {
        ctx.save(); ctx.translate(0, -scrollY); ctx.beginPath(); ctx.rect(0, 0, W, heroH); ctx.clip(); tunel(sc); ctx.restore();
        // desenul se stinge spre marginea de jos a primului ecran, ca să nu calce peste textul următor
        const y = heroH - scrollY, g = ctx.createLinearGradient(0, y - 110, 0, y); g.addColorStop(0, "#0000"); g.addColorStop(1, "#000"); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = g; ctx.fillRect(0, y - 110, W, 110); ctx.globalCompositeOperation = "source-over";
      }
      if (!still) requestAnimationFrame(frame);
    };
    const measure = () => { heroH = cv.parentNode.querySelector('.hero').offsetHeight; };
    const once = () => still && requestAnimationFrame(frame);
    addEventListener("resize", () => { size(); measure(); once(); }); addEventListener("scroll", once, { passive: true });
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    size(); if (still) T = 20;
    return { set(pal) { P = pal; measure(); document.fonts?.ready.then(() => { measure(); once(); }); requestAnimationFrame(frame); } };
  };
  return { start, lon, zi };
})();
{
  const $ = i => document.getElementById(i);
  Cer.start($("cer"), s => $("cap").textContent = s).set({ n: "Turcoaz și aramă", sw: "linear-gradient(135deg,#35b4e6,#a81fb0 50%,#e8842c)", ink: "#f5fbff", line: "#ffc793", star: "#ffffff", meteor: "#fff0dc", easy: "#6fd4f7", hard: "#ff9a4a", band: "#0a071099", pl: ["#ffd36b","#ffffff","#a6ecff","#f59cf0","#ff6b4a","#ffc48a","#e4d6c4","#6ff0e6","#79b6ff","#cfae9a"] });
  // sub primul ecran, nebuloasa se domolește ca textul să rămână ușor de citit
  const dim = () => $("neb").style.setProperty("--vis", Math.max(.34, 1 - scrollY / innerHeight * .75).toFixed(2));
  addEventListener("scroll", dim, { passive: true }); dim();
}
