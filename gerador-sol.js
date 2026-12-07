/* gerador-sol.js — liga o gerador às solicitações da pasta Clientes.
   index.html?sol=SOL-0007            marketing: carrega cliente, logos, garrafas e cores da solicitação;
                                      ao baixar o PDF, abre direto na pasta do cliente e registra o caminho na solicitação.
   index.html?sol=SOL-0007&vendedor=1 vendedor: abre o último layout dessa solicitação e só deixa TIRAR garrafas e cores;
                                      salva o PDF novo na mesma pasta do cliente. */
(function () {
  const G = window.TwistGerador, P = window.TwistPasta, A = window.TwistAcesso;
  const Q = new URLSearchParams(location.search), num = Q.get("sol");
  if (!G || !P || !A || !num) return;
  const vend = Q.get("vendedor") === "1" && A.ehVend();
  const esc = A.esc, eu = (A.perfil() || {}).nome || "Marketing";
  let rec = null, dirCliente = null;

  const css = document.createElement("style");
  css.textContent = `
  .solBan{background:#fff5f6;border:1px solid #f1b5bf;border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:13.5px;line-height:1.5;color:#3a1d22}
  .solBan h3{margin:0 0 4px;font-size:15px;color:#c8102e}
  .solBan .btn2{display:inline-block;margin-top:8px;border:0;border-radius:10px;background:#c8102e;color:#fff;font:700 14px Archivo,system-ui,sans-serif;padding:10px 14px;cursor:pointer}
  .solBan .btn2.sec{background:#fff;color:#c8102e;border:1px solid #c8102e}
  .solBan ul{margin:4px 0 0;padding-left:18px}.solBan a{color:#c8102e;font-weight:600}
  .solBan .obs{background:#fff;border-radius:8px;padding:6px 8px;margin-top:6px;border:1px dashed #f1b5bf}
  body.modoVendedor aside .bloco:not(:has(#produtos)){display:none}
  body.modoVendedor .prod .opts,body.modoVendedor .prod .tab,body.modoVendedor .prod>.cores>.mut,body.modoVendedor .prod .medidas,
  body.modoVendedor .prod .mini,body.modoVendedor .prod .extras,body.modoVendedor .prod .ink,body.modoVendedor .prod .maisc,
  body.modoVendedor .prod label:has(.aba),body.modoVendedor .prod.twFora,body.modoVendedor .chip.twFora{display:none!important}`;
  document.head.appendChild(css);

  const aside = document.querySelector("aside");
  const ban = document.createElement("div"); ban.className = "solBan"; ban.id = "solBan";
  aside.insertBefore(ban, aside.firstChild);
  if (vend) { G.modoVendedor = true; document.body.classList.add("modoVendedor"); }

  function inicio() {
    ban.innerHTML = `<h3>${vend ? "Ajustar o layout" : "Solicitação"} ${esc(num)}</h3>
      <div>${vend ? "O navegador precisa liberar a pasta Clientes para abrir o layout." : "Clique para carregar a solicitação (logos, garrafas e cores)."}</div>
      <button class="btn2" id="solCarregar">${vend ? "Abrir o layout" : "Carregar a solicitação"}</button>`;
    ban.querySelector("#solCarregar").onclick = carregar;
  }
  async function carregar() {
    try {
      let r = await P.raiz(true);
      if (!r) { if ((await P.estado()) === "nao-escolhida") { await P.escolher(); r = await P.raiz(true); } }
      if (!r) { G.status("A pasta Clientes não foi liberada."); return; }
      rec = await P.ler(num);
      if (!rec) { ban.innerHTML = `<h3>${esc(num)}</h3>Não achei essa solicitação na pasta ${esc(P.nome())}.`; return; }
      dirCliente = await P.acharCliente(rec.cliente, rec.pastaCliente);
      vend ? await abrirVendedor() : await abrirMarketing();
    } catch (e) { G.status("Não consegui abrir a solicitação: " + e.message); }
  }

  /* ---------- marketing ---------- */
  async function abrirMarketing() {
    G.status("Carregando a solicitação…");
    const cli = document.getElementById("cliente"); cli.value = rec.cliente || ""; G.autoTitulo();
    const ls = rec.logos || [];
    for (let i = 0; i < Math.min(2, ls.length); i++) {
      try { const f = await P.logo(rec, i); if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|svg)$/i.test(f.name)) await G.receber(f, i); } catch (e) {}
    }
    // garrafas e cores: só os produtos da Linha Fitness existem no gerador
    if (/fitness/i.test(rec.linha || "")) {
      for (const [chave, st] of Object.entries(G.est.prods)) {
        const prod = G.CAT[chave], it = (rec.itens || []).find(x => x.k === chave); if (!prod) continue;
        st.ativo = !!it;
        if (it) { const ids = prod.cores.filter(c => it.cores.includes(c.n)).map(c => c.id); if (ids.length) st.cores = new Set(ids); }
        G.sincronizarProduto(chave);
        if (it) document.querySelector(`.prod[data-chave="${chave}"]`)?.classList.add("sel");
      }
    }
    G.visibilidade(); G.agendar();
    if (rec.status === "Nova") { rec.status = "Em arte"; rec.responsavel = rec.responsavel || eu; P.historico(rec, eu, "Aberta no gerador"); await P.salvar(rec); }
    desenharMarketing();
    G.status(`Solicitação ${num} carregada. Confira e clique em Baixar PDF: ele abre na pasta do cliente.`);
  }
  function desenharMarketing() {
    const ls = rec.logos || [], its = rec.itens || [];
    ban.innerHTML = `<h3>Solicitação ${esc(num)} · ${esc(rec.cliente)}</h3>
      <div>Vendedor: <b>${esc(rec.vendedor)}</b> · ${esc(rec.linha)} · ${esc(rec.padrao)} · ${esc(rec.impressao)}</div>
      <ul>${its.map(i => `<li><b>${esc(i.nome)}</b>: ${esc((i.cores || []).join(", "))}</li>`).join("")}</ul>
      ${rec.obs ? `<div class="obs">📝 ${esc(rec.obs)}</div>` : ""}
      ${ultimaAlteracao()}
      <div style="margin-top:6px">Logos: ${ls.map((l, i) => `<a href="#" data-l="${i}">${i < 2 ? `logo ${i + 1}` : esc(l.nome)}</a>`).join(" · ") || "—"}${ls.length > 2 ? ' <span style="color:#7a5">(as 2 primeiras já estão no gerador)</span>' : ""}</div>
      <div style="margin-top:6px">Pasta do cliente: ${dirCliente ? `<b>${esc(P.nome())}/${esc(dirCliente.name)}</b>` : `<b style="color:#a15c00">não achei pelo nome</b> — na janela de salvar, entre na pasta do cliente (o sistema lembra nas próximas). Cliente novo: crie a pasta ali com "Nova pasta"`}</div>
      ${/clean/i.test(rec.linha || "") ? '<div class="obs">Linha Clean: faça a arte em <a href="clean.html">Linha Clean</a>.</div>' : ""}`;
    ban.querySelectorAll("[data-l]").forEach(a => a.onclick = async e => { e.preventDefault(); abrirArquivo(await P.logo(rec, +a.dataset.l)); });
  }
  function ultimaAlteracao() {
    const h = (rec.historico || []).filter(x => /^Alteração pedida/.test(x.texto)).pop();
    return h && rec.status === "Alteração pedida" ? `<div class="obs" style="border-color:#c8102e">✏️ <b>Alteração pedida por ${esc(h.quem)}:</b> ${esc(h.texto.replace(/^Alteração pedida:\s*/, ""))}</div>` : "";
  }
  const abrirArquivo = f => { const u = URL.createObjectURL(f); window.open(u, "_blank"); setTimeout(() => URL.revokeObjectURL(u), 60000); };

  /* ---------- vendedor: tirar garrafas e cores ---------- */
  async function abrirVendedor() {
    const L = (rec.layouts || []).slice().pop();
    if (!L) { ban.innerHTML = `<h3>${esc(num)}</h3>Essa solicitação ainda não tem layout pronto.`; return; }
    if (rec.vendedor && P.norm(rec.vendedor) !== P.norm(eu)) { ban.innerHTML = `<h3>${esc(num)}</h3>Essa solicitação é de ${esc(rec.vendedor)}.`; return; }
    G.status("Abrindo o layout…");
    const p = await G.lerPedidoDoPdf(await P.arquivo(L.caminho));
    if (!p) { ban.innerHTML = `<h3>${esc(num)}</h3>Esse PDF não tem os dados do gerador dentro. Peça a alteração ao marketing.`; return; }
    await G.aplicarPedido(p);
    // só deixa à vista o que já está no layout: o vendedor tira, não acrescenta
    for (const [chave, st] of Object.entries(G.est.prods)) {
      const d = document.querySelector(`.prod[data-chave="${chave}"]`); if (!d) continue;
      d.classList.toggle("twFora", !st.ativo);
      d.querySelectorAll(".lista .chip").forEach(ch => ch.classList.toggle("twFora", !st.cores.has(+ch.dataset.id)));
    }
    ban.innerHTML = `<h3>Ajustar o layout · ${esc(rec.cliente)}</h3>
      <div>Desmarque as garrafas ou clique nas cores que o cliente <b>não</b> quer mais (a cor fica apagada). Depois clique em <b>Baixar PDF</b>: ele salva na pasta do cliente com "ajuste" no nome.</div>
      <div style="margin-top:6px">Quer mudar outra coisa (logo, tamanho, texto)? <a href="solicitacao.html#pedidos">Peça a alteração ao marketing</a>.</div>`;
    G.status("Layout aberto. Tire o que o cliente não quer e baixe o PDF.");
  }

  /* ---------- salvar: abre na pasta do cliente e registra o caminho ---------- */
  G.opcoesSalvar = opc => {
    if (!rec) return {};
    const o = {};
    if (dirCliente) { o.startIn = dirCliente; delete opc.id; }       // com id o navegador volta para a última pasta usada
    if (vend) o.suggestedName = G.nomePdf().replace(/\.pdf$/i, "") + " - ajuste " + new Date().toLocaleDateString("pt-BR").replace(/\//g, "-") + ".pdf";
    return o;
  };
  G.depoisSalvar = async destino => {
    if (!rec || !destino) return;
    const s = G.statusEl;
    try {
      const cam = await P.caminho(destino);
      if (!cam) { s.textContent += ` · ATENÇÃO: salvo fora da pasta ${P.nome()}, o vendedor não vai achar este PDF pelo sistema.`; return; }
      rec = (await P.ler(num)) || rec;                    // relê: alguém pode ter mudado o status
      (rec.layouts = rec.layouts || []).push({ caminho: cam, nome: cam[cam.length - 1], quando: new Date().toISOString(), por: eu, vendedor: !!vend });
      rec.pastaCliente = cam.slice(0, -1);
      if (rec.pastaCliente.length) await P.lembrarCliente(rec.cliente, rec.pastaCliente);   // próximas solicitações desse cliente já abrem aqui
      if (vend) P.historico(rec, eu, "Vendedor tirou garrafas/cores: " + cam.join("/"));
      else { rec.status = "Layout pronto"; P.historico(rec, eu, "Layout salvo: " + cam.join("/")); }
      await P.salvar(rec);
      dirCliente = await P.acharCliente(rec.cliente, rec.pastaCliente);
      s.textContent += ` · registrado na ${num} (${cam.join(" / ")})${vend ? "" : " — o vendedor já vê em Meus pedidos"}`;
      if (!vend) desenharMarketing();
    } catch (e) { s.textContent += " · não consegui registrar na solicitação: " + e.message; }
  };

  inicio();
  // se a pasta já está liberada (mesma sessão do navegador), carrega sozinho
  P.estado().then(e => { if (e === "ok") carregar(); });
})();
