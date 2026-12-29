// A tabela de operações. O comando aws e o boto3 do Python chamam as mesmas daqui.
import { diz } from '../idioma.js';
import { CONTA, agora, arn, lerJson, nao, resumo, ter } from './base.js';
import { OPS_DYNAMODB } from './dynamodb.js';
import { OPS_LAMBDA } from './lambda.js';
import { OPS_SNS, OPS_SQS } from './mensagens.js';
import { OPS_S3 } from './s3.js';

// ---- operações. A especificação lista os parâmetros: ! obrigatório, * lista, {} estrutura, # número, ? liga/desliga.
export const PAPEL = /^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/;

const fichaPapel = r => ({
  Path: '/',
  RoleName: r.nome,
  RoleId: 'AROA' + resumo(r.nome, 17).toUpperCase(),
  Arn: `arn:aws:iam::${CONTA}:role/${r.nome}`,
  CreateDate: r.criado,
  AssumeRolePolicyDocument: r.confia,
});

const papel = (x, n) =>
  ter(x.e.papeis, n) ?? nao('NoSuchEntity', `The role with name ${n} cannot be found.`);

const grupo = (x, n) =>
  ter(x.e.diarios, n) ??
  nao(
    'ResourceNotFoundException',
    'The specified log group does not exist.',
    diz('O diário de uma função só nasce depois que ela roda pela primeira vez.'),
  );

export const OPS = {
  sts: {
    GetCallerIdentity: [
      '',
      () => ({
        UserId: 'AIDAEMULATOR',
        Account: CONTA,
        Arn: `arn:aws:iam::${CONTA}:user/emulator`,
      }),
    ],
  },
  s3: OPS_S3,
  // getter: lambda.js também importa este arquivo, então a tabela só é lida na hora do uso
  get lambda() {
    return OPS_LAMBDA;
  },
  dynamodb: OPS_DYNAMODB,
  sqs: OPS_SQS,
  sns: OPS_SNS,
  iam: {
    CreateRole: [
      'RoleName! AssumeRolePolicyDocument! Description',
      (p, x) => {
        const d = lerJson(
          p.AssumeRolePolicyDocument,
          'MalformedPolicyDocument',
          'This policy contains invalid Json',
        );
        if (ter(x.e.papeis, p.RoleName)) {
          nao('EntityAlreadyExists', `Role with name ${p.RoleName} already exists.`);
        }
        const r = (x.e.papeis[p.RoleName] = {
          nome: p.RoleName,
          criado: agora(),
          confia: d,
          politicas: [],
        });
        return { Role: fichaPapel(r) };
      },
    ],
    GetRole: ['RoleName!', (p, x) => ({ Role: fichaPapel(papel(x, p.RoleName)) })],
    ListRoles: ['', (p, x) => ({ Roles: Object.values(x.e.papeis).map(fichaPapel) })],
    AttachRolePolicy: [
      'RoleName! PolicyArn!',
      (p, x) => {
        const r = papel(x, p.RoleName);
        if (!r.politicas.includes(p.PolicyArn)) r.politicas.push(p.PolicyArn);
      },
    ],
    PutRolePolicy: [
      'RoleName! PolicyName! PolicyDocument!',
      (p, x) => {
        lerJson(p.PolicyDocument, 'MalformedPolicyDocument', 'The policy failed legacy parsing');
        papel(x, p.RoleName).politicas.push(p.PolicyName);
      },
    ],
    ListAttachedRolePolicies: [
      'RoleName!',
      (p, x) => ({
        AttachedPolicies: papel(x, p.RoleName)
          .politicas.filter(a => a.startsWith('arn:'))
          .map(PolicyArn => ({ PolicyName: PolicyArn.split('/').at(-1), PolicyArn })),
      }),
    ],
    DeleteRole: [
      'RoleName!',
      (p, x) => {
        delete x.e.papeis[papel(x, p.RoleName).nome];
      },
    ],
  },
  logs: {
    DescribeLogGroups: [
      'logGroupNamePrefix',
      (p, x) => ({
        logGroups: Object.entries(x.e.diarios)
          .filter(([n]) => n.startsWith(p.logGroupNamePrefix ?? ''))
          .map(([n, l]) => ({
            logGroupName: n,
            creationTime: l[0]?.em ?? 0,
            metricFilterCount: 0,
            arn: arn('logs', `log-group:${n}:*`),
            storedBytes: l.reduce((t, y) => t + y.msg.length, 0),
          })),
      }),
    ],
    FilterLogEvents: [
      'logGroupName! filterPattern limit#',
      (p, x) => {
        const busca = (p.filterPattern ?? '').replace(/^"|"$/g, '');
        return {
          events: grupo(x, p.logGroupName)
            .filter(l => l.msg.includes(busca))
            .slice(0, p.limit ?? 1000)
            .map((l, i) => ({
              logStreamName: l.fluxo,
              timestamp: l.em,
              message: l.msg,
              ingestionTime: l.em,
              eventId: resumo(l.msg + i, 24),
            })),
          searchedLogStreams: [],
        };
      },
    ],
    DeleteLogGroup: [
      'logGroupName!',
      (p, x) => {
        grupo(x, p.logGroupName);
        delete x.e.diarios[p.logGroupName];
      },
    ],
  },
  ssm: {
    PutParameter: [
      'Name! Value! Type Overwrite?',
      (p, x) => {
        const v = ter(x.e.parametros, p.Name);
        if (v && !p.Overwrite) {
          nao(
            'ParameterAlreadyExists',
            'The parameter already exists. To overwrite this value, set the overwrite option in the request to true.',
            diz('Acrescente --overwrite'),
          );
        }
        x.e.parametros[p.Name] = {
          Name: p.Name,
          Type: p.Type ?? 'String',
          Value: p.Value,
          Version: (v?.Version ?? 0) + 1,
          LastModifiedDate: agora(),
          ARN: arn('ssm', `parameter/${p.Name.replace(/^\//, '')}`),
          DataType: 'text',
        };
        return { Version: x.e.parametros[p.Name].Version, Tier: 'Standard' };
      },
    ],
    GetParameter: [
      'Name! WithDecryption?',
      (p, x) => {
        const v =
          ter(x.e.parametros, p.Name) ??
          nao(
            'ParameterNotFound',
            '',
            diz`Parâmetros que existem: ${Object.keys(x.e.parametros).join(', ') || diz('nenhum')}.`,
          );
        return {
          Parameter:
            v.Type === 'SecureString' && !p.WithDecryption
              ? { ...v, Value: 'AQICAHh' + resumo(v.Value, 40) }
              : v,
        };
      },
    ],
    DescribeParameters: [
      '',
      (p, x) => ({ Parameters: Object.values(x.e.parametros).map(({ Value, ...v }) => v) }),
    ],
    DeleteParameter: [
      'Name!',
      (p, x) => {
        if (!ter(x.e.parametros, p.Name)) nao('ParameterNotFound', '');
        delete x.e.parametros[p.Name];
      },
    ],
  },
};

const lidas = {};

/** Parâmetros de uma operação: { TableName: { obrigatorio, tipo } }. */
export const parametros = (srv, op) =>
  (lidas[srv + op] ??= Object.fromEntries(
    (OPS[srv][op][0].match(/\S+/g) ?? []).map(t => {
      const [, n, r] = t.match(/^(\w+)(.*)$/);
      return [n, { obrigatorio: r.includes('!'), tipo: r.replace('!', '') }];
    }),
  ));

export const ops = srv => Object.keys(ter(OPS, srv) ?? {});

/** O que a operação toca, para o painel desenhar as ligações. */
const alvoDe = p =>
  p.TableName
    ? 'tabela:' + p.TableName
    : p.Bucket
      ? 'balde:' + p.Bucket
      : p.QueueUrl
        ? 'fila:' + String(p.QueueUrl).split('/').at(-1)
        : p.TopicArn
          ? 'topico:' + String(p.TopicArn).split(':').at(-1)
          : null;

/** x: { s, e, m, rodou: [], de }. `de` é a função que está chamando, se for uma. */
export function operar(x, srv, op, p) {
  const o =
    ter(ter(OPS, srv), op) ??
    nao(
      'NotImplemented',
      `The ${op} operation is not implemented.`,
      diz`O simulador tem, em ${srv}: ${ops(srv).join(', ')}.`,
    );
  const spec = parametros(srv, op);
  const falta = Object.keys(spec).find(k => spec[k].obrigatorio && p[k] == null);
  const sobra = Object.keys(p).find(k => !Object.hasOwn(spec, k));
  if (falta) {
    nao(
      'ParamValidation',
      `Parameter validation failed:\nMissing required parameter in input: "${falta}"`,
    );
  }
  if (sobra) {
    nao(
      'ParamValidation',
      `Parameter validation failed:\nUnknown parameter in input: "${sobra}", must be one of: ${Object.keys(spec).join(', ')}`,
    );
  }
  const r = o[1](p, x) ?? {};
  const alvo = x.de && alvoDe(p);
  if (alvo && !x.de.usa.includes(alvo)) x.de.usa.push(alvo);
  return r;
}
