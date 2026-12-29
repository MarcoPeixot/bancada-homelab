// O comando aws e o que o Tab completa.
import { diz } from '../../idioma.js';
import { cor, erro, opcoes } from '../../linux/comandos/apoio.js';
import * as S from '../../linux/sistema.js';
import { ErroAws } from '../base.js';
import { operar, ops, parametros } from '../operacoes.js';
import { ajustes, conectar, depois } from './conexao.js';
import { mostrar } from './consulta.js';
import { CamelDe, falha, kebab, opDe, programa, til } from './emulador.js';
import { AJUDA, globais, lerOpcoes, uso } from './opcoes.js';
import { s3 } from './s3.js';
import { unzip, zip } from './zip.js';

const OUTROS =
  'ec2 rds ecs ecr eks cloudformation events stepfunctions apigateway apigatewayv2 kinesis secretsmanager cloudwatch route53 cloudfront elbv2 autoscaling athena glue bedrock bedrock-runtime cognito-idp ses kms elasticache efs batch'.split(
    ' ',
  );

const SERVICOS = {
  sts: diz('quem é você'),
  s3: diz('arquivos'),
  s3api: diz('arquivos, comando a comando'),
  lambda: diz('funções'),
  dynamodb: diz('tabelas'),
  sqs: diz('filas'),
  sns: diz('avisos'),
  iam: diz('papéis e permissões'),
  logs: diz('diários'),
  ssm: diz('parâmetros'),
};

const desde = t => {
  const m = String(t).match(/^(\d+)([smhdw])$/);
  return m ? m[1] * { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 }[m[2]] : 6e5;
};

function configurar(c, a) {
  const j = ajustes(c);
  const [sub, k, v] = a;
  const nome = k?.replace(/^default\./, '');
  if (sub === 'list') {
    const l = (n, t, onde, tipo) =>
      `${n.padStart(10)} : ${(t ?? '<not set>').padEnd(24)} : ${(t ? tipo : 'None').padEnd(17)} : ${t ? onde : 'None'}`;
    const some = t => t && '*'.repeat(16) + t.slice(-4);
    const dv = j.daVar ? ['', 'env'] : [j.cr, 'shared-credentials-file'];
    return [
      `${'NAME'.padStart(10)} : ${'VALUE'.padEnd(24)} : ${'TYPE'.padEnd(17)} : LOCATION`,
      l('profile', undefined),
      l('access_key', some(j.chave), ...dv),
      l('secret_key', some(j.segredo), ...dv),
      l('region', j.regiao, j.cf, 'config-file'),
    ].join('\n');
  }
  if (sub === 'get') return { saida: j.x[nome] ?? '', cod: j.x[nome] ? 0 : 1 };
  if (sub === 'set' && v !== undefined) {
    const p = /^aws_(access|secret)/.test(nome) ? j.cr : j.cf;
    const t = c.ler(p) ?? '[default]\n';
    const re = new RegExp(`^${nome}\\s*=.*$`, 'm');
    S.criarPasta(c.s, S.pai(p));
    if (!c.root) c.s.donos[S.pai(p)] ??= c.s.usuario;
    const e = S.gravar(
      c.s,
      p,
      re.test(t)
        ? t.replace(re, () => `${nome} = ${v}`)
        : t.replace(/\n?$/, '\n') + `${nome} = ${v}\n`,
      c.root,
    );
    return e ? erro(`${p}: ${e}`) : '';
  }
  return erro(
    diz('aws configure: fora do simulador'),
    diz(
      'O programa de verdade pergunta a chave, a senha e a região. Com o emulador não precisa: ele cria esse arquivo sozinho. Aqui funcionam configure list, get e set.',
    ),
  );
}

function aws(a, c) {
  try {
    if (a[0] === '--version') {
      return `aws-cli/2.32.9 Python/3.13.9 Linux/${S.distro(c.s).kernel} exe/x86_64.${c.s.distro}`;
    }
    const { o, r } = globais(a);
    const [servico, sub, ...resto] = r;
    if (!servico)
      throw uso('the following arguments are required: command', diz('Exemplo: aws s3 ls'));
    if (servico === 'help' || (sub === 'help' && !SERVICOS[servico])) {
      return diz`aws <serviço> <operação> [opções]\n\nServiços neste simulador\n${Object.entries(
        SERVICOS,
      )
        .map(([k, t]) => `  ${k.padEnd(10)} ${t}`)
        .join('\n')}\n\naws <serviço> help mostra as operações.`;
    }
    if (servico === 'configure') return configurar(c, r.slice(1));
    if (!SERVICOS[servico]) {
      throw uso(
        `argument command: Found invalid choice '${servico}'`,
        OUTROS.includes(servico)
          ? diz`O ${servico} existe na AWS, mas não neste simulador. Aqui tem: ${Object.keys(SERVICOS).join(', ')}.`
          : diz`Confira o nome do serviço. Aqui tem: ${Object.keys(SERVICOS).join(', ')}.`,
      );
    }
    const srv = servico === 's3api' ? 's3' : servico;
    if (sub === 'help') {
      return servico === 's3'
        ? 'aws s3 mb | ls | cp | mv | rm | sync | rb'
        : diz`Operações de ${servico} neste simulador\n  ${[...ops(srv).map(kebab), ...(srv === 'logs' ? ['tail'] : srv === 'lambda' || srv === 'dynamodb' ? ['wait'] : [])].sort().join('\n  ')}`;
    }
    if (resto[0] === 'help') {
      const op = opDe(srv, sub);
      if (op && servico !== 's3') {
        const e = parametros(srv, op);
        return `aws ${servico} ${sub}\n${
          Object.keys(e)
            .map(k => `  --${kebab(k)}${e[k].obrigatorio ? diz('  (obrigatório)') : ''}`)
            .join('\n') || diz('  sem opções')
        }`;
      }
    }
    if (servico === 's3') return s3(c, r.slice(1), o);
    if (srv === 'logs' && sub === 'tail') return seguir(c, resto, o);
    if (sub === 'wait') {
      const n = opcoes(resto).l;
      const nome =
        resto[resto.findIndex(y => /^--(function|table)-name$/.test(y)) + 1] ??
        n['function-name'] ??
        n['table-name'];
      const x = conectar(c, srv, '', o);
      operar(
        x,
        srv,
        srv === 'lambda' ? 'GetFunctionConfiguration' : 'DescribeTable',
        srv === 'lambda' ? { FunctionName: nome } : { TableName: nome },
      );
      return '';
    }
    const op = opDe(srv, sub);
    if (!op) {
      throw uso(
        sub
          ? `argument operation: Found invalid choice '${sub}'`
          : 'the following arguments are required: operation',
        diz`Este simulador tem, em ${servico}: ${ops(srv).map(kebab).join(', ')}.`,
      );
    }
    const { p, soltos } = lerOpcoes(c, srv, op, resto, o);
    const arq = (op === 'Invoke' || op === 'GetObject') && soltos.shift();
    if (arq === undefined) {
      throw uso(
        'the following arguments are required: outfile',
        op === 'Invoke'
          ? diz(
              'No fim do comando vai o arquivo que recebe a resposta: resposta.json. Para ver direto na tela, use /dev/stdout.',
            )
          : diz('No fim do comando vai o nome do arquivo que recebe o conteúdo.'),
      );
    }
    if (soltos.length) {
      throw falha(
        'Uso',
        `${AJUDA}\naws: [ERROR]: Unknown options: ${soltos.join(', ')}`,
        diz('Sobrou uma palavra no comando. Valores com espaço precisam de aspas.'),
        252,
      );
    }
    const x = conectar(c, srv, op, o);
    let v;
    try {
      v = operar(x, srv, op, p);
    } catch (e) {
      if (!(e instanceof ErroAws)) throw e;
      if (e.codigo === 'ParamValidation') throw falha(e.codigo, e.message, e.dica, 252);
      throw falha(
        e.codigo,
        `An error occurred (${e.codigo}) when calling the ${op} operation${e.message ? ': ' + e.message : ''}`,
        e.dica,
        254,
      );
    }
    c.s.visto[`${srv}-${kebab(op)}`] = true;
    if (op === 'Invoke') x.pedida = p.FunctionName;
    if (arq) {
      const { Body, Payload, ...m } = v;
      const t = Body ?? Payload;
      if (arq === '/dev/stdout') {
        c.saida({ t });
      } else {
        const e = S.gravar(c.s, til(c, arq), t, c.root);
        if (e) throw falha(diz('Disco'), `[Errno 13] ${e}: '${arq}'`, undefined, 255);
      }
      v = m;
      if (v.FunctionError) {
        c.dica(
          diz`A função deu erro. O motivo está ${arq === '/dev/stdout' ? diz('acima') : diz('em ') + arq}, e o relato completo em: aws logs tail /aws/lambda/${p.FunctionName}`,
        );
      }
    }
    c.saida({ t: '', nl: false, ms: 180 });
    const t = mostrar(c, v, o);
    if (t) c.saida({ t });
    depois(c, x);
    return { saida: '', cod: 0 };
  } catch (e) {
    if (!(e instanceof ErroAws)) throw e;
    if (e.cod === undefined) {
      return erro(`An error occurred (${e.codigo}): ${e.message}`, e.dica, 254);
    }
    // a recusa da chave vem do serviço, então leva o nome da operação como os outros erros dele
    return erro(
      e.codigo === 'InvalidClientTokenId'
        ? `An error occurred (${e.codigo}) when calling the ${CamelDe(a.filter(y => y[0] !== '-')[1] ?? '')} operation: ${e.message}`
        : e.message,
      e.dica,
      e.cod,
    );
  }
}

function seguir(c, a, o) {
  const f = {};
  const r = [];
  for (let i = 0; i < a.length; i++) {
    if (/^--(since|format|filter-pattern)$/.test(a[i])) {
      f[a[i].slice(2)] = a[++i];
    } else if (a[i][0] === '-') {
      f[a[i].replace(/^-+/, '')] = true;
    } else {
      r.push(a[i]);
    }
  }
  if (!r[0]) {
    throw uso(
      'the following arguments are required: group_name',
      diz('Exemplo: aws logs tail /aws/lambda/minha-funcao'),
    );
  }
  const x = conectar(c, 'logs', '', o);
  const l = Object.hasOwn(x.e.diarios, r[0]) ? x.e.diarios[r[0]] : null;
  if (!l) {
    throw falha(
      'ResourceNotFoundException',
      'An error occurred (ResourceNotFoundException) when calling the FilterLogEvents operation: The specified log group does not exist.',
      diz`Diários que existem: ${Object.keys(x.e.diarios).join(', ') || diz('nenhum. O de uma função nasce quando ela roda pela primeira vez')}.`,
      254,
    );
  }
  const corte = Date.now() - desde(f.since ?? '10m');
  const curto = f.format === 'short';
  c.s.visto['logs-tail'] = true;
  return {
    saida: l
      .filter(y => y.em >= corte)
      .map(y => {
        const t = new Date(y.em).toISOString();
        return {
          t: `${cor(c, '32', curto ? t.slice(0, 19) : t.replace('Z', '000+00:00'))} ${curto ? '' : cor(c, '36', y.fluxo) + ' '}${y.msg}`,
        };
      }),
    dica: f.follow
      ? diz(
          'No programa de verdade, --follow fica esperando linhas novas até o Ctrl+C. Aqui, repita o comando.',
        )
      : undefined,
  };
}

/** O que o Tab oferece depois de aws e depois do serviço. */
export const completarAws = w =>
  w.length === 1
    ? [...Object.keys(SERVICOS), 'configure']
    : w[1] === 's3'
      ? ['mb', 'ls', 'cp', 'mv', 'rm', 'sync', 'rb']
      : SERVICOS[w[1]]
        ? ops(w[1] === 's3api' ? 's3' : w[1]).map(kebab)
        : [];

export const NUVEM = { aws, 'aws-emulator': programa, zip, unzip };
