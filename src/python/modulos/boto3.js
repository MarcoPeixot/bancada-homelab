// boto3: chama as mesmas operações do comando aws.
import { diz } from '../../idioma.js';
import * as S from '../../linux/sistema.js';
import { abrirArquivo, gravarArquivo, lerTudo, soltarSaida } from '../arquivos.js';
import { chamar, metodo } from '../execucao.js';
import { repr, str } from '../texto.js';
import {
  Arquivo,
  Bytes,
  Classe,
  Conj,
  Dic,
  ERROS,
  ErroPy,
  Obj,
  TIPOS,
  Tupla,
  execucao,
  lancar,
  nat,
  tipoDe,
} from '../valores.js';
import { anotado, mod, objeto } from './apoio.js';
import { deJson, paraJs, texto } from './json.js';

// ---- boto3: chama as mesmas operações do comando aws. Quem confere credenciais e endereço é o c.boto, que muda entre o terminal e uma Lambda.
const erroBoto = (nome, base, modulo) => Object.assign(new Classe(nome, [base]), { modulo });
const CLASSES = {};
const ClientError = erroBoto('ClientError', ERROS.Exception, 'botocore.exceptions.');

const ERROS_BOTO = Object.fromEntries(
  [
    'NoCredentialsError',
    'NoRegionError',
    'EndpointConnectionError',
    'SSLError',
    'ParamValidationError',
    'UnknownServiceError',
  ].map(n => [n, erroBoto(n, ERROS.Exception, 'botocore.exceptions.')]),
);

const classeDe = codigo => {
  const n = { 'AWS.SimpleQueueService.NonExistentQueue': 'QueueDoesNotExist' }[codigo] ?? codigo;
  return /^[A-Z]\w+$/.test(n)
    ? (CLASSES[n] ??= erroBoto(n, ClientError, 'botocore.errorfactory.'))
    : ClientError;
};

const atirar = (cls, texto, dica, mais = {}) => {
  const o = Object.assign(new Obj(cls), { dica });
  o.attrs.set('args', new Tupla([texto]));
  for (const k in mais) o.attrs.set(k, mais[k]);
  throw new ErroPy(o);
};

const CamelDe = n =>
  n
    .split('_')
    .map(p => p[0].toUpperCase() + p.slice(1))
    .join('');

const serpente = n => n.replace(/(?<!^)([A-Z])/g, '_$1').toLowerCase();

const paraAws = v =>
  v instanceof Bytes
    ? v.v
    : v instanceof Arquivo
      ? texto(lerTudo(v))
      : v instanceof Obj && v.cls.nome === 'StreamingBody'
        ? metodo(v, 'read').v
        : Array.isArray(v) || v instanceof Tupla
          ? (v.v ?? v).map(paraAws)
          : v instanceof Dic
            ? Object.fromEntries([...v.m.values()].map(([k, x]) => [str(k), paraAws(x)]))
            : paraJs(v);

const corrente = t => {
  let lido = false;
  return objeto('StreamingBody', {
    read: () => {
      const r = lido ? '' : t;
      lido = true;
      return new Bytes(r);
    },
    iter_lines: () =>
      t
        .split('\n')
        .filter((l, i, x) => l || i < x.length - 1)
        .map(l => new Bytes(l)),
    close: () => null,
  });
};

/** Uma chamada: parâmetros em JSON puro, resposta em valores do Python. */
function chamarAws(srv, op, p) {
  let r;
  soltarSaida();
  try {
    r = anotado(() => execucao.c.boto.chamar(srv, op, p));
  } catch (e) {
    if (!e?.codigo) throw e;
    if (e.codigo === 'ParamValidation') atirar(ERROS_BOTO.ParamValidationError, e.message, e.dica);
    if (ERROS_BOTO[e.codigo]) atirar(ERROS_BOTO[e.codigo], e.message, e.dica);
    atirar(
      classeDe(e.codigo),
      `An error occurred (${e.codigo}) when calling the ${op} operation: ${e.message}`,
      e.dica,
      {
        operation_name: op,
        response: new Dic([
          [
            'Error',
            new Dic([
              ['Code', e.codigo],
              ['Message', e.message],
            ]),
          ],
          ['ResponseMetadata', new Dic([['HTTPStatusCode', 400n]])],
        ]),
      },
    );
  }
  const { Body, Payload, ...resto } = r;
  const d = deJson(JSON.stringify(resto));
  if (Body !== undefined && srv === 's3') d.set('Body', corrente(Body));
  if (Payload !== undefined) d.set('Payload', corrente(Payload));
  d.set('ResponseMetadata', new Dic([['HTTPStatusCode', 200n]]));
  return d;
}

const nomeados = kw => Object.fromEntries(Object.entries(kw).map(([k, v]) => [k, paraAws(v)]));

function clienteAws(srv) {
  srv = str(srv);
  const l = execucao.c.boto?.ops(srv) ?? [];
  if (!l.length) {
    atirar(
      ERROS_BOTO.UnknownServiceError,
      diz`Unknown service: '${srv}'. No simulador existem: ${execucao.c.boto?.servicos.join(', ')}`,
    );
  }
  const fs = Object.fromEntries(
    l.map(op => [
      serpente(op),
      (a, kw) =>
        a.length
          ? lancar('TypeError', `${serpente(op)}() only accepts keyword arguments.`)
          : chamarAws(srv, op, nomeados(kw)),
    ]),
  );
  if (srv === 's3') {
    Object.assign(fs, {
      upload_file: ([arq, b, k], kw) => {
        arq ??= kw.Filename;
        const f = abrirArquivo(arq, 'rb');
        chamarAws('s3', 'PutObject', { Bucket: b ?? kw.Bucket, Key: k ?? kw.Key, Body: f.texto });
      },
      download_file: ([b, k, arq], kw) => {
        const t = metodo(
          chamarAws('s3', 'GetObject', { Bucket: b ?? kw.Bucket, Key: k ?? kw.Key }).get('Body'),
          'read',
        );
        gravarArquivo(abrirArquivo(arq ?? kw.Filename, 'wb'), t);
      },
    });
  }
  fs.get_paginator = ([n]) =>
    objeto('Paginator', {
      paginate: (a, kw) => [
        fs[n]?.([], kw) ?? lancar('ValueError', `Operation cannot be paginated: ${n}`),
      ],
    });
  fs.get_waiter = () => objeto('Waiter', { wait: () => null });
  return objeto(srv.toUpperCase(), {
    ...fs,
    exceptions: objeto('ClientExceptions', {
      ClientError,
      ...Object.fromEntries(
        'ConditionalCheckFailedException ResourceNotFoundException ResourceInUseException ResourceConflictException ValidationException NoSuchKey NoSuchBucket QueueDoesNotExist ParameterNotFound'
          .split(' ')
          .map(n => [n, classeDe(n)]),
      ),
    }),
  });
}

const ehDecimal = v => v instanceof Obj && v.cls.nome === 'Decimal';
const decimal = t => chamar(execucao.importar('decimal').attrs.get('Decimal'), [t]);

/** Valor do Python ↔ o formato com tipo do DynamoDB, como faz o resource('dynamodb'). */
const paraDynamo = v =>
  v === null
    ? { NULL: true }
    : typeof v === 'boolean'
      ? { BOOL: v }
      : typeof v === 'string'
        ? { S: v }
        : typeof v === 'bigint'
          ? { N: String(v) }
          : typeof v === 'number'
            ? lancar('TypeError', 'Float types are not supported. Use Decimal types instead.')
            : ehDecimal(v)
              ? { N: str(v) }
              : v instanceof Bytes
                ? { B: v.v }
                : Array.isArray(v)
                  ? { L: v.map(paraDynamo) }
                  : v instanceof Conj
                    ? { [typeof v.chaves()[0] === 'string' ? 'SS' : 'NS']: v.chaves().map(str) }
                    : v instanceof Dic
                      ? {
                          M: Object.fromEntries(
                            [...v.m.values()].map(([k, x]) => [str(k), paraDynamo(x)]),
                          ),
                        }
                      : lancar(
                          'TypeError',
                          `Unsupported type "${repr(tipoDe(v))}" for value "${repr(v)}"`,
                        );

const deDynamo = v => {
  const [[t, x]] = Object.entries(v);
  return t === 'N'
    ? decimal(x)
    : t === 'NULL'
      ? null
      : t === 'M'
        ? itemPy(x)
        : t === 'L'
          ? x.map(deDynamo)
          : t === 'SS'
            ? new Conj(x)
            : t === 'NS'
              ? new Conj(x.map(decimal))
              : t === 'B'
                ? new Bytes(x)
                : x;
};

const itemPy = o => new Dic(Object.entries(o).map(([k, v]) => [k, deDynamo(v)]));

function tabelaAws(nome) {
  const agir = (op, kw) => {
    const p = { TableName: nome };
    const nomes = {};
    const vals = {};
    const apelidar = (o, letra, v) => {
      const k = `${letra}c${Object.keys(o).length}`;
      o[k] = v;
      return k;
    };
    // Key('id').eq(1) vira #c0 = :c0
    const expandir = v => {
      const n = [...v.attrs.get('_n')];
      const x = [...v.attrs.get('_v')];
      return v.attrs
        .get('_t')
        .replace(/[§¤]/g, m =>
          m === '§' ? apelidar(nomes, '#', n.shift()) : apelidar(vals, ':', paraDynamo(x.shift())),
        );
    };
    for (const [k, v] of Object.entries(kw)) {
      p[k] = ['Item', 'Key', 'ExpressionAttributeValues'].includes(k)
        ? paraDynamo(v).M
        : v instanceof Obj && v.attrs.has('_t')
          ? expandir(v)
          : paraAws(v);
    }
    if (Object.keys(nomes).length) {
      p.ExpressionAttributeNames = { ...p.ExpressionAttributeNames, ...nomes };
    }
    if (Object.keys(vals).length) {
      p.ExpressionAttributeValues = { ...p.ExpressionAttributeValues, ...vals };
    }
    const d = chamarAws('dynamodb', op, p);
    for (const k of ['Item', 'Attributes']) if (d.has(k)) d.set(k, itemPy(paraAws(d.get(k))));
    if (d.has('Items')) {
      d.set(
        'Items',
        d.get('Items').map(x => itemPy(paraAws(x))),
      );
    }
    return d;
  };
  const fs = Object.fromEntries(
    ['PutItem', 'GetItem', 'UpdateItem', 'DeleteItem', 'Scan', 'Query'].map(op => [
      serpente(op),
      (a, kw) =>
        a.length
          ? lancar('TypeError', `${serpente(op)}() only accepts keyword arguments.`)
          : agir(op, kw),
    ]),
  );
  const cliente = clienteAws('dynamodb');
  const lote = new Obj(
    new Classe('BatchWriter', [TIPOS.object], {
      __enter__: Object.assign(
        nat('__enter__', ([eu]) => eu),
        { liga: true },
      ),
      __exit__: Object.assign(
        nat('__exit__', () => false),
        { liga: true },
      ),
    }),
  );
  for (const n of ['put_item', 'delete_item']) lote.attrs.set(n, nat(n, fs[n]));
  return objeto('dynamodb.Table', {
    name: nome,
    table_name: nome,
    ...fs,
    batch_writer: () => lote,
    load: () => {
      chamarAws('dynamodb', 'DescribeTable', { TableName: nome });
    },
    wait_until_exists: () => null,
    delete: () => chamarAws('dynamodb', 'DeleteTable', { TableName: nome }),
    meta: objeto('ResourceMeta', { client: cliente }),
  });
}

const recursoAws = ([srv]) =>
  srv === 'dynamodb'
    ? objeto('dynamodb.ServiceResource', {
        Table: ([n]) => tabelaAws(str(n)),
        create_table: (a, kw) => {
          chamarAws('dynamodb', 'CreateTable', nomeados(kw));
          return tabelaAws(kw.TableName);
        },
        meta: objeto('ResourceMeta', { client: clienteAws('dynamodb') }),
      })
    : lancar(
        'NotImplementedError',
        diz`No simulador, o resource só existe para dynamodb. Use boto3.client('${str(srv)}').`,
      );

const exigeBoto = f => () =>
  S.tem(execucao.c.s, 'boto3') ? f() : lancar('ModuleNotFoundError', "No module named 'boto3'");

export const BOTO = {
  boto3: exigeBoto(() =>
    mod('boto3', {
      client: ([s], kw) => clienteAws(s ?? kw.service_name),
      resource: a => recursoAws(a),
      dynamodb: mod('boto3.dynamodb', {}),
    }),
  ),
  'boto3.dynamodb': exigeBoto(() =>
    mod('boto3.dynamodb', { conditions: execucao.importar('boto3.dynamodb.conditions') }),
  ),
  botocore: exigeBoto(() =>
    mod('botocore', { exceptions: execucao.importar('botocore.exceptions') }),
  ),
  'botocore.exceptions': exigeBoto(() =>
    mod('botocore.exceptions', { ClientError, ...ERROS_BOTO, BotoCoreError: ERROS.Exception }),
  ),
  'urllib.parse': () => {
    const solta = t => {
      try {
        return decodeURIComponent(t);
      } catch {
        return t;
      }
    };
    return mod('urllib.parse', {
      unquote: ([t]) => solta(str(t)),
      unquote_plus: ([t]) => solta(str(t).replaceAll('+', ' ')),
      quote: ([t]) => encodeURIComponent(str(t)).replaceAll('%2F', '/'),
      quote_plus: ([t]) => encodeURIComponent(str(t)).replaceAll('%20', '+'),
      parse_qs: ([t]) => {
        const d = new Dic();
        for (const [k, v] of new URLSearchParams(str(t))) d.set(k, [...(d.get(k) ?? []), v]);
        return d;
      },
    });
  },
  uuid: () =>
    mod('uuid', {
      uuid4: () => {
        const u = crypto.randomUUID();
        const o = new Obj(
          new Classe('UUID', [TIPOS.object], {
            __str__: Object.assign(
              nat('__str__', () => u),
              { liga: true },
            ),
            __repr__: Object.assign(
              nat('__repr__', () => `UUID('${u}')`),
              { liga: true },
            ),
          }),
        );
        o.attrs.set('hex', u.replaceAll('-', ''));
        return o;
      },
    }),
  io: () =>
    mod('io', {
      StringIO: ([t]) => Object.assign(new Arquivo('<StringIO>', 'r+', t ?? ''), { mem: true }),
    }),
  base64: () =>
    mod('base64', {
      b64encode: ([b]) =>
        new Bytes(btoa(String.fromCharCode(...new TextEncoder().encode(texto(b))))),
      b64decode: ([b]) => {
        try {
          return new Bytes(
            new TextDecoder().decode(Uint8Array.from(atob(texto(b)), x => x.charCodeAt(0))),
          );
        } catch {
          return lancar('ValueError', 'Incorrect padding');
        }
      },
    }),
};
