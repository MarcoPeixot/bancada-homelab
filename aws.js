// AWS simulada: os serviços do emulador local. O comando aws (awscli.js) e o boto3 do Python chamam as mesmas operações daqui.
// Tudo o que a pessoa cria mora na memória do processo aws-emulator: parou o processo, sumiu. O de verdade também é assim.
import * as S from './sistema.js';
import { rodarLambda } from './python.js';

export const CONTA = '000000000000', REGIAO = 'us-east-1', PORTA = 9297;
export const processo = s => s.processos.find(p => p.aws);
export const emulador = s => processo(s)?.aws;
export const vazio = () => ({ baldes: {}, tabelas: {}, filas: {}, topicos: {}, funcoes: {}, papeis: {}, gatilhos: [], diarios: {}, parametros: {}, pendentes: [], porta: 9301 });

/** Erro que a AWS devolve: código, texto e, no terminal, uma dica nossa. */
export class ErroAws extends Error { constructor(codigo, texto, dica) { super(texto); this.codigo = codigo; this.dica = dica; } }
const nao = (codigo, texto, dica) => { throw new ErroAws(codigo, texto, dica); };
const ter = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
const arn = (srv, r) => `arn:aws:${srv}:${REGIAO}:${CONTA}:${r}`, novoId = () => crypto.randomUUID(), agora = () => new Date().toISOString();
const semVazio = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));
// shortcut: não é MD5 nem SHA de verdade, só um texto estável por conteúdo. Trocar se alguém for comparar com o md5sum.
const resumo = (t, n = 32) => Array.from({ length: Math.ceil(n / 12) }, (_, i) => S.codigo(t + i)).join('').slice(0, n);
const lerJson = (v, codigo, texto) => { if (v && typeof v === 'object') return v; try { return JSON.parse(v); } catch { return nao(codigo, texto, 'Confira o JSON: chaves e textos vão entre aspas duplas, e não sobra vírgula no fim.'); } };

// ---- o pacote .zip que a Lambda recebe
export const ZIP = 'PK\x03\x04';
export const abrirZip = t => { try { return t.startsWith(ZIP) ? JSON.parse(t.slice(ZIP.length)) : null; } catch { return null; } };

// ---- S3
const balde = (x, n) => ter(x.e.baldes, n) ?? nao('NoSuchBucket', 'The specified bucket does not exist', `Buckets que existem: ${Object.keys(x.e.baldes).join(', ') || 'nenhum'}. Crie com: aws s3 mb s3://${n}`);
const objeto = (x, b, k) => ter(balde(x, b).objetos, k) ?? nao('NoSuchKey', 'The specified key does not exist.', `Veja o que tem no bucket: aws s3 ls s3://${b} --recursive`);
const casa = (padrao, nome) => padrao.endsWith('*') ? nome.startsWith(padrao.slice(0, -1)) : padrao === nome;
/** Avisa quem pediu para saber que um objeto chegou ou saiu. */
function avisar(x, b, k, evento, o) {
  const a = x.e.baldes[b].avisos; if (!a) return;
  const passa = r => (r.Events ?? []).some(p => casa(p, 's3:' + evento)) && (r.Filter?.Key?.FilterRules ?? []).every(f => f.Name.toLowerCase() === 'prefix' ? k.startsWith(f.Value) : k.endsWith(f.Value));
  const msg = r => ({ Records: [{ eventVersion: '2.1', eventSource: 'aws:s3', awsRegion: REGIAO, eventTime: agora(), eventName: evento, s3: { s3SchemaVersion: '1.0', configurationId: r.Id ?? resumo(b, 12), bucket: { name: b, arn: `arn:aws:s3:::${b}` }, object: semVazio({ key: encodeURIComponent(k).replaceAll('%2F', '/').replaceAll('%20', '+'), size: o?.t.length, eTag: o && resumo(o.t) }) } }] });
  for (const r of a.LambdaFunctionConfigurations ?? []) if (passa(r)) x.e.pendentes.push({ funcao: r.LambdaFunctionArn.split(':')[6], evento: msg(r), origem: `s3:${b}` });
  for (const r of a.QueueConfigurations ?? []) if (passa(r)) porNaFila(x, r.QueueArn.split(':').at(-1), JSON.stringify(msg(r)));
  for (const r of a.TopicConfigurations ?? []) if (passa(r)) espalhar(x, r.TopicArn, JSON.stringify(msg(r)), 'Amazon S3 Notification');
}
export function porObjeto(x, b, k, t, tipo) { const o = balde(x, b).objetos[k] = semVazio({ t, em: Date.now(), tipo }); avisar(x, b, k, 'ObjectCreated:Put', o); return { ETag: `"${resumo(t)}"` }; }
function tirarObjeto(x, b, k) { const B = balde(x, b); if (ter(B.objetos, k)) { delete B.objetos[k]; avisar(x, b, k, 'ObjectRemoved:Delete'); } }

// ---- DynamoDB
const TIPOS = ['S', 'N', 'B', 'BOOL', 'NULL', 'M', 'L', 'SS', 'NS', 'BS'];
const RESERVADAS = new Set('NAME STATUS DATE TOTAL COUNT VALUE VALUES DATA TIME YEAR MONTH DAY USER TYPE KEY ITEM ITEMS SIZE ORDER STATE URL ROLE GROUP LOCATION HASH INDEX LANGUAGE PATH PUBLIC SOURCE COMMENT OWNER TIMESTAMP'.split(' '));
const tabelaDe = (x, n, longo) => ter(x.e.tabelas, n) ?? nao('ResourceNotFoundException', longo ? `Requested resource not found: Table: ${n} not found` : 'Requested resource not found', `Tabelas que existem: ${Object.keys(x.e.tabelas).join(', ') || 'nenhuma'}.`);
const invalido = (t, dica) => nao('ValidationException', t, dica);
function conferirItem(item, onde) {
  for (const [k, v] of Object.entries(item)) {
    const t = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : [];
    if (t.length !== 1 || !TIPOS.includes(t[0])) nao('ParamValidation', `Parameter validation failed:\nInvalid type for parameter ${onde}.${k}, value: ${JSON.stringify(v)}, valid types: ${TIPOS.join(', ')}`, `Cada valor do DynamoDB diz o próprio tipo: {"${k}": {"S": "texto"}} ou {"${k}": {"N": "10"}}.`);
    if (t[0] === 'N' && (typeof v.N !== 'string' || !v.N.trim() || isNaN(v.N))) invalido(`The parameter cannot be converted to a numeric value: ${v.N}`, 'Número também vai entre aspas: {"N": "10"}.');
    if (t[0] === 'M') conferirItem(v.M, `${onde}.${k}`);
  }
}
/** A chave que identifica o item, como texto. */
function chaveDe(t, item, exata) {
  if (exata && Object.keys(item).length !== t.KeySchema.length) invalido('The provided key element does not match the schema', `A chave desta tabela é: ${t.KeySchema.map(k => k.AttributeName).join(' e ')}.`);
  return JSON.stringify(t.KeySchema.map(({ AttributeName: n }) => {
    const v = ter(item, n), tipo = t.AttributeDefinitions.find(d => d.AttributeName === n).AttributeType;
    if (!v) invalido(exata ? 'The provided key element does not match the schema' : `One or more parameter values were invalid: Missing the key ${n} in the item`, `A chave desta tabela é: ${t.KeySchema.map(k => k.AttributeName).join(' e ')}. Todo item precisa dela.`);
    if (!(tipo in v)) invalido(exata ? 'The provided key element does not match the schema' : `One or more parameter values were invalid: Type mismatch for key ${n} expected: ${tipo} actual: ${Object.keys(v)[0]}`, `A chave ${n} foi criada como ${tipo === 'S' ? 'texto (S)' : 'número (N)'}.`);
    return tipo === 'N' ? Number(v.N) : v[tipo];
  }));
}
/** Nome de atributo em uma expressão: #apelido, ou o nome direto se não for palavra reservada. */
function nomeReal(n, nomes, tipo) {
  if (n[0] === '#') return ter(nomes, n) ?? invalido(`Invalid ${tipo}: An expression attribute name used in the document path is not defined; attribute name: ${n}`);
  if (RESERVADAS.has(n.toUpperCase())) invalido(`Invalid ${tipo}: Attribute name is a reserved keyword; reserved keyword: ${n}`, `"${n}" é palavra reservada do DynamoDB. Use um apelido: troque por #${n} e passe --expression-attribute-names '{"#${n}":"${n}"}'.`);
  return n;
}
const valorDe = (n, vals, tipo) => ter(vals, n) ?? invalido(`Invalid ${tipo}: An expression attribute value used in expression is not defined; attribute value: ${n}`, 'Todo :nome da expressão precisa aparecer em ExpressionAttributeValues.');
const buscar = (item, caminho, nomes, tipo) => caminho.split('.').reduce((o, k) => ter(o?.M, nomeReal(k, nomes, tipo)), { M: item });
const comparar = (a, b) => { if (!a || !b) return NaN; const t = Object.keys(a)[0]; if (!(t in b)) return NaN; const [p, q] = t === 'N' ? [+a.N, +b.N] : [a[t], b[t]]; return p < q ? -1 : p > q ? 1 : JSON.stringify(p) === JSON.stringify(q) ? 0 : NaN; };
/** Avalia uma condição do DynamoDB para um item: preco > :p AND begins_with(nome, :n) */
function condicao(texto, item, nomes, vals, tipo) {
  const f = texto.match(/<>|<=|>=|[=<>(),]|:\w+|#?\w[\w.#-]*/g) ?? []; let i = 0;
  const ruim = () => invalido(`Invalid ${tipo}: Syntax error; token: "${f[i] ?? '<EOF>'}", near: "${f.slice(Math.max(0, i - 1), i + 2).join(' ')}"`), eh = p => f[i]?.toUpperCase() === p, come = p => eh(p) ? !!++i : false, exige = p => come(p) || ruim();
  const operando = () => { const n = f[i++]; if (!n || /^[=<>(),]/.test(n)) { i--; ruim(); } if (n === 'size' && f[i] === '(') { i++; const v = operando(); exige(')'); const y = v && Object.values(v)[0]; return y == null ? undefined : { N: String(y.length ?? Object.keys(y).length) }; } return n[0] === ':' ? valorDe(n, vals, tipo) : buscar(item, n, nomes, tipo); };
  const termo = () => {
    if (come('NOT')) return !termo();
    if (come('(')) { const r = ou(); exige(')'); return r; }
    const fn = f[i + 1] === '(' && f[i];
    if (fn && fn !== 'size') {
      i += 2; const a = operando(), b = come(',') ? operando() : null; exige(')'); const v = a && Object.values(a)[0], w = b && Object.values(b)[0];
      return { attribute_exists: () => !!a, attribute_not_exists: () => !a, begins_with: () => typeof v === 'string' && v.startsWith(w), contains: () => typeof v === 'string' ? v.includes(w) : !!v?.some?.(y => y === w || comparar(y, b) === 0), attribute_type: () => !!a && w in a }[fn]?.() ?? invalido(`Invalid ${tipo}: Invalid function name; function: ${fn}`);
    }
    const a = operando(), op = f[i]?.toUpperCase();
    if (come('BETWEEN')) { const b = operando(); exige('AND'); const c = operando(); return comparar(a, b) >= 0 && comparar(a, c) <= 0; }
    if (come('IN')) { exige('('); let r = false; do r = comparar(a, operando()) === 0 || r; while (come(',')); exige(')'); return r; }
    if (!['=', '<>', '<', '<=', '>', '>='].includes(op)) ruim(); i++;
    const r = comparar(a, operando()); return op === '=' ? r === 0 : op === '<>' ? r !== 0 : op === '<' ? r < 0 : op === '<=' ? r <= 0 : op === '>' ? r > 0 : r >= 0;
  };
  const e = () => { let r = termo(); while (come('AND')) { const q = termo(); r = r && q; } return r; }, ou = () => { let r = e(); while (come('OR')) { const q = e(); r = r || q; } return r; };
  const r = ou(); if (i < f.length) ruim(); return r;
}
/** SET, ADD e REMOVE em um item. */
function mudarItem(item, texto, nomes, vals) {
  const tipo = 'UpdateExpression', partes = texto.trim().split(/\b(SET|REMOVE|ADD|DELETE)\b/i).slice(1), antes = structuredClone(item); if (!partes.length) invalido(`Invalid ${tipo}: Syntax error; token: "${texto.trim().split(/\s/)[0]}", near: "${texto.trim().slice(0, 20)}"`, 'A expressão começa com SET, ADD ou REMOVE: SET preco = :p');
  const num = v => v && 'N' in v ? +v.N : invalido('An operand in the update expression has an incorrect data type', 'Só dá para somar números (N).');
  const lado = t => { t = t.trim(); let m;
    if ((m = t.match(/^if_not_exists\(\s*([^,]+),\s*(.+)\)$/))) return buscar(antes, m[1].trim(), nomes, tipo) ?? lado(m[2]);
    if ((m = t.match(/^list_append\(\s*([^,]+(?:\([^)]*\))?),\s*(.+)\)$/))) return { L: [...(lado(m[1])?.L ?? []), ...(lado(m[2])?.L ?? [])] };
    if ((m = t.match(/^((?:[^()]|\([^()]*\))+?)\s*([+-])\s*([^+]+)$/))) return { N: String(+(num(lado(m[1])) + (m[2] === '+' ? 1 : -1) * num(lado(m[3]))).toFixed(10)) };
    return t[0] === ':' ? valorDe(t, vals, tipo) : buscar(antes, t, nomes, tipo) ?? invalido('The provided expression refers to an attribute that does not exist in the item', 'O item ainda não tem esse campo. Use if_not_exists(campo, :zero).'); };
  const alvo = c => { const p = c.trim().split('.').map(k => nomeReal(k, nomes, tipo)), fim = p.pop(); return [p.reduce((o, k) => ter(o, k)?.M ?? invalido('The document path provided in the update expression is invalid for update'), item), fim]; };
  for (let i = 0; i < partes.length; i += 2) for (const c of partes[i + 1].split(/,(?![^(]*\))/).filter(y => y.trim())) {
    const acao = partes[i].toUpperCase();
    if (acao === 'REMOVE') { const [o, k] = alvo(c); delete o[k]; continue; }
    if (acao === 'SET') { const j = c.indexOf('='); if (j < 0) invalido(`Invalid ${tipo}: Syntax error; token: "<EOF>", near: "${c.trim()}"`); const [o, k] = alvo(c.slice(0, j)); o[k] = lado(c.slice(j + 1)); continue; }
    const [n, v] = c.trim().split(/\s+/), [o, k] = alvo(n), val = valorDe(v ?? '', vals, tipo); if (acao === 'DELETE') invalido('DELETE only supports set data types'); o[k] = { N: String(+((o[k] ? num(o[k]) : 0) + num(val)).toFixed(10)) };
  }
  return antes;
}
const checar = (p, item) => { if (p.ConditionExpression && !condicao(p.ConditionExpression, item ?? {}, p.ExpressionAttributeNames, p.ExpressionAttributeValues, 'ConditionExpression')) nao('ConditionalCheckFailedException', 'The conditional request failed', 'A condição não valeu, então nada foi gravado. É assim que se evita processar a mesma coisa duas vezes.'); };
const projetar = (p, item) => !p.ProjectionExpression ? item : Object.fromEntries(p.ProjectionExpression.split(',').map(n => nomeReal(n.trim(), p.ExpressionAttributeNames, 'ProjectionExpression')).filter(n => ter(item, n)).map(n => [n, item[n]]));
function listarItens(p, x, por) {
  const t = tabelaDe(x, p.TableName), vistos = Object.values(t.itens).filter(it => !por || condicao(por, it, p.ExpressionAttributeNames, p.ExpressionAttributeValues, 'KeyConditionExpression'));
  const ordem = por && t.KeySchema[1]?.AttributeName; if (ordem) vistos.sort((a, b) => comparar(a[ordem], b[ordem]) * (p.ScanIndexForward === false ? -1 : 1));
  const l = vistos.slice(0, p.Limit ?? Infinity).filter(it => !p.FilterExpression || condicao(p.FilterExpression, it, p.ExpressionAttributeNames, p.ExpressionAttributeValues, 'FilterExpression'));
  return { ...(p.Select === 'COUNT' ? {} : { Items: l.map(it => projetar(p, it)) }), Count: l.length, ScannedCount: vistos.length };
}
const fichaTabela = t => ({ AttributeDefinitions: t.AttributeDefinitions, TableName: t.TableName, KeySchema: t.KeySchema, TableStatus: 'ACTIVE', CreationDateTime: t.criada, ProvisionedThroughput: { NumberOfDecreasesToday: 0, ReadCapacityUnits: 0, WriteCapacityUnits: 0, ...t.vazao }, TableSizeBytes: JSON.stringify(t.itens).length - 2, ItemCount: Object.keys(t.itens).length, TableArn: arn('dynamodb', `table/${t.TableName}`), TableId: t.id, ...(t.vazao ? {} : { BillingModeSummary: { BillingMode: 'PAY_PER_REQUEST' } }) });

// ---- SQS e SNS
const ESPERA = 30e3;
const fila = (x, url) => ter(x.e.filas, String(url).split('/').at(-1)) ?? nao('AWS.SimpleQueueService.NonExistentQueue', 'The specified queue does not exist.', `Filas que existem: ${Object.keys(x.e.filas).join(', ') || 'nenhuma'}. O --queue-url pede o endereço inteiro: veja com aws sqs list-queues.`);
const urlFila = n => `https://127.0.0.1:${PORTA}/${CONTA}/${n}`;
function porNaFila(x, n, corpo) { const f = ter(x.e.filas, n); if (!f) return null; const m = { id: novoId(), corpo, em: Date.now(), ate: 0, vezes: 0 }; f.msgs.push(m); return m; }
const visiveis = f => f.msgs.filter(m => m.ate <= Date.now());
/** Para onde vai a mensagem que falhou vezes demais. */
const desvio = f => { try { const r = JSON.parse(f.atributos.RedrivePolicy); return { nome: r.deadLetterTargetArn.split(':').at(-1), max: +r.maxReceiveCount }; } catch { return null; } };
export { desvio };
const registroSqs = (f, m) => ({ messageId: m.id, receiptHandle: resumo(m.id + m.vezes, 48), body: m.corpo, attributes: { ApproximateReceiveCount: String(m.vezes), SentTimestamp: String(m.em) }, messageAttributes: {}, md5OfBody: resumo(m.corpo), eventSource: 'aws:sqs', eventSourceARN: arn('sqs', f.nome), awsRegion: REGIAO });
const topico = (x, a) => ter(x.e.topicos, String(a).split(':').at(-1)) ?? nao('NotFound', 'Topic does not exist', 'Veja os tópicos com aws sns list-topics.');
function espalhar(x, a, Message, Subject) {
  const t = topico(x, a), MessageId = novoId(), Sns = semVazio({ Type: 'Notification', MessageId, TopicArn: arn('sns', t.nome), Subject, Message, Timestamp: agora() }); t.vezes = (t.vezes ?? 0) + 1;
  for (const i of t.assinantes) {
    if (i.Protocol === 'sqs') porNaFila(x, i.Endpoint.split(':').at(-1), JSON.stringify(Sns, null, 2));
    if (i.Protocol === 'lambda') x.e.pendentes.push({ funcao: i.Endpoint.split(':')[6], evento: { Records: [{ EventSource: 'aws:sns', EventVersion: '1.0', EventSubscriptionArn: i.SubscriptionArn, Sns }] }, origem: `sns:${t.nome}` });
  }
  return { MessageId };
}

// ---- Lambda
const funcao = (x, n) => ter(x.e.funcoes, String(n).split(':')[6] ?? String(n).split(':')[0]) ?? nao('ResourceNotFoundException', `Function not found: ${arn('lambda', `function:${n}`)}`, `Funções que existem: ${Object.keys(x.e.funcoes).join(', ') || 'nenhuma'}.`);
const codigoDe = p => { const t = p.ZipFile ?? p.Code?.ZipFile ?? (p.Code?.S3Bucket ? undefined : null); if (t == null) nao('InvalidParameterValueException', 'Please provide a source for function code.', 'Mande o pacote com --zip-file fileb://funcao.zip'); return abrirZip(t) ?? nao('InvalidParameterValueException', 'Could not unzip uploaded file. Please check your file, then try to upload again.', 'O arquivo não é um .zip. Crie com: zip funcao.zip funcao.py'); };
const fichaFuncao = f => semVazio({ FunctionName: f.FunctionName, FunctionArn: arn('lambda', `function:${f.FunctionName}`), Runtime: f.Runtime, Role: f.Role, Handler: f.Handler, CodeSize: JSON.stringify(f.arquivos).length, Description: f.Description ?? '', Timeout: f.Timeout, MemorySize: f.MemorySize, LastModified: f.mudou, CodeSha256: resumo(JSON.stringify(f.arquivos), 43) + '=', Version: '$LATEST', Environment: f.Environment?.Variables ? { Variables: f.Environment.Variables } : undefined, State: 'Active', LastUpdateStatus: 'Successful', PackageType: 'Zip', Architectures: ['x86_64'] });
const PYTHON = /^python3\.(9|1[0-4])$/;
function ajustar(f, p) {
  if (p.Runtime && !PYTHON.test(p.Runtime)) nao('InvalidParameterValueException', `Value ${p.Runtime} at 'runtime' failed to satisfy constraint: Member must satisfy enum value set: [python3.13, python3.12, ...]`, 'Neste simulador as funções rodam em Python: --runtime python3.13');
  if (p.Handler && !p.Handler.includes('.')) nao('InvalidParameterValueException', `Value '${p.Handler}' at 'handler' failed to satisfy constraint`, 'O handler é arquivo.função: soma.lambda_handler quer dizer a função lambda_handler do arquivo soma.py.');
  if (p.Timeout !== undefined && !(p.Timeout >= 1 && p.Timeout <= 900)) nao('ValidationException', `1 validation error detected: Value '${p.Timeout}' at 'timeout' failed to satisfy constraint: Member must have value less than or equal to 900`, 'Uma função pode rodar por no máximo 15 minutos, que são 900 segundos.');
  for (const k of ['Runtime', 'Handler', 'Timeout', 'MemorySize', 'Environment', 'Description', 'Role']) if (p[k] !== undefined) f[k] = p[k];
  f.mudou = agora().replace('Z', '+0000'); f.quente = false;
}
const anotar = (x, f, texto) => { const g = x.e.diarios[`/aws/lambda/${f.FunctionName}`] ??= []; for (const msg of texto) g.push({ em: Date.now(), fluxo: f.fluxo, msg }); if (g.length > 300) g.splice(0, g.length - 300); };
/** Executa a função de verdade, no Python do simulador, e anota no diário. */
function executar(x, f, evento) {
  const t0 = performance.now(), pedido = novoId(), fria = !f.quente; let dito = '', idas = 0;
  if (fria) { f.quente = true; f.fluxo = `${agora().slice(0, 10).replaceAll('-', '/')}/[$LATEST]${resumo(pedido)}`; }
  const s = { usuario: 'sbx_user1051', host: '169.254.76.1', distro: 'fedora', cwd: '/var/task', root: false, arquivos: { '/': null, '/var': null, '/var/task': null, '/tmp': null }, perm: {}, donos: {}, pesos: {}, funcoes: {}, montagens: {}, processos: [], servicos: {}, modelos: [], visto: {}, pacotes: ['python', 'boto3'], fw: {}, grupo: [],
    vars: { AWS_REGION: REGIAO, AWS_DEFAULT_REGION: REGIAO, AWS_LAMBDA_FUNCTION_NAME: f.FunctionName, AWS_LAMBDA_FUNCTION_MEMORY_SIZE: String(f.MemorySize), TZ: ':UTC', ...f.Environment?.Variables } };
  for (const [n, t] of Object.entries(f.arquivos)) { S.criarPasta(s, S.pai(`/var/task/${n}`)); s.arquivos[`/var/task/${n}`] = t; }
  const dentro = { ...x, de: f }, nada = { script: () => 127, invocar: () => 127 };
  const c = { s, m: x.m, root: false, args: [], stdin: '', tty: false, conta: { n: 0 }, sh: nada, saida: i => { dito += (i.t ?? '') + (i.nl === false ? '' : '\n'); }, erros: i => { dito += i.t + '\n'; }, dica() {}, ler: p => s.arquivos[p] ?? null, executavel: () => false, temComando: () => false, arrumar() {}, boto: { ops, chamar: (srv, op, p) => { idas++; return operar(dentro, srv, op, p); } } };
  const r = rodarLambda(c, f.Handler, evento, { nome: f.FunctionName, id: pedido, memoria: f.MemorySize, grupo: `/aws/lambda/${f.FunctionName}`, fluxo: f.fluxo, arn: arn('lambda', `function:${f.FunctionName}`), versao: f.Runtime.slice(6) + '.9' }, f.Timeout);
  const ms = r.tempo ? f.Timeout * 1000 : (r.dormiu ?? 0) * 1000 + 1.4 + idas * 9 + (performance.now() - t0), n = v => v.toFixed(2);
  const erro = r.tempo ? { errorType: 'Sandbox.Timedout', errorMessage: `RequestId: ${pedido} Error: Task timed out after ${n(f.Timeout)} seconds` } : r.erro;
  anotar(x, f, [`START RequestId: ${pedido} Version: $LATEST`, ...(dito ? dito.replace(/\n$/, '').split('\n') : []), ...(r.tempo ? [`${agora()} ${pedido} Task timed out after ${n(f.Timeout)} seconds`] : r.erro ? [`[ERROR] ${r.erro.errorType}: ${r.erro.errorMessage}${r.erro.stackTrace?.length ? '\nTraceback (most recent call last):\n' + r.erro.stackTrace.join('').replace(/\n$/, '') : ''}`] : []),
    `END RequestId: ${pedido}`, `REPORT RequestId: ${pedido}\tDuration: ${n(ms)} ms\tBilled Duration: ${Math.ceil(ms)} ms\tMemory Size: ${f.MemorySize} MB\tMax Memory Used: ${Math.min(f.MemorySize, 38 + Object.keys(f.arquivos).length)} MB${fria ? `\tInit Duration: ${n(96 + Math.random() * 30)} ms` : ''}`]);
  f.vezes++; if (erro) f.falhas++;
  x.rodou.push({ nome: f.FunctionName, falhou: !!erro, motivo: erro?.errorMessage });
  return erro ? { falhou: true, corpo: JSON.stringify(erro) } : { corpo: r.valor };
}
const MAX_VOLTAS = 16; // a AWS também corta laços de função que dispara a si mesma
/** Entrega o que ficou pendente: avisos do S3 e do SNS, e mensagens das filas ligadas a funções. */
export function girar(x) {
  const { e } = x, tentadas = new Set();
  for (let n = 0; ;) {
    const p = e.pendentes.shift();
    if (p) {
      const f = ter(e.funcoes, p.funcao); if (!f) continue;
      if (++n > MAX_VOLTAS) { e.pendentes = []; x.laco = f.FunctionName; return; }
      executar(x, f, p.evento); continue;
    }
    const g = e.gatilhos.find(y => y.ligado && ter(e.filas, y.fila) && ter(e.funcoes, y.funcao) && visiveis(e.filas[y.fila]).some(m => !tentadas.has(m.id))); if (!g) return;
    if (++n > MAX_VOLTAS * 4) { x.laco = g.funcao; return; }
    const q = e.filas[g.fila], lote = visiveis(q).filter(m => !tentadas.has(m.id)).slice(0, g.lote); for (const m of lote) m.vezes++;
    const r = executar(x, e.funcoes[g.funcao], { Records: lote.map(m => registroSqs(q, m)) });
    let ruins = r.falhou ? lote.map(m => m.id) : []; if (g.parcial && !r.falhou) try { ruins = (JSON.parse(r.corpo).batchItemFailures ?? []).map(b => b.itemIdentifier); } catch { /* resposta sem lista de falhas: deu tudo certo */ }
    const d = desvio(q), feitas = lote.filter(m => !ruins.includes(m.id)); q.msgs = q.msgs.filter(m => !feitas.includes(m));
    for (const m of lote.filter(y => ruins.includes(y.id))) {
      if (d && m.vezes >= d.max && ter(e.filas, d.nome)) { q.msgs = q.msgs.filter(y => y !== m); e.filas[d.nome].msgs.push({ ...m, vezes: 0, ate: 0, veio: q.nome }); x.desviou = d.nome; }
      else if (!d) { tentadas.add(m.id); m.ate = Date.now() + ESPERA; } // shortcut: com fila de mensagens mortas, as novas tentativas saem na hora, sem esperar os 30 s
    }
  }
}
/** Pedido HTTP que chega à URL de uma função. */
export function atenderUrl(s, nome, rota, { metodo = 'GET', corpo } = {}) {
  const e = emulador(s), f = ter(e?.funcoes, nome); if (!f?.url) return { status: 404, html: '{"Message":null}' };
  if (f.url.AuthType !== 'NONE') return { status: 403, html: '{"Message":"Forbidden"}' };
  const x = { s, e, m: null, rodou: [] }, [caminho, busca = ''] = rota.replace(/^\/*/, '/').split('?'), q = Object.fromEntries(new URLSearchParams(busca));
  const r = executar(x, f, { version: '2.0', routeKey: '$default', rawPath: caminho, rawQueryString: busca, headers: { host: `127.0.0.1:${f.url.porta}`, 'user-agent': 'Mozilla/5.0' }, ...(busca ? { queryStringParameters: q } : {}), requestContext: { accountId: CONTA, http: { method: metodo, path: caminho, protocol: 'HTTP/1.1', sourceIp: '127.0.0.1' }, requestId: novoId(), stage: '$default' }, ...(corpo ? { body: corpo } : {}), isBase64Encoded: false });
  girar(x); if (r.falhou) return { status: 502, html: 'Internal Server Error', funcao: nome };
  let v; try { v = JSON.parse(r.corpo); } catch { v = r.corpo; }
  const cheia = v && typeof v === 'object' && 'statusCode' in v, html = cheia ? v.body ?? '' : v; return { status: cheia ? +v.statusCode : 200, html: typeof html === 'string' ? html : JSON.stringify(html), funcao: nome };
}
S.aoPedirFuncao(atenderUrl);

// ---- operações. A especificação lista os parâmetros: ! obrigatório, * lista, {} estrutura, # número, ? liga/desliga.
const PAPEL = /^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/;
const fichaPapel = r => ({ Path: '/', RoleName: r.nome, RoleId: 'AROA' + resumo(r.nome, 17).toUpperCase(), Arn: `arn:aws:iam::${CONTA}:role/${r.nome}`, CreateDate: r.criado, AssumeRolePolicyDocument: r.confia });
const papel = (x, n) => ter(x.e.papeis, n) ?? nao('NoSuchEntity', `The role with name ${n} cannot be found.`);
const grupo = (x, n) => ter(x.e.diarios, n) ?? nao('ResourceNotFoundException', 'The specified log group does not exist.', 'O diário de uma função só nasce depois que ela roda pela primeira vez.');
const fichaGatilho = g => ({ UUID: g.id, BatchSize: g.lote, EventSourceArn: arn('sqs', g.fila), FunctionArn: arn('lambda', `function:${g.funcao}`), State: g.ligado ? 'Enabled' : 'Disabled', ...(g.parcial ? { FunctionResponseTypes: ['ReportBatchItemFailures'] } : {}) });
const gatilho = (x, id) => x.e.gatilhos.find(g => g.id === id) ?? nao('ResourceNotFoundException', 'The resource you requested does not exist.');
const urlDe = f => ({ FunctionUrl: `http://127.0.0.1:${f.url.porta}/`, FunctionArn: arn('lambda', `function:${f.FunctionName}`), AuthType: f.url.AuthType, CreationTime: f.url.criada });
const COND = 'ConditionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} ReturnValues';
export const OPS = {
  sts: { GetCallerIdentity: ['', () => ({ UserId: 'AIDAEMULATOR', Account: CONTA, Arn: `arn:aws:iam::${CONTA}:user/emulator` })] },
  s3: {
    CreateBucket: ['Bucket! CreateBucketConfiguration{} ObjectOwnership', (p, x) => { if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(p.Bucket)) nao('InvalidBucketName', 'The specified bucket is not valid.', 'Nome de bucket tem de 3 a 63 letras minúsculas, números, pontos ou hífens.'); x.e.baldes[p.Bucket] ??= { criado: Date.now(), objetos: {}, avisos: null }; return { Location: '/' + p.Bucket }; }],
    ListBuckets: ['', (p, x) => ({ Buckets: Object.entries(x.e.baldes).map(([Name, b]) => ({ Name, CreationDate: new Date(b.criado).toISOString() })), Owner: { DisplayName: 'emulator', ID: resumo('dono', 64) } })],
    HeadBucket: ['Bucket!', (p, x) => { if (!ter(x.e.baldes, p.Bucket)) nao('404', 'Not Found'); return { BucketRegion: REGIAO }; }],
    DeleteBucket: ['Bucket!', (p, x) => { if (Object.keys(balde(x, p.Bucket).objetos).length) nao('BucketNotEmpty', 'The bucket you tried to delete is not empty', `Esvazie antes: aws s3 rm s3://${p.Bucket} --recursive`); delete x.e.baldes[p.Bucket]; }],
    PutObject: ['Bucket! Key! Body ContentType', (p, x) => porObjeto(x, p.Bucket, p.Key, String(p.Body ?? ''), p.ContentType)],
    GetObject: ['Bucket! Key!', (p, x) => { const o = objeto(x, p.Bucket, p.Key); return { AcceptRanges: 'bytes', LastModified: new Date(o.em).toISOString(), ContentLength: o.t.length, ETag: `"${resumo(o.t)}"`, ContentType: o.tipo ?? 'binary/octet-stream', Metadata: {}, Body: o.t }; }],
    HeadObject: ['Bucket! Key!', (p, x) => { const o = ter(ter(x.e.baldes, p.Bucket)?.objetos, p.Key) ?? nao('404', 'Not Found', 'Não existe um objeto com essa chave.'); return { AcceptRanges: 'bytes', LastModified: new Date(o.em).toISOString(), ContentLength: o.t.length, ETag: `"${resumo(o.t)}"`, ContentType: o.tipo ?? 'binary/octet-stream', Metadata: {} }; }],
    CopyObject: ['Bucket! Key! CopySource!', (p, x) => { const [b, ...k] = (p.CopySource.Bucket ? `${p.CopySource.Bucket}/${p.CopySource.Key}` : p.CopySource.replace(/^\//, '')).split('/'), o = objeto(x, b, decodeURIComponent(k.join('/'))); return { CopyObjectResult: { ...porObjeto(x, p.Bucket, p.Key, o.t, o.tipo), LastModified: agora() } }; }],
    DeleteObject: ['Bucket! Key!', (p, x) => tirarObjeto(x, p.Bucket, p.Key)],
    ListObjectsV2: ['Bucket! Prefix MaxKeys#', (p, x) => { const l = Object.entries(balde(x, p.Bucket).objetos).filter(([k]) => k.startsWith(p.Prefix ?? '')).sort(([a], [b]) => a < b ? -1 : 1).slice(0, p.MaxKeys ?? 1000); return { ...(l.length ? { Contents: l.map(([Key, o]) => ({ Key, LastModified: new Date(o.em).toISOString(), ETag: `"${resumo(o.t)}"`, Size: o.t.length, StorageClass: 'STANDARD' })) } : {}), KeyCount: l.length, IsTruncated: false, Name: p.Bucket, Prefix: p.Prefix ?? '' }; }],
    PutBucketNotificationConfiguration: ['Bucket! NotificationConfiguration!{}', (p, x) => {
      const n = p.NotificationConfiguration, b = balde(x, p.Bucket), dono = { LambdaFunctionConfigurations: ['LambdaFunctionArn', a => ter(x.e.funcoes, a.split(':')[6])], QueueConfigurations: ['QueueArn', a => ter(x.e.filas, a.split(':').at(-1))], TopicConfigurations: ['TopicArn', a => ter(x.e.topicos, a.split(':').at(-1))] };
      for (const [k, l] of Object.entries(n)) { const [campo, achar] = dono[k] ?? nao('ParamValidation', `Parameter validation failed:\nUnknown parameter in NotificationConfiguration: "${k}", must be one of: ${Object.keys(dono).join(', ')}`); for (const r of l) if (!Array.isArray(r.Events) || !achar(String(r[campo]))) nao('InvalidArgument', 'Unable to validate the following destination configurations', `O ${campo} "${r[campo]}" não existe. Confira o nome e crie o destino antes de ligar o aviso.`); }
      b.avisos = n;
    }],
    GetBucketNotificationConfiguration: ['Bucket!', (p, x) => balde(x, p.Bucket).avisos ?? {}],
  },
  lambda: {
    CreateFunction: ['FunctionName! Runtime Role! Handler ZipFile Code{} Timeout# MemorySize# Environment{} Description Architectures* PackageType', (p, x) => {
      if (!PAPEL.test(p.Role)) nao('ValidationException', `1 validation error detected: Value '${p.Role}' at 'role' failed to satisfy constraint: Member must satisfy regular expression pattern: arn:(aws[a-zA-Z-]*)?:iam::\\d{12}:role/?[a-zA-Z_0-9+=,.@\\-_/]+`, `O --role é o ARN inteiro: arn:aws:iam::${CONTA}:role/NOME`);
      if (ter(x.e.funcoes, p.FunctionName)) nao('ResourceConflictException', `Function already exist: ${p.FunctionName}`, `Para trocar o código: aws lambda update-function-code --function-name ${p.FunctionName} --zip-file fileb://funcao.zip`);
      if (!p.Runtime || !p.Handler) nao('InvalidParameterValueException', 'Runtime and Handler are mandatory parameters for functions created with deployment packages.', 'Acrescente --runtime python3.13 --handler arquivo.função');
      const f = { FunctionName: p.FunctionName, Timeout: 3, MemorySize: 128, arquivos: codigoDe(p), politica: [], usa: [], vezes: 0, falhas: 0, url: null }; ajustar(f, p); x.e.funcoes[p.FunctionName] = f; return fichaFuncao(f);
    }],
    UpdateFunctionCode: ['FunctionName! ZipFile', (p, x) => { const f = funcao(x, p.FunctionName); f.arquivos = codigoDe(p); ajustar(f, {}); return fichaFuncao(f); }],
    UpdateFunctionConfiguration: ['FunctionName! Runtime Role Handler Timeout# MemorySize# Environment{} Description', (p, x) => { const f = funcao(x, p.FunctionName); ajustar(f, p); return fichaFuncao(f); }],
    Invoke: ['FunctionName! Payload InvocationType LogType', (p, x) => {
      const f = funcao(x, p.FunctionName); let evento = {}; if (p.Payload) try { evento = JSON.parse(p.Payload); } catch { nao('InvalidRequestContentException', `Could not parse request body into json: Could not parse payload into json: Unexpected character`, 'O --payload precisa ser JSON.'); }
      if (p.InvocationType === 'Event') { x.e.pendentes.push({ funcao: f.FunctionName, evento, origem: 'invoke' }); return { StatusCode: 202, Payload: '' }; }
      const r = executar(x, f, evento); return { StatusCode: 200, ...(r.falhou ? { FunctionError: 'Unhandled' } : {}), ExecutedVersion: '$LATEST', Payload: r.corpo };
    }],
    ListFunctions: ['', (p, x) => ({ Functions: Object.values(x.e.funcoes).map(fichaFuncao) })],
    GetFunction: ['FunctionName!', (p, x) => { const f = funcao(x, p.FunctionName); return { Configuration: fichaFuncao(f), Code: { RepositoryType: 'S3', Location: `https://127.0.0.1:${PORTA}/codigo/${f.FunctionName}` } }; }],
    GetFunctionConfiguration: ['FunctionName!', (p, x) => fichaFuncao(funcao(x, p.FunctionName))],
    DeleteFunction: ['FunctionName!', (p, x) => { const f = funcao(x, p.FunctionName); delete x.e.funcoes[f.FunctionName]; x.e.gatilhos = x.e.gatilhos.filter(g => g.funcao !== f.FunctionName); }],
    AddPermission: ['FunctionName! StatementId! Action! Principal! SourceArn SourceAccount FunctionUrlAuthType', (p, x) => { const f = funcao(x, p.FunctionName); if (f.politica.some(y => y.Sid === p.StatementId)) nao('ResourceConflictException', `The statement id (${p.StatementId}) provided already exists. Please provide a new statement id, or remove the existing statement.`); const st = { Sid: p.StatementId, Effect: 'Allow', Principal: p.Principal === '*' ? '*' : { Service: p.Principal }, Action: p.Action, Resource: arn('lambda', `function:${f.FunctionName}`), ...(p.SourceArn ? { Condition: { ArnLike: { 'AWS:SourceArn': p.SourceArn } } } : {}) }; f.politica.push(st); return { Statement: JSON.stringify(st) }; }],
    GetPolicy: ['FunctionName!', (p, x) => { const f = funcao(x, p.FunctionName); if (!f.politica.length) nao('ResourceNotFoundException', 'The resource you requested does not exist.'); return { Policy: JSON.stringify({ Version: '2012-10-17', Id: 'default', Statement: f.politica }) }; }],
    CreateFunctionUrlConfig: ['FunctionName! AuthType!', (p, x) => { const f = funcao(x, p.FunctionName); if (!['NONE', 'AWS_IAM'].includes(p.AuthType)) nao('ValidationException', `Value '${p.AuthType}' at 'authType' failed to satisfy constraint: Member must satisfy enum value set: [NONE, AWS_IAM]`); if (f.url) nao('ResourceConflictException', `Failed to create function url config for [functionArn = ${arn('lambda', `function:${f.FunctionName}`)}]. Error message:  FunctionUrlConfig exists for this Lambda function`); f.url = { porta: x.e.porta++, AuthType: p.AuthType, criada: agora() }; return urlDe(f); }],
    GetFunctionUrlConfig: ['FunctionName!', (p, x) => { const f = funcao(x, p.FunctionName); return f.url ? urlDe(f) : nao('ResourceNotFoundException', 'The resource you requested does not exist.'); }],
    DeleteFunctionUrlConfig: ['FunctionName!', (p, x) => { funcao(x, p.FunctionName).url = null; }],
    CreateEventSourceMapping: ['FunctionName! EventSourceArn! BatchSize# Enabled? FunctionResponseTypes*', (p, x) => { const f = funcao(x, p.FunctionName), n = p.EventSourceArn.split(':').at(-1); if (!/^arn:aws:sqs:/.test(p.EventSourceArn)) nao('InvalidParameterValueException', 'Unrecognized event source.', 'Neste simulador a origem é uma fila do SQS.'); if (!ter(x.e.filas, n)) nao('InvalidParameterValueException', `Error occurred while ReceiveMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.`); if (x.e.gatilhos.some(g => g.fila === n && g.funcao === f.FunctionName)) nao('ResourceConflictException', `An event source mapping with SQS arn (" ${p.EventSourceArn} ") and function (" ${f.FunctionName} ") already exists.`); const g = { id: novoId(), fila: n, funcao: f.FunctionName, lote: p.BatchSize ?? 10, ligado: p.Enabled ?? true, parcial: !!p.FunctionResponseTypes?.includes('ReportBatchItemFailures') }; x.e.gatilhos.push(g); return fichaGatilho(g); }],
    ListEventSourceMappings: ['FunctionName EventSourceArn', (p, x) => ({ EventSourceMappings: x.e.gatilhos.filter(g => !p.FunctionName || g.funcao === p.FunctionName).map(fichaGatilho) })],
    UpdateEventSourceMapping: ['UUID! Enabled? BatchSize#', (p, x) => { const g = gatilho(x, p.UUID); g.ligado = p.Enabled ?? g.ligado; g.lote = p.BatchSize ?? g.lote; return fichaGatilho(g); }],
    DeleteEventSourceMapping: ['UUID!', (p, x) => { const g = gatilho(x, p.UUID); x.e.gatilhos = x.e.gatilhos.filter(y => y !== g); return { ...fichaGatilho(g), State: 'Deleting' }; }],
  },
  dynamodb: {
    CreateTable: ['TableName! AttributeDefinitions!* KeySchema!* BillingMode ProvisionedThroughput{}', (p, x) => {
      if (p.TableName.length < 3) invalido(`1 validation error detected: Value '${p.TableName}' at 'tableName' failed to satisfy constraint: Member must have length greater than or equal to 3`, 'O nome da tabela precisa de pelo menos 3 letras.');
      const nomes = p.AttributeDefinitions.map(d => d.AttributeName), chaves = p.KeySchema.map(k => k.AttributeName);
      if (chaves.some(k => !nomes.includes(k))) invalido(`One or more parameter values were invalid: Some index key attributes are not defined in AttributeDefinitions. Keys: [${chaves.join(', ')}], AttributeDefinitions: [${nomes.join(', ')}]`, 'O nome em --key-schema precisa ser igual ao de --attribute-definitions.');
      if (nomes.length > chaves.length) invalido('One or more parameter values were invalid: Number of attributes in KeySchema does not exactly match number of attributes defined in AttributeDefinitions', 'Em --attribute-definitions vão só os campos da chave. Os outros campos do item não precisam ser declarados.');
      if (p.KeySchema[0].KeyType !== 'HASH') invalido('Invalid KeySchema: The first KeySchemaElement is not a HASH key type');
      if (p.BillingMode !== 'PAY_PER_REQUEST' && !p.ProvisionedThroughput) invalido('One or more parameter values were invalid: ReadCapacityUnits and WriteCapacityUnits must both be specified when BillingMode is PROVISIONED', 'O mais simples é pagar por uso: --billing-mode PAY_PER_REQUEST');
      if (ter(x.e.tabelas, p.TableName)) nao('ResourceInUseException', `Table already exists: ${p.TableName}`);
      const t = x.e.tabelas[p.TableName] = { TableName: p.TableName, AttributeDefinitions: p.AttributeDefinitions, KeySchema: p.KeySchema, vazao: p.BillingMode === 'PAY_PER_REQUEST' ? null : p.ProvisionedThroughput, criada: agora(), id: novoId(), itens: {} }; return { TableDescription: { ...fichaTabela(t), TableStatus: 'CREATING' } };
    }],
    ListTables: ['', (p, x) => ({ TableNames: Object.keys(x.e.tabelas).sort() })],
    DescribeTable: ['TableName!', (p, x) => ({ Table: fichaTabela(tabelaDe(x, p.TableName, true)) })],
    DeleteTable: ['TableName!', (p, x) => { const t = tabelaDe(x, p.TableName, true); delete x.e.tabelas[p.TableName]; return { TableDescription: { ...fichaTabela(t), TableStatus: 'DELETING' } }; }],
    PutItem: ['TableName! Item!{} ' + COND, (p, x) => { const t = tabelaDe(x, p.TableName); conferirItem(p.Item, 'Item'); const k = chaveDe(t, p.Item), antes = ter(t.itens, k); checar(p, antes); t.itens[k] = p.Item; return p.ReturnValues === 'ALL_OLD' && antes ? { Attributes: antes } : {}; }],
    GetItem: ['TableName! Key!{} ProjectionExpression ExpressionAttributeNames{} ConsistentRead?', (p, x) => { const t = tabelaDe(x, p.TableName); conferirItem(p.Key, 'Key'); const i = ter(t.itens, chaveDe(t, p.Key, true)); return i ? { Item: projetar(p, i) } : {}; }],
    DeleteItem: ['TableName! Key!{} ' + COND, (p, x) => { const t = tabelaDe(x, p.TableName); conferirItem(p.Key, 'Key'); const k = chaveDe(t, p.Key, true), antes = ter(t.itens, k); checar(p, antes); delete t.itens[k]; return p.ReturnValues === 'ALL_OLD' && antes ? { Attributes: antes } : {}; }],
    UpdateItem: ['TableName! Key!{} UpdateExpression ' + COND, (p, x) => {
      const t = tabelaDe(x, p.TableName); conferirItem(p.Key, 'Key'); const k = chaveDe(t, p.Key, true); checar(p, ter(t.itens, k)); const novo = structuredClone(ter(t.itens, k) ?? p.Key), antes = p.UpdateExpression ? mudarItem(novo, p.UpdateExpression, p.ExpressionAttributeNames, p.ExpressionAttributeValues) : novo;
      conferirItem(novo, 'Item'); if (chaveDe(t, novo) !== k) invalido(`One or more parameter values were invalid: Cannot update attribute ${t.KeySchema[0].AttributeName}. This attribute is part of the key`); t.itens[k] = novo; const so = o => Object.fromEntries(Object.entries(o).filter(([n, v]) => JSON.stringify(v) !== JSON.stringify(antes[n])));
      return { ALL_NEW: { Attributes: novo }, ALL_OLD: { Attributes: antes }, UPDATED_NEW: { Attributes: so(novo) } }[p.ReturnValues] ?? {};
    }],
    Scan: ['TableName! FilterExpression ProjectionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} Limit# Select', (p, x) => listarItens(p, x)],
    Query: ['TableName! KeyConditionExpression! FilterExpression ProjectionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} Limit# Select ScanIndexForward?', (p, x) => { const chave = tabelaDe(x, p.TableName).KeySchema[0].AttributeName, tem = p.KeyConditionExpression.split(/[^\w#]+/).some(n => (ter(p.ExpressionAttributeNames, n) ?? n) === chave); return tem ? listarItens(p, x, p.KeyConditionExpression) : invalido(`Query condition missed key schema element: ${chave}`, `O query procura pela chave, que aqui é ${chave}. Para procurar por outro campo, use scan com --filter-expression.`); }],
  },
  sqs: {
    CreateQueue: ['QueueName! Attributes{}', (p, x) => { if (!/^[\w-]{1,75}(\.fifo)?$/.test(p.QueueName)) nao('InvalidParameterValue', 'Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length'); const f = x.e.filas[p.QueueName] ??= { nome: p.QueueName, msgs: [], atributos: { VisibilityTimeout: '30' } }; mudarFila(x, f, p.Attributes); return { QueueUrl: urlFila(p.QueueName) }; }],
    ListQueues: ['QueueNamePrefix', (p, x) => { const l = Object.keys(x.e.filas).filter(n => n.startsWith(p.QueueNamePrefix ?? '')); return l.length ? { QueueUrls: l.map(urlFila) } : {}; }],
    GetQueueUrl: ['QueueName!', (p, x) => ({ QueueUrl: urlFila(fila(x, p.QueueName).nome) })],
    GetQueueAttributes: ['QueueUrl! AttributeNames*', (p, x) => { const f = fila(x, p.QueueUrl), v = visiveis(f).length, tudo = { QueueArn: arn('sqs', f.nome), ApproximateNumberOfMessages: String(v), ApproximateNumberOfMessagesNotVisible: String(f.msgs.length - v), ...f.atributos }, l = p.AttributeNames ?? []; return l.length ? { Attributes: l.includes('All') ? tudo : Object.fromEntries(l.filter(k => k in tudo).map(k => [k, tudo[k]])) } : {}; }],
    SetQueueAttributes: ['QueueUrl! Attributes!{}', (p, x) => mudarFila(x, fila(x, p.QueueUrl), p.Attributes)],
    SendMessage: ['QueueUrl! MessageBody! DelaySeconds#', (p, x) => { const m = porNaFila(x, fila(x, p.QueueUrl).nome, p.MessageBody); m.ate = p.DelaySeconds ? Date.now() + p.DelaySeconds * 1000 : 0; return { MD5OfMessageBody: resumo(p.MessageBody), MessageId: m.id }; }],
    ReceiveMessage: ['QueueUrl! MaxNumberOfMessages# WaitTimeSeconds# VisibilityTimeout# AttributeNames* MessageSystemAttributeNames*', (p, x) => { const f = fila(x, p.QueueUrl), l = visiveis(f).slice(0, p.MaxNumberOfMessages ?? 1); for (const m of l) { m.vezes++; m.ate = Date.now() + (p.VisibilityTimeout ?? +f.atributos.VisibilityTimeout) * 1000; } return l.length ? { Messages: l.map(m => { const r = registroSqs(f, m); return { MessageId: m.id, ReceiptHandle: r.receiptHandle, MD5OfBody: r.md5OfBody, Body: m.corpo, ...(p.AttributeNames || p.MessageSystemAttributeNames ? { Attributes: r.attributes } : {}) }; }) } : {}; }],
    DeleteMessage: ['QueueUrl! ReceiptHandle!', (p, x) => { const f = fila(x, p.QueueUrl), m = f.msgs.find(y => resumo(y.id + y.vezes, 48) === p.ReceiptHandle); if (!m) nao('ReceiptHandleIsInvalid', `The input receipt handle "${p.ReceiptHandle}" is not a valid receipt handle.`, 'O ReceiptHandle muda a cada receive-message. Use o da última leitura.'); f.msgs = f.msgs.filter(y => y !== m); }],
    PurgeQueue: ['QueueUrl!', (p, x) => { fila(x, p.QueueUrl).msgs = []; }],
    DeleteQueue: ['QueueUrl!', (p, x) => { delete x.e.filas[fila(x, p.QueueUrl).nome]; }],
    StartMessageMoveTask: ['SourceArn! DestinationArn', (p, x) => { const f = fila(x, p.SourceArn.replaceAll(':', '/')), volta = Object.values(x.e.filas).filter(q => desvio(q)?.nome === f.nome); if (!volta.length && !p.DestinationArn) nao('InvalidParameterValue', 'Source queue must be configured as a Dead Letter Queue.', 'Este comando devolve mensagens de uma fila de mensagens mortas para a fila de origem.'); const n = f.msgs.length; for (const m of f.msgs) (p.DestinationArn ? fila(x, p.DestinationArn.replaceAll(':', '/')) : volta.find(q => q.nome === m.veio) ?? volta[0]).msgs.push({ ...m, vezes: 0, ate: 0 }); f.msgs = []; return { TaskHandle: resumo(f.nome + n, 48) }; }],
  },
  sns: {
    CreateTopic: ['Name!', (p, x) => { x.e.topicos[p.Name] ??= { nome: p.Name, assinantes: [] }; return { TopicArn: arn('sns', p.Name) }; }],
    ListTopics: ['', (p, x) => ({ Topics: Object.keys(x.e.topicos).map(n => ({ TopicArn: arn('sns', n) })) })],
    Subscribe: ['TopicArn! Protocol! Endpoint', (p, x) => { const t = topico(x, p.TopicArn), destino = { sqs: 'filas', lambda: 'funcoes' }[p.Protocol]; if (destino && !ter(x.e[destino], String(p.Endpoint).split(':')[destino === 'filas' ? 5 : 6])) nao('InvalidParameter', `Invalid parameter: ${p.Protocol} endpoint ARN`, 'O destino precisa existir, e o endereço é o ARN dele.'); if (!destino) return { SubscriptionArn: 'pending confirmation' }; const i = { SubscriptionArn: `${arn('sns', t.nome)}:${novoId()}`, Owner: CONTA, Protocol: p.Protocol, Endpoint: p.Endpoint, TopicArn: arn('sns', t.nome) }; t.assinantes.push(i); return { SubscriptionArn: i.SubscriptionArn }; }],
    ListSubscriptions: ['', (p, x) => ({ Subscriptions: Object.values(x.e.topicos).flatMap(t => t.assinantes) })],
    Unsubscribe: ['SubscriptionArn!', (p, x) => { for (const t of Object.values(x.e.topicos)) t.assinantes = t.assinantes.filter(i => i.SubscriptionArn !== p.SubscriptionArn); }],
    Publish: ['TopicArn! Message! Subject', (p, x) => espalhar(x, p.TopicArn, p.Message, p.Subject)],
    DeleteTopic: ['TopicArn!', (p, x) => { delete x.e.topicos[topico(x, p.TopicArn).nome]; }],
  },
  iam: {
    CreateRole: ['RoleName! AssumeRolePolicyDocument! Description', (p, x) => { const d = lerJson(p.AssumeRolePolicyDocument, 'MalformedPolicyDocument', 'This policy contains invalid Json'); if (ter(x.e.papeis, p.RoleName)) nao('EntityAlreadyExists', `Role with name ${p.RoleName} already exists.`); const r = x.e.papeis[p.RoleName] = { nome: p.RoleName, criado: agora(), confia: d, politicas: [] }; return { Role: fichaPapel(r) }; }],
    GetRole: ['RoleName!', (p, x) => ({ Role: fichaPapel(papel(x, p.RoleName)) })],
    ListRoles: ['', (p, x) => ({ Roles: Object.values(x.e.papeis).map(fichaPapel) })],
    AttachRolePolicy: ['RoleName! PolicyArn!', (p, x) => { const r = papel(x, p.RoleName); if (!r.politicas.includes(p.PolicyArn)) r.politicas.push(p.PolicyArn); }],
    PutRolePolicy: ['RoleName! PolicyName! PolicyDocument!', (p, x) => { lerJson(p.PolicyDocument, 'MalformedPolicyDocument', 'The policy failed legacy parsing'); papel(x, p.RoleName).politicas.push(p.PolicyName); }],
    ListAttachedRolePolicies: ['RoleName!', (p, x) => ({ AttachedPolicies: papel(x, p.RoleName).politicas.filter(a => a.startsWith('arn:')).map(PolicyArn => ({ PolicyName: PolicyArn.split('/').at(-1), PolicyArn })) })],
    DeleteRole: ['RoleName!', (p, x) => { delete x.e.papeis[papel(x, p.RoleName).nome]; }],
  },
  logs: {
    DescribeLogGroups: ['logGroupNamePrefix', (p, x) => ({ logGroups: Object.entries(x.e.diarios).filter(([n]) => n.startsWith(p.logGroupNamePrefix ?? '')).map(([n, l]) => ({ logGroupName: n, creationTime: l[0]?.em ?? 0, metricFilterCount: 0, arn: arn('logs', `log-group:${n}:*`), storedBytes: l.reduce((t, y) => t + y.msg.length, 0) })) })],
    FilterLogEvents: ['logGroupName! filterPattern limit#', (p, x) => { const busca = (p.filterPattern ?? '').replace(/^"|"$/g, ''); return { events: grupo(x, p.logGroupName).filter(l => l.msg.includes(busca)).slice(0, p.limit ?? 1000).map((l, i) => ({ logStreamName: l.fluxo, timestamp: l.em, message: l.msg, ingestionTime: l.em, eventId: resumo(l.msg + i, 24) })), searchedLogStreams: [] }; }],
    DeleteLogGroup: ['logGroupName!', (p, x) => { grupo(x, p.logGroupName); delete x.e.diarios[p.logGroupName]; }],
  },
  ssm: {
    PutParameter: ['Name! Value! Type Overwrite?', (p, x) => { const v = ter(x.e.parametros, p.Name); if (v && !p.Overwrite) nao('ParameterAlreadyExists', 'The parameter already exists. To overwrite this value, set the overwrite option in the request to true.', 'Acrescente --overwrite'); x.e.parametros[p.Name] = { Name: p.Name, Type: p.Type ?? 'String', Value: p.Value, Version: (v?.Version ?? 0) + 1, LastModifiedDate: agora(), ARN: arn('ssm', `parameter/${p.Name.replace(/^\//, '')}`), DataType: 'text' }; return { Version: x.e.parametros[p.Name].Version, Tier: 'Standard' }; }],
    GetParameter: ['Name! WithDecryption?', (p, x) => { const v = ter(x.e.parametros, p.Name) ?? nao('ParameterNotFound', '', `Parâmetros que existem: ${Object.keys(x.e.parametros).join(', ') || 'nenhum'}.`); return { Parameter: v.Type === 'SecureString' && !p.WithDecryption ? { ...v, Value: 'AQICAHh' + resumo(v.Value, 40) } : v }; }],
    DescribeParameters: ['', (p, x) => ({ Parameters: Object.values(x.e.parametros).map(({ Value, ...v }) => v) })],
    DeleteParameter: ['Name!', (p, x) => { if (!ter(x.e.parametros, p.Name)) nao('ParameterNotFound', ''); delete x.e.parametros[p.Name]; }],
  },
};
function mudarFila(x, f, a = {}) {
  if (a.RedrivePolicy) { const r = lerJson(a.RedrivePolicy, 'InvalidParameterValue', `Value ${a.RedrivePolicy} for parameter RedrivePolicy is invalid. Reason: Redrive policy is not a valid JSON map.`); if (!ter(x.e.filas, String(r.deadLetterTargetArn).split(':').at(-1))) nao('InvalidParameterValue', `Value ${JSON.stringify(r)} for parameter RedrivePolicy is invalid. Reason: Dead letter target does not exist.`, 'Crie antes a fila que vai receber as mensagens que falharem.'); a = { ...a, RedrivePolicy: JSON.stringify(r) }; }
  Object.assign(f.atributos, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, String(v)])));
}

const lidas = {};
/** Parâmetros de uma operação: { TableName: { obrigatorio, tipo } }. */
export const parametros = (srv, op) => lidas[srv + op] ??= Object.fromEntries((OPS[srv][op][0].match(/\S+/g) ?? []).map(t => { const [, n, r] = t.match(/^(\w+)(.*)$/); return [n, { obrigatorio: r.includes('!'), tipo: r.replace('!', '') }]; }));
export const ops = srv => Object.keys(ter(OPS, srv) ?? {});
/** O que a operação toca, para o painel desenhar as ligações. */
const alvoDe = p => p.TableName ? 'tabela:' + p.TableName : p.Bucket ? 'balde:' + p.Bucket : p.QueueUrl ? 'fila:' + String(p.QueueUrl).split('/').at(-1) : p.TopicArn ? 'topico:' + String(p.TopicArn).split(':').at(-1) : null;
/** x: { s, e, m, rodou: [], de }. `de` é a função que está chamando, se for uma. */
export function operar(x, srv, op, p) {
  const o = ter(ter(OPS, srv), op) ?? nao('NotImplemented', `The ${op} operation is not implemented.`, `O simulador tem, em ${srv}: ${ops(srv).join(', ')}.`), spec = parametros(srv, op);
  const falta = Object.keys(spec).find(k => spec[k].obrigatorio && p[k] == null), sobra = Object.keys(p).find(k => !Object.hasOwn(spec, k));
  if (falta) nao('ParamValidation', `Parameter validation failed:\nMissing required parameter in input: "${falta}"`);
  if (sobra) nao('ParamValidation', `Parameter validation failed:\nUnknown parameter in input: "${sobra}", must be one of: ${Object.keys(spec).join(', ')}`);
  const r = o[1](p, x) ?? {}, alvo = x.de && alvoDe(p); if (alvo && !x.de.usa.includes(alvo)) x.de.usa.push(alvo);
  return r;
}
