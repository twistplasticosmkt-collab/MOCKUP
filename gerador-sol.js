/* gerador-sol.js — liga o gerador às solicitações da pasta Clientes.
   index.html?sol=SOL-0007            marketing: carrega cliente, logos, garrafas e cores da solicitação;
                                      ao baixar o PDF, abre direto na pasta do cliente e registra o caminho na solicitação.
   index.html?sol=SOL-0007&vendedor=1 vendedor: abre o último layout dessa solicitação e só deixa TIRAR garrafas e cores;
                                      salva o PDF novo na mesma pasta do cliente. */
(function () {
  const G = window.TwistGerador, P = window.TwistPasta, A = window.TwistAcesso;
  const Q = new URLSearchParams(location.search), num = Q.get("sol");
  if (!G || !P || !A) return;
  if (!num && !A.ehMkt()) return;                  // sem solicitação: só o marketing usa (achar a pasta do cliente ao salvar)
  const vend = Q.get("vendedor") === "1" && A.ehVend();
  const esc = A.esc, eu = (A.perfil() || {}).nome || "Marketing";
  let rec = null, dirCliente = null;
  const USO = { verso: "logo 1 na frente, logo 2 atrás", versoes: "versões (cliente escolhe uma)", juntas: "as duas juntas na frente" };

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
  body.modoVendedor .prod label:has(.aba){display:none!important}`;
  document.head.appendChild(css);

  const aside = document.querySelector("aside");
  const ban = document.createElement("div"); ban.className = "solBan"; ban.id = "solBan";
  if (num) aside.insertBefore(ban, aside.firstChild);
  if (vend) { G.modoVendedor = true; document.body.classList.add("modoVendedor"); }

  /* ---------- pasta do cliente: o gerador acha (ou cria) e o PDF já abre nela ---------- */
  const cliIn = document.getElementById("cliente");
  const linha = document.createElement("div"); linha.className = "pastaCli"; linha.id = "pastaCli";
  if (!vend) cliIn.insertAdjacentElement("afterend", linha);
  let tAtual = null, ver = 0;
  async function atualizarPasta() {
    if (vend) return;
    const nome = cliIn.value.trim(), v = ++ver, e = await P.estado();
    if (e !== "ok") {
      dirCliente = null;
      linha.innerHTML = e === "sem-suporte" ? "" : `📁 Para o PDF ir direto na pasta do cliente: <button type="button" class="lk">${e === "liberar" ? "liberar as pastas" : "escolher as pastas"}</button>`;
      const b = linha.querySelector("button"); if (b) b.onclick = async () => { if (await P.preparar()) atualizarPasta(); };
      return;
    }
    if (!nome) { dirCliente = null; linha.innerHTML = '<span class="mut">📁 Digite o cliente: o PDF vai abrir na pasta dele.</span>'; return; }
    linha.innerHTML = '<span class="mut">📁 procurando a pasta…</span>';
    let d = null; try { d = await P.acharCliente(nome, rec && rec.pastaCliente); } catch (err) {}
    if (v !== ver) return;                           // digitou de novo enquanto procurava
    dirCliente = d;
    if (d) { const cam = await P.caminho(d); linha.innerHTML = `📁 Salva em <b>${esc(P.nome())} / ${esc((cam || [d.name]).join(" / "))}</b>`; return; }
    linha.innerHTML = `📁 Não achei a pasta de <b>${esc(nome)}</b>. <button type="button" class="lk">Criar pasta "${esc(nome)}"</button> ou entre na pasta certa ao salvar (o sistema lembra).`;
    linha.querySelector("button").onclick = async () => {
      try { dirCliente = await P.criarCliente(nome); atualizarPasta(); } catch (err) { alert("Não consegui criar a pasta: " + err.message); }
    };
  }
  cliIn.addEventListener("input", () => { clearTimeout(tAtual); tAtual = setTimeout(atualizarPasta, 500); });
  const cssP = document.createElement("style");
  cssP.textContent = `.pastaCli{font-size:12.5px;margin:-2px 0 8px;line-height:1.5;color:#3b3f4a}.pastaCli .lk{border:0;background:none;padding:0;color:#c8102e;font:700 12.5px Archivo,system-ui,sans-serif;text-decoration:underline;cursor:pointer}`;
  document.head.appendChild(cssP);

  function inicio() {
    ban.innerHTML = `<h3>${vend ? "Ajustar o layout" : "Solicitação"} ${esc(num)}</h3>
      <div>${vend ? "O navegador precisa liberar as pastas do servidor para abrir o layout." : "Clique para carregar a solicitação (logos, garrafas e cores)."}</div>
      <button class="btn2" id="solCarregar">${vend ? "Abrir o layout" : "Carregar a solicitação"}</button>`;
    ban.querySelector("#solCarregar").onclick = carregar;
  }
  async function carregar() {
    try {
      if (!(await P.preparar())) { G.status("As pastas não foram liberadas (Clientes e a do sistema)."); return; }
      rec = await P.ler(num);
      if (!rec) { ban.innerHTML = `<h3>${esc(num)}</h3>Não achei essa solicitação na pasta ${esc(P.nome())}.`; return; }
      dirCliente = await P.acharCliente(rec.cliente, rec.pastaCliente);
      vend ? await abrirVendedor() : await abrirMarketing();
      if (!vend) await atualizarPasta();
    } catch (e) { G.status("Não consegui abrir a solicitação: " + e.message); }
  }

  /* ---------- marketing ---------- */
  async function abrirMarketing() {
    G.status("Carregando a solicitação…");
    // alterar layout antigo: se o PDF antigo foi feito neste gerador, abre ele inteiro (logo, garrafas, ajustes)
    rec.abriuAntigo = false;
    if (rec.tipo === "alteracao") {
      const k = (rec.anexos || []).findIndex(A => A.tipo === "layout antigo" && /\.pdf$/i.test(A.nome));
      if (k >= 0) { try { const p = await G.lerPedidoDoPdf(await P.anexo(rec, k)); if (p) { await G.aplicarPedido(p); rec.abriuAntigo = true; } } catch (e) {} }
    }
    if (rec.abriuAntigo) { if (rec.status === "Nova") { rec.status = "Em arte"; rec.responsavel = rec.responsavel || eu; P.historico(rec, eu, "Layout antigo aberto no gerador"); await P.salvar(rec); } desenharMarketing(); G.status(`Layout antigo da ${num} aberto no gerador. Faça a alteração pedida e baixe o PDF.`); return; }
    const cli = document.getElementById("cliente"); cli.value = rec.cliente || ""; G.autoTitulo();
    const ls = rec.logos || [];
    for (let i = 0; i < Math.min(5, ls.length); i++) {          // logos 1 a 5 (da 3ª em diante são variações)
      try { const f = await P.logo(rec, i); if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|svg)$/i.test(f.name)) await G.receber(f, [0, 1, 3, 4, 5][i]); } catch (e) {}
    }
    // como usar as logos (quando o vendedor mandou mais de uma)
    const uso = { verso: "verso", versoes: "opcoes", juntas: "frente" }[rec.usoLogos];
    const m2 = document.getElementById("modo2"); if (uso && m2) { m2.value = uso; m2.dispatchEvent(new Event("input", { bubbles: true })); m2.dispatchEvent(new Event("change", { bubbles: true })); G.atualizarSegs && G.atualizarSegs(); }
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
      <div>Vendedor: <b>${esc(rec.vendedor)}</b> · ${esc(rec.linha)} · ${esc(rec.padrao)} · ${esc(rec.impressao)}${rec.usoLogos ? " · logos: " + esc(USO[rec.usoLogos] || rec.usoLogos) : ""}</div>
      <ul>${its.map(i => `<li><b>${esc(i.nome)}</b>: ${esc((i.cores || []).join(", "))}</li>`).join("")}</ul>
      ${rec.obs ? `<div class="obs">📝 ${esc(rec.obs)}</div>` : ""}
      ${ultimaAlteracao()}
      ${rec.tipo === "alteracao" ? `<div class="obs" style="border-color:#c8102e">♻️ <b>Alterar layout antigo</b>${rec.abriuAntigo ? " — aberto aqui com tudo (feito neste gerador)." : " — o PDF antigo não é deste gerador: monte pelo anexo."}</div>` : ""}
      ${(rec.anexos || []).length ? `<div style="margin-top:6px">Anexos: ${rec.anexos.map((A, i) => `<a href="#" data-a="${i}">📎 ${esc(A.nome)}</a>${A.tipo ? ` <span style="color:#7a7f8c">(${esc(A.tipo)})</span>` : ""}`).join(" · ")}</div>` : ""}
      <div style="margin-top:6px">Logos: ${ls.map((l, i) => `<a href="#" data-l="${i}">${i < 5 ? `logo ${i + 1}` : esc(l.nome)}</a>`).join(" · ") || "—"}${ls.length > 5 ? ' <span style="color:#7a5">(as 5 primeiras já estão no gerador)</span>' : ""}</div>
      <div style="margin-top:6px">Pasta do cliente: ${dirCliente ? `<b>${esc(P.nome())}/${esc(dirCliente.name)}</b>` : `<b style="color:#a15c00">não achei pelo nome</b> — na janela de salvar, entre na pasta do cliente (o sistema lembra nas próximas). Cliente novo: crie a pasta ali com "Nova pasta"`}</div>
      ${/clean/i.test(rec.linha || "") ? '<div class="obs">Linha Clean: faça a arte em <a href="clean.html">Linha Clean</a>.</div>' : ""}`;
    ban.querySelectorAll("[data-l]").forEach(a => a.onclick = async e => { e.preventDefault(); abrirArquivo(await P.logo(rec, +a.dataset.l)); });
    ban.querySelectorAll("[data-a]").forEach(a => a.onclick = async e => { e.preventDefault(); abrirArquivo(await P.anexo(rec, +a.dataset.a)); });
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
    // o vendedor pode tirar ou acrescentar garrafas e cores (logo, tamanho e texto ficam com o marketing)
    for (const [chave, st] of Object.entries(G.est.prods)) document.querySelector(`.prod[data-chave="${chave}"]`)?.classList.toggle("sel", !!st.ativo);
    ban.innerHTML = `<h3>Ajustar o layout · ${esc(rec.cliente)}</h3>
      <div>Ajuste as garrafas e as cores: <b>marque</b> outra garrafa para acrescentar no layout, <b>desmarque</b> a que o cliente não quer, e clique nas cores para ligar ou apagar. A logo entra sozinha nas garrafas novas. Depois clique em <b>Baixar PDF</b>: ele salva na pasta do cliente com "ajuste" no nome.</div>
      <div style="margin-top:6px">Quer mudar outra coisa (logo, tamanho, texto)? <a href="solicitacao.html#pedidos">Peça a alteração ao marketing</a>.</div>`;
    G.status("Layout aberto. Ajuste as garrafas e as cores e baixe o PDF.");
  }

  /* ---------- salvar: abre na pasta do cliente e registra o caminho ---------- */
  G.opcoesSalvar = opc => {
    const o = {};
    if (dirCliente) { o.startIn = dirCliente; delete opc.id; }       // com id o navegador volta para a última pasta usada
    if (vend && rec) o.suggestedName = G.nomePdf().replace(/\.pdf$/i, "") + " - ajuste " + new Date().toLocaleDateString("pt-BR").replace(/\//g, "-") + ".pdf";
    return o;
  };
  /* histórico de layouts: todo PDF baixado vira um registro na pasta do sistema (painel: quantos layouts, garrafas e cores) */
  async function registrarLayout(destino) {
    try {
      if ((await P.estado()) !== "ok") return;
      const itens = [];
      for (const [k, st] of Object.entries(G.est.prods)) {
        const prod = G.CAT[k]; if (!st.ativo || !prod) continue;
        const ids = new Set(st.cores); for (const v of Object.values(st.coresLogo || {})) v.forEach(i => ids.add(i));
        const cores = prod.cores.filter(c => ids.has(c.id)).map(c => c.n); if (!cores.length) continue;
        itens.push({ k, nome: prod.nome, cores, todas: cores.length === prod.cores.length });
      }
      if (!itens.length) return;
      let cam = null; try { if (destino) cam = await P.caminho(destino); } catch (e) {}
      await P.registrarLayout({ data: new Date().toISOString(), por: eu, cliente: cliIn.value.trim(), sol: rec ? num : "", vendedor: rec ? rec.vendedor || "" : "",
        itens, logos: G.est.logos.filter((l, i) => l && i !== 2).length, arquivo: cam ? cam[cam.length - 1] : (destino ? destino.name : G.nomePdf()), caminho: cam || null, ajusteVendedor: !!vend });
    } catch (e) {}
  }
  G.depoisSalvar = async destino => {
    registrarLayout(destino);
    if (!destino) return;
    const s = G.statusEl;
    if (!rec) {                                       // sem solicitação: só lembra a pasta desse cliente
      try {
        const cam = await P.caminho(destino), nome = cliIn.value.trim();
        if (cam && cam.length > 1 && nome) { await P.lembrarCliente(nome, cam.slice(0, -1)); s.textContent += ` · em ${P.nome()} / ${cam.join(" / ")}`; atualizarPasta(); }
      } catch (e) {}
      return;
    }
    try {
      const cam = await P.caminho(destino);
      if (!cam) { s.textContent += ` · ATENÇÃO: salvo fora da pasta ${P.nome()}, o vendedor não vai achar este PDF pelo sistema.`; return; }
      rec = (await P.ler(num)) || rec;                    // relê: alguém pode ter mudado o status
      (rec.layouts = rec.layouts || []).push({ caminho: cam, nome: cam[cam.length - 1], quando: new Date().toISOString(), por: eu, vendedor: !!vend });
      rec.pastaCliente = cam.slice(0, -1);
      if (rec.pastaCliente.length) await P.lembrarCliente(rec.cliente, rec.pastaCliente);   // próximas solicitações desse cliente já abrem aqui
      if (vend) P.historico(rec, eu, "Vendedor ajustou garrafas/cores: " + cam.join("/"));
      else { rec.status = "Layout pronto"; P.historico(rec, eu, "Layout salvo: " + cam.join("/")); }
      await P.salvar(rec);
      dirCliente = await P.acharCliente(rec.cliente, rec.pastaCliente);
      s.textContent += ` · registrado na ${num} (${cam.join(" / ")})${vend ? "" : " — o vendedor já vê em Meus pedidos"}`;
      if (!vend) desenharMarketing();
    } catch (e) { s.textContent += " · não consegui registrar na solicitação: " + e.message; }
  };

  if (num) {
    inicio();
    // se as pastas já estão liberadas (mesma sessão do navegador), carrega sozinho
    P.estado().then(e => { if (e === "ok") carregar(); else atualizarPasta(); });
  } else atualizarPasta();
  // o cliente pode chegar por outros caminhos (abrir PDF, pedido salvo, Logo AI)
  let ultimoNome = cliIn.value;
  setInterval(() => { if (cliIn.value !== ultimoNome) { ultimoNome = cliIn.value; atualizarPasta(); } }, 1500);
})();
