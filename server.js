const express = require('express');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync('loja.db');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, user TEXT UNIQUE COLLATE NOCASE, senha TEXT, admin INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER, expira INTEGER);
CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY, nome TEXT, categoria TEXT, preco INTEGER, imagem TEXT, descricao TEXT, ativo INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, uid INTEGER, itens TEXT, total INTEGER, status TEXT DEFAULT 'pendente', data TEXT);
CREATE TABLE IF NOT EXISTS config(chave TEXT PRIMARY KEY, valor TEXT);
`);
// colunas novas (dá erro se já existirem, e tudo bem)
for (const c of ['key', 'usado_por', 'nick']) { try { db.exec(`ALTER TABLE orders ADD COLUMN ${c} TEXT`); } catch {} }
for (const c of ['formato', 'tamanho']) { try { db.exec(`ALTER TABLE items ADD COLUMN ${c} TEXT`); } catch {} }
for (const c of ['email', 'mp_id', 'mp_codigo', 'mp_qr']) { try { db.exec(`ALTER TABLE orders ADD COLUMN ${c} TEXT`); } catch {} }
const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

// senhas nunca são salvas em texto puro
const hash = (s, salt = crypto.randomBytes(16).toString('hex')) =>
  salt + ':' + crypto.scryptSync(s, salt, 32).toString('hex');
const confere = (s, h) => crypto.timingSafeEqual(Buffer.from(hash(s, h.split(':')[0])), Buffer.from(h));

if (!get('SELECT 1 FROM users WHERE admin=1')) {
  const senha = crypto.randomBytes(6).toString('hex');
  run('INSERT INTO users(user,senha,admin) VALUES(?,?,1)', 'admin', hash(senha));
  console.log(`\n  ADMIN CRIADO -> usuario: admin  senha: ${senha}  (anote!)\n`);
}

// senha que só o servidor do jogo conhece
run('INSERT OR IGNORE INTO config VALUES(?,?)', 'segredo', crypto.randomBytes(24).toString('hex'));
console.log('Segredo do jogo (não mostre a ninguém):', get("SELECT valor FROM config WHERE chave='segredo'").valor);

// o token fica numa variável de ambiente, nunca no código
const MP = process.env.MP_TOKEN;
async function mp(caminho, corpo, chaveUnica) {
  const r = await fetch('https://api.mercadopago.com/v1/payments' + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + MP, 'Content-Type': 'application/json', ...(chaveUnica && { 'X-Idempotency-Key': chaveUnica }) },
    body: corpo && JSON.stringify(corpo),
  });
  const d = await r.json();
  if (!r.ok) throw new Error('Mercado Pago: ' + r.status + ' ' + d.message);
  return d;
}
const novaKey = () => Array.from({ length: 12 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[crypto.randomInt(26)]).join('');
// pergunta ao Mercado Pago; se aprovou o valor certo, marca pago e cria a key
async function conferir(o) {
  if (!MP || !o.mp_id || o.status !== 'pendente') return;
  try {
    const d = await mp('/' + o.mp_id);
    if (d.status === 'approved' && Math.round(d.transaction_amount * 100) === o.total)
      run("UPDATE orders SET status='pago', key=COALESCE(key,?) WHERE id=? AND status='pendente'", novaKey(), o.id);
  } catch (e) { console.error(e.message); }
}
// confere os pedidos recentes mesmo com a página do cliente fechada
setInterval(async () => {
  for (const o of db.prepare("SELECT * FROM orders WHERE status='pendente' AND mp_id IS NOT NULL ORDER BY id DESC LIMIT 30").all()) await conferir(o);
}, 30000);

const app = express();
app.use(express.json({ limit: '3mb' }));
app.use(express.static(__dirname + '/public', { setHeaders: r => r.setHeader('Cache-Control', 'no-store') }));

app.use((req, res, next) => {
  const token = /sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];
  req.token = token;
  req.user = token && get('SELECT u.id,u.user,u.admin FROM sessions s JOIN users u ON u.id=s.uid WHERE token=? AND expira>?', token, Date.now());
  next();
});
const logado = (req, res, next) => req.user ? next() : res.status(401).json({ erro: 'Entre na sua conta para continuar.' });
const admin = (req, res, next) => req.user?.admin ? next() : res.status(403).json({ erro: 'Acesso só para administradores.' });
const erro = (res, msg) => res.status(400).json({ erro: msg });

function entrar(res, uid) {
  const token = crypto.randomBytes(32).toString('hex');
  run('INSERT INTO sessions VALUES(?,?,?)', token, uid, Date.now() + 7 * 864e5);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'strict', maxAge: 7 * 864e5 });
  res.json({ ok: true });
}
app.post('/api/registrar', (req, res) => {
  const user = String(req.body.user || '').trim(), senha = String(req.body.senha || '');
  if (!/^\w{3,20}$/.test(user)) return erro(res, 'Use seu nick do Roblox (3 a 20 letras, números ou _).');
  if (senha.length < 8) return erro(res, 'A senha precisa de pelo menos 8 caracteres.');
  if (get('SELECT 1 FROM users WHERE user=?', user)) return erro(res, 'Esse nick já tem conta.');
  entrar(res, run('INSERT INTO users(user,senha) VALUES(?,?)', user, hash(senha)).lastInsertRowid);
});
const tentativas = new Map();
app.post('/api/entrar', (req, res) => {
  const t = tentativas.get(req.ip) || { n: 0, ate: Date.now() + 6e5 };
  if (Date.now() > t.ate) { t.n = 0; t.ate = Date.now() + 6e5; }
  if (++t.n > 10) return erro(res, 'Muitas tentativas. Espere 10 minutos.');
  tentativas.set(req.ip, t);
  const u = get('SELECT * FROM users WHERE user=?', String(req.body.user || '').trim());
  if (!u || !confere(String(req.body.senha || ''), u.senha)) return erro(res, 'Nick ou senha incorretos.');
  entrar(res, u.id);
});
app.post('/api/sair', (req, res) => { run('DELETE FROM sessions WHERE token=?', req.token || ''); res.clearCookie('sid'); res.json({ ok: true }); });

const config = () => Object.fromEntries(all('SELECT * FROM config').map(c => [c.chave, c.valor]));
app.get('/api/inicio', (req, res) => {
  const { pix, segredo, ...publica } = config();
  res.json({ user: req.user || null, config: { ...publica, automatico: !!MP }, itens: req.user ? all(`SELECT * FROM items ${req.user.admin ? '' : 'WHERE ativo=1'} ORDER BY categoria, preco`) : [] });
});

// pergunta ao Roblox se o nick existe
async function contaRoblox(nick) {
  const r = await fetch('https://users.roblox.com/v1/usernames/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usernames: [String(nick)] }) });
  return (await r.json()).data?.[0];
}
app.get('/api/roblox/:nick', logado, async (req, res) => {
  try {
    const u = await contaRoblox(req.params.nick);
    if (!u) return erro(res, 'Não achei essa conta no Roblox.');
    const f = await (await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png`)).json();
    res.json({ nick: u.name, nome: u.displayName, foto: f.data?.[0]?.imageUrl || '' });
  } catch { erro(res, 'O Roblox não respondeu. Tente de novo.'); }
});

// o preço vem SEMPRE do banco, nunca do navegador
app.post('/api/pedidos', logado, (req, res) => {
  const nick = String(req.body.nick || '').trim();
  if (!/^\w{3,20}$/.test(nick)) return erro(res, 'Verifique o nick que vai receber.');
  const email = String(req.body.email || '').trim();
  if (MP && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro(res, 'Digite um e-mail válido.');
  const lista = Array.isArray(req.body.itens) ? req.body.itens.slice(0, 50) : [];
  const itens = [];
  for (const { id, qtd } of lista) {
    const i = get('SELECT id,nome,preco FROM items WHERE id=? AND ativo=1', Number(id));
    if (!i || !Number.isInteger(qtd) || qtd < 1 || qtd > 99) return erro(res, 'Um item do carrinho não está disponível.');
    itens.push({ ...i, qtd });
  }
  if (!itens.length) return erro(res, 'Seu carrinho está vazio.');
  const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  const novo = run('INSERT INTO orders(uid,itens,total,data,nick) VALUES(?,?,?,?,?)', req.user.id, JSON.stringify(itens), total, new Date().toISOString(), nick);
  run('UPDATE orders SET email=? WHERE id=?', email, Number(novo.lastInsertRowid));
  res.json({ id: Number(novo.lastInsertRowid) });
});
// monta o "copia e cola" no padrão do Banco Central: código + tamanho + valor
function copiaECola(chave, centavos, pedido, loja) {
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const nome = loja.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 25) || 'LOJA';
  const txt = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave))
    + campo('52', '0000') + campo('53', '986') + campo('54', (centavos / 100).toFixed(2))
    + campo('58', 'BR') + campo('59', nome) + campo('60', 'BRASIL') + campo('62', campo('05', 'PEDIDO' + pedido)) + '6304';
  let crc = 0xFFFF; // dígito verificador (CRC16)
  for (const letra of txt) {
    crc ^= letra.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xFFFF;
  }
  return txt + crc.toString(16).toUpperCase().padStart(4, '0');
}
app.get('/api/pix/:id', logado, async (req, res) => {
  const o = get('SELECT * FROM orders WHERE id=?', Number(req.params.id));
  if (!o || (o.uid !== req.user.id && !req.user.admin) || o.status !== 'pendente') return erro(res, 'Pedido indisponível para pagamento.');
  if (MP) {
    try {
      if (!o.mp_id) {
        const d = await mp('', { transaction_amount: o.total / 100, description: 'Pedido ' + o.id, payment_method_id: 'pix', external_reference: String(o.id), payer: { email: o.email } }, 'pedido-' + o.id + '-' + o.data);
        const t = d.point_of_interaction.transaction_data;
        Object.assign(o, { mp_id: String(d.id), mp_codigo: t.qr_code, mp_qr: 'data:image/png;base64,' + t.qr_code_base64 });
        run('UPDATE orders SET mp_id=?, mp_codigo=?, mp_qr=? WHERE id=?', o.mp_id, o.mp_codigo, o.mp_qr, o.id);
      }
      return res.json({ codigo: o.mp_codigo, qr: o.mp_qr, total: o.total, itens: JSON.parse(o.itens) });
    } catch (e) { console.error(e.message); return erro(res, 'Não consegui gerar o Pix. Tente de novo.'); }
  }
  const { pix, nome = 'LOJA' } = config();
  if (!pix) return erro(res, 'A loja ainda não cadastrou a chave Pix.');
  const codigo = copiaECola(pix.trim(), o.total, o.id, nome);
  res.json({ codigo, qr: await QRCode.toDataURL(codigo, { width: 240, margin: 2 }), total: o.total, itens: JSON.parse(o.itens) });
});

app.get('/api/pedidos', logado, async (req, res) => {
  for (const o of all("SELECT * FROM orders WHERE uid=? AND status='pendente' AND mp_id IS NOT NULL ORDER BY id DESC LIMIT 5", req.user.id)) await conferir(o);
  const filtro = req.user.admin ? '' : 'WHERE o.uid=' + Number(req.user.id);
  res.json({ pix: config().pix || '', pedidos: all(`SELECT o.*, u.user FROM orders o JOIN users u ON u.id=o.uid ${filtro} ORDER BY o.id DESC`) });
});

app.post('/api/admin/item', admin, (req, res) => {
  const { id, nome, categoria, preco, imagem = '', descricao = '', ativo } = req.body;
  if (!nome || !categoria || !Number.isInteger(preco) || preco < 1) return erro(res, 'Preencha nome, categoria e preço.');
  const v = [String(nome), String(categoria), preco, String(imagem), String(descricao), ativo ? 1 : 0];
  if (id) run('UPDATE items SET nome=?,categoria=?,preco=?,imagem=?,descricao=?,ativo=? WHERE id=?', ...v, Number(id));
  else run('INSERT INTO items(nome,categoria,preco,imagem,descricao,ativo) VALUES(?,?,?,?,?,?)', ...v);
  // formato e tamanho de cada item (id novo = último criado)
  const alvo = id ? Number(id) : get('SELECT MAX(id) AS m FROM items').m;
  run('UPDATE items SET formato=?, tamanho=? WHERE id=?', ['1/1', '4/5'].includes(req.body.formato) ? req.body.formato : '', req.body.tamanho === 'grande' ? 'grande' : '', alvo);
  res.json({ ok: true });
});
app.delete('/api/admin/item/:id', admin, (req, res) => { run('DELETE FROM items WHERE id=?', Number(req.params.id)); res.json({ ok: true }); });
app.post('/api/admin/pedido/:id', admin, (req, res) => {
  if (!['pendente', 'pago', 'entregue', 'cancelado'].includes(req.body.status)) return erro(res, 'Status inválido.');
  run('UPDATE orders SET status=? WHERE id=?', req.body.status, Number(req.params.id));
  // pagou: cria a key (só uma vez por pedido)
  if (['pago', 'entregue'].includes(req.body.status))
    run('UPDATE orders SET key=? WHERE id=? AND key IS NULL', Array.from({ length: 12 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[crypto.randomInt(26)]).join(''), Number(req.params.id));
  res.json({ ok: true });
});
app.get('/api/admin/config', admin, (req, res) => res.json(config()));
app.post('/api/admin/config', admin, (req, res) => {
  for (const k of ['nome', 'slogan', 'pix', 'discord', 'termos', 'banner_capa', 'cor_principal', 'largura_card', 'proporcao_foto', 'altura_capa', 'largura_site'])
    run('INSERT OR REPLACE INTO config VALUES(?,?)', k, String(req.body[k] || ''));
  res.json({ ok: true });
});

// o jogo vai chamar isto quando o jogador digitar a key
app.post('/api/jogo/resgatar', (req, res) => {
  const { segredo, key, nick } = req.body;
  if (segredo !== config().segredo) return res.status(403).json({ erro: 'Segredo errado.' });
  const o = get("SELECT * FROM orders WHERE key=? AND status IN ('pago','entregue')", String(key || '').trim().toUpperCase());
  if (!o || !nick) return erro(res, 'Key inválida.');
  if (o.nick && o.nick.toLowerCase() !== String(nick).toLowerCase()) return erro(res, 'Essa key é de outra conta.');
  if (o.usado_por) return erro(res, 'Essa key já foi usada.');
  run("UPDATE orders SET usado_por=?, status='entregue' WHERE id=?", String(nick), o.id);
  res.json({ ok: true, itens: JSON.parse(o.itens) });
});

app.listen(3000, () => console.log('VERSÃO 13 - Loja no ar: http://localhost:3000'));
