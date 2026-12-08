/* Tutorial guiado do Gerador de Mockup Twist.
   Abre sozinho na primeira visita de cada página e fica no menu como "Como usar". */
(function(){
  const PASSOS = {
    gerador: [
      { s: "#solBan", t: "Solicitação", x: "Quando você abre uma solicitação pela fila, ela aparece aqui: vendedor, garrafas, cores, observação e as logos. O PDF salva direto na pasta do cliente." },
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
    // Twist Logo AI: um roteiro por linha (abre o da linha que está selecionada no alto da página)
    melhorar: [
      { t: "Twist Logo AI · Linha Fitness", x: "Prepara a logo que o cliente manda (foto, print, JPG ruim, PDF) para serigrafia e impressão UV: tira o fundo, a sombra e o degradê e deixa a logo chapada, lisa e no tamanho certo." },
      { s: "#linhas", t: "Linha Fitness ou Linha Clean", x: "FITNESS (esta): a logo inteira, para garrafas, coqueteleiras e porta whey. CLEAN: a arte pequena de 35 × 12 mm dos rodos e equipamentos de limpeza. Clique em LINHA CLEAN para ver o roteiro de lá." },
      { s: "#vazio", t: "1. Suba a logo", x: "Arraste a logo aqui, clique para escolher ou cole com Ctrl+V. Aceita JPG, PNG, SVG e PDF.", sempre: true },
      { s: "#bAuto", t: "2. Preparar automaticamente", x: "O sistema analisa a logo, tira o fundo, apaga sombra e brilho e escolhe o melhor modo sozinho. Ele já roda quando você sobe a logo." },
      { s: "#modos", t: "3. Modos", x: "PRETA 2D: logo toda preta. COLORIDA 2D: cores chapadas da marca. REMOVER FUNDO: só tira o fundo. SERIGRAFIA: preta, com traço mínimo em mm para não sumir na tela. EXTRAIR ELEMENTO: recorta uma parte da logo. VETORIZAR: mostra o vetor." },
      { s: "#painel", t: "4. Ajustes", x: "Cor da logo (preta, branca ou outra), quanto tirar de fundo, as cores encontradas (clique no ✕ para apagar uma cor, como sombra ou brilho) e o acabamento (bordas lisas, espessura, limpar sujeira).", sempre: true },
      { s: "#cardAD", t: "5. Antes e depois", x: "À esquerda a logo do cliente, à direita o resultado. Troque o fundo (xadrez, branco, preto) para conferir as bordas e use o Zoom para ver de perto.", sempre: true },
      { s: "#wMm", t: "6. Tamanho de saída", x: "Coloque a largura ou a altura em mm do produto e a resolução. O PNG sai com o DPI certo e o PDF no tamanho real.", sempre: true },
      { s: "#expBotoes", t: "7. Exportar", x: "PNG (fundo transparente), SVG (vetor, sem custo), PDF e Copiar. Em fotolito, cada cor sai num clichê preto separado, lado a lado.", sempre: true },
      { s: "#bGerador", t: "8. Mandar para o gerador", x: "Leva a logo pronta direto para o Gerador de Mockup, no espaço da logo 1 ou 2. Lá, em cima da logo, você baixa o PNG ou o vetor quando precisar.", sempre: true },
      { s: "#cardIA", t: "IA (paga, só quando precisar)", x: "Para logo 3D, com relevo, brilho ou foto de fachada: Achatar com IA redesenha a logo inteira 2D chapada (toda preta ou nas cores). Escolha a IA (Recraft ou OpenAI). Só gasta quando você clica, e o gasto do mês aparece no título.", sempre: true },
      { s: "#bVoltarCliente", t: "Voltar para a logo do cliente", x: "Se a IA mudar alguma letra, este botão volta para a logo original. Sempre confira nome, telefone e @ letra por letra.", sempre: true },
      { s: "#bDesfazer", t: "Desfazer e restaurar", x: "Desfaz o último ajuste (Ctrl+Z) ou volta tudo para a logo original. O original nunca é perdido." },
      { s: "#bLote", t: "Lote", x: "Várias logos de uma vez: processa todas, mostra o que precisa conferir, pode usar a IA nas difíceis e baixa tudo num ZIP com os nomes originais." }
    ],
    solicitacao: [
      { t: "Solicitações de layout", x: "Aqui você pede o layout do cliente e acompanha os seus pedidos. Tudo fica salvo na pasta Clientes do servidor: não tem planilha." },
      { s: "#pastaBar", t: "Pastas do servidor", x: "Na primeira vez neste computador, escolha a pasta Clientes e depois a pasta do sistema (W:\\MARKETING\\wilson). Quando o navegador pedir de novo, é só clicar em Liberar as pastas.", sempre: true },
      { s: "#vendBox", t: "1. Seu nome", x: "Vem do seu perfil. Para trocar, clique no seu nome no rodapé do menu." },
      { s: "#cliente", t: "2. Cliente", x: "O nome do cliente ou da empresa, de preferência igual ao nome da pasta dele no servidor." },
      { s: "#tipoSol", t: "Layout novo ou alteração", x: "Para mudar um layout que o cliente já tem, escolha Alterar um layout antigo: anexe o PDF ou a imagem do layout, a logo nova (se tiver) e escreva na observação o que mudar." },
      { s: "#drop", t: "3. Logos", x: "Arraste as logos que o cliente mandou (pode ser mais de uma), clique para escolher ou cole com Ctrl+V. Com 2 ou 3 logos, diga se é frente e verso ou se cada logo é uma versão (o cliente escolhe uma)." },
      { s: "#prods", t: "4. Garrafas e cores", x: "Escolha a linha (Fitness ou Clean), marque as garrafas e, em cada uma, clique em todas as cores que o cliente quer." },
      { s: "#padroes", t: "5. Padrão da arte", x: "Fitness: logo colorida ou de 1 cor. Clean: A (nome + contato), B (símbolo + nome + contato) ou C (só o nome)." },
      { s: "#impressao", t: "6. Impressão", x: "Serigrafia, Digital (UV) ou Ambos." },
      { s: "#bEnviar", t: "7. Enviar", x: "Confira o resumo e envie. Sai um número (ex.: SOL-0012) e o marketing já vê na fila." },
      { s: "#abPeds", t: "Meus pedidos", x: "Aqui ficam as suas solicitações com o status. Quando o marketing salva o layout na pasta do cliente, o PDF aparece no pedido. Dá para ajustar garrafas e cores você mesmo (tirar ou acrescentar), pedir alteração ao marketing (dá para anexar logo nova ou outro arquivo) ou copiar o pedido." }
    ],
    geradorVendedor: [
      { t: "Ajustar o layout", x: "Aqui você acrescenta ou tira garrafas e cores. Logo, tamanho e texto continuam com o marketing." },
      { s: "#produtos", t: "Garrafas e cores", x: "Marque uma garrafa para acrescentar (a logo entra sozinha), desmarque para tirar, e clique nas cores para ligar ou apagar." },
      { s: "#gerar", t: "Baixar PDF", x: "Salva o PDF novo na pasta do cliente com \"ajuste\" no nome. Ele aparece em Meus pedidos." }
    ],
    demandas: [
      { t: "Solicitações", x: "A fila do marketing: tudo o que os vendedores pediram, lido da pasta Clientes do servidor. Embaixo fica o painel do mês (quem pediu mais, garrafas e cores)." },
      { s: "#pastaBar", t: "Pastas do servidor", x: "Na primeira vez, escolha a pasta Clientes e depois a pasta do sistema (W:\\MARKETING\\wilson). Depois é só liberar quando o navegador pedir.", sempre: true },
      { s: "#fVer", t: "Todas, mês ou fila", x: "Todas mostra o histórico completo. Mês escolhido mostra o mês inteiro para o fechamento. Fila em aberto mostra só o que falta fazer (sem aprovadas e canceladas)." },
      { s: "#linhas", t: "Fila", x: "Clique em Abrir no gerador: a logo, o cliente, as garrafas e as cores já entram. Ao baixar o PDF, a janela abre na pasta do cliente e o sistema guarda o caminho para o vendedor achar. Linha vermelha = alteração pedida." },
      { s: "#gVend", t: "Painel do mês", x: "Solicitações por vendedor, garrafas e cores mais pedidas, impressão e padrão. Segue os filtros lá de cima." },
      { s: "#cardLay", t: "Layouts feitos", x: "Todo PDF baixado no gerador entra aqui, com ou sem solicitação: quantos layouts, garrafas e cores que mais saem, clientes e o PDF de cada um." },
      { s: "#vendLista", t: "Vendedores", x: "A lista de nomes que aparece quando o vendedor entra no sistema. Um nome por linha." }
    ],
    melhorarClean: [
      { t: "Twist Logo AI · Linha Clean", x: "Monta a arte da Linha Clean no padrão Twist: no máximo 35 × 12 mm, preto 100% chapado, fundo transparente. Confere se a letra fica legível e se nada fecha na serigrafia antes de você aprovar." },
      { s: "#linhas", t: "Linha Clean", x: "Aqui só aparece o que é da Clean. Para tratar logo de garrafa, coqueteleira ou porta whey, clique em LINHA FITNESS." },
      { s: "#vazio", t: "1. Suba a logo do cliente", x: "Arraste, clique ou cole com Ctrl+V: cartão de visita, foto da fachada, print do Instagram… Se o nome do arquivo tiver o nome e o telefone (ex.: \"ROMAS CLEAN 22 99968-4141\"), o sistema já preenche os campos. Se a logo estiver em cima de um quadrado colorido, o quadrado sai como fundo.", sempre: true },
      { s: "#cArea", t: "2. Produto / área", x: "Linha Clean · padrão (35 × 12 mm) é o normal. As outras áreas são para outros produtos.", sempre: true },
      { s: "#cPadrao", t: "3. Padrão da arte", x: "A · Nome + contato (o normal). B · Símbolo + nome + contato: o símbolo vai à esquerda; só funciona com nome curto. C · Só o nome, ocupando a área toda. O sistema lembra o último que você usou.", sempre: true },
      { s: "#cObs", t: "4. O que considerar da logo", x: "Escreva o que o cliente quer na arte, por exemplo: \"usar a gota como símbolo, o nome e o WhatsApp; ignorar o slogan\". Essa observação vai para a IA junto com o padrão.", sempre: true },
      { s: "#cNome", t: "5. Nome", x: "O nome da empresa exatamente como deve sair, com a grafia certa (apóstrofo, acento, maiúsculas). É ele que vai na versão em fonte padrão, e o sistema usa para achar letras que se confundem, como L + i, que na serigrafia vira U.", sempre: true },
      { s: "#cContRow", t: "6. Contato", x: "Escolha o tipo (WhatsApp, telefone, site, Instagram ou sem contato) e digite o número ou o endereço. O WhatsApp sai com o ícone. O sistema escolhe uma fonte em que o 9 e o 6 não fecham com a tinta.", sempre: true },
      { s: "#cTextoRow", t: "7. Texto embaixo do nome (opcional)", x: "Uma linha curta, como \"Produtos de Limpeza\". Sai em fonte espaçada; se não couber com letra de 1,5 mm, passa para maiúsculas, e se ainda assim não couber, a opção fica reprovada. Encurte o texto.", sempre: true },
      { s: "#bLerC", t: "Ler texto da logo", x: "Tenta ler o nome, o telefone, o site e o @ da imagem e preencher os campos. Sempre confira o que ele leu.", sempre: true },
      { s: "#bGpt", t: "8. Tratar com IA (opcional, pago)", x: "Escolha a IA acima do botão. Recraft (~US$ 0,04): redesenha a logo preta no padrão escolhido e o sistema monta o contato. OpenAI (GPT Twist Clean): lê a logo, dá o parecer (APROVADA, COM AJUSTES ou REPROVADA), preenche os campos e desenha a arte inteira com nome e contato.", sempre: true },
      { s: "#cOpcoes", t: "9. Opções", x: "O sistema monta as opções do padrão escolhido: com o lettering original do cliente e com o nome na fonte padrão. Em cada uma aparecem a menor letra em mm, o espaço entre letras e os avisos. Marque \"vai para a Linha Clean\" nas que você quer mandar; a recomendada já vem marcada.", sempre: true },
      { s: "#cCheck", t: "10. Checklist de aprovação", x: "Letra de no mínimo 1,5 mm, espaço entre letras de 0,35 mm, letras que se confundem, miolos (vazados) e aberturas que fecham com a tinta (marcadas em vermelho no resultado). Só aprove com tudo verde ou depois de conferir os avisos.", sempre: true },
      { s: "#bEnviarClean", t: "11. Enviar para a Linha Clean", x: "Leva as opções marcadas para a página da Linha Clean, que coloca a logo em todas as marcações e gera o PDF do espelho. Se preferir, baixe o PNG, o SVG ou o PDF da opção em Exportar.", sempre: true },
      { s: "#bVoltarCliente", t: "Voltar para a logo do cliente", x: "Se a IA mudou alguma letra ou número, este botão volta para a logo original.", sempre: true }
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
  const pagina = /demandas/i.test(location.pathname) ? "demandas" : /solicitacao/i.test(location.pathname) ? "solicitacao" : /shakeira/i.test(location.pathname) ? "shakeira" : /portawhey/i.test(location.pathname) ? "portawhey" : /clean/i.test(location.pathname) ? "clean" : /melhorar/i.test(location.pathname) ? "melhorar" : "gerador";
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
  // os links das paginas (por perfil) sao montados pelo twist-acesso.js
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
    const chave = pagina === "melhorar" && document.querySelector('#linhas .on[data-l="clean"]') ? "melhorarClean" : pagina === "gerador" && document.body.classList.contains("modoVendedor") ? "geradorVendedor" : pagina;
    lista = PASSOS[chave].filter(p => !p.s || p.sempre || visivel(document.querySelector(p.s)));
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
    const p = lista[i], el0 = p.s && document.querySelector(p.s), el = visivel(el0) ? el0 : null;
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
  if (!visto) window.addEventListener("load", () => setTimeout(() => { if (window.TwistAcesso && !window.TwistAcesso.perfil()) return; if (document.body.classList.contains("modoVendedor")) { try { if (localStorage.getItem("twistTutorial_geradorVendedor")) return; localStorage.setItem("twistTutorial_geradorVendedor", "1"); } catch(e){} } abrir(); }, 900));
})();
