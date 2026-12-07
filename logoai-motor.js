/* TWIST LOGO AI — motor de processamento (roda no navegador, sem servidor).
   Tudo aqui é determinístico: não inventa letra, não troca texto, só limpa, separa cores e redesenha bordas. */
(function () {
  "use strict";
  const M = {};
  const MAX_FONTE = 1600;

  /* ---------------- utilidades ---------------- */
  const novoCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const hex = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const rgbDe = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const croma = c => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  const lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const d2 = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; };
  const matiz = c => { const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn; if (!dd) return 0; let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; return h < 0 ? h + 360 : h; };
  M.hex = hex; M.rgbDe = rgbDe; M.novoCanvas = novoCanvas;

  /* ---------------- 0. fonte: aplica recorte, áreas apagadas e giro ---------------- */
  // ed = {giro: graus, corte: [x,y,w,h] | null, apagar: [[x,y,w,h],...]} em pixels da imagem original
  M.montarFonte = function (orig, ed) {
    ed = ed || {};
    let c = orig, W = orig.width, H = orig.height;
    if (ed.giro) {
      const a = ed.giro * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const NW = Math.ceil(W * cs + H * sn), NH = Math.ceil(W * sn + H * cs), r = novoCanvas(NW, NH), rg = r.getContext("2d");
      const fundo = M.corDoFundoRapida(orig);
      if (fundo) { rg.fillStyle = fundo; rg.fillRect(0, 0, NW, NH); }
      rg.imageSmoothingQuality = "high"; rg.translate(NW / 2, NH / 2); rg.rotate(a); rg.drawImage(orig, -W / 2, -H / 2);
      c = r; W = NW; H = NH;
    }
    if (ed.apagar && ed.apagar.length) {
      // apagar = pintar com a cor do fundo (ou transparente se a imagem já tem transparência)
      const r = novoCanvas(W, H), g = r.getContext("2d"); g.drawImage(c, 0, 0);
      const fundo = M.corDoFundoRapida(c);
      for (const q of ed.apagar) { if (fundo) { g.fillStyle = fundo; g.fillRect(q[0], q[1], q[2], q[3]); } else g.clearRect(q[0], q[1], q[2], q[3]); }
      c = r;
    }
    if (ed.corte && !ed.semCorte) {
      const [x, y, w, h] = ed.corte.map(Math.round), r = novoCanvas(Math.max(1, w), Math.max(1, h));
      r.getContext("2d").drawImage(c, x, y, w, h, 0, 0, w, h); c = r;
    }
    if (ed.semLimite) return c;
    const k = Math.min(1, MAX_FONTE / Math.max(c.width, c.height));
    if (k < 1 || c === orig) { const r = novoCanvas(Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k))), rg = r.getContext("2d"); rg.imageSmoothingQuality = "high"; rg.drawImage(c, 0, 0, r.width, r.height); c = r; }
    return c;
  };
  M.corDoFundoRapida = function (c) {
    const W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data;
    let tr = 0, n = 0; const R = [], G = [], B = [];
    const pega = p => { n++; if (d[p * 4 + 3] < 200) tr++; R.push(d[p * 4]); G.push(d[p * 4 + 1]); B.push(d[p * 4 + 2]); };
    for (let x = 0; x < W; x += 2) { pega(x); pega((H - 1) * W + x); } for (let y = 0; y < H; y += 2) { pega(y * W); pega(y * W + W - 1); }
    if (tr > n * 0.3) return null;
    const med = a => a.sort((u, v) => u - v)[a.length >> 1];
    return hex([med(R), med(G), med(B)]);
  };

  /* ---------------- 1. análise: fundo, cores ---------------- */
  // cfg: {tol, miolo, k (0 = automático)}
  M.analisar = function (fonte, cfg) {
    const W = fonte.width, H = fonte.height, N = W * H;
    const d = fonte.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const info = { W, H, avisos: [], fundo: "" };
    const al = new Float32Array(N), eleg = new Uint8Array(N);
    // --- tipo de fundo ---
    let transp = 0; for (let p = 0; p < N; p += 5) if (d[p * 4 + 3] < 245) transp++;
    let bgs = null;
    if (transp > N / 5 * 0.02) {
      info.fundo = "transparente"; for (let p = 0; p < N; p++) { al[p] = d[p * 4 + 3] / 255; eleg[p] = 1; }
    } else {
      // agrupa as cores da borda (inclui uma faixa de 3 px)
      const baldes = new Map(); let tot = 0;
      const pega = p => { const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], k = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4); let e = baldes.get(k); if (!e) baldes.set(k, e = [0, 0, 0, 0]); e[0] += r; e[1] += g; e[2] += b; e[3]++; tot++; };
      for (let f = 0; f < 3; f++) { for (let x = 0; x < W; x++) { pega(f * W + x); pega((H - 1 - f) * W + x); } for (let y = 0; y < H; y++) { pega(y * W + f); pega(y * W + W - 1 - f); } }
      // junta baldes vizinhos (cores quase iguais)
      let grupos = [...baldes.values()].map(e => ({ c: [e[0] / e[3], e[1] / e[3], e[2] / e[3]], n: e[3] })).sort((a, b) => b.n - a.n);
      const fund = [];
      for (const g of grupos) { const f = fund.find(o => d2(o.c, g.c) < 28 * 28); if (f) { const t = f.n + g.n; f.c = f.c.map((v, i) => (v * f.n + g.c[i] * g.n) / t); f.n = t; } else fund.push({ c: g.c.slice(), n: g.n }); }
      fund.sort((a, b) => b.n - a.n);
      const s1 = fund[0].n / tot, s2 = fund[1] ? fund[1].n / tot : 0;
      if (s2 > 0.2 && s1 + s2 > 0.85 && croma(fund[0].c) < 30 && croma(fund[1].c) < 30 && lum(fund[0].c) > 150 && lum(fund[1].c) > 150) {
        bgs = [fund[0].c, fund[1].c]; info.fundo = "xadrez falso de transparência";
      } else {
        bgs = [fund[0].c];
        const l = lum(fund[0].c), cr = croma(fund[0].c);
        info.fundo = cr > 40 ? "colorido" : l > 225 ? "branco" : l < 45 ? "preto" : "cinza";
        if (s1 < 0.55) { info.fundo += " com textura/foto"; info.avisos.push("O fundo parece foto ou textura: confira se a logo saiu inteira e, se precisar, use Extrair elemento."); }
      }
      info.bg = bgs;
      const tol = cfg.tol, suave = 22;
      const dist = new Float32Array(N), qbg = new Uint8Array(N);
      for (let p = 0; p < N; p++) { let m = 1e9, qi = 0; for (let i = 0; i < bgs.length; i++) { const r = d[p * 4] - bgs[i][0], g = d[p * 4 + 1] - bgs[i][1], b = d[p * 4 + 2] - bgs[i][2], v = Math.sqrt(r * r * .3 + g * g * .59 + b * b * .11) * 1.6; if (v < m) { m = v; qi = i; } } dist[p] = m; qbg[p] = qi; }
      info.qbg = qbg;
      const a0 = v => v <= tol ? 0 : v >= tol + suave ? 1 : (v - tol) / suave;
      for (let p = 0; p < N; p++) al[p] = 1;
      if (tol > 0) {
        if (cfg.miolo) { for (let p = 0; p < N; p++) { al[p] = a0(dist[p]); eleg[p] = 1; } }
        else {
          const vis = new Uint8Array(N), pilha = new Int32Array(N); let n = 0;
          const push = p => { if (!vis[p] && dist[p] < tol + suave) { vis[p] = 1; pilha[n++] = p; } };
          for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
          while (n) { const p = pilha[--n], x = p % W; al[p] = a0(dist[p]); if (dist[p] >= tol) continue; if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (p >= W) push(p - W); if (p < N - W) push(p + W); }
          eleg.set(vis); for (let k = 0; k < 3; k++) { const e2 = eleg.slice(); for (let p = 0; p < N; p++) if (e2[p]) { const x = p % W; if (x > 0) eleg[p - 1] = 1; if (x < W - 1) eleg[p + 1] = 1; if (p >= W) eleg[p - W] = 1; if (p < N - W) eleg[p + W] = 1; } }
        }
      }
    }
    // --- resolução ---
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (al[y * W + x] > .5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    info.conteudo = x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
    if (info.conteudo) {
      const lado = Math.max(info.conteudo[2], info.conteudo[3]);
      info.baixaRes = lado < 900; info.ladoOrig = lado;
      // logo encostando na borda = pode estar cortada
      if (bgs && (x0 <= 1 || y0 <= 1 || x1 >= W - 2 || y1 >= H - 2)) info.avisos.push("A logo encosta na borda da imagem: pode ter uma parte cortada. Confira com o original.");
    }
    // --- cores: k-means em pixels de miolo (sem a mistura de borda) ---
    const dd = (p, q) => Math.abs(d[p * 4] - d[q * 4]) + Math.abs(d[p * 4 + 1] - d[q * 4 + 1]) + Math.abs(d[p * 4 + 2] - d[q * 4 + 2]);
    let idx = [];
    for (let p = W; p < N - W; p++) if (al[p] > .9 && dd(p, p - 1) < 40 && dd(p, p + 1) < 40 && dd(p, p - W) < 40 && dd(p, p + W) < 40) idx.push(p);
    if (idx.length < 50) { idx = []; for (let p = 0; p < N; p++) if (al[p] > .6) idx.push(p); }
    const todos = []; for (let p = 0; p < N; p += 3) if (al[p] > .6) todos.push(p);
    const C = kmeans(d, idx, cfg.k || 8, !cfg.k, todos);
    info.nCores = C.length;
    return { W, H, N, d, al, eleg, bgs, C, info, cfg: Object.assign({}, cfg) };
  };

  function kmeans(d, idx, k, auto, todos) {
    if (!idx.length) return [];
    const step = Math.max(1, Math.floor(idx.length / 30000)), S = [];
    for (let i = 0; i < idx.length; i += step) { const p = idx[i] * 4; S.push([d[p], d[p + 1], d[p + 2]]); }
    const C = [S[0].slice()];
    while (C.length < k) { let best = -1, bi = 0; for (let i = 0; i < S.length; i += 3) { let m = 1e9; for (const c of C) { const v = d2(S[i], c); if (v < m) m = v; } if (m > best) { best = m; bi = i; } } if (best < 30) break; C.push(S[bi].slice()); }
    const roda = () => {
      for (let it = 0; it < 14; it++) {
        const s = C.map(() => [0, 0, 0, 0]);
        for (const q of S) { let m = 1e9, j = 0; for (let c = 0; c < C.length; c++) { const v = d2(q, C[c]); if (v < m) { m = v; j = c; } } s[j][0] += q[0]; s[j][1] += q[1]; s[j][2] += q[2]; s[j][3]++; }
        s.forEach((v, j) => { if (v[3]) C[j] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; });
      }
    };
    roda();
    if (auto) {
      // automático: junta cores muito parecidas e some com grupos insignificantes
      let mudou = true;
      while (mudou && C.length > 1) {
        mudou = false;
        for (let i = 0; i < C.length && !mudou; i++) for (let j = i + 1; j < C.length && !mudou; j++) if (d2(C[i], C[j]) < 42 * 42) { C[i] = C[i].map((v, t) => (v + C[j][t]) / 2); C.splice(j, 1); mudou = true; }
        if (mudou) roda();
      }
    }
    // quanto cada cor ocupa: conta em todos os pixels da logo (texto fino quase não tem "miolo")
    const T = todos && todos.length ? todos : idx, stT = Math.max(1, Math.floor(T.length / 40000));
    const cont = new Array(C.length).fill(0); let tot = 0;
    for (let i = 0; i < T.length; i += stT) { const p = T[i] * 4, q = [d[p], d[p + 1], d[p + 2]]; let m = 1e9, j = 0; for (let c = 0; c < C.length; c++) { const v = d2(q, C[c]); if (v < m) { m = v; j = c; } } cont[j]++; tot++; }
    let L = C.map((c, j) => ({ c, n: cont[j] / Math.max(1, tot) })).sort((a, b) => b.n - a.n);
    if (auto) L = L.filter((o, i) => i === 0 || o.n > 0.002);
    return L;
  }

  /* ---------------- 2. paleta automática: sombra, brilho, degradê ---------------- */
  M.paletaAuto = function (A) {
    const C = A.C, pal = C.map(o => ({ c: o.c, cor: hex(o.c), fora: false, motivo: "", n: o.n }));
    const temCor = C.some(o => croma(o.c) >= 50 && o.n > 0.05);
    const bg = A.bgs ? A.bgs[0] : null;
    pal.forEach((p, i) => {
      if (i === 0 && pal.length > 1 && p.n > 0.5) return; // a cor principal nunca sai sozinha
      const cr = croma(p.c), l = lum(p.c);
      if (bg && d2(p.c, bg) < 38 * 38) { p.fora = true; p.motivo = "resto do fundo"; return; }
      if (temCor && cr < 28 && l > 105 && l < 238 && p.n < 0.4 && (!bg || lum(bg) > l)) { p.fora = true; p.motivo = "sombra?"; return; }
    });
    // degradê: cores do mesmo tom viram uma só (fica a mais usada)
    for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) {
      const a = pal[i], b = pal[j]; if (a.fora || b.fora || b.junto != null) continue;
      if (croma(a.c) >= 40 && croma(b.c) >= 40) {
        let dh = Math.abs(matiz(a.c) - matiz(b.c)); dh = Math.min(dh, 360 - dh);
        if (dh < 20 && d2(a.c, b.c) < 120 * 120) { b.junto = i; b.cor = a.cor; b.motivo = "degradê"; }
      }
      // degradê cinza (metálico)
      if (croma(a.c) < 25 && croma(b.c) < 25 && Math.abs(lum(a.c) - lum(b.c)) < 70 && !temCor) { b.junto = i; b.cor = a.cor; b.motivo = "degradê"; }
    }
    return pal;
  };

  /* ---------------- 3. rótulos por pixel + cobertura ---------------- */
  function rotular(A, pal, limpa) {
    const { W, H, N, d, al, eleg, bgs, C } = A, nc = C.length;
    const L = new Int8Array(N), COB = new Float32Array(N), cc = C.map(o => o.c);
    const dif = bgs ? bgs.map(bg => cc.map(c => [c[0] - bg[0], c[1] - bg[1], c[2] - bg[2]])) : null;
    const n2 = dif ? dif.map(df => df.map(v => v[0] * v[0] + v[1] * v[1] + v[2] * v[2])) : null;
    for (let p = 0; p < N; p++) {
      const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2];
      const qb = bgs ? (A.info.qbg ? A.info.qbg[p] : 0) : 0, bgc = bgs ? bgs[qb] : null;
      let m = 1e9, j = 0, tj = 1;
      for (let c = 0; c < nc; c++) {
        let t = 1, ex, ey, ez;
        if (bgc && eleg[p] && n2[qb][c] > 900) {
          const df = dif[qb][c]; t = ((r - bgc[0]) * df[0] + (g - bgc[1]) * df[1] + (b - bgc[2]) * df[2]) / n2[qb][c]; t = t < 0 ? 0 : t > 1 ? 1 : t;
          ex = r - (bgc[0] + t * df[0]); ey = g - (bgc[1] + t * df[1]); ez = b - (bgc[2] + t * df[2]);
        } else { ex = r - cc[c][0]; ey = g - cc[c][1]; ez = b - cc[c][2]; }
        const v = ex * ex + ey * ey + ez * ez;
        if (v < m - 1 || (Math.abs(v - m) <= 1 && t > tj)) { m = v; j = c; tj = t; }
      }
      let cob = bgs ? (eleg[p] ? tj : 1) : al[p];
      if (bgs && eleg[p] && n2[qb][j] <= 900) cob = al[p];
      if (pal[j].fora) cob = 0;
      COB[p] = cob; L[p] = cob < .5 ? -1 : j;
    }
    // limpar: filtro de maioria (só troca cor por cor) + manchas pequenas
    let A2 = L;
    if (limpa) {
      let B = new Int8Array(N); const cnt = new Int32Array(nc + 1);
      for (let it = 0; it < Math.min(limpa, 2); it++) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const p = y * W + x, v = A2[p]; if (v < 0) { B[p] = v; continue; }
          cnt.fill(0);
          for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; cnt[A2[yy * W + xx] + 1]++; } }
          if (cnt[v + 1] >= 3) { B[p] = v; continue; }
          let bv = v, bc = 0; for (let c = 1; c <= nc; c++) if (cnt[c] > bc) { bc = cnt[c]; bv = c - 1; } B[p] = bv;
        }
        const t = A2; A2 = B; B = t === L ? new Int8Array(N) : t;
      }
      const T = [0, 6, 20, 50, 120][limpa] * Math.max(1, N / 250000), comp = new Int32Array(N).fill(-1), fila = new Int32Array(N);
      for (let p0 = 0; p0 < N; p0++) {
        if (comp[p0] >= 0 || A2[p0] < 0) continue;
        const v = A2[p0]; let n = 0, h = 0; fila[n++] = p0; comp[p0] = p0; const viz = new Map();
        while (h < n) { const p = fila[h++], x = p % W; for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N) continue; if (A2[q] === v) { if (comp[q] < 0) { comp[q] = p0; fila[n++] = q; } } else viz.set(A2[q], (viz.get(A2[q]) || 0) + 1); } }
        if (n < T) {
          let bv = -1, bc = 0; viz.forEach((c, k2) => { if (k2 >= 0 && c > bc) { bc = c; bv = k2; } });
          if (bv < 0 && n >= T / 6) continue; // ilha solta só some se for minúscula (pingo de i fica)
          for (let i = 0; i < n; i++) { A2[fila[i]] = bv; if (bv < 0) COB[fila[i]] = 0; }
        }
      }
    }
    return { L: A2, COB };
  }

  /* ---------------- distância (EDT) para espessura mínima ---------------- */
  function edt1(f, n, out, v, z) { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; while (true) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break; } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } }
  // distância ao pixel "alvo" mais próximo (alvo = 1)
  function distancia(alvo, W, H) {
    const INF = 1e12, D = new Float64Array(W * H), n = Math.max(W, H), f = new Float64Array(n), o = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let p = 0; p < W * H; p++) D[p] = alvo[p] ? 0 : INF;
    for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = D[y * W + x]; edt1(f, H, o, v, z); for (let y = 0; y < H; y++) D[y * W + x] = o[y]; }
    for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = D[y * W + x]; edt1(f, W, o, v, z); for (let x = 0; x < W; x++) D[y * W + x] = Math.sqrt(o[x]); }
    return D;
  }

  /* ---------------- 4. render em alta ---------------- */
  // cfg: {modo:'preta'|'colorida'|'fundo'|'serigrafia'|'uma', corUma, suav, esp, limpa, ladoPx, larguraMm, minMm, marcarFinos}
  M.renderizar = function (A, pal, cfg) {
    const { W, H, N } = A;
    if (cfg.modo === "fundo") return renderFundo(A, pal, cfg);
    const { L, COB } = rotular(A, pal, cfg.limpa);
    const corDe = j => cfg.modo === "serigrafia" ? "#000000" : cfg.modo === "preta" ? (cfg.corUnica || "#000000") : cfg.modo === "uma" ? cfg.corUma : pal[j].cor;
    const grupos = new Map();
    pal.forEach((p, j) => { if (p.fora) return; const h = corDe(j).toLowerCase(); if (!grupos.has(h)) grupos.set(h, []); grupos.get(h).push(j); });
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (L[p] >= 0 || COB[p] > 0.2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) return null;
    const pad = 3, cw = x1 - x0 + 1 + pad * 2, ch = y1 - y0 + 1 + pad * 2;
    const s = cfg.ladoPx / Math.max(cw, ch), OW = Math.max(1, Math.round(cw * s)), OH = Math.max(1, Math.round(ch * s)), ON = OW * OH;
    const sig = (cfg.suav / 10) * s * 0.8, lim = 0.5 - cfg.esp * 0.06;
    const soma = new Float32Array(ON), melhor = new Float32Array(ON), qual = new Uint8Array(ON);
    const gl = [...grupos.keys()];
    const mc = novoCanvas(cw, ch), mg = mc.getContext("2d");
    const big = novoCanvas(OW, OH), bg = big.getContext("2d", { willReadFrequently: true });
    gl.forEach((h, gi) => {
      const set = new Set(grupos.get(h)), im = mg.createImageData(cw, ch), q = im.data;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const p = y * W + x, v = L[p]; let j = v;
        if (v < 0) { if (COB[p] <= 0) continue; let bc = 0; for (const q2 of [p - 1, p + 1, p - W, p + W]) { if (q2 >= 0 && q2 < N && L[q2] >= 0 && COB[q2] > bc) { bc = COB[q2]; j = L[q2]; } } if (j < 0) continue; }
        if (set.has(j)) q[((y - y0 + pad) * cw + (x - x0 + pad)) * 4 + 3] = Math.round(Math.min(1, COB[p]) * 255);
      }
      mg.putImageData(im, 0, 0);
      bg.clearRect(0, 0, OW, OH); bg.filter = sig > 0.3 ? `blur(${sig.toFixed(2)}px)` : "none"; bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = "high"; bg.drawImage(mc, 0, 0, OW, OH); bg.filter = "none";
      const r = bg.getImageData(0, 0, OW, OH).data;
      for (let p = 0; p < ON; p++) { const v = r[p * 4 + 3] / 255; if (!v) continue; soma[p] += v; if (v > melhor[p]) { melhor[p] = v; qual[p] = gi; } }
    });
    const largura = Math.max(0.04, 0.5 / Math.max(sig, 1));
    const alfa = new Uint8Array(ON);
    for (let p = 0; p < ON; p++) { const v = Math.min(1, soma[p]); if (!v) continue; let a = (v - lim) / largura + 0.5; if (a <= 0) continue; if (a > 1) a = 1; alfa[p] = Math.round(a * 255); }
    // --- serigrafia: espessura mínima dos traços ---
    let finos = null, nFinos = 0;
    if (cfg.modo === "serigrafia" && cfg.minMm > 0) {
      const mm = cfg.larguraMm || 80, pxPorMm = OW / mm, r = cfg.minMm * pxPorMm / 2;
      if (r >= 0.8) {
        const f = Math.min(1, 2500 / Math.max(OW, OH)), SW = Math.max(1, Math.round(OW * f)), SH = Math.max(1, Math.round(OH * f)), rs = r * f;
        const sm = new Uint8Array(SW * SH);
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) sm[y * SW + x] = alfa[Math.min(OH - 1, Math.round(y / f)) * OW + Math.min(OW - 1, Math.round(x / f))] > 127 ? 1 : 0;
        const fundo = sm.map(v => 1 - v), Dbg = distancia(fundo, SW, SH);
        const nucleo = new Uint8Array(SW * SH); for (let p = 0; p < SW * SH; p++) nucleo[p] = Dbg[p] > rs ? 1 : 0;
        const Dn = distancia(nucleo, SW, SH);
        const fino = new Uint8Array(SW * SH); for (let p = 0; p < SW * SH; p++) if (sm[p] && Dn[p] > rs * 1.5 + 1) { fino[p] = 1; nFinos++; } // quina não é traço fino: fica a até rs·√2 do miolo
        const Df = distancia(fino, SW, SH), add = new Uint8Array(SW * SH);
        for (let p = 0; p < SW * SH; p++) if (!sm[p] && Df[p] <= rs * 0.7) add[p] = 1;
        finos = new Uint8Array(ON);
        for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
          const sp = Math.min(SH - 1, Math.floor(y * f)) * SW + Math.min(SW - 1, Math.floor(x * f)), p = y * OW + x;
          if (fino[sp]) finos[p] = 1;
          if (add[sp] && cfg.engrossar) { alfa[p] = 255; finos[p] = 2; }
        }
        nFinos = Math.round(nFinos / (f * f));
      }
    }
    const out = new ImageData(OW, OH), o = out.data, rgb = gl.map(rgbDe);
    for (let p = 0; p < ON; p++) { const a = alfa[p]; if (!a) continue; const c = rgb[qual[p]] || [0, 0, 0]; o[p * 4] = c[0]; o[p * 4 + 1] = c[1]; o[p * 4 + 2] = c[2]; o[p * 4 + 3] = a; }
    const canvas = novoCanvas(OW, OH); canvas.getContext("2d").putImageData(out, 0, 0);
    return { OW, OH, canvas, alfa, qual, cores: gl, finos, nFinos, vetorizavel: true };
  };

  function renderFundo(A, pal, cfg) {
    const { W, H, N, d } = A;
    // aqui só sai o fundo: sombra e brilho ficam (todas as cores valem); a borda usa a cobertura real do pixel
    let al = A.al;
    if (A.bgs) { const { COB } = rotular(A, pal.map(p => Object.assign({}, p, { fora: false })), 0); al = new Float32Array(N); for (let p = 0; p < N; p++) al[p] = Math.min(A.al[p] < 1 ? Math.max(A.al[p], COB[p]) : 1, COB[p] > 0.98 ? 1 : COB[p]); }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (al[y * W + x] > .1) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const pad = 3, cw = x1 - x0 + 1 + pad * 2, ch = y1 - y0 + 1 + pad * 2;
    const src = novoCanvas(cw, ch), sg = src.getContext("2d"), im = sg.createImageData(cw, ch), q = im.data;
    // descontamina a borda: tira a cor do fundo do pixel misturado
    const bg = A.bgs ? A.bgs[0] : null;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = y * W + x, a = al[p], o = ((y - y0 + pad) * cw + (x - x0 + pad)) * 4; if (a <= 0) continue;
      for (let c = 0; c < 3; c++) { let v = d[p * 4 + c]; if (bg && a < 1 && a > 0.05) v = (v - bg[c] * (1 - a)) / a; q[o + c] = Math.max(0, Math.min(255, v)); }
      q[o + 3] = Math.round(a * 255);
    }
    sg.putImageData(im, 0, 0);
    const s = cfg.ladoPx / Math.max(cw, ch), OW = Math.round(cw * s), OH = Math.round(ch * s);
    const canvas = novoCanvas(OW, OH), g = canvas.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, OW, OH);
    return { OW, OH, canvas, vetorizavel: false };
  }

  /* ---------------- 5. vetorização real ---------------- */
  // marching squares no campo de cada cor, simplificação e curvas de Bézier
  M.vetorizar = function (R, opts) {
    opts = opts || {};
    const { OW, OH, alfa, qual, cores } = R;
    const f = Math.min(1, (opts.maxLado || 2400) / Math.max(OW, OH)), TW = Math.max(2, Math.round(OW * f)), TH = Math.max(2, Math.round(OH * f));
    const camadas = []; let nos = 0;
    cores.forEach((cor, gi) => {
      // campo médio da cor (0..1) na grade de traço, com 1 px de folga em volta
      const GW = TW + 2, GH = TH + 2, F = new Float32Array(GW * GH), cnt = new Float32Array(GW * GH);
      for (let y = 0; y < OH; y++) { const ty = Math.min(TH - 1, Math.floor(y * f)) + 1; for (let x = 0; x < OW; x++) { const p = y * OW + x, i = ty * GW + Math.min(TW - 1, Math.floor(x * f)) + 1; cnt[i]++; if (qual[p] === gi && alfa[p]) F[i] += alfa[p] / 255; } }
      let tem = false; for (let i = 0; i < F.length; i++) if (cnt[i]) { F[i] /= cnt[i]; if (F[i] > .5) tem = true; }
      if (!tem) return;
      const loops = contornos(F, GW, GH);
      const partes = [];
      for (const lp of loops) {
        if (lp.length < 4) continue;
        let area = 0; for (let i = 0; i < lp.length; i++) { const a = lp[i], b = lp[(i + 1) % lp.length]; area += a[0] * b[1] - b[0] * a[1]; }
        if (Math.abs(area) / 2 < 1.5) continue;
        const simp = rdpFechado(lp, opts.eps || 0.45);
        if (simp.length < 3) continue;
        // volta para pixels de saída (tira a folga de 1 px)
        const pts = simp.map(p => [(p[0] - 1 + 0.5) / f, (p[1] - 1 + 0.5) / f]);
        partes.push(curvas(pts)); nos += pts.length;
      }
      if (partes.length) camadas.push({ cor, partes });
    });
    return { W: OW, H: OH, camadas, nos };
  };

  function contornos(F, W, H) {
    const lim = 0.5, segs = new Map(); // chave do ponto -> lista de [outro ponto, id]
    const pts = new Map();
    const kh = (x, y) => (y * W + x) * 2, kv = (x, y) => (y * W + x) * 2 + 1; // aresta horizontal (x..x+1,y) e vertical (x,y..y+1)
    const ponto = (k, x0, y0, x1, y1, v0, v1) => { if (!pts.has(k)) { const t = (lim - v0) / (v1 - v0); pts.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } return k; };
    const liga = (a, b) => { (segs.get(a) || segs.set(a, []).get(a)).push(b); (segs.get(b) || segs.set(b, []).get(b)).push(a); };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const tl = F[y * W + x], tr = F[y * W + x + 1], br = F[(y + 1) * W + x + 1], bl = F[(y + 1) * W + x];
      const caso = (tl > lim ? 8 : 0) | (tr > lim ? 4 : 0) | (br > lim ? 2 : 0) | (bl > lim ? 1 : 0);
      if (caso === 0 || caso === 15) continue;
      const T = () => ponto(kh(x, y), x, y, x + 1, y, tl, tr), B = () => ponto(kh(x, y + 1), x, y + 1, x + 1, y + 1, bl, br);
      const Le = () => ponto(kv(x, y), x, y, x, y + 1, tl, bl), Ri = () => ponto(kv(x + 1, y), x + 1, y, x + 1, y + 1, tr, br);
      const centro = (tl + tr + br + bl) / 4 > lim;
      switch (caso) {
        case 1: case 14: liga(Le(), B()); break;
        case 2: case 13: liga(B(), Ri()); break;
        case 3: case 12: liga(Le(), Ri()); break;
        case 4: case 11: liga(T(), Ri()); break;
        case 6: case 9: liga(T(), B()); break;
        case 7: case 8: liga(Le(), T()); break;
        case 5: if (centro) { liga(Le(), T()); liga(B(), Ri()); } else { liga(T(), Ri()); liga(Le(), B()); } break;
        case 10: if (centro) { liga(T(), Ri()); liga(Le(), B()); } else { liga(Le(), T()); liga(B(), Ri()); } break;
      }
    }
    const usados = new Set(), loops = [];
    for (const [k0] of segs) {
      if (usados.has(k0)) continue;
      const lp = []; let ant = -1, k = k0;
      while (k != null && !usados.has(k)) {
        usados.add(k); lp.push(pts.get(k));
        const viz = segs.get(k); let prox = null;
        for (const v of viz) if (v !== ant && !usados.has(v)) { prox = v; break; }
        ant = k; k = prox;
      }
      if (lp.length > 2) loops.push(lp);
    }
    return loops;
  }

  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    let mi = 0, md = 0;
    for (let i = 1; i < pts.length - 1; i++) { const dd = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (dd > md) { md = dd; mi = i; } }
    if (md <= eps) return [pts[0], pts[pts.length - 1]];
    const a = rdp(pts.slice(0, mi + 1), eps), b = rdp(pts.slice(mi), eps);
    return a.slice(0, -1).concat(b);
  }
  function rdpFechado(lp, eps) {
    // começa no ponto mais longe do primeiro, para não criar quina falsa
    let mi = 0, md = 0; for (let i = 1; i < lp.length; i++) { const dd = Math.hypot(lp[i][0] - lp[0][0], lp[i][1] - lp[0][1]); if (dd > md) { md = dd; mi = i; } }
    const a = rdp(lp.slice(0, mi + 1), eps), b = rdp(lp.slice(mi).concat([lp[0]]), eps);
    return a.slice(0, -1).concat(b.slice(0, -1));
  }
  // pontos -> segmentos (reta nas quinas, curva suave no resto)
  function curvas(P) {
    const n = P.length, canto = new Array(n), seg = [];
    for (let i = 0; i < n; i++) {
      const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
      const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...v1) || 1e-9, l2 = Math.hypot(...v2) || 1e-9;
      const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2);
      canto[i] = cos < 0.55; // virada maior que ~57 graus = quina
    }
    const tang = i => { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n]; return [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = P[i], b = P[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if ((canto[i] && canto[j]) || L < 0.8) { seg.push(["L", b]); continue; }
      let ta = canto[i] ? [0, 0] : tang(i), tb = canto[j] ? [0, 0] : tang(j);
      // limita o tamanho da alça
      const lim = (t) => { const l = Math.hypot(...t); return l > L * 1.2 ? [t[0] * L * 1.2 / l, t[1] * L * 1.2 / l] : t; };
      ta = lim(ta); tb = lim(tb);
      seg.push(["C", [a[0] + ta[0] / 3, a[1] + ta[1] / 3], [b[0] - tb[0] / 3, b[1] - tb[1] / 3], b]);
    }
    return { ini: P[0], seg };
  }

  M.svg = function (V, wMm, hMm) {
    const r = v => +v.toFixed(2);
    let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V.W} ${V.H}"` + (wMm ? ` width="${r(wMm)}mm" height="${r(hMm)}mm"` : ` width="${V.W}" height="${V.H}"`) + `>\n<!-- Twist Logo AI: vetor gerado a partir da logo do cliente -->\n`;
    for (const cm of V.camadas) {
      let dd = "";
      for (const pa of cm.partes) { dd += `M${r(pa.ini[0])} ${r(pa.ini[1])}`; for (const sg of pa.seg) dd += sg[0] === "L" ? `L${r(sg[1][0])} ${r(sg[1][1])}` : `C${r(sg[1][0])} ${r(sg[1][1])} ${r(sg[2][0])} ${r(sg[2][1])} ${r(sg[3][0])} ${r(sg[3][1])}`; dd += "Z"; }
      s += `<path fill="${cm.cor}" fill-rule="evenodd" d="${dd}"/>\n`;
    }
    return s + "</svg>\n";
  };

  M.pdfVetor = function (V, wMm, hMm, margemMm) {
    const pt = 72 / 25.4, mg = (margemMm || 0) * pt, PW = wMm * pt + mg * 2, PH = hMm * pt + mg * 2, k = (wMm * pt) / V.W;
    const X = x => (mg + x * k).toFixed(3), Y = y => (PH - mg - y * k).toFixed(3);
    let cont = "";
    for (const cm of V.camadas) {
      const [r, g, b] = rgbDe(cm.cor).map(v => (v / 255).toFixed(4));
      cont += `${r} ${g} ${b} rg\n`;
      for (const pa of cm.partes) { cont += `${X(pa.ini[0])} ${Y(pa.ini[1])} m\n`; for (const sg of pa.seg) cont += sg[0] === "L" ? `${X(sg[1][0])} ${Y(sg[1][1])} l\n` : `${X(sg[1][0])} ${Y(sg[1][1])} ${X(sg[2][0])} ${Y(sg[2][1])} ${X(sg[3][0])} ${Y(sg[3][1])} c\n`; cont += "h\n"; }
      cont += "f*\n";
    }
    const enc = new TextEncoder(), body = enc.encode(cont);
    const objs = [`<< /Type /Catalog /Pages 2 0 R >>`, `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW.toFixed(3)} ${PH.toFixed(3)}] /Contents 4 0 R /Resources << >> >>`];
    const partes = []; let tam = 0; const offs = [];
    const add = x => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); tam += b.length; };
    add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    objs.forEach((o, i) => { offs.push(tam); add(`${i + 1} 0 obj\n${o}\nendobj\n`); });
    offs.push(tam); add(`4 0 obj\n<< /Length ${body.length} >>\nstream\n`); add(body); add(`\nendstream\nendobj\n`);
    const xref = tam; let x = `xref\n0 5\n0000000000 65535 f \n`; offs.forEach(o => x += String(o).padStart(10, "0") + " 00000 n \n");
    add(x + `trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(partes, { type: "application/pdf" });
  };

  /* ---------------- fotolito de serigrafia: um clichê preto por cor ---------------- */
  // Cada cor da logo vira um clichê 100% preto, no tamanho real, todos no mesmo PDF, um ao lado do outro
  // com um espaço entre eles. Todos usam o mesmo quadro (o da logo inteira), então cada parte fica na posição
  // certa dentro do seu clichê e as cruzes de registro caem no mesmo lugar em todos.
  M.pdfFotolito = function (V, wMm, opts) {
    opts = opts || {};
    const pt = 72 / 25.4, n = V.camadas.length, gap = (opts.espacoMm == null ? 10 : opts.espacoMm) * pt;
    const cruz = opts.cruz !== false && n > 1;
    const fw = wMm * pt, k = fw / V.W, fh = V.H * k;
    const off = 5 * pt, tam = 2.5 * pt;                 // cruz a 5 mm do quadro, braço de 2,5 mm
    const mx = 12 * pt, myTop = 18 * pt, myBot = 20 * pt;
    const PW = mx * 2 + n * fw + (n - 1) * gap, PH = myTop + myBot + fh;
    const f = v => v.toFixed(3), sem = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[()\\]/g, "");
    let c = "0 g 0 G 0.3 w\n";
    const texto = (x, y, t, sz) => { c += `BT /F1 ${sz || 7} Tf ${f(x)} ${f(y)} Td (${sem(t)}) Tj ET\n`; };
    const marca = (x, y) => {
      const r = tam * 0.55, q = r * 0.5523;
      c += `${f(x - tam)} ${f(y)} m ${f(x + tam)} ${f(y)} l S\n${f(x)} ${f(y - tam)} m ${f(x)} ${f(y + tam)} l S\n`;
      c += `${f(x + r)} ${f(y)} m ${f(x + r)} ${f(y + q)} ${f(x + q)} ${f(y + r)} ${f(x)} ${f(y + r)} c ${f(x - q)} ${f(y + r)} ${f(x - r)} ${f(y + q)} ${f(x - r)} ${f(y)} c ${f(x - r)} ${f(y - q)} ${f(x - q)} ${f(y - r)} ${f(x)} ${f(y - r)} c ${f(x + q)} ${f(y - r)} ${f(x + r)} ${f(y - q)} ${f(x + r)} ${f(y)} c S\n`;
    };
    if (opts.titulo) texto(mx, PH - 9 * pt, opts.titulo, 8);
    const topo = PH - myTop;
    V.camadas.forEach((cm, i) => {
      const ox = mx + i * (fw + gap), X = x => f(ox + x * k), Y = y => f(topo - y * k);
      for (const pa of cm.partes) { c += `${X(pa.ini[0])} ${Y(pa.ini[1])} m\n`; for (const sg of pa.seg) c += sg[0] === "L" ? `${X(sg[1][0])} ${Y(sg[1][1])} l\n` : `${X(sg[1][0])} ${Y(sg[1][1])} ${X(sg[2][0])} ${Y(sg[2][1])} ${X(sg[3][0])} ${Y(sg[3][1])} c\n`; c += "h\n"; }
      c += "f*\n";
      if (cruz) { marca(ox + fw / 2, topo + off); marca(ox + fw / 2, topo - fh - off); }
    });
    const enc = new TextEncoder(), body = enc.encode(c);
    const objs = [`<< /Type /Catalog /Pages 2 0 R >>`, `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(PW)} ${f(PH)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`];
    const partes = []; let tamB = 0; const offs = [];
    const add = x => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); tamB += b.length; };
    add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    objs.forEach((o, i) => { offs.push(tamB); add(`${i + 1} 0 obj\n${o}\nendobj\n`); });
    offs.push(tamB); add(`4 0 obj\n<< /Length ${body.length} >>\nstream\n`); add(body); add(`\nendstream\nendobj\n`);
    offs.push(tamB); add(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
    const xref = tamB; let x = `xref\n0 6\n0000000000 65535 f \n`; offs.forEach(o => x += String(o).padStart(10, "0") + " 00000 n \n");
    add(x + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(partes, { type: "application/pdf" });
  };
  // nome aproximado da cor, para o rótulo do clichê
  M.nomeCor = function (h) {
    const c = rgbDe(h), l = lum(c), cr = croma(c), hu = matiz(c);
    if (cr < 30) return l < 60 ? "preto" : l > 215 ? "branco" : "cinza";
    for (const [lim, nm] of [[15, "vermelho"], [40, "laranja"], [65, "amarelo"], [165, "verde"], [200, "ciano"], [255, "azul"], [290, "roxo"], [335, "rosa"], [360, "vermelho"]]) if (hu < lim) return nm;
    return "cor";
  };

  /* ---------------- PNG com DPI e margem ---------------- */
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8, c = 0xFFFFFFFF) => { for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return c; };
  M.crc32 = u8 => (crc32(u8) ^ 0xFFFFFFFF) >>> 0;
  M.pngComDpi = async function (canvas, dpi) {
    const b = await new Promise(ok => canvas.toBlob(ok, "image/png")), u = new Uint8Array(await b.arrayBuffer());
    if (!dpi) return b;
    const ppm = Math.round(dpi / 0.0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
    dv.setUint32(0, 9); ch.set([112, 72, 89, 115], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1;
    dv.setUint32(17, M.crc32(ch.subarray(4, 17)));
    const pos = 8 + 25; // depois do IHDR
    return new Blob([u.subarray(0, pos), ch, u.subarray(pos)], { type: "image/png" });
  };
  M.comMargem = function (canvas, mgPx, fundo) {
    if (!mgPx && !fundo) return canvas;
    const c = novoCanvas(canvas.width + mgPx * 2, canvas.height + mgPx * 2), g = c.getContext("2d");
    if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(canvas, mgPx, mgPx); return c;
  };

  /* ---------------- ZIP (sem compressão) ---------------- */
  M.zip = async function (arquivos) { // [{nome, blob}]
    const enc = new TextEncoder(), partes = [], central = []; let off = 0;
    for (const a of arquivos) {
      const dados = new Uint8Array(await a.blob.arrayBuffer()), nome = enc.encode(a.nome), crc = M.crc32(dados);
      const h = new Uint8Array(30), v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
      v.setUint32(14, crc, true); v.setUint32(18, dados.length, true); v.setUint32(22, dados.length, true); v.setUint16(26, nome.length, true);
      partes.push(h, nome, dados);
      const c = new Uint8Array(46), cv = new DataView(c.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, dados.length, true); cv.setUint32(24, dados.length, true); cv.setUint16(28, nome.length, true); cv.setUint32(42, off, true);
      central.push(c, nome); off += 30 + nome.length + dados.length;
    }
    const tamC = central.reduce((s, x) => s + x.length, 0), fim = new Uint8Array(22), fv = new DataView(fim.buffer);
    fv.setUint32(0, 0x06054b50, true); fv.setUint16(8, arquivos.length, true); fv.setUint16(10, arquivos.length, true); fv.setUint32(12, tamC, true); fv.setUint32(16, off, true);
    return new Blob([...partes, ...central, fim], { type: "application/zip" });
  };

  /* ---------------- PDF de entrada ---------------- */
  let pdfjs = null;
  M.lerPdf = async function (arquivo, pagina) {
    if (!pdfjs) { pdfjs = await import(new URL("lib/pdf.min.js", location.href).href); pdfjs.GlobalWorkerOptions.workerSrc = new URL("lib/pdf.worker.min.js", location.href).href; }
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
    const pg = await doc.getPage(pagina || 1), v0 = pg.getViewport({ scale: 1 }), esc = Math.min(6, 2400 / Math.max(v0.width, v0.height));
    const vp = pg.getViewport({ scale: esc }), c = novoCanvas(Math.round(vp.width), Math.round(vp.height)), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: g, viewport: vp }).promise;
    return { canvas: c, paginas: doc.numPages };
  };
  M.lerArquivo = async function (f) {
    if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) return (await M.lerPdf(f, 1)).canvas;
    if (!/^image\//.test(f.type)) throw new Error("formato não suportado");
    const u = URL.createObjectURL(f);
    try {
      const im = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("imagem não abriu")); i.src = u; });
      let W = im.naturalWidth || 1000, H = im.naturalHeight || 1000;
      if (/svg/.test(f.type)) { const k = 2000 / Math.max(W, H); W = Math.round(W * k); H = Math.round(H * k); }
      const c = novoCanvas(W, H); c.getContext("2d").drawImage(im, 0, 0, W, H); return c;
    } finally { URL.revokeObjectURL(u); }
  };

  /* ---------------- preparo automático (para o botão e para o lote) ---------------- */
  M.configPadrao = () => ({ tol: 45, miolo: true, k: 0, suav: 12, esp: 0, limpa: 2, minMm: 0.4, engrossar: true, corUma: "#c8102e" });
  M.preparar = function (fonte, modo, cfgBase, ladoPx) {
    const cfg = Object.assign(M.configPadrao(), cfgBase || {});
    const A = M.analisar(fonte, cfg), pal = M.paletaAuto(A);
    const R = M.renderizar(A, pal, Object.assign({}, cfg, { modo, ladoPx: ladoPx || 3000 }));
    return { A, pal, R, cfg };
  };

  window.LogoMotor = M;
})();
