/* Logo para a Linha Clean (padrão: no máximo 35 × 12 mm): mede o tamanho das letras e monta propostas na fonte padrão.
   Usado no Twist Logo AI (modo LOGO CLEAN) e na página da Linha Clean. */
(function () {
  "use strict";
  const LC = {};
  LC.MM_W = 35; LC.MM_H = 12; LC.LETRA_MIN = 1.5;           // letra mínima no clichê, em mm
  LC.VAZADO_MIN = 0.35;                                          // vazado (miolo de letra) menor que isso pode fechar na serigrafia
  LC.ESPACO_MIN = 0.35;                                          // espaço mínimo entre duas letras, em mm (menos que isso a tinta junta)
  LC.ESPACO_PAR = 0.6;                                           // letras que se confundem quando encostam (L + i vira U)
  LC.PARES = [{ re: /L(?=[iIíÍ1l|])/g, txt: "L + i (vira U)" }, { re: /r(?=n)/g, txt: "r + n (vira m)" }, { re: /c(?=l)/g, txt: "c + l (vira d)" }, { re: /v(?=v)/gi, txt: "v + v (vira w)" }, { re: /r(?=i)/g, txt: "r + i (vira n)" }];
  LC.paresRisco = txt => { const out = []; for (const p of LC.PARES) { p.re.lastIndex = 0; let m; while ((m = p.re.exec(txt || ""))) out.push({ i: m.index, txt: p.txt }); } return out; };
  LC.COR = "#000000";                                            // documentação: preto sólido 100%
  // áreas de impressão (documentação Twist Clean Logo Designer, item 3)
  LC.AREAS = [
    { id: "rodos", nome: "Linha Clean · padrão", w: 35, h: 12 },
    { id: "polibom", nome: "Polibom", w: 20, h: 15 },
    { id: "outro", nome: "Outro produto", w: 0, h: 0 }
  ];
  LC.FONTE = '900 100px "Arial Black", "Arial", Helvetica, sans-serif'; // fonte padrão das propostas
  const novo = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  LC.novo = novo;
  LC.fmm = v => (Math.floor(v * 10 + 1e-9) / 10).toFixed(1).replace(".", ",");

  LC.aparar = function (c) {
    const W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; const o = novo(x1 - x0 + 1, y1 - y0 + 1); o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
  };
  // mm por pixel quando a logo ocupa o máximo da marcação de 45 × 11,98 mm (tam = fração usada, 1 = 100%)
  LC.mmPorPx = (c, tam, area) => { const a = area || { w: LC.MM_W, h: LC.MM_H }; return Math.min(a.w / c.width, a.h / c.height) * (tam || 1); };

  function componentes(c, maxLado) {
    const k = Math.min(1, (maxLado || 1000) / Math.max(c.width, c.height)), W = Math.max(1, Math.round(c.width * k)), H = Math.max(1, Math.round(c.height * k)), t = novo(W, H); t.getContext("2d").drawImage(c, 0, 0, W, H);
    const d = t.getContext("2d").getImageData(0, 0, W, H).data, N = W * H, lab = new Int32Array(N).fill(-1), fila = new Int32Array(N), out = [];
    for (let p0 = 0; p0 < N; p0++) {
      if (lab[p0] >= 0 || d[p0 * 4 + 3] < 128) continue; let n = 0, h = 0, x0 = W, y0 = H, x1 = 0, y1 = 0; fila[n++] = p0; lab[p0] = out.length;
      while (h < n) { const p = fila[h++], x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N || lab[q] >= 0 || d[q * 4 + 3] < 128) continue; lab[q] = out.length; fila[n++] = q; } }
      out.push({ x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k, n: n / (k * k) });
    }
    const area = c.width * c.height; return out.filter(o => o.n > area * 0.00008);
  }
  /* separa a logo em pedaços, junta os pedaços em linhas de texto e mede a altura das letras;
     o que não é texto vira o "símbolo" (o maior bloco que sobra) */
  LC.analisar = function (c) {
    const cs = componentes(c).sort((a, b) => a.x - b.x), usado = new Set(), linhas = [];
    for (let i = 0; i < cs.length; i++) {
      if (usado.has(i)) continue; const g = [i]; let ult = cs[i];
      for (let j = i + 1; j < cs.length; j++) {
        if (usado.has(j)) continue; const o = cs[j], ref = ult;
        const sobre = Math.min(ref.y + ref.h, o.y + o.h) - Math.max(ref.y, o.y), hm = Math.min(ref.h, o.h), razao = Math.max(ref.h, o.h) / Math.max(1, hm), gap = o.x - (ref.x + ref.w);
        if (sobre > hm * 0.5 && razao < 2.6 && gap < Math.max(ref.h, o.h) * 1.6 && gap > -ref.w * 0.5) { g.push(j); ult = o; }
      }
      if (g.length >= 3) {
        g.forEach(k => usado.add(k)); const ps = g.map(k => cs[k]), hs = ps.map(p => p.h).sort((a, b) => a - b);
        const x0 = Math.min(...ps.map(p => p.x)), y0 = Math.min(...ps.map(p => p.y)), x1 = Math.max(...ps.map(p => p.x + p.w)), y1 = Math.max(...ps.map(p => p.y + p.h));
        // texto de verdade tem as letras apoiadas na mesma linha de base; desenho (bolhas, folhas) não
        const letra = hs[Math.floor(hs.length * 0.6)], bs = ps.map(p => p.y + p.h).sort((a, b) => a - b), bm = bs[Math.floor(bs.length / 2)];
        const alin = ps.filter(p => Math.abs(p.y + p.h - bm) < letra * 0.15).length / ps.length;
        if (alin < 0.45) { g.forEach(k => usado.delete(k)); continue; }
        linhas.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, letra, alin });
      }
    }
    let blocos = cs.filter((_, i) => !usado.has(i)).map(o => ({ x: o.x, y: o.y, w: o.w, h: o.h }));
    let mudou = true;
    while (mudou) { mudou = false; for (let i = 0; i < blocos.length && !mudou; i++) for (let j = i + 1; j < blocos.length && !mudou; j++) { const a = blocos[i], b = blocos[j], m = Math.max(a.h, b.h) * 0.15;
      if (a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h) { const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y); blocos[i] = { x: x0, y: y0, w: Math.max(a.x + a.w, b.x + b.w) - x0, h: Math.max(a.y + a.h, b.y + b.h) - y0 }; blocos.splice(j, 1); mudou = true; } } }
    blocos.sort((a, b) => b.w * b.h - a.w * a.h);
    const simbolo = blocos.find(b => b.h > c.height * 0.25 && b.w * b.h > c.width * c.height * 0.03) || null;
    return { linhas, simbolo, comps: cs };
  };
  // vazados (buracos dentro do desenho) pequenos demais: podem fechar na serigrafia
  LC.vazados = function (c, mmPx) {
    const k = Math.min(1, 900 / Math.max(c.width, c.height)), W = Math.max(2, Math.round(c.width * k)), H = Math.max(2, Math.round(c.height * k)), t = novo(W, H); t.getContext("2d").drawImage(c, 0, 0, W, H);
    const d = t.getContext("2d").getImageData(0, 0, W, H).data, N = W * H, vis = new Uint8Array(N), fila = new Int32Array(N); let peq = 0;
    for (let p0 = 0; p0 < N; p0++) {
      if (vis[p0] || d[p0 * 4 + 3] >= 128) continue; let n = 0, h = 0, borda = false, x0 = W, y0 = H, x1 = 0, y1 = 0; fila[n++] = p0; vis[p0] = 1;
      while (h < n) { const p = fila[h++], x = p % W, y = (p - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borda = true; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N || vis[q] || d[q * 4 + 3] >= 128) continue; vis[q] = 1; fila[n++] = q; } }
      if (!borda && n > 1) { const menorLado = Math.min(x1 - x0 + 1, y1 - y0 + 1) / k * mmPx; if (menorLado < LC.VAZADO_MIN) peq++; }
    }
    return peq;
  };
  /* aberturas que a tinta fecha: engorda o desenho como a tinta espalha na serigrafia (~0,1 mm de cada lado)
     e conta os buracos novos que aparecem (a "perna" do 9, do 6, do e, do a fechando e virando bolinha) */
  LC.GANHO_TINTA = 0.1;
  LC.aberturas = function (c, mmPx, rx, pontos) {
    const passo = 0.04, k = Math.min(1, mmPx / passo), W = Math.max(2, Math.round(c.width * k)), H = Math.max(2, Math.round(c.height * k)), t = novo(W + 8, H + 8);
    t.getContext("2d").drawImage(c, 4, 4, W, H); const Wt = W + 8, Ht = H + 8, d = t.getContext("2d").getImageData(0, 0, Wt, Ht).data, N = Wt * Ht;
    const m0 = new Uint8Array(N); for (let p = 0; p < N; p++) m0[p] = d[p * 4 + 3] >= 128 ? 1 : 0;
    const r = Math.max(1, Math.round((rx || LC.GANHO_TINTA) / (mmPx / k))), a = new Uint8Array(N), b = new Uint8Array(N);
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) { let v = 0; for (let q = Math.max(0, x - r); q <= Math.min(Wt - 1, x + r) && !v; q++) v = m0[y * Wt + q]; a[y * Wt + x] = v; }
    for (let x = 0; x < Wt; x++) for (let y = 0; y < Ht; y++) { let v = 0; for (let q = Math.max(0, y - r); q <= Math.min(Ht - 1, y + r) && !v; q++) v = a[q * Wt + x]; b[y * Wt + x] = v; }
    // buracos fechados (fundo que não chega na borda); com "ref", conta só os que não existiam antes (abertura que virou buraco)
    const minPx = Math.max(2, Math.round(0.05 / ((mmPx / k) * (mmPx / k)))); // buraco novo com menos de 0,05 mm² é só um cantinho entre perna e haste
    const buracos = (m, ref) => { const vis = new Uint8Array(N), f = new Int32Array(N), dentro = new Uint8Array(N); let n = 0;
      for (let p0 = 0; p0 < N; p0++) { if (vis[p0] || m[p0]) continue; let h = 0, e = 0, borda = false; f[e++] = p0; vis[p0] = 1;
        while (h < e) { const p = f[h++], x = p % Wt, y = (p - x) / Wt; if (x === 0 || y === 0 || x === Wt - 1 || y === Ht - 1) borda = true;
          for (const q of [x > 0 ? p - 1 : -1, x < Wt - 1 ? p + 1 : -1, p - Wt, p + Wt]) { if (q < 0 || q >= N || vis[q] || m[q]) continue; vis[q] = 1; f[e++] = q; } }
        if (borda || e < minPx) continue; for (let t = 0; t < e; t++) dentro[f[t]] = 1;
        if (!ref) n++; else { let velho = false; for (let t = 0; t < e && !velho; t++) velho = !!ref[f[t]]; if (!velho) { n++; if (pontos) { const p = f[0], x = p % Wt; pontos.push({ x: (x - 4) / k, y: ((p - x) / Wt - 4) / k }); } } } }
      return { n, dentro }; };
    return buracos(b, buracos(m0).dentro).n;
  };
  LC.letras = (c, an, mmPx) => an.linhas.map(l => Object.assign({}, l, { mm: l.letra * mmPx })).sort((a, b) => a.mm - b.mm);

  LC.texto = function (txt, alt) {
    const g0 = novo(10, 10).getContext("2d"); g0.font = LC.FONTE.replace("100px", alt + "px"); const w = Math.ceil(g0.measureText(txt).width) + alt * 0.2;
    const c = novo(w, alt * 1.4), g = c.getContext("2d"); g.font = LC.FONTE.replace("100px", alt + "px"); g.fillStyle = LC.COR; g.fillText(txt, alt * 0.1, alt * 1.05); return LC.aparar(c);
  };
  LC.texto2 = function (txt, alt) { // nome em duas linhas, quebrando no espaço mais perto do meio
    const ps = txt.trim().split(/\s+/); if (ps.length < 2) return null;
    let melhor = 1, dif = 1e9; for (let i = 1; i < ps.length; i++) { const a = ps.slice(0, i).join(" ").length, b = ps.slice(i).join(" ").length; if (Math.abs(a - b) < dif) { dif = Math.abs(a - b); melhor = i; } }
    return LC.comporV([{ c: LC.texto(ps.slice(0, melhor).join(" "), alt), alt: 1 }, { c: LC.texto(ps.slice(melhor).join(" "), alt), alt: 1 }], 0.28);
  };
  LC.comporV = function (partes, gapRel) { // partes uma embaixo da outra, centradas
    const W = 1000, ps = partes.filter(p => p && p.c); if (!ps.length) return null;
    // alt = altura relativa; largura acompanha a proporção de cada parte
    const hs = ps.map(p => p.alt * 300), ws = ps.map((p, i) => p.c.width * hs[i] / p.c.height), mx = Math.max(...ws), k = W / mx;
    const gap = 300 * (gapRel || 0.2) * k, H = hs.reduce((a, b) => a + b * k, 0) + gap * (ps.length - 1);
    const c = novo(W, H), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; let y = 0;
    ps.forEach((p, i) => { const w = ws[i] * k, h = hs[i] * k; g.drawImage(p.c, (W - w) / 2, y, w, h); y += h + gap; }); return LC.aparar(c);
  };
  LC.compor = function (partes, gapRel) {
    const H = 600, ps = partes.filter(p => p && p.c).map(p => ({ c: p.c, h: H * p.alt })); if (!ps.length) return null;
    const ws = ps.map(p => p.c.width * p.h / p.c.height), gap = H * (gapRel || 0.18), W = ws.reduce((a, b) => a + b, 0) + gap * (ps.length - 1);
    const c = novo(W, H), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; let x = 0; ps.forEach((p, i) => { g.drawImage(p.c, x, (H - p.h) / 2, ws[i], p.h); x += ws[i] + gap; }); return LC.aparar(c);
  };
  const recorte = (c, b) => { const o = novo(b.w, b.h); o.getContext("2d").drawImage(c, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h); return LC.aparar(o); };


  /* ---------- PADRÃO CLEAN: nome em cima, contato embaixo, tudo dentro de 35 × 12 mm ---------- */
  // texto letra a letra, com espaço extra entre letras e mais ainda nos pares que confundem (L + i)
  // contato: Verdana Bold tem o 9, o 6 e o 3 bem abertos (no Arial Black a perna do 9 quase encosta e fecha com a tinta)
  LC.FONTE_NUM = '700 100px Verdana, "DejaVu Sans", Tahoma, Arial, sans-serif';
  // fontes que o sistema testa no contato e no texto de apoio (usa a instalada que fecha menos aberturas na serigrafia)
  LC.FONTES_APOIO = [["Bahnschrift", 600], ["Verdana", 700], ["DejaVu Sans", 700], ["Arial", 700], ["Tahoma", 700]];
  // a fonte está instalada? (mede um texto com ela e com as fontes genéricas; se der igual às duas, o navegador trocou)
  const instalada = nome => { const g = novo(10, 10).getContext("2d"), t = "mmmmmmmmmlli 9966", w = f => { g.font = f; return g.measureText(t).width; };
    return w(`72px "${nome}", monospace`) !== w("72px monospace") || w(`72px "${nome}", serif`) !== w("72px serif"); };
  LC.fontesDisp = () => { const out = LC.FONTES_APOIO.filter(([n]) => instalada(n)).map(([n, p]) => `${p} 100px "${n}", Arial, sans-serif`); return out.length ? out : [LC.FONTE_NUM]; };
  LC.FONTE_TEXTO = '700 100px Arial, "Helvetica Neue", Helvetica, sans-serif'; // texto de apoio: mais leve e espaçado
  LC.textoEsp = function (txt, alt, track, fonte) {
    const f = (fonte || LC.FONTE).replace("100px", alt + "px"), g0 = novo(10, 10).getContext("2d"); g0.font = f;
    const risco = new Set(LC.paresRisco(txt).map(p => p.i)), ch = [...txt], tr = alt * (track == null ? 0.05 : track);
    let w = alt * 0.2; const xs = []; ch.forEach((c, i) => { xs.push(w); w += g0.measureText(c).width + (i < ch.length - 1 ? (c === " " ? tr * 2 : tr) + (risco.has(i) ? alt * 0.16 : 0) : 0); });
    const c = novo(w + alt * 0.2, alt * 1.5), g = c.getContext("2d"); g.font = f; g.fillStyle = LC.COR; ch.forEach((t, i) => g.fillText(t, xs[i], alt * 1.1)); return LC.aparar(c);
  };
  // ícone do WhatsApp (arte enviada pela Twist), em preto
  const ZAP = new Image(); ZAP.src = "data:image/png;base64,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";
  LC.iconeZap = function (a) {
    const c = novo(a, a), g = c.getContext("2d");
    if (ZAP.complete && ZAP.naturalWidth) { const k = a / Math.max(ZAP.naturalWidth, ZAP.naturalHeight); g.drawImage(ZAP, (a - ZAP.naturalWidth * k) / 2, (a - ZAP.naturalHeight * k) / 2, ZAP.naturalWidth * k, ZAP.naturalHeight * k); g.globalCompositeOperation = "source-in"; g.fillStyle = LC.COR; g.fillRect(0, 0, a, a); return c; }
    g.fillStyle = g.strokeStyle = LC.COR; // reserva enquanto a imagem carrega
    g.lineWidth = a * 0.11; g.beginPath(); g.arc(a * 0.52, a * 0.47, a * 0.38, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(a * 0.2, a * 0.68); g.lineTo(a * 0.06, a * 0.96); g.lineTo(a * 0.36, a * 0.86); g.closePath(); g.fill(); return c;
  };
  // linha de contato: WhatsApp (ícone + número), telefone, site ou Instagram
  LC.contato = function (tipo, valor, fonte) {
    valor = (valor || "").trim(); if (!valor || tipo === "nenhum") return null; const alt = 200;
    if (tipo === "site") valor = valor.replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
    if (tipo === "insta" && valor[0] !== "@") valor = "@" + valor.replace(/^.*instagram\.com\//i, "");
    const t = LC.textoEsp(valor, alt, 0.06, fonte || LC.FONTE_NUM);
    return tipo === "zap" ? LC.compor([{ c: LC.iconeZap(240), alt: 1 }, { c: t, alt: 0.85 }], 0.2) : t;
  };
  // espaços (colunas vazias) entre letras de uma linha, em px
  LC.espacos = function (c) {
    const W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data, col = new Uint8Array(W);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 128) { col[x] = 1; break; }
    const out = []; let i = 0; while (i < W && !col[i]) i++;
    while (i < W) { let j = i; while (j < W && col[j]) j++; let k = j; while (k < W && !col[k]) k++; if (k < W) out.push({ x: j, w: k - j }); i = k; }
    return out;
  };
  // abre os espaços entre letras menores que minPx (só onde as letras já estão separadas)
  LC.abrirLetras = function (c, minPx) {
    const es = LC.espacos(c).filter(e => e.w < minPx && e.w < c.height * 0.25); if (!es.length) return c;
    const extra = es.reduce((a, e) => a + Math.ceil(minPx - e.w), 0), o = novo(c.width + extra, c.height), g = o.getContext("2d"); let x0 = 0, dx = 0;
    for (const e of es) { const corte = e.x + Math.floor(e.w / 2); g.drawImage(c, x0, 0, corte - x0, c.height, x0 + dx, 0, corte - x0, c.height); dx += Math.ceil(minPx - e.w); x0 = corte; }
    g.drawImage(c, x0, 0, c.width - x0, c.height, x0 + dx, 0, c.width - x0, c.height); return o;
  };
  // recorta o nome com o lettering do cliente: a linha de letra maior + o que encosta nela (folhinha, apóstrofo, outra palavra)
  LC.nomeDaLogo = function (base, an) {
    const linha = [...an.linhas].sort((a, b) => b.letra * b.w - a.letra * a.w)[0]; if (!linha) return null;
    // faixa do nome: da linha de letra maior até um pouco acima (folhinha, acento); nada abaixo da linha de base
    const L = linha.letra, y0 = linha.y - L * 0.6, y1 = linha.y + linha.h + L * 0.08; let bb = { x: linha.x, y: linha.y, w: linha.w, h: linha.h }, mudou = true; const usados = new Set();
    while (mudou) { mudou = false;
      an.comps.forEach((o, i) => { if (usados.has(i) || o.h > L * 1.6 || o.y < y0 || o.y + o.h > y1) return;
        const dx = Math.max(bb.x - (o.x + o.w), o.x - (bb.x + bb.w), 0); if (dx > L * 0.9) return;
        const x0 = Math.min(bb.x, o.x), yy = Math.min(bb.y, o.y); bb = { x: x0, y: yy, w: Math.max(bb.x + bb.w, o.x + o.w) - x0, h: Math.max(bb.y + bb.h, o.y + o.h) - yy }; usados.add(i); mudou = true; });
    }
    // recorta com margem e apaga o que encosta na borda (pedaços de outros desenhos que cruzam o nome)
    const m = Math.round(L * 0.12), X = Math.floor(bb.x - m), Y = Math.floor(bb.y - m), W = Math.ceil(bb.w + 2 * m), H = Math.ceil(bb.h + 2 * m);
    const o = novo(W, H), g = o.getContext("2d"); g.drawImage(base, -X, -Y); // fora da imagem fica transparente: letra encostada na beira da imagem não conta como "borda"
    const id = g.getImageData(0, 0, W, H), d = id.data, N = W * H, vis = new Uint8Array(N), fila = new Int32Array(N);
    for (let p0 = 0; p0 < N; p0++) {
      if (vis[p0] || d[p0 * 4 + 3] < 8) continue; let n = 0, h = 0, borda = false; fila[n++] = p0; vis[p0] = 1;
      while (h < n) { const p = fila[h++], x = p % W, y = (p - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borda = true;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N || vis[q] || d[q * 4 + 3] < 8) continue; vis[q] = 1; fila[n++] = q; } }
      if (borda) for (let t = 0; t < n; t++) d[fila[t] * 4 + 3] = 0;
    }
    for (let p = 3; p < d.length; p += 4) if (d[p] < 40) d[p] = 0;
    g.putImageData(id, 0, 0); return LC.aparar(o);
  };
  // monta o nome e, embaixo, as linhas de apoio (texto, contato): o nome o maior possível; cada linha de apoio no máx. 28% da altura
  // (22% com duas), sem passar da largura do nome quando dá, e nunca abaixo de ~2,4 mm de linha
  LC.padrao = function (nome, linhas, area) {
    const A = area || { w: LC.MM_W, h: LC.MM_H }, P = 60, ls = (linhas || []).filter(Boolean), n = ls.length, gap = A.h * (n > 1 ? 0.06 : 0.075), rN = nome.width / nome.height;
    const rs = ls.map(c => c.width / c.height), h0 = rs.map(r => Math.min(A.h * (n > 1 ? 0.22 : 0.28), A.w / r));
    const hN = Math.min(A.h - gap * n - h0.reduce((a, b) => a + b, 0), A.w / rN), wN = hN * rN;
    const hs = rs.map((r, i) => Math.max(Math.min(h0[i], wN * 0.95 / r), Math.min(h0[i], 2.4)));
    const ws = hs.map((h, i) => h * rs[i]), W = Math.max(wN, ...ws), H = hN + hs.reduce((a, b) => a + b + gap, 0), c = novo(W * P, H * P), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
    g.drawImage(nome, (W - wN) / 2 * P, 0, wN * P, hN * P); let y = hN + gap;
    ls.forEach((l, i) => { g.drawImage(l, (W - ws[i]) / 2 * P, y * P, ws[i] * P, hs[i] * P); y += hs[i] + gap; });
    return { c, mmN: hN / nome.height, mmL: ls.map((l, i) => hs[i] / l.height) };
  };
  // recorta uma área com margem e apaga o que encosta na borda do recorte (pedaço de texto ou de outro desenho que cruza a área)
  LC.recorteLimpo = function (base, bb, m, soltos) {
    const X = Math.floor(bb.x - m), Y = Math.floor(bb.y - m), W = Math.ceil(bb.w + 2 * m), H = Math.ceil(bb.h + 2 * m), o = novo(W, H), g = o.getContext("2d"); g.drawImage(base, -X, -Y);
    const id = g.getImageData(0, 0, W, H), d = id.data, N = W * H, vis = new Uint8Array(N), fila = new Int32Array(N);
    for (let p0 = 0; p0 < N; p0++) {
      if (vis[p0] || d[p0 * 4 + 3] < 8) continue; let n = 0, h = 0, borda = false; fila[n++] = p0; vis[p0] = 1;
      while (h < n) { const p = fila[h++], x = p % W, y = (p - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borda = true;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N || vis[q] || d[q * 4 + 3] < 8) continue; vis[q] = 1; fila[n++] = q; } }
      let dentro = false; for (let t = 0; t < n && !dentro; t++) { const x = fila[t] % W, y = (fila[t] - x) / W; dentro = x >= m && x < W - m && y >= m && y < H - m; }
      if (borda || !dentro) { for (let t = 0; t < n; t++) d[fila[t] * 4 + 3] = 0; continue; }
      if (soltos) { let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let t = 0; t < n; t++) { const x = fila[t] % W, y = (fila[t] - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } soltos.push({ px: fila.slice(0, n), n, x0, y0, x1, y1 }); }
    }
    // pedacinhos soltos fora do desenho principal (apóstrofo, ponto de outra palavra) saem
    if (soltos && soltos.length > 1) { const g0 = soltos.reduce((a, b) => (b.n > a.n ? b : a));
      for (const c of soltos) if (c !== g0 && c.n < g0.n * 0.015 && (c.x1 < g0.x0 || c.x0 > g0.x1 || c.y1 < g0.y0 || c.y0 > g0.y1)) for (const p of c.px) d[p * 4 + 3] = 0; }
    for (let p = 3; p < d.length; p += 4) if (d[p] < 40) d[p] = 0;
    g.putImageData(id, 0, 0); return LC.aparar(o);
  };
  // PADRÃO B: símbolo à esquerda (altura toda, no máx. 38% da largura), nome e linhas de apoio à direita
  LC.padraoSimb = function (simb, nome, linhas, area) {
    const A = area || { w: LC.MM_W, h: LC.MM_H }, P = 60, gap = A.h * 0.12, rs = simb.width / simb.height;
    let hS = A.h, wS = hS * rs; if (wS > A.w * 0.38) { wS = A.w * 0.38; hS = wS / rs; }
    const r = LC.padrao(nome, linhas, { w: A.w - wS - gap, h: A.h }), wR = r.c.width / P, hR = r.c.height / P, W = wS + gap + wR, H = Math.max(hS, hR);
    const c = novo(W * P, H * P), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
    g.drawImage(simb, 0, (H - hS) / 2 * P, wS * P, hS * P); g.drawImage(r.c, (wS + gap) * P, (H - hR) / 2 * P);
    return { c, mmN: r.mmN, mmL: r.mmL, texto: r.c };
  };
  const menorEsp = (c, mm) => { const e = LC.espacos(c).filter(x => x.w < c.height * 0.25); return e.length ? Math.min(...e.map(x => x.w)) * mm : null; };
  // abre os espaços apertados (no tamanho real) do nome e do contato e remonta
  LC.montarPadrao = function (nomeCv, linhas, area, simb) {
    const monta = (n, ls) => (simb ? LC.padraoSimb(simb, n, ls, area) : LC.padrao(n, ls, area));
    let ls = (linhas || []).filter(Boolean), n = nomeCv, r = monta(n, ls);
    for (let i = 0; i < 2; i++) { n = LC.abrirLetras(n, LC.ESPACO_MIN / r.mmN * 1.15); ls = ls.map((l, k) => LC.abrirLetras(l, LC.ESPACO_MIN / r.mmL[k] * 1.15)); r = monta(n, ls); }
    const es = [menorEsp(n, r.mmN), ...ls.map((l, k) => menorEsp(l, r.mmL[k]))].filter(v => v != null);
    return { c: r.c, espMm: es.length ? Math.min(...es) : null, aberto: n.width !== nomeCv.width, textoCv: r.texto || null };
  };

  /* monta as opções seguindo a documentação Twist Clean Logo Designer:
     prioridade 1 nome, 2 símbolo, 3 ramo de atividade, 4 slogan/telefone/endereço (retirar quando não couber).
     o: { mmPx(c) -> mm por px depois de posta na área, area:{w,h}, nome, tel } */
  LC.opcoes = function (base, o) {
    const mmPx = o.mmPx, an = LC.analisar(base), ls = LC.letras(base, an, mmPx(base)), menor = ls[0], precisa = !!(menor && menor.mm < LC.LETRA_MIN), vs = [];
    // textoCv: só o bloco de texto (no padrão B o símbolo não entra na conta da letra mínima), na mesma escala da arte
    const nota = (c, t) => { const cc = t || c, l = LC.letras(cc, LC.analisar(cc), mmPx(c)); return { menorMm: l.length ? l[0].mm : null, ruim: !!(l.length && l[0].mm < LC.LETRA_MIN), vaz: LC.vazados(c, mmPx(c)) }; };
    const add = (id, nome, tipo, c, extra) => { if (!c) return; const e = extra || {}, n = nota(c, e.textoCv), apertado = e.espMm != null && e.espMm < LC.ESPACO_MIN - 1e-6;
      const obs = (n.menorMm != null ? `menor letra: ${LC.fmm(n.menorMm)} mm` : "sem texto") + (e.espMm != null ? ` · espaço entre letras: ${LC.fmm(e.espMm)} mm` : "") + (e.aberto ? " (aberto pelo sistema)" : "") + (e.riscos && e.riscos.length ? (e.riscoOk ? ` · ${e.riscos.map(r => r.txt.split(" (")[0]).join(", ")} espaçado` : ` · confira ${e.riscos.map(r => r.txt).join(", ")}`) : "") + (e.riscosTx && e.riscosTx.length ? ` · texto: ${e.riscosTx.map(r => r.txt.split(" (")[0]).join(", ")} espaçado` : "");
      const pts = [], ab = tipo === "original" ? 0 : LC.aberturas(c, mmPx(c), null, pts);
      vs.push(Object.assign({ id, nome, tipo, c, obs, ruim: n.ruim || apertado, apertado, menorMm: n.menorMm, vazados: n.vaz, aberturas: ab, pontosAb: pts }, e)); };
    if (o.gpt) add("orig", "Proposta do GPT Twist Clean", "gpt", base); else add("orig", o.ia ? "Logo redesenhada pela IA" : "Logo do cliente", "original", base);
    // PADRÃO CLEAN (35 × 12 mm): só o nome + uma linha de contato; símbolo, slogan e texto miúdo saem
    const area0 = o.area || { w: LC.MM_W, h: LC.MM_H }, nomeTxt = (o.nome || "").trim(), riscos = LC.paresRisco(nomeTxt);
    const tipoC = o.tipo || "zap", valC = o.contato != null ? o.contato : o.tel, txtApoio = (o.texto || "").trim(), fontes = LC.fontesDisp();
    let cont = LC.contato(tipoC, valC, fontes[0]);
    const nomeOrig = an.linhas.length ? LC.nomeDaLogo(base, an) : null, nomeRef = nomeOrig || (nomeTxt ? LC.textoEsp(nomeTxt, 200) : null);
    // texto de apoio: fonte espaçada; se a letra não chegar a 1,5 mm, tenta em MAIÚSCULAS (letra mais alta na mesma largura)
    let apoio = null, apoioMai = false;
    if (txtApoio) {
      const tent = [];
      [[txtApoio, 0.12], [txtApoio.toLocaleUpperCase("pt-BR"), 0.1], [txtApoio.toLocaleUpperCase("pt-BR"), 0.06]].forEach(([t, tr], i) => fontes.forEach(f => {
        const cv = LC.textoEsp(t, 200, tr, f); if (!nomeRef) { tent.push({ cv, l: 0, ab: 0, i }); return; }
        const r = LC.padrao(nomeRef, [cv], area0); tent.push({ cv, l: nota(r.c).menorMm || 0, ab: LC.aberturas(cv, r.mmL[0]), i }); }));
      // 1º letra ≥ 1,5 mm e sem abertura fechando; 2º letra ≥ 1,5 mm; senão a de letra maior
      const esc = tent.find(t => t.l >= LC.LETRA_MIN && !t.ab) || tent.find(t => t.l >= LC.LETRA_MIN) || tent.reduce((a, b) => (b.l > a.l ? b : a)); apoio = esc.cv; apoioMai = esc.i > 0;
    }
    // contato: a fonte instalada em que nenhum número fecha (9, 6, 8) no tamanho real
    if (cont && nomeRef && fontes.length > 1) {
      let melhor = null;
      for (const f of fontes) { const k = LC.contato(tipoC, valC, f), r = LC.padrao(nomeRef, [apoio, k], area0), ab = LC.aberturas(k, r.mmL[r.mmL.length - 1]); if (!melhor || ab < melhor.ab) melhor = { k, ab }; if (!ab) break; }
      cont = melhor.k;
    }
    // os 3 padrões fixos: A nome + contato · B símbolo + nome + contato · C só o nome
    let pad = ["A", "B", "C"].includes(o.padrao) ? o.padrao : "A";
    const simbP = pad === "B" && an.simbolo ? LC.recorteLimpo(base, an.simbolo, Math.max(4, Math.min(an.simbolo.w, an.simbolo.h) * 0.04), []) : null; let semSimb = false;
    if (pad === "B" && !simbP) { pad = "A"; semSimb = true; }
    const linhas = pad === "C" ? [] : [apoio, cont];
    const cTxt = pad === "C" ? "" : (apoio ? (apoioMai ? " + texto (maiúsculas)" : " + texto") : "") + (cont ? " + " + ({ zap: "WhatsApp", tel: "telefone", site: "site", insta: "Instagram" }[o.tipo || "zap"] || "contato") : "");
    const rot = `Padrão ${pad}${pad === "B" ? " · símbolo +" : " ·"} nome`, riscosTx = pad === "C" ? [] : LC.paresRisco(txtApoio);
    if (nomeOrig) { const r1 = LC.montarPadrao(nomeOrig, linhas, area0, simbP); add("pad1", `${rot} original${cTxt}`, "padrao", r1.c, { textoCv: r1.textoCv, espMm: r1.espMm, aberto: r1.aberto, riscos, riscoOk: false, riscosTx }); }
    if (nomeTxt) { const r2 = LC.montarPadrao(LC.textoEsp(nomeTxt, 200), linhas, area0, simbP); add("pad2", `${rot} na fonte padrão${cTxt}`, "padrao", r2.c, { textoCv: r2.textoCv, espMm: r2.espMm, riscos: riscos.concat(riscosTx), riscoOk: true }); }
    if (semSimb) vs.forEach(v => { if (v.tipo === "padrao") v.obs = "a logo não tem símbolo separado: montei no padrão A · " + v.obs; });
    // por que dois padrões podem sair iguais: avisa na tela
    let avisoPadrao = "";
    if (semSimb) avisoPadrao = "Padrão B: o sistema não achou um símbolo separado do nome nesta logo, então montou igual ao padrão A. Se o símbolo existir, use Tratar com IA com a observação \"usar o símbolo X\".";
    else if (pad === "A" && !linhas.filter(Boolean).length) avisoPadrao = "Padrão A sem contato preenchido fica igual ao C (só o nome). Preencha o contato ou o texto embaixo do nome.";
    else if (!nomeOrig && !nomeTxt) avisoPadrao = "Preencha o Nome (ou use Ler texto da logo): sem o nome o sistema não consegue montar os padrões A, B e C.";
    // linha do nome = a de letra maior; as outras são secundárias
    const porLetra = [...an.linhas].sort((a, b) => b.letra - a.letra), linhaNome = porLetra[0] || null;
    // FIEL SIMPLIFICADA: retira as linhas secundárias que não abrem no tamanho real
    let limpa = base;
    if (precisa) {
      const c = novo(base.width, base.height), g = c.getContext("2d"); g.drawImage(base, 0, 0);
      for (const l of ls) if (l.mm < LC.LETRA_MIN && l !== ls.find(x => x.x === linhaNome.x && x.y === linhaNome.y)) { const m = l.h * 0.15; g.clearRect(l.x - m, l.y - m, l.w + 2 * m, l.h + 2 * m); }
      limpa = LC.aparar(c) || base;
      if (limpa !== base) add("limpa", "Fiel simplificada (sem o texto pequeno)", "fiel", limpa);
    }
    // COMPACTA: símbolo + nome com o lettering original, recomposto (horizontal ou vertical, o que der letra maior)
    const area = o.area || { w: LC.MM_W, h: LC.MM_H };
    if (linhaNome && (precisa || an.simbolo)) {
      const m = linhaNome.h * 0.08, nomeCv = recorte(base, { x: linhaNome.x - m, y: linhaNome.y - m, w: linhaNome.w + 2 * m, h: linhaNome.h + 2 * m });
      const simb = an.simbolo ? recorte(base, an.simbolo) : null;
      if (simb && nomeCv) {
        const hz = LC.compor([{ c: simb, alt: 1 }, { c: nomeCv, alt: 0.55 }]), vt = LC.comporV([{ c: simb, alt: 1 }, { c: nomeCv, alt: 0.5 }], 0.15);
        const lh = hz ? nota(hz).menorMm || 0 : 0, lv = vt ? nota(vt).menorMm || 0 : 0;
        add("compacta", lv > lh ? "Compacta: símbolo acima do nome" : "Compacta: símbolo ao lado do nome", "compacta", lv > lh ? vt : hz);
      }
      if (nomeCv && precisa) add("lettering", "Só o nome (lettering original)", "compacta", nomeCv);
    }
    // COMERCIAL: nome digitado na fonte padrão, com a grafia exata
    const nome = (o.nome || "").trim();
    if (nome) {
      const simb = an.simbolo ? recorte(base, an.simbolo) : null, t1 = LC.texto(nome, 200), t2 = LC.texto2(nome, 200);
      const cands = [];
      if (simb) { cands.push(LC.compor([{ c: simb, alt: 1 }, { c: t1, alt: 0.62 }])); if (t2) cands.push(LC.compor([{ c: simb, alt: 1 }, { c: t2, alt: 0.9 }])); cands.push(LC.comporV([{ c: simb, alt: 1 }, { c: t1, alt: 0.45 }], 0.15)); }
      else { cands.push(LC.compor([{ c: t1, alt: 1 }])); if (t2) cands.push(t2); }
      let best = null, bl = -1; for (const c of cands.filter(Boolean)) { const l = nota(c).menorMm || 0; if (l > bl) { bl = l; best = c; } }
      add("p1", simb ? "Comercial: símbolo + nome na fonte padrão" : "Comercial: nome na fonte padrão", "comercial", best);
    }
    // recomendada: no padrão Clean, nome original se passar em tudo (e não tiver par de letras que confunde); senão a fonte padrão
    const padrao = !o.area || o.area.id === "rodos";
    const ordem = padrao ? (riscos.length ? ["pad2", "pad1"] : ["pad1", "pad2"]).concat(["limpa", "compacta", "lettering", "p1", "orig"]) : precisa ? ["limpa", "compacta", "lettering", "p1", "pad1", "pad2", "orig"] : ["orig"];
    const cand = ordem.map(id => vs.find(v => v.id === id)).filter(Boolean);
    // no padrão, o nome original ganha se só tiver poucos vazados miúdos (veio de folha, miolo de letra cursiva): o aviso continua na opção
    if (o.gpt) ordem.unshift("orig");
    const p1 = vs.find(v => v.id === "pad1"), pg = o.gpt ? vs.find(v => v.id === "orig") : null;
    const rec = (pg && !pg.ruim && !pg.vazados && !pg.aberturas ? pg : null) || (padrao && p1 && !riscos.length && !p1.ruim && p1.vazados <= 5 && !p1.aberturas ? p1 : null) || cand.find(v => !v.ruim && !v.vazados && !v.aberturas) || cand.find(v => !v.ruim && !v.vazados) || cand.find(v => !v.ruim) || cand[0] || vs[0];
    rec.recomendada = true;
    return { versoes: vs, menor, precisa, temTexto: ls.length > 0, recomendada: rec, linhas: ls, avisoPadrao, padrao: pad };
  };

  /* leitor de texto (gratuito, roda no navegador, baixado da internet na primeira vez) */
  let tess = null;
  LC.lerTexto = async function (src) {
    if (!window.Tesseract) await new Promise((ok, erro) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"; s.onload = ok; s.onerror = () => erro(new Error("sem internet para o leitor")); document.head.appendChild(s); });
    if (!tess) tess = await Tesseract.createWorker("por");
    const k = Math.max(1, 1400 / Math.max(src.width, src.height)), c = novo(src.width * k, src.height * k), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    const { data } = await tess.recognize(c);
    let linhas = (data.lines || []).map(l => ({ t: (l.text || "").trim(), h: l.bbox ? l.bbox.y1 - l.bbox.y0 : 0, conf: l.confidence || 0 }));
    if (!linhas.length) linhas = (data.text || "").split("\n").map(t => ({ t: t.trim(), h: 0, conf: 50 }));
    linhas = linhas.filter(l => l.t.replace(/[^\p{L}\p{N}]/gu, "").length >= 2);
    const reTel = /(\(?\d{2}\)?\s*)?9?\s?\d{4}[\s.-]?\d{4}/, tel = linhas.map(l => l.t.match(reTel)).find(Boolean);
    const nomes = linhas.filter(l => !reTel.test(l.t) && !/@|www|\.com|rua|av\.|avenida|produtos|soluç|servi|ltda|me$/i.test(l.t)).sort((a, b) => b.h - a.h || b.conf - a.conf);
    const tudo = linhas.map(l => l.t).join(" "), site = (tudo.match(/(www\.)?[a-z0-9-]+(\.[a-z]{2,3}){1,2}(\.br)?/i) || [""])[0], insta = (tudo.match(/@[\w.]{3,}/) || [""])[0];
    return { site: /\.(com|net|br|org)/i.test(site) ? site.toLowerCase() : "", insta, nome: nomes[0] ? nomes[0].t.replace(/[|_~]/g, "").replace(/\s+/g, " ").trim() : "", tel: tel ? tel[0].trim() : "" };
  };

  /* passa as logos prontas do Twist Logo AI para a página da Linha Clean.
     Vai pelo IndexedDB do navegador (cabe bem mais que o localStorage, que pode estar cheio com os layouts salvos das outras páginas);
     se o navegador não deixar, tenta o localStorage. */
  const CHAVE = "twistCleanEnvio";
  const banco = () => new Promise((ok, erro) => { const r = indexedDB.open("twistEnvio", 1); r.onupgradeneeded = () => r.result.createObjectStore("p"); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
  const op = (modo, fn) => banco().then(db => new Promise((ok, erro) => { const t = db.transaction("p", modo), st = t.objectStore("p"), r = fn(st); t.oncomplete = () => { ok(r && r.result); db.close(); }; t.onerror = () => { erro(t.error); db.close(); }; }));
  LC.enviar = async function (versoes, extra) {
    const pac = Object.assign({ quando: Date.now(), versoes: versoes.map(v => ({ id: v.id, nome: v.nome, obs: v.obs, ruim: !!v.ruim, incluir: !!v.incluir, png: v.c.toDataURL("image/png") })) }, extra || {});
    try { await op("readwrite", st => st.put(pac, CHAVE)); return true; } catch (e) {}
    try { localStorage.setItem(CHAVE, JSON.stringify(pac)); return true; } catch (e) { return false; }
  };
  LC.receber = async function () {
    let pac = null;
    try { pac = await op("readonly", st => st.get(CHAVE)); if (pac) await op("readwrite", st => st.delete(CHAVE)); } catch (e) {}
    if (!pac) { try { pac = JSON.parse(localStorage.getItem(CHAVE) || "null"); localStorage.removeItem(CHAVE); } catch (e) {} }
    if (!pac || Date.now() - pac.quando > 6 * 3600e3) return null;
    for (const v of pac.versoes) v.c = await new Promise(ok => { const i = new Image(); i.onload = () => { const c = novo(i.naturalWidth, i.naturalHeight); c.getContext("2d").drawImage(i, 0, 0); ok(c); }; i.onerror = () => ok(null); i.src = v.png; });
    pac.versoes = pac.versoes.filter(v => v.c);
    return pac.versoes.length ? pac : null;
  };
  window.LogoClean = LC;
})();
