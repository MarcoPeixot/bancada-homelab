// O Painel da trilha da AWS: desenha o que está na memória do emulador. O emulador de verdade não
// tem tela.
import { emulador } from '../aws/base.js';
import { diz } from '../idioma.js';
import { caminhos } from '../trilhas/aws.js';
import { h } from './navegador.js';

const TIPO = {
  balde: ['S3', '#3d8c40'],
  tabela: ['DynamoDB', '#3355c9'],
  fila: ['SQS', '#c2286b'],
  topico: ['SNS', '#c2286b'],
  funcao: ['Lambda', '#c75a00'],
  web: [diz('Endereço'), '#0d4a96'],
  parametro: ['SSM', '#0d4a96'],
};

const DESENHO = {
  balde:
    '<path d="M6 8h20l-3 17a2 2 0 0 1-2 1.6H11A2 2 0 0 1 9 25z"/><ellipse cx="16" cy="8" rx="10" ry="3"/>',
  tabela:
    '<ellipse cx="16" cy="8" rx="9" ry="3.4"/><path d="M7 8v16c0 1.9 4 3.4 9 3.4s9-1.5 9-3.4V8M7 16c0 1.9 4 3.4 9 3.4s9-1.5 9-3.4"/>',
  fila: '<path d="M5 9h6v14H5zM13 9h6v14h-6zM21 9h6v14h-6z"/>',
  topico: '<path d="M6 13v6h5l8 6V7l-8 6zM23 12c2 2 2 6 0 8"/>',
  funcao: '<path d="M9 6h4l10 20h-4M15 15 9 26"/>',
  web: '<circle cx="16" cy="16" r="10"/><path d="M6 16h20M16 6c-7 6-7 14 0 20M16 6c7 6 7 14 0 20"/>',
  parametro:
    '<path d="M5 11h22M5 21h22"/><circle cx="12" cy="11" r="3"/><circle cx="20" cy="21" r="3"/>',
};

const icone = t =>
  `<svg viewBox="0 0 32 32" aria-hidden="true" style="background:${TIPO[t][1]}">${DESENHO[t]}</svg>`;

const conta = (n, um, muitos, nenhum) => (n ? `${n} ${n > 1 ? muitos : um}` : nenhum);

const tamanho = t => {
  const n = new Blob([t]).size;
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`;
};

const valor = v => {
  const [t, x] = Object.entries(v)[0];
  return t === 'M'
    ? JSON.stringify(Object.fromEntries(Object.entries(x).map(([k, y]) => [k, valor(y)])))
    : t === 'L'
      ? `[${x.map(valor).join(', ')}]`
      : String(x);
};

const LINHAS = 8;

/** Redesenha tudo. Os botões com data-cmd põem o comando no terminal. */
export function desenharPainel(el, s) {
  const e = emulador(s);
  const topo = el.scrollTop;
  if (!e) {
    el.innerHTML = diz(
      '<div class="vazia"><h3>O emulador está desligado</h3><p>Ele guarda tudo na memória, então não há nada para mostrar. Ligue e crie um bucket, uma tabela ou uma função.</p><button class="liga" data-cmd="aws-emulator &amp;">Pôr aws-emulator &amp; no terminal</button></div>',
    );
    return;
  }
  const medida = {
    balde: n =>
      conta(
        Object.keys(e.baldes[n]?.objetos ?? {}).length,
        diz('arquivo'),
        diz('arquivos'),
        diz('nenhum arquivo'),
      ),
    tabela: n =>
      conta(
        Object.keys(e.tabelas[n]?.itens ?? {}).length,
        diz('item'),
        diz('itens'),
        diz('nenhum item'),
      ),
    fila: n =>
      conta(
        e.filas[n]?.msgs.length ?? 0,
        diz('mensagem'),
        diz('mensagens'),
        diz('nenhuma mensagem'),
      ),
    topico: n => conta(e.topicos[n]?.vezes ?? 0, diz('aviso'), diz('avisos'), diz('nenhum aviso')),
    web: () => diz('aberto a todos'),
    parametro: () => diz('valor guardado'),
  };
  const no = n =>
    `<div class="no">${icone(n.tipo)}<div><small>${TIPO[n.tipo][0]}</small><b>${h(n.nome)}</b><span>${h([medida[n.tipo]?.(n.nome), n.nota].filter(Boolean).join(', '))}</span></div></div>`;
  // vale a última execução
  const falhou = f => {
    const l = (e.diarios[`/aws/lambda/${f.FunctionName}`] ?? []).map(x => x.msg);
    return l
      .slice(l.findLastIndex(m => m.startsWith('START')))
      .some(m => /^\[ERROR\]|Task timed out/.test(m));
  };
  const naFuncao = f =>
    `<div class="no${falhou(f) ? ' falhou' : ''}">${icone('funcao')}<div><small>Lambda</small><b>${h(f.FunctionName)}</b><span>${f.vezes ? diz`rodou ${f.vezes === 1 ? diz('uma vez') : f.vezes + diz(' vezes')}${f.falhas ? diz`, ${f.falhas} com erro` : ''}` : diz('ainda não rodou')}</span></div></div>`;
  const lado = l => `<div class="lado">${l.map(no).join('')}</div>`;
  const seta = diz(
    '<svg class="seta" viewBox="0 0 40 16" aria-label="depois"><path d="M1 8h36M30 2l7 6-7 6"/></svg>',
  );
  const trilhos = caminhos(e)
    .map(
      l =>
        `<li>${[l.de.length && lado(l.de), l.funcao && `<div class="lado">${naFuncao(l.funcao)}</div>`, l.para.length && lado(l.para)].filter(Boolean).join(seta)}</li>`,
    )
    .join('');
  const cartao = (tipo, nome, corpo, cmd, rotulo) =>
    `<section class="cartao"><header>${icone(tipo)}<div><small>${TIPO[tipo][0]}</small><h5>${h(nome)}</h5></div></header>${corpo}<button data-cmd="${h(cmd)}">${rotulo}</button></section>`;
  const mais = (l, um) => (l.length > LINHAS ? diz`<p>e mais ${l.length - LINHAS} ${um}</p>` : '');
  const nada = t => `<p>${t}</p>`;
  const cartoes = [
    ...Object.entries(e.baldes).map(([n, b]) => {
      const l = Object.entries(b.objetos);
      return cartao(
        'balde',
        n,
        l.length
          ? `<table>${l
              .slice(0, LINHAS)
              .map(([k, o]) => `<tr><td>${h(k)}</td><td>${tamanho(o.t)}</td></tr>`)
              .join('')}</table>${mais(l, diz('arquivos'))}`
          : nada(diz('Vazio. Mande um arquivo com aws s3 cp.')),
        `aws s3 ls s3://${n} --recursive`,
        diz('Listar no terminal'),
      );
    }),
    ...Object.entries(e.tabelas).map(([n, t]) => {
      const l = Object.values(t.itens);
      const chaves = t.KeySchema.map(k => k.AttributeName);
      const col = [...new Set([...chaves, ...l.slice(0, LINHAS).flatMap(Object.keys)])].slice(0, 4);
      return cartao(
        'tabela',
        n,
        l.length
          ? `<table><tr>${col.map(c => `<th>${h(c)}</th>`).join('')}</tr>${l
              .slice(0, LINHAS)
              .map(
                i => `<tr>${col.map(c => `<td>${i[c] ? h(valor(i[c])) : ''}</td>`).join('')}</tr>`,
              )
              .join('')}</table>${mais(l, diz('itens'))}`
          : nada(diz`Vazia. A chave é ${h(chaves.join(diz(' e ')))}.`),
        `aws dynamodb scan --table-name ${n}`,
        diz('Ler no terminal'),
      );
    }),
    ...Object.entries(e.filas).map(([n, f]) =>
      cartao(
        'fila',
        n,
        f.msgs.length
          ? `<table>${f.msgs
              .slice(0, LINHAS)
              .map(m => `<tr><td><code>${h(m.corpo.slice(0, 160))}</code></td></tr>`)
              .join('')}</table>${mais(f.msgs, diz('mensagens'))}`
          : nada(diz('Nenhuma mensagem esperando.')),
        `aws sqs get-queue-attributes --queue-url https://127.0.0.1:9297/000000000000/${n} --attribute-names All`,
        diz('Ver a fila no terminal'),
      ),
    ),
    ...Object.values(e.funcoes).map(f => {
      const l = (e.diarios[`/aws/lambda/${f.FunctionName}`] ?? [])
        .map(x => x.msg)
        .filter(m => !/^(START|END|REPORT) /.test(m))
        .slice(-3);
      return cartao(
        'funcao',
        f.FunctionName,
        l.length
          ? `<pre>${h(l.join('\n').split('\n').slice(-10).join('\n'))}</pre>`
          : nada(f.vezes ? diz('Rodou sem escrever nada no diário.') : diz('Ainda não rodou.')),
        f.vezes
          ? `aws logs tail /aws/lambda/${f.FunctionName} --format short`
          : `aws lambda invoke --function-name ${f.FunctionName} saida.json`,
        f.vezes ? diz('Ler o diário no terminal') : diz('Rodar pelo terminal'),
      );
    }),
    ...Object.values(e.topicos).map(t =>
      cartao(
        'topico',
        t.nome,
        nada(
          conta(t.assinantes.length, diz('assinante'), diz('assinantes'), diz('nenhum assinante')),
        ),
        diz`aws sns publish --topic-arn arn:aws:sns:us-east-1:000000000000:${t.nome} --message "oi"`,
        diz('Publicar pelo terminal'),
      ),
    ),
    ...(Object.keys(e.parametros).length
      ? [
          cartao(
            'parametro',
            diz('Parâmetros'),
            `<table>${Object.keys(e.parametros)
              .slice(0, LINHAS)
              .map(n => `<tr><td>${h(n)}</td></tr>`)
              .join('')}</table>`,
            `aws ssm get-parameter --name ${Object.keys(e.parametros)[0]}`,
            diz('Ler no terminal'),
          ),
        ]
      : []),
  ].join('');
  el.innerHTML = diz`<div class="app"><div><h4>O que está no emulador</h4><p>Esta tela é do jogo. O AWS Emulator de verdade só tem o terminal.</p></div>${trilhos ? `<ol class="trilhos">${trilhos}</ol>` : ''}${cartoes ? `<div class="cartoes">${cartoes}</div>` : diz('<p>Ainda não há nada criado. Comece com um bucket.</p><button class="liga" data-cmd="aws s3 mb s3://meu-bucket">Pôr o comando no terminal</button>')}</div>`;
  el.scrollTop = topo;
}
