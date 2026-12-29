// S3: buckets, objetos e avisos.
import { diz } from '../idioma.js';
import { REGIAO, agora, nao, resumo, semVazio, ter } from './base.js';
import { espalhar, porNaFila } from './mensagens.js';

const balde = (x, n) =>
  ter(x.e.baldes, n) ??
  nao(
    'NoSuchBucket',
    'The specified bucket does not exist',
    diz`Buckets que existem: ${Object.keys(x.e.baldes).join(', ') || diz('nenhum')}. Crie com: aws s3 mb s3://${n}`,
  );

const objeto = (x, b, k) =>
  ter(balde(x, b).objetos, k) ??
  nao(
    'NoSuchKey',
    'The specified key does not exist.',
    diz`Veja o que tem no bucket: aws s3 ls s3://${b} --recursive`,
  );

const casa = (padrao, nome) =>
  padrao.endsWith('*') ? nome.startsWith(padrao.slice(0, -1)) : padrao === nome;

/** Avisa quem pediu para saber que um objeto chegou ou saiu. */
function avisar(x, b, k, evento, o) {
  const a = x.e.baldes[b].avisos;
  if (!a) return;
  const passa = r =>
    (r.Events ?? []).some(p => casa(p, 's3:' + evento)) &&
    (r.Filter?.Key?.FilterRules ?? []).every(f =>
      f.Name.toLowerCase() === 'prefix' ? k.startsWith(f.Value) : k.endsWith(f.Value),
    );
  const msg = r => ({
    Records: [
      {
        eventVersion: '2.1',
        eventSource: 'aws:s3',
        awsRegion: REGIAO,
        eventTime: agora(),
        eventName: evento,
        s3: {
          s3SchemaVersion: '1.0',
          configurationId: r.Id ?? resumo(b, 12),
          bucket: { name: b, arn: `arn:aws:s3:::${b}` },
          object: semVazio({
            key: encodeURIComponent(k).replaceAll('%2F', '/').replaceAll('%20', '+'),
            size: o?.t.length,
            eTag: o && resumo(o.t),
          }),
        },
      },
    ],
  });
  for (const r of a.LambdaFunctionConfigurations ?? []) {
    if (passa(r)) {
      x.e.pendentes.push({
        funcao: r.LambdaFunctionArn.split(':')[6],
        evento: msg(r),
        origem: `s3:${b}`,
      });
    }
  }
  for (const r of a.QueueConfigurations ?? []) {
    if (passa(r)) porNaFila(x, r.QueueArn.split(':').at(-1), JSON.stringify(msg(r)));
  }
  for (const r of a.TopicConfigurations ?? []) {
    if (passa(r)) espalhar(x, r.TopicArn, JSON.stringify(msg(r)), 'Amazon S3 Notification');
  }
}

export function porObjeto(x, b, k, t, tipo) {
  const o = (balde(x, b).objetos[k] = semVazio({ t, em: Date.now(), tipo }));
  avisar(x, b, k, 'ObjectCreated:Put', o);
  return { ETag: `"${resumo(t)}"` };
}

function tirarObjeto(x, b, k) {
  const B = balde(x, b);
  if (ter(B.objetos, k)) {
    delete B.objetos[k];
    avisar(x, b, k, 'ObjectRemoved:Delete');
  }
}

export const OPS_S3 = {
  CreateBucket: [
    'Bucket! CreateBucketConfiguration{} ObjectOwnership',
    (p, x) => {
      if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(p.Bucket)) {
        nao(
          'InvalidBucketName',
          'The specified bucket is not valid.',
          diz('Nome de bucket tem de 3 a 63 letras minúsculas, números, pontos ou hífens.'),
        );
      }
      x.e.baldes[p.Bucket] ??= { criado: Date.now(), objetos: {}, avisos: null };
      return { Location: '/' + p.Bucket };
    },
  ],
  ListBuckets: [
    '',
    (p, x) => ({
      Buckets: Object.entries(x.e.baldes).map(([Name, b]) => ({
        Name,
        CreationDate: new Date(b.criado).toISOString(),
      })),
      Owner: { DisplayName: 'emulator', ID: resumo('dono', 64) },
    }),
  ],
  HeadBucket: [
    'Bucket!',
    (p, x) => {
      if (!ter(x.e.baldes, p.Bucket)) nao('404', 'Not Found');
      return { BucketRegion: REGIAO };
    },
  ],
  DeleteBucket: [
    'Bucket!',
    (p, x) => {
      if (Object.keys(balde(x, p.Bucket).objetos).length) {
        nao(
          'BucketNotEmpty',
          'The bucket you tried to delete is not empty',
          diz`Esvazie antes: aws s3 rm s3://${p.Bucket} --recursive`,
        );
      }
      delete x.e.baldes[p.Bucket];
    },
  ],
  PutObject: [
    'Bucket! Key! Body ContentType',
    (p, x) => porObjeto(x, p.Bucket, p.Key, String(p.Body ?? ''), p.ContentType),
  ],
  GetObject: [
    'Bucket! Key!',
    (p, x) => {
      const o = objeto(x, p.Bucket, p.Key);
      return {
        AcceptRanges: 'bytes',
        LastModified: new Date(o.em).toISOString(),
        ContentLength: o.t.length,
        ETag: `"${resumo(o.t)}"`,
        ContentType: o.tipo ?? 'binary/octet-stream',
        Metadata: {},
        Body: o.t,
      };
    },
  ],
  HeadObject: [
    'Bucket! Key!',
    (p, x) => {
      const o =
        ter(ter(x.e.baldes, p.Bucket)?.objetos, p.Key) ??
        nao('404', 'Not Found', diz('Não existe um objeto com essa chave.'));
      return {
        AcceptRanges: 'bytes',
        LastModified: new Date(o.em).toISOString(),
        ContentLength: o.t.length,
        ETag: `"${resumo(o.t)}"`,
        ContentType: o.tipo ?? 'binary/octet-stream',
        Metadata: {},
      };
    },
  ],
  CopyObject: [
    'Bucket! Key! CopySource!',
    (p, x) => {
      const [b, ...k] = (
        p.CopySource.Bucket
          ? `${p.CopySource.Bucket}/${p.CopySource.Key}`
          : p.CopySource.replace(/^\//, '')
      ).split('/');
      const o = objeto(x, b, decodeURIComponent(k.join('/')));
      return {
        CopyObjectResult: {
          ...porObjeto(x, p.Bucket, p.Key, o.t, o.tipo),
          LastModified: agora(),
        },
      };
    },
  ],
  DeleteObject: ['Bucket! Key!', (p, x) => tirarObjeto(x, p.Bucket, p.Key)],
  ListObjectsV2: [
    'Bucket! Prefix MaxKeys#',
    (p, x) => {
      const l = Object.entries(balde(x, p.Bucket).objetos)
        .filter(([k]) => k.startsWith(p.Prefix ?? ''))
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .slice(0, p.MaxKeys ?? 1000);
      return {
        ...(l.length
          ? {
              Contents: l.map(([Key, o]) => ({
                Key,
                LastModified: new Date(o.em).toISOString(),
                ETag: `"${resumo(o.t)}"`,
                Size: o.t.length,
                StorageClass: 'STANDARD',
              })),
            }
          : {}),
        KeyCount: l.length,
        IsTruncated: false,
        Name: p.Bucket,
        Prefix: p.Prefix ?? '',
      };
    },
  ],
  PutBucketNotificationConfiguration: [
    'Bucket! NotificationConfiguration!{}',
    (p, x) => {
      const n = p.NotificationConfiguration;
      const b = balde(x, p.Bucket);
      const dono = {
        LambdaFunctionConfigurations: ['LambdaFunctionArn', a => ter(x.e.funcoes, a.split(':')[6])],
        QueueConfigurations: ['QueueArn', a => ter(x.e.filas, a.split(':').at(-1))],
        TopicConfigurations: ['TopicArn', a => ter(x.e.topicos, a.split(':').at(-1))],
      };
      for (const [k, l] of Object.entries(n)) {
        const [campo, achar] =
          dono[k] ??
          nao(
            'ParamValidation',
            `Parameter validation failed:\nUnknown parameter in NotificationConfiguration: "${k}", must be one of: ${Object.keys(dono).join(', ')}`,
          );
        for (const r of l) {
          if (!Array.isArray(r.Events) || !achar(String(r[campo]))) {
            nao(
              'InvalidArgument',
              'Unable to validate the following destination configurations',
              diz`O ${campo} "${r[campo]}" não existe. Confira o nome e crie o destino antes de ligar o aviso.`,
            );
          }
        }
      }
      b.avisos = n;
    },
  ],
  GetBucketNotificationConfiguration: ['Bucket!', (p, x) => balde(x, p.Bucket).avisos ?? {}],
};
