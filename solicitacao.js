// Funcao da Vercel: ponte entre a pagina de Solicitacoes e a planilha Google (Apps Script).
// A URL do Apps Script e o codigo de seguranca ficam so no servidor (variaveis de ambiente da Vercel):
//   SOLICITACOES_URL    -> URL do app da web do Apps Script (termina em /exec)
//   SOLICITACOES_TOKEN  -> o mesmo codigo colocado em TOKEN nas Propriedades do script
//
// GET               -> { vendedores: [...] }  (lista da aba "Vendedores" da planilha)
// POST JSON {...}   -> { ok, numero, linkLogo }  (grava a solicitacao e salva a logo no Drive)

const lerJson = async r => {
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) {
    throw new Error('a planilha não respondeu direito (confira se o Apps Script foi publicado como "Qualquer pessoa"): ' + t.slice(0, 160));
  }
};

module.exports = async (req, res) => {
  const url = process.env.SOLICITACOES_URL, token = process.env.SOLICITACOES_TOKEN || '';
  if (!url) return res.status(500).json({ erro: 'A planilha ainda não foi ligada: falta SOLICITACOES_URL nas variáveis da Vercel.' });
  try {
    if (req.method === 'GET') {
      const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'acao=vendedores&token=' + encodeURIComponent(token), { redirect: 'follow' });
      const j = await lerJson(r);
      if (j.erro) return res.status(400).json(j);
      res.setHeader('Cache-Control', 's-maxage=60');
      return res.status(200).json(j);
    }
    if (req.method !== 'POST') return res.status(405).json({ erro: 'Use GET ou POST.' });
    const c = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const falta = ['vendedor', 'cliente', 'produto', 'cor', 'padrao', 'impressao', 'logo'].filter(k => !String(c[k] || '').trim());
    if (falta.length) return res.status(400).json({ erro: 'Faltou preencher: ' + falta.join(', ') });
    if (!/^data:(image\/[\w+.-]+|application\/pdf);base64,/.test(c.logo)) return res.status(400).json({ erro: 'A logo precisa ser imagem (PNG, JPG, SVG) ou PDF.' });
    if (c.logo.length > 4300000) return res.status(413).json({ erro: 'Logo muito grande: envie um arquivo de até 3 MB.' });
    const corpo = {
      token, acao: 'nova',
      vendedor: String(c.vendedor).slice(0, 80), cliente: String(c.cliente).slice(0, 120),
      linha: String(c.linha || '').slice(0, 40), produto: String(c.produto).slice(0, 600), cor: String(c.cor).slice(0, 1500),
      padrao: String(c.padrao).slice(0, 80), impressao: String(c.impressao).slice(0, 40),
      obs: String(c.obs || '').slice(0, 1000), logo: c.logo, nomeArquivo: String(c.nomeArquivo || 'logo').slice(0, 120)
    };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' });
    const j = await lerJson(r);
    if (j.erro) return res.status(400).json(j);
    return res.status(200).json(j);
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao falar com a planilha: ' + (e && e.message ? e.message : e) });
  }
};
