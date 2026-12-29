// SQS e SNS: filas, tópicos e entrega.
import { diz } from '../idioma.js';
import {
  CONTA,
  PORTA,
  REGIAO,
  agora,
  arn,
  lerJson,
  nao,
  novoId,
  resumo,
  semVazio,
  ter,
} from './base.js';

export const ESPERA = 30e3;

const fila = (x, url) =>
  ter(x.e.filas, String(url).split('/').at(-1)) ??
  nao(
    'AWS.SimpleQueueService.NonExistentQueue',
    'The specified queue does not exist.',
    diz`Filas que existem: ${Object.keys(x.e.filas).join(', ') || diz('nenhuma')}. O --queue-url pede o endereço inteiro: veja com aws sqs list-queues.`,
  );

const urlFila = n => `https://127.0.0.1:${PORTA}/${CONTA}/${n}`;

export function porNaFila(x, n, corpo) {
  const f = ter(x.e.filas, n);
  if (!f) return null;
  const m = { id: novoId(), corpo, em: Date.now(), ate: 0, vezes: 0 };
  f.msgs.push(m);
  return m;
}

export const visiveis = f => f.msgs.filter(m => m.ate <= Date.now());

/** Para onde vai a mensagem que falhou vezes demais. */
export const desvio = f => {
  try {
    const r = JSON.parse(f.atributos.RedrivePolicy);
    return { nome: r.deadLetterTargetArn.split(':').at(-1), max: +r.maxReceiveCount };
  } catch {
    return null;
  }
};

export const registroSqs = (f, m) => ({
  messageId: m.id,
  receiptHandle: resumo(m.id + m.vezes, 48),
  body: m.corpo,
  attributes: { ApproximateReceiveCount: String(m.vezes), SentTimestamp: String(m.em) },
  messageAttributes: {},
  md5OfBody: resumo(m.corpo),
  eventSource: 'aws:sqs',
  eventSourceARN: arn('sqs', f.nome),
  awsRegion: REGIAO,
});

const topico = (x, a) =>
  ter(x.e.topicos, String(a).split(':').at(-1)) ??
  nao('NotFound', 'Topic does not exist', diz('Veja os tópicos com aws sns list-topics.'));

export function espalhar(x, a, Message, Subject) {
  const t = topico(x, a);
  const MessageId = novoId();
  const Sns = semVazio({
    Type: 'Notification',
    MessageId,
    TopicArn: arn('sns', t.nome),
    Subject,
    Message,
    Timestamp: agora(),
  });
  t.vezes = (t.vezes ?? 0) + 1;
  for (const i of t.assinantes) {
    if (i.Protocol === 'sqs') {
      porNaFila(x, i.Endpoint.split(':').at(-1), JSON.stringify(Sns, null, 2));
    }
    if (i.Protocol === 'lambda') {
      x.e.pendentes.push({
        funcao: i.Endpoint.split(':')[6],
        evento: {
          Records: [
            {
              EventSource: 'aws:sns',
              EventVersion: '1.0',
              EventSubscriptionArn: i.SubscriptionArn,
              Sns,
            },
          ],
        },
        origem: `sns:${t.nome}`,
      });
    }
  }
  return { MessageId };
}

export const OPS_SQS = {
  CreateQueue: [
    'QueueName! Attributes{}',
    (p, x) => {
      if (!/^[\w-]{1,75}(\.fifo)?$/.test(p.QueueName)) {
        nao(
          'InvalidParameterValue',
          'Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length',
        );
      }
      const f = (x.e.filas[p.QueueName] ??= {
        nome: p.QueueName,
        msgs: [],
        atributos: { VisibilityTimeout: '30' },
      });
      mudarFila(x, f, p.Attributes);
      return { QueueUrl: urlFila(p.QueueName) };
    },
  ],
  ListQueues: [
    'QueueNamePrefix',
    (p, x) => {
      const l = Object.keys(x.e.filas).filter(n => n.startsWith(p.QueueNamePrefix ?? ''));
      return l.length ? { QueueUrls: l.map(urlFila) } : {};
    },
  ],
  GetQueueUrl: ['QueueName!', (p, x) => ({ QueueUrl: urlFila(fila(x, p.QueueName).nome) })],
  GetQueueAttributes: [
    'QueueUrl! AttributeNames*',
    (p, x) => {
      const f = fila(x, p.QueueUrl);
      const v = visiveis(f).length;
      const tudo = {
        QueueArn: arn('sqs', f.nome),
        ApproximateNumberOfMessages: String(v),
        ApproximateNumberOfMessagesNotVisible: String(f.msgs.length - v),
        ...f.atributos,
      };
      const l = p.AttributeNames ?? [];
      return l.length
        ? {
            Attributes: l.includes('All')
              ? tudo
              : Object.fromEntries(l.filter(k => k in tudo).map(k => [k, tudo[k]])),
          }
        : {};
    },
  ],
  SetQueueAttributes: [
    'QueueUrl! Attributes!{}',
    (p, x) => mudarFila(x, fila(x, p.QueueUrl), p.Attributes),
  ],
  SendMessage: [
    'QueueUrl! MessageBody! DelaySeconds#',
    (p, x) => {
      const m = porNaFila(x, fila(x, p.QueueUrl).nome, p.MessageBody);
      m.ate = p.DelaySeconds ? Date.now() + p.DelaySeconds * 1000 : 0;
      return { MD5OfMessageBody: resumo(p.MessageBody), MessageId: m.id };
    },
  ],
  ReceiveMessage: [
    'QueueUrl! MaxNumberOfMessages# WaitTimeSeconds# VisibilityTimeout# AttributeNames* MessageSystemAttributeNames*',
    (p, x) => {
      const f = fila(x, p.QueueUrl);
      const l = visiveis(f).slice(0, p.MaxNumberOfMessages ?? 1);
      for (const m of l) {
        m.vezes++;
        m.ate = Date.now() + (p.VisibilityTimeout ?? +f.atributos.VisibilityTimeout) * 1000;
      }
      return l.length
        ? {
            Messages: l.map(m => {
              const r = registroSqs(f, m);
              return {
                MessageId: m.id,
                ReceiptHandle: r.receiptHandle,
                MD5OfBody: r.md5OfBody,
                Body: m.corpo,
                ...(p.AttributeNames || p.MessageSystemAttributeNames
                  ? { Attributes: r.attributes }
                  : {}),
              };
            }),
          }
        : {};
    },
  ],
  DeleteMessage: [
    'QueueUrl! ReceiptHandle!',
    (p, x) => {
      const f = fila(x, p.QueueUrl);
      const m = f.msgs.find(y => resumo(y.id + y.vezes, 48) === p.ReceiptHandle);
      if (!m) {
        nao(
          'ReceiptHandleIsInvalid',
          `The input receipt handle "${p.ReceiptHandle}" is not a valid receipt handle.`,
          diz('O ReceiptHandle muda a cada receive-message. Use o da última leitura.'),
        );
      }
      f.msgs = f.msgs.filter(y => y !== m);
    },
  ],
  PurgeQueue: [
    'QueueUrl!',
    (p, x) => {
      fila(x, p.QueueUrl).msgs = [];
    },
  ],
  DeleteQueue: [
    'QueueUrl!',
    (p, x) => {
      delete x.e.filas[fila(x, p.QueueUrl).nome];
    },
  ],
  StartMessageMoveTask: [
    'SourceArn! DestinationArn',
    (p, x) => {
      const f = fila(x, p.SourceArn.replaceAll(':', '/'));
      const volta = Object.values(x.e.filas).filter(q => desvio(q)?.nome === f.nome);
      if (!volta.length && !p.DestinationArn) {
        nao(
          'InvalidParameterValue',
          'Source queue must be configured as a Dead Letter Queue.',
          diz(
            'Este comando devolve mensagens de uma fila de mensagens mortas para a fila de origem.',
          ),
        );
      }
      const n = f.msgs.length;
      for (const m of f.msgs) {
        (p.DestinationArn
          ? fila(x, p.DestinationArn.replaceAll(':', '/'))
          : (volta.find(q => q.nome === m.veio) ?? volta[0])
        ).msgs.push({ ...m, vezes: 0, ate: 0 });
      }
      f.msgs = [];
      return { TaskHandle: resumo(f.nome + n, 48) };
    },
  ],
};

export const OPS_SNS = {
  CreateTopic: [
    'Name!',
    (p, x) => {
      x.e.topicos[p.Name] ??= { nome: p.Name, assinantes: [] };
      return { TopicArn: arn('sns', p.Name) };
    },
  ],
  ListTopics: [
    '',
    (p, x) => ({ Topics: Object.keys(x.e.topicos).map(n => ({ TopicArn: arn('sns', n) })) }),
  ],
  Subscribe: [
    'TopicArn! Protocol! Endpoint',
    (p, x) => {
      const t = topico(x, p.TopicArn);
      const destino = { sqs: 'filas', lambda: 'funcoes' }[p.Protocol];
      if (
        destino &&
        !ter(x.e[destino], String(p.Endpoint).split(':')[destino === 'filas' ? 5 : 6])
      ) {
        nao(
          'InvalidParameter',
          `Invalid parameter: ${p.Protocol} endpoint ARN`,
          diz('O destino precisa existir, e o endereço é o ARN dele.'),
        );
      }
      if (!destino) return { SubscriptionArn: 'pending confirmation' };
      const i = {
        SubscriptionArn: `${arn('sns', t.nome)}:${novoId()}`,
        Owner: CONTA,
        Protocol: p.Protocol,
        Endpoint: p.Endpoint,
        TopicArn: arn('sns', t.nome),
      };
      t.assinantes.push(i);
      return { SubscriptionArn: i.SubscriptionArn };
    },
  ],
  ListSubscriptions: [
    '',
    (p, x) => ({ Subscriptions: Object.values(x.e.topicos).flatMap(t => t.assinantes) }),
  ],
  Unsubscribe: [
    'SubscriptionArn!',
    (p, x) => {
      for (const t of Object.values(x.e.topicos)) {
        t.assinantes = t.assinantes.filter(i => i.SubscriptionArn !== p.SubscriptionArn);
      }
    },
  ],
  Publish: ['TopicArn! Message! Subject', (p, x) => espalhar(x, p.TopicArn, p.Message, p.Subject)],
  DeleteTopic: [
    'TopicArn!',
    (p, x) => {
      delete x.e.topicos[topico(x, p.TopicArn).nome];
    },
  ],
};

function mudarFila(x, f, a = {}) {
  if (a.RedrivePolicy) {
    const r = lerJson(
      a.RedrivePolicy,
      'InvalidParameterValue',
      `Value ${a.RedrivePolicy} for parameter RedrivePolicy is invalid. Reason: Redrive policy is not a valid JSON map.`,
    );
    if (!ter(x.e.filas, String(r.deadLetterTargetArn).split(':').at(-1))) {
      nao(
        'InvalidParameterValue',
        `Value ${JSON.stringify(r)} for parameter RedrivePolicy is invalid. Reason: Dead letter target does not exist.`,
        diz('Crie antes a fila que vai receber as mensagens que falharem.'),
      );
    }
    a = { ...a, RedrivePolicy: JSON.stringify(r) };
  }
  Object.assign(f.atributos, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, String(v)])));
}
