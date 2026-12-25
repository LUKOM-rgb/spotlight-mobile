// Converte o dump MySQL antigo em supabase/dados.sql, pronto a colar no SQL Editor.
// Uso: node supabase/gerar-dados.cjs ../SQL.sql
// O resultado tem emails e hashes de passwords: está no .gitignore e não deve ser partilhado.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const origem = process.argv[2];
if (!origem) {
  console.error('Uso: node supabase/gerar-dados.cjs <dump.sql>');
  process.exit(1);
}
const dump = fs.readFileSync(origem, 'utf8');
const ESCAPES = { n: '\n', r: '\r', t: '\t', 0: '' };

// Lê os valores dos INSERT de uma tabela do mysqldump.
function linhas(tabela, colunas) {
  const resultado = [];
  const inicio = new RegExp('INSERT INTO `' + tabela + '` VALUES ', 'g');
  while (inicio.exec(dump)) {
    let i = inicio.lastIndex;
    while (dump[i] === '(') {
      const valores = [];
      do {
        i++;
        let valor = '';
        if (dump[i] === "'") {
          for (i++; dump[i] !== "'"; i++) {
            if (dump[i] === '\\') {
              i++;
              valor += ESCAPES[dump[i]] ?? dump[i];
            } else valor += dump[i];
          }
          i++;
        } else {
          while (dump[i] !== ',' && dump[i] !== ')') valor += dump[i++];
          valor = valor === 'NULL' ? null : Number(valor);
        }
        valores.push(valor);
      } while (dump[i] === ',');
      if (valores.length !== colunas.length) throw new Error(`Colunas inesperadas em ${tabela}`);
      resultado.push(Object.fromEntries(colunas.map((c, n) => [c, valores[n]])));
      i++;
      if (dump[i] === ',') i++;
    }
  }
  return resultado;
}

const avisos = [];
const aviso = (n, texto) => n > 0 && avisos.push(`${n} ${texto}`);

const categorias = linhas('Categoria', ['categoria_id', 'nome_categoria']);
const todosArtistas = linhas('Artista', ['numero_licenca', 'validade_licenca', 'id_artista', 'categoria_id']);
const contas = linhas('Utilizador', [
  'id_utilizador', 'email', 'password', 'tipo', 'data_registo', 'nome_utilizador', 'numero_telemovel', 'id_artista',
]).sort((a, b) => a.id_utilizador - b.id_utilizador);
const todosSpots = linhas('Spot', ['id_spot', 'localizacao', 'longitude', 'latitude', 'abertura', 'fecho'])
  .sort((a, b) => a.id_spot - b.id_spot);
const todasReservas = linhas('Reserva', [
  'id_reserva', 'id_spot', 'id_artista', 'data_emissao', 'data_evento', 'hora_inicio', 'hora_fim',
]);
const todasOcorrencias = linhas('Ocorrencia', [
  'id_ocorrencia', 'data_ocorrencia', 'hora_ocorrencia', 'local_ocorrencia', 'descricao_ocorrencia',
  'estado_ocorrencia', 'id_utilizador', 'id_spot', 'data_envio',
]);
const todosSeguidores = linhas('Seguidor', ['id_utilizador', 'id_artista', 'data_inicio']);

// ---- Limpeza do que o novo esquema não aceita

const comConta = new Set(contas.map((c) => c.id_artista));
const existe = (l) => comConta.has(l.id_artista);
const artistas = todosArtistas.filter(existe);
const spots = todosSpots.filter((s) => Math.abs(s.latitude) <= 90 && Math.abs(s.longitude) <= 180);
const spotsValidos = new Set(spots.map((s) => s.id_spot));
const temSpot = (l) => spotsValidos.has(l.id_spot);
const reservas = todasReservas.filter((r) => existe(r) && temSpot(r));
const ocorrencias = todasOcorrencias.filter(temSpot);
const seguidores = todosSeguidores.filter(existe);
aviso(todosArtistas.length - artistas.length, 'artistas sem conta: não importados');
aviso(todosSpots.length - spots.length, 'spots com coordenadas impossíveis: não importados');
aviso(todasReservas.length - reservas.length, 'reservas desses artistas ou spots: não importadas');
aviso(todasOcorrencias.length - ocorrencias.length, 'ocorrências desses spots: não importadas');
aviso(todosSeguidores.length - seguidores.length, 'registos de seguidores desses artistas: não importados');

const nomes = new Set();
const telefones = new Set();
let nomesMudados = 0;
let telefonesRetirados = 0;
for (const c of contas) {
  c.auth_id = randomUUID();
  c.email = c.email.trim().toLowerCase();
  if (nomes.has(c.nome_utilizador.toLowerCase())) {
    c.nome_utilizador += `_${c.id_utilizador}`;
    nomesMudados++;
  }
  nomes.add(c.nome_utilizador.toLowerCase());
  const telefone = c.numero_telemovel;
  if (telefone !== null && (!/^\d{9}$/.test(telefone) || telefones.has(telefone))) {
    c.numero_telemovel = null;
    telefonesRetirados++;
  }
  telefones.add(telefone);
}
aviso(nomesMudados, 'nomes de utilizador repetidos: acrescentado _<id>');
aviso(telefonesRetirados, 'telemóveis repetidos ou inválidos: retirados');

const coordenadas = new Set();
let repetidos = 0;
let fechos = 0;
for (const s of spots) {
  const chave = `${s.latitude.toFixed(5)},${s.longitude.toFixed(5)}`;
  s.ativo = !coordenadas.has(chave);
  if (!s.ativo) repetidos++;
  coordenadas.add(chave);
  if (s.fecho >= '24:00:00') {
    s.fecho = '23:30:00';
    fechos++;
  }
}
aviso(repetidos, 'spots com coordenadas repetidas: importados como inativos');
aviso(fechos, 'spots com fecho depois das 24:00: passam a 23:30');

let semEnvio = 0;
for (const o of ocorrencias) {
  if (o.data_envio === '0000-00-00') {
    o.data_envio = o.data_ocorrencia;
    semEnvio++;
  }
}
aviso(semEnvio, 'ocorrências sem data de envio: usada a data da ocorrência');

// ---- Escrita

const sql = (v) => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
};
const inserir = (tabela, colunas, dados) =>
  dados.length === 0
    ? ''
    : `insert into ${tabela} (${colunas.join(', ')}) values\n` +
      dados.map((l) => `  (${colunas.map((c) => sql(l[c])).join(', ')})`).join(',\n') + ';\n';
const acertarSequencia = (tabela, coluna) =>
  `select setval(pg_get_serial_sequence('public.${tabela}', '${coluna}'), coalesce(max(${coluna}), 1)) from public.${tabela};`;

const nomeSpot = new Map(spots.map((s) => [s.id_spot, s.localizacao]));
const authUsers = contas.map((c) => ({
  id: c.auth_id,
  instance_id: '00000000-0000-0000-0000-000000000000',
  aud: 'authenticated',
  role: 'authenticated',
  email: c.email,
  encrypted_password: c.password,
  email_confirmed_at: `${c.data_registo}+00`,
  created_at: `${c.data_registo}+00`,
  updated_at: `${c.data_registo}+00`,
  raw_app_meta_data: '{"provider":"email","providers":["email"]}',
  raw_user_meta_data: '{}',
  // O Supabase Auth falha no login se estes campos ficarem a null.
  confirmation_token: '',
  recovery_token: '',
  email_change: '',
  email_change_token_new: '',
}));
const identidades = contas.map((c) => ({
  id: randomUUID(),
  user_id: c.auth_id,
  provider_id: c.auth_id,
  provider: 'email',
  identity_data: JSON.stringify({ sub: c.auth_id, email: c.email, email_verified: true }),
  created_at: `${c.data_registo}+00`,
  updated_at: `${c.data_registo}+00`,
}));

const partes = [
  '-- Gerado por gerar-dados.cjs. Contém dados pessoais: não partilhar nem pôr no git.',
  'begin;',
  "set local spotlight.importar = 'on';",
  inserir('public.categoria', ['categoria_id', 'nome_categoria'], categorias),
  inserir('public.spot', ['id_spot', 'localizacao', 'latitude', 'longitude', 'abertura', 'fecho', 'ativo'], spots),
  inserir(
    'public.artista',
    ['id_artista', 'numero_licenca', 'validade_licenca', 'categoria_id', 'estado_licenca'],
    // No sistema antigo não havia aprovação: quem já era artista continua a poder reservar.
    artistas.map((a) => ({ ...a, validade_licenca: a.validade_licenca.slice(0, 10), estado_licenca: 'aprovada' })),
  ),
  inserir('auth.users', Object.keys(authUsers[0]), authUsers),
  inserir('auth.identities', Object.keys(identidades[0]), identidades),
  inserir(
    'public.utilizador',
    ['id_utilizador', 'auth_id', 'email', 'nome_utilizador', 'numero_telemovel', 'tipo', 'data_registo', 'id_artista'],
    contas.map((c) => ({ ...c, data_registo: `${c.data_registo}+00` })),
  ),
  inserir(
    'public.reserva',
    ['id_reserva', 'id_spot', 'id_artista', 'spot_local', 'data_emissao', 'data_evento', 'hora_inicio', 'hora_fim'],
    reservas.map((r) => ({ ...r, spot_local: nomeSpot.get(r.id_spot) })),
  ),
  inserir(
    'public.ocorrencia',
    [
      'id_ocorrencia', 'id_utilizador', 'id_spot', 'local_ocorrencia', 'data_ocorrencia', 'hora_ocorrencia',
      'data_envio', 'descricao_ocorrencia', 'estado_ocorrencia',
    ],
    ocorrencias,
  ),
  inserir(
    'public.seguidor',
    ['id_utilizador', 'id_artista', 'data_inicio'],
    seguidores.map((s) => ({ ...s, data_inicio: `${s.data_inicio}+00` })),
  ),
  acertarSequencia('categoria', 'categoria_id'),
  acertarSequencia('spot', 'id_spot'),
  acertarSequencia('artista', 'id_artista'),
  acertarSequencia('utilizador', 'id_utilizador'),
  acertarSequencia('reserva', 'id_reserva'),
  acertarSequencia('ocorrencia', 'id_ocorrencia'),
  'commit;',
];

const destino = path.join(__dirname, 'dados.sql');
fs.writeFileSync(destino, partes.filter(Boolean).join('\n') + '\n');
console.log(
  `Escrito ${destino}\n${contas.length} contas, ${artistas.length} artistas, ${spots.length} spots, ` +
    `${reservas.length} reservas, ${ocorrencias.length} ocorrências, ${seguidores.length} seguidores.`,
);
if (avisos.length) console.log('Ajustes:\n- ' + avisos.join('\n- '));
