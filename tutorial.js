/* Tutorial guiado do Gerador de Mockup Twist.
   Abre sozinho na primeira visita de cada página e fica no menu como "Como usar". */
(function(){
  const PASSOS = {
    gerador: [
      { t: "Bem-vindo ao Gerador de Mockup", x: "Em poucos passos você monta o espelho de layout do cliente e baixa o PDF pronto, com as páginas de cores e de medidas. Vamos ver como funciona." },
      { s: "#cliente", t: "1. Cliente", x: "Digite o nome do cliente. Ele sai no topo de todas as páginas e no nome do PDF, junto com a data de hoje." },
      { s: "#drop0", t: "2. Logo do cliente", x: "Arraste a logo aqui, clique para escolher o arquivo ou copie a imagem e aperte Ctrl+V com o mouse em cima. Use a logo já tratada: sem fundo e em 2D." },
      { s: "#drop1", t: "Logo 2 (opcional)", x: "Uma segunda arte, como o Instagram ou outra marca. Pode ir atrás (no verso) ou na frente, junto da logo 1." },
      { s: "#texto", t: "Texto (opcional)", x: "Instagram, WhatsApp, telefone ou site. Uma linha por item. Dá para escolher a fonte e o negrito logo abaixo." },
      { s: ".cfg", t: "3. Configurações da arte", x: "Escolha se cada arte sai na horizontal, na vertical ou nas duas (gera páginas separadas) e onde fica a logo 2 e o texto." },
      { s: ".pilulas", t: "Cor da logo", x: "Padrão Twist: logo na cor da tampa e branca nas garrafas coloridas. Original: mantém as cores do cliente. Padrão + colorida: gera os dois jeitos. Uma cor só: você escolhe a cor." },
      { s: "#produtos", t: "4. Produtos e cores", x: "Marque os produtos do pedido. Em cada card você escolhe as cores da garrafa, o tamanho e a altura da logo e a cor dela naquele produto." },
      { s: ".previa", t: "Prévia", x: "As páginas aparecem aqui conforme você mexe. Clique numa página para ver grande. Se faltar algum arquivo, a página mostra um aviso em vermelho." },
      { s: "#gerar", t: "Baixar PDF", x: "Gera o PDF \"Espelho layout cliente data\". Você escolhe onde salvar, e uma cópia vai para a pasta de backup. O pedido também fica salvo." },
      { s: "#bSalvar", t: "Salvar pedido", x: "Guarda logos, texto, produtos e ajustes sem precisar baixar o PDF." },
      { s: "#bHist", t: "Pedidos salvos", x: "Abre os pedidos guardados para alterar sem subir a logo de novo. Aqui você também escolhe a pasta de pedidos no computador e faz backup." },
      { s: "#bPdf", t: "Abrir PDF", x: "Abra um PDF gerado aqui (ou arraste o PDF na tela) e o pedido volta inteiro para editar." },
      { s: "#bNovo", t: "Novo pedido", x: "Limpa tudo para começar outro cliente." },
      { s: "#bTutorial", t: "Pronto!", x: "Sempre que precisar, clique em \"Como usar\" para ver este tutorial de novo." }
    ],
    melhorar: [
      { t: "Twist Logo AI", x: "Prepara a logo que o cliente manda (foto, print, JPG ruim, PDF) para serigrafia e impressão UV: tira fundo, sombra e degradê, deixa chapada e lisa." },
      { s: "#vazio", t: "1. Arraste a logo", x: "Ou clique, ou cole com Ctrl+V. Aceita JPG, PNG, SVG e PDF." },
      { s: "#linhas", t: "Linha Fitness ou Linha Clean", x: "FITNESS: todos os modos para a logo inteira (preta, colorida, serigrafia, vetor) e o Achatar com IA. CLEAN: só a arte 35 × 12 mm, nos padrões A (nome + contato), B (símbolo + nome + contato) ou C (só o nome), com o GPT Twist Clean e o envio para a Linha Clean." },
      { s: "#bAuto", t: "2. Preparar automaticamente", x: "O sistema analisa a logo, tira o fundo, apaga sombra e mostra as versões prontas para escolher." },
      { s: "#modos", t: "3. Escolha o modo", x: "PRETA 2D (padrão), COLORIDA 2D, REMOVER FUNDO, SERIGRAFIA (traço mínimo em mm), LOGO CLEAN (segue a documentação Twist Clean: escolhe a área do produto, mede a logo no tamanho real, retira o texto secundário que não abre, monta as opções fiel, compacta e comercial e mostra o checklist de aprovação), EXTRAIR ELEMENTO (recortar, apagar, endireitar) e VETORIZAR (SVG de verdade)." },
      { s: "#bDesfazer", t: "Desfazer e restaurar", x: "Desfaz o último ajuste (Ctrl+Z) ou volta tudo para a logo original. O original nunca é perdido." },
      { s: "#bLote", t: "Lote", x: "Várias logos de uma vez: processa todas, mostra o que precisa conferir e baixa tudo num ZIP com os nomes originais." }
    ],
    clean: [
      { t: "Linha Clean", x: "Aqui é só subir a logo: ela fica preta e entra sozinha em todas as marcações de 45 × 12 mm. Logo de cartão, fachada ou com texto pequeno: prepare no Twist Logo AI (LOGO CLEAN) e ela chega aqui com as opções." },
      { s: "#cliente", t: "Cliente", x: "O nome sai na página e no nome do PDF." },
      { s: "#drop", t: "Logo", x: "Arraste, clique para escolher ou cole com Ctrl+V. Se o texto ficar pequeno demais, o sistema avisa e leva a logo para o Twist Logo AI." },
      { s: "#tam", t: "Tamanho", x: "100% ocupa o máximo da marcação. A medida real em mm aparece logo abaixo." },
      { s: "#gerar", t: "Baixar PDF", x: "Gera o espelho \"Espelho layout clean cliente data\"." }
    ],
    portawhey: [
      { t: "Porta Whey em 3D", x: "Aqui você monta a prancha com as 4 vistas do porta whey e o vídeo dele girando, com a arte do cliente na faixa de impressão." },
      { s: "label.file", t: "Subir arte", x: "Envie a logo do cliente (PNG com fundo transparente) ou cole com Ctrl+V. Ela entra na área FRENTE e, por padrão, se repete no VERSO." },
      { s: "#coresTop", t: "Cores", x: "Clique em Recipiente, Tampa ou Tampa de baixo (ou direto na peça, na prancha) e escolha a cor." },
      { s: "#board", t: "Prancha das 4 vistas", x: "Frente, lados e costas, desenhados em 3D com as cores e a arte. \"Salvar imagem\" baixa essa prancha." },
      { s: "#gabCv", t: "Faixa de impressão", x: "A faixa tem 175 × 36 mm (volta inteira). Arraste a arte para mover e use a rodinha do mouse para mudar o tamanho. As áreas FRENTE e VERSO são o padrão." },
      { s: "#gabBaixar", t: "Arquivo de impressão", x: "Baixa a faixa em PNG 300 dpi, no tamanho real, pronta para a impressora 360°." },
      { s: ".prev360", t: "Prévia 360°", x: "Mostra o porta whey girando como vai sair no GIF e no MP4." },
      { s: "#mp4360", t: "Baixar MP4", x: "Use o MP4 para mandar no WhatsApp: ele toca girando." },
      { s: "#bTutorial", t: "Pronto!", x: "Para ver este tutorial de novo, clique em \"Como usar\" no menu." }
    ],
    shakeira: [
      { t: "Shakeira 600 ml", x: "Aqui você monta a prancha com as 4 vistas da shakeira e o vídeo dela girando, com a arte do cliente e as cores escolhidas." },
      { s: "label.file", t: "Subir arte", x: "Envie a arte do cliente (PNG com fundo transparente). Ela aparece no copo na hora." },
      { s: "#board", t: "Prancha das 4 vistas", x: "Frente, lado direito, costas e lado esquerdo. É a imagem salva pelo botão \"Salvar imagem\"." },
      { s: ".prev360", t: "Prévia 360°", x: "Mostra a shakeira girando do jeito que vai sair no GIF e no MP4. Desmarque \"Girando\" para pausar num ângulo." },
      { s: "#coresTop", t: "Cores", x: "Clique em Copo, Tampa ou Sobretampa (ou direto na peça, na prancha) e escolha a cor na barra que abre. A prancha e a prévia mudam na hora." },
      { s: "#mode", t: "Arte", x: "Frente, frente e verso ou envolvente 360°. Ajuste largura, altura e giro da arte nas barras logo abaixo." },
      { s: "#velGif", t: "Velocidade", x: "Define quanto tempo a shakeira leva para dar uma volta no GIF e no MP4." },
      { s: "#comTampa", t: "Com tampa", x: "Marcado: a tampa gira junto. Desmarcado: só o copo." },
      { s: "#mp4360", t: "Baixar MP4", x: "Use o MP4 para mandar no WhatsApp: ele toca girando. O GIF o WhatsApp mostra como foto parada." },
      { s: "#save", t: "Salvar imagem", x: "Baixa a prancha das 4 vistas em PNG." },
      { s: "#bTutorial", t: "Pronto!", x: "Para ver este tutorial de novo, clique em \"Como usar\" no menu." }
    ]
  };
  const pagina = /shakeira/i.test(location.pathname) ? "shakeira" : /portawhey/i.test(location.pathname) ? "portawhey" : /clean/i.test(location.pathname) ? "clean" : /melhorar/i.test(location.pathname) ? "melhorar" : "gerador";
  const CHAVE = "twistTutorial_" + pagina;

  const css = `
  .tt-veu{position:fixed;inset:0;z-index:9998;pointer-events:auto}
  .tt-foco{position:fixed;z-index:9999;border-radius:12px;box-shadow:0 0 0 9999px rgba(20,20,25,.62),0 0 0 3px #c8102e;transition:all .25s ease;pointer-events:none}
  .tt-caixa{position:fixed;z-index:10000;width:min(340px,calc(100vw - 24px));background:#fff;border-radius:14px;padding:16px 16px 12px;box-shadow:0 12px 40px #0005;font:14px/1.45 system-ui,Segoe UI,Arial,sans-serif;color:#222}
  .tt-caixa h4{margin:0 0 6px;font-size:16px;color:#c8102e}
  .tt-caixa p{margin:0 0 12px}
  .tt-rod{display:flex;align-items:center;gap:6px}
  .tt-rod .tt-n{flex:1;color:#888;font-size:12px}
  .tt-rod button{border:1px solid #ddd;background:#fff;border-radius:8px;padding:7px 12px;font-weight:600;cursor:pointer;font-size:13px}
  .tt-rod button.tt-pri{background:#c8102e;border-color:#c8102e;color:#fff}
  .tt-rod button.tt-pular{border:0;color:#777;padding:7px 6px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // botao no menu
  const nav = document.querySelector("nav.menu");
  if (nav){
    const tag = nav.querySelector("a") && !nav.querySelector("button") ? "a" : "button";
    const b = document.createElement(tag); b.id = "bTutorial"; b.title = "Como usar"; if (tag === "a") b.href = "#";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17h.01"/></svg><span>Como usar</span>';
    b.addEventListener("click", e => { e.preventDefault(); abrir(); });
    const rod = nav.querySelector(".rod"); rod ? nav.insertBefore(b, rod) : nav.appendChild(b);
  }

  let i = 0, veu, foco, caixa, lista;
  function visivel(el){ if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function abrir(){
    lista = PASSOS[pagina].filter(p => !p.s || visivel(document.querySelector(p.s)));
    i = 0;
    veu = document.createElement("div"); veu.className = "tt-veu";
    foco = document.createElement("div"); foco.className = "tt-foco";
    caixa = document.createElement("div"); caixa.className = "tt-caixa"; caixa.setAttribute("role", "dialog");
    document.body.append(veu, foco, caixa);
    document.addEventListener("keydown", tecla); window.addEventListener("resize", mostrar);
    mostrar();
  }
  function fechar(){
    [veu, foco, caixa].forEach(e => e && e.remove());
    document.removeEventListener("keydown", tecla); window.removeEventListener("resize", mostrar);
    try { localStorage.setItem(CHAVE, "1"); } catch(e){}
  }
  function tecla(e){ if (e.key === "Escape") fechar(); else if (e.key === "ArrowRight") ir(1); else if (e.key === "ArrowLeft") ir(-1); }
  function ir(d){ i += d; if (i >= lista.length) return fechar(); if (i < 0) i = 0; mostrar(); }
  function mostrar(){
    const p = lista[i], el = p.s && document.querySelector(p.s);
    caixa.innerHTML = `<h4>${p.t}</h4><p>${p.x}</p><div class="tt-rod"><span class="tt-n">${i+1} de ${lista.length}</span>`
      + (i < lista.length - 1 ? '<button class="tt-pular">Pular</button>' : '')
      + (i > 0 ? '<button class="tt-volta">Voltar</button>' : '')
      + `<button class="tt-pri">${i === lista.length - 1 ? "Concluir" : "Próximo"}</button></div>`;
    caixa.querySelector(".tt-pri").onclick = () => ir(1);
    const v = caixa.querySelector(".tt-volta"); if (v) v.onclick = () => ir(-1);
    const pl = caixa.querySelector(".tt-pular"); if (pl) pl.onclick = fechar;
    if (!el){
      foco.style.cssText = `left:50%;top:50%;width:0;height:0`;
      const cw = caixa.offsetWidth, ch = caixa.offsetHeight;
      caixa.style.left = (innerWidth - cw) / 2 + "px"; caixa.style.top = (innerHeight - ch) / 2 + "px";
      return;
    }
    el.scrollIntoView({ block: "center", inline: "nearest" });
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(), m = 6;
      foco.style.cssText = `left:${r.left-m}px;top:${r.top-m}px;width:${r.width+2*m}px;height:${r.height+2*m}px`;
      const cw = caixa.offsetWidth, ch = caixa.offsetHeight, g = 14;
      let x, y;
      if (r.right + g + cw < innerWidth) { x = r.right + g; y = r.top; }          // a direita
      else if (r.left - g - cw > 0) { x = r.left - g - cw; y = r.top; }          // a esquerda
      else if (r.bottom + g + ch < innerHeight) { x = r.left; y = r.bottom + g; } // embaixo
      else { x = r.left; y = r.top - g - ch; }                                    // em cima
      x = Math.max(12, Math.min(x, innerWidth - cw - 12)); y = Math.max(12, Math.min(y, innerHeight - ch - 12));
      caixa.style.left = x + "px"; caixa.style.top = y + "px";
    });
  }
  window.abrirTutorial = abrir;
  let visto = false; try { visto = localStorage.getItem(CHAVE) === "1"; } catch(e){}
  if (!visto) window.addEventListener("load", () => setTimeout(abrir, 900));
})();
