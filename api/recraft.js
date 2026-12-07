// Funcao da Vercel: ponte entre o Twist Logo AI e a API da Recraft.
// A chave fica so aqui no servidor (variavel de ambiente da Vercel), nunca no navegador:
//   RECRAFT_API_KEY -> token da API da Recraft (recraft.ai > conta > API)
//
// Recebe POST JSON { acao, imagem (data URL), cor?, forca? } e devolve JSON:
//   acao "achatar"   -> redesenha a logo 2D chapada (image-to-image)   ~US$ 0,04
//   acao "fundo"     -> remove o fundo                                ~US$ 0,011
//   acao "ampliar"   -> crisp upscale                                 ~US$ 0,004
//   acao "vetorizar" -> SVG                                           ~US$ 0,011
// Resposta: { imagem: "data:image/png;base64,..." } ou { svg: "<svg ...>" }

const BASE = 'https://external.api.recraft.ai/v1/images/';

const PROMPT = {
  preta: 'Flat 2D logo artwork for screen printing. Recreate exactly the same logo: the same letters, the same font, the same proportions, spacing and layout. Every letter and symbol filled with solid 100% black, on a plain pure white background. No shadow, no highlight, no bevel, no emboss, no 3D effect, no gloss, no reflection, no texture, no outline, no gradient. Do not add, remove or change any element or text.',
  // regras da documentação Twist Clean Logo Designer (área pequena de serigrafia)
  clean: 'Redraw this logo for screen printing in a tiny 35 x 12 mm area. Keep ONLY the company name, with its exact spelling and the same letter style; a small leaf or ornament that is attached to the name may stay. Remove the emblem, circle, drops, waves, slogans, phone numbers, addresses, websites, social media and any small text. Keep clear space between every letter (letters must never touch: an L next to an i must not look like a U), thicken thin strokes, keep the inner spaces of letters open. Solid 100% black on a plain pure white background, flat 2D, no shadow, no gradient, no texture. Do not add any new element, word, line or ornament.',
  cores: 'Flat 2D logo artwork for printing. Recreate exactly the same logo: the same letters, the same font, the same proportions, spacing and layout. Each letter and symbol filled with its own original brand color as one flat solid color, on a plain pure white background. No shadow, no highlight, no bevel, no emboss, no 3D effect, no gloss, no reflection, no texture, no gradient. Do not add, remove or change any element or text.'
};
const NEGATIVO = '3d, bevel, emboss, shadow, drop shadow, glow, gradient, gloss, reflection, texture, wall, photo, perspective, extra text, new letters';

async function lerResposta(r) {
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch (e) { /* resposta nao e JSON */ }
  if (!r.ok) throw new Error('Recraft respondeu ' + r.status + ': ' + (j && (j.message || j.error || j.code) ? (j.message || j.error || j.code) : t.slice(0, 300)));
  // formatos possiveis: {image:{url|b64_json}} ou {data:[{url|b64_json}]}
  const item = j && (j.image || (j.data && j.data[0]));
  if (!item) throw new Error('Resposta inesperada da Recraft.');
  return item;
}

async function baixar(item, tipo) {
  if (item.b64_json) return Buffer.from(item.b64_json, 'base64');
  if (item.url) { const r = await fetch(item.url); if (!r.ok) throw new Error('Nao consegui baixar o resultado (' + r.status + ').'); return Buffer.from(await r.arrayBuffer()); }
  throw new Error('A Recraft nao devolveu imagem.');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  const chave = process.env.RECRAFT_API_KEY;
  if (!chave) return res.status(500).json({ erro: 'A chave da Recraft (RECRAFT_API_KEY) não está configurada na Vercel.' });
  try {
    const corpo = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const acao = corpo.acao;
    if (!corpo.imagem) return res.status(400).json({ erro: 'Imagem não enviada.' });
    const m = String(corpo.imagem).match(/^data:(image\/[\w+.-]+);base64,(.*)$/);
    if (!m) return res.status(400).json({ erro: 'Imagem em formato inválido.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 4800000) return res.status(413).json({ erro: 'Imagem muito grande (máximo 5 MB).' });
    const arquivo = new Blob([buf], { type: m[1] }), nomeArq = m[1].includes('png') ? 'logo.png' : 'logo.jpg';
    const auth = { Authorization: 'Bearer ' + chave };

    if (acao === 'achatar') {
      const form = new FormData();
      form.append('image', arquivo, nomeArq);
      let prompt = PROMPT[corpo.cor === 'cores' || corpo.cor === 'clean' ? corpo.cor : 'preta'];
      if (corpo.cor === 'clean') {
        // padrões da Linha Clean: A nome (o sistema põe o contato), B símbolo + nome, C só o nome
        if (corpo.padrao === 'B') prompt = 'Redraw this logo for screen printing in a tiny 35 x 12 mm horizontal area. Keep ONLY the main symbol (simplified, bold, no thin details) on the left and the company name on the right, with its exact spelling and the same letter style. Remove slogans, phone numbers, websites, social media and any small text. Keep clear space between every letter, keep the inner spaces of letters open. Solid 100% black on a plain pure white background, flat 2D, no shadow, no gradient. Do not add any new element or word.';
        const nome = String(corpo.nome || '').replace(/["\r\n]+/g, ' ').trim().slice(0, 60);
        if (nome) prompt += ` The company name is exactly "${nome}": keep this exact spelling, letter by letter.`;
        const obs = String(corpo.obs || '').replace(/[\r\n]+/g, ' ').trim();
        if (obs) prompt = (prompt + ' Note from the operator about what to keep: ' + obs).slice(0, 990);
      }
      form.append('prompt', prompt);
      form.append('negative_prompt', NEGATIVO);
      form.append('strength', String(Math.min(0.95, Math.max(0.05, Number(corpo.forca) || 0.55))));
      form.append('style', corpo.estilo || 'digital_illustration');
      form.append('model', 'recraftv3');
      form.append('response_format', 'b64_json');
      const item = await lerResposta(await fetch(BASE + 'imageToImage', { method: 'POST', headers: auth, body: form }));
      const out = await baixar(item);
      return res.status(200).json({ imagem: 'data:image/png;base64,' + out.toString('base64'), custo: 0.04 });
    }

    const rota = { fundo: 'removeBackground', ampliar: 'crispUpscale', vetorizar: 'vectorize' }[acao];
    if (!rota) return res.status(400).json({ erro: 'Ação desconhecida: ' + acao });
    const form = new FormData();
    form.append('file', arquivo, nomeArq);
    form.append('response_format', 'b64_json');
    const item = await lerResposta(await fetch(BASE + rota, { method: 'POST', headers: auth, body: form }));
    const out = await baixar(item);
    const custo = { fundo: 0.011, ampliar: 0.004, vetorizar: 0.011 }[acao];
    if (acao === 'vetorizar') return res.status(200).json({ svg: out.toString('utf8'), custo });
    return res.status(200).json({ imagem: 'data:image/png;base64,' + out.toString('base64'), custo });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha na Recraft: ' + (e && e.message ? e.message : e) });
  }
};
