/* PEDIDO ÚNICO da Nova Shakeira 600 ml no gerador de mockup:
   o marketing monta a cor do copo, da tampa e da sobretampa (igual ao Produto 360°, só a vista da frente)
   e o gerador cria um produto "pedido único" só para este layout, com a página de cores e a de medidas.
   Usa as camadas da foto (imagens/shakeira600_camadas.json) e o montador do produto-novo.js. */
(function () {
  "use strict";
  const G = window.TwistGerador, PN = window.TwistProdutoNovo;
  if (!G || !PN || !G.CAT.shakeira600n) return;
  const BASE = G.CAT.shakeira600n, PW = 640, PH = 1462;
  // cores da Shakeira 600 ml (2026): copo e tampa saem juntos nessas cores; Branco, Verde bandeira, Azul celeste e Pink são só de tampa
  const COPO = [["Natural", "#e7e6e3"], ["Preto", "#17191c"], ["Laranja", "#ff4d0a"], ["Verde limão", "#9be600"], ["Azul", "#1448d8"], ["Rosa", "#ff1f8f"], ["Azul claro", "#2fb0ec"], ["Roxo", "#6a2be0"], ["Vermelho", "#ff1430"], ["Tiffany", "#00d9b0"], ["Amarelo", "#ffec00"], ["Rosa claro", "#ffa0d2"]];
  const TAMPA = [["Preto", "#17191c"], ["Laranja", "#ff4d0a"], ["Verde", "#5ad62c"], ["Azul", "#1448d8"], ["Rosa", "#ff1f8f"], ["Azul claro", "#2fb0ec"], ["Roxo", "#6a2be0"], ["Vermelho", "#ff1430"], ["Tiffany", "#24f0dc"], ["Amarelo", "#ffec00"], ["Rosa claro", "#ffa0d2"], ["Branco", "#f4f4f2"], ["Verde bandeira", "#00a84f"], ["Azul celeste", "#00a2ff"], ["Pink", "#ff2ab8"]];
  const CORES = [...COPO, ...TAMPA.filter(t => !COPO.some(c => c[1] === t[1]))];
  const PAL = { cup: COPO, lid: TAMPA, cap: TAMPA };
  const PECAS = [["cup", "Copo"], ["lid", "Tampa"], ["cap", "Sobretampa"]];
  const nomeCor = h => h === "=" ? "igual à tampa" : (CORES.find(c => c[1].toLowerCase() === h.toLowerCase()) || ["cor " + h.toUpperCase()])[0];
  const capDe = cb => cb.cap === "=" ? cb.lid : cb.cap;       // sobretampa "igual à tampa"
  const hex2 = h => { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  // mesma tinta do Produto 360°: a camada é cinza; escuro = cor × sombra, claro = cor clareando para o branco (brilho)
  const tom = (T, s, o, k) => { if (s <= 1) { o[k] = T[0] * s; o[k + 1] = T[1] * s; o[k + 2] = T[2] * s; } else { const f = Math.min(1, (s - 1) * 1.6); o[k] = T[0] + (255 - T[0]) * f; o[k + 1] = T[1] + (255 - T[1]) * f; o[k + 2] = T[2] + (255 - T[2]) * f; } };
  const novo = () => { const c = document.createElement("canvas"); c.width = PW; c.height = PH; return c; };

  let LAY = null;
  async function camadas() {
    if (LAY) return LAY;
    // camadas: imagens/shakeira600_camadas.json; se o arquivo não estiver lá, tira direto da página do Produto 360° (shakeira.html)
    let j = null;
    for (const u of ["imagens/shakeira600_camadas.json", "shakeira600_camadas.json"]) { try { const r = await fetch(u); if (r.ok) { j = await r.json(); break; } } catch (e) {} }
    if (!j) {
      const h = await (await fetch("shakeira.html")).text(); j = {};
      for (const k of ["cup", "lid", "cap", "shadow"]) { const m = new RegExp(`id="L_${k}">([^<]+)<`).exec(h); if (!m) throw new Error("não achei as camadas da shakeira"); j[k] = m[1].trim(); }
    }
    const L = {};
    for (const k of ["cup", "lid", "cap", "shadow"]) {
      const i = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error("não abriu a camada " + k)); im.src = j[k]; });
      const c = novo(), g = c.getContext("2d"); g.drawImage(i, 0, 0);
      L[k] = k === "shadow" ? c : g.getImageData(0, 0, PW, PH);
    }
    return (LAY = L);
  }
  function pintar(k, hex) {
    const src = LAY[k].data, T = hex2(hex), c = novo(), g = c.getContext("2d"), out = g.createImageData(PW, PH), o = out.data;
    for (let i = 0; i < src.length; i += 4) { const a = src[i + 3]; if (!a) continue; tom(T, src[i] / 127.5, o, i); o[i + 3] = a; }
    g.putImageData(out, 0, 0); return c;
  }
  // a foto da frente: sombra, copo, tampa e sobretampa (fundo branco)
  function compor(cb) {
    const c = novo(), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH);
    g.drawImage(LAY.shadow, 0, 0); for (const [k] of PECAS) g.drawImage(pintar(k, k === "cap" ? capDe(cb) : cb[k]), 0, 0);
    return c;
  }
  // máscara pelas camadas (não pela cor): funciona até com copo branco
  function mascara() {
    const fundo = new Uint8Array(PW * PH).fill(1); let x0 = PW, y0 = PH, x1 = -1, y1 = -1;
    for (const [k] of PECAS) { const d = LAY[k].data; for (let p = 0; p < PW * PH; p++) if (d[p * 4 + 3] > 20) { fundo[p] = 0; const x = p % PW, y = (p - x) / PW; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return { W: PW, H: PH, fundo, bb: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  }

  /* ---------- tela ---------- */
  const css = document.createElement("style");
  css.textContent = `
  .shkU{width:100%;margin:0 0 10px;min-height:36px;border:1.5px dashed #c8102e;color:#c8102e;background:#fff;border-radius:10px;font-weight:700;cursor:pointer;font-size:13px}
  .shkV[hidden]{display:none!important}
  .shkV{position:fixed;inset:0;background:#0007;z-index:900;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}
  .shkM{background:#fff;color:#14171c;border-radius:16px;width:min(900px,100%);padding:20px 22px;box-shadow:0 20px 60px #0004;font:14px/1.45 Archivo,"Segoe UI",Arial,sans-serif;display:grid;grid-template-columns:260px 1fr;gap:20px}
  .shkM,.shkM *{text-align:left}
  @media(max-width:760px){.shkM{grid-template-columns:1fr}}
  .shkM h3{margin:0 0 4px;font-size:20px}.shkM .sub{color:#666;margin:0 0 12px;font-size:13px}
  .shkPrev{background:#f3f3f5;border-radius:12px;display:flex;align-items:center;justify-content:center;padding:10px}
  .shkPrev canvas{width:100%;max-width:230px;height:auto}
  .shkPeca{margin:0 0 12px}.shkPeca b{display:block;margin-bottom:6px}
  .shkPal{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .shkPal button{width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #c9ccd3;cursor:pointer;padding:0}
  .shkPal button.on{box-shadow:0 0 0 2.5px #c8102e}
  .shkPal input[type=color]{width:34px;height:30px;border:1px solid #c9ccd3;border-radius:8px;padding:0 2px;background:#fff;cursor:pointer}
  .shkPal .nm{font-size:12.5px;color:#555;margin-left:4px}
  .shkLista{display:flex;flex-direction:column;gap:6px;margin:8px 0 0}
  .shkLista div{display:flex;align-items:center;gap:8px;border:1px solid #e1e3e8;border-radius:10px;padding:6px 10px;font-size:13px}
  .shkLista i{width:14px;height:14px;border-radius:50%;border:1px solid #0002;display:inline-block}
  .shkLista button{margin-left:auto;border:0;background:none;color:#c8102e;font-weight:700;cursor:pointer}
  .shkBt{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
  .shkBt button{min-height:42px;padding:8px 16px;border-radius:10px;border:1px solid #d6d9df;background:#fff;font-weight:700;cursor:pointer}
  .shkBt .pri{background:#c8102e;border-color:#c8102e;color:#fff}.shkBt button:disabled{opacity:.5;cursor:default}
  .shkTampa{margin:8px 0 2px;padding:8px;border:1px dashed #c8102e;border-radius:10px;background:#fff8f9;font-size:12.5px}
  .shkTampa span{color:#777}.shkTampa small{display:block;margin-top:7px;font-weight:700;color:#555;font-size:11.5px}.shkTampa div{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .shkTampa button{display:inline-flex;align-items:center;gap:6px;border:1px solid #d4d7de;background:#fff;border-radius:999px;padding:4px 10px;font:600 12.5px inherit;font-family:inherit;cursor:pointer}
  .shkTampa button i{width:12px;height:12px;border-radius:50%;border:1px solid #0003}
  .shkMsg{font-size:13px;margin-top:8px}.shkMsg.mal{color:#b3141b}.shkMsg.ok{color:#167a3e}`;
  document.head.appendChild(css);

  const card = document.querySelector('.prod[data-chave="shakeira600n"]'); if (!card) return;
  const bt = document.createElement("button"); bt.type = "button"; bt.className = "shkU";
  bt.textContent = "🎨 Shakeira 600 personalizada: montar cor do copo, tampa e sobretampa (pedido único)";
  card.insertAdjacentElement("afterend", bt);          // fora do card: continua visível mesmo com a Nova Shakeira desmarcada

  const v = document.createElement("div"); v.className = "shkV"; v.hidden = true;
  v.innerHTML = `<div class="shkM" role="dialog" aria-modal="true" aria-labelledby="shkTit">
    <div class="shkPrev"><canvas id="shkCv" width="${PW}" height="${PH}" aria-label="Prévia da shakeira"></canvas></div>
    <div><h3 id="shkTit">Shakeira 600 ml · pedido único</h3>
      <p class="sub">Escolha a cor de cada peça, clique em <b>Adicionar esta combinação</b> (pode montar mais de uma) e depois em <b>Colocar no layout</b>. Sai como um produto só deste layout, com a página de cores e a de medidas.</p>
      ${PECAS.map(([k, n]) => `<div class="shkPeca"><b>${n}</b><div class="shkPal" data-k="${k}">${k === "cap" ? `<button type="button" title="Igual à tampa" data-h="=" style="background:conic-gradient(#ccc 0 25%,#fff 0 50%,#ccc 0 75%,#fff 0);font:700 9px Arial;color:#555">=</button>` : ""}${PAL[k].map(([cn, h]) => `<button type="button" title="${cn}" data-h="${h}" style="background:${h}"></button>`).join("")}<input type="color" title="Outra cor" aria-label="Outra cor para ${n}"><span class="nm"></span></div></div>`).join("")}
      <button type="button" class="shkU" id="shkAdd" style="margin-top:4px">＋ Adicionar esta combinação</button>
      <div class="shkLista" id="shkLista"></div>
      <div class="shkMsg" id="shkMsg"></div>
      <div class="shkBt"><button type="button" id="shkFechar">Fechar</button><button type="button" class="pri" id="shkOk" disabled>Colocar no layout</button></div>
    </div></div>`;
  document.body.appendChild(v);
  const $ = id => v.querySelector("#" + id);
  const atual = { cup: "#ff4d0a", lid: "#17191c", cap: "=" }, combos = [];
  const msg = (t, mal) => { $("shkMsg").textContent = t; $("shkMsg").className = "shkMsg" + (mal ? " mal" : t ? " ok" : ""); };
  const rotulo = cb => `Copo ${nomeCor(cb.cup)} · tampa ${nomeCor(cb.lid)}` + (cb.cap === "=" || capDe(cb) === cb.lid ? "" : ` · sobretampa ${nomeCor(cb.cap)}`);

  function marcar() {
    v.querySelectorAll(".shkPal").forEach(p => {
      const h = atual[p.dataset.k];
      p.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.h.toLowerCase() === h.toLowerCase()));
      p.querySelector("input").value = h === "=" ? atual.lid : h; p.querySelector(".nm").textContent = nomeCor(h);
    });
  }
  let tPrev = 0;
  function previa() {
    clearTimeout(tPrev);
    tPrev = setTimeout(async () => { await camadas(); $("shkCv").getContext("2d").drawImage(compor(atual), 0, 0); }, 30);
  }
  function lista() {
    $("shkLista").innerHTML = combos.map((cb, i) => `<div><i style="background:${cb.cup}"></i><i style="background:${cb.lid}"></i><i style="background:${capDe(cb)}"></i>${rotulo(cb)}<button type="button" data-x="${i}" aria-label="Tirar">✕</button></div>`).join("");
    $("shkOk").disabled = !combos.length;
  }
  v.addEventListener("click", e => {
    const b = e.target.closest(".shkPal button");
    if (b) { atual[b.parentNode.dataset.k] = b.dataset.h; marcar(); previa(); }
    const x = e.target.closest("[data-x]"); if (x) { combos.splice(+x.dataset.x, 1); lista(); }
    if (e.target === v) v.hidden = true;
  });
  v.addEventListener("input", e => { if (e.target.type === "color") { atual[e.target.closest(".shkPal").dataset.k] = e.target.value; marcar(); previa(); } });
  $("shkAdd").onclick = () => {
    if (combos.length >= 12) { msg("No máximo 12 combinações por layout.", true); return; }
    if (combos.some(c => c.cup === atual.cup && c.lid === atual.lid && c.cap === atual.cap)) { msg("Essa combinação já está na lista.", true); return; }
    combos.push({ ...atual }); lista(); msg("");
  };
  $("shkFechar").onclick = () => { v.hidden = true; };
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !v.hidden) v.hidden = true; });
  bt.onclick = async () => { v.hidden = false; marcar(); lista(); msg(""); try { await camadas(); previa(); } catch (e) { msg("Não consegui abrir a foto da shakeira: " + e.message, true); } };

  /* monta o produto "pedido único" com a lista de combinações */
  const CHAVE = "tmpshakeira600unico";
  let colocadas = [];
  async function colocar(lista) {
    await camadas();
    const fotos = lista.map(compor), m = mascara(), bb = m.bb;
    // área da logo: a mesma proporção da Nova Shakeira 600 do catálogo (8 × 12 cm)
    const c1 = BASE.cores[0], rel = [(c1.area[0] - c1.foto[0]) / c1.foto[2], (c1.area[1] - c1.foto[1]) / c1.foto[3], c1.area[2] / c1.foto[2], c1.area[3] / c1.foto[3]];
    const area = { x: bb.x + rel[0] * bb.w, y: bb.y + rel[1] * bb.h, w: rel[2] * bb.w, h: rel[3] * bb.h };
    const r = await PN.montar({ chave: CHAVE, nome: "Shakeira 600 ml · pedido único", titulo: (BASE.titulo || "Shakeira 600 ml").toUpperCase(),
      cm: BASE.area_cm, curvo: BASE.curvo, modo: "fotos", fotos, nomes: lista.map(rotulo), mascaras: fotos.map(() => m), area, temporario: true });
    // a tinta da logo segue a cor do copo (escuro: logo branca; claro: logo preta)
    r.prod.cores.forEach((c, i) => { const [R, Gc, B] = hex2(lista[i].cup); c.ink = 0.299 * R + 0.587 * Gc + 0.114 * B > 150 ? "#141414" : "#ffffff"; c.corpo = lista[i].cup; c.cap = capDe(lista[i]); });
    const ESP = new Set(COPO.filter(c => ["Amarelo", "Tiffany", "Roxo", "Vermelho", "Rosa claro"].includes(c[0])).map(c => c[1].toLowerCase()));
    const p1 = r.prod.paginas[0], ids = r.prod.cores.map(c => c.id), esp = ids.filter((id, i) => ESP.has(String(lista[i].cup).toLowerCase())), nor = ids.filter(id => !esp.includes(id));
    if (esp.length && nor.length) {
      r.prod.paginas = [{ ...p1, titulo: "Cores", itens: nor, parcial: true }, { ...p1, n: 2, titulo: "Cores especiais (prazo maior)", itens: esp, parcial: true }];
      r.prod.cores.forEach(c => { c.pagina = esp.includes(c.id) ? 2 : 1; });
      r.imagens["p2_fundo.jpg"] = r.imagens["p1_fundo.jpg"];
    }
    G.adicionar(r.prod, r.imagens);
    colocadas = lista.map(c => ({ ...c }));
  }
  $("shkOk").onclick = async () => {
    const b = $("shkOk"); b.disabled = true; msg("Montando…");
    try {
      await colocar(combos);
      // pedido único substitui as cores normais da Nova Shakeira 600 neste layout
      const ori = G.est.prods.shakeira600n; if (ori && ori.ativo) { ori.ativo = false; G.sincronizarProduto("shakeira600n"); G.agendar(); }
      msg(`Pronto! ${combos.length} combinaç${combos.length > 1 ? "ões entraram" : "ão entrou"} no layout como "Shakeira 600 ml · pedido único" (a Nova Shakeira com as cores normais saiu do layout).`);
      setTimeout(() => { v.hidden = true; }, 1300);
    } catch (e) { msg("Não consegui montar: " + e.message, true); }
    b.disabled = !combos.length;
  };

  /* atalho dentro da Nova Shakeira 600: as cores marcadas com uma tampa que só existe como tampa */
  const SO_TAMPA = TAMPA.filter(t => !COPO.some(c => c[0] === t[0])), DE_LINHA = TAMPA.filter(t => !SO_TAMPA.includes(t));
  const botoes = l => l.map(([n, h]) => `<button type="button" data-h="${h}"><i style="background:${h}"></i>${n}</button>`).join("");
  const linhaT = document.createElement("div"); linhaT.className = "shkTampa";
  linhaT.innerHTML = `<b>Trocar a tampa</b> <span>(marque as cores do copo acima e clique na tampa)</span><small>Tampas das shakeiras</small><div>${botoes(DE_LINHA)}</div><small>Só tampa</small><div>${botoes(SO_TAMPA)}</div>`;
  (card.querySelector(".lista") || card).insertAdjacentElement("afterend", linhaT);
  linhaT.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const st = G.est.prods.shakeira600n, sel = BASE.cores.filter(c => st.cores.has(c.id));
    if (!sel.length) { G.status("Marque as cores do copo na Nova Shakeira 600 ml antes de trocar a tampa."); return; }
    const novas = sel.map(c => ({ cup: c.corpo, lid: b.dataset.h, cap: "=" }));
    for (const n of novas) if (!combos.some(c => c.cup === n.cup && c.lid === n.lid)) combos.push(n);
    b.disabled = true; G.status("Montando as cores com a tampa " + nomeCor(b.dataset.h) + "…");
    try {
      await colocar(combos);
      st.ativo = false; G.sincronizarProduto("shakeira600n"); G.agendar();
      G.status(`Pronto: ${novas.length} cor${novas.length > 1 ? "es" : ""} com tampa ${nomeCor(b.dataset.h)} entraram em "Shakeira 600 ml · pedido único". Para outras combinações, use o botão de montar cor.`);
    } catch (err) { G.status("Não consegui montar: " + err.message); }
    b.disabled = false;
  });

  /* salvar e reabrir: o pedido salvo (Pedidos salvos e o PDF) guarda as combinações e os ajustes desse produto */
  G.extrasRegistro = () => {
    const st = G.est.prods[CHAVE]; if (!st || !G.CAT[CHAVE] || !colocadas.length) return {};
    return { shkUnico: { combos: colocadas, st: { ...st, cores: [...st.cores], ink: { ...st.ink }, aj: st.aj.map(a => ({ ...a })), marm: { ...(st.marm || {}) }, extra: (st.extra || []).map(e => ({ ...e })) } } };
  };
  G.aplicarExtras = async p => {
    const s = p && p.shkUnico;
    if (!s || !s.combos || !s.combos.length) { if (G.CAT[CHAVE]) G.remover(CHAVE); colocadas = []; return; }
    await colocar(s.combos);
    combos.length = 0; s.combos.forEach(c => combos.push({ ...c }));
    const st = G.est.prods[CHAVE];
    if (st && s.st) { Object.assign(st, s.st, { cores: new Set(s.st.cores), ink: { ...s.st.ink }, aj: s.st.aj.map(a => ({ ...a })), marm: { ...(s.st.marm || {}) }, extra: (s.st.extra || []).map(e => ({ ...e })) }); G.sincronizarProduto(CHAVE); }
  };
})();
