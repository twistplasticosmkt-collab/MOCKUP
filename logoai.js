/* TWIST LOGO AI — tela (usa o motor em logoai-motor.js) */
(function () {
  "use strict";
  const M = window.LogoMotor, $ = id => document.getElementById(id);
  const ROTULO = { preta: "preta 2D", colorida: "colorida 2D", fundo: "sem fundo", serigrafia: "serigrafia", clean: "logo clean" };
  const LC = window.LogoClean;
  let tt; const toast = m => { const e = $("toast"); e.textContent = m; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2600); };
  const espera = () => new Promise(r => setTimeout(r, 0));

  const PADRAO = () => Object.assign(M.configPadrao(), { corUnica: "#000000", marcarFinos: true });
  const S = { orig: null, nome: "logo", ed: { giro: 0, apagar: [], corte: null }, modo: "preta", ferr: null, cfg: PADRAO(), palEd: null, hist: [], atual: null, loteIdx: null };
  const C = { fonteK: "", fonte: null, vistaK: "", vista: null, vistaK2: 1, AK: "", A: null, pal: null, R: null };

  /* ---------------- entrada ---------------- */
  async function abrir(f) {
    if (!f) return;
    $("st").textContent = "abrindo…";
    try {
      const c = await M.lerArquivo(f);
      S.origCliente = null; S.iaGpt = false; $("bVoltarCliente").hidden = true; $("iaNota").hidden = true; $("gptParecer").hidden = true;
      $("cNome").value = ""; delete $("cNome").dataset.auto; $("cTel").value = ""; $("cTexto").value = ""; C.lido = null; $("lerC").textContent = ""; C.cleanLido = false; C.clean = null;
      S.orig = c; S.nome = (f.name || "logo").replace(/\.[^.]+$/, "") || "logo";
      S.ed = { giro: 0, apagar: [], corte: null }; S.palEd = null; S.hist = []; S.cfg = Object.assign(PADRAO(), { corUnica: S.cfg.corUnica }); S.ferr = null;
      Object.keys(C).forEach(k => C[k] = null);
      S.painel = null; if (S.linha === "clean") usarPainel();
      $("vazio").hidden = true; $("lote").hidden = true; $("editor").hidden = false;
      $("nomeArq").textContent = f.name || "logo colada";
      syncControles(); S.atual = foto(); S.inicial = S.atual;
      await autoPreparar(false);
    } catch (e) { toast("Não consegui abrir: " + e.message); $("st").textContent = ""; }
  }
  /* logo em cima de um painel de cor (quadrado rosa, placa, adesivo): o painel é fundo, não logo.
     Acha a maior mancha de uma cor só que ocupa boa parte da imagem, tem forma de retângulo e tem coisa dentro;
     corta a imagem por dentro dela, aí a cor do painel vira a borda e sai como fundo. */
  function acharPainel(img) {
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), W = Math.max(8, Math.round(img.width * k)), H = Math.max(8, Math.round(img.height * k)), t = M.novoCanvas(W, H), g = t.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, N = W * H;
    // cor mais comum (agrupada) que não seja branco/quase branco nem transparente
    const conta = new Map(); for (let p = 0; p < N; p++) { const r = d[p * 4], gg = d[p * 4 + 1], b = d[p * 4 + 2]; if (Math.min(r, gg, b) > 225) continue; const q = (r >> 4) << 8 | (gg >> 4) << 4 | (b >> 4); conta.set(q, (conta.get(q) || 0) + 1); }
    let melhor = -1, n0 = 0; conta.forEach((v, q) => { if (v > n0) { n0 = v; melhor = q; } }); if (melhor < 0 || n0 < N * 0.12) return null;
    let sr = 0, sg = 0, sb = 0, sn = 0; for (let p = 0; p < N; p++) { const q = (d[p * 4] >> 4) << 8 | (d[p * 4 + 1] >> 4) << 4 | (d[p * 4 + 2] >> 4); if (q === melhor) { sr += d[p * 4]; sg += d[p * 4 + 1]; sb += d[p * 4 + 2]; sn++; } }
    const cr = sr / sn, cg = sg / sn, cb = sb / sn, m = new Uint8Array(N);
    for (let p = 0; p < N; p++) { const dr = d[p * 4] - cr, dg = d[p * 4 + 1] - cg, db = d[p * 4 + 2] - cb; m[p] = dr * dr + dg * dg + db * db < 45 * 45 ? 1 : 0; }
    // maior mancha ligada dessa cor
    const lab = new Int32Array(N).fill(-1), f = new Int32Array(N); let best = null;
    for (let p0 = 0; p0 < N; p0++) { if (!m[p0] || lab[p0] >= 0) continue; let h = 0, e = 0, x0 = W, y0 = H, x1 = 0, y1 = 0; f[e++] = p0; lab[p0] = p0;
      while (h < e) { const p = f[h++], x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) { if (q < 0 || q >= N || !m[q] || lab[q] >= 0) continue; lab[q] = p0; f[e++] = q; } }
      if (!best || e > best.n) best = { id: p0, n: e, x0, y0, x1, y1 }; }
    if (!best) return null;
    const bw = best.x1 - best.x0 + 1, bh = best.y1 - best.y0 + 1, area = bw * bh;
    if (area < N * 0.22 || bw < W * 0.35 || bh < H * 0.25) return null;
    // mancha + buracos dentro dela: tem que encher o retângulo (painel) e os buracos têm que ser a logo (3% a 70%)
    let fora = 0; const vis = new Uint8Array(N); const fila = [];
    for (let y = best.y0; y <= best.y1; y++) for (let x = best.x0; x <= best.x1; x++) if ((x === best.x0 || x === best.x1 || y === best.y0 || y === best.y1) && lab[y * W + x] !== best.id) { vis[y * W + x] = 1; fila.push(y * W + x); }
    while (fila.length) { const p = fila.pop(), x = p % W, y = (p - x) / W; fora++;
      for (const [xx, yy] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (xx < best.x0 || xx > best.x1 || yy < best.y0 || yy > best.y1) continue; const q = yy * W + xx; if (vis[q] || lab[q] === best.id) continue; vis[q] = 1; fila.push(q); } }
    const cheio = (area - fora) / area, dentro = (area - fora - best.n) / area;
    if (cheio < 0.88 || dentro < 0.03 || dentro > 0.7) return null;
    const ins = Math.max(2, Math.round(Math.min(bw, bh) * 0.03));
    return { corte: [(best.x0 + ins) / k, (best.y0 + ins) / k, (bw - 2 * ins) / k, (bh - 2 * ins) / k], cor: `rgb(${cr | 0},${cg | 0},${cb | 0})` };
  }
  function usarPainel() { if (!S.orig || S.ed.corte) return false; const p = acharPainel(S.orig); if (!p) return false; S.ed = Object.assign({}, S.ed, { corte: p.corte }); S.painel = p; return true; }
  const pedirArquivo = () => $("arq").click();
  $("vazio").addEventListener("click", pedirArquivo);
  $("bTrocar").addEventListener("click", pedirArquivo);
  $("arq").addEventListener("change", e => { abrir(e.target.files[0]); e.target.value = ""; });
  for (const el of [$("vazio"), document.body]) {
    el.addEventListener("dragover", e => { e.preventDefault(); $("vazio").classList.add("on"); });
    el.addEventListener("dragleave", () => $("vazio").classList.remove("on"));
  }
  document.body.addEventListener("drop", e => {
    e.preventDefault(); $("vazio").classList.remove("on");
    const fs = [...e.dataTransfer.files]; if (!fs.length) return;
    if (!$("lote").hidden || fs.length > 1) { abrirLote(); loteAdd(fs); } else abrir(fs[0]);
  });
  document.addEventListener("paste", e => {
    const it = [...((e.clipboardData || {}).items || [])].find(i => i.type.startsWith("image/")); if (!it) return;
    e.preventDefault(); const f = it.getAsFile(); if (!$("lote").hidden) loteAdd([f]); else abrir(f);
  });

  /* ---------------- histórico ---------------- */
  const foto = () => JSON.stringify({ ed: S.ed, modo: S.modo, cfg: S.cfg, palEd: S.palEd });
  function registrar() { const f = foto(); if (f === S.atual) return; S.hist.push(S.atual); if (S.hist.length > 60) S.hist.shift(); S.atual = f; botoesHist(); }
  function aplicarFoto(f) { const o = JSON.parse(f); S.ed = o.ed; S.modo = o.modo; S.cfg = o.cfg; S.palEd = o.palEd; S.atual = f; syncControles(); atualizar(); botoesHist(); }
  function botoesHist() { $("bDesfazer").disabled = !S.hist.length; $("bRestaurar").disabled = !S.orig || S.atual === S.inicial; }
  $("bDesfazer").addEventListener("click", () => { if (S.hist.length) aplicarFoto(S.hist.pop()); });
  $("bRestaurar").addEventListener("click", () => { if (!S.inicial) return; if (S.origCliente) { $("bVoltarCliente").click(); return; } S.hist.push(S.atual); aplicarFoto(S.inicial); toast("Voltou para a logo original"); });
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("bDesfazer").click(); } });

  /* ---------------- controles ---------------- */
  const sliders = { tol: ["oTol", v => v == 0 ? "não" : v], nc: ["oNc", v => v == 0 ? "auto" : v + (v == 1 ? " cor" : " cores")], suav: ["oSuav", v => (v / 10).toFixed(1)], esp: ["oEsp", v => (v > 0 ? "+" : "") + v], limpa: ["oLimpa", v => v == 0 ? "não" : v + "x"], minMm: ["oMin", v => (+v).toFixed(2).replace(".", ",") + " mm"], giro: ["oGiro", v => (+v).toFixed(1).replace(".", ",") + "°"] };
  const chaveCfg = { tol: "tol", nc: "k", suav: "suav", esp: "esp", limpa: "limpa", minMm: "minMm" };
  // LINHA FITNESS (todos os modos) ou LINHA CLEAN (só o que é da Clean)
  S.linha = new URLSearchParams(location.search).get("modo") === "clean" ? "clean" : (localStorage.getItem("twistLogoLinha") || "fitness");
  function garantirLinha() { if (S.linha === "clean") { S.modo = "clean"; S.ferr = null; } else if (S.modo === "clean") S.modo = "preta"; }
  function aplicarLinha() {
    const cl = S.linha === "clean", vis = (el, v) => { if (el) el.hidden = !v; };
    [...$("linhas").children].forEach(b => b.classList.toggle("on", b.dataset.l === S.linha));
    vis($("modos"), !cl); vis($("modos").querySelector('[data-m="clean"]'), false); vis($("bLote"), !cl); vis($("cardIA"), !cl); vis($("cands"), !cl);
    vis(document.querySelector(".foto"), !cl); vis($("bGerador").parentElement, !cl); vis($("wMm").closest(".mmgrid"), !cl); vis($("tamNota"), !cl);
    document.title = cl ? "Twist Logo AI · Linha Clean" : "Twist Logo AI · Linha Fitness";
  }
  $("linhas").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.dataset.l === S.linha) return;
    S.linha = b.dataset.l; try { localStorage.setItem("twistLogoLinha", S.linha); } catch (er) {}
    if (S.linha === "fitness") S.modo = "preta"; else if (usarPainel()) { S.palEd = null; C.A = null; }
    syncControles(); if (S.orig) agendar(true);
  });
  function syncControles() {
    garantirLinha(); aplicarLinha();
    for (const id in chaveCfg) $(id).value = S.cfg[chaveCfg[id]];
    $("giro").value = S.ed.giro || 0; $("miolo").checked = S.cfg.miolo; $("engrossar").checked = S.cfg.engrossar; $("marcarFinos").checked = S.cfg.marcarFinos;
    for (const id in sliders) $(sliders[id][0]).textContent = sliders[id][1]($(id).value);
    [...$("modos").children].forEach(b => { b.classList.toggle("on", b.dataset.m === S.modo); b.classList.toggle("ferr", !!b.dataset.f && b.dataset.f === S.ferr); });
    const cu = S.cfg.corUnica; [...$("corUnicaSeg").children].forEach(b => b.classList.toggle("on", b.dataset.c === cu || (b.dataset.c === "outra" && cu !== "#000000" && cu !== "#ffffff")));
    $("corUnica").hidden = cu === "#000000" || cu === "#ffffff"; if (!$("corUnica").hidden) $("corUnica").value = cu;
    $("secPreta").hidden = S.modo !== "preta"; $("secSeri").hidden = S.modo !== "serigrafia"; $("secExtrair").hidden = S.ferr !== "extrair"; $("secClean").hidden = S.modo !== "clean";
    $("secCores").hidden = S.modo === "fundo"; $("secAcab").hidden = S.modo === "fundo";
    $("visA").classList.toggle("extrair", S.ferr === "extrair");
  }
  for (const id in chaveCfg) $(id).addEventListener("input", () => { S.cfg[chaveCfg[id]] = +$(id).value; $(sliders[id][0]).textContent = sliders[id][1]($(id).value); if (id === "nc" || id === "tol") S.palEd = null; agendar(true); });
  $("miolo").addEventListener("change", () => { S.cfg.miolo = $("miolo").checked; S.palEd = null; agendar(true); });
  $("engrossar").addEventListener("change", () => { S.cfg.engrossar = $("engrossar").checked; agendar(true); });
  $("marcarFinos").addEventListener("change", () => { S.cfg.marcarFinos = $("marcarFinos").checked; agendar(true); });
  $("corUnicaSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S.cfg.corUnica = b.dataset.c === "outra" ? $("corUnica").value : b.dataset.c; syncControles(); agendar(true); });
  $("corUnica").addEventListener("input", () => { S.cfg.corUnica = $("corUnica").value; agendar(true); });
  $("giro").addEventListener("input", () => { S.ed = Object.assign({}, S.ed, { giro: +$("giro").value, corte: null, apagar: [] }); $("oGiro").textContent = sliders.giro[1]($("giro").value); agendar(true); });
  $("modos").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (!S.orig) { pedirArquivo(); return; }
    if (b.dataset.m) { S.modo = b.dataset.m; if (S.ferr === "vetor" && S.modo === "fundo") S.ferr = null; }
    else { S.ferr = S.ferr === b.dataset.f ? null : b.dataset.f; if (S.ferr === "vetor" && S.modo === "fundo") { S.modo = "colorida"; toast("Vetor precisa de cores chapadas: mudei para Colorida 2D"); } }
    syncControles(); agendar(true);
  });

  /* ---------------- prévia de fundo / zoom ---------------- */
  $("fundoPv").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    [...$("fundoPv").children].forEach(x => x.classList.toggle("on", x === b)); $("corPv").hidden = b.dataset.f !== "cor";
    for (const id of ["visA", "visB"]) { const v = $(id); v.classList.remove("branco", "escuro"); v.style.background = ""; if (b.dataset.f === "cor") v.style.background = $("corPv").value; else if (b.dataset.f) v.classList.add(b.dataset.f); }
  });
  $("corPv").addEventListener("input", () => { for (const id of ["visA", "visB"]) $(id).style.background = $("corPv").value; });
  let zoomCv = null;
  $("bZoom").addEventListener("click", async () => { if (!C.A) return; $("st").textContent = "preparando zoom…"; await espera(); const R = renderExport(3000); if (!R) return; zoomCv = R.canvas; $("st").textContent = ""; $("zoomBox").classList.add("on"); zoom(0); });
  $("depois").addEventListener("click", () => $("bZoom").click());
  function zoom(n) { const z = $("zoomCv"), a = $("zoomBox").querySelector(".zarea"); const k = n === 0 ? Math.min((a.clientWidth - 20) / zoomCv.width, (a.clientHeight - 20) / zoomCv.height) : n; z.width = Math.round(zoomCv.width * k); z.height = Math.round(zoomCv.height * k); const g = z.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(zoomCv, 0, 0, z.width, z.height); }
  $("zoomBox").addEventListener("click", e => { const b = e.target.closest("[data-z]"); if (b) zoom(+b.dataset.z); });
  $("zoomX").addEventListener("click", () => $("zoomBox").classList.remove("on"));

  /* ---------------- processamento ---------------- */
  let tmr;
  function agendar(hist) { clearTimeout(tmr); $("st").textContent = "processando…"; tmr = setTimeout(() => { atualizar(); if (hist) registrar(); }, 90); }
  function paleta() {
    const pal = M.paletaAuto(C.A).map(p => Object.assign({}, p));
    if (S.palEd && S.palEd.length === pal.length) S.palEd.forEach((e, i) => { if (!e) return; if (e.fora != null) pal[i].fora = e.fora; if (e.cor) { pal[i].cor = e.cor; pal[i].motivo = pal[i].motivo === "degradê" ? "" : pal[i].motivo; } });
    return pal;
  }
  function preparar() {
    const fk = JSON.stringify(S.ed);
    if (C.fonteK !== fk) { C.fonte = M.montarFonte(S.orig, S.ed); C.fonteK = fk; C.AK = ""; }
    const vk = JSON.stringify({ g: S.ed.giro, a: S.ed.apagar });
    if (C.vistaK !== vk) { C.vista = M.montarFonte(S.orig, { giro: S.ed.giro, apagar: S.ed.apagar, semCorte: true }); C.vistaK = vk; if (!S.emLote) desenharOriginal(); }
    const ak = fk + "|" + S.cfg.tol + "|" + S.cfg.miolo + "|" + S.cfg.k;
    if (C.AK !== ak) { C.A = M.analisar(C.fonte, { tol: S.cfg.tol, miolo: S.cfg.miolo, k: S.cfg.k }); C.AK = ak; }
    C.pal = paleta();
  }
  const cfgRender = (ladoPx, modo) => { const m = modo || S.modo; return Object.assign({}, S.cfg, { modo: m === "clean" ? "preta" : m, corUnica: m === "clean" ? "#000000" : S.cfg.corUnica, ladoPx, larguraMm: larguraConteudoMm() || 80 }); };
  function atualizar() {
    garantirLinha(); if (!S.orig) return;
    const t0 = performance.now();
    preparar(); montarPaleta();
    C.R = M.renderizar(C.A, C.pal, cfgRender(1400));
    const dv = $("depois");
    if (!C.R) { dv.width = 1; dv.height = 1; $("st").textContent = "não sobrou nada: diminua \"Tirar fundo\" ou volte uma cor"; return; }
    const k = Math.min(1, 1000 / Math.max(C.R.OW, C.R.OH)); dv.width = Math.round(C.R.OW * k); dv.height = Math.round(C.R.OH * k);
    const g = dv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(C.R.canvas, 0, 0, dv.width, dv.height);
    if (S.modo === "serigrafia" && S.cfg.marcarFinos && C.R.finos) {
      const ov = M.novoCanvas(C.R.OW, C.R.OH), og = ov.getContext("2d"), im = og.createImageData(C.R.OW, C.R.OH);
      for (let p = 0; p < C.R.finos.length; p++) { const v = C.R.finos[p]; if (!v) continue; const o = p * 4; im.data[o] = v === 1 ? 230 : 255; im.data[o + 1] = v === 1 ? 20 : 150; im.data[o + 2] = v === 1 ? 40 : 0; im.data[o + 3] = 200; }
      og.putImageData(im, 0, 0); g.drawImage(ov, 0, 0, dv.width, dv.height);
    }
    if (S.modo === "clean") montarClean();
    // vetor
    $("vetImg").hidden = S.ferr !== "vetor"; dv.hidden = S.ferr === "vetor";
    let cap = "Resultado · " + ROTULO[S.modo] + (S.modo === "clean" && C.clean ? " · " + C.clean.versoes[C.clean.sel].nome : "");
    if (S.ferr === "vetor" && C.R.vetorizavel) {
      const V = M.vetorizar(M.renderizar(C.A, C.pal, cfgRender(2400)));
      const svg = M.svg(V); const u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      const im = $("vetImg"); if (im.dataset.u) URL.revokeObjectURL(im.dataset.u); im.dataset.u = u; im.src = u;
      cap = `Vetor real (SVG) · ${V.camadas.length} cor${V.camadas.length > 1 ? "es" : ""} · ${V.nos.toLocaleString("pt-BR")} nós`;
    }
    $("capB").textContent = cap;
    if (S.modo === "serigrafia") $("seriNota").textContent = (C.R.nFinos ? "Tem traço mais fino que " + String(S.cfg.minMm).replace(".", ",") + " mm" + (S.cfg.engrossar ? ": engrossado em laranja." : ": marcado em vermelho.") : "Nenhum traço abaixo do mínimo.") + ` Considerando a logo com ${fmt(larguraConteudoMm() || 80)} mm de largura` + (larguraConteudoMm() ? "." : " (preencha a largura em Exportar).");
    $("fundoTipo").textContent = C.A.info.fundo ? "· " + C.A.info.fundo : "";
    notaTamanho();
    $("st").textContent = `pronto em ${((performance.now() - t0) / 1000).toFixed(1)} s`;
    botoesHist();
  }

  /* ---------------- original + seleção (extrair) ---------------- */
  let selRet = null, arr = null;
  function fatorVista() { // px da vista / px da imagem girada sem limite
    const a = (S.ed.giro || 0) * Math.PI / 180, W = S.orig.width, H = S.orig.height;
    const FW = S.ed.giro ? Math.ceil(W * Math.abs(Math.cos(a)) + H * Math.abs(Math.sin(a))) : W;
    return C.vista.width / FW;
  }
  function desenharOriginal() {
    const a = $("antes"), v = C.vista; a.width = v.width; a.height = v.height; a.getContext("2d").drawImage(v, 0, 0);
    $("dimA").textContent = S.origCliente ? `· redesenhada pela IA (${S.orig.width} × ${S.orig.height} px)` : `(${S.orig.width} × ${S.orig.height} px)`; desenharSel();
  }
  function desenharSel() {
    const s = $("sel"), a = $("antes"); s.width = a.width; s.height = a.height; const g = s.getContext("2d");
    const lw = Math.max(1.5, a.width / 400);
    if (S.ed.corte && C.vista) { const k = fatorVista(), [x, y, w, h] = S.ed.corte.map(v => v * k); g.fillStyle = "#0006"; g.fillRect(0, 0, s.width, s.height); g.clearRect(x, y, w, h); g.strokeStyle = "#1a9c55"; g.lineWidth = lw; g.strokeRect(x, y, w, h); }
    if (selRet) { g.setLineDash([lw * 4, lw * 3]); g.strokeStyle = "#c8102e"; g.lineWidth = lw * 1.4; g.strokeRect(...selRet); }
    $("bManter").disabled = $("bApagar").disabled = !selRet;
  }
  const posSel = e => { const s = $("sel"), r = s.getBoundingClientRect(); return [(e.clientX - r.left) * s.width / r.width, (e.clientY - r.top) * s.height / r.height]; };
  $("sel").addEventListener("pointerdown", e => { if (S.ferr !== "extrair") return; arr = posSel(e); $("sel").setPointerCapture(e.pointerId); });
  $("sel").addEventListener("pointermove", e => { if (!arr) return; const p = posSel(e); selRet = [Math.min(arr[0], p[0]), Math.min(arr[1], p[1]), Math.abs(p[0] - arr[0]), Math.abs(p[1] - arr[1])]; desenharSel(); });
  $("sel").addEventListener("pointerup", () => { arr = null; if (selRet && (selRet[2] < 4 || selRet[3] < 4)) selRet = null; desenharSel(); });
  $("bManter").addEventListener("click", () => { if (!selRet) return; const k = fatorVista(); S.ed = Object.assign({}, S.ed, { corte: selRet.map(v => v / k) }); selRet = null; S.palEd = null; agendar(true); desenharSel(); });
  $("bApagar").addEventListener("click", () => { if (!selRet) return; const k = fatorVista(); S.ed = Object.assign({}, S.ed, { apagar: S.ed.apagar.concat([selRet.map(v => v / k)]) }); selRet = null; S.palEd = null; agendar(true); });
  $("bLimparEd").addEventListener("click", () => { S.ed = { giro: 0, apagar: [], corte: null }; selRet = null; S.palEd = null; syncControles(); agendar(true); });

  /* ---------------- paleta ---------------- */
  function montarPaleta() {
    const el = $("pal"); el.innerHTML = "";
    const corEditavel = S.modo === "colorida";
    C.pal.forEach((p, i) => {
      const it = document.createElement("div"); it.className = "it" + (p.fora ? " fora" : "");
      const ci = document.createElement("input"); ci.type = "color"; ci.value = p.cor; ci.disabled = !corEditavel; ci.title = corEditavel ? "Trocar esta cor" : "Para trocar cor use Colorida 2D";
      ci.addEventListener("change", () => { edit(i, { cor: ci.value }); });
      const bx = document.createElement("button"); bx.textContent = p.fora ? "↺" : "✕"; bx.title = p.fora ? "Voltar esta cor" : "Apagar esta cor";
      bx.addEventListener("click", () => edit(i, { fora: !p.fora }));
      it.append(ci, bx);
      if (p.motivo) { const sm = document.createElement("small"); sm.textContent = p.motivo; it.append(sm); }
      el.append(it);
    });
  }
  function edit(i, o) { if (!S.palEd || S.palEd.length !== C.pal.length) S.palEd = C.pal.map(() => null); S.palEd[i] = Object.assign({}, S.palEd[i] || {}, o); agendar(true); }

  /* ---------------- automático ---------------- */
  async function autoPreparar(resetar) {
    if (!S.orig) return;
    if (resetar) { S.cfg = Object.assign(PADRAO(), { corUnica: S.cfg.corUnica }); S.palEd = null; syncControles(); }
    $("st").textContent = "analisando…"; await espera();
    preparar(); atualizar(); registrar();
    const A = C.A, inf = A.info, pal = C.pal, ul = $("diag"); ul.innerHTML = "";
    const li = (t, av) => { const e = document.createElement("li"); e.textContent = t; if (av) e.className = "av"; ul.append(e); };
    li(inf.fundo === "transparente" ? "A imagem já veio sem fundo." : `Fundo ${inf.fundo}: removido.`);
    if (S.painel) li("A logo estava em cima de um painel de cor: o painel foi tratado como fundo e saiu.", true);
    if (inf.conteudo) li(inf.baixaRes ? `Resolução baixa (${inf.ladoOrig} px): a logo foi ampliada e as bordas redesenhadas lisas.` : `Resolução boa (${inf.ladoOrig} px).`);
    const ativas = pal.filter(p => !p.fora && p.motivo !== "degradê").length;
    li(`${ativas} cor${ativas > 1 ? "es" : ""} na logo` + (pal.some(p => p.motivo === "degradê") ? ", degradê transformado em cor chapada." : "."));
    const somb = pal.filter(p => p.fora && p.motivo === "sombra?").length, resto = pal.filter(p => p.fora && p.motivo === "resto do fundo").length;
    if (somb) li(`Sombra ou brilho encontrado e apagado (${somb} cor${somb > 1 ? "es" : ""}). Se fizer parte da logo, clique em ↺ na paleta.`, true);
    if (resto) li("Restos do fundo apagados.");
    for (const a of inf.avisos) li(a, true);
    li(S.origCliente ? "Esta arte foi redesenhada por IA: confira letra por letra o nome, os números e o @ com a logo do cliente antes de mandar." : "Nenhuma letra é redesenhada por IA: o sistema só limpa e alisa as bordas. Confira nomes, telefones e @ no resultado antes de mandar.", !!S.origCliente);
    // candidatos
    const cs = $("cands"); cs.innerHTML = "";
    for (const m of ["preta", "colorida", "fundo"]) {
      const R = M.renderizar(A, pal, cfgRender(420, m)); if (!R) continue;
      const b = document.createElement("button"); b.className = "cand" + (m === S.modo ? " on" : "");
      const box = document.createElement("div"), cv = M.novoCanvas(R.OW, R.OH); cv.getContext("2d").drawImage(R.canvas, 0, 0); box.append(cv);
      b.append(box, document.createTextNode((m === "preta" ? "★ " : "") + ROTULO[m].toUpperCase() + (m === "preta" ? " (padrão Twist)" : "")));
      b.addEventListener("click", () => { S.modo = m; [...cs.children].forEach(x => x.classList.toggle("on", x === b)); syncControles(); agendar(true); });
      cs.append(b); await espera();
    }
    $("diagCard").hidden = false;
  }
  $("bAuto").addEventListener("click", () => { if (!S.orig) { pedirArquivo(); return; } autoPreparar(true).then(() => toast("Logo preparada. Escolha a versão e baixe.")); });

  /* ---------------- exportação ---------------- */
  const fmt = v => (+v).toFixed(1).replace(".", ",").replace(",0", "");
  function larguraConteudoMm() {
    const w = +$("wMm").value, h = +$("hMm").value; if (w > 0) return w;
    if (h > 0 && C.R) return h * C.R.OW / C.R.OH; return 0;
  }
  function tamanho() { // {ladoPx, wMm, hMm, dpi, mgPx}
    const dpi = +$("dpi").value, ar = C.R ? C.R.OW / C.R.OH : 1;
    const wMm = larguraConteudoMm(); if (!wMm) return { ladoPx: 3000, dpi: 0, mgPx: 0, wMm: 0, hMm: 0 };
    const hMm = wMm / ar, wPx = wMm / 25.4 * dpi, hPx = hMm / 25.4 * dpi;
    return { ladoPx: Math.round(Math.max(wPx, hPx)), dpi, wMm, hMm, mgPx: Math.round((+$("mgMm").value || 0) / 25.4 * dpi), mgMm: +$("mgMm").value || 0 };
  }
  function notaTamanho() {
    const t = tamanho();
    $("tamNota").textContent = t.wMm ? `Sai com ${fmt(t.wMm)} × ${fmt(t.hMm)} mm a ${t.dpi} dpi (${Math.round(t.wMm / 25.4 * t.dpi)} × ${Math.round(t.hMm / 25.4 * t.dpi)} px)` + (t.mgMm ? ` + margem de ${fmt(t.mgMm)} mm.` : ".") : "Sem medida: o PNG sai com 3000 px no lado maior. Para sair no tamanho de impressão, preencha a largura ou a altura.";
  }
  $("wMm").addEventListener("input", () => { if ($("wMm").value) $("hMm").value = ""; if (C.R && +$("wMm").value) $("hMm").placeholder = fmt(+$("wMm").value * C.R.OH / C.R.OW); notaTamanho(); if (S.modo === "serigrafia") agendar(); });
  $("hMm").addEventListener("input", () => { if ($("hMm").value) $("wMm").value = ""; if (C.R && +$("hMm").value) $("wMm").placeholder = fmt(+$("hMm").value * C.R.OW / C.R.OH); notaTamanho(); if (S.modo === "serigrafia") agendar(); });
  for (const id of ["dpi", "mgMm"]) $(id).addEventListener("input", notaTamanho);
  function renderExport(ladoPx, modo) {
    let lp = ladoPx; if (lp > 9000) { lp = 9000; toast("Tamanho limitado a 9000 px"); }
    return M.renderizar(C.A, C.pal, cfgRender(lp, modo));
  }
  function baixar(blob, nome) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  const nomeSaida = (ext, modo) => `${S.nome} - ${ROTULO[modo || S.modo]}.${ext}`;
  async function gerarPng(modo) {
    const t = tamanho();
    if ((modo || S.modo) === "clean" && C.clean) { // no tamanho real da área, na resolução escolhida
      const v = C.clean.versoes[C.clean.sel].c, a = C.clean.area, dpi = +$("dpi").value || 300, wMm = Math.min(a.w, a.h * v.width / v.height);
      const px = Math.max(v.width, Math.round(wMm / 25.4 * dpi)), k = px / v.width, c = M.novoCanvas(px, v.height * k), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v, 0, 0, c.width, c.height);
      const fator = px / (wMm / 25.4 * dpi), mg = Math.round((+$("mgMm").value || 0) / 25.4 * dpi * fator);
      return M.pngComDpi(M.comMargem(c, mg), Math.round(dpi * fator));
    }
    const R = renderExport(t.ladoPx, modo); if (!R) return null; return M.pngComDpi(M.comMargem(R.canvas, t.mgPx), t.dpi);
  }
  function vetorDeCanvas(cv) { // vetoriza uma imagem preta (opção da logo clean)
    const W = cv.width, H = cv.height, d = cv.getContext("2d").getImageData(0, 0, W, H).data, alfa = new Uint8Array(W * H);
    for (let p = 0; p < W * H; p++) alfa[p] = d[p * 4 + 3];
    return M.vetorizar({ OW: W, OH: H, alfa, qual: new Uint8Array(W * H), cores: ["#000000"] });
  }
  function gerarVetor(modo) {
    let m = modo || S.modo; if (m === "fundo") m = "colorida";
    if (m === "clean" && C.clean) {
      const v = C.clean.versoes[C.clean.sel].c, a = C.clean.area, w = Math.min(a.w, a.h * v.width / v.height);
      const big = M.novoCanvas(v.width * 2, v.height * 2), g = big.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v, 0, 0, big.width, big.height);
      return { V: vetorDeCanvas(big), t: Object.assign({}, tamanho(), { wMm: w, hMm: w * v.height / v.width }), m };
    }
    const t = tamanho(), R = renderExport(Math.min(Math.max(t.ladoPx, 2400), 4000), m); if (!R) return null;
    return { V: M.vetorizar(R), t, m };
  }
  function svgDe(o) { const { V, t } = o; let s = M.svg(V, t.wMm, t.hMm); if (t.wMm && t.mgMm) { const mg = t.mgMm * V.W / t.wMm; s = s.replace(`viewBox="0 0 ${V.W} ${V.H}"`, `viewBox="${-mg} ${-mg} ${V.W + 2 * mg} ${V.H + 2 * mg}"`).replace(/width="[\d.]+mm" height="[\d.]+mm"/, `width="${(t.wMm + 2 * t.mgMm).toFixed(2)}mm" height="${(t.hMm + 2 * t.mgMm).toFixed(2)}mm"`); } return s; }
  function pdfDe(o) { const { V, t } = o; const w = t.wMm || 100; return M.pdfVetor(V, w, w * V.H / V.W, t.mgMm || 0); }
  $("bPng").addEventListener("click", async () => { if (!C.R) return; $("st").textContent = "gerando PNG…"; await espera(); const b = await gerarPng(); if (b) { baixar(b, nomeSaida("png")); toast("PNG baixado"); } $("st").textContent = ""; });
  $("bSvg").addEventListener("click", async () => { if (!C.R) return; $("st").textContent = "vetorizando…"; await espera(); const o = gerarVetor(); if (!o) return; baixar(new Blob([svgDe(o)], { type: "image/svg+xml" }), nomeSaida("svg", o.m)); toast(`SVG baixado (${o.V.nos.toLocaleString("pt-BR")} nós)`); $("st").textContent = ""; });
  $("bPdf").addEventListener("click", async () => { if (!C.R) return; $("st").textContent = "vetorizando…"; await espera(); const o = gerarVetor(); if (!o) return; baixar(pdfDe(o), nomeSaida("pdf", o.m)); toast(o.t.wMm ? "PDF vetorial baixado" : "PDF vetorial baixado com 100 mm de largura (preencha a medida para mudar)"); $("st").textContent = ""; });
  function gerarFotolito(modo) {
    const t = tamanho(); if (!t.wMm) return { erro: "Preencha a largura (ou altura) em mm para o fotolito sair no tamanho certo." };
    const o = gerarVetor(modo); if (!o) return { erro: "Não sobrou nada para o fotolito." };
    const nomes = o.V.camadas.map(c => M.nomeCor(c.cor));
    const blob = M.pdfFotolito(o.V, t.wMm, { espacoMm: +$("espMm").value || 0, cruz: $("cruzReg").checked, nomes, titulo: `${S.nome} - fotolito ${fmt(t.wMm)} x ${fmt(t.hMm)} mm - ${o.V.camadas.length} cliche${o.V.camadas.length > 1 ? "s" : ""}` });
    return { blob, n: o.V.camadas.length };
  }
  $("bFoto").addEventListener("click", async () => {
    if (!C.R) return; $("st").textContent = "montando fotolito…"; await espera();
    const r = gerarFotolito(); $("st").textContent = "";
    if (r.erro) { toast(r.erro); $("wMm").focus(); return; }
    baixar(r.blob, `${S.nome} - fotolito.pdf`); toast(r.n > 1 ? `Fotolito com ${r.n} clichês baixado` : "Fotolito baixado");
  });
  // manda a logo pronta para o gerador de layout (lá dá para baixar e vetorizar de novo pela própria logo)
  $("bGerador").addEventListener("click", async () => {
    if (!C.R) { toast("Suba uma logo primeiro"); return; }
    let cv;
    if (S.modo === "clean" && C.clean) cv = C.clean.versoes[C.clean.sel].c;
    else { const R = renderExport(2000); if (!R) return; cv = R.canvas; }
    const tenta = lado => { const k = Math.min(1, lado / Math.max(cv.width, cv.height)), c = M.novoCanvas(cv.width * k, cv.height * k), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(cv, 0, 0, c.width, c.height);
      localStorage.setItem("twistLogoParaGerador", JSON.stringify({ quando: Date.now(), png: c.toDataURL("image/png"), nome: S.nome + " (" + ROTULO[S.modo] + ")", slot: +$("slotGer").value, cliente: S.clienteClean || "" })); };
    try { tenta(2000); } catch (e) { try { tenta(1200); } catch (e2) { toast("Logo grande demais para passar para o gerador; baixe o PNG"); return; } }
    location.href = "index.html";
  });
  $("bCopiar").addEventListener("click", async () => { if (!C.R) return; const b = await gerarPng(); try { await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]); toast("Copiada! Cole no gerador com Ctrl+V"); } catch (e) { toast("O navegador não deixou copiar; use PNG"); } });

  /* ---------------- lote ---------------- */
  const L = { itens: [] };
  function abrirLote() { $("vazio").hidden = true; $("editor").hidden = true; $("lote").hidden = false; }
  $("bLote").addEventListener("click", () => { if (S.loteIdx != null) { salvarNoLote(); return; } abrirLote(); });
  $("bFecharLote").addEventListener("click", () => { $("lote").hidden = true; if (S.orig) $("editor").hidden = false; else $("vazio").hidden = false; });
  $("arqLote").addEventListener("change", e => { loteAdd([...e.target.files]); e.target.value = ""; });
  $("loteDrop").addEventListener("click", () => $("arqLote").click());
  function loteAdd(fs) {
    for (const f of fs) L.itens.push({ f, nome: (f.name || "logo").replace(/\.[^.]+$/, ""), status: "na fila", classe: "", saidas: [], thumb: null });
    loteDesenhar(); $("bLoteRodar").disabled = !L.itens.length;
  }
  function loteDesenhar() {
    const el = $("loteLista"); el.innerHTML = "";
    L.itens.forEach((it, i) => {
      const r = document.createElement("div"); r.className = "li";
      const th = document.createElement("div"); th.className = "th"; if (it.thumb) th.append(it.thumb);
      const tx = document.createElement("div"); const b = document.createElement("b"); b.textContent = it.f.name || it.nome; const sp = document.createElement("span"); sp.textContent = it.status; sp.className = it.classe; tx.append(b, sp);
      const ac = document.createElement("div"); ac.className = "row";
      if (it.saidas.length) { const bv = document.createElement("button"); bv.className = "btn mini"; bv.textContent = "Revisar"; bv.addEventListener("click", () => revisar(i)); ac.append(bv); }
      if (it.feito && !it.ia) { const bi = document.createElement("button"); bi.className = "btn mini"; bi.textContent = "✨ IA"; bi.title = "Tratar esta logo com a IA escolhida (Recraft ~US$ 0,04 · OpenAI ~US$ 0,10)"; bi.addEventListener("click", () => iaNoItem(i)); ac.append(bi); }
      const bx = document.createElement("button"); bx.className = "btn mini"; bx.textContent = "✕"; bx.title = "Tirar do lote"; bx.addEventListener("click", () => { L.itens.splice(i, 1); loteDesenhar(); }); ac.append(bx);
      r.append(th, tx, ac); el.append(r);
    });
    $("bLoteZip").disabled = !L.itens.some(i => i.saidas.length);
  }
  function formatos() { return { png: $("lotePng").checked, svg: $("loteSvg").checked, pdf: $("lotePdf").checked, foto: $("loteFoto").checked }; }
  async function saidasDoEditor(modo, nome) {
    const fm = formatos(), out = [];
    if (fm.png) { const b = await gerarPng(modo); if (b) out.push({ nome: nome + ".png", blob: b }); }
    if (fm.svg || fm.pdf) { const o = gerarVetor(modo); if (o) { if (fm.svg) out.push({ nome: nome + ".svg", blob: new Blob([svgDe(o)], { type: "image/svg+xml" }) }); if (fm.pdf) out.push({ nome: nome + ".pdf", blob: pdfDe(o) }); } }
    if (fm.foto) { const r = gerarFotolito(modo); if (r.blob) out.push({ nome: nome + " - fotolito.pdf", blob: r.blob }); }
    return out;
  }
  // logo "difícil" = vale mandar para a IA: fundo de foto, sombra/brilho, degradê ou muitas cores misturadas
  function dificil() {
    const inf = C.A.info, pal = C.pal;
    const motivos = [];
    if (/foto|textura/.test(inf.fundo || "")) motivos.push("fundo de foto");
    if (pal.some(p => p.fora && p.motivo === "sombra?")) motivos.push("sombra ou brilho");
    if (pal.some(p => p.motivo === "degradê")) motivos.push("degradê");
    if (pal.filter(p => !p.fora).length >= 5) motivos.push("muitas cores");
    return motivos;
  }
  async function processarItem(it, modo, iaModo) { // iaModo: "nao" | "auto" | "forcar"
    const corU = S.cfg.corUnica;
    S.orig = await M.lerArquivo(it.f); S.origCliente = null; S.ed = { giro: 0, apagar: [], corte: null }; S.cfg = Object.assign(PADRAO(), { corUnica: corU }); S.palEd = null; S.modo = modo;
    Object.keys(C).forEach(k => C[k] = null); C.vistaK = "x"; preparar();
    const mot = dificil(); it.ia = null;
    if (iaModo === "forcar" || (iaModo === "auto" && mot.length)) {
      it.status = "IA tratando" + (mot.length ? " (" + mot.join(", ") + ")" : "") + "…"; loteDesenhar(); await espera();
      const nova = await achatarComIA(C.fonte, modo === "colorida" ? "cores" : "preta");
      it.ia = nova; S.origCliente = S.orig; S.orig = nova;
      Object.keys(C).forEach(k => C[k] = null); C.vistaK = "x"; preparar();
    }
    C.R = M.renderizar(C.A, C.pal, cfgRender(600, modo));
    if (!C.R) throw new Error("não sobrou nada depois de tirar o fundo");
    it.saidas = await saidasDoEditor(modo, it.nome); it.feito = true; it.modo = modo;
    const th = M.novoCanvas(C.R.OW, C.R.OH); th.getContext("2d").drawImage(C.R.canvas, 0, 0); it.thumb = th;
    if (it.ia) { it.status = "tratada com IA · confira as letras"; it.classe = "av"; return; }
    const av = C.A.info.avisos.map(a => a.split(":")[0].toLowerCase()).concat(mot.length ? ["pode precisar de IA: " + mot.join(", ")] : []);
    it.status = av.length ? "pronto · conferir: " + av.join("; ") : "pronto"; it.classe = av.length ? "av" : "ok";
  }
  async function rodarLote(lista, iaModo) {
    const modo = $("loteModo").value; $("bLoteRodar").disabled = true; S.emLote = true;
    // o lote usa o mesmo caminho do editor, um de cada vez, sem mexer no que está aberto
    const guarda = { S: JSON.stringify({ ed: S.ed, modo: S.modo, cfg: S.cfg, palEd: S.palEd }), orig: S.orig, origCliente: S.origCliente, nome: S.nome, C: Object.assign({}, C) };
    for (const it of lista) {
      it.status = "processando…"; it.classe = ""; loteDesenhar(); await espera();
      try { await processarItem(it, modo, iaModo); }
      catch (e) { it.status = "erro: " + e.message; it.classe = "erro"; }
      loteDesenhar(); await espera();
    }
    S.orig = guarda.orig; S.origCliente = guarda.origCliente; S.nome = guarda.nome; const g = JSON.parse(guarda.S); Object.assign(S, { ed: g.ed, modo: g.modo, cfg: g.cfg, palEd: g.palEd }); Object.assign(C, guarda.C);
    S.emLote = false; $("bLoteRodar").disabled = false;
  }
  $("bLoteRodar").addEventListener("click", async () => {
    await rodarLote(L.itens.filter(i => !i.feito), $("loteIA").checked ? "auto" : "nao");
    const nIA = L.itens.filter(i => i.ia).length; toast("Lote processado" + (nIA ? ` · ${nIA} com IA` : ""));
  });
  async function iaNoItem(i) { const it = L.itens[i]; await rodarLote([it], "forcar"); }
  async function revisar(i) {
    const it = L.itens[i]; await abrir(it.f); S.loteIdx = i; S.modo = it.modo || $("loteModo").value;
    if (it.ia) { S.origCliente = S.orig; S.orig = it.ia; Object.keys(C).forEach(k => C[k] = null); $("bVoltarCliente").hidden = false; $("iaNota").hidden = false; $("iaNota").textContent = "Esta logo foi redesenhada pela IA no lote. Confira as letras com a logo do cliente."; }
    syncControles(); atualizar(); registrar();
    $("bLote").textContent = "Salvar no lote"; $("bLote").classList.add("pri");
  }
  async function salvarNoLote() {
    const it = L.itens[S.loteIdx]; $("st").textContent = "salvando no lote…"; await espera();
    it.saidas = await saidasDoEditor(S.modo, it.nome); it.modo = S.modo;
    const th = M.novoCanvas(C.R.OW, C.R.OH); th.getContext("2d").drawImage(C.R.canvas, 0, 0); it.thumb = th; it.status = "revisado"; it.classe = "ok";
    S.loteIdx = null; $("bLote").textContent = "Lote"; $("bLote").classList.remove("pri"); abrirLote(); loteDesenhar(); toast("Salvo no lote");
  }
  $("bLoteZip").addEventListener("click", async () => {
    const arqs = [], usados = new Set();
    for (const it of L.itens) for (const s of it.saidas) { let n = s.nome, k = 2; while (usados.has(n)) n = s.nome.replace(/(\.[^.]+)$/, ` (${k++})$1`); usados.add(n); arqs.push({ nome: n, blob: s.blob }); }
    baixar(await M.zip(arqs), `logos preparadas ${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.zip`);
  });

  /* ---------------- LOGO CLEAN: padrão 35 × 12 mm, letra mínima de 1,5 mm, espaço entre letras e pares que confundem, propostas na fonte padrão ---------------- */
  // área do produto (documentação: não assumir que todos os produtos têm a mesma área)
  (function () { const sel = $("cArea"); LC.AREAS.forEach(a => { const o = document.createElement("option"); o.value = a.id; o.textContent = a.w ? `${a.nome} · ${String(a.w).replace(".", ",")} × ${String(a.h).replace(".", ",")} mm` : a.nome + " (informar a área)"; sel.append(o); }); })();
  function areaClean() {
    const id = $("cArea").value, a = LC.AREAS.find(x => x.id === id);
    if (id === "outro") { const w = +$("cW").value, h = +$("cH").value; return w > 0 && h > 0 ? { id, nome: "Outro produto", w, h } : null; }
    return a;
  }
  $("cArea").addEventListener("change", () => { $("cOutro").hidden = $("cArea").value !== "outro"; C.clean = null; if (S.modo === "clean") montarClean(); });
  for (const id of ["cW", "cH"]) $(id).addEventListener("input", () => { clearTimeout(tmrC); tmrC = setTimeout(() => { C.clean = null; if (S.modo === "clean") montarClean(); }, 350); });
  $("bPainel").addEventListener("click", () => { S.ed = Object.assign({}, S.ed, { corte: null }); S.painel = null; S.palEd = null; C.clean = null; agendar(true); });
  function montarClean() {
    const area = areaClean(), av = $("cAviso"); $("cPainel").hidden = !S.painel;
    $("bEnviarClean").hidden = !area || area.id !== "rodos"; $("cEnvNota").hidden = !area || area.id === "rodos";
    if (!area) { av.className = "aviso mal"; av.textContent = "Qual é a largura e a altura máximas da área de impressão? Preencha para o sistema medir a logo no tamanho real."; $("cOpcoes").innerHTML = ""; $("cCheck").innerHTML = ""; return; }
    // 1º passo: logo preta; 2º: mede traço fino na largura real que ela vai ter na área
    const pre = M.renderizar(C.A, C.pal, cfgRender(1600)); if (!pre) return;
    const larg = Math.min(area.w, area.h * pre.OW / pre.OH);
    const R = M.renderizar(C.A, C.pal, Object.assign(cfgRender(1600), { modo: "serigrafia", larguraMm: larg, minMm: S.cfg.minMm || 0.4, engrossar: false }));
    const base = LC.aparar(R.canvas); if (!base) return;
    const ant = C.clean, mmPx = c => LC.mmPorPx(c, 1, area);
    const r = LC.opcoes(base, { mmPx, area, nome: $("cNome").value, tipo: $("cTipo").value, contato: $("cTel").value, texto: $("cTexto").value, gpt: !!S.iaGpt, ia: !!S.origCliente, padrao: $("cPadrao").value });
    r.finos = (R.nFinos || 0) / (R.OW * R.OH); r.area = area; r.base = base;
    r.versoes.forEach(v => { const a = ant && ant.versoes.find(o => o.id === v.id && o.mexido); v.incluir = a ? a.incluir : !!v.recomendada; if (a) v.mexido = true; });
    const selAnt = ant ? ant.versoes[ant.sel] : null, i = selAnt ? r.versoes.findIndex(v => v.id === selAnt.id) : -1;
    r.sel = i >= 0 && ant.escolhida ? i : Math.max(0, r.versoes.indexOf(r.recomendada)); r.escolhida = !!(ant && ant.escolhida && i >= 0);
    C.clean = r;
    $("cPadraoAviso").hidden = !r.avisoPadrao; $("cPadraoAviso").textContent = r.avisoPadrao || "";
    const am = `${String(area.w).replace(".", ",")} × ${String(area.h).replace(".", ",")} mm`;
    if (!r.temTexto) { av.className = "aviso ok"; av.textContent = `Não encontrei texto na logo. Área: ${am}.`; }
    else if (r.precisa) { av.className = "aviso mal"; av.innerHTML = `No tamanho real (${am}) a menor letra fica com <b>${LC.fmm(r.menor.mm)} mm</b>, abaixo de ${LC.fmm(LC.LETRA_MIN)} mm: não abre na serigrafia. Seguindo a regra Twist Clean, o sistema <b>retira</b> o texto secundário ou <b>aumenta</b> o nome. Veja as opções.`; }
    else { av.className = "aviso ok"; av.innerHTML = `No tamanho real (${am}) a menor letra fica com <b>${LC.fmm(r.menor.mm)} mm</b>: legível.`; }
    const el = $("cOpcoes"); el.innerHTML = "";
    r.versoes.forEach((v, k) => {
      const d = document.createElement("div"); d.className = "cop" + (k === r.sel ? " on" : "");
      const im = document.createElement("div"); im.className = "im"; const cv = M.novoCanvas(v.c.width, v.c.height); cv.getContext("2d").drawImage(v.c, 0, 0); im.append(cv);
      const tx = document.createElement("div"); const b = document.createElement("b"); b.textContent = v.nome; if (v.recomendada) { const t = document.createElement("span"); t.className = "rec"; t.textContent = "recomendada"; b.append(t); }
      const o = document.createElement("small"); o.textContent = v.obs + (v.vazados ? ` · ${v.vazados} vazado${v.vazados > 1 ? "s" : ""} pode${v.vazados > 1 ? "m" : ""} fechar` : "") + (v.aberturas ? ` · ${v.aberturas} abertura${v.aberturas > 1 ? "s" : ""} pode${v.aberturas > 1 ? "m" : ""} fechar com a tinta` : ""); if (v.ruim || v.vazados || v.aberturas) o.style.color = "#b4231f";
      const lb = document.createElement("label"); const ck = document.createElement("input"); ck.type = "checkbox"; ck.checked = v.incluir; ck.addEventListener("change", () => { v.incluir = ck.checked; v.mexido = true; }); lb.append(ck, area.id === "rodos" ? " vai para a Linha Clean" : " marcar"); lb.addEventListener("click", e => e.stopPropagation());
      tx.append(b, o, lb); d.append(im, tx);
      d.addEventListener("click", () => { r.sel = k; r.escolhida = true; [...el.children].forEach((x, n) => x.classList.toggle("on", n === k)); mostrarOpcao(); checklist(); });
      el.append(d);
    });
    mostrarOpcao(); checklist();
    if (!$("cNome").value && !$("cTel").value && !C.cleanLido) { C.cleanLido = true; doArquivo(); if ($("cNome").value || $("cTel").value) setTimeout(montarClean, 0); lerClean(true); }
  }
  // checklist de aprovação (documentação, item 10): o que dá para conferir sozinho é marcado; o resto você confere
  const conferidos = {};
  function checklist() {
    const r = C.clean, v = r.versoes[r.sel], el = $("cCheck");
    const auto = (ok, txt, aviso) => `<div><span class="s ${ok === null ? "mn" : ok ? "ok" : "av"}">${ok === null ? "–" : ok ? "✓" : "!"}</span><span>${txt}${!ok && aviso ? " — " + aviso : ""}</span></div>`;
    const man = (id, txt) => `<div><input type="checkbox" data-c="${id}" ${conferidos[id] ? "checked" : ""}><span>${txt}</span></div>`;
    el.innerHTML = "<b>Checklist de aprovação</b>" +
      man("grafia", "O nome da empresa está escrito corretamente?") +
      auto(v.menorMm == null ? null : !v.ruim, "O nome e os textos são legíveis na dimensão real", v.menorMm != null ? `menor letra ${LC.fmm(v.menorMm)} mm` : "") +
      auto(!r.precisa || v.id !== "orig", "Textos secundários pequenos foram ampliados ou removidos", "use outra opção") +
      (v.espMm != null ? auto(!v.apertado, `Espaço entre letras de no mínimo ${String(LC.ESPACO_MIN).replace(".", ",")} mm (a tinta não junta)`, `menor espaço ${LC.fmm(v.espMm)} mm: letras encostam, use a fonte padrão`) : "") +
      (v.riscos && v.riscos.length ? (v.riscoOk ? auto(true, `Letras que confundem espaçadas: ${v.riscos.map(x => x.txt).join(", ")}`) : auto(false, `Letras que confundem no nome: ${v.riscos.map(x => x.txt).join(", ")}`, "confira no lettering ou use a opção na fonte padrão")) : "") +
      (v.id === "orig" ? auto(r.finos < 0.002, "Traços com espessura suficiente (mín. " + String(S.cfg.minMm || 0.4).replace(".", ",") + " mm)", "há traço fino: confira no modo SERIGRAFIA ou use Simplificar com IA") : man("tracos", "Os traços têm espessura suficiente?")) +
      auto(!v.vazados, "Espaços internos das letras continuam abertos", `${v.vazados} vazado(s) pequeno(s)`) +
      (v.aberturas != null && v.tipo !== "original" ? auto(!v.aberturas, `Aberturas das letras e números não fecham com a tinta (perna do 9, do 6, do e), simulando ${String(LC.GANHO_TINTA).replace(".", ",")} mm de espalhamento`, `${v.aberturas} abertura(s) fecham (marcadas em vermelho no resultado): aumente a letra ou use a fonte padrão`) : "") +
      man("simbolo", "O símbolo continua reconhecível?") +
      auto(true, "Arte inteiramente em preto sólido (#000000)") + auto(true, "Fundo transparente") +
      auto(true, `Respeita a área máxima (${String(r.area.w).replace(".", ",")} × ${String(r.area.h).replace(".", ",")} mm), sem esticar`) +
      man("ornamento", "Sem riscos ou ornamentos desnecessários?") +
      `<div class="note" style="margin-top:4px">Antes da produção, valide na matriz ou na prova de impressão.</div>`;
    el.querySelectorAll("input[data-c]").forEach(ck => ck.addEventListener("change", () => { conferidos[ck.dataset.c] = ck.checked; }));
  }
  function mostrarOpcao() {
    const v = C.clean.versoes[C.clean.sel].c, dv = $("depois"), k = Math.min(1, 1000 / Math.max(v.width, v.height));
    dv.width = Math.round(v.width * k); dv.height = Math.round(v.height * k); const g = dv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v, 0, 0, dv.width, dv.height);
    // marca em vermelho onde a tinta fecha uma abertura (perna do 9, olho do e…)
    const pts = C.clean.versoes[C.clean.sel].pontosAb || [], r = Math.max(8, dv.height * 0.05); g.strokeStyle = "#e0262b"; g.lineWidth = Math.max(2, r * 0.18);
    pts.forEach(p => { g.beginPath(); g.arc(p.x * k + r * 0.4, p.y * k + r * 0.4, r, 0, Math.PI * 2); g.stroke(); });
    $("capB").textContent = "Resultado · logo clean · " + C.clean.versoes[C.clean.sel].nome;
  }
  const PH = { zap: "(47) 99999-9999", tel: "(47) 3333-4444", site: "www.empresa.com.br", insta: "@empresa", nenhum: "" };
  $("cTipo").addEventListener("change", () => { const t = $("cTipo").value, o = C.lido || {}; $("cTel").placeholder = PH[t]; $("cTel").disabled = t === "nenhum";
    const sug = t === "site" ? o.site : t === "insta" ? o.insta : t === "nenhum" ? "" : o.tel; if (sug != null && (!$("cTel").value || $("cTel").dataset.auto)) { $("cTel").value = sug || ""; $("cTel").dataset.auto = "1"; }
    if (S.modo === "clean") montarClean(); });
  $("cTel").addEventListener("input", () => { delete $("cTel").dataset.auto; });
  $("cNome").addEventListener("input", () => { delete $("cNome").dataset.auto; });
  function verPadrao() { const c = $("cPadrao").value === "C"; $("cContRow").hidden = c; $("cTextoRow").hidden = c; }
  // trocou o padrão: mostra a opção recomendada do novo padrão (mesmo que antes você tenha clicado em outra)
  $("cPadrao").addEventListener("change", () => { verPadrao(); try { localStorage.setItem("twistCleanPadrao", $("cPadrao").value); } catch (e) {}
    if (C.clean) C.clean.escolhida = false; if (S.modo === "clean") montarClean(); });
  try { const pp = localStorage.getItem("twistCleanPadrao"); if (pp) $("cPadrao").value = pp; } catch (e) {} verPadrao();
  let tmrC; for (const id of ["cNome", "cTel", "cTexto"]) $(id).addEventListener("input", () => { clearTimeout(tmrC); tmrC = setTimeout(() => { if (S.modo === "clean") montarClean(); }, 350); });
  // nome e telefone pelo nome do arquivo (ex.: "ROMAS_CLEAN__2299968-4141.jpeg" ou "ROMA'S CLEAN (22)99968-4141")
  function doArquivo() {
    const n = (S.nome || "").replace(/[_]+/g, " "), m = n.match(/\(?\d{2}\)?\s*9?\s?\d{4}[\s.-]?\d{4}/);
    if (m && !$("cTel").value && ($("cTipo").value === "zap" || $("cTipo").value === "tel")) { const d = m[0].replace(/\D/g, ""); $("cTel").value = d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : m[0]; $("cTel").dataset.auto = "1"; }
    let nome = n.replace(m ? m[0] : "", " ").replace(/\b(logo|logomarca|img|image|imagem|whats?app|zap|final|cópia|copia)\b/gi, " ").replace(/[()\-]+/g, " ").replace(/\s+/g, " ").trim();
    const arroba = nome.match(/@[\w.]+/); if (arroba) { C.lido = Object.assign(C.lido || {}, { insta: arroba[0] }); nome = nome.replace(arroba[0], " ").replace(/\s+/g, " ").trim(); }
    if (nome && !/^\d+$/.test(nome) && !$("cNome").value) { if (nome === nome.toUpperCase()) nome = nome.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase()); $("cNome").value = nome; $("cNome").dataset.auto = "1"; }
    if (m || nome) $("lerC").textContent = "nome/telefone tirados do nome do arquivo · confira";
  }
  async function lerClean(auto) {
    const st = $("lerC"); st.textContent = "lendo o texto…";
    try { preparar(); const o = await LC.lerTexto(C.fonte);
      C.lido = o; if (o.nome && !$("cNome").value) $("cNome").value = o.nome;
      if (!o.tel && (o.site || o.insta) && !$("cTel").value) $("cTipo").value = o.site ? "site" : "insta";
      const t = $("cTipo").value, sug = t === "site" ? o.site : t === "insta" ? o.insta : t === "nenhum" ? "" : o.tel; if (sug && !$("cTel").value) { $("cTel").value = sug; $("cTel").dataset.auto = "1"; }
      st.textContent = o.nome || o.tel ? "lido · confira antes de usar" : $("cNome").value ? "confira o nome e o contato" : "não consegui ler: digite o nome e o contato"; if (S.modo === "clean") montarClean();
    } catch (e) { st.textContent = $("cNome").value || $("cTel").value ? "nome/contato tirados do nome do arquivo · confira" : "não consegui ler (" + e.message + "): digite o nome e o contato"; }
  }
  $("bLerC").addEventListener("click", () => lerClean(false));
  $("bEnviarClean").addEventListener("click", async () => {
    if (!C.clean) { toast("Espere a logo terminar de carregar"); return; } const todas = C.clean.versoes; if (!todas.some(v => v.incluir)) todas[C.clean.sel].incluir = true;
    // só as opções marcadas, com no máx. 1600 px (o envio entre páginas tem limite de espaço no navegador)
    const vs = todas.filter(v => v.incluir).map(v => { const k = Math.min(1, 1600 / Math.max(v.c.width, v.c.height)); if (k >= 1) return v; const c = M.novoCanvas(Math.round(v.c.width * k), Math.round(v.c.height * k)), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v.c, 0, 0, c.width, c.height); return Object.assign({}, v, { c }); });
    for (const k of ["twistLogoParaAI", "twistLogoParaGerador", "twistCleanEnvio"]) try { localStorage.removeItem(k); } catch (e) {}
    $("bEnviarClean").disabled = true; const ok = await LC.enviar(vs, { cliente: S.clienteClean || "" }); $("bEnviarClean").disabled = false;
    if (!ok) { toast("O navegador não deixou passar a logo para a Linha Clean: baixe o PNG e arraste na página da Linha Clean"); return; }
    location.href = "clean.html?de=ai";
  });
  // chegou da Linha Clean (ou link com ?modo=clean)
  (async () => {
    const q = new URLSearchParams(location.search); let pac = null;
    try { pac = JSON.parse(localStorage.getItem("twistLogoParaAI") || "null"); } catch (e) {}
    syncControles();
    if (pac && Date.now() - pac.quando < 6 * 3600e3) {
      localStorage.removeItem("twistLogoParaAI"); S.clienteClean = pac.cliente || "";
      const blob = await (await fetch(pac.img)).blob(), png = /png/.test(blob.type);
      await abrir(new File([blob], (pac.nome || pac.cliente || "logo") + (png ? ".png" : ".jpg"), { type: blob.type || "image/jpeg" }));
      if (pac.modo === "clean" || q.get("modo") === "clean") { S.linha = "clean"; S.modo = "clean"; syncControles(); atualizar(); }
    }
  })();

  /* ---------------- IA paga (OpenAI) ---------------- */
  const mesAtual = () => new Date().toISOString().slice(0, 7);
  function gasto(add) {
    let g = {}; try { g = JSON.parse(localStorage.getItem("twistIAgasto") || "{}"); } catch (e) {}
    if (g.mes !== mesAtual()) g = { mes: mesAtual(), usd: 0, vz: 0, n: 0 };
    g.oa = g.oa || 0;
    if (add) { g.usd += add.usd || 0; g.vz += add.vz || 0; g.oa += add.oa || 0; g.n++; try { localStorage.setItem("twistIAgasto", JSON.stringify(g)); } catch (e) {} }
    const f = v => v.toFixed(2).replace(".", ",");
    const txt = `este mês neste computador: US$ ${f(g.usd)} na Recraft` + (g.oa ? ` · ~US$ ${f(g.oa)} na OpenAI` : "");
    $("iaGasto").textContent = "· " + txt; $("gptGasto").textContent = txt.charAt(0).toUpperCase() + txt.slice(1) + ".";
  }
  gasto();
  function dataUrl(canvas, fundoBranco) {
    let c = canvas;
    if (fundoBranco) { c = M.novoCanvas(canvas.width, canvas.height); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0); }
    let u = c.toDataURL("image/png");
    if (u.length > 6000000) { const k = Math.sqrt(5500000 / u.length), r = M.novoCanvas(Math.round(c.width * k), Math.round(c.height * k)); r.getContext("2d").drawImage(c, 0, 0, r.width, r.height); u = r.toDataURL("image/png"); }
    return u;
  }
  async function postar(url, corpo) {
    let r; try { r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); }
    catch (e) { throw new Error("sem conexão com o site"); }
    if (r.status === 404) throw new Error("a função " + url + " ainda não está no site (suba a pasta api/)");
    const tipo = r.headers.get("content-type") || "";
    if (!r.ok) { let m = "erro " + r.status; try { m = (await r.json()).erro || m; } catch (e) {} throw new Error(m); }
    return tipo.includes("json") ? r.json() : { svg: await r.text() };
  }
  const ocupado = (b, txt) => { b.dataset.t = b.dataset.t || b.textContent; b.disabled = !!txt; b.textContent = txt || b.dataset.t; };
  const carregarImg = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => { const c = M.novoCanvas(i.naturalWidth, i.naturalHeight); c.getContext("2d").drawImage(i, 0, 0); ok(c); }; i.onerror = () => erro(new Error("imagem inválida")); i.src = src; });
  // qual IA paga usar: Recraft (padrão) ou OpenAI; a escolha fica salva neste computador
  let prov = "recraft"; try { prov = localStorage.getItem("twistIAprov") || "recraft"; } catch (e) {}
  function aplicarProv() {
    const oa = prov === "openai"; $("iaProv").value = prov; $("gptProv").value = prov;
    $("iaQ").hidden = !oa; $("gptQ").hidden = !oa; $("bIaRecraftVet").hidden = oa;
    $("iaAchTxt").textContent = "Redesenha a logo inteira 2D chapada · " + (oa ? "OpenAI" : "Recraft ~US$ 0,04");
    $("bGpt").textContent = oa ? "✨ Tratar com o GPT Twist Clean" : "✨ Tratar com IA (Recraft)";
    $("bGpt").title = oa ? "O GPT Twist Clean lê a logo, dá o parecer e desenha a arte 35 × 12 no padrão escolhido" : "A Recraft redesenha a logo em preto chapado no padrão escolhido (A/C: só o nome · B: símbolo + nome); o sistema monta o contato";
  }
  for (const id of ["iaProv", "gptProv"]) $(id).addEventListener("change", () => { prov = $(id).value; try { localStorage.setItem("twistIAprov", prov); } catch (e) {} aplicarProv(); });
  aplicarProv();
  async function achatarComIA(fonte, cor, extra) {
    let src = fonte; if (Math.min(src.width, src.height) < 256) { const k = 256 / Math.min(src.width, src.height), r = M.novoCanvas(Math.round(src.width * k), Math.round(src.height * k)), g = r.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, r.width, r.height); src = r; }
    let o;
    if (prov === "openai") { o = await postar("api/openai", { acao: "achatar", imagem: dataUrl(src, true), cor, qualidade: $("iaQ").value, proporcao: src.width / src.height }); gasto({ oa: o.custo || 0.1 }); }
    else { o = await postar("api/recraft", Object.assign({ acao: "achatar", imagem: dataUrl(src, true), cor, forca: 0.55 }, extra || {})); gasto({ usd: o.custo || 0.04 }); }
    return carregarImg(o.imagem);
  }
  async function usarIA(b, cor, extra) {
    if (!S.orig) { pedirArquivo(); return; }
    ocupado(b, "IA trabalhando… (até 1 min)");
    try {
      preparar();
      const nova = await achatarComIA(C.fonte, cor, extra);
      if (!S.origCliente) S.origCliente = S.orig;
      S.orig = nova; S.iaGpt = false; S.ed = { giro: 0, apagar: [], corte: null }; S.palEd = null; S.ferr = null;
      if (cor !== "cores" && S.modo === "fundo") S.modo = "preta";
      Object.keys(C).forEach(k => C[k] = null);
      $("bVoltarCliente").hidden = false; $("iaNota").hidden = false;
      $("iaNota").textContent = "A IA redesenhou a logo. Confira letra por letra com a logo do cliente antes de usar: ela pode mudar fonte ou trocar letra. Se não ficar boa, tente de novo (ou na qualidade caprichada), ou volte para a logo do cliente.";
      const modoAntes = S.modo; syncControles(); await autoPreparar(false); if (modoAntes === "clean") { S.modo = "clean"; syncControles(); atualizar(); }
      toast("Pronto! Confira as letras.");
    } catch (e) { toast("IA: " + e.message); }
    ocupado(b);
  }
  $("bIaAchatar").addEventListener("click", () => usarIA($("bIaAchatar"), $("iaCor").value));
  /* ---------- GPT Twist Clean (OpenAI): lê a logo, dá o parecer e desenha a arte ---------- */
  const esc = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function mostrarParecer(p) {
    const el = $("gptParecer"), cl = p.classificacao || "", tipo = /REPROV/.test(cl) ? "rep" : /AJUSTE/.test(cl) ? "aj" : "ok";
    const it = (r, v) => v && (Array.isArray(v) ? v.length : String(v).trim()) ? `<li><b>${r}:</b> ${esc(Array.isArray(v) ? v.join(", ") : v)}</li>` : "";
    el.innerHTML = `<span class="selo ${tipo}">${esc(cl || "PARECER")}</span><div>${esc(p.observacoes)}</div><ul>` +
      it("Nome", p.nome) + it("Símbolo", p.simbolo ? p.simbolo + (p.simbolo_cabe ? " (cabe)" : " (não cabe em 12 × 35 mm)") : "") + it("Slogan", p.slogan) + it("WhatsApp", p.whatsapp) + it("Telefone", p.telefone) +
      it("Instagram", p.instagram) + it("Site", p.site) + it("Sai da arte", p.remover) + it("Não deu para ler", p.ilegivel) + `</ul>`;
    el.hidden = false;
  }
  function preencherDoParecer(p) {
    const ileg = (p.ilegivel || []).join(" ").toLowerCase();
    if (p.nome && (!$("cNome").value || $("cNome").dataset.auto) && !ileg.includes(p.nome.toLowerCase())) { $("cNome").value = p.nome; delete $("cNome").dataset.auto; }
    if (!$("cTel").value || $("cTel").dataset.auto) {
      const op = [["zap", p.whatsapp], ["tel", p.telefone], ["insta", p.instagram], ["site", p.site]].find(([, v]) => v && v.trim());
      if (op) { $("cTipo").value = op[0]; $("cTel").value = op[1].trim(); $("cTel").dataset.auto = "1"; $("cTel").disabled = false; }
    }
    C.lido = Object.assign(C.lido || {}, { tel: p.whatsapp || p.telefone || "", insta: p.instagram || "", site: p.site || "", nome: p.nome || "" });
  }
  $("bGpt").addEventListener("click", async () => {
    if (!S.orig) { pedirArquivo(); return; }
    if (prov !== "openai") { if (S.origCliente) { S.orig = S.origCliente; S.origCliente = null; S.iaGpt = false; C.fonteK = ""; } await usarIA($("bGpt"), "clean", { padrao: $("cPadrao").value, obs: $("cObs").value, nome: $("cNome").value }); aplicarProv(); return; }
    const b = $("bGpt");
    try {
      preparar(); const base = S.origCliente && S.iaGpt ? S.origCliente : C.fonte;   // de novo: sempre parte da logo do cliente
      let src = base; const k = Math.min(1, 1536 / Math.max(src.width, src.height)); if (k < 1) { const r = M.novoCanvas(Math.round(src.width * k), Math.round(src.height * k)), g = r.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, r.width, r.height); src = r; }
      const img = dataUrl(src, true);
      ocupado(b, "GPT lendo a logo…");
      const a = await postar("api/openai", { acao: "analisar", imagem: img, padrao: $("cPadrao").value, obs: $("cObs").value }); gasto({ oa: a.custo || 0.01 });
      mostrarParecer(a.parecer); preencherDoParecer(a.parecer);
      ocupado(b, "GPT desenhando a arte… (até 1 min)");
      const o = await postar("api/openai", { acao: "tratar", imagem: img, nome: $("cNome").value, contato: $("cTel").value, tipoContato: $("cTipo").value, texto: $("cTexto").value, qualidade: $("gptQ").value, padrao: $("cPadrao").value, obs: $("cObs").value });
      gasto({ oa: o.custo || 0.1 });
      const nova = await carregarImg(o.imagem);
      if (!S.origCliente) S.origCliente = S.orig;
      S.orig = nova; S.iaGpt = true; S.painel = null; S.ed = { giro: 0, apagar: [], corte: null }; S.palEd = null; S.ferr = null;
      Object.keys(C).forEach(k2 => { if (k2 !== "lido") C[k2] = null; }); C.cleanLido = true;
      $("bVoltarCliente").hidden = false; $("iaNota").hidden = false;
      $("iaNota").textContent = "O GPT Twist Clean desenhou esta arte. Confira letra por letra o nome, o número e o @ com a logo do cliente antes de mandar.";
      syncControles(); await autoPreparar(false); S.modo = "clean"; syncControles(); atualizar();
      toast("Pronto! Confira as letras e os números.");
    } catch (e) { toast("GPT: " + e.message); }
    ocupado(b);
  });
  $("bVoltarCliente").addEventListener("click", () => {
    if (!S.origCliente) return; S.orig = S.origCliente; S.origCliente = null; S.iaGpt = false; S.ed = { giro: 0, apagar: [], corte: null }; S.palEd = null;
    Object.keys(C).forEach(k => C[k] = null); $("bVoltarCliente").hidden = true; $("iaNota").hidden = true; syncControles(); autoPreparar(false);
  });

  $("bIaRecraftVet").addEventListener("click", async () => {
    if (!C.R) { toast("Suba uma logo primeiro"); return; }
    const b = $("bIaRecraftVet"); ocupado(b, "vetorizando…");
    try {
      const modo = S.modo === "fundo" ? "colorida" : S.modo === "clean" ? "preta" : S.modo, R = renderExport(2000, modo);
      const o = await postar("api/recraft", { acao: "vetorizar", imagem: dataUrl(R.canvas, false) });
      if (!o.svg || !/<svg/i.test(o.svg)) throw new Error("não voltou um SVG");
      gasto({ usd: o.custo || 0.011 }); baixar(new Blob([o.svg], { type: "image/svg+xml" }), `${S.nome} - vetor recraft.svg`); toast("SVG da Recraft baixado");
    } catch (e) { toast("Recraft: " + e.message); }
    ocupado(b);
  });
  syncControles(); notaTamanho();
  window.LogoAI = { S, C, atualizar, abrir }; // para testes
})();
