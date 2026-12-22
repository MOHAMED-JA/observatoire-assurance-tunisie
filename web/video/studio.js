// Studio de la vidéo du mois : dessine l'image au temps t (fonction pure de t) sur un canevas 1920×1080.
// Chargé par scripts/monthly-video.mjs, qui fournit le scénario (window.SC), la chronologie (window.TL) et les
// captures réelles du site, puis appelle window.renderAt(t) pour chaque image.
/* global SC, TL */
(() => {
  const W = 1920, H = 1080;
  const cv = document.getElementById("c");
  const ctx = cv.getContext("2d");
  const C = { bg: "#0a1a3f", bg2: "#050c1d", ink: "#e8eefb", ink2: "#a9b8d8", acc: "#6e9bff", acc2: "#a9c2ff", flag: "#e70013", good: "#53c556", bad: "#eb6263", card: "rgba(19,40,90,0.72)", line: "rgba(232,238,251,0.12)" };
  const DISPLAY = '"Unbounded Variable", sans-serif', SANS = '"IBM Plex Sans", sans-serif';
  const IMG = {};
  let MAP = null;   // contours des gouvernorats (lib/tunisia-map.json)
  const nf = (v, d) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

  // ——— outils ———
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function font(size, w = 400, fam = SANS) { ctx.font = `${w} ${size}px ${fam}`; }
  function text(s, x, y, { size = 32, w = 400, fam = SANS, color = C.ink, align = "left", alpha = 1, base = "alphabetic" } = {}) {
    ctx.save(); ctx.globalAlpha *= alpha; font(size, w, fam); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y); ctx.restore();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function card(x, y, w, h, alpha = 1) {
    ctx.save(); ctx.globalAlpha *= alpha; rrect(x, y, w, h, 28); ctx.fillStyle = C.card; ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  function wrap(s, maxW, size, w = 400, fam = SANS) {
    font(size, w, fam); const out = []; let line = "";
    for (const word of s.split(/\s+/)) { const t = line ? `${line} ${word}` : word; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line); return out;
  }
  // entrée et sortie d'une scène : fondu + glissement
  function inOut(u, dur, k = 0.55) { return Math.min(ease(u / k), ease((dur - u) / k)); }

  // ——— fond : dégradé nuit, grille en perspective, particules (déterministes) ———
  function background(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg); g.addColorStop(1, C.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.72, H * 0.2, 0, W * 0.72, H * 0.2, 900);
    rg.addColorStop(0, "rgba(110,155,255,0.20)"); rg.addColorStop(1, "rgba(110,155,255,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = "rgba(110,155,255,0.10)"; ctx.lineWidth = 1.5;
    const hz = H * 0.62, off = (t * 40) % 80;
    for (let i = 0; i < 14; i++) { const y = hz + Math.pow((i * 80 + off) / 1100, 1.8) * (H - hz) * 2.2; if (y > H) break; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let i = -16; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 40, hz); ctx.lineTo(W / 2 + i * 260, H); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < 90; i++) {
      const x = (hash(i) * W + t * (8 + hash(i + 3) * 18)) % W, y = hash(i + 7) * H * 0.7;
      const a = 0.25 + 0.5 * Math.abs(Math.sin(t * (0.6 + hash(i + 9)) + i));
      ctx.fillStyle = `rgba(169,194,255,${a * 0.6})`; ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 11) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function logo(x, y, s, alpha = 1) {
    if (!IMG.logo) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(IMG.logo, x - s / 2, y - s / 2, s, s); ctx.restore();
  }

  // capture réelle du site dans un cadre de navigateur, avec zoom lent
  function browser(img, x, y, w, h, u, { scroll = 0.25, alpha = 1, url = "" } = {}) {
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
    rrect(x, y, w, h, 22); ctx.fillStyle = "#0e1a33"; ctx.fill(); ctx.shadowColor = "transparent";
    rrect(x, y, w, 52, { upperLeft: 22, upperRight: 22, lowerLeft: 0, lowerRight: 0 }); ctx.fillStyle = "#16264a"; ctx.fill();
    ["#ec4647", "#f2a600", "#0aac23"].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 30 + i * 26, y + 26, 7, 0, Math.PI * 2); ctx.fill(); });
    rrect(x + 120, y + 12, w - 240, 28, 14); ctx.fillStyle = "rgba(232,238,251,0.08)"; ctx.fill();
    text(url, x + w / 2, y + 32, { size: 17, color: C.ink2, align: "center" });
    if (img) {
      ctx.save(); rrect(x, y + 52, w, h - 52, { upperLeft: 0, upperRight: 0, lowerLeft: 22, lowerRight: 22 }); ctx.clip();
      const sc = w / img.width, ih = img.height * sc, vh = h - 52;
      const z = 1 + 0.06 * u / 8, dy = Math.max(0, ih - vh) * clamp(scroll * u / 8);
      ctx.translate(x + w / 2, y + 52); ctx.scale(z, z);
      ctx.drawImage(img, -w / 2, -dy, w, ih); ctx.restore();
    }
    ctx.restore();
  }

  function heading(kicker, title, u, dur) {
    const a = inOut(u, dur);
    text(kicker.toUpperCase(), 140, 190 - 20 * (1 - a), { size: 24, w: 600, color: C.acc, alpha: a });
    text(title, 140, 262 - 20 * (1 - a), { size: 64, w: 600, fam: DISPLAY, alpha: a });
  }
  function source(s, a) { text(`Source : ${s}`, 140, 918, { size: 22, color: C.ink2, alpha: a }); }

  // une tuile de chiffre : libellé, valeur qui monte, unité, précision ; la taille s'adapte à la largeur
  function tuile(c, x, y, w, h, u, alpha) {
    const k = ease(u / 0.6), a = alpha * k, yy = y + 24 * (1 - k), pad = w > 420 ? 40 : 28;
    card(x, yy, w, h, a);
    const lib = wrap(c.libelle, w - 2 * pad, 25, 600);
    lib.slice(0, 2).forEach((l, i) => text(l, x + pad, yy + 48 + i * 31, { size: 25, w: 600, color: C.ink2, alpha: a }));
    const v = nf(c.valeur * easeIO(u / 1.3), c.decimales), full = nf(c.valeur, c.decimales);
    let size = Math.min(96, h * 0.3), wu = 0;
    font(28); wu = c.unite ? ctx.measureText(c.unite).width + 14 : 0;
    for (; size > 34; size -= 2) { font(size, 600, DISPLAY); if (ctx.measureText(full).width + wu <= w - 2 * pad) break; }
    font(size, 600, DISPLAY); const wv = ctx.measureText(full).width, base = yy + h * 0.7;
    text(v, x + pad, base, { size, w: 600, fam: DISPLAY, alpha: a });
    if (c.unite) text(c.unite, x + pad + wv + 14, base, { size: 28, color: C.acc2, alpha: a });
    const [n] = wrap(c.note, w - 2 * pad, 22); if (n) text(n, x + pad, yy + h - 26, { size: 22, color: C.ink2, alpha: a });
  }

  // une série en barres ou en ligne ; première, dernière et quelques étiquettes d'axe, valeur du dernier point
  function serie(s, x, y, w, h, u, alpha, { forme, dec }) {
    const n = s.length, vs = s.map((p) => p.v).filter((v) => v !== null), max = Math.max(...vs), min = forme === "barres" ? 0 : Math.min(...vs) * 0.9, top = max + (max - min) * 0.14;
    const base = y + h - 40, Y = (v) => base - ((v - min) / (top - min || 1)) * (h - 40);
    const lab = (i, X) => text(s[i].x.replace(/^(\d{4})-(\d{2})$/, "$2/$1"), X, base + 14, { size: 22, color: C.ink2, align: "center", alpha, base: "top" });
    const fin = alpha * ease((u - 2.4) / 0.5);
    if (forme === "barres") {
      const step = w / n, bw = step * 0.62;
      s.forEach((p, i) => {
        if (p.v === null) { lab(i, x + i * step + step / 2); text("n.d.", x + i * step + step / 2, base - 12, { size: 22, color: C.ink2, align: "center", alpha }); return; }
        const k = easeIO((u - 0.5 - i * 0.12) / 0.9), hh = Math.max(1, (base - Y(p.v)) * k), X = x + i * step + (step - bw) / 2;
        ctx.save(); ctx.globalAlpha = alpha * (i === n - 1 ? 1 : 0.55); rrect(X, base - hh, bw, hh, { upperLeft: 8, upperRight: 8, lowerLeft: 0, lowerRight: 0 }); ctx.fillStyle = C.acc; ctx.fill(); ctx.restore();
        if (n <= 6 || i % 3 === (n - 1) % 3) lab(i, X + bw / 2);
        if (i === n - 1 || i === 0) text(nf(p.v, dec), X + bw / 2, Y(p.v) - 14, { size: 26, w: 600, align: "center", alpha: fin });
      });
      return;
    }
    const X = (i) => x + 24 + (i / Math.max(1, n - 1)) * (w - 70), prog = easeIO((u - 0.6) / 2.4);
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.rect(x, y - 40, w * prog + 14, h + 40); ctx.clip();
    const path = () => { ctx.beginPath(); s.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.v)) : ctx.moveTo(X(i), Y(p.v)))); };
    const grd = ctx.createLinearGradient(0, y, 0, base); grd.addColorStop(0, "rgba(110,155,255,0.35)"); grd.addColorStop(1, "rgba(110,155,255,0)");
    path(); ctx.lineTo(X(n - 1), base); ctx.lineTo(X(0), base); ctx.closePath(); ctx.fillStyle = grd; ctx.fill();
    path(); ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
    if (n <= 15) s.forEach((p, i) => { ctx.beginPath(); ctx.arc(X(i), Y(p.v), i === n - 1 ? 11 : 6, 0, Math.PI * 2); ctx.fillStyle = i === n - 1 ? "#fff" : C.acc; ctx.fill(); });
    ctx.restore();
    const ticks = n <= 15 ? s.map((_, i) => i).filter((i) => (n - 1 - i) % 3 === 0) : [0, Math.round((n - 1) / 3), Math.round((2 * (n - 1)) / 3), n - 1];
    ticks.forEach((i) => lab(i, X(i)));
    text(nf(s[n - 1].v, dec), X(n - 1) + 20, Y(s[n - 1].v) - 24, { size: 28, w: 600, align: "right", alpha: fin });
    text(nf(s[0].v, dec), X(0) - 10, Y(s[0].v) - 24, { size: 24, w: 600, color: C.ink2, alpha: fin });
  }

  // ——— scènes (une par `type` du scénario) ———
  const S = {
    intro(sc, u, dur) {
      const a = inOut(u, dur, 0.4), k = ease(u / 1.1);
      logo(W / 2, 380 - 30 * (1 - k), 220 * (0.7 + 0.3 * k), a);
      text("Observatoire Assurance Tunisie", W / 2, 560, { size: 34, w: 600, color: C.acc2, align: "center", alpha: a * ease((u - 0.3) / 0.6) });
      text("L'assurance en Tunisie", W / 2, 680, { size: 92, w: 600, fam: DISPLAY, align: "center", alpha: a * ease((u - 0.6) / 0.6) });
      const m = `Le point de ${sc.mois}`;
      text(m, W / 2, 770, { size: 46, align: "center", color: C.ink2, alpha: a * ease((u - 1.0) / 0.6) });
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.flag; ctx.fillRect(W / 2 - 60 * ease((u - 1.2) / 0.6), 820, 120 * ease((u - 1.2) / 0.6), 6); ctx.restore();
    },
    sommaire(sc, u, dur) {
      heading("Au programme", "Ce mois-ci dans la vidéo", u, dur);
      const a = inOut(u, dur), rows = Math.ceil(sc.lignes.length / 2);
      sc.lignes.forEach((l, i) => {
        const k = ease((u - 0.3 - i * 0.18) / 0.5), x = 140 + Math.floor(i / rows) * 840, y = 350 + (i % rows) * 128;
        card(x + 30 * (1 - k), y, 800, 104, a * k);
        ctx.save(); ctx.globalAlpha = a * k; ctx.fillStyle = C.acc; ctx.fillRect(x + 30 * (1 - k) + 32, y + 32, 6, 40); ctx.restore();
        text(l, x + 30 * (1 - k) + 64, y + 63, { size: 32, w: 600, alpha: a * k });
      });
    },
    primes(sc, u, dur) {
      heading("Le marché", `Primes du secteur en ${sc.annee}`, u, dur);
      const a = inOut(u, dur), k = easeIO((u - 0.4) / 2.2);
      card(140, 330, 720, 520, a);
      text(nf(sc.valeur * k, 0), 200, 520, { size: 140, w: 600, fam: DISPLAY, alpha: a });
      text("millions de dinars", 204, 586, { size: 36, color: C.ink2, alpha: a });
      if (sc.croissance !== null) {
        const up = sc.croissance >= 0, b = a * ease((u - 2.4) / 0.5);
        ctx.save(); ctx.globalAlpha = b; rrect(200, 626, 420, 78, 39); ctx.fillStyle = up ? "rgba(83,197,86,0.16)" : "rgba(235,98,99,0.16)"; ctx.fill(); ctx.restore();
        text(`${up ? "▲ +" : "▼ −"}${nf(Math.abs(sc.croissance), 1)} % sur un an`, 230, 678, { size: 34, w: 600, color: up ? C.good : C.bad, alpha: b });
      }
      if (sc.parHabitant !== null) {
        const b = a * ease((u - 3.2) / 0.5);
        text(`${nf(sc.parHabitant, 0)} DT`, 204, 790, { size: 46, w: 600, fam: DISPLAY, alpha: b });
        font(46, 600, DISPLAY); const w = ctx.measureText(`${nf(sc.parHabitant, 0)} DT`).width;
        text("de primes par habitant", 224 + w, 788, { size: 28, color: C.ink2, alpha: b });
      }
      card(920, 330, 860, 520, a);
      serie(sc.serie.map((p) => ({ x: String(p.annee), v: p.valeur })), 960, 380, 780, 420, u, a, { forme: "ligne", dec: 0 });
      source(sc.source, a);
    },
    // classement en barres : parts de marché, branches, sociétés cotées
    barres(sc, u, dur) {
      heading(sc.sur, sc.titre, u, dur);
      const a = inOut(u, dur), n = sc.barres.length, step = Math.min(82, 500 / n), h = Math.min(50, step - 14), max = Math.max(...sc.barres.map((b) => b.valeur));
      const evo = sc.barres.some((b) => b.variation !== undefined && b.variation !== null), full = evo ? 560 : 860;
      sc.barres.forEach((b, i) => {
        const y = 318 + i * step, k = easeIO((u - 0.4 - i * 0.14) / 1.1), mid = y + h / 2 + 11;
        text(String(i + 1), 190, mid, { size: 28, w: 600, fam: DISPLAY, color: C.ink2, alpha: a, align: "right" });
        text(b.nom, 220, mid, { size: 30, w: 600, alpha: a });
        const w = Math.max(2, full * (b.valeur / max) * k);
        ctx.save(); ctx.globalAlpha = a; rrect(740, y, w, h, Math.min(12, w / 2)); ctx.fillStyle = b.couleur ?? C.acc; ctx.fill();
        if (b.couleur) { ctx.strokeStyle = "rgba(232,238,251,0.35)"; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore();
        text(b.etiquette, 760 + w, mid, { size: 28, w: 600, alpha: a * clamp((k - 0.5) * 2) });
        if (b.variation !== undefined && b.variation !== null) {
          const up = b.variation >= 0;
          text(`${up ? "▲ +" : "▼ −"}${nf(Math.abs(b.variation), 1)} %`, 1780, mid, { size: 28, w: 600, align: "right", color: up ? C.good : C.bad, alpha: a * ease((u - 1.4 - i * 0.14) / 0.5) });
        }
      });
      if (sc.pied) text(sc.pied, 140, 866, { size: 25, color: C.acc2, alpha: a * ease((u - 2) / 0.6) });
      source(sc.source, a);
    },
    // une branche ou les taux : courbe à gauche, quatre tuiles à droite
    fiche(sc, u, dur) {
      heading(sc.sur, sc.titre, u, dur);
      const a = inOut(u, dur);
      card(140, 330, 860, 540, a);
      text(sc.serieTitre, 184, 386, { size: 26, w: 600, color: C.ink2, alpha: a });
      serie(sc.serie, 184, 430, 772, 390, u, a, { forme: sc.forme, dec: sc.forme === "ligne" ? 2 : 0 });
      const deux = sc.tuiles.length > 2, w = deux ? 370 : 780, h = 260;
      sc.tuiles.forEach((c, i) => tuile(c, 1040 + (deux ? (i % 2) * (w + 20) : 0), 330 + (deux ? Math.floor(i / 2) : i) * (h + 20), w, h, u - 0.6 - i * 0.45, a));
      source(sc.source, a);
    },
    tuiles(sc, u, dur) {
      heading(sc.sur, sc.titre, u, dur);
      const a = inOut(u, dur), n = sc.cartes.length, cw = (W - 280 - (n - 1) * 30) / n;
      sc.cartes.forEach((c, i) => tuile(c, 140 + i * (cw + 30), 380, cw, 380, u - 0.3 - i * 0.4, a));
      if (sc.pied) text(sc.pied, 140, 850, { size: 25, color: C.acc2, alpha: a * ease((u - 2) / 0.6) });
      source(sc.source, a);
    },
    // carte des agents : une teinte, du clair au soutenu selon le nombre
    carte(sc, u, dur) {
      heading("Le réseau", sc.titre, u, dur);
      const a = inOut(u, dur), max = sc.gouvernorats[0].total, by = Object.fromEntries(sc.gouvernorats.map((g) => [g.code, g.total]));
      sc.gouvernorats.slice(0, 9).forEach((g, i) => {
        const y = 330 + i * 58, k = easeIO((u - 0.5 - i * 0.12) / 1), w = Math.max(2, 560 * (g.total / max) * k);
        text(g.nom, 140, y + 30, { size: 29, w: 600, alpha: a });
        ctx.save(); ctx.globalAlpha = a; rrect(400, y, w, 40, Math.min(10, w / 2)); ctx.fillStyle = C.acc; ctx.fill(); ctx.restore();
        text(nf(g.total * k, 0), 416 + w, y + 30, { size: 28, w: 600, alpha: a });
      });
      if (MAP) {
        const s = 850 / MAP.pays.height, x0 = 1290, y0 = 90;
        ctx.save(); ctx.translate(x0, y0); ctx.scale(s, s);
        MAP.pays.shapes.forEach((g, i) => {
          const v = by[g.code] ?? 0, k = ease((u - 0.3 - i * 0.04) / 0.6);
          ctx.globalAlpha = a * k; const p = new Path2D(g.d);
          ctx.fillStyle = C.card; ctx.fill(p); ctx.globalAlpha = a * k * (0.15 + 0.85 * Math.sqrt(v / max)); ctx.fillStyle = C.acc; ctx.fill(p);
          ctx.globalAlpha = a * k; ctx.strokeStyle = "#0a1a3f"; ctx.lineWidth = 1.2; ctx.stroke(p);
        });
        ctx.restore();
        text("Plus la teinte est vive, plus il y a d'agents", 1240, 890, { size: 22, color: C.ink2, align: "right", alpha: a });
      }
      source(sc.source, a);
    },
    // comparaison de pays : une courbe par pays, nommée à son extrémité
    lignes(sc, u, dur) {
      heading(sc.sur, sc.titre, u, dur);
      const a = inOut(u, dur), cols = [C.acc, "#f2b84b", "#5fd0b5"], x0 = 220, x1 = 1400, y0 = 820, y1 = 380;
      card(140, 330, 1640, 550, a);
      const max = Math.ceil(Math.max(...sc.pays.flatMap((p) => p.valeurs.filter((v) => v !== null))));
      const n = sc.annees.length, X = (i) => x0 + (i / Math.max(1, n - 1)) * (x1 - x0), Y = (v) => y0 - (v / max) * (y0 - y1);
      for (let g = 0; g <= max; g++) {
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, Y(g)); ctx.lineTo(x1, Y(g)); ctx.stroke(); ctx.restore();
        text(`${g} %`, x0 - 16, Y(g) + 8, { size: 22, color: C.ink2, align: "right", alpha: a });
      }
      sc.annees.forEach((y, i) => { if ((n - 1 - i) % 2 === 0) text(String(y), X(i), y0 + 14, { size: 22, color: C.ink2, align: "center", alpha: a, base: "top" }); });
      const prog = easeIO((u - 0.5) / 2.4);
      sc.pays.forEach((p, j) => {
        ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(x0 - 20, 330, (x1 - x0 + 40) * prog, 550); ctx.clip();
        ctx.beginPath(); let up = true, li = 0;
        p.valeurs.forEach((v, i) => { if (v === null) { up = true; return; } if (up) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); up = false; li = i; });
        ctx.strokeStyle = cols[j]; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
        ctx.beginPath(); ctx.arc(X(li), Y(p.valeurs[li]), 10, 0, Math.PI * 2); ctx.fillStyle = cols[j]; ctx.fill(); ctx.restore();
        const b = a * ease((u - 2.6) / 0.5), v = nf(p.valeurs[li], 2);
        ctx.save(); ctx.globalAlpha = b; ctx.fillStyle = cols[j]; ctx.beginPath(); ctx.arc(1440, Y(p.valeurs[li]) - 4, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        text(`${p.nom} ${v} %`, 1462, Y(p.valeurs[li]) + 8, { size: 32, w: 600, alpha: b });
        if (li !== n - 1) text(`en ${sc.annees[li]}`, 1462, Y(p.valeurs[li]) + 42, { size: 22, color: C.ink2, alpha: b });
      });
      source(sc.source, a);
    },
    liste(sc, u, dur) {
      heading(sc.sur, sc.titre, u, dur);
      const a = inOut(u, dur), h = sc.lignes.length > 4 ? 74 : 110, step = h + 18;
      sc.lignes.forEach((l, i) => {
        const k = ease((u - 0.5 - i * 0.4) / 0.5), y = 340 + i * step, mid = y + h / 2;
        card(140, y, 860, h, a * k);
        ctx.save(); ctx.globalAlpha = a * k; ctx.fillStyle = C.good; ctx.beginPath(); ctx.arc(186, mid, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#06240a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(178, mid + 1); ctx.lineTo(185, mid + 8); ctx.lineTo(196, mid - 7); ctx.stroke(); ctx.restore();
        const ls = wrap(l, 760, 28).slice(0, h > 100 ? 2 : 1);
        ls.forEach((t, j) => text(t, 222, mid + 10 + (j - (ls.length - 1) / 2) * 36, { size: 28, alpha: a * k }));
      });
      browser(IMG[sc.capture], 1060, 330, 720, 560, u, { alpha: a * ease((u - 0.3) / 0.6), url: sc.capture });
      if (sc.source) source(sc.source, a);
    },
    decouvrir(sc, u, dur) {
      const a = inOut(u, dur), k = easeIO(u / 1.4);
      browser(IMG.feature, 140 + 60 * (1 - k), 120, 1100, 760, u, { scroll: 0.15, alpha: a, url: sc.titre });
      text("À DÉCOUVRIR", 1320, 380, { size: 24, w: 600, color: C.acc, alpha: a * ease((u - 0.5) / 0.5) });
      wrap(sc.titre, 480, 54, 600, DISPLAY).forEach((l, i) => text(l, 1320, 460 + i * 66, { size: 54, w: 600, fam: DISPLAY, alpha: a * ease((u - 0.7) / 0.5) }));
      wrap(sc.desc, 480, 32).forEach((l, i) => text(l, 1320, 640 + i * 44, { size: 32, color: C.ink2, alpha: a * ease((u - 1.0) / 0.5) }));
    },
    outro(sc, u, dur) {
      const a = Math.min(ease(u / 0.5), ease((dur - u) / 0.9));
      logo(W / 2, 330, 180, a);
      text("Toutes les données et leurs sources", W / 2, 520, { size: 58, w: 600, fam: DISPLAY, align: "center", alpha: a });
      const k = ease((u - 0.5) / 0.6);
      ctx.save(); ctx.globalAlpha = a * k; font(40, 600); const tw = ctx.measureText(sc.url).width + 80; rrect(W / 2 - tw / 2, 590, tw, 84, 42); ctx.fillStyle = C.acc; ctx.fill(); ctx.restore();
      text(sc.url, W / 2, 646, { size: 40, w: 600, color: "#070f22", align: "center", alpha: a * k });
      text("Gratuit · français, arabe et anglais · sources officielles vérifiables", W / 2, 760, { size: 30, color: C.ink2, align: "center", alpha: a * ease((u - 0.9) / 0.6) });
      text(`Vidéo générée automatiquement le ${new Date(SC.genere_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Tunis" })}`, W / 2, 850, { size: 24, color: C.ink2, align: "center", alpha: a * 0.8 });
    },
  };

  // sous-titres incrustés (vidéo souvent lue sans le son sur LinkedIn)
  function captions(t) {
    const c = TL.cues.find((q) => t >= q.start && t < q.end);
    if (!c) return;
    const a = Math.min(ease((t - c.start) / 0.15), ease((c.end - t) / 0.15));
    const lines = wrap(c.text, 1400, 36, 600);
    const h = lines.length * 48 + 30, y = H - 44 - h;
    ctx.save(); ctx.globalAlpha = a * 0.82; font(36, 600); const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(W / 2 - w / 2, y, w, h, 18); ctx.fillStyle = "rgba(5,12,29,0.85)"; ctx.fill(); ctx.restore();
    lines.forEach((l, i) => text(l, W / 2, y + 52 + i * 48, { size: 36, w: 600, align: "center", alpha: a }));
  }

  window.renderAt = (t) => {
    ctx.clearRect(0, 0, W, H);
    background(t);
    for (const s of TL.scenes) {
      if (t < s.start - 0.001 || t >= s.start + s.dur) continue;
      S[SC.scenes[s.index].type](SC.scenes[s.index], t - s.start, s.dur);
    }
    if (TL.scenes[0] && t > TL.scenes[0].dur - 0.2 && t < TL.total - TL.scenes.at(-1).dur) {
      logo(80, 70, 56, 0.9); text("Observatoire Assurance Tunisie", 120, 80, { size: 22, w: 600, color: C.ink2 });
      ctx.fillStyle = "rgba(110,155,255,0.25)"; ctx.fillRect(0, H - 6, W, 6); ctx.fillStyle = C.acc; ctx.fillRect(0, H - 6, W * (t / TL.total), 6);
    }
    if (TL.subtitles) captions(t);
  };

  window.loadAssets = async (caps) => {
    await Promise.all([new FontFace("Unbounded Variable", "url(unbounded.woff2)", { weight: "200 900" }).load(), new FontFace("IBM Plex Sans", "url(plex-400.woff2)", { weight: "400" }).load(), new FontFace("IBM Plex Sans", "url(plex-600.woff2)", { weight: "600" }).load()]
      .map((p) => p.then((f) => document.fonts.add(f))));
    const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    IMG.logo = await load("logo.svg");
    for (const c of caps) IMG[c.id] = await load(c.src);
    MAP = await (await fetch("tunisia-map.json")).json();
    return true;
  };
})();
