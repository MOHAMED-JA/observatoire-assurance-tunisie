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

  // ——— scènes ———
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
    primes(sc, u, dur) {
      heading("Le marché", `Primes du secteur en ${sc.annee}`, u, dur);
      const a = inOut(u, dur), k = easeIO((u - 0.4) / 2.2);
      card(140, 330, 720, 520, a);
      text(nf(sc.valeur * k, 0), 200, 560, { size: 150, w: 600, fam: DISPLAY, alpha: a });
      text("millions de dinars", 204, 630, { size: 38, color: C.ink2, alpha: a });
      if (sc.croissance !== null) {
        const up = sc.croissance >= 0, b = a * ease((u - 2.4) / 0.5);
        ctx.save(); ctx.globalAlpha = b; rrect(200, 690, 420, 84, 42); ctx.fillStyle = up ? "rgba(83,197,86,0.16)" : "rgba(235,98,99,0.16)"; ctx.fill(); ctx.restore();
        text(`${up ? "▲ +" : "▼ "}${nf(sc.croissance, 1)} % sur un an`, 230, 746, { size: 36, w: 600, color: up ? C.good : C.bad, alpha: b });
      }
      // courbe des 10 dernières années
      const s = sc.serie, x0 = 960, y0 = 820, cw = 820, ch = 440;
      card(920, 330, 900, 520, a);
      const max = Math.max(...s.map((p) => p.valeur)) * 1.08, min = Math.min(...s.map((p) => p.valeur)) * 0.9;
      const X = (i) => x0 + 20 + (i / Math.max(1, s.length - 1)) * (cw - 40), Y = (v) => y0 - ((v - min) / (max - min)) * (ch - 60);
      const prog = easeIO((u - 0.6) / 2.6);
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(x0, 330, (cw + 20) * prog, 520); ctx.clip();
      const grd = ctx.createLinearGradient(0, Y(max), 0, y0); grd.addColorStop(0, "rgba(110,155,255,0.35)"); grd.addColorStop(1, "rgba(110,155,255,0)");
      ctx.beginPath(); s.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.valeur)) : ctx.moveTo(X(i), Y(p.valeur)))); ctx.lineTo(X(s.length - 1), y0); ctx.lineTo(X(0), y0); ctx.closePath(); ctx.fillStyle = grd; ctx.fill();
      ctx.beginPath(); s.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.valeur)) : ctx.moveTo(X(i), Y(p.valeur)))); ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
      s.forEach((p, i) => { ctx.beginPath(); ctx.arc(X(i), Y(p.valeur), i === s.length - 1 ? 11 : 6, 0, Math.PI * 2); ctx.fillStyle = i === s.length - 1 ? "#fff" : C.acc; ctx.fill(); });
      ctx.restore();
      s.forEach((p, i) => { if (i === 0 || i === s.length - 1 || i % 3 === 0) text(String(p.annee), X(i), y0 + 14, { size: 22, color: C.ink2, align: "center", alpha: a, base: "top" }); });
      source(sc.source, a);
    },
    top(sc, u, dur) {
      heading("Parts de marché", `Les premières compagnies en ${sc.annee}`, u, dur);
      const a = inOut(u, dur), max = sc.societes[0].part;
      sc.societes.forEach((s, i) => {
        const y = 340 + i * 96, k = easeIO((u - 0.4 - i * 0.18) / 1.2);
        text(String(i + 1), 160, y + 46, { size: 34, w: 600, fam: DISPLAY, color: C.ink2, alpha: a });
        text(s.nom, 220, y + 46, { size: 34, w: 600, alpha: a });
        ctx.save(); ctx.globalAlpha = a; rrect(760, y + 8, Math.max(1, 900 * (s.part / max) * k), 56, 14); ctx.fillStyle = s.couleur; ctx.fill(); ctx.strokeStyle = "rgba(232,238,251,0.35)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
        text(`${nf(s.part * k, 1)} %`, 780 + 900 * (s.part / max) * k, y + 48, { size: 32, w: 600, alpha: a * clamp(k * 2) });
      });
      source(sc.source, a);
    },
    indicateurs(sc, u, dur) {
      heading("Repères", "Le secteur et l'économie", u, dur);
      const a = inOut(u, dur), n = sc.cartes.length, cw = (W - 280 - (n - 1) * 40) / n;
      sc.cartes.forEach((c, i) => {
        const k = ease((u - 0.3 - i * 0.35) / 0.7), x = 140 + i * (cw + 40), y = 360 + 40 * (1 - k);
        card(x, y, cw, 420, a * k);
        text(c.libelle, x + 44, y + 80, { size: 30, w: 600, color: C.ink2, alpha: a * k });
        const d = c.valeur < 10 ? 2 : 1;
        text(nf(c.valeur * easeIO((u - 0.3 - i * 0.35) / 1.4), d), x + 44, y + 250, { size: 120, w: 600, fam: DISPLAY, alpha: a * k });
        text(c.unite, x + 48, y + 310, { size: 34, color: C.acc2, alpha: a * k });
        text(c.note, x + 48, y + 370, { size: 24, color: C.ink2, alpha: a * k });
      });
    },
    nouveautes(sc, u, dur) {
      heading(sc.recentes ? "Dernières publications" : "Nouveautés du mois", sc.recentes ? `Parues en ${sc.depuis}` : `${sc.total} publication${sc.total > 1 ? "s" : ""} officielle${sc.total > 1 ? "s" : ""} ce mois-ci`, u, dur);
      const a = inOut(u, dur);
      sc.lignes.forEach((l, i) => {
        const k = ease((u - 0.5 - i * 0.4) / 0.5), y = 340 + i * 92;
        card(140, y, 860, 74, a * k);
        ctx.save(); ctx.globalAlpha = a * k; ctx.fillStyle = C.good; ctx.beginPath(); ctx.arc(186, y + 37, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#06240a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(178, y + 38); ctx.lineTo(185, y + 45); ctx.lineTo(196, y + 30); ctx.stroke(); ctx.restore();
        const [first] = wrap(l, 760, 28); text(first, 222, y + 47, { size: 28, alpha: a * k });
      });
      browser(IMG.nouveautes, 1060, 330, 720, 560, u, { alpha: a * ease((u - 0.3) / 0.6), url: "nouveautes" });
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
      text("Gratuit · bilingue français-arabe · sources officielles vérifiables", W / 2, 760, { size: 30, color: C.ink2, align: "center", alpha: a * ease((u - 0.9) / 0.6) });
      text(`Vidéo générée automatiquement le ${new Date(SC.genere_le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Tunis" })}`, W / 2, 1000, { size: 22, color: C.ink2, align: "center", alpha: a * 0.8 });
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
      S[s.id](SC.scenes[s.index], t - s.start, s.dur);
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
    return true;
  };
})();
