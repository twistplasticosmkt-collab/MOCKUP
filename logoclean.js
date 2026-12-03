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
  LC.textoEsp = function (txt, alt, track) {
    const f = LC.FONTE.replace("100px", alt + "px"), g0 = novo(10, 10).getContext("2d"); g0.font = f;
    const risco = new Set(LC.paresRisco(txt).map(p => p.i)), ch = [...txt], tr = alt * (track == null ? 0.05 : track);
    let w = alt * 0.2; const xs = []; ch.forEach((c, i) => { xs.push(w); w += g0.measureText(c).width + (i < ch.length - 1 ? tr + (risco.has(i) ? alt * 0.16 : 0) : 0); });
    const c = novo(w + alt * 0.2, alt * 1.5), g = c.getContext("2d"); g.font = f; g.fillStyle = LC.COR; ch.forEach((t, i) => g.fillText(t, xs[i], alt * 1.1)); return LC.aparar(c);
  };
  // ícone do WhatsApp em preto (aro, rabinho e fone)
  LC.iconeZap = function (a) {
    const c = novo(a, a), g = c.getContext("2d"); g.fillStyle = g.strokeStyle = LC.COR;
    g.lineWidth = a * 0.11; g.beginPath(); g.arc(a * 0.52, a * 0.47, a * 0.38, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(a * 0.2, a * 0.68); g.lineTo(a * 0.06, a * 0.96); g.lineTo(a * 0.36, a * 0.86); g.closePath(); g.fill();
    g.lineCap = "round"; g.lineWidth = a * 0.12; g.beginPath(); g.arc(a * 0.6, a * 0.39, a * 0.19, Math.PI * 0.5, Math.PI * 1.0); g.stroke();
    g.lineWidth = a * 0.15; g.beginPath(); g.moveTo(a * 0.41, a * 0.39); g.lineTo(a * 0.43, a * 0.28); g.stroke(); g.beginPath(); g.moveTo(a * 0.6, a * 0.58); g.lineTo(a * 0.71, a * 0.56); g.stroke();
    return c;
  };
  // linha de contato: WhatsApp (ícone + número), telefone, site ou Instagram
  LC.contato = function (tipo, valor) {
    valor = (valor || "").trim(); if (!valor || tipo === "nenhum") return null; const alt = 200;
    if (tipo === "site") valor = valor.replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
    if (tipo === "insta" && valor[0] !== "@") valor = "@" + valor.replace(/^.*instagram\.com\//i, "");
    const t = LC.textoEsp(valor, alt, 0.04);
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
    const m = Math.round(L * 0.12), X = Math.max(0, Math.floor(bb.x - m)), Y = Math.max(0, Math.floor(bb.y - m)), W = Math.min(base.width, Math.ceil(bb.x + bb.w + m)) - X, H = Math.min(base.height, Math.ceil(bb.y + bb.h + m)) - Y;
    const o = novo(W, H), g = o.getContext("2d"); g.drawImage(base, X, Y, W, H, 0, 0, W, H);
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
  // monta nome + contato na área (em mm): o nome o maior possível, o contato com no máx. 40% da altura
  LC.padrao = function (nome, cont, area) {
    const A = area || { w: LC.MM_W, h: LC.MM_H }, P = 60, gap = A.h * 0.075, rN = nome.width / nome.height; let hN, hC = 0, rC = 0;
    if (!cont) hN = Math.min(A.h, A.w / rN);
    else { // contato: até 28% da altura e, se der, não mais largo que o nome (como no padrão aprovado); nunca abaixo de ~2,4 mm de linha
      rC = cont.width / cont.height; const hC0 = Math.min(A.h * 0.28, A.w / rC); hN = Math.min(A.h - gap - hC0, A.w / rN);
      hC = Math.max(Math.min(hC0, hN * rN * 0.95 / rC), Math.min(hC0, 2.4)); }
    const wN = hN * rN, wC = hC * rC, W = Math.max(wN, wC), H = hN + (cont ? gap + hC : 0), c = novo(W * P, H * P), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
    g.drawImage(nome, (W - wN) / 2 * P, 0, wN * P, hN * P); if (cont) g.drawImage(cont, (W - wC) / 2 * P, (hN + gap) * P, wC * P, hC * P);
    return { c, mmN: hN / nome.height, mmC: cont ? hC / cont.height : 0 };
  };
  const menorEsp = (c, mm) => { const e = LC.espacos(c).filter(x => x.w < c.height * 0.25); return e.length ? Math.min(...e.map(x => x.w)) * mm : null; };
  // abre os espaços apertados (no tamanho real) do nome e do contato e remonta
  LC.montarPadrao = function (nomeCv, cont, area) {
    let r = LC.padrao(nomeCv, cont, area), n = nomeCv, k = cont;
    for (let i = 0; i < 2; i++) {
      n = LC.abrirLetras(n, LC.ESPACO_MIN / r.mmN * 1.15); if (k) k = LC.abrirLetras(k, LC.ESPACO_MIN / r.mmC * 1.15); r = LC.padrao(n, k, area);
    }
    const es = [menorEsp(n, r.mmN), k ? menorEsp(k, r.mmC) : null].filter(v => v != null);
    return { c: r.c, espMm: es.length ? Math.min(...es) : null, aberto: n.width !== nomeCv.width };
  };

  /* monta as opções seguindo a documentação Twist Clean Logo Designer:
     prioridade 1 nome, 2 símbolo, 3 ramo de atividade, 4 slogan/telefone/endereço (retirar quando não couber).
     o: { mmPx(c) -> mm por px depois de posta na área, area:{w,h}, nome, tel } */
  LC.opcoes = function (base, o) {
    const mmPx = o.mmPx, an = LC.analisar(base), ls = LC.letras(base, an, mmPx(base)), menor = ls[0], precisa = !!(menor && menor.mm < LC.LETRA_MIN), vs = [];
    const nota = (c) => { const l = LC.letras(c, LC.analisar(c), mmPx(c)); return { menorMm: l.length ? l[0].mm : null, ruim: !!(l.length && l[0].mm < LC.LETRA_MIN), vaz: LC.vazados(c, mmPx(c)) }; };
    const add = (id, nome, tipo, c, extra) => { if (!c) return; const n = nota(c), e = extra || {}, apertado = e.espMm != null && e.espMm < LC.ESPACO_MIN - 1e-6;
      const obs = (n.menorMm != null ? `menor letra: ${LC.fmm(n.menorMm)} mm` : "sem texto") + (e.espMm != null ? ` · espaço entre letras: ${LC.fmm(e.espMm)} mm` : "") + (e.aberto ? " (aberto pelo sistema)" : "") + (e.riscos && e.riscos.length ? (e.riscoOk ? ` · ${e.riscos.map(r => r.txt.split(" (")[0]).join(", ")} espaçado` : ` · confira ${e.riscos.map(r => r.txt).join(", ")}`) : "");
      vs.push(Object.assign({ id, nome, tipo, c, obs, ruim: n.ruim || apertado, apertado, menorMm: n.menorMm, vazados: n.vaz }, e)); };
    add("orig", "Logo do cliente", "original", base);
    // PADRÃO CLEAN (35 × 12 mm): só o nome + uma linha de contato; símbolo, slogan e texto miúdo saem
    const area0 = o.area || { w: LC.MM_W, h: LC.MM_H }, nomeTxt = (o.nome || "").trim(), riscos = LC.paresRisco(nomeTxt);
    const cont = LC.contato(o.tipo || "zap", o.contato != null ? o.contato : o.tel), cTxt = cont ? " + " + ({ zap: "WhatsApp", tel: "telefone", site: "site", insta: "Instagram" }[o.tipo || "zap"] || "contato") : "";
    const nomeOrig = an.linhas.length ? LC.nomeDaLogo(base, an) : null;
    if (nomeOrig) { const r1 = LC.montarPadrao(nomeOrig, cont, area0); add("pad1", "Padrão Clean: nome original" + cTxt, "padrao", r1.c, { espMm: r1.espMm, aberto: r1.aberto, riscos, riscoOk: false }); }
    if (nomeTxt) { const r2 = LC.montarPadrao(LC.textoEsp(nomeTxt, 200), cont, area0); add("pad2", "Padrão Clean: nome na fonte padrão" + cTxt, "padrao", r2.c, { espMm: r2.espMm, riscos, riscoOk: true }); }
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
    const p1 = vs.find(v => v.id === "pad1");
    const rec = (padrao && p1 && !riscos.length && !p1.ruim && p1.vazados <= 5 ? p1 : null) || cand.find(v => !v.ruim && !v.vazados) || cand.find(v => !v.ruim) || cand[0] || vs[0];
    rec.recomendada = true;
    return { versoes: vs, menor, precisa, temTexto: ls.length > 0, recomendada: rec, linhas: ls };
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

  /* passa as logos prontas do Twist Logo AI para a página da Linha Clean */
  const CHAVE = "twistCleanEnvio";
  LC.enviar = function (versoes, extra) {
    const pac = Object.assign({ quando: Date.now(), versoes: versoes.map(v => ({ id: v.id, nome: v.nome, obs: v.obs, ruim: !!v.ruim, incluir: !!v.incluir, png: v.c.toDataURL("image/png") })) }, extra || {});
    try { localStorage.setItem(CHAVE, JSON.stringify(pac)); return true; } catch (e) { return false; }
  };
  LC.receber = async function () {
    let pac = null; try { pac = JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) {}
    if (!pac || Date.now() - pac.quando > 6 * 3600e3) return null;
    localStorage.removeItem(CHAVE);
    for (const v of pac.versoes) v.c = await new Promise(ok => { const i = new Image(); i.onload = () => { const c = novo(i.naturalWidth, i.naturalHeight); c.getContext("2d").drawImage(i, 0, 0); ok(c); }; i.src = v.png; });
    return pac;
  };
  window.LogoClean = LC;
})();
