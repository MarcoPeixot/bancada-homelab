// O programa aws-emulator, que liga a AWS dentro da própria máquina.
import { diz } from '../../idioma.js';
import { erro } from '../../linux/comandos/apoio.js';
import * as S from '../../linux/sistema.js';
import { ErroAws, PORTA, REGIAO, vazio } from '../base.js';
import { ops } from '../operacoes.js';

export const PASTA = '.aws/emulator/' + PORTA;
const ENDERECO = `https://127.0.0.1:${PORTA}`;

export const VARIAVEIS = [
  `export AWS_CONFIG_FILE=~/${PASTA}/config`,
  `export AWS_SHARED_CREDENTIALS_FILE=~/${PASTA}/emulator_credentials`,
];

const lar = c => (c.root ? '/root' : S.casa(c.s));
export const til = (c, p) => S.caminho(c.s, p.replace(/^~(?=\/|$)/, lar(c)));

export const falha = (codigo, texto, dica, cod) =>
  Object.assign(new ErroAws(codigo, texto, dica), { cod });

export const kebab = n => n.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();

export const CamelDe = n =>
  n
    .split('-')
    .map(p => p[0].toUpperCase() + p.slice(1))
    .join('');

export const opDe = (srv, k) => ops(srv).find(o => kebab(o) === k);

// ---- o emulador
const hexa = (t, n) =>
  Array.from({ length: Math.ceil(n / 12) }, (_, i) => S.codigo(t + i))
    .join('')
    .slice(0, n)
    .toUpperCase();

/**
 * Liga o emulador e escreve os arquivos que o programa de verdade escreve. Serve também para montar
 * as máquinas prontas.
 */
export function ligarEmulador(s, u = s.usuario) {
  const casa = u === 'root' ? '/root' : S.casa(s);
  const d = `${casa}/${PASTA}`;
  const x = String(Math.random());
  S.criarPasta(s, d);
  for (const p of ['/.aws', '/.aws/emulator', '/' + PASTA]) s.donos[casa + p] = u;
  Object.assign(s.arquivos, {
    [d + '/config']:
      `[default]\nregion = ${REGIAO}\nendpoint_url = ${ENDERECO}\nca_bundle = ${d}/ca.pem\ns3 =\n    signature_version = s3v4\n`,
    [d + '/emulator_credentials']:
      `[default]\naws_access_key_id = EMULATOR${hexa(x, 12)}\naws_secret_access_key = ${hexa(x + 's', 40)}\n`,
    [d + '/ca.pem']: diz(
      `-----BEGIN CERTIFICATE-----\n(certificado do emulador)\n-----END CERTIFICATE-----\n`,
    ),
    [d + '/truststore.p12']: diz('(certificado para programas em Java)\n'),
  });
  s.processos.push({
    pid: 5000 + s.historico.length + s.processos.length,
    u,
    cpu: 0.1,
    mem: 0.6,
    cmd: 'aws-emulator',
    porta: PORTA,
    aws: vazio(),
    chave: s.arquivos[d + '/emulator_credentials'],
  });
  return d;
}

export function programa(a, c) {
  if (a.includes('-h') || a.includes('--help')) {
    return 'Local emulator of the AWS APIs\n\nUsage: aws-emulator [OPTIONS]\n\nOptions:\n  -p <port>               Port to listen on [default: 9297]\n      --auth <on|off>     Check request signatures [default: on]\n      --telemetry <on|off>\n      --idle-timeout <s>  Stop after this long without requests\n  -h, --help              Print help';
  }
  const p = a.indexOf('-p');
  if (p >= 0 && a[p + 1] !== String(PORTA)) {
    return erro(
      diz('aws-emulator: fora do simulador'),
      diz`O programa de verdade aceita outras portas. Aqui ele usa sempre a ${PORTA}.`,
    );
  }
  if (S.portas(c.s).some(x => x.porta === PORTA)) {
    return erro(
      'emulator serve failed: server I/O error: Address already in use',
      diz('O emulador já está ligado. Confira com: ps aux | grep aws-emulator'),
    );
  }
  const d = ligarEmulador(c.s, c.root ? 'root' : c.s.usuario);
  return {
    saida: JSON.stringify({
      message: 'emulator server information',
      endpoint_url: ENDERECO,
      health_check_url: ENDERECO + '/__admin/health',
      config_file: d + '/config',
      ca_file: d + '/ca.pem',
      java_truststore_file: d + '/truststore.p12',
    }),
    dica: diz(
      'O emulador ficou rodando no fundo. Tudo o que você criar fica na memória dele: se ele parar, some.',
    ),
  };
}
