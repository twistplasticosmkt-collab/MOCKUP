// Funcao da Vercel: recebe a logo do gerador e devolve o SVG vetorizado pelo Vectorizer.AI.
// A chave fica so aqui no servidor (variaveis de ambiente da Vercel), nunca no navegador.
//   VECTORIZER_API_ID      -> API Id
//   VECTORIZER_API_SECRET  -> API Secret
//   VECTORIZER_MODE        -> "test" (gratis, com marca d'agua) ou "production" (gasta credito)
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  const id = process.env.VECTORIZER_API_ID, secret = process.env.VECTORIZER_API_SECRET;
  if (!id || !secret) return res.status(500).json({ erro: 'As chaves do Vectorizer.AI não estão configuradas na Vercel.' });
  try {
    const corpo = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (!corpo.imagem) return res.status(400).json({ erro: 'Imagem não enviada.' });
    const buf = Buffer.from(String(corpo.imagem).replace(/^data:image\/\w+;base64,/, ''), 'base64');
    if (buf.length > 3500000) return res.status(413).json({ erro: 'Imagem muito grande para vetorizar.' });
    const form = new FormData();
    form.append('image', new Blob([buf], { type: 'image/png' }), 'logo.png');
    form.append('mode', process.env.VECTORIZER_MODE === 'production' ? 'production' : 'test');
    form.append('output.file_format', 'svg');
    const r = await fetch('https://api.vectorizer.ai/api/v1/vectorize', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') },
      body: form,
    });
    if (!r.ok) {
      const t = await r.text();
      return res.status(r.status).json({ erro: 'Vectorizer.AI respondeu ' + r.status + ': ' + t.slice(0, 300) });
    }
    const svg = await r.text();
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(svg);
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao vetorizar: ' + (e && e.message ? e.message : e) });
  }
};
