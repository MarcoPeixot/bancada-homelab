// Credenciais, região e endereço: o mesmo caminho para o comando aws e para o boto3.
import { diz } from '../../idioma.js';
import { CERTIFICADO, PORTA, REGIAO, processo } from '../base.js';
import { girar } from '../lambda.js';
import { OPS, operar, ops } from '../operacoes.js';
import { PASTA, VARIAVEIS, falha, til } from './emulador.js';

// ---- conexão: o mesmo caminho para o comando aws e para o boto3
/** Lê um arquivo de configuração: { default: { region: ... } }. */
function ini(t) {
  const r = {};
  let x = {};
  for (const l of (t ?? '').split('\n')) {
    const n = l.match(/^\s*\[(?:profile\s+)?([^\]]+)\]/)?.[1];
    const [, k, v] = l.match(/^\s*([\w-]+)\s*=\s*(.*?)\s*$/) ?? [];
    if (n) {
      x = r[n.trim()] = {};
    } else if (k && !/^\s/.test(l)) {
      x[k] = v;
    }
  }
  return r;
}

export const ajustes = (c, o = {}) => {
  const v = c.s.vars;
  const perfil = o.profile ?? v.AWS_PROFILE ?? 'default';
  const cf = til(c, v.AWS_CONFIG_FILE ?? '~/.aws/config');
  const cr = til(c, v.AWS_SHARED_CREDENTIALS_FILE ?? '~/.aws/credentials');
  const conf = ini(c.ler(cf));
  const cred = ini(c.ler(cr));
  if (perfil !== 'default' && !conf[perfil] && !cred[perfil]) {
    throw falha(diz('Perfil'), `The config profile (${perfil}) could not be found`, undefined, 253);
  }
  const x = conf[perfil] ?? {};
  const y = { ...x, ...cred[perfil] };
  return {
    x,
    cf,
    cr,
    regiao: o.region ?? v.AWS_REGION ?? v.AWS_DEFAULT_REGION ?? x.region,
    endereco: o['endpoint-url'] ?? v.AWS_ENDPOINT_URL ?? x.endpoint_url,
    ca: o['ca-bundle'] ?? v.AWS_CA_BUNDLE ?? x.ca_bundle,
    chave: v.AWS_ACCESS_KEY_ID ?? y.aws_access_key_id,
    segredo: v.AWS_SECRET_ACCESS_KEY ?? y.aws_secret_access_key,
    daVar: !!v.AWS_ACCESS_KEY_ID,
  };
};

const APONTE = diz`Aponte para o emulador:\n${VARIAVEIS.join('\n')}`;

/**
 * Confere chave, região, endereço e certificado, na ordem em que o programa real tropeça neles.
 * Devolve o contexto que aws.js espera.
 */
export function conectar(c, srv, op, o) {
  const j = ajustes(c, o);
  const p = processo(c.s);
  if (!j.regiao && srv !== 'iam' && srv !== 's3' && srv !== 'sts') {
    throw falha(
      'NoRegionError',
      'You must specify a region. You can also configure your region by running "aws configure".',
      APONTE,
      253,
    );
  }
  if (!j.chave || !j.segredo) {
    throw falha(
      'NoCredentialsError',
      'Unable to locate credentials. You can configure credentials by running "aws configure".',
      p
        ? APONTE
        : diz(
            'Ligue o emulador com aws-emulator & e depois aponte para ele. Ele cria as próprias chaves.',
          ),
      253,
    );
  }
  const url = (j.endereco ?? `https://${srv}.${j.regiao ?? REGIAO}.amazonaws.com`).replace(
    /\/$/,
    '',
  );
  const [, prot, host, porta] = url.match(/^(https?):\/\/([^:/]+)(?::(\d+))?/) ?? [];
  if (!prot) {
    throw falha(
      'ValueError',
      `Invalid endpoint: ${url}`,
      diz('O endereço começa com https://'),
      255,
    );
  }
  if (!['127.0.0.1', 'localhost'].includes(host)) {
    throw falha(
      'EndpointConnectionError',
      `Could not connect to the endpoint URL: "${url}/"`,
      diz`Esse é o endereço da AWS de verdade, e o simulador não sai para a internet. ${APONTE}`,
      255,
    );
  }
  if (!p || +porta !== PORTA) {
    throw falha(
      'EndpointConnectionError',
      `Could not connect to the endpoint URL: "${url}/"`,
      p
        ? diz`O emulador escuta na porta ${PORTA}.`
        : diz('O emulador não está ligado. Ligue com: aws-emulator &'),
      255,
    );
  }
  if (prot === 'http') {
    throw falha(
      'EndpointConnectionError',
      `Connection was closed before we received a valid response from endpoint URL: "${url}/".`,
      diz('O emulador só fala HTTPS. Troque http por https.'),
      255,
    );
  }
  if (!o?.['no-verify-ssl'] && !(j.ca && CERTIFICADO.test(c.ler(til(c, j.ca))))) {
    throw falha(
      'SSLError',
      `SSL validation failed for ${url}/ [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unable to get local issuer certificate (_ssl.c:1010)`,
      diz`O certificado é do próprio emulador, e o seu programa não o conhece. O arquivo config dele já aponta para o certificado: ${VARIAVEIS[0]}`,
      254,
    );
  }
  if (!p.chave.includes(j.chave) || !p.chave.includes(j.segredo)) {
    throw falha(
      'InvalidClientTokenId',
      'The security token included in the request is invalid.',
      diz`Essas chaves não são as do emulador que está ligado. Ele cria chaves novas a cada partida, em ~/${PASTA}/emulator_credentials.`,
      254,
    );
  }
  return { s: c.s, m: c.m, e: p.aws, rodou: [] };
}

/**
 * Depois de cada chamada, as funções que ela disparou rodam na hora. Conta à pessoa o que
 * aconteceu.
 */
export function depois(c, x) {
  girar(x);
  if (x.laco) {
    c.dica(
      diz`A função ${x.laco} disparava a si mesma sem parar, e o simulador cortou o laço. Isso acontece quando ela grava no mesmo lugar que a dispara. Na AWS, isso vira conta alta.`,
    );
  }
  const nomes = [...new Set(x.rodou.map(r => r.nome))].filter(n => n !== x.pedida);
  for (const n of nomes) {
    const l = x.rodou.filter(r => r.nome === n);
    const ruins = l.filter(r => r.falhou).length;
    const vezes = l.length === 1 ? diz('rodou') : diz`rodou ${l.length} vezes`;
    c.dica(
      diz`Isso disparou a função ${n}, que ${vezes}${ruins ? (ruins === l.length ? diz(' e falhou') : diz` e falhou em ${ruins}`) : diz(' sem erro')}. Diário: aws logs tail /aws/lambda/${n}`,
    );
  }
  if (x.desviou) c.dica(diz`A mensagem falhou vezes demais e foi para a fila ${x.desviou}.`);
}

/** O que o boto3 usa quando o programa roda direto no terminal. */
export const boto = c => ({
  ops,
  servicos: Object.keys(OPS),
  chamar(srv, op, p) {
    const x = conectar(c, srv, op);
    const r = operar(x, srv, op, p);
    if (op === 'Invoke') x.pedida = p.FunctionName;
    c.s.visto.boto = true;
    depois(c, x);
    return r;
  },
});
