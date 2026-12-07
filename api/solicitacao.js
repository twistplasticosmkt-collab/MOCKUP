// Funcao da Vercel: ponte entre a pagina de Solicitacoes e a planilha Google (Apps Script).
// A URL do Apps Script e o codigo de seguranca ficam so no servidor (variaveis de ambiente da Vercel):
//   SOLICITACOES_URL    -> URL do app da web do Apps Script (termina em /exec)
//   SOLICITACOES_TOKEN  -> o mesmo codigo colocado em TOKEN nas Propriedades do script
//
// GET               -> { vendedores: [...] }  (lista da aba "Vendedores" da planilha)
// GET ?acao=lista&mes=AAAA-MM -> { itens: [...] }  (painel de demandas)
// POST {acao:'status', numero, status?, responsavel?, obsArte?} -> { ok }
// POST JSON {...}   -> { ok, numero, linkLogo }  (grava a solicitacao e salva as logos no Drive)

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
      const q = req.query || {}, acao = q.acao === 'lista' ? 'lista' : 'vendedores', mes = /^\d{4}-\d{2}$/.test(q.mes || '') ? '&mes=' + q.mes : '';
      const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'acao=' + acao + mes + '&token=' + encodeURIComponent(token), { redirect: 'follow' });
      const j = await lerJson(r);
      if (j.erro) return res.status(400).json(j);
      res.setHeader('Cache-Control', acao === 'lista' ? 'no-store' : 's-maxage=60');
      return res.status(200).json(j);
    }
    if (req.method !== 'POST') return res.status(405).json({ erro: 'Use GET ou POST.' });
    const c = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (c.acao === 'status') {                      // painel de demandas
      const corpo = { token, acao: 'status', numero: String(c.numero || '') };
      for (const k of ['status', 'responsavel', 'obsArte']) if (c[k] !== undefined) corpo[k] = String(c[k]).slice(0, 500);
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' });
      const j = await lerJson(r); return res.status(j.erro ? 400 : 200).json(j);
    }
    // uma ou várias logos: logos [{logo, nomeArquivo}] (ou o campo antigo logo/nomeArquivo)
    const logos = Array.isArray(c.logos) && c.logos.length ? c.logos : (c.logo ? [{ logo: c.logo, nomeArquivo: c.nomeArquivo }] : []);
    const falta = ['vendedor', 'cliente', 'produto', 'cor', 'padrao', 'impressao'].filter(k => !String(c[k] || '').trim());
    if (!logos.length) falta.push('logo');
    if (falta.length) return res.status(400).json({ erro: 'Faltou preencher: ' + falta.join(', ') });
    if (logos.length > 10) return res.status(400).json({ erro: 'Mande no máximo 10 logos por solicitação.' });
    if (logos.some(l => !/^data:(image\/[\w+.-]+|application\/pdf);base64,/.test(String(l.logo || '')))) return res.status(400).json({ erro: 'As logos precisam ser imagem (PNG, JPG, SVG) ou PDF.' });
    if (logos.reduce((a, l) => a + l.logo.length, 0) > 4300000) return res.status(413).json({ erro: 'Logos muito grandes: até 3 MB no total.' });
    const corpo = {
      token, acao: 'nova',
      vendedor: String(c.vendedor).slice(0, 80), cliente: String(c.cliente).slice(0, 120),
      linha: String(c.linha || '').slice(0, 40), produto: String(c.produto).slice(0, 600), cor: String(c.cor).slice(0, 1500),
      padrao: String(c.padrao).slice(0, 80), impressao: String(c.impressao).slice(0, 40),
      obs: String(c.obs || '').slice(0, 1000), logos: logos.map((l, i) => ({ logo: l.logo, nomeArquivo: String(l.nomeArquivo || `logo ${i + 1}`).slice(0, 120) }))
    };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' });
    const j = await lerJson(r);
    if (j.erro) return res.status(400).json(j);
    return res.status(200).json(j);
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao falar com a planilha: ' + (e && e.message ? e.message : e) });
  }
};
