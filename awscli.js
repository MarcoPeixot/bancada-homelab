// Os programas da AWS no terminal: aws, aws-emulator, zip e unzip. Mesmo contrato de arquivos.js.
import * as S from './sistema.js';
import { cor, erro, humano, opcoes, semFim } from './arquivos.js';
import { ErroAws, OPS, PORTA, REGIAO, ZIP, abrirZip, girar, operar, ops, parametros, processo, vazio } from './aws.js';

const PASTA = '.aws/emulator/' + PORTA, ENDERECO = `https://127.0.0.1:${PORTA}`;
export const VARIAVEIS = [`export AWS_CONFIG_FILE=~/${PASTA}/config`, `export AWS_SHARED_CREDENTIALS_FILE=~/${PASTA}/emulator_credentials`];
const lar = c => c.root ? '/root' : S.casa(c.s), til = (c, p) => S.caminho(c.s, p.replace(/^~(?=\/|$)/, lar(c)));
const falha = (codigo, texto, dica, cod) => Object.assign(new ErroAws(codigo, texto, dica), { cod });
const kebab = n => n.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase(), CamelDe = n => n.split('-').map(p => p[0].toUpperCase() + p.slice(1)).join('');
const opDe = (srv, k) => ops(srv).find(o => kebab(o) === k);

// ---- o emulador
const hexa = (t, n) => Array.from({ length: Math.ceil(n / 12) }, (_, i) => S.codigo(t + i)).join('').slice(0, n).toUpperCase();
/** Liga o emulador e escreve os arquivos que o programa de verdade escreve. Serve também para montar as máquinas prontas. */
export function ligarEmulador(s, u = s.usuario) {
  const casa = u === 'root' ? '/root' : S.casa(s), d = `${casa}/${PASTA}`, x = String(Math.random()); S.criarPasta(s, d);
  for (const p of ['/.aws', '/.aws/emulator', '/' + PASTA]) s.donos[casa + p] = u;
  Object.assign(s.arquivos, { [d + '/config']: `[default]\nregion = ${REGIAO}\nendpoint_url = ${ENDERECO}\nca_bundle = ${d}/ca.pem\ns3 =\n    signature_version = s3v4\n`, [d + '/emulator_credentials']: `[default]\naws_access_key_id = EMULATOR${hexa(x, 12)}\naws_secret_access_key = ${hexa(x + 's', 40)}\n`, [d + '/ca.pem']: `-----BEGIN CERTIFICATE-----\n(certificado do emulador)\n-----END CERTIFICATE-----\n`, [d + '/truststore.p12']: '(certificado para programas em Java)\n' });
  s.processos.push({ pid: 5000 + s.historico.length + s.processos.length, u, cpu: 0.1, mem: 0.6, cmd: 'aws-emulator', porta: PORTA, aws: vazio(), chave: s.arquivos[d + '/emulator_credentials'] });
  return d;
}
function programa(a, c) {
  if (a.includes('-h') || a.includes('--help')) return 'Local emulator of the AWS APIs\n\nUsage: aws-emulator [OPTIONS]\n\nOptions:\n  -p <port>               Port to listen on [default: 9297]\n      --auth <on|off>     Check request signatures [default: on]\n      --telemetry <on|off>\n      --idle-timeout <s>  Stop after this long without requests\n  -h, --help              Print help';
  const p = a.indexOf('-p'); if (p >= 0 && a[p + 1] !== String(PORTA)) return erro('aws-emulator: fora do simulador', `O programa de verdade aceita outras portas. Aqui ele usa sempre a ${PORTA}.`);
  if (S.portas(c.s).some(x => x.porta === PORTA)) return erro('emulator serve failed: server I/O error: Address already in use', 'O emulador já está ligado. Confira com: ps aux | grep aws-emulator');
  const d = ligarEmulador(c.s, c.root ? 'root' : c.s.usuario);
  return { saida: JSON.stringify({ message: 'emulator server information', endpoint_url: ENDERECO, health_check_url: ENDERECO + '/__admin/health', config_file: d + '/config', ca_file: d + '/ca.pem', java_truststore_file: d + '/truststore.p12' }), dica: 'O emulador ficou rodando no fundo. Tudo o que você criar fica na memória dele: se ele parar, some.' };
}

// ---- conexão: o mesmo caminho para o comando aws e para o boto3
/** Lê um arquivo de configuração: { default: { region: ... } }. */
function ini(t) { const r = {}; let x = {}; for (const l of (t ?? '').split('\n')) { const n = l.match(/^\s*\[(?:profile\s+)?([^\]]+)\]/)?.[1], [, k, v] = l.match(/^\s*([\w-]+)\s*=\s*(.*?)\s*$/) ?? []; if (n) x = r[n.trim()] = {}; else if (k && !/^\s/.test(l)) x[k] = v; } return r; }
const ajustes = (c, o = {}) => {
  const v = c.s.vars, perfil = o.profile ?? v.AWS_PROFILE ?? 'default', cf = til(c, v.AWS_CONFIG_FILE ?? '~/.aws/config'), cr = til(c, v.AWS_SHARED_CREDENTIALS_FILE ?? '~/.aws/credentials'), conf = ini(c.ler(cf)), cred = ini(c.ler(cr));
  if (perfil !== 'default' && !conf[perfil] && !cred[perfil]) throw falha('Perfil', `The config profile (${perfil}) could not be found`, undefined, 253);
  const x = conf[perfil] ?? {}, y = { ...x, ...cred[perfil] };
  return { x, cf, cr, regiao: o.region ?? v.AWS_REGION ?? v.AWS_DEFAULT_REGION ?? x.region, endereco: o['endpoint-url'] ?? v.AWS_ENDPOINT_URL ?? x.endpoint_url, ca: o['ca-bundle'] ?? v.AWS_CA_BUNDLE ?? x.ca_bundle, chave: v.AWS_ACCESS_KEY_ID ?? y.aws_access_key_id, segredo: v.AWS_SECRET_ACCESS_KEY ?? y.aws_secret_access_key, daVar: !!v.AWS_ACCESS_KEY_ID };
};
const APONTE = `Aponte para o emulador:\n${VARIAVEIS.join('\n')}`;
/** Confere chave, região, endereço e certificado, na ordem em que o programa real tropeça neles. Devolve o contexto que aws.js espera. */
function conectar(c, srv, op, o) {
  const j = ajustes(c, o), p = processo(c.s);
  if (!j.regiao && srv !== 'iam' && srv !== 's3' && srv !== 'sts') throw falha('NoRegionError', 'You must specify a region. You can also configure your region by running "aws configure".', APONTE, 253);
  if (!j.chave || !j.segredo) throw falha('NoCredentialsError', 'Unable to locate credentials. You can configure credentials by running "aws configure".', p ? APONTE : 'Ligue o emulador com aws-emulator & e depois aponte para ele. Ele cria as próprias chaves.', 253);
  const url = (j.endereco ?? `https://${srv}.${j.regiao ?? REGIAO}.amazonaws.com`).replace(/\/$/, ''), [, prot, host, porta] = url.match(/^(https?):\/\/([^:/]+)(?::(\d+))?/) ?? [];
  if (!prot) throw falha('ValueError', `Invalid endpoint: ${url}`, 'O endereço começa com https://', 255);
  if (!['127.0.0.1', 'localhost'].includes(host)) throw falha('EndpointConnectionError', `Could not connect to the endpoint URL: "${url}/"`, `Esse é o endereço da AWS de verdade, e o simulador não sai para a internet. ${APONTE}`, 255);
  if (!p || +porta !== PORTA) throw falha('EndpointConnectionError', `Could not connect to the endpoint URL: "${url}/"`, p ? `O emulador escuta na porta ${PORTA}.` : 'O emulador não está ligado. Ligue com: aws-emulator &', 255);
  if (prot === 'http') throw falha('EndpointConnectionError', `Connection was closed before we received a valid response from endpoint URL: "${url}/".`, 'O emulador só fala HTTPS. Troque http por https.', 255);
  if (!o?.['no-verify-ssl'] && !(j.ca && c.ler(til(c, j.ca))?.includes('do emulador'))) throw falha('SSLError', `SSL validation failed for ${url}/ [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unable to get local issuer certificate (_ssl.c:1010)`, `O certificado é do próprio emulador, e o seu programa não o conhece. O arquivo config dele já aponta para o certificado: ${VARIAVEIS[0]}`, 254);
  if (!p.chave.includes(j.chave) || !p.chave.includes(j.segredo)) throw falha('InvalidClientTokenId', 'The security token included in the request is invalid.', `Essas chaves não são as do emulador que está ligado. Ele cria chaves novas a cada partida, em ~/${PASTA}/emulator_credentials.`, 254);
  return { s: c.s, m: c.m, e: p.aws, rodou: [] };
}
/** Depois de cada chamada, as funções que ela disparou rodam na hora. Conta à pessoa o que aconteceu. */
function depois(c, x) {
  girar(x);
  if (x.laco) c.dica(`A função ${x.laco} disparava a si mesma sem parar, e o simulador cortou o laço. Isso acontece quando ela grava no mesmo lugar que a dispara. Na AWS, isso vira conta alta.`);
  const nomes = [...new Set(x.rodou.map(r => r.nome))].filter(n => n !== x.pedida);
  for (const n of nomes) { const l = x.rodou.filter(r => r.nome === n), ruins = l.filter(r => r.falhou).length, vezes = l.length === 1 ? 'rodou' : `rodou ${l.length} vezes`; c.dica(`Isso disparou a função ${n}, que ${vezes}${ruins ? ruins === l.length ? ' e falhou' : ` e falhou em ${ruins}` : ' sem erro'}. Diário: aws logs tail /aws/lambda/${n}`); }
  if (x.desviou) c.dica(`A mensagem falhou vezes demais e foi para a fila ${x.desviou}.`);
}
/** O que o boto3 usa quando o programa roda direto no terminal. */
export const boto = c => ({ ops, servicos: Object.keys(OPS), chamar(srv, op, p) { const x = conectar(c, srv, op), r = operar(x, srv, op, p); if (op === 'Invoke') x.pedida = p.FunctionName; c.s.visto.boto = true; depois(c, x); return r; } });

// ---- opções
const AJUDA = 'usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nTo see help text, you can run:\n\n  aws help\n  aws <command> help\n  aws <command> <subcommand> help\n';
const uso = (t, dica) => falha('Uso', `${AJUDA}\naws: [ERROR]: ${t}`, dica, 252);
const GLOBAIS = { region: 1, 'endpoint-url': 1, profile: 1, output: 1, query: 1, 'ca-bundle': 1, 'cli-binary-format': 1, color: 1, 'cli-read-timeout': 1, 'cli-connect-timeout': 1, 'no-cli-pager': 0, 'no-verify-ssl': 0, debug: 0, 'no-paginate': 0, 'no-sign-request': 0 };
/** Separa as opções globais do resto. */
function globais(a) {
  const o = {}, r = [];
  for (let i = 0; i < a.length; i++) { const [, n, v] = a[i].match(/^--([\w-]+)(?:=(.*))?$/s) ?? []; if (n && Object.hasOwn(GLOBAIS, n)) { if (GLOBAIS[n] && v === undefined && a[i + 1] === undefined) throw uso(`argument --${n}: expected one argument`); o[n] = GLOBAIS[n] ? v ?? a[++i] : true; } else r.push(a[i]); }
  if (o.output && !['json', 'text'].includes(o.output)) throw uso(`argument --output: Found invalid choice '${o.output}'`, 'O simulador mostra json e text.');
  return { o, r };
}
const arquivoDe = (c, nome, v, prefixo) => { const p = til(c, v), t = c.ler(p); if (t == null) throw falha('Arquivo', `Error parsing parameter '--${nome}': Unable to load paramfile ${prefixo}${v}: [Errno 2] No such file or directory: '${v}'`, `Confira o nome com ls. O caminho depois de ${prefixo} começa na pasta em que você está.`, 252); return t; };
/** A forma curta da AWS: A=1,B={C=2},D=[x,y] */
function curta(t, nome) {
  let i = 0; const ruim = () => { throw falha('Curta', `Error parsing parameter '--${nome}': Expected: '=', received: '${t[i] ?? 'EOF'}' for input:\n${t}\n${' '.repeat(i)}^`, 'A forma curta é Nome=valor,Outro=valor, sem espaços. Também vale JSON entre aspas simples.', 252); };
  const valor = () => { if (t[i] === '{') { i++; const r = pares('}'); i++; return r; } if (t[i] === '[') { i++; const r = []; while (i < t.length && t[i] !== ']') { r.push(valor()); if (t[i] === ',') i++; } i++; return r; } if (t[i] === "'" || t[i] === '"') { const q = t[i], f = t.indexOf(q, i + 1); if (f < 0) ruim(); const r = t.slice(i + 1, f); i = f + 1; return r; } const m = t.slice(i).match(/^[^,}\]]*/)[0]; i += m.length; return m; };
  const pares = fim => { const r = {}; while (i < t.length && t[i] !== fim) { const k = t.slice(i).match(/^[\w.:#-]+(?==)/)?.[0]; if (!k) ruim(); i += k.length + 1; let v = valor(); while (t[i] === ',' && !/^,[\w.:#-]+=/.test(t.slice(i)) && t[i + 1] !== undefined) { i++; v = [].concat(v, valor()); } r[k] = v; if (t[i] === ',') i++; else if (t[i] !== fim && i < t.length) ruim(); } return r; };
  return pares();
}
function converter(c, nome, tipo, vs) {
  const ler = v => /^file:\/\//.test(v) ? arquivoDe(c, nome, v.slice(7), 'file://') : v, cru = ler(vs[0]).trim(), json = t => { try { return JSON.parse(t); } catch { throw falha('JSON', `Error parsing parameter '--${nome}': Invalid JSON: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)\nJSON received: ${t}`, "No JSON, nomes e textos vão entre aspas duplas. Coloque tudo entre aspas simples por fora: '{\"id\": {\"S\": \"1\"}}'", 252); } };
  if (tipo === '#') { if (!/^-?\d+$/.test(cru)) throw uso(`argument --${nome}: invalid literal for int() with base 10: '${cru}'`); return +cru; }
  if (tipo === '*') return cru[0] === '[' ? json(cru) : cru[0] === '{' ? vs.map(v => json(ler(v))) : /^[\w.]+=/.test(cru) ? vs.map(v => curta(v, nome)) : vs.flatMap(v => v.split(','));
  if (tipo === '{}') return /^[{[]/.test(cru) ? json(cru) : curta(vs.join(' '), nome);
  return ler(vs[0]);
}
/** Lê as opções de uma operação. Devolve { p: parâmetros, soltos: o que não era opção }. */
function lerOpcoes(c, srv, op, a, o) {
  const spec = parametros(srv, op), porNome = Object.fromEntries(Object.keys(spec).map(k => [kebab(k), k])), p = {}, soltos = [], sobra = [];
  for (let i = 0; i < a.length; i++) {
    const [, n, colado] = a[i].match(/^--([\w-]+)(?:=(.*))?$/s) ?? []; if (!n) { soltos.push(a[i]); continue; }
    const k = porNome[n] ?? porNome[n.replace(/^no-/, '')]; if (!k) { sobra.push(a[i]); while (a[i + 1] && !a[i + 1].startsWith('--')) sobra.push(a[++i]); continue; }
    if (spec[k].tipo === '?') { p[k] = !n.startsWith('no-') || porNome[n] !== undefined; continue; }
    const vs = colado !== undefined ? [colado] : []; if (!vs.length) while (a[i + 1] !== undefined && !/^--\w/.test(a[i + 1]) && (spec[k].tipo === '*' || !vs.length)) vs.push(a[++i]);
    if (!vs.length) throw uso(`argument --${n}: expected ${spec[k].tipo === '*' ? 'at least ' : ''}one argument`);
    if (k === 'ZipFile') { if (!/^fileb:\/\//.test(vs[0])) throw falha('Zip', `--zip-file must be a zip file with the fileb:// prefix.\nExample usage:  --zip-file fileb://path/to/file.zip`, 'É fileb, com b de binário, porque o .zip não é texto.', 252); p[k] = arquivoDe(c, n, vs[0].slice(8), 'fileb://'); }
    else if (k === 'Body') p[k] = arquivoDe(c, n, vs[0], '');
    else if (k === 'Payload') { if (/^fileb:\/\//.test(vs[0])) p[k] = arquivoDe(c, n, vs[0].slice(8), 'fileb://'); else { const t = converter(c, n, '', vs); if (o['cli-binary-format'] !== 'raw-in-base64-out') { let b = null; try { b = new TextDecoder().decode(Uint8Array.from(atob(t), x => x.charCodeAt(0))); } catch { throw falha('Base64', `Invalid base64: "${t}"`, 'O comando espera o --payload em base64. Para escrever o JSON direto, acrescente: --cli-binary-format raw-in-base64-out', 255); } p[k] = b; } else p[k] = t; } }
    else p[k] = converter(c, n, spec[k].tipo, vs);
  }
  const falta = Object.keys(spec).filter(k => spec[k].obrigatorio && p[k] === undefined).map(k => '--' + kebab(k));
  if (falta.length) throw uso(`the following arguments are required: ${falta.join(', ')}`);
  if (sobra.length) throw falha('Uso', `${AJUDA}\naws: [ERROR]: Unknown options: ${sobra.join(', ')}`, `Este comando aceita, no simulador: ${Object.keys(porNome).map(k => '--' + k).join(' ') || 'nenhuma opção'}.`, 252);
  return { p, soltos };
}

// ---- --query: o pedaço da linguagem JMESPath que se usa no dia a dia
export function consultar(dado, texto) {
  const f = texto.match(/`[^`]*`|'[^']*'|"[^"]*"|\|\||&&|==|!=|<=|>=|\[\?|\[\*\]|\[\]|[\w-]+|[^\s]/g) ?? []; let i = 0;
  const ruim = () => { throw falha('Query', `Bad value for --query ${texto}: invalid token: Parse error at column ${i}, token "${f[i] ?? ''}"`, "Exemplos: --query 'FunctionUrl'  --query 'Buckets[].Name'  --query 'length(Items)'", 252); }, come = t => f[i] === t ? !!++i : false, exige = t => come(t) || ruim();
  const FUNCOES = { length: v => v?.length ?? Object.keys(v ?? {}).length, keys: v => Object.keys(v ?? {}), values: v => Object.values(v ?? {}), contains: (a, b) => !!a?.includes?.(b), starts_with: (a, b) => !!a?.startsWith?.(b), sort: v => [...v ?? []].sort(), sum: v => (v ?? []).reduce((a, b) => a + b, 0), join: (s, v) => (v ?? []).join(s), max: v => (v ?? []).reduce((a, b) => a > b ? a : b), min: v => (v ?? []).reduce((a, b) => a < b ? a : b), reverse: v => [...v ?? []].reverse(), to_number: v => +v };
  // cada nó é uma função do dado atual; `lista` marca que o que vier depois se aplica a cada item
  const base = () => {
    const t = f[i]; if (t === undefined) ruim();
    if (t[0] === '`') { i++; try { const v = JSON.parse(t.slice(1, -1)); return () => v; } catch { return () => t.slice(1, -1); } }
    if (t[0] === "'") { i++; return () => t.slice(1, -1); }
    if (come('(')) { const x = cano(); exige(')'); return x; } if (come('@')) return d => d;
    if (come('{')) { const p = []; do { const k = f[i++].replace(/^"|"$/g, ''); exige(':'); p.push([k, cano()]); } while (come(',')); exige('}'); return d => d == null ? null : Object.fromEntries(p.map(([k, x]) => [k, x(d)])); }
    if (t === '[' && !/^-?\d+$/.test(f[i + 1] ?? '')) { i++; const p = []; do p.push(cano()); while (come(',')); exige(']'); return d => d == null ? null : p.map(x => x(d)); }
    if (/^[\[]/.test(t)) return d => d; if (!/^["\w]/.test(t)) ruim(); i++;
    if (come('(')) { const p = []; if (!come(')')) { do p.push(cano()); while (come(',')); exige(')'); } const fn = FUNCOES[t] ?? ruim(); return d => fn(...p.map(x => x(d))); }
    const n = t.replace(/^"|"$/g, ''); return d => d != null && Object.hasOwn(Object(d), n) ? d[n] : null;
  };
  const resto = x => {
    const cada = (pegar, g) => d => { const l = pegar(x(d)); return Array.isArray(l) ? l.map(g).filter(v => v != null) : null; };
    if (come('.')) { const y = base(); return resto(d => { const v = x(d); return v == null ? null : y(v); }); }
    if (come('[*]')) { const g = resto(d => d); return cada(l => l, g); }
    if (come('[]')) { const g = resto(d => d); return cada(l => Array.isArray(l) ? l.flat() : null, g); }
    if (come('[?')) { const q = cano(); exige(']'); const g = resto(d => d); return cada(l => Array.isArray(l) ? l.filter(v => { const r = q(v); return r != null && r !== false && r !== ''; }) : null, g); }
    if (f[i] === '[' && /^-?\d+$/.test(f[i + 1] ?? '')) { const n = +f[i + 1]; i += 2; exige(']'); return resto(d => x(d)?.at?.(n) ?? null); }
    return x;
  };
  const compara = () => { const a = resto(base()), op = f[i]; if (!['==', '!=', '<', '>', '<=', '>='].includes(op)) return a; i++; const b = resto(base()); return d => { const p = a(d), q = b(d); return op === '==' ? JSON.stringify(p) === JSON.stringify(q) : op === '!=' ? JSON.stringify(p) !== JSON.stringify(q) : op === '<' ? p < q : op === '>' ? p > q : op === '<=' ? p <= q : p >= q; }; };
  const e = () => { let a = compara(); while (come('&&')) { const x = a, y = compara(); a = d => x(d) && y(d); } return a; }, ou = () => { let a = e(); while (come('||')) { const x = a, y = e(); a = d => { const v = x(d); return v == null || v === false ? y(d) : v; }; } return a; };
  const cano = () => { let a = ou(); while (come('|')) { const x = a, y = ou(); a = d => y(x(d)); } return a; };
  const r = cano(); if (i < f.length) ruim(); return r(dado);
}
/** --output text: valores separados por tab, como a AWS faz. */
function emTexto(v, nome) {
  if (v === null || v === undefined) return 'None'; if (typeof v === 'boolean') return v ? 'True' : 'False'; if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return v.every(x => typeof x !== 'object' || x === null) ? (nome ? v.map(x => `${nome.toUpperCase()}\t${x}`).join('\n') : v.map(x => emTexto(x)).join('\t')) : v.map(x => emTexto(x, nome)).join('\n');
  const simples = Object.keys(v).filter(k => typeof v[k] !== 'object' || v[k] === null).sort(), linha = simples.map(k => emTexto(v[k])).join('\t');
  return [...(simples.length ? [(nome ? nome.toUpperCase() + '\t' : '') + linha] : []), ...Object.keys(v).filter(k => !simples.includes(k)).sort().map(k => emTexto(v[k], k))].join('\n');
}
function mostrar(c, r, o) {
  const t = o.output ?? c.s.vars.AWS_DEFAULT_OUTPUT ?? 'json'; if (o.query !== undefined) r = consultar(r, o.query); else if (!r || !Object.keys(r).length) return '';
  return t === 'text' ? emTexto(r) : JSON.stringify(r ?? null, null, 4);
}

// ---- aws s3: os comandos de arquivo
const uri = t => { const [, b, k = ''] = t.match(/^s3:\/\/([^/]*)\/?(.*)$/s) ?? []; return b === undefined ? null : { b, k }; };
const TIPOS = { csv: 'text/csv', txt: 'text/plain', json: 'application/json', html: 'text/html', css: 'text/css', js: 'text/javascript', py: 'text/x-python', zip: 'application/zip', md: 'text/markdown' }, tipoDe = p => TIPOS[p.split('.').at(-1)];
const quando = ms => { const d = new Date(ms), n = v => String(v).padStart(2, '0'); return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}:${n(d.getMinutes())}:${n(d.getSeconds())}`; };
const relativo = (c, p) => p.startsWith(c.s.cwd + '/') ? p.slice(c.s.cwd.length + 1) : p;
function s3(c, [sub, ...a], o) {
  const f = opcoes(a).l, r = a.filter(y => !/^--/.test(y)), usa = t => uso(`usage: aws s3 ${sub} ${t}\nError: Invalid argument type`), x = conectar(c, 's3', '', o), api = (op, p) => operar(x, 's3', op, p), saida = [];
  const tentar = (op, texto, fn) => { try { fn(); saida.push({ t: texto, ms: 120 }); return true; } catch (e) { if (!(e instanceof ErroAws)) throw e; throw falha(e.codigo, `${op} failed: ${texto.replace(/^\w+: /, '')} An error occurred (${e.codigo}) when calling the ${op === 'upload' ? 'PutObject' : op === 'copy' ? 'CopyObject' : op === 'delete' ? 'DeleteObject' : 'GetObject'} operation: ${e.message}`, e.dica, 1); } };
  const objetos = (b, pre) => { try { return api('ListObjectsV2', { Bucket: b, Prefix: pre }).Contents ?? []; } catch (e) { throw falha(e.codigo, `${sub === 'ls' ? '' : 'fatal error: '}An error occurred (${e.codigo}) when calling the ListObjectsV2 operation: ${e.message}`, e.dica, 254); } };
  const enviar = (p, b, k) => { const t = c.ler(p); tentar('upload', `upload: ./${relativo(c, p)} to s3://${b}/${k}`, () => api('PutObject', { Bucket: b, Key: k, Body: t, ...(tipoDe(k) ? { ContentType: tipoDe(k) } : {}) })); };
  const baixar = (b, k, p) => { const t = api('GetObject', { Bucket: b, Key: k }).Body; S.criarPasta(c.s, S.pai(p)); const e = S.gravar(c.s, p, t, c.root); if (e) throw falha('Disco', `download failed: s3://${b}/${k} to ${p} ${e}`, undefined, 1); saida.push({ t: `download: s3://${b}/${k} to ./${relativo(c, p)}`, ms: 120 }); };
  const COMANDOS = {
    mb() { const u = uri(r[0] ?? ''); if (!u) throw usa('<S3Uri>'); try { api('CreateBucket', { Bucket: u.b }); } catch (e) { throw falha(e.codigo, `make_bucket failed: s3://${u.b} An error occurred (${e.codigo}) when calling the CreateBucket operation: ${e.message}`, e.dica, 1); } return `make_bucket: ${u.b}`; },
    rb() { const u = uri(r[0] ?? ''); if (!u) throw usa('<S3Uri>'); if (f.force) for (const y of objetos(u.b, '')) tentar('delete', `delete: s3://${u.b}/${y.Key}`, () => api('DeleteObject', { Bucket: u.b, Key: y.Key })); try { api('DeleteBucket', { Bucket: u.b }); } catch (e) { throw falha(e.codigo, `remove_bucket failed: s3://${u.b} An error occurred (${e.codigo}) when calling the DeleteBucket operation: ${e.message}`, e.dica, 1); } saida.push({ t: `remove_bucket: ${u.b}` }); },
    ls() {
      if (!r[0]) return api('ListBuckets', {}).Buckets.map(b => `${quando(Date.parse(b.CreationDate))} ${b.Name}`).join('\n');
      const u = uri(r[0].startsWith('s3://') ? r[0] : 's3://' + r[0]), l = objetos(u.b, u.k), vistos = new Set(), base = u.k.slice(0, u.k.lastIndexOf('/') + 1), peso = n => f['human-readable'] ? n < 1024 ? `${n} Bytes` : `${humano(n).replace(/[KMG]$/, ' $&iB')}` : String(n), linha = y => `${quando(Date.parse(y.LastModified))} ${peso(y.Size).padStart(10)} `;
      const t = f.recursive ? l.map(y => linha(y) + y.Key) : l.flatMap(y => { const n = y.Key.slice(base.length), k = n.indexOf('/'); if (k < 0) return [linha(y) + n]; const d = n.slice(0, k + 1); if (vistos.has(d)) return []; vistos.add(d); return [`${' '.repeat(27)}PRE ${d}`]; }).sort((p, q) => / PRE /.test(q) - / PRE /.test(p)); // pastas antes, como a AWS
      if (f.summarize) t.push('', `Total Objects: ${l.length}`, `   Total Size: ${peso(l.reduce((n, y) => n + y.Size, 0))}`); if (!l.length && !f.summarize) return { saida: '', cod: u.k ? 1 : 0 }; return t.join('\n');
    },
    cp(mover) {
      const [de, para] = r, A = uri(de ?? ''), B = uri(para ?? ''); if (!de || !para || (!A && !B && de !== '-')) throw usa('<LocalPath> <S3Uri> or <S3Uri> <LocalPath> or <S3Uri> <S3Uri>'); const some = (b, k) => { if (mover) api('DeleteObject', { Bucket: b, Key: k }); };
      const nomeFinal = (k, n) => !k || k.endsWith('/') ? k + n : k;
      if (!A) {
        if (de === '-') { api('PutObject', { Bucket: B.b, Key: B.k, Body: c.stdin }); return ''; }
        const p = til(c, de); if (!S.existe(c.s, p)) throw falha('Arquivo', `The user-provided path ${de} does not exist.`, 'Confira o nome com ls.', 255);
        if (S.pasta(c.s, p)) { if (!f.recursive) throw falha('Pasta', `upload failed: ./${relativo(c, p)}/ to s3://${B.b}/${B.k} Unable to upload directory without --recursive`, 'Para enviar uma pasta inteira: aws s3 cp pasta s3://bucket --recursive', 1); const pre = B.k && !B.k.endsWith('/') ? B.k + '/' : B.k; for (const q of S.dentro(c.s, p)) if (!S.pasta(c.s, q)) { enviar(q, B.b, pre + q.slice(p.length + 1)); if (mover) S.apagar(c.s, q); } return; }
        enviar(p, B.b, nomeFinal(B.k, p.split('/').at(-1))); if (mover) S.apagar(c.s, p); return;
      }
      const l = f.recursive ? objetos(A.b, A.k).map(y => y.Key) : [A.k]; if (!f.recursive) try { api('HeadObject', { Bucket: A.b, Key: A.k }); } catch (e) { throw falha('404', `fatal error: An error occurred (404) when calling the HeadObject operation: Key "${A.k}" does not exist`, `Veja o que tem lá: aws s3 ls s3://${A.b} --recursive`, 1); }
      for (const k of l) {
        const n = f.recursive ? k.slice(A.k.length).replace(/^\//, '') : k.split('/').at(-1);
        if (B) { const alvo = f.recursive ? (B.k && !B.k.endsWith('/') ? B.k + '/' : B.k) + n : nomeFinal(B.k, n); tentar('copy', `copy: s3://${A.b}/${k} to s3://${B.b}/${alvo}`, () => api('CopyObject', { Bucket: B.b, Key: alvo, CopySource: { Bucket: A.b, Key: k } })); }
        else if (para === '-') saida.push({ t: semFim(api('GetObject', { Bucket: A.b, Key: k }).Body) });
        else { const p = til(c, para); baixar(A.b, k, f.recursive || S.pasta(c.s, p) || para.endsWith('/') ? `${p}/${n}` : p); }
        some(A.b, k);
      }
    },
    mv() { return COMANDOS.cp(true); },
    rm() { const u = uri(r[0] ?? ''); if (!u) throw usa('<S3Uri>'); for (const k of f.recursive ? objetos(u.b, u.k).map(y => y.Key) : [u.k]) tentar('delete', `delete: s3://${u.b}/${k}`, () => api('DeleteObject', { Bucket: u.b, Key: k })); },
    sync() {
      const [de, para] = r, A = uri(de ?? ''), B = uri(para ?? ''); if (!de || !para || !!A === !!B) throw usa('<LocalPath> <S3Uri> or <S3Uri> <LocalPath>');
      if (B) { const p = til(c, de), pre = B.k && !B.k.endsWith('/') ? B.k + '/' : B.k, la = objetos(B.b, pre); if (!S.pasta(c.s, p)) throw falha('Arquivo', `The user-provided path ${de} does not exist.`, undefined, 255); const daqui = S.dentro(c.s, p).filter(q => !S.pasta(c.s, q)); for (const q of daqui) { const k = pre + q.slice(p.length + 1), y = x.e.baldes[B.b].objetos[k]; if (y?.t !== c.ler(q)) enviar(q, B.b, k); } if (f.delete) for (const y of la) if (!S.existe(c.s, `${p}/${y.Key.slice(pre.length)}`)) tentar('delete', `delete: s3://${B.b}/${y.Key}`, () => api('DeleteObject', { Bucket: B.b, Key: y.Key })); }
      else { const p = til(c, para); for (const y of objetos(A.b, A.k)) { const q = `${p}/${y.Key.slice(A.k.length).replace(/^\//, '')}`; if (c.ler(q) !== x.e.baldes[A.b].objetos[y.Key].t) baixar(A.b, y.Key, q); } }
    },
  };
  if (!Object.hasOwn(COMANDOS, sub ?? '')) throw uso(sub ? `argument subcommand: Found invalid choice '${sub}'` : 'the following arguments are required: subcommand', 'Aqui existem: aws s3 mb, ls, cp, mv, rm, sync e rb.');
  let v; try { v = COMANDOS[sub](); } catch (e) { if (saida.length && e instanceof ErroAws) for (const l of saida) c.saida(l); throw e; }
  c.s.visto['s3-' + sub] = true; for (const l of saida) c.saida(l); if (typeof v === 'string' && v) { c.saida({ t: v }); v = ''; } depois(c, x); return v ?? '';
}

// ---- o comando aws
const OUTROS = 'ec2 rds ecs ecr eks cloudformation events stepfunctions apigateway apigatewayv2 kinesis secretsmanager cloudwatch route53 cloudfront elbv2 autoscaling athena glue bedrock bedrock-runtime cognito-idp ses kms elasticache efs batch'.split(' ');
const SERVICOS = { sts: 'quem é você', s3: 'arquivos', s3api: 'arquivos, comando a comando', lambda: 'funções', dynamodb: 'tabelas', sqs: 'filas', sns: 'avisos', iam: 'papéis e permissões', logs: 'diários', ssm: 'parâmetros' };
const desde = t => { const m = String(t).match(/^(\d+)([smhdw])$/); return m ? m[1] * { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 }[m[2]] : 6e5; };
function configurar(c, a) {
  const j = ajustes(c), [sub, k, v] = a, nome = k?.replace(/^default\./, '');
  if (sub === 'list') { const l = (n, t, onde, tipo) => `${n.padStart(10)} : ${(t ?? '<not set>').padEnd(24)} : ${(t ? tipo : 'None').padEnd(17)} : ${t ? onde : 'None'}`, some = t => t && '*'.repeat(16) + t.slice(-4), dv = j.daVar ? ['', 'env'] : [j.cr, 'shared-credentials-file']; return [`${'NAME'.padStart(10)} : ${'VALUE'.padEnd(24)} : ${'TYPE'.padEnd(17)} : LOCATION`, l('profile', undefined), l('access_key', some(j.chave), ...dv), l('secret_key', some(j.segredo), ...dv), l('region', j.regiao, j.cf, 'config-file')].join('\n'); }
  if (sub === 'get') return { saida: j.x[nome] ?? '', cod: j.x[nome] ? 0 : 1 };
  if (sub === 'set' && v !== undefined) { const p = /^aws_(access|secret)/.test(nome) ? j.cr : j.cf, t = c.ler(p) ?? '[default]\n', re = new RegExp(`^${nome}\\s*=.*$`, 'm'); S.criarPasta(c.s, S.pai(p)); if (!c.root) c.s.donos[S.pai(p)] ??= c.s.usuario; const e = S.gravar(c.s, p, re.test(t) ? t.replace(re, () => `${nome} = ${v}`) : t.replace(/\n?$/, '\n') + `${nome} = ${v}\n`, c.root); return e ? erro(`${p}: ${e}`) : ''; }
  return erro('aws configure: fora do simulador', 'O programa de verdade pergunta a chave, a senha e a região. Com o emulador não precisa: ele cria esse arquivo sozinho. Aqui funcionam configure list, get e set.');
}
function aws(a, c) {
  try {
    if (a[0] === '--version') return `aws-cli/2.32.9 Python/3.13.9 Linux/${S.distro(c.s).kernel} exe/x86_64.${c.s.distro}`;
    const { o, r } = globais(a), [servico, sub, ...resto] = r;
    if (!servico) throw uso('the following arguments are required: command', 'Exemplo: aws s3 ls');
    if (servico === 'help' || (sub === 'help' && !SERVICOS[servico])) return `aws <serviço> <operação> [opções]\n\nServiços neste simulador\n${Object.entries(SERVICOS).map(([k, t]) => `  ${k.padEnd(10)} ${t}`).join('\n')}\n\naws <serviço> help mostra as operações.`;
    if (servico === 'configure') return configurar(c, r.slice(1));
    if (!SERVICOS[servico]) throw uso(`argument command: Found invalid choice '${servico}'`, OUTROS.includes(servico) ? `O ${servico} existe na AWS, mas não neste simulador. Aqui tem: ${Object.keys(SERVICOS).join(', ')}.` : `Confira o nome do serviço. Aqui tem: ${Object.keys(SERVICOS).join(', ')}.`);
    const srv = servico === 's3api' ? 's3' : servico;
    if (sub === 'help') return servico === 's3' ? 'aws s3 mb | ls | cp | mv | rm | sync | rb' : `Operações de ${servico} neste simulador\n  ${[...ops(srv).map(kebab), ...(srv === 'logs' ? ['tail'] : srv === 'lambda' || srv === 'dynamodb' ? ['wait'] : [])].sort().join('\n  ')}`;
    if (resto[0] === 'help') { const op = opDe(srv, sub); if (op && servico !== 's3') { const e = parametros(srv, op); return `aws ${servico} ${sub}\n${Object.keys(e).map(k => `  --${kebab(k)}${e[k].obrigatorio ? '  (obrigatório)' : ''}`).join('\n') || '  sem opções'}`; } }
    if (servico === 's3') return s3(c, r.slice(1), o);
    if (srv === 'logs' && sub === 'tail') return seguir(c, resto, o);
    if (sub === 'wait') { const n = opcoes(resto).l, nome = resto[resto.findIndex(y => /^--(function|table)-name$/.test(y)) + 1] ?? n['function-name'] ?? n['table-name'], x = conectar(c, srv, '', o); operar(x, srv, srv === 'lambda' ? 'GetFunctionConfiguration' : 'DescribeTable', srv === 'lambda' ? { FunctionName: nome } : { TableName: nome }); return ''; }
    const op = opDe(srv, sub); if (!op) throw uso(sub ? `argument operation: Found invalid choice '${sub}'` : 'the following arguments are required: operation', `Este simulador tem, em ${servico}: ${ops(srv).map(kebab).join(', ')}.`);
    const { p, soltos } = lerOpcoes(c, srv, op, resto, o), arq = (op === 'Invoke' || op === 'GetObject') && soltos.shift(); if (arq === undefined) throw uso('the following arguments are required: outfile', op === 'Invoke' ? 'No fim do comando vai o arquivo que recebe a resposta: resposta.json. Para ver direto na tela, use /dev/stdout.' : 'No fim do comando vai o nome do arquivo que recebe o conteúdo.');
    if (soltos.length) throw falha('Uso', `${AJUDA}\naws: [ERROR]: Unknown options: ${soltos.join(', ')}`, 'Sobrou uma palavra no comando. Valores com espaço precisam de aspas.', 252);
    const x = conectar(c, srv, op, o); let v;
    try { v = operar(x, srv, op, p); } catch (e) { if (!(e instanceof ErroAws)) throw e; if (e.codigo === 'ParamValidation') throw falha(e.codigo, e.message, e.dica, 252); throw falha(e.codigo, `An error occurred (${e.codigo}) when calling the ${op} operation${e.message ? ': ' + e.message : ''}`, e.dica, 254); }
    c.s.visto[`${srv}-${kebab(op)}`] = true; if (op === 'Invoke') x.pedida = p.FunctionName;
    if (arq) { const { Body, Payload, ...m } = v, t = Body ?? Payload; if (arq === '/dev/stdout') c.saida({ t }); else { const e = S.gravar(c.s, til(c, arq), t, c.root); if (e) throw falha('Disco', `[Errno 13] ${e}: '${arq}'`, undefined, 255); } v = m; if (v.FunctionError) c.dica(`A função deu erro. O motivo está ${arq === '/dev/stdout' ? 'acima' : 'em ' + arq}, e o relato completo em: aws logs tail /aws/lambda/${p.FunctionName}`); }
    c.saida({ t: '', nl: false, ms: 180 }); const t = mostrar(c, v, o); if (t) c.saida({ t }); depois(c, x); return { saida: '', cod: 0 };
  } catch (e) {
    if (!(e instanceof ErroAws)) throw e;
    if (e.cod === undefined) return erro(`An error occurred (${e.codigo}): ${e.message}`, e.dica, 254);
    // a recusa da chave vem do serviço, então leva o nome da operação como os outros erros dele
    return erro(e.codigo === 'InvalidClientTokenId' ? `An error occurred (${e.codigo}) when calling the ${CamelDe(a.filter(y => y[0] !== '-')[1] ?? '')} operation: ${e.message}` : e.message, e.dica, e.cod);
  }
}
function seguir(c, a, o) {
  const f = {}, r = []; for (let i = 0; i < a.length; i++) if (/^--(since|format|filter-pattern)$/.test(a[i])) f[a[i].slice(2)] = a[++i]; else if (a[i][0] === '-') f[a[i].replace(/^-+/, '')] = true; else r.push(a[i]);
  if (!r[0]) throw uso('the following arguments are required: group_name', 'Exemplo: aws logs tail /aws/lambda/minha-funcao');
  const x = conectar(c, 'logs', '', o), l = Object.hasOwn(x.e.diarios, r[0]) ? x.e.diarios[r[0]] : null; if (!l) throw falha('ResourceNotFoundException', 'An error occurred (ResourceNotFoundException) when calling the FilterLogEvents operation: The specified log group does not exist.', `Diários que existem: ${Object.keys(x.e.diarios).join(', ') || 'nenhum. O de uma função nasce quando ela roda pela primeira vez'}.`, 254);
  const corte = Date.now() - desde(f.since ?? '10m'), curto = f.format === 'short'; c.s.visto['logs-tail'] = true;
  return { saida: l.filter(y => y.em >= corte).map(y => { const t = new Date(y.em).toISOString(); return { t: `${cor(c, '32', curto ? t.slice(0, 19) : t.replace('Z', '000+00:00'))} ${curto ? '' : cor(c, '36', y.fluxo) + ' '}${y.msg}` }; }), dica: f.follow ? 'No programa de verdade, --follow fica esperando linhas novas até o Ctrl+C. Aqui, repita o comando.' : undefined };
}

// ---- zip e unzip
function zip(a, c) {
  const o = opcoes(a), [alvo, ...nomes] = o.r; if (!alvo || !nomes.length) return erro('zip error: Nothing to do!', 'Primeiro o nome do pacote, depois o que vai dentro: zip funcao.zip funcao.py', 12);
  const p = S.caminho(c.s, /\.\w+$/.test(alvo) ? alvo : alvo + '.zip'), velho = c.ler(p), d = velho != null ? abrirZip(velho) : {}, saida = []; if (!d) return erro(`zip error: Zip file structure invalid (${alvo})`, undefined, 3);
  for (const n of nomes) {
    const q = S.caminho(c.s, n); if (!S.existe(c.s, q)) { saida.push({ t: `\tzip warning: name not matched: ${n}`, c: 'erro' }); continue; }
    const l = S.pasta(c.s, q) ? o.f.includes('r') ? S.dentro(c.s, q).filter(y => !S.pasta(c.s, y) && y !== p) : [] : [q];
    for (const y of l) { const nome = o.f.includes('j') ? y.split('/').at(-1) : S.caminho(c.s, n) === c.s.cwd ? y.slice(c.s.cwd.length + 1) : (n.replace(/^(\.\/)+|^\/+|\/$/g, '') + y.slice(q.length)), t = c.ler(y) ?? ''; saida.push({ t: `${Object.hasOwn(d, nome) ? 'updating' : '  adding'}: ${nome} (${t.length > 60 ? `deflated ${35 + t.length % 25}%` : 'stored 0%'})` }); d[nome] = t; }
  }
  if (!Object.keys(d).length) return { saida: [...saida, { t: `\nzip error: Nothing to do! (${alvo})`, c: 'erro' }], cod: 12, dica: 'Confira o nome do arquivo com ls. Para uma pasta inteira, use zip -r.' };
  const e = S.gravar(c.s, p, ZIP + JSON.stringify(d), c.root); return e ? erro(`zip I/O error: ${e}`, undefined, 15) : { saida: o.f.includes('q') ? [] : saida };
}
function unzip(a, c) {
  const o = opcoes(a, 'd'), p = S.caminho(c.s, o.r[0] ?? ''), t = c.ler(p); if (!o.r[0] || t == null) return erro(`unzip:  cannot find or open ${o.r[0] ?? ''}`, 'Exemplo: unzip -l funcao.zip mostra o que tem dentro.', 9);
  const d = abrirZip(t); if (!d) return erro('End-of-central-directory signature not found. Either this file is not a zipfile, or it constitutes one disk of a multi-part archive.', undefined, 9); const l = Object.entries(d);
  if (o.f.includes('l')) return `Archive:  ${o.r[0]}\n  Length      Name\n---------  ----\n${l.map(([n, x]) => `${String(x.length).padStart(9)}  ${n}`).join('\n')}\n---------  -------\n${String(l.reduce((n, [, x]) => n + x.length, 0)).padStart(9)}  ${l.length} file${l.length > 1 ? 's' : ''}`;
  const raiz = S.caminho(c.s, o.v.d ?? '.'); for (const [n, x] of l) { const q = `${raiz}/${n}`; S.criarPasta(c.s, S.pai(q)); const e = S.gravar(c.s, q, x, c.root); if (e) return erro(`error:  cannot create ${n}: ${e}`, undefined, 50); }
  return `Archive:  ${o.r[0]}\n${l.map(([n]) => `  inflating: ${n}`).join('\n')}`;
}
/** O que o Tab oferece depois de aws e depois do serviço. */
export const completarAws = w => w.length === 1 ? [...Object.keys(SERVICOS), 'configure'] : w[1] === 's3' ? ['mb', 'ls', 'cp', 'mv', 'rm', 'sync', 'rb'] : SERVICOS[w[1]] ? ops(w[1] === 's3api' ? 's3' : w[1]).map(kebab) : [];
export const NUVEM = { aws, 'aws-emulator': programa, zip, unzip };
