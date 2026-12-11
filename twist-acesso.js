/* twist-acesso.js — perfil (marketing / vendedor), menu de cada perfil e a pasta "Clientes" do servidor.
   Sem senha: o perfil fica guardado neste navegador. Tudo das solicitações fica dentro da pasta Clientes:
     Clientes/
       _Sistema Twist/config.json            lista de vendedores
       _Sistema Twist/solicitacoes/SOL-0001.json
       _Sistema Twist/solicitacoes/logos/SOL-0001-1-logo.png
       <Pasta do cliente>/<layout>.pdf        o marketing salva o PDF aqui e o sistema guarda o caminho
   Carregar antes do tutorial.js em todas as páginas. */
(function () {
  const PAG = (location.pathname.split("/").pop() || "index.html").toLowerCase() || "index.html";
  const Q = new URLSearchParams(location.search);
  const SIS = "_Sistema Twist";
  const ler = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------- perfil ---------------- */
  const perfil = () => { try { return JSON.parse(ler("twistPerfil") || "null"); } catch (e) { return null; } };
  const ehMkt = () => (perfil() || {}).tipo === "mkt";
  const ehVend = () => (perfil() || {}).tipo === "vend";

  /* ---------------- pasta Clientes (File System Access API: Chrome / Edge) ---------------- */
  function bd() {
    return new Promise((ok, no) => {
      const r = indexedDB.open("twistAcesso", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("h");
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  }
  async function bdOp(modo, f) { const db = await bd(); return new Promise((ok, no) => { const t = db.transaction("h", modo), q = f(t.objectStore("h")); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); }
  const handles = {}, cacheSol = new Map(), cacheLay = new Map();
  async function handleGuardado(qual = "clientes") { if (handles[qual]) return handles[qual]; try { handles[qual] = await bdOp("readonly", s => s.get(qual)); } catch (e) { handles[qual] = null; } return handles[qual] || null; }

  const P = window.TwistPasta = {
    suportado: "showDirectoryPicker" in window,
    /* duas pastas: "clientes" (pastas dos clientes, onde vão os PDFs) e "sistema" (onde fica a _Sistema Twist).
       estado: "sem-suporte" | "nao-escolhida" | "sem-sistema" | "liberar" | "ok" */
    async estado() {
      if (!this.suportado) return "sem-suporte";
      const h = await handleGuardado("clientes"); if (!h) return "nao-escolhida";
      const hs = await handleGuardado("sistema"); if (!hs) return "sem-sistema";
      for (const x of [h, hs]) { try { if ((await x.queryPermission({ mode: "readwrite" })) !== "granted") return "liberar"; } catch (e) { return "liberar"; } }
      return "ok";
    },
    nome() { return ler("twistPastaNome"); },
    nomeSistema() { return ler("twistSisNome"); },
    async liberado(qual, pedir) {
      const h = await handleGuardado(qual); if (!h) return null;
      let p = "prompt"; try { p = await h.queryPermission({ mode: "readwrite" }); } catch (e) {}
      if (p !== "granted" && pedir) { try { p = await h.requestPermission({ mode: "readwrite" }); } catch (e) {} }
      return p === "granted" ? h : null;
    },
    /* handle da pasta Clientes; pedir=true só dentro de um clique (o navegador exige) */
    async raiz(pedir) { return this.liberado("clientes", pedir); },
    async escolher(qual = "clientes") {
      const h = await window.showDirectoryPicker({ id: qual === "sistema" ? "twistSistema" : "twistClientes", mode: "readwrite" });
      handles[qual] = h; guardar(qual === "sistema" ? "twistSisNome" : "twistPastaNome", h.name);
      try { await bdOp("readwrite", s => s.put(h, qual)); } catch (e) {}
      return h;
    },
    /* num clique: escolhe o que falta e libera as duas pastas. true = tudo pronto */
    async preparar() {
      if (!(await handleGuardado("clientes"))) { alert("Escolha a pasta Clientes (onde ficam as pastas dos clientes)."); await this.escolher("clientes"); }
      if (!(await handleGuardado("sistema"))) { alert("Agora escolha a pasta do sistema (onde fica a _Sistema Twist): W:\\MARKETING\\wilson"); await this.escolher("sistema"); }
      const a = await this.liberado("clientes", true), b = await this.liberado("sistema", true);
      return !!(a && b);
    },
    /* a _Sistema Twist: aceita escolher a própria pasta ou a pasta onde ela está */
    async sistema(criar = true) {
      const r = await this.liberado("sistema"); if (!r) throw new Error("A pasta do sistema não está liberada.");
      return r.name === SIS ? r : r.getDirectoryHandle(SIS, { create: criar });
    },
    async dirSol() { return (await this.sistema()).getDirectoryHandle("solicitacoes", { create: true }); },
    /* _Sistema Twist que ficou dentro de Clientes (versão antiga, ou computador que escolheu a pasta errada) */
    async antiga() {
      const r = await this.raiz(); if (!r) return null;
      let a; try { a = await r.getDirectoryHandle(SIS); } catch (e) { return null; }
      const atual = await this.sistema(); if (await a.isSameEntry(atual)) return null;
      let sol; try { sol = await a.getDirectoryHandle("solicitacoes"); } catch (e) { sol = null; }
      const feitas = new Set((await this.lerJson(a, "_trazidas.json", { itens: [] })).itens);   // o que já foi trazido antes
      let n = 0; if (sol) for await (const k of sol.keys()) if (/^SOL-\d+\.json$/i.test(k) && !feitas.has("sol/" + k)) n++;
      let lay = 0; try { for await (const [m, h] of (await a.getDirectoryHandle("layouts")).entries()) if (h.kind === "directory") for await (const k of h.keys()) if (!feitas.has(`lay/${m}/${k}`)) lay++; } catch (e) {}
      return n || lay ? { dir: a, sol, n, lay } : null;
    },
    /* traz tudo da pasta antiga para a pasta do sistema (sem apagar nada lá) */
    async migrarAntiga() {
      const ant = await this.antiga(); if (!ant) return { sol: 0, lay: 0 };
      const copiar = async (de, para) => { for await (const [n, h] of de.entries()) { if (h.kind === "file") { try { await para.getFileHandle(n); } catch (e) { await this.gravar(para, n, await h.getFile()); } } else await copiar(h, await para.getDirectoryHandle(n, { create: true })); } };
      const destSol = await this.dirSol(); let qSol = 0;
      const marca = await this.lerJson(ant.dir, "_trazidas.json", { itens: [] }), feitas = new Set(marca.itens);
      if (ant.sol) {
        for await (const [n, h] of ant.sol.entries()) {
          if (h.kind !== "file" || !/^SOL-\d+\.json$/i.test(n) || feitas.has("sol/" + n)) continue;
          feitas.add("sol/" + n);
          const rec = JSON.parse(await (await h.getFile()).text());
          const ja = await this.lerJson(destSol, n, null);
          if (ja && ja.data === rec.data && ja.cliente === rec.cliente) continue;      // já trazida antes
          if (ja) {                                                                    // número já usado aqui: ganha um número novo
            let max = 0; for await (const k of destSol.keys()) { const m = /^SOL-(\d+)\.json$/i.exec(k); if (m) max = Math.max(max, +m[1]); }
            this.historico(rec, "Sistema", `Trazida da pasta antiga (era ${rec.numero})`);
            rec.numero = "SOL-" + String(max + 1).padStart(4, "0");
          }
          await this.gravarJson(destSol, rec.numero + ".json", rec); qSol++;
        }
        for (const sub of ["logos", "anexos"]) { try { await copiar(await ant.sol.getDirectoryHandle(sub), await destSol.getDirectoryHandle(sub, { create: true })); } catch (e) {} }
      }
      try {
        const dl = await ant.dir.getDirectoryHandle("layouts");
        await copiar(dl, await (await this.sistema()).getDirectoryHandle("layouts", { create: true }));
        for await (const [m, h] of dl.entries()) if (h.kind === "directory") for await (const k of h.keys()) feitas.add(`lay/${m}/${k}`);
      } catch (e) {}
      await this.gravarJson(ant.dir, "_trazidas.json", { itens: [...feitas] });
      try {                                                                            // junta a lista de vendedores e as pastas lembradas
        const c0 = await this.lerJson(ant.dir, "config.json", null);
        if (c0) { const c = await this.config(); c.vendedores = [...new Set([...(c.vendedores || []), ...(c0.vendedores || [])])]; c.clientes = Object.assign({}, c0.clientes || {}, c.clientes || {}); await this.salvarConfig(c); }
      } catch (e) {}
      cacheSol.clear(); cacheLay.clear();
      return { sol: qSol, lay: ant.lay };
    },
    async lerJson(dir, nome, padrao) { try { return JSON.parse(await (await (await dir.getFileHandle(nome)).getFile()).text()); } catch (e) { return padrao; } },
    async gravar(dir, nome, dados) { const fh = await dir.getFileHandle(nome, { create: true }), w = await fh.createWritable(); await w.write(dados); await w.close(); return fh; },
    async gravarJson(dir, nome, obj) { return this.gravar(dir, nome, JSON.stringify(obj, null, 1)); },
    async config() { const c = await this.lerJson(await this.sistema(), "config.json", { vendedores: [] }); if (c.vendedores) guardar("twistVendCache", JSON.stringify(c.vendedores)); return c; },
    async salvarConfig(c) { await this.gravarJson(await this.sistema(), "config.json", c); guardar("twistVendCache", JSON.stringify(c.vendedores || [])); },
    vendedoresCache() { try { return JSON.parse(ler("twistVendCache") || "[]"); } catch (e) { return []; } },

    /* ----- solicitações ----- */
    async listar() {
      const d = await this.dirSol(), out = [];
      for await (const [n, h] of d.entries()) {
        if (h.kind !== "file" || !/^SOL-\d+\.json$/i.test(n)) continue;
        try {
          const f = await h.getFile(), c = cacheSol.get(n);           // só relê o que mudou (a pasta é de rede)
          if (c && c.lm === f.lastModified && c.tam === f.size) out.push(c.rec);
          else { const rec = JSON.parse(await f.text()); cacheSol.set(n, { lm: f.lastModified, tam: f.size, rec }); out.push(rec); }
        } catch (e) {}
      }
      return out.sort((a, b) => (a.data < b.data ? 1 : -1));
    },
    async ler(numero) { return this.lerJson(await this.dirSol(), numero + ".json", null); },
    async salvar(rec) { rec.atualizado = new Date().toISOString(); await this.gravarJson(await this.dirSol(), rec.numero + ".json", rec); return rec; },
    async nova(rec, logos) {
      const d = await this.dirSol();
      let max = 0;
      for await (const n of d.keys()) { const m = /^SOL-(\d+)\.json$/i.exec(n); if (m) max = Math.max(max, +m[1]); }
      let num;
      for (let t = 1; t < 50; t++) {                       // outro vendedor pode ter enviado no mesmo instante
        num = "SOL-" + String(max + t).padStart(4, "0");
        try { await d.getFileHandle(num + ".json"); } catch (e) { break; }
      }
      const dl = await d.getDirectoryHandle("logos", { create: true });
      rec.numero = num; rec.logos = [];
      for (let i = 0; i < logos.length; i++) {
        const nomeLimpo = (logos[i].nome || "logo").replace(/[\\/:*?"<>|]/g, "-").slice(-60);
        const arq = `${num}-${i + 1}-${nomeLimpo}`;
        await this.gravar(dl, arq, logos[i].blob);
        rec.logos.push({ arquivo: arq, nome: logos[i].nome });
      }
      return this.salvar(rec);
    },
    async logo(rec, i) {
      const L = rec.logos[i], dl = await (await this.dirSol()).getDirectoryHandle("logos");
      const f = await (await dl.getFileHandle(L.arquivo)).getFile();
      return new File([f], L.nome || L.arquivo, { type: f.type });
    },
    /* ----- histórico de layouts feitos (um arquivo pequeno por PDF, numa pasta por mês) ----- */
    async registrarLayout(r) {
      const b = await (await this.sistema()).getDirectoryHandle("layouts", { create: true }), d = await b.getDirectoryHandle(r.data.slice(0, 7), { create: true });
      await this.gravarJson(d, `L-${r.data.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 6)}.json`, r);
    },
    async layouts(meses) {                                 // meses: lista "AAAA-MM" ou null = tudo
      const b = await (await this.sistema()).getDirectoryHandle("layouts", { create: true }), out = [];
      for await (const [m, h] of b.entries()) {
        if (h.kind !== "directory" || (meses && !meses.includes(m))) continue;
        for await (const [n, f] of h.entries()) {
          if (f.kind !== "file" || !n.endsWith(".json")) continue;
          const k = m + "/" + n, c = cacheLay.get(k);
          if (c) { out.push(c); continue; }
          try { const r = JSON.parse(await (await f.getFile()).text()); cacheLay.set(k, r); out.push(r); } catch (e) {}
        }
      }
      return out.sort((a, b) => (a.data < b.data ? 1 : -1));
    },
    /* anexos: layout antigo, logo nova de uma alteração… (pasta solicitacoes/anexos) */
    async anexar(rec, files, tipo, quem) {
      const d = await (await this.dirSol()).getDirectoryHandle("anexos", { create: true });
      rec.anexos = rec.anexos || [];
      for (const f of files) {
        const nomeLimpo = (f.name || "arquivo").replace(/[\\/:*?"<>|]/g, "-").slice(-60), arq = `${rec.numero}-${rec.anexos.length + 1}-${nomeLimpo}`;
        await this.gravar(d, arq, f);
        rec.anexos.push({ arquivo: arq, nome: f.name || arq, tipo, quando: new Date().toISOString(), por: quem || "" });
      }
      return rec;
    },
    async anexo(rec, i) {
      const A = rec.anexos[i], d = await (await this.dirSol()).getDirectoryHandle("anexos");
      const f = await (await d.getFileHandle(A.arquivo)).getFile();
      return new File([f], A.nome || A.arquivo, { type: f.type });
    },
    historico(rec, quem, texto) { (rec.historico = rec.historico || []).push({ quando: new Date().toISOString(), quem, texto }); },

    /* ----- pastas dos clientes ----- */
    norm: t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(),
    async acharCliente(nome, caminho) {
      const r = await this.raiz(); if (!r) return null;
      if (caminho && caminho.length) {                     // pasta já conhecida (de um layout anterior)
        try { let d = r; for (const p of caminho) d = await d.getDirectoryHandle(p); return d; } catch (e) {}
      }
      const alvo = this.norm(nome); if (!alvo) return null;
      // pasta que o marketing já usou para esse cliente (o sistema lembra)
      try {
        const c = await this.config(), cam = (c.clientes || {})[alvo];
        if (cam && cam.length) { let d = r; for (const p of cam) d = await d.getDirectoryHandle(p); return d; }
      } catch (e) {}
      // procura no 1º nível de Clientes e, se não achar, um nível abaixo (ex.: Clientes\\A\\Academia X)
      const casa = (n, k) => k === alvo ? 2 : (k.startsWith(alvo) || alvo.startsWith(k)) && Math.min(k.length, alvo.length) >= 4 ? 1 : 0;
      let parecido = null; const subs = [];
      for await (const [n, h] of r.entries()) {
        if (h.kind !== "directory" || n === SIS || n.startsWith(".")) continue;
        const c = casa(n, this.norm(n)); if (c === 2) return h; if (c === 1 && !parecido) parecido = h;
        subs.push(h);
      }
      if (parecido) return parecido;
      for (const d of subs.slice(0, 400)) {
        try { for await (const [n, h] of d.entries()) { if (h.kind === "directory" && casa(n, this.norm(n)) === 2) return h; } } catch (e) {}
      }
      return null;
    },
    /* guarda "nome do cliente -> pasta" no config.json para as próximas solicitações */
    async lembrarCliente(nome, pasta) {
      const k = this.norm(nome); if (!k || !pasta || !pasta.length) return;
      const c = await this.config(); c.clientes = c.clientes || {};
      if (JSON.stringify(c.clientes[k]) === JSON.stringify(pasta)) return;
      c.clientes[k] = pasta; await this.salvarConfig(c);
    },
    async criarCliente(nome) {
      const r = await this.raiz(); if (!r) throw new Error("A pasta Clientes não está liberada.");
      const limpo = String(nome).trim().replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ").replace(/[. ]+$/, "");
      if (!limpo) throw new Error("Nome do cliente vazio.");
      const d = await r.getDirectoryHandle(limpo, { create: true });
      await this.lembrarCliente(nome, [limpo]); return d;
    },
    async arquivo(caminho) {
      const r = await this.raiz(); if (!r) throw new Error("A pasta Clientes não está liberada.");
      let d = r; for (const p of caminho.slice(0, -1)) d = await d.getDirectoryHandle(p);
      return (await d.getFileHandle(caminho[caminho.length - 1])).getFile();
    },
    async caminho(handle) { const r = await this.raiz(); return r ? r.resolve(handle) : null; },

    /* caixinha de status da pasta, para as páginas que usam a pasta. aoLiberar roda com a pasta pronta */
    async barra(el, aoLiberar) {
      const e = await this.estado(), nome = this.nome(), ns = this.nomeSistema();
      const txt = {
        "sem-suporte": "Abra o sistema no <b>Google Chrome</b> ou no <b>Edge</b> para usar as pastas do servidor.",
        "nao-escolhida": "Escolha a pasta <b>Clientes</b> do servidor (só na primeira vez neste computador).",
        "sem-sistema": "Agora escolha a pasta do sistema: <b>W:\\MARKETING\\wilson</b> (onde fica a _Sistema Twist). Só na primeira vez.",
        "liberar": `Clique para liberar as pastas <b>${esc(nome || "Clientes")}</b> e <b>${esc(ns || "do sistema")}</b> (o navegador pede de novo depois que é fechado).`,
        "ok": `Pastas conectadas: clientes em <b>${esc(nome)}</b> · sistema em <b>${esc(ns)}</b>.`
      }[e];
      const btn = { "nao-escolhida": "Escolher a pasta Clientes", "sem-sistema": "Escolher a pasta do sistema", "liberar": "Liberar as pastas" }[e] || "";
      el.className = "twPasta " + (e === "ok" ? "ok" : "falta");
      el.innerHTML = `<span>📁 ${txt}</span>${btn ? `<button type="button" class="btn pri">${btn}</button>` : ""}${e === "ok" ? '<button type="button" class="btn" data-t="clientes">Trocar Clientes</button><button type="button" class="btn" data-t="sistema" style="margin-left:0">Trocar pasta do sistema</button>' : ""}`;
      el.querySelectorAll("button").forEach(b => b.onclick = async () => {
        try {
          if (b.dataset.t) await this.escolher(b.dataset.t);
          else if (e === "nao-escolhida") await this.escolher("clientes");
          else if (e === "sem-sistema") await this.escolher("sistema");
          else { await this.liberado("clientes", true); await this.liberado("sistema", true); }
          cacheSol.clear(); await this.barra(el, aoLiberar);
        } catch (err) { if (err && err.name !== "AbortError") alert("Não consegui abrir a pasta: " + err.message); }
      });
      if (e === "ok" && aoLiberar) aoLiberar();
      return e === "ok";
    }
  };

  /* ---------------- estilos ---------------- */
  const css = document.createElement("style");
  css.textContent = `
  .twPasta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-radius:12px;padding:10px 14px;font-size:14px;margin:12px max(2vw,14px) 0}
  .twPasta.falta{background:#fff7e6;border:1px solid #f3cf8a;color:#7a4b00}
  .twPasta.ok{background:#eef8f1;border:1px solid #bfe3cb;color:#1d5e35}
  .twPasta .btn{margin-left:auto}
  .twVeu{position:fixed;inset:0;z-index:10050;background:rgba(18,20,28,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Archivo,system-ui,sans-serif}
  .twCaixa{background:#fff;border-radius:18px;max-width:520px;width:100%;padding:24px;box-shadow:0 20px 60px #0006;color:#1b1d22}
  .twCaixa h3{margin:0 0 4px;font-size:21px}.twCaixa p{margin:0 0 16px;color:#5d6270;font-size:14px}
  .twOps{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .twOps button{border:2px solid #e2e4ea;border-radius:14px;background:#fff;padding:18px 12px;cursor:pointer;font:700 16px Archivo,system-ui,sans-serif;color:#1b1d22;text-align:center}
  .twOps button small{display:block;font-weight:400;font-size:12.5px;color:#6b7080;margin-top:4px}
  .twOps button:hover,.twOps button.on{border-color:#c8102e;background:#fff5f6}
  .twNome{margin-top:14px;display:none}.twNome.on{display:block}
  .twNome input{width:100%;font:16px Archivo,system-ui,sans-serif;min-height:46px;border-radius:10px;border:1px solid #d4d7de;padding:8px 12px}
  .twNome .twOk{margin-top:12px;width:100%;min-height:48px;border:0;border-radius:12px;background:#c8102e;color:#fff;font:700 16px Archivo,system-ui,sans-serif;cursor:pointer}
  .twNome .twOk:disabled{opacity:.5;cursor:default}
  .menu .twPerfil{margin-top:auto}
  .menu .twPerfil small{display:block;font-size:11px;opacity:.75;font-weight:500}
  .tw360{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px max(2vw,14px) 0;font-size:13px;color:var(--mute,#6b7080)}
  .tw360 a{border:1px solid var(--line,#ddd);border-radius:999px;padding:7px 14px;text-decoration:none;color:var(--ink,#222);font-weight:700;background:var(--panel,#fff)}
  .tw360 a.on{border-color:#c8102e;background:#c8102e;color:#fff}
  .twBadge{margin-left:auto;background:#ffd400;color:#5a1a00;border-radius:999px;min-width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font:800 12px Archivo,system-ui,sans-serif;font-style:normal;padding:0 6px}
  .menu .on .twBadge{background:#c8102e;color:#fff}
  .twAviso{position:fixed;right:18px;bottom:18px;z-index:10040;width:min(380px,calc(100vw - 36px));background:#fff;border-radius:16px;box-shadow:0 14px 44px #0004;border-top:5px solid #c8102e;padding:14px 16px;font:14px/1.45 Archivo,system-ui,sans-serif;color:#1b1d22;animation:twSobe .35s ease}
  @keyframes twSobe{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
  .twAviso h4{margin:0 24px 6px 0;font-size:16px;color:#c8102e}.twAviso ul{margin:0;padding-left:18px}.twAviso li span{color:#6b7080;font-size:12.5px}
  .twAviso .twX{position:absolute;top:8px;right:8px;border:0;background:none;font-size:16px;cursor:pointer;color:#888;width:30px;height:30px}
  .twAvAc{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .twAvAc a,.twAvAc button{border:1px solid #d4d7de;border-radius:10px;padding:8px 12px;background:#fff;font:600 13.5px Archivo,system-ui,sans-serif;cursor:pointer;color:#1b1d22;text-decoration:none}
  .twAvAc .twAvPri{background:#c8102e;border-color:#c8102e;color:#fff}
  body.modoVendedor #bHist,body.modoVendedor #bPdf,body.modoVendedor #bNovo,body.modoVendedor #rodPasta,body.modoVendedor #bSalvar,body.modoVendedor #bAddProd{display:none!important}`;
  document.head.appendChild(css);

  /* ---------------- escolher o perfil (sem senha) ---------------- */
  function escolherPerfil(fechavel) {
    const v = document.createElement("div"); v.className = "twVeu";
    const nomes = P.vendedoresCache();
    v.innerHTML = `<div class="twCaixa" role="dialog" aria-modal="true" aria-labelledby="twTit">
      <h3 id="twTit">Quem está usando este computador?</h3>
      <p>Fica guardado neste navegador. Dá para trocar depois em "Perfil" no menu.</p>
      <div class="twOps"><button type="button" data-t="mkt">Marketing<small>gerador, Produto 360°, Linha Clean, Logo AI e as solicitações</small></button>
      <button type="button" data-t="vend">Vendedor<small>pedir layout e ver os seus pedidos</small></button></div>
      <div class="twNome"><label style="font-size:13px;font-weight:600;color:#5d6270">Seu nome (igual ao da lista do marketing)
      <input list="twLista" id="twNomeV" autocomplete="off" placeholder="Ex.: João Silva"></label>
      <datalist id="twLista">${nomes.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <button type="button" class="twOk" disabled>Entrar como vendedor</button></div>
      ${fechavel ? '<p style="margin:14px 0 0;text-align:right"><a href="#" class="twFechar" style="color:#6b7080">cancelar</a></p>' : ""}</div>`;
    document.body.appendChild(v);
    const inp = v.querySelector("#twNomeV"), ok = v.querySelector(".twOk");
    // se a pasta já está liberada, puxa a lista de vendedores atualizada
    P.estado().then(e => { if (e === "ok") P.config().then(c => { v.querySelector("#twLista").innerHTML = (c.vendedores || []).map(n => `<option value="${esc(n)}">`).join(""); }).catch(() => {}); });
    v.querySelectorAll(".twOps button").forEach(b => b.onclick = () => {
      v.querySelectorAll(".twOps button").forEach(x => x.classList.toggle("on", x === b));
      if (b.dataset.t === "mkt") { guardar("twistPerfil", JSON.stringify({ tipo: "mkt", nome: "Marketing" })); depois("mkt"); }
      else { v.querySelector(".twNome").classList.add("on"); inp.focus(); }
    });
    inp.oninput = () => { ok.disabled = inp.value.trim().length < 2; };
    inp.onkeydown = e => { if (e.key === "Enter" && !ok.disabled) ok.click(); };
    ok.onclick = () => { guardar("twistPerfil", JSON.stringify({ tipo: "vend", nome: inp.value.trim().replace(/\s+/g, " ") })); depois("vend"); };
    const f = v.querySelector(".twFechar"); if (f) f.onclick = e => { e.preventDefault(); v.remove(); };
    function depois(t) {
      if (t === "vend" && !permitida("vend")) location.href = "solicitacao.html";
      else if (t === "mkt" && PAG === "solicitacao.html") location.href = "demandas.html";
      else location.reload();
    }
  }

  /* ---------------- o que cada perfil vê ---------------- */
  function permitida(t) {
    if (t === "mkt") return true;
    if (PAG === "solicitacao.html") return true;
    if (PAG === "index.html" && Q.get("vendedor") === "1" && Q.get("sol")) return true;   // só para tirar cores de um layout pronto
    return false;
  }
  const IC = {
    casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    giro: '<path d="M8 6h8l-1 15H9z"/><path d="M7 3h10v3H7z"/><path d="M3 13a9 4 0 0 0 18 0" stroke-dasharray="2 2"/>',
    clean: '<path d="M3 18h18"/><path d="M5 18l1-4h12l1 4"/><path d="M12 14V4"/>',
    ai: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    sol: '<path d="M4 4h16v12H7l-3 3z"/><path d="M8 9h8M8 12h5"/>',
    nova: '<path d="M12 5v14M5 12h14"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    eu: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
  };
  const ult360 = () => ler("twist360") === "portawhey.html" ? "portawhey.html" : "shakeira.html";
  function itensMenu() {
    if (ehVend()) return [
      ["solicitacao.html#nova", "Nova solicitação", IC.nova, h => PAG === "solicitacao.html" && h !== "#pedidos"],
      ["solicitacao.html#pedidos", "Meus pedidos", IC.lista, h => (PAG === "solicitacao.html" && h === "#pedidos") || PAG === "index.html"]
    ];
    return [
      ["index.html", "Gerador de Mockup", IC.casa, () => PAG === "index.html"],
      [ult360(), "Produto 360°", IC.giro, () => PAG === "shakeira.html" || PAG === "portawhey.html"],
      ["clean.html", "Linha Clean", IC.clean, () => PAG === "clean.html"],
      ["melhorar.html", "Twist Logo AI", IC.ai, () => PAG === "melhorar.html"],
      ["demandas.html", "Solicitações", IC.sol, () => PAG === "demandas.html" || PAG === "solicitacao.html"]
    ];
  }
  function montarMenu() {
    const nav = document.querySelector("nav.menu"); if (!nav) return;
    const tag = nav.querySelector("a") && !nav.querySelector("button") ? "a" : "button";
    // tira os links antigos das páginas (mantém os botões próprios da página: Pedidos salvos, Abrir PDF…)
    [...nav.children].forEach(el => {
      const alvo = (el.getAttribute("href") || "") + (el.getAttribute("onclick") || "");
      if (/\.html/.test(alvo) || el.id === "bSolic" || el.id === "bDem" || (PAG === "index.html" && el.tagName === "BUTTON" && !el.id)) el.remove();
    });
    const ref = nav.firstChild;
    const desenhar = () => {
      nav.querySelectorAll(".twItem").forEach(x => x.remove());
      for (const [href, rot, ic, ativo] of itensMenu()) {
        const el = document.createElement(tag); el.className = "twItem" + (ativo(location.hash) ? " on" : ""); el.title = rot;
        el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg><span>${rot}</span>`;
        if (tag === "a") el.href = href; else el.addEventListener("click", () => { location.href = href; });
        nav.insertBefore(el, ref);
      }
    };
    desenhar(); window.addEventListener("hashchange", desenhar);
    // perfil no rodapé do menu
    const p = perfil(), b = document.createElement(tag); b.className = "twPerfil"; b.title = "Trocar perfil";
    if (tag === "a") b.href = "#";
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC.eu}</svg><span>${p ? esc(p.tipo === "mkt" ? "Marketing" : p.nome) : "Perfil"}<small>trocar perfil</small></span>`;
    b.addEventListener("click", e => { e.preventDefault(); escolherPerfil(true); });
    const rod = nav.querySelector(".rod"); rod ? nav.insertBefore(b, rod) : nav.appendChild(b);
  }

  /* abas do Produto 360° (Shakeira e Porta Whey numa entrada só do menu) */
  function abas360() {
    if (PAG !== "shakeira.html" && PAG !== "portawhey.html") return;
    guardar("twist360", PAG);
    const main = document.querySelector("main.conteudo, main"); if (!main) return;
    const d = document.createElement("div"); d.className = "tw360";
    d.innerHTML = `<b style="margin-right:4px">Produto 360°</b><a href="shakeira.html"${PAG === "shakeira.html" ? ' class="on"' : ""}>Shakeira 600 ml</a><a href="portawhey.html"${PAG === "portawhey.html" ? ' class="on"' : ""}>Porta Whey</a>`;
    main.insertBefore(d, main.firstChild);
  }

  /* ---------------- aviso para o marketing: solicitação nova ou alteração pedida ---------------- */
  const AV = (() => {
    const chave = r => r.numero + "|" + r.status + "|" + (r.historico || []).length;
    const pendente = r => r.status === "Nova" || r.status === "Alteração pedida";
    const vistos = () => { try { return new Set(JSON.parse(ler("twistAvisosVistos") || "[]")); } catch (e) { return new Set(); } };
    let ultimo = [], caixa = null;
    function badge(n) {
      document.querySelectorAll('nav.menu .twItem').forEach(el => {
        if (!/Solicitações/.test(el.title)) return;
        let b = el.querySelector(".twBadge");
        if (!n) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement("i"); b.className = "twBadge"; el.appendChild(b); }
        b.textContent = n;
      });
      document.title = document.title.replace(/^\(\d+\) /, "") ; if (n) document.title = `(${n}) ` + document.title;
    }
    function bip() {
      try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
        o.frequency.value = 880; g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .5); } catch (e) {}
    }
    function mostrar(novas) {
      if (caixa) caixa.remove();
      caixa = document.createElement("div"); caixa.className = "twAviso"; caixa.setAttribute("role", "alert");
      const linhas = novas.slice(0, 5).map(r => `<li><b>${esc(r.numero)}</b> · ${esc(r.cliente)} <span>${r.status === "Nova" ? "nova, de " + esc(r.vendedor) : "alteração pedida por " + esc(r.vendedor)}</span></li>`).join("");
      const perm = "Notification" in window && Notification.permission === "default";
      caixa.innerHTML = `<button class="twX" title="Fechar">✕</button><h4>🔔 ${novas.length > 1 ? novas.length + " solicitações chegaram" : "Chegou solicitação"}</h4><ul>${linhas}</ul>
        <div class="twAvAc"><a href="demandas.html" class="twAvPri">Ver na fila</a>${perm ? '<button class="twAvNot">Avisar também no Windows</button>' : ""}</div>`;
      document.body.appendChild(caixa);
      caixa.querySelector(".twX").onclick = () => { marcar(); caixa.remove(); caixa = null; };
      caixa.querySelector(".twAvPri").onclick = () => marcar();
      const bn = caixa.querySelector(".twAvNot"); if (bn) bn.onclick = () => Notification.requestPermission().then(() => bn.remove());
      bip();
      if (document.hidden && "Notification" in window && Notification.permission === "granted") {
        try { const n = new Notification("Twist · " + (novas.length > 1 ? novas.length + " solicitações novas" : "Solicitação " + novas[0].numero), { body: novas.map(r => `${r.cliente} (${r.vendedor})`).join("\n"), tag: "twistSol" });
          n.onclick = () => { window.focus(); location.href = "demandas.html"; }; } catch (e) {}
      }
    }
    function marcar() { const v = vistos(); ultimo.forEach(r => v.add(chave(r))); guardar("twistAvisosVistos", JSON.stringify([...v].slice(-500))); }
    async function checar() {
      if (!ehMkt() || (await P.estado()) !== "ok") return;
      let lst; try { lst = await P.listar(); } catch (e) { return; }
      ultimo = lst.filter(pendente); badge(ultimo.length);
      const v = vistos(), novas = ultimo.filter(r => !v.has(chave(r)));
      if (novas.length) {
        if (PAG === "demandas.html") { marcar(); window.dispatchEvent(new CustomEvent("twist:novas")); bip(); }   // já está na fila: só atualiza
        else mostrar(novas);
      }
    }
    return { checar, marcar };
  })();

  window.TwistAcesso = { perfil, ehMkt, ehVend, escolherPerfil, esc, avisos: AV };

  const p = perfil();
  if (p && !permitida(p.tipo)) { location.replace("solicitacao.html"); return; }
  const pronto = f => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f();
  pronto(() => {
    if (p && p.tipo === "vend" && PAG === "index.html") document.body.classList.add("modoVendedor");
    montarMenu(); abas360();
    if (p && p.tipo === "mkt") { setTimeout(AV.checar, 1500); setInterval(AV.checar, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) AV.checar(); }); }
    if (!p) escolherPerfil(false);
  });
})();
