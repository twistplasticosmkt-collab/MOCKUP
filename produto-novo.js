/* ADICIONAR PRODUTO no gerador de mockup
   - Personalizado: entra só neste layout (some ao começar outro pedido ou recarregar a página).
   - Lançamento (permanente): entra no layout e o sistema baixa os 2 arquivos para subir no GitHub:
       catalogo.js (raiz) e imagens/<produto>.json (pasta imagens).
   Monta tudo sozinho a partir das fotos: página de cores (mesmo modelo das outras), página de medidas
   com a silhueta do produto e a área de impressão em cm, e a área da logo marcada em cima da foto. */
(function () {
  "use strict";
  const K = 1653 / 595.276, A4W = 1653, A4H = 2337, TOPO = 147.4;
  const $ = s => document.querySelector(s);
  const novo = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const lerImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("não consegui abrir a imagem")); i.src = src; });
  const lerArq = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  const hex = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const rgb = h => { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const slug = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "produto";

  /* ---------- fotos: fundo branco, máscara do produto e recorte ---------- */
  async function abrirFoto(file) {
    const i = await lerImg(await lerArq(file)), k = Math.min(1, 1600 / Math.max(i.width, i.height));
    const c = novo(i.width * k, i.height * k), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);   // PNG transparente vira fundo branco
    return c;
  }
  // produto = tudo que não é o fundo claro ligado à borda (o branco de dentro do produto continua produto)
  function mascara(c) {
    const W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data, N = W * H, fundo = new Uint8Array(N), fila = new Int32Array(N);
    const claro = p => Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 238;
    let n = 0; const por = p => { if (!fundo[p] && claro(p)) { fundo[p] = 1; fila[n++] = p; } };
    for (let x = 0; x < W; x++) { por(x); por((H - 1) * W + x); } for (let y = 0; y < H; y++) { por(y * W); por(y * W + W - 1); }
    for (let h = 0; h < n; h++) { const p = fila[h], x = p % W; if (x > 0) por(p - 1); if (x < W - 1) por(p + 1); if (p >= W) por(p - W); if (p < N - W) por(p + W); }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let p = 0; p < N; p++) if (!fundo[p]) { const x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error("não achei o produto na foto (o fundo precisa ser branco ou transparente)");
    return { W, H, fundo, bb: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  }
  // pinta o produto de outra cor mantendo sombra e brilho (para quando só tem uma foto)
  function pintar(c, m, cor) {
    const o = novo(c.width, c.height), g = o.getContext("2d"); g.drawImage(c, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data, [r, gg, b] = rgb(cor);
    for (let p = 0; p < m.W * m.H; p++) { if (m.fundo[p]) continue; const k = lum([d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]) / 255, f = 0.22 + 0.78 * k;
      d[p * 4] = r * f + 255 * Math.max(0, k - 0.93) * 6; d[p * 4 + 1] = gg * f + 255 * Math.max(0, k - 0.93) * 6; d[p * 4 + 2] = b * f + 255 * Math.max(0, k - 0.93) * 6; }
    g.putImageData(id, 0, 0); return o;
  }
  const mediana = (c, x, y, w, h) => {
    const d = c.getContext("2d").getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data, v = [[], [], []];
    for (let i = 0; i < d.length; i += 4) { v[0].push(d[i]); v[1].push(d[i + 1]); v[2].push(d[i + 2]); }
    return v.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
  };
  const jpg = (c, q) => c.toDataURL("image/jpeg", q || 0.88);

  /* ---------- modelos das páginas (copiados de um produto que já existe) ---------- */
  let modelo = null;
  async function modelos() {
    if (modelo) return modelo;
    const j = await (await fetch("imagens/style600.json", { cache: "no-cache" })).json();
    modelo = { fundo: await lerImg(j["p1_fundo.jpg"]), medidas: await lerImg(j["medidas.jpg"]) };
    return modelo;
  }
  function paginaFundo(M, titulo) {
    const c = novo(A4W, A4H), g = c.getContext("2d"); g.drawImage(M.fundo, 0, 0, A4W, A4H);
    g.fillStyle = "#fff"; g.fillRect(60, 262, 1532, 118);                                  // apaga o título do modelo
    let t = 120; g.fillStyle = "#233a7a"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    do { g.font = `bold ${t}px Arial, Helvetica, sans-serif`; t -= 2; } while (g.measureText(titulo).width > 1440 && t > 40);
    g.fillText(titulo, 826, 366); return c;
  }
  function paginaMedidas(M, foto, m, ar, cm) {
    const c = novo(A4W, A4H), g = c.getContext("2d"); g.drawImage(M.medidas, 0, 0, A4W, A4H);
    g.fillStyle = "#fff"; g.fillRect(62, 252, 1530, 1940);                                  // apaga a silhueta do modelo
    // silhueta cinza do produto, do mesmo tamanho das outras páginas de medidas
    const bb = m.bb, k = Math.min(1789 / bb.h, 1300 / bb.w), ox = 826 - bb.w * k / 2, oy = 372 + (1789 - bb.h * k) / 2;
    const s = novo(bb.w, bb.h), sg = s.getContext("2d"), id = sg.createImageData(bb.w, bb.h);
    for (let y = 0; y < bb.h; y++) for (let x = 0; x < bb.w; x++) { const p = (bb.y + y) * m.W + bb.x + x, q = (y * bb.w + x) * 4; if (!m.fundo[p]) { id.data[q] = 186; id.data[q + 1] = 185; id.data[q + 2] = 190; id.data[q + 3] = 255; } }
    sg.putImageData(id, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(s, ox, oy, bb.w * k, bb.h * k);
    // área de impressão: retângulo vermelho tracejado + cotas azuis em cm
    const rx = ox + (ar.x - bb.x) * k, ry = oy + (ar.y - bb.y) * k, rw = ar.w * k, rh = ar.h * k, az = "#1f5fa8", f = v => String(v).replace(".", ",");
    g.strokeStyle = "#e1251b"; g.lineWidth = 3; g.setLineDash([14, 9]); g.strokeRect(rx, ry, rw, rh); g.setLineDash([]);
    const seta = (x1, y1, x2, y2) => { g.strokeStyle = g.fillStyle = az; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      for (const [x, y, a] of [[x1, y1, Math.atan2(y1 - y2, x1 - x2)], [x2, y2, Math.atan2(y2 - y1, x2 - x1)]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 16 * Math.cos(a - 0.4), y - 16 * Math.sin(a - 0.4)); g.lineTo(x - 16 * Math.cos(a + 0.4), y - 16 * Math.sin(a + 0.4)); g.closePath(); g.fill(); } };
    const rot = (t, x, y, giro) => { g.save(); g.translate(x, y); if (giro) g.rotate(-Math.PI / 2); g.font = "26px Arial, Helvetica, sans-serif"; const w = g.measureText(t).width + 16;
      g.fillStyle = "#fff"; g.fillRect(-w / 2, -17, w, 34); g.fillStyle = az; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 0, 1); g.restore(); };
    seta(rx, ry - 26, rx + rw, ry - 26); rot(f(cm[0].toFixed(1)) + " cm", rx + rw / 2, ry - 26);
    seta(rx - 26, ry, rx - 26, ry + rh); rot(f(cm[1].toFixed(1)) + " cm", rx - 26, ry + rh / 2, true);
    return { c, area_medida: [rx / K, ry / K, rw / K, rh / K].map(v => +v.toFixed(2)) };
  }

  /* ---------- monta o produto no formato do catálogo ---------- */
  async function montar(o) {
    const M = await modelos();
    // fotos (uma por cor, ou uma só pintada em cada cor)
    let itens;
    if (o.modo === "uma") {
      const base = o.fotos[0], m = mascara(base);
      itens = o.cores.map(cr => ({ nome: cr.nome, c: pintar(base, m, cr.hex), m }));
    } else itens = o.fotos.map((c, i) => ({ nome: o.nomes[i], c, m: (o.mascaras && o.mascaras[i]) || mascara(c) }));
    const r0 = itens[0].m.bb, rel = { x: (o.area.x - r0.x) / r0.w, y: (o.area.y - r0.y) / r0.h, w: o.area.w / r0.w, h: o.area.h / r0.h };
    for (const it of itens) {
      const bb = it.m.bb, mg = Math.round(Math.max(bb.w, bb.h) * 0.015);
      it.cr = { x: Math.max(0, bb.x - mg), y: Math.max(0, bb.y - mg) }; it.cr.w = Math.min(it.c.width, bb.x + bb.w + mg) - it.cr.x; it.cr.h = Math.min(it.c.height, bb.y + bb.h + mg) - it.cr.y;
      it.ar = { x: bb.x + rel.x * bb.w, y: bb.y + rel.y * bb.h, w: rel.w * bb.w, h: rel.h * bb.h };
      it.corpo = mediana(it.c, it.ar.x + it.ar.w * 0.3, it.ar.y + it.ar.h * 0.3, it.ar.w * 0.4, it.ar.h * 0.4);
      it.cap = mediana(it.c, bb.x + bb.w * 0.35, bb.y + bb.h * 0.01, bb.w * 0.3, Math.max(2, bb.h * 0.04));
      const yy = Math.round(it.ar.y + it.ar.h / 2); let a = -1, z = -1;
      for (let x = bb.x; x < bb.x + bb.w; x++) if (!it.m.fundo[yy * it.m.W + x]) { if (a < 0) a = x; z = x; }
      it.corpoW = z > a ? z - a + 1 : it.ar.w * 1.1;
    }
    // página de cores: todas na mesma altura, lado a lado (até 6 por fileira), alinhadas pela base
    const n = itens.length, fil = n <= 6 ? 1 : 2, porFil = Math.ceil(n / fil), y0 = TOPO + 6, y1 = 770, hf = (y1 - y0) / fil;
    const hmed = itens.map(i => i.m.bb.h).sort((a, b) => a - b)[n >> 1], cores = {}, out = {};
    for (let f = 0; f < fil; f++) {
      const linha = itens.slice(f * porFil, (f + 1) * porFil), esc = linha.map(i => hmed / i.m.bb.h);
      const larg = linha.map((i, j) => i.cr.w * esc[j]), alt = linha.map((i, j) => i.cr.h * esc[j]), sl = larg.reduce((a, b) => a + b, 0);
      const k = Math.min(535 * 0.98 / sl, (hf - 6) / Math.max(...alt)), gap = (535 - sl * k) / (linha.length + 1), base = y0 + (f + 1) * hf - (hf - Math.max(...alt) * k) / 2;
      let x = 30 + gap;
      linha.forEach((it, j) => {
        const s = esc[j] * k, fw = it.cr.w * s, fh = it.cr.h * s, fx = x, fy = base - fh, id = f * porFil + j + 1;
        const crop = novo(it.cr.w, it.cr.h); crop.getContext("2d").drawImage(it.c, it.cr.x, it.cr.y, it.cr.w, it.cr.h, 0, 0, it.cr.w, it.cr.h);
        const kk = Math.min(1, 900 / crop.height), pc = novo(crop.width * kk, crop.height * kk); pc.getContext("2d").drawImage(crop, 0, 0, pc.width, pc.height);
        out[`peca${id}.jpg`] = jpg(pc);
        cores[id] = { id, n: it.nome, ink: lum(it.corpo) > 150 ? "#141414" : "#ffffff", pagina: 1,
          foto: [fx, fy, fw, fh].map(v => +v.toFixed(2)),
          area: [fx + (it.ar.x - it.cr.x) * s, fy + (it.ar.y - it.cr.y) * s, it.ar.w * s, it.ar.h * s].map(v => +v.toFixed(2)),
          corpo: hex(it.corpo), tipo: "opaco", cap: hex(it.cap), corpo_w: +(it.corpoW * s).toFixed(2) };
        x += fw + gap;
      });
    }
    out["p1_fundo.jpg"] = jpg(paginaFundo(M, o.titulo.toUpperCase()), 0.86);
    const med = paginaMedidas(M, itens[0].c, itens[0].m, itens[0].ar, o.cm);
    out["medidas.jpg"] = jpg(med.c, 0.86);
    const ids = Object.keys(cores).map(Number);
    const prod = { chave: o.chave, nome: o.nome, titulo: o.titulo, curvo: o.curvo, area_cm: o.cm, fator: 0.9,
      paginas: [{ n: 1, titulo: "Cores", itens: ids, espaco: [30, TOPO, 535, +(770 - TOPO).toFixed(1)], topo: TOPO, info: [26, TOPO - 6] }],
      area_medida: med.area_medida, cores: ids.map(i => cores[i]) };
    if (o.temporario) prod.temporario = true;
    return { prod, imagens: out };
  }

  window.TwistProdutoNovo = { montar, mascara };       // usado pelo shakeira-unica.js (pedido único da shakeira)

  /* ---------- tela ---------- */
  const css = `
  .pn-fundo[hidden]{display:none!important}
  .pn-fundo{position:fixed;inset:0;background:#0007;z-index:900;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}
  .pn{background:#fff;color:#14171c;border-radius:16px;width:min(980px,100%);padding:20px 22px;box-shadow:0 20px 60px #0004;font:14px/1.45 "Segoe UI",Arial,sans-serif}
  .pn,.pn *{text-align:left}.pn h3{margin:0 0 4px;font-size:20px}.pn .sub{color:#666;margin:0 0 12px}
  .pn .gr{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:760px){.pn .gr{grid-template-columns:1fr}}
  .pn label.c{text-align:left;align-items:stretch;display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;color:#555;margin-top:10px}
  .pn input[type=text],.pn input[type=number]{font:15px inherit;min-height:40px;border:1px solid #d6d9df;border-radius:9px;padding:6px 10px}
  .pn .op{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.pn .op label{border:1px solid #d6d9df;border-radius:9px;padding:8px 12px;cursor:pointer;font-weight:600;display:flex;gap:6px;align-items:center}
  .pn .op label:has(input:checked){border-color:#c8102e;background:#fff1f3;color:#c8102e}
  .pn .lin{display:flex;gap:6px;align-items:center;margin-top:6px}.pn .lin input[type=text]{flex:1}
  .pn .mini{border:1px solid #d6d9df;background:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-weight:600}
  .pn .marca{position:relative;border:1px solid #d6d9df;border-radius:12px;background:#fff;min-height:300px;display:flex;align-items:center;justify-content:center;margin-top:6px;user-select:none;touch-action:none}
  .pn .marca canvas{max-width:100%;max-height:420px;cursor:crosshair;display:block}
  .pn .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}
  .pn .bt button{min-height:42px;padding:8px 16px;border-radius:10px;border:1px solid #d6d9df;background:#fff;font-weight:700;cursor:pointer}
  .pn .bt .pri{background:#c8102e;border-color:#c8102e;color:#fff}
  .pn .msg{margin-top:10px;font-size:13px}.pn .msg.mal{color:#b3141b}.pn .msg.ok{color:#167a3e}
  .pn .dica{color:#777;font-size:12.5px;margin:4px 0 0}
  #bAddProd{width:100%;margin:0 0 10px;min-height:40px;border:1.5px dashed #c8102e;color:#c8102e;background:#fff;border-radius:10px;font-weight:700;cursor:pointer}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const lista = $("#produtos"); if (!lista) return;
  const bAdd = document.createElement("button"); bAdd.id = "bAddProd"; bAdd.type = "button"; bAdd.textContent = "＋ Adicionar produto (personalizado ou lançamento)";
  lista.parentNode.insertBefore(bAdd, lista);

  let tela = null, fotoArea = null, area = null, dx = 0;
  function abrir() {
    if (tela) { tela.hidden = false; return; }
    tela = document.createElement("div"); tela.className = "pn-fundo";
    tela.innerHTML = `<div class="pn" role="dialog" aria-label="Adicionar produto">
      <h3>Adicionar produto</h3><p class="sub">Suba a foto do produto com fundo branco ou transparente, marque onde vai a logo e diga o tamanho da área em cm.</p>
      <div class="op"><label><input type="radio" name="pnTipo" value="temp" checked> Personalizado <small>(só neste layout)</small></label><label><input type="radio" name="pnTipo" value="perm"> Lançamento <small>(fica para sempre: baixa os arquivos para subir no GitHub)</small></label></div>
      <div class="gr"><div>
        <label class="c">Nome do produto<input type="text" id="pnNome" placeholder="Ex.: Garrafa Fit 700 ml"></label>
        <label class="c">Título da página<input type="text" id="pnTit" placeholder="GARRAFA FIT 700 ML"></label>
        <div class="gr" style="gap:10px"><label class="c">Largura da área (cm)<input type="number" id="pnW" step="0.1" min="0.5" value="5"></label><label class="c">Altura da área (cm)<input type="number" id="pnH" step="0.1" min="0.5" value="8"></label></div>
        <label class="lin" style="margin-top:10px"><input type="checkbox" id="pnCurvo" checked> Produto redondo (a logo acompanha a curva)</label>
        <label class="c">Fotos</label>
        <div class="op"><label><input type="radio" name="pnModo" value="varias" checked> Uma foto por cor</label><label><input type="radio" name="pnModo" value="uma"> Uma foto só (o sistema pinta as cores)</label></div>
        <div id="pnFotos"></div>
        <button class="mini" id="pnMais" style="margin-top:6px">+ cor</button>
        <p class="dica" id="pnDica"></p>
      </div><div>
        <label class="c">Onde vai a logo <span class="dica">arraste em cima da foto para marcar a área de impressão</span></label>
        <div class="marca" id="pnMarca"><span class="dica">Suba a primeira foto</span></div>
      </div></div>
      <div class="msg" id="pnMsg"></div>
      <div class="bt"><button id="pnFechar">Cancelar</button><button class="pri" id="pnOk">Adicionar ao layout</button></div></div>`;
    document.body.appendChild(tela);
    tela.addEventListener("click", e => { if (e.target === tela) tela.hidden = true; });
    $("#pnFechar").onclick = () => { tela.hidden = true; };
    $("#pnNome").addEventListener("input", () => { if (!$("#pnTit").dataset.mexido) $("#pnTit").value = $("#pnNome").value.toUpperCase(); });
    $("#pnTit").addEventListener("input", () => { $("#pnTit").dataset.mexido = 1; });
    tela.querySelectorAll("input[name=pnModo]").forEach(r => r.addEventListener("change", linhas));
    tela.querySelectorAll("input[name=pnTipo]").forEach(r => r.addEventListener("change", () => { $("#pnOk").textContent = tipo() === "perm" ? "Adicionar e baixar os arquivos" : "Adicionar ao layout"; }));
    $("#pnMais").onclick = () => { linha(); };
    $("#pnOk").onclick = confirmar;
    linhas();
  }
  const tipo = () => tela.querySelector("input[name=pnTipo]:checked").value, modo = () => tela.querySelector("input[name=pnModo]:checked").value;
  const fotos = [];        // canvas por linha
  function linhas() {
    $("#pnFotos").innerHTML = ""; fotos.length = 0; fotoArea = null; area = null; desenharMarca();
    const uma = modo() === "uma";
    $("#pnDica").textContent = uma ? "Use a foto do produto BRANCO ou bem claro: o sistema pinta cada cor por cima mantendo sombra e brilho." : "Fotos do mesmo ângulo e enquadramento. A área marcada na primeira vale para todas.";
    if (uma) { const d = document.createElement("div"); d.className = "lin"; d.innerHTML = `<input type="file" accept="image/*" class="pnF">`; $("#pnFotos").appendChild(d);
      d.querySelector(".pnF").addEventListener("change", e => carregar(e.target, 0)); }
    linha(); linha();
  }
  function linha() {
    const uma = modo() === "uma", i = $("#pnFotos").querySelectorAll(".pnL").length, d = document.createElement("div"); d.className = "lin pnL";
    d.innerHTML = uma ? `<input type="text" placeholder="Nome da cor" class="pnN"><input type="color" class="pnC" value="${["#141414", "#e83e8c", "#1f5fa8", "#d62828", "#f5c518", "#7b2cbf"][i % 6]}"><button class="mini pnX" title="Tirar">✕</button>`
      : `<input type="file" accept="image/*" class="pnF"><input type="text" placeholder="Nome da cor" class="pnN"><button class="mini pnX" title="Tirar">✕</button>`;
    $("#pnFotos").appendChild(d);
    d.querySelector(".pnX").onclick = () => { const j = [...$("#pnFotos").querySelectorAll(".pnL")].indexOf(d); if (!uma) fotos.splice(j, 1); d.remove(); if (!uma && j === 0) { fotoArea = fotos[0] || null; area = null; desenharMarca(); } };
    if (!uma) d.querySelector(".pnF").addEventListener("change", e => { const j = [...$("#pnFotos").querySelectorAll(".pnL")].indexOf(d); carregar(e.target, j); });
  }
  async function carregar(inp, j) {
    const f = inp.files[0]; if (!f) return;
    try {
      const c = await abrirFoto(f); fotos[j] = c;
      const nm = inp.parentNode.querySelector(".pnN"); if (nm && !nm.value) nm.value = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 30);
      if (j === 0) { fotoArea = c; area = null; desenharMarca(); }
      msg("");
    } catch (e) { msg(e.message, true); }
  }
  // marcação da área da logo em cima da 1ª foto
  let cv = null;
  function desenharMarca() {
    const box = $("#pnMarca"); if (!box) return;
    if (!fotoArea) { box.innerHTML = '<span class="dica">Suba a primeira foto</span>'; cv = null; return; }
    if (!cv) { box.innerHTML = ""; cv = novo(10, 10); box.appendChild(cv); ligarArrasto(); }
    const m = mascara(fotoArea), b = m.bb, mg = Math.round(Math.max(b.w, b.h) * 0.04);
    dx = { x: Math.max(0, b.x - mg), y: Math.max(0, b.y - mg) }; dx.w = Math.min(fotoArea.width, b.x + b.w + mg) - dx.x; dx.h = Math.min(fotoArea.height, b.y + b.h + mg) - dx.y;
    cv.width = dx.w; cv.height = dx.h; const g = cv.getContext("2d"); g.drawImage(fotoArea, dx.x, dx.y, dx.w, dx.h, 0, 0, dx.w, dx.h);
    if (area) { g.fillStyle = "#c8102e22"; g.fillRect(area.x - dx.x, area.y - dx.y, area.w, area.h); g.strokeStyle = "#c8102e"; g.lineWidth = Math.max(2, dx.w / 200); g.setLineDash([10, 6]); g.strokeRect(area.x - dx.x, area.y - dx.y, area.w, area.h); g.setLineDash([]); }
  }
  function ligarArrasto() {
    let ini = null;
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: dx.x + (e.clientX - r.left) * cv.width / r.width, y: dx.y + (e.clientY - r.top) * cv.height / r.height }; };
    cv.addEventListener("pointerdown", e => { ini = pt(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => { if (!ini) return; const p = pt(e); area = { x: Math.min(ini.x, p.x), y: Math.min(ini.y, p.y), w: Math.abs(p.x - ini.x), h: Math.abs(p.y - ini.y) }; desenharMarca(); });
    cv.addEventListener("pointerup", () => { ini = null; });
  }
  function msg(t, mal) { const m = $("#pnMsg"); m.textContent = t; m.className = "msg" + (mal ? " mal" : t ? " ok" : ""); }
  function baixar(nome, texto, tipoMime) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipoMime })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

  async function confirmar() {
    const G = window.TwistGerador; if (!G) { msg("O gerador ainda não carregou. Tente de novo.", true); return; }
    const nome = $("#pnNome").value.trim(), titulo = ($("#pnTit").value.trim() || nome).toUpperCase(), cm = [+$("#pnW").value, +$("#pnH").value];
    const ls = [...$("#pnFotos").querySelectorAll(".pnL")], uma = modo() === "uma";
    const nomes = ls.map(l => l.querySelector(".pnN").value.trim());
    const falta = [];
    if (!nome) falta.push("o nome do produto");
    if (!(cm[0] > 0 && cm[1] > 0)) falta.push("a largura e a altura da área em cm");
    if (uma ? !fotos[0] : !ls.length || ls.some((l, i) => !fotos[i])) falta.push(uma ? "a foto" : "a foto de cada cor");
    if (!ls.length || nomes.some(n => !n)) falta.push("o nome de cada cor");
    if (!area || area.w < 5 || area.h < 5) falta.push("marcar a área da logo na foto");
    if (falta.length) { msg("Falta: " + falta.join(", ") + ".", true); return; }
    const b = $("#pnOk"); b.disabled = true; msg("Montando o produto…");
    try {
      const perm = tipo() === "perm";
      let chave = (perm ? "" : "tmp") + slug(nome); while (G.CAT[chave] && !G.CAT[chave].temporario) chave += "2";
      const r = await montar({ chave, nome, titulo, cm, curvo: $("#pnCurvo").checked, modo: modo(), fotos: uma ? [fotos[0]] : fotos.slice(0, ls.length), nomes,
        cores: uma ? ls.map(l => ({ nome: l.querySelector(".pnN").value.trim(), hex: l.querySelector(".pnC").value })) : null, area, temporario: !perm });
      G.adicionar(r.prod, r.imagens);
      if (perm) {
        const cat = {}; for (const [k, p] of Object.entries(G.CAT)) if (!p.temporario) cat[k] = p;
        baixar("catalogo.js", "window.CATALOGO=" + JSON.stringify(cat) + ";", "text/javascript");
        setTimeout(() => baixar(chave + ".json", JSON.stringify(r.imagens), "application/json"), 600);
        msg(`Pronto! ${nome} entrou no layout. Baixei 2 arquivos: catalogo.js (vai na raiz do GitHub) e ${chave}.json (vai na pasta imagens).`);
      } else { msg(`Pronto! ${nome} entrou neste layout (marcado na lista de produtos).`); setTimeout(() => { tela.hidden = true; }, 1200); }
    } catch (e) { msg("Não consegui montar: " + e.message, true); }
    b.disabled = false;
  }
  bAdd.addEventListener("click", abrir);
  window.ProdutoNovo = { montar, abrir };
})();
