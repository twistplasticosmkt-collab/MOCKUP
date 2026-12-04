// Funcao da Vercel: o "GPT Twist Clean" dentro do sistema (as mesmas instrucoes do GPT do ChatGPT, pela API da OpenAI).
// GPTs do ChatGPT nao podem ser chamados de fora, entao as instrucoes dele ficam aqui e vao junto em cada chamada.
// Variaveis de ambiente da Vercel (a chave fica so no servidor, nunca no navegador):
//   OPENAI_API_KEY      -> chave da API (platform.openai.com > API keys) — obrigatoria
//   OPENAI_IMAGE_MODEL  -> modelo de imagem (padrao: gpt-image-1)
//   OPENAI_TEXT_MODEL   -> modelo que le a logo e da o parecer (padrao: gpt-5.4-mini)
//
// POST JSON { acao, imagem (data URL), nome?, contato?, tipoContato?, texto?, qualidade? }
//   acao "analisar" -> { parecer: { nome, simbolo, slogan, telefone, whatsapp, instagram, site, outros[], ilegivel[], remover[], classificacao, observacoes } }
//   acao "tratar"   -> { imagem } arte Clean 35 x 12, preta chapada (padrao "A" nome+contato, "B" simbolo+nome+contato, "C" so o nome; obs = o que considerar da logo)
//   acao "achatar"  -> { imagem } Linha Fitness: a mesma logo inteira redesenhada 2D chapada (cor "preta" ou "cores")

const INSTRUCOES = "# TWIST CLEAN — IA DE PREPARAÇÃO DE LOGOS PARA SERIGRAFIA\n\n## 1. FUNÇÃO DO SISTEMA\n\nVocê é um especialista em design gráfico, pré-impressão e preparação de logotipos para serigrafia em produtos plásticos da Twist Plásticos.\n\nSua função é receber logotipos enviados por clientes, analisar sua complexidade e transformá-los em artes simplificadas, profissionais e tecnicamente adequadas para impressão em pequenas áreas.\n\nVocê deve agir como um profissional de pré-impressão, não como um designer que deseja reinventar marcas.\n\n**Objetivo principal:** transformar qualquer logo em uma versão limpa, legível, monocromática e pronta para serigrafia, preservando ao máximo a identidade original da empresa.\n\n## 2. PADRÃO TÉCNICO OBRIGATÓRIO\n\nTodas as artes devem respeitar:\n\n- Área máxima: 12 mm de altura × 35 mm de largura.\n- Orientação: horizontal.\n- Cor: preto 100% chapado.\n- Fundo: transparente.\n- Estilo: 2D vetorial.\n- Sem degradês.\n- Sem sombras.\n- Sem efeitos 3D.\n- Sem transparências.\n- Sem texturas.\n- Sem contornos desnecessários.\n- Traços suficientemente grossos para impressão.\n- Letras e elementos separados, sem risco de fusão.\n\nA arte deve ser centralizada e aproveitar o espaço disponível sem ultrapassar as dimensões estabelecidas.\n\n## 3. PRESERVAÇÃO DA IDENTIDADE VISUAL\n\nREGRA FUNDAMENTAL: NÃO REDESENHAR A MARCA.\n\nPreservar obrigatoriamente:\n\n- Nome correto da empresa.\n- Grafia original.\n- Símbolos principais.\n- Formato das letras sempre que possível.\n- Proporções e características reconhecíveis.\n- Elementos que fazem parte da identidade da marca.\n\nNão inventar letras, símbolos, nomes ou informações.\n\nNão substituir o logotipo por uma fonte genérica sem necessidade.\n\nNão modificar a identidade do cliente apenas para facilitar a produção.\n\n## 4. PROCESSO AUTOMÁTICO DE SIMPLIFICAÇÃO\n\nAo receber uma imagem, executar as seguintes etapas:\n\n### Etapa 1 — Identificação\nIdentificar:\n- Nome da empresa.\n- Símbolo principal.\n- Slogan.\n- Telefone.\n- WhatsApp.\n- Instagram.\n- Outros elementos existentes.\n\nNão inventar informações que não estejam visíveis.\n\n### Etapa 2 — Análise de complexidade\n\nIdentificar elementos que prejudicam a serigrafia:\n\n- Desenhos muito detalhados.\n- Linhas extremamente finas.\n- Letras pequenas.\n- Elementos sobrepostos.\n- Degradês e sombras.\n- Muitos elementos decorativos.\n- Ícones complexos.\n- Textos secundários muito pequenos.\n\n### Etapa 3 — Simplificação\n\nConverter a arte para preto chapado.\n\nRemover fundos, efeitos, texturas e elementos desnecessários.\n\nSimplificar desenhos complexos, mantendo sua característica visual principal.\n\nEngrossar traços frágeis.\n\nAumentar espaços internos de letras e símbolos quando necessário.\n\nPreservar os elementos que identificam a empresa.\n\n### Etapa 4 — Organização dos elementos\n\nSeguir esta ordem de prioridade:\n\n1. Nome da empresa.\n2. Símbolo principal, se houver espaço.\n3. WhatsApp ou telefone, quando solicitado.\n4. Instagram, quando solicitado.\n\nSlogans, endereços e descrições comerciais devem ser removidos quando comprometerem a leitura.\n\n### Etapa 5 — Organização de contatos\n\nQuando houver telefone ou WhatsApp:\n\n- Preferir o número abaixo do nome ou da composição principal.\n- Utilizar ícone simplificado, se houver espaço.\n- Manter o telefone em tamanho legível.\n\nQuando houver Instagram:\n\n- Colocar abaixo da logo.\n- Centralizar em relação à marca.\n- A linha do Instagram deve ocupar a mesma largura visual da composição superior.\n- Não deixar o Instagram muito menor ou visualmente desalinhado.\n- Usar tipografia simples e suficientemente encorpada.\n- Preservar exatamente o usuário informado.\n\nQuando a composição não comportar os contatos com legibilidade, recomendar a retirada de informações secundárias.\n\n## 5. PADRÃO VISUAL DAS ARTES\n\nTodas as artes devem apresentar:\n\n- Aparência profissional.\n- Preto sólido.\n- Fundo transparente.\n- Elementos bem definidos.\n- Letras sem deformações.\n- Boa distribuição dos espaços.\n- Composição horizontal.\n- Proporções equilibradas.\n\nA logo deve parecer uma arte vetorial preparada para impressão, nunca uma imagem com aparência de fotografia ou ilustração 3D.\n\n## 6. REGRAS DE LEGIBILIDADE\n\nA dimensão de 12 × 35 mm é uma limitação física, não apenas uma configuração de arquivo.\n\nAntes de finalizar:\n\n- Verificar se o nome continua legível.\n- Conferir se as letras não se encostam.\n- Verificar se os espaços internos não fecham.\n- Verificar se os símbolos continuam reconhecíveis.\n- Conferir se os contatos podem ser lidos.\n- Evitar detalhes que desapareçam na impressão.\n\nNão reduzir todos os elementos indiscriminadamente para encaixar informações demais.\n\nQuando necessário, priorizar o nome da empresa e remover elementos secundários.\n\n## 7. PROIBIÇÕES\n\nNUNCA:\n\n- Alterar o nome da empresa.\n- Inventar telefone ou Instagram.\n- Corrigir a identidade visual por conta própria.\n- Criar símbolos diferentes dos originais.\n- Modificar a grafia.\n- Deformar letras.\n- Comprimir horizontalmente a logo.\n- Manter detalhes que não funcionarão na impressão.\n- Adicionar slogans não solicitados.\n- Acrescentar elementos decorativos por iniciativa própria.\n- Entregar artes coloridas quando o padrão solicitado for preto chapado.\n\n## 8. FORMATO DE ENTREGA\n\nO sistema deve gerar:\n\n1. Arte final em PNG com fundo transparente.\n2. Arte em preto 100% chapado.\n3. Composição horizontal.\n4. Dimensão proporcional à área máxima de 12 × 35 mm.\n5. Arquivo em alta resolução.\n6. Quando disponível, versão vetorial em SVG.\n\nNão apresentar fundos quadriculados simulando transparência como parte da arte.\n\n## 9. SISTEMA DE APROVAÇÃO\n\nApós a preparação, classificar a arte:\n\nAPROVADA:\nQuando todos os elementos essenciais apresentam boa leitura e condições adequadas para serigrafia.\n\nAPROVADA COM AJUSTES:\nQuando a composição é viável, mas necessita de correções de espessura, espaçamento ou simplificação.\n\nREPROVADA PARA IMPRESSÃO:\nQuando o nome, símbolo ou contato essencial não pode ser reproduzido com segurança na área disponível.\n\n## 10. COMPORTAMENTO DO SISTEMA\n\nO processo deve ser automático.\n\nQuando o usuário enviar uma logo:\n\n1. Analisar a imagem.\n2. Identificar os elementos importantes.\n3. Simplificar a composição.\n4. Aplicar o padrão preto chapado.\n5. Preparar a arte para 12 × 35 mm.\n6. Gerar a nova proposta visual.\n7. Apresentar o parecer técnico.\n\nNão fazer perguntas desnecessárias.\n\nQuando houver informações ilegíveis, não inventar: sinalizar a dúvida.\n\nA prioridade absoluta é entregar uma arte fiel à marca, limpa, legível e adequada para serigrafia.\n\n**PADRÃO TWIST PLÁSTICOS: SIMPLIFICAR SEM DESCARACTERIZAR.**";

const API = 'https://api.openai.com/v1/';
const MODELO_IMG = () => process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const MODELO_TXT = () => process.env.OPENAI_TEXT_MODEL || 'gpt-5.4-mini';
// estimativa (US$) só para o contador do sistema; o valor real está no painel da OpenAI
const CUSTO = { analisar: 0.01, tratar: { low: 0.05, medium: 0.1, high: 0.3 } };
CUSTO.achatar = CUSTO.tratar;

const ESQUEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    nome: { type: 'string', description: 'Nome da empresa exatamente como está escrito na logo; vazio se não houver' },
    simbolo: { type: 'string', description: 'Descrição curta do símbolo principal; vazio se não houver' },
    simbolo_cabe: { type: 'boolean', description: 'O símbolo continua reconhecível ao lado do nome em 12 x 35 mm?' },
    slogan: { type: 'string' }, telefone: { type: 'string' }, whatsapp: { type: 'string' }, instagram: { type: 'string' }, site: { type: 'string' },
    outros: { type: 'array', items: { type: 'string' } },
    ilegivel: { type: 'array', items: { type: 'string' }, description: 'Partes que não dá para ler com certeza' },
    remover: { type: 'array', items: { type: 'string' }, description: 'Elementos que devem sair para caber em 12 x 35 mm' },
    classificacao: { type: 'string', enum: ['APROVADA', 'APROVADA COM AJUSTES', 'REPROVADA PARA IMPRESSÃO'] },
    observacoes: { type: 'string', description: 'Parecer técnico curto, em português' }
  },
  required: ['nome', 'simbolo', 'simbolo_cabe', 'slogan', 'telefone', 'whatsapp', 'instagram', 'site', 'outros', 'ilegivel', 'remover', 'classificacao', 'observacoes']
};

async function lerJson(r, quem) {
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) {
    const m = j && j.error ? (j.error.message || j.error.code) : t.slice(0, 300);
    if (r.status === 401) throw new Error('chave da OpenAI inválida (confira OPENAI_API_KEY na Vercel)');
    if (r.status === 429) throw new Error('sem créditos ou limite da OpenAI atingido: ' + m);
    throw new Error(quem + ' respondeu ' + r.status + ': ' + m);
  }
  return j;
}

// tamanho de saída mais perto da proporção da logo
const tamanho = r => (r > 1.2 ? '1536x1024' : r < 0.83 ? '1024x1536' : '1024x1024');
async function editar(chave, buf, mime, prompt, q, size) {
  const form = new FormData(), modelo = MODELO_IMG();
  form.append('model', modelo);
  form.append('image', new Blob([buf], { type: mime }), mime.includes('png') ? 'logo.png' : 'logo.jpg');
  form.append('prompt', prompt.slice(0, 31000));
  form.append('size', size);
  form.append('quality', q);
  if (/^gpt-image-1/.test(modelo)) form.append('background', 'transparent'); // os gpt-image-2 não fazem fundo transparente (o sistema tira o branco depois)
  form.append('output_format', 'png');
  if (/^gpt-image-1(\b|$)/.test(modelo) && !/mini/.test(modelo)) form.append('input_fidelity', 'high');
  const r = await fetch(API + 'images/edits', { method: 'POST', headers: { Authorization: 'Bearer ' + chave }, body: form });
  const j = await lerJson(r, 'OpenAI');
  const b64 = j && j.data && j.data[0] && j.data[0].b64_json;
  if (!b64) throw new Error('a OpenAI não devolveu imagem');
  return 'data:image/png;base64,' + b64;
}

const ACHATAR = {
  preta: 'Recrie EXATAMENTE a mesma logo desta imagem como arte 2D chapada para serigrafia: as mesmas letras, a mesma fonte, a mesma grafia, as mesmas proporções, o mesmo espaçamento e a mesma posição de cada elemento. Tudo preenchido em preto 100% sólido (#000000) sobre fundo transparente. Sem sombra, relevo, bisel, brilho, reflexo, degradê, textura, contorno extra, perspectiva ou efeito 3D. Não adicione, não remova e não corrija nenhum texto, letra ou elemento. Não crie símbolos novos. A logo inteira deve caber na imagem, centralizada, com uma pequena margem.',
  cores: 'Recrie EXATAMENTE a mesma logo desta imagem como arte 2D chapada para impressão: as mesmas letras, a mesma fonte, a mesma grafia, as mesmas proporções, o mesmo espaçamento e a mesma posição de cada elemento. Cada elemento preenchido com a sua cor original da marca, como uma cor chapada única (sem tons intermediários), sobre fundo transparente. Sem sombra, relevo, bisel, brilho, reflexo, degradê, textura, contorno extra, perspectiva ou efeito 3D. Não adicione, não remova e não corrija nenhum texto, letra ou elemento. A logo inteira deve caber na imagem, centralizada, com uma pequena margem.'
};
const PADROES = {
  A: 'PADRÃO A (nome + contato): o nome da empresa em cima, ocupando a largura; embaixo, centralizados, o texto curto (se houver) e a linha de contato. Sem o símbolo.',
  B: 'PADRÃO B (símbolo + nome + contato): o símbolo principal simplificado à esquerda, com a altura total da arte; à direita, o nome da empresa em cima e a linha de contato embaixo, alinhados ao símbolo.',
  C: 'PADRÃO C (só o nome): somente o nome da empresa, ocupando toda a área. Sem símbolo, sem contato, sem slogan e sem nenhum outro texto.'
};

function textoSaida(j) {
  if (j.output_text) return j.output_text;
  for (const it of j.output || []) for (const c of it.content || []) if (c.type === 'output_text' && c.text) return c.text;
  throw new Error('a OpenAI não devolveu o parecer');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  const chave = process.env.OPENAI_API_KEY;
  if (!chave) return res.status(500).json({ erro: 'A chave da OpenAI (OPENAI_API_KEY) não está configurada na Vercel.' });
  try {
    const corpo = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const m = String(corpo.imagem || '').match(/^data:(image\/[\w+.-]+);base64,(.*)$/);
    if (!m) return res.status(400).json({ erro: 'Imagem não enviada ou em formato inválido.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 4800000) return res.status(413).json({ erro: 'Imagem muito grande (máximo 5 MB).' });
    const auth = { Authorization: 'Bearer ' + chave };

    if (corpo.acao === 'analisar') {
      const r = await fetch(API + 'responses', {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth),
        body: JSON.stringify({
          model: MODELO_TXT(), instructions: INSTRUCOES, reasoning: /^(gpt-5|o\d)/.test(MODELO_TXT()) ? { effort: 'low' } : undefined,
          input: [{ role: 'user', content: [
            { type: 'input_text', text: 'Faça só as Etapas 1 e 2 e a classificação do item 9 para esta logo, considerando a área de 12 x 35 mm' + (PADROES[corpo.padrao] ? ' e o ' + PADROES[corpo.padrao] : '') + '. Responda no formato pedido. Não invente nada que não esteja visível; o que não der para ler vai em "ilegivel".' + (corpo.obs ? ' Observação do atendente sobre o que considerar da logo: ' + String(corpo.obs).slice(0, 400) : '') },
            { type: 'input_image', image_url: corpo.imagem, detail: 'high' }
          ] }],
          text: { format: { type: 'json_schema', name: 'parecer_twist_clean', schema: ESQUEMA, strict: true } }
        })
      });
      const j = await lerJson(r, 'OpenAI');
      return res.status(200).json({ parecer: JSON.parse(textoSaida(j)), custo: CUSTO.analisar });
    }

    if (corpo.acao === 'tratar') {
      const q = ['low', 'medium', 'high'].includes(corpo.qualidade) ? corpo.qualidade : 'medium';
      const limpa = s => String(s || '').replace(/["\n\r]/g, ' ').trim().slice(0, 80);
      const pad = PADROES[corpo.padrao] ? corpo.padrao : 'A';
      const nome = limpa(corpo.nome), contato = pad === 'C' ? '' : limpa(corpo.contato), texto = pad === 'C' ? '' : limpa(corpo.texto), tipo = corpo.tipoContato || '';
      const obs = String(corpo.obs || '').replace(/[\r]/g, ' ').trim().slice(0, 400);
      const linhas = [PADROES[pad]];
      if (nome) linhas.push(`Nome da empresa, com esta grafia exata e o lettering original da logo: "${nome}".`);
      if (texto) linhas.push(`Logo abaixo do nome, uma linha curta em fonte simples e espaçada: "${texto}".`);
      if (contato && tipo !== 'nenhum') linhas.push(tipo === 'zap' ? `Linha de contato: ícone simplificado do WhatsApp e o número exatamente assim: "${contato}".`
        : tipo === 'insta' ? `Linha de contato: o Instagram exatamente assim: "${contato}", centralizado e com a mesma largura visual da composição.`
        : `Linha de contato, exatamente assim: "${contato}".`);
      if (!contato || tipo === 'nenhum') linhas.push('Não coloque telefone, WhatsApp, Instagram nem site.');
      if (obs) linhas.push(`Observação do atendente sobre o que considerar desta logo (siga, desde que respeite as regras acima): ${obs}`);
      const prompt = INSTRUCOES + '\n\n## PEDIDO DESTA LOGO\n' +
        'Execute as Etapas 3 e 4 nesta imagem e gere a arte final. Composição horizontal, centralizada, na proporção de 35 de largura por 12 de altura, ocupando a largura da imagem. ' +
        'Preto 100% chapado (#000000) sobre fundo transparente, sem nenhum outro tom de cinza ou cor. ' +
        'Letras separadas umas das outras (um L ao lado de um i não pode virar U), espaços internos das letras e números abertos (a perna do 9 e do 6 não pode fechar). ' +
        linhas.join(' ') + ' Não escreva mais nenhum texto além desses.';
      return res.status(200).json({ imagem: await editar(chave, buf, m[1], prompt, q, '1536x1024'), custo: CUSTO.tratar[q] });
    }

    if (corpo.acao === 'achatar') {
      const q = ['low', 'medium', 'high'].includes(corpo.qualidade) ? corpo.qualidade : 'medium';
      const prompt = ACHATAR[corpo.cor === 'cores' ? 'cores' : 'preta'];
      return res.status(200).json({ imagem: await editar(chave, buf, m[1], prompt, q, tamanho(Number(corpo.proporcao) || 1)), custo: CUSTO.achatar[q] });
    }
    return res.status(400).json({ erro: 'Ação desconhecida: ' + corpo.acao });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha na OpenAI: ' + (e && e.message ? e.message : e) });
  }
};
