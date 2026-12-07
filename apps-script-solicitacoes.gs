/**
 * TWIST · SOLICITAÇÕES DOS VENDEDORES → PLANILHA GOOGLE
 * Cole este código em: Planilha > Extensões > Apps Script (apague o que estiver lá).
 *
 * 1) Em "Configurações do projeto" (engrenagem) > Propriedades do script, crie:
 *      TOKEN = um código qualquer, ex.: twist-2026-xyz  (o mesmo vai na Vercel em SOLICITACOES_TOKEN)
 * 2) Rode uma vez a função "configurar" (botão Executar) e autorize com a sua conta Google.
 *    Ela cria as abas "Solicitações" e "Vendedores" e a pasta das logos no Drive.
 * 3) Implantar > Nova implantação > tipo "App da Web"
 *      Executar como: Eu   ·   Quem pode acessar: Qualquer pessoa
 *    Copie a URL (termina em /exec) e coloque na Vercel em SOLICITACOES_URL.
 * 4) Escreva os nomes dos vendedores na aba "Vendedores", um por linha, a partir da linha 2.
 *
 * Se mudar este código depois: Implantar > Gerenciar implantações > editar (lápis) > Versão: Nova versão
 * (a URL continua a mesma, não precisa mexer na Vercel).
 */

const ABA = 'Solicitações';
const ABA_VEND = 'Vendedores';
const PASTA = 'Twist · Logos das solicitações';
const CAB = ['Nº', 'Data', 'Vendedor', 'Cliente', 'Linha', 'Garrafas', 'Garrafas e cores', 'Padrão da arte', 'Impressão', 'Observação', 'Logos (Drive)', 'Status', 'Responsável', 'Observação da arte'];

function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ABA) || ss.insertSheet(ABA);
  if (sh.getLastRow() === 0) {
    sh.appendRow(CAB);
    sh.getRange(1, 1, 1, CAB.length).setFontWeight('bold').setBackground('#c8102e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    const st = SpreadsheetApp.newDataValidation().requireValueInList(['Nova', 'Em arte', 'Aguardando cliente', 'Aprovada', 'Cancelada'], true).build();
    sh.getRange(2, 12, 1000, 1).setDataValidation(st);
  }
  let v = ss.getSheetByName(ABA_VEND) || ss.insertSheet(ABA_VEND);
  if (v.getLastRow() === 0) { v.appendRow(['Vendedor']); v.getRange('A1').setFontWeight('bold'); v.appendRow(['Exemplo: troque pelos nomes']); }
  pasta_();
}

function pasta_() {
  const it = DriveApp.getFoldersByName(PASTA);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PASTA);
}

function tokenOk_(t) {
  const certo = PropertiesService.getScriptProperties().getProperty('TOKEN') || '';
  return !certo || t === certo;
}

function saida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!tokenOk_(p.token)) return saida_({ erro: 'Código de segurança (TOKEN) não confere.' });
  if (p.acao === 'lista') {                                  // painel de demandas: linhas do mês (mes=AAAA-MM) ou todas
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA);
    if (!sh || sh.getLastRow() < 2) return saida_({ itens: [] });
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, CAB.length).getValues(), tz = Session.getScriptTimeZone();
    const itens = v.filter(r => r[0]).map(r => {
      const d = r[1] instanceof Date ? r[1] : new Date(r[1]);
      return { numero: r[0], data: Utilities.formatDate(d, tz, "yyyy-MM-dd'T'HH:mm"), vendedor: r[2], cliente: r[3], linha: r[4], produto: r[5], cor: r[6],
               padrao: r[7], impressao: r[8], obs: r[9], logo: r[10], status: r[11] || 'Nova', responsavel: r[12], obsArte: r[13] };
    }).filter(x => !p.mes || x.data.slice(0, 7) === p.mes);
    return saida_({ itens: itens });
  }
  if (p.acao === 'vendedores') {
    const v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_VEND);
    const nomes = v && v.getLastRow() > 1 ? v.getRange(2, 1, v.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim()).filter(Boolean) : [];
    return saida_({ vendedores: nomes });
  }
  return saida_({ ok: true });
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const c = JSON.parse(e.postData.contents);
    if (!tokenOk_(c.token)) return saida_({ erro: 'Código de segurança (TOKEN) não confere.' });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(ABA);
    if (!sh) return saida_({ erro: 'Rode a função "configurar" no Apps Script primeiro.' });
    if (c.acao === 'status') {                              // painel de demandas: muda status / responsável / observação da arte
      const nums = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
      const i = nums.indexOf(String(c.numero)); if (i < 0) return saida_({ erro: 'Solicitação ' + c.numero + ' não encontrada.' });
      const lin = i + 2;
      if (c.status !== undefined) sh.getRange(lin, 12).setValue(c.status);
      if (c.responsavel !== undefined) sh.getRange(lin, 13).setValue(c.responsavel);
      if (c.obsArte !== undefined) sh.getRange(lin, 14).setValue(c.obsArte);
      return saida_({ ok: true });
    }
    const numero = 'SOL-' + String(Math.max(1, sh.getLastRow())).padStart(4, '0');
    // logos no Drive, com o número, o cliente e o nº da logo no nome do arquivo
    const lista = c.logos && c.logos.length ? c.logos : [{ logo: c.logo, nomeArquivo: c.nomeArquivo || 'logo' }];
    const links = lista.map((l, i) => {
      const m = String(l.logo).match(/^data:([^;]+);base64,(.*)$/);
      const ext = (String(l.nomeArquivo).match(/\.[a-z0-9]{2,4}$/i) || [''])[0] || ({ 'image/png': '.png', 'image/jpeg': '.jpg', 'image/svg+xml': '.svg', 'application/pdf': '.pdf' }[m[1]] || '');
      const nome = (numero + ' - ' + c.cliente + (lista.length > 1 ? ' - logo ' + (i + 1) : '')).replace(/[\\/:*?"<>|]/g, '-') + ext;
      return pasta_().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nome)).getUrl();
    });
    sh.appendRow([numero, new Date(), c.vendedor, c.cliente, c.linha, c.produto, c.cor, c.padrao, c.impressao, c.obs, links.join('\n'), 'Nova', '', '']);
    return saida_({ ok: true, numero: numero, linkLogo: links[0] });
  } catch (err) {
    return saida_({ erro: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}
