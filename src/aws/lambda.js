// Lambda: funções, gatilhos e endereço público.
import { diz } from '../idioma.js';
import * as S from '../linux/sistema.js';
import { rodarLambda } from '../python/lambda.js';
import {
  CONTA,
  PORTA,
  REGIAO,
  agora,
  arn,
  emulador,
  nao,
  novoId,
  resumo,
  semVazio,
  ter,
} from './base.js';
import { ESPERA, desvio, registroSqs, visiveis } from './mensagens.js';
import { PAPEL, operar, ops } from './operacoes.js';
import { abrirZip } from './zip.js';

const funcao = (x, n) =>
  ter(x.e.funcoes, String(n).split(':')[6] ?? String(n).split(':')[0]) ??
  nao(
    'ResourceNotFoundException',
    `Function not found: ${arn('lambda', `function:${n}`)}`,
    diz`Funções que existem: ${Object.keys(x.e.funcoes).join(', ') || diz('nenhuma')}.`,
  );

const codigoDe = p => {
  const t = p.ZipFile ?? p.Code?.ZipFile ?? (p.Code?.S3Bucket ? undefined : null);
  if (t == null) {
    nao(
      'InvalidParameterValueException',
      'Please provide a source for function code.',
      diz('Mande o pacote com --zip-file fileb://funcao.zip'),
    );
  }
  return (
    abrirZip(t) ??
    nao(
      'InvalidParameterValueException',
      'Could not unzip uploaded file. Please check your file, then try to upload again.',
      diz('O arquivo não é um .zip. Crie com: zip funcao.zip funcao.py'),
    )
  );
};

const fichaFuncao = f =>
  semVazio({
    FunctionName: f.FunctionName,
    FunctionArn: arn('lambda', `function:${f.FunctionName}`),
    Runtime: f.Runtime,
    Role: f.Role,
    Handler: f.Handler,
    CodeSize: JSON.stringify(f.arquivos).length,
    Description: f.Description ?? '',
    Timeout: f.Timeout,
    MemorySize: f.MemorySize,
    LastModified: f.mudou,
    CodeSha256: resumo(JSON.stringify(f.arquivos), 43) + '=',
    Version: '$LATEST',
    Environment: f.Environment?.Variables ? { Variables: f.Environment.Variables } : undefined,
    State: 'Active',
    LastUpdateStatus: 'Successful',
    PackageType: 'Zip',
    Architectures: ['x86_64'],
  });

const PYTHON = /^python3\.(9|1[0-4])$/;

function ajustar(f, p) {
  if (p.Runtime && !PYTHON.test(p.Runtime)) {
    nao(
      'InvalidParameterValueException',
      `Value ${p.Runtime} at 'runtime' failed to satisfy constraint: Member must satisfy enum value set: [python3.13, python3.12, ...]`,
      diz('Neste simulador as funções rodam em Python: --runtime python3.13'),
    );
  }
  if (p.Handler && !p.Handler.includes('.')) {
    nao(
      'InvalidParameterValueException',
      `Value '${p.Handler}' at 'handler' failed to satisfy constraint`,
      diz(
        'O handler é arquivo.função: soma.lambda_handler quer dizer a função lambda_handler do arquivo soma.py.',
      ),
    );
  }
  if (p.Timeout !== undefined && !(p.Timeout >= 1 && p.Timeout <= 900)) {
    nao(
      'ValidationException',
      `1 validation error detected: Value '${p.Timeout}' at 'timeout' failed to satisfy constraint: Member must have value less than or equal to 900`,
      diz('Uma função pode rodar por no máximo 15 minutos, que são 900 segundos.'),
    );
  }
  for (const k of [
    'Runtime',
    'Handler',
    'Timeout',
    'MemorySize',
    'Environment',
    'Description',
    'Role',
  ]) {
    if (p[k] !== undefined) f[k] = p[k];
  }
  f.mudou = agora().replace('Z', '+0000');
  f.quente = false;
}

const anotar = (x, f, texto) => {
  const g = (x.e.diarios[`/aws/lambda/${f.FunctionName}`] ??= []);
  for (const msg of texto) g.push({ em: Date.now(), fluxo: f.fluxo, msg });
  if (g.length > 300) g.splice(0, g.length - 300);
};

/** Executa a função de verdade, no Python do simulador, e anota no diário. */
function executar(x, f, evento) {
  const t0 = performance.now();
  const pedido = novoId();
  const fria = !f.quente;
  let dito = '';
  let idas = 0;
  if (fria) {
    f.quente = true;
    f.fluxo = `${agora().slice(0, 10).replaceAll('-', '/')}/[$LATEST]${resumo(pedido)}`;
  }
  const s = {
    usuario: 'sbx_user1051',
    host: '169.254.76.1',
    distro: 'fedora',
    cwd: '/var/task',
    root: false,
    arquivos: { '/': null, '/var': null, '/var/task': null, '/tmp': null },
    perm: {},
    donos: {},
    pesos: {},
    funcoes: {},
    montagens: {},
    processos: [],
    servicos: {},
    modelos: [],
    visto: {},
    pacotes: ['python', 'boto3'],
    fw: {},
    grupo: [],
    vars: {
      AWS_REGION: REGIAO,
      AWS_DEFAULT_REGION: REGIAO,
      AWS_LAMBDA_FUNCTION_NAME: f.FunctionName,
      AWS_LAMBDA_FUNCTION_MEMORY_SIZE: String(f.MemorySize),
      TZ: ':UTC',
      ...f.Environment?.Variables,
    },
  };
  for (const [n, t] of Object.entries(f.arquivos)) {
    S.criarPasta(s, S.pai(`/var/task/${n}`));
    s.arquivos[`/var/task/${n}`] = t;
  }
  const dentro = { ...x, de: f };
  const nada = { script: () => 127, invocar: () => 127 };
  const c = {
    s,
    m: x.m,
    root: false,
    args: [],
    stdin: '',
    tty: false,
    conta: { n: 0 },
    sh: nada,
    saida: i => {
      dito += (i.t ?? '') + (i.nl === false ? '' : '\n');
    },
    erros: i => {
      dito += i.t + '\n';
    },
    dica() {},
    ler: p => s.arquivos[p] ?? null,
    executavel: () => false,
    temComando: () => false,
    arrumar() {},
    boto: {
      ops,
      chamar: (srv, op, p) => {
        idas++;
        return operar(dentro, srv, op, p);
      },
    },
  };
  const r = rodarLambda(
    c,
    f.Handler,
    evento,
    {
      nome: f.FunctionName,
      id: pedido,
      memoria: f.MemorySize,
      grupo: `/aws/lambda/${f.FunctionName}`,
      fluxo: f.fluxo,
      arn: arn('lambda', `function:${f.FunctionName}`),
      versao: f.Runtime.slice(6) + '.9',
    },
    f.Timeout,
  );
  const ms = r.tempo
    ? f.Timeout * 1000
    : (r.dormiu ?? 0) * 1000 + 1.4 + idas * 9 + (performance.now() - t0);
  const n = v => v.toFixed(2);
  const erro = r.tempo
    ? {
        errorType: 'Sandbox.Timedout',
        errorMessage: `RequestId: ${pedido} Error: Task timed out after ${n(f.Timeout)} seconds`,
      }
    : r.erro;
  anotar(x, f, [
    `START RequestId: ${pedido} Version: $LATEST`,
    ...(dito ? dito.replace(/\n$/, '').split('\n') : []),
    ...(r.tempo
      ? [`${agora()} ${pedido} Task timed out after ${n(f.Timeout)} seconds`]
      : r.erro
        ? [
            `[ERROR] ${r.erro.errorType}: ${r.erro.errorMessage}${r.erro.stackTrace?.length ? '\nTraceback (most recent call last):\n' + r.erro.stackTrace.join('').replace(/\n$/, '') : ''}`,
          ]
        : []),
    `END RequestId: ${pedido}`,
    `REPORT RequestId: ${pedido}\tDuration: ${n(ms)} ms\tBilled Duration: ${Math.ceil(ms)} ms\tMemory Size: ${f.MemorySize} MB\tMax Memory Used: ${Math.min(f.MemorySize, 38 + Object.keys(f.arquivos).length)} MB${fria ? `\tInit Duration: ${n(96 + Math.random() * 30)} ms` : ''}`,
  ]);
  f.vezes++;
  if (erro) f.falhas++;
  x.rodou.push({ nome: f.FunctionName, falhou: !!erro, motivo: erro?.errorMessage });
  return erro ? { falhou: true, corpo: JSON.stringify(erro) } : { corpo: r.valor };
}

const MAX_VOLTAS = 16; // a AWS também corta laços de função que dispara a si mesma

/** Entrega o que ficou pendente: avisos do S3 e do SNS, e mensagens das filas ligadas a funções. */
export function girar(x) {
  const { e } = x;
  const tentadas = new Set();
  for (let n = 0; ;) {
    const p = e.pendentes.shift();
    if (p) {
      const f = ter(e.funcoes, p.funcao);
      if (!f) continue;
      if (++n > MAX_VOLTAS) {
        e.pendentes = [];
        x.laco = f.FunctionName;
        return;
      }
      executar(x, f, p.evento);
      continue;
    }
    const g = e.gatilhos.find(
      y =>
        y.ligado &&
        ter(e.filas, y.fila) &&
        ter(e.funcoes, y.funcao) &&
        visiveis(e.filas[y.fila]).some(m => !tentadas.has(m.id)),
    );
    if (!g) return;
    if (++n > MAX_VOLTAS * 4) {
      x.laco = g.funcao;
      return;
    }
    const q = e.filas[g.fila];
    const lote = visiveis(q)
      .filter(m => !tentadas.has(m.id))
      .slice(0, g.lote);
    for (const m of lote) m.vezes++;
    const r = executar(x, e.funcoes[g.funcao], { Records: lote.map(m => registroSqs(q, m)) });
    let ruins = r.falhou ? lote.map(m => m.id) : [];
    if (g.parcial && !r.falhou) {
      try {
        ruins = (JSON.parse(r.corpo).batchItemFailures ?? []).map(b => b.itemIdentifier);
      } catch {
        /* resposta sem lista de falhas: deu tudo certo */
      }
    }
    const d = desvio(q);
    const feitas = lote.filter(m => !ruins.includes(m.id));
    q.msgs = q.msgs.filter(m => !feitas.includes(m));
    for (const m of lote.filter(y => ruins.includes(y.id))) {
      // shortcut: com fila de mensagens mortas, as novas tentativas saem na hora, sem esperar os 30
      // s
      if (d && m.vezes >= d.max && ter(e.filas, d.nome)) {
        q.msgs = q.msgs.filter(y => y !== m);
        e.filas[d.nome].msgs.push({ ...m, vezes: 0, ate: 0, veio: q.nome });
        x.desviou = d.nome;
      } else if (!d) {
        tentadas.add(m.id);
        m.ate = Date.now() + ESPERA;
      }
    }
  }
}

/** Pedido HTTP que chega à URL de uma função. */
export function atenderUrl(s, nome, rota, { metodo = 'GET', corpo } = {}) {
  const e = emulador(s);
  const f = ter(e?.funcoes, nome);
  if (!f?.url) return { status: 404, html: '{"Message":null}' };
  if (f.url.AuthType !== 'NONE') return { status: 403, html: '{"Message":"Forbidden"}' };
  const x = { s, e, m: null, rodou: [] };
  const [caminho, busca = ''] = rota.replace(/^\/*/, '/').split('?');
  const q = Object.fromEntries(new URLSearchParams(busca));
  const r = executar(x, f, {
    version: '2.0',
    routeKey: '$default',
    rawPath: caminho,
    rawQueryString: busca,
    headers: { host: `127.0.0.1:${f.url.porta}`, 'user-agent': 'Mozilla/5.0' },
    ...(busca ? { queryStringParameters: q } : {}),
    requestContext: {
      accountId: CONTA,
      http: { method: metodo, path: caminho, protocol: 'HTTP/1.1', sourceIp: '127.0.0.1' },
      requestId: novoId(),
      stage: '$default',
    },
    ...(corpo ? { body: corpo } : {}),
    isBase64Encoded: false,
  });
  girar(x);
  if (r.falhou) return { status: 502, html: 'Internal Server Error', funcao: nome };
  let v;
  try {
    v = JSON.parse(r.corpo);
  } catch {
    v = r.corpo;
  }
  const cheia = v && typeof v === 'object' && 'statusCode' in v;
  const html = cheia ? (v.body ?? '') : v;
  return {
    status: cheia ? +v.statusCode : 200,
    html: typeof html === 'string' ? html : JSON.stringify(html),
    funcao: nome,
  };
}

S.aoPedirFuncao(atenderUrl);

const fichaGatilho = g => ({
  UUID: g.id,
  BatchSize: g.lote,
  EventSourceArn: arn('sqs', g.fila),
  FunctionArn: arn('lambda', `function:${g.funcao}`),
  State: g.ligado ? 'Enabled' : 'Disabled',
  ...(g.parcial ? { FunctionResponseTypes: ['ReportBatchItemFailures'] } : {}),
});

const gatilho = (x, id) =>
  x.e.gatilhos.find(g => g.id === id) ??
  nao('ResourceNotFoundException', 'The resource you requested does not exist.');

const urlDe = f => ({
  FunctionUrl: `http://127.0.0.1:${f.url.porta}/`,
  FunctionArn: arn('lambda', `function:${f.FunctionName}`),
  AuthType: f.url.AuthType,
  CreationTime: f.url.criada,
});

export const OPS_LAMBDA = {
  CreateFunction: [
    'FunctionName! Runtime Role! Handler ZipFile Code{} Timeout# MemorySize# Environment{} Description Architectures* PackageType',
    (p, x) => {
      if (!PAPEL.test(p.Role)) {
        nao(
          'ValidationException',
          `1 validation error detected: Value '${p.Role}' at 'role' failed to satisfy constraint: Member must satisfy regular expression pattern: arn:(aws[a-zA-Z-]*)?:iam::\\d{12}:role/?[a-zA-Z_0-9+=,.@\\-_/]+`,
          diz`O --role é o ARN inteiro: arn:aws:iam::${CONTA}:role/NOME`,
        );
      }
      if (ter(x.e.funcoes, p.FunctionName)) {
        nao(
          'ResourceConflictException',
          `Function already exist: ${p.FunctionName}`,
          diz`Para trocar o código: aws lambda update-function-code --function-name ${p.FunctionName} --zip-file fileb://funcao.zip`,
        );
      }
      if (!p.Runtime || !p.Handler) {
        nao(
          'InvalidParameterValueException',
          'Runtime and Handler are mandatory parameters for functions created with deployment packages.',
          diz('Acrescente --runtime python3.13 --handler arquivo.função'),
        );
      }
      const f = {
        FunctionName: p.FunctionName,
        Timeout: 3,
        MemorySize: 128,
        arquivos: codigoDe(p),
        politica: [],
        usa: [],
        vezes: 0,
        falhas: 0,
        url: null,
      };
      ajustar(f, p);
      x.e.funcoes[p.FunctionName] = f;
      return fichaFuncao(f);
    },
  ],
  UpdateFunctionCode: [
    'FunctionName! ZipFile',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      f.arquivos = codigoDe(p);
      ajustar(f, {});
      return fichaFuncao(f);
    },
  ],
  UpdateFunctionConfiguration: [
    'FunctionName! Runtime Role Handler Timeout# MemorySize# Environment{} Description',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      ajustar(f, p);
      return fichaFuncao(f);
    },
  ],
  Invoke: [
    'FunctionName! Payload InvocationType LogType',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      let evento = {};
      if (p.Payload) {
        try {
          evento = JSON.parse(p.Payload);
        } catch {
          nao(
            'InvalidRequestContentException',
            `Could not parse request body into json: Could not parse payload into json: Unexpected character`,
            diz('O --payload precisa ser JSON.'),
          );
        }
      }
      if (p.InvocationType === 'Event') {
        x.e.pendentes.push({ funcao: f.FunctionName, evento, origem: 'invoke' });
        return { StatusCode: 202, Payload: '' };
      }
      const r = executar(x, f, evento);
      return {
        StatusCode: 200,
        ...(r.falhou ? { FunctionError: 'Unhandled' } : {}),
        ExecutedVersion: '$LATEST',
        Payload: r.corpo,
      };
    },
  ],
  ListFunctions: ['', (p, x) => ({ Functions: Object.values(x.e.funcoes).map(fichaFuncao) })],
  GetFunction: [
    'FunctionName!',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      return {
        Configuration: fichaFuncao(f),
        Code: {
          RepositoryType: 'S3',
          Location: `https://127.0.0.1:${PORTA}/codigo/${f.FunctionName}`,
        },
      };
    },
  ],
  GetFunctionConfiguration: ['FunctionName!', (p, x) => fichaFuncao(funcao(x, p.FunctionName))],
  DeleteFunction: [
    'FunctionName!',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      delete x.e.funcoes[f.FunctionName];
      x.e.gatilhos = x.e.gatilhos.filter(g => g.funcao !== f.FunctionName);
    },
  ],
  AddPermission: [
    'FunctionName! StatementId! Action! Principal! SourceArn SourceAccount FunctionUrlAuthType',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      if (f.politica.some(y => y.Sid === p.StatementId)) {
        nao(
          'ResourceConflictException',
          `The statement id (${p.StatementId}) provided already exists. Please provide a new statement id, or remove the existing statement.`,
        );
      }
      const st = {
        Sid: p.StatementId,
        Effect: 'Allow',
        Principal: p.Principal === '*' ? '*' : { Service: p.Principal },
        Action: p.Action,
        Resource: arn('lambda', `function:${f.FunctionName}`),
        ...(p.SourceArn ? { Condition: { ArnLike: { 'AWS:SourceArn': p.SourceArn } } } : {}),
      };
      f.politica.push(st);
      return { Statement: JSON.stringify(st) };
    },
  ],
  GetPolicy: [
    'FunctionName!',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      if (!f.politica.length) {
        nao('ResourceNotFoundException', 'The resource you requested does not exist.');
      }
      return {
        Policy: JSON.stringify({ Version: '2012-10-17', Id: 'default', Statement: f.politica }),
      };
    },
  ],
  CreateFunctionUrlConfig: [
    'FunctionName! AuthType!',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      if (!['NONE', 'AWS_IAM'].includes(p.AuthType)) {
        nao(
          'ValidationException',
          `Value '${p.AuthType}' at 'authType' failed to satisfy constraint: Member must satisfy enum value set: [NONE, AWS_IAM]`,
        );
      }
      if (f.url) {
        nao(
          'ResourceConflictException',
          `Failed to create function url config for [functionArn = ${arn('lambda', `function:${f.FunctionName}`)}]. Error message:  FunctionUrlConfig exists for this Lambda function`,
        );
      }
      f.url = { porta: x.e.porta++, AuthType: p.AuthType, criada: agora() };
      return urlDe(f);
    },
  ],
  GetFunctionUrlConfig: [
    'FunctionName!',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      return f.url
        ? urlDe(f)
        : nao('ResourceNotFoundException', 'The resource you requested does not exist.');
    },
  ],
  DeleteFunctionUrlConfig: [
    'FunctionName!',
    (p, x) => {
      funcao(x, p.FunctionName).url = null;
    },
  ],
  CreateEventSourceMapping: [
    'FunctionName! EventSourceArn! BatchSize# Enabled? FunctionResponseTypes*',
    (p, x) => {
      const f = funcao(x, p.FunctionName);
      const n = p.EventSourceArn.split(':').at(-1);
      if (!/^arn:aws:sqs:/.test(p.EventSourceArn)) {
        nao(
          'InvalidParameterValueException',
          'Unrecognized event source.',
          diz('Neste simulador a origem é uma fila do SQS.'),
        );
      }
      if (!ter(x.e.filas, n)) {
        nao(
          'InvalidParameterValueException',
          `Error occurred while ReceiveMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.`,
        );
      }
      if (x.e.gatilhos.some(g => g.fila === n && g.funcao === f.FunctionName)) {
        nao(
          'ResourceConflictException',
          `An event source mapping with SQS arn (" ${p.EventSourceArn} ") and function (" ${f.FunctionName} ") already exists.`,
        );
      }
      const g = {
        id: novoId(),
        fila: n,
        funcao: f.FunctionName,
        lote: p.BatchSize ?? 10,
        ligado: p.Enabled ?? true,
        parcial: !!p.FunctionResponseTypes?.includes('ReportBatchItemFailures'),
      };
      x.e.gatilhos.push(g);
      return fichaGatilho(g);
    },
  ],
  ListEventSourceMappings: [
    'FunctionName EventSourceArn',
    (p, x) => ({
      EventSourceMappings: x.e.gatilhos
        .filter(g => !p.FunctionName || g.funcao === p.FunctionName)
        .map(fichaGatilho),
    }),
  ],
  UpdateEventSourceMapping: [
    'UUID! Enabled? BatchSize#',
    (p, x) => {
      const g = gatilho(x, p.UUID);
      g.ligado = p.Enabled ?? g.ligado;
      g.lote = p.BatchSize ?? g.lote;
      return fichaGatilho(g);
    },
  ],
  DeleteEventSourceMapping: [
    'UUID!',
    (p, x) => {
      const g = gatilho(x, p.UUID);
      x.e.gatilhos = x.e.gatilhos.filter(y => y !== g);
      return { ...fichaGatilho(g), State: 'Deleting' };
    },
  ],
};
