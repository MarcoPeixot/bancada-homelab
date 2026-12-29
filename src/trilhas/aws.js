// Trilha da AWS: objetivos, passos guiados e consertos. O terminal já abre pronto, sem montar
// máquina.
import { emulador, vazio } from '../aws/base.js';
import { VARIAVEIS } from '../aws/cli/emulador.js';
import { desvio } from '../aws/mensagens.js';
import { INGLES, diz } from '../idioma.js';
import * as S from '../linux/sistema.js';

// cmd: o que digitar. url: o que abrir no navegador. painel: abre o Painel. exemplo: texto pronto
// para colar no nano.
export const P = (titulo, texto, cmd, ok, extra) => ({ titulo, texto, cmd, ok: !!ok, ...extra });
const nuvem = s => emulador(s) ?? vazio();
const CASA = '/home/ana/';
const PC = 'b550m r5600g box d4-16 sata f450';
const ARN = 'arn:aws:';
const CONTA = '000000000000';
const PAPEL = `${ARN}iam::${CONTA}:role/funcoes`;
const mensagens = (e, f) => e.filas[f]?.msgs ?? [];
const itens = (e, t) => Object.values(e.tabelas[t]?.itens ?? {});
const rodou = (e, f) => e.funcoes[f]?.vezes ?? 0;

// ---- os arquivos que já vêm na pasta
const VENDAS =
  'produto,quantidade,preco\ncafe,2,12.50\npao,10,0.80\nbolo,1,38.00\ncafe,1,12.50\npao,6,0.80\n';

const PROCESSA = diz(`# Roda sozinho quando um arquivo chega ao bucket: soma as vendas por produto
import csv
from decimal import Decimal
from urllib.parse import unquote_plus
import boto3

s3 = boto3.client("s3")
tabela = boto3.resource("dynamodb").Table("totais")

def lambda_handler(event, context):
    for aviso in event["Records"]:
        balde = aviso["s3"]["bucket"]["name"]
        chave = unquote_plus(aviso["s3"]["object"]["key"])
        texto = s3.get_object(Bucket=balde, Key=chave)["Body"].read().decode("utf-8")

        totais = {}
        for venda in csv.DictReader(texto.splitlines()):
            valor = int(venda["quantidade"]) * Decimal(venda["preco"])
            totais[venda["produto"]] = totais.get(venda["produto"], 0) + valor

        for produto, valor in totais.items():
            tabela.update_item(
                Key={"produto": produto},
                UpdateExpression="ADD vendido :v",
                ExpressionAttributeValues={":v": valor},
            )
            print(f"{chave}: {produto} R$ {valor:.2f}")
    return {"arquivos": len(event["Records"])}
`);

const CONFIA = `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
`;

const avisoDe = (fim, funcao = 'processa') => `{
  "LambdaFunctionConfigurations": [{
    "LambdaFunctionArn": "${ARN}lambda:us-east-1:${CONTA}:function:${funcao}",
    "Events": ["s3:ObjectCreated:*"],
    "Filter": { "Key": { "FilterRules": [{ "Name": "suffix", "Value": "${fim}" }] } }
  }]
}
`;

const tabela = (nome, chave) =>
  `aws dynamodb create-table --table-name ${nome} --attribute-definitions AttributeName=${chave},AttributeType=S --key-schema AttributeName=${chave},KeyType=HASH --billing-mode PAY_PER_REQUEST`;

const criar = (nome, handler = `${nome}.lambda_handler`) =>
  `aws lambda create-function --function-name ${nome} --runtime python3.13 --role ${PAPEL} --handler ${handler} --zip-file fileb://${nome}.zip`;

const AVISAR =
  'aws s3api put-bucket-notification-configuration --bucket vendas --notification-configuration file://aviso.json';

const PERMITIR = `aws lambda add-permission --function-name processa --statement-id bucket --action lambda:InvokeFunction --principal s3.amazonaws.com --source-arn ${ARN}s3:::vendas`;

const MONTAR = diz`#!/bin/bash
# Monta o caminho inteiro: arquivo no S3 -> funcao Lambda -> tabela no DynamoDB
echo "1. bucket que recebe os arquivos"
${'aws s3 mb s3://vendas'}
echo "2. tabela que guarda os totais"
${tabela('totais', 'produto')} --query TableDescription.TableStatus --output text
echo "3. papel que a funcao usa"
aws iam create-role --role-name funcoes --assume-role-policy-document file://confia.json --query Role.Arn --output text
echo "4. funcao com o seu codigo"
zip processa.zip processa.py
${criar('processa')} --query State --output text
echo "5. aviso: chegou arquivo .csv, roda a funcao"
${PERMITIR} --query Statement --output text > /dev/null
${AVISAR}
echo "Pronto. Mande um arquivo: aws s3 cp vendas.csv s3://vendas/"
`;

const TESTE =
  diz(`# O mesmo codigo que falaria com a AWS de verdade. Quem decide o endereco e a configuracao.
import boto3

s3 = boto3.client("s3")
tabela = boto3.resource("dynamodb").Table("totais")

novas = "produto,quantidade,preco\\nsuco,4,9.00\\ncafe,3,12.50\\n"
s3.put_object(Bucket="vendas", Key="pelo-python.csv", Body=novas)

for item in sorted(tabela.scan()["Items"], key=lambda i: i["vendido"], reverse=True):
    print(f"{item['produto']:8} R$ {item['vendido']:>8.2f}")
`);

// Estes dois arquivos são comparados depois. Ficam nos dois idiomas porque a pessoa pode trocar no
// meio da aula, com o arquivo já criado.
const SITES = [
  [
    'Uma pagina sem servidor: a funcao so roda quando alguem abre o endereco',
    'Padaria da Vila',
    'Você é a visita número',
  ],
  [
    'A serverless page: the function only runs when someone opens the address',
    'Village Bakery',
    'You are visit number',
  ],
].map(
  ([nota, titulo, visita]) => `# ${nota}
import boto3

tabela = boto3.resource("dynamodb").Table("visitas")

def lambda_handler(event, context):
    r = tabela.update_item(
        Key={"pagina": "inicio"},
        UpdateExpression="ADD acessos :um",
        ExpressionAttributeValues={":um": 1},
        ReturnValues="ALL_NEW",
    )
    acessos = r["Attributes"]["acessos"]
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "text/html; charset=utf-8"},
        "body": f"<h1>${titulo}</h1><p>${visita} {acessos}.</p>",
    }
`,
);
const SITE = SITES[INGLES ? 1 : 0];

const SITE_NOVO = SITE.replace(
  '    acessos = r',
  diz(
    '    nome = event.get("queryStringParameters", {}).get("nome", "visitante")\n    acessos = r',
  ),
).replace(diz('<p>Você é'), diz('<p>Oi, {nome}! Você é'));

const LISTA_PEDIDOS = [
  ['Recebe os pedidos da fila e grava na tabela', 'gravado'],
  ['Takes orders from the queue and saves them to the table', 'saved'],
].map(
  ([nota, gravado]) => `# ${nota}
import json
from decimal import Decimal
import boto3

tabela = boto3.resource("dynamodb").Table("pedidos")

def lambda_handler(event, context):
    for mensagem in event["Records"]:
        pedido = json.loads(mensagem["body"], parse_float=Decimal)
        valor = pedido["preco"] * pedido["quantidade"]
        tabela.put_item(Item={"id": pedido["id"], "produto": pedido["produto"], "valor": valor})
        print("${gravado}:", pedido["id"], pedido["produto"], valor)
`,
);
const PEDIDOS = LISTA_PEDIDOS[INGLES ? 1 : 0];

const PEDIDOS_NOVO = PEDIDOS.replace('pedido["quantidade"]', 'pedido.get("quantidade", 1)');

const filaCom = mortas =>
  JSON.stringify(
    {
      RedrivePolicy: JSON.stringify({
        deadLetterTargetArn: `${ARN}sqs:us-east-1:${CONTA}:${mortas}`,
        maxReceiveCount: '3',
      }),
    },
    null,
    2,
  ) + '\n';

const pegarFila =
  'FILA=$(aws sqs get-queue-url --queue-name pedidos --query QueueUrl --output text)';

const mandar = p => `aws sqs send-message --queue-url $FILA --message-body '${JSON.stringify(p)}'`;

const refazer = f =>
  `zip ${f}.zip ${f}.py && aws lambda update-function-code --function-name ${f} --zip-file fileb://${f}.zip --query LastUpdateStatus`;

/**
 * A máquina da pessoa, com os programas da AWS e os arquivos da aula. vazia: a aula ensina a
 * instalar.
 */
function preparar(s, arquivos = {}, vazia) {
  s.local = true; // o navegador do jogo está nesta mesma máquina, então localhost abre
  if (vazia) return;
  s.apt = true;
  for (const k of ['aws-cli', 'aws-emulator', 'boto3', 'zip', 'unzip']) {
    if (!S.tem(s, k)) S.instalarPacote(s, k);
  }
  s.arquivos[CASA + '.bashrc'] =
    (s.arquivos[CASA + '.bashrc'] ?? '') +
    diz`\n# aponta o comando aws e o boto3 para o emulador desta maquina\n${VARIAVEIS.join('\n')}\n`;
  for (const [n, t] of Object.entries(arquivos)) s.arquivos[CASA + n] = t;
}

const LIGAR = 'aws-emulator &';

const aula = (arquivos, antes = []) => ({
  pecas: PC,
  host: 'notebook',
  aws: true,
  preparar: s => preparar(s, arquivos),
  antes: [LIGAR, ...antes],
});

export const MISSOES_AWS = [
  {
    id: 'aws0',
    nivel: diz('Tudo pronto'),
    nome: diz('Teste rápido'),
    resumo: diz(
      'Um comando monta um sistema inteiro: o arquivo chega, uma função processa e o resultado vai para uma tabela.',
    ),
    ...aula({
      'montar.sh': MONTAR,
      'processa.py': PROCESSA,
      'vendas.csv': VENDAS,
      'confia.json': CONFIA,
      'aviso.json': avisoDe('.csv'),
      'teste.py': TESTE,
    }),
  },
  {
    id: 'aws1',
    nivel: diz('Fácil'),
    nome: diz('Do zero ao primeiro arquivo'),
    resumo: diz(
      'Instale o emulador da AWS como na vida real, aponte o terminal para ele e guarde um arquivo no S3.',
    ),
    ...aula(),
    preparar: s => preparar(s, {}, true),
    antes: [],
  },
  {
    id: 'aws2',
    nivel: diz('Médio'),
    nome: diz('Processar arquivos sozinho'),
    resumo: diz(
      'Construa, peça por peça, o sistema do teste rápido: S3, uma função Lambda em Python e o DynamoDB.',
    ),
    ...aula({
      'processa.py': PROCESSA,
      'vendas.csv': VENDAS,
      'confia.json': CONFIA,
      'aviso.json': avisoDe('.csv'),
    }),
  },
  {
    id: 'aws3',
    nivel: diz('Médio'),
    nome: diz('Página sem servidor'),
    resumo: diz(
      'Uma função que responde no navegador e conta as visitas. Sem nginx e sem máquina ligada à espera.',
    ),
    ...aula({ 'site.py': SITE, 'confia.json': CONFIA }),
  },
  {
    id: 'aws4',
    nivel: diz('Difícil'),
    nome: diz('Loja com fila de pedidos'),
    resumo: diz(
      'Os pedidos entram em uma fila e uma função grava cada um. Quando um vem errado, nada se perde.',
    ),
    ...aula({
      'pedidos.py': PEDIDOS,
      'confia.json': CONFIA,
      'fila.json': filaCom('pedidos-falhos'),
    }),
  },
].map(m => ({ trilha: 'aws', ...m }));

const verPainel = (v, texto) => P(diz('Ver no Painel'), texto, null, v.painel, { painel: true });

const papel = e =>
  P(
    diz('Criar o papel da função'),
    diz(
      'Na AWS, todo programa age em nome de um papel, que diz o que ele pode fazer. O confia.json deixa a Lambda usar este. O emulador não testa permissão: na conta de verdade, falta dar acesso ao que a função usa.',
    ),
    'aws iam create-role --role-name funcoes --assume-role-policy-document file://confia.json',
    Object.keys(e.papeis).length,
  );

const PASSOS = {
  aws0: (s, e, v) => [
    P(
      diz('Montar tudo de uma vez'),
      diz(
        'O montar.sh roda os comandos da AWS em sequência. Leia com cat montar.sh se quiser ver cada um.',
      ),
      'bash montar.sh',
      e.funcoes.processa && e.baldes.vendas?.avisos,
    ),
    P(
      diz('Mandar um arquivo'),
      diz(
        'É uma planilha de vendas. Só de chegar ao bucket, ela dispara a função, que soma tudo em Python.',
      ),
      'aws s3 cp vendas.csv s3://vendas/',
      Object.keys(e.baldes.vendas?.objetos ?? {}).length,
    ),
    verPainel(
      v,
      diz('O caminho aparece desenhado: bucket, função e tabela, com o que cada um guarda agora.'),
    ),
    P(
      diz('Conferir o resultado'),
      diz('O total vendido por produto, já somado. O scan lê a tabela inteira.'),
      'aws dynamodb scan --table-name totais',
      v['dynamodb-scan'],
    ),
    P(
      diz('Ler o diário da função'),
      diz(
        'Tudo o que a função escreve com print vai para o CloudWatch Logs. É aqui que se descobre um erro.',
      ),
      'aws logs tail /aws/lambda/processa --format short',
      v['logs-tail'],
    ),
    P(
      diz('Testar pelo seu programa'),
      diz(
        'O boto3 é a biblioteca da AWS para Python. O teste.py manda mais vendas e lê os totais. Mude o que quiser com nano teste.py e rode de novo.',
      ),
      'python3 teste.py',
      v.boto,
    ),
  ],
  aws1: (s, e, v) => [
    P(
      diz('Atualizar a lista de programas'),
      diz('O apt é a loja do Ubuntu. O sudo na frente pede permissão de administrador.'),
      'sudo apt update',
      s.apt,
    ),
    P(
      diz('Instalar o comando aws'),
      diz('É a AWS CLI, o programa oficial para falar com a AWS pelo terminal.'),
      'sudo snap install aws-cli --classic',
      S.tem(s, 'aws-cli'),
    ),
    P(
      diz('Baixar o emulador'),
      diz(
        'O AWS Emulator é da própria AWS, gratuito e não pede conta. Ele não está na loja do Ubuntu, então o pacote vem do site.',
      ),
      'curl -fsSLo aws-emulator.deb https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_amd64.deb',
      S.existe(s, CASA + 'aws-emulator.deb') || S.tem(s, 'aws-emulator'),
    ),
    P(
      diz('Instalar o emulador'),
      diz('O ./ diz que é um arquivo desta pasta, e não um programa da loja.'),
      'sudo apt-get install -y ./aws-emulator.deb',
      S.tem(s, 'aws-emulator'),
    ),
    P(
      diz('Ligar o emulador'),
      diz('O & deixa o programa rodando no fundo e devolve o terminal para você.'),
      LIGAR,
      emulador(s),
    ),
    P(
      diz('Apontar para ele'),
      diz(
        'Sem isto, o comando aws procuraria a AWS de verdade. Esta linha diz onde está a configuração do emulador.',
      ),
      VARIAVEIS[0],
      s.vars.AWS_CONFIG_FILE,
    ),
    P(
      diz('Usar as chaves dele'),
      diz(
        'O emulador cria chaves próprias, que só valem aqui. Nenhuma chave sua entra nesta história.',
      ),
      VARIAVEIS[1],
      s.vars.AWS_SHARED_CREDENTIALS_FILE,
    ),
    P(
      diz('Conferir quem é você'),
      diz(
        'A conta 000000000000 é a do emulador. Se aparecer outra, você está falando com a AWS de verdade.',
      ),
      'aws sts get-caller-identity',
      v['sts-get-caller-identity'],
    ),
    P(
      diz('Criar um bucket'),
      diz('O S3 guarda arquivos em buckets. O nome só leva letras minúsculas, números e hífen.'),
      'aws s3 mb s3://fotos-da-ana',
      Object.keys(e.baldes).length,
    ),
    P(
      diz('Mandar um arquivo'),
      diz('O && roda o segundo comando só se o primeiro deu certo.'),
      diz('echo "meu primeiro arquivo" > oi.txt && aws s3 cp oi.txt s3://fotos-da-ana/'),
      Object.values(e.baldes).some(b => Object.keys(b.objetos).length),
    ),
    P(
      diz('Listar o que está lá'),
      diz('Compare com o ls comum: a ideia é a mesma, só muda o lugar.'),
      'aws s3 ls s3://fotos-da-ana',
      v['s3-ls'],
    ),
    verPainel(v, diz('Veja o bucket com o arquivo dentro.')),
  ],
  aws2: (s, e, v) => [
    P(
      diz('Ler o código'),
      diz('Esta função recebe o aviso de que um arquivo chegou, abre o arquivo e soma as vendas.'),
      'cat processa.py',
      s.historico.some(l => /processa\.py/.test(l)),
    ),
    P(
      diz('Empacotar'),
      diz('A Lambda recebe o código dentro de um .zip.'),
      'zip processa.zip processa.py',
      S.existe(s, CASA + 'processa.zip') || e.funcoes.processa,
    ),
    P(
      diz('Criar o bucket'),
      diz('É a porta de entrada: tudo começa quando um arquivo chega aqui.'),
      'aws s3 mb s3://vendas',
      e.baldes.vendas,
    ),
    P(
      diz('Criar a tabela'),
      diz(
        'No DynamoDB você só declara a chave, que aqui é o produto. Os outros campos aparecem conforme são gravados.',
      ),
      tabela('totais', 'produto'),
      e.tabelas.totais,
    ),
    papel(e),
    P(
      diz('Criar a função'),
      diz('O handler processa.lambda_handler quer dizer: arquivo processa, função lambda_handler.'),
      criar('processa'),
      e.funcoes.processa,
    ),
    P(
      diz('Deixar o S3 chamar a função'),
      diz(
        'Na AWS, um serviço só chama o outro com permissão. Esta vale apenas para o bucket vendas.',
      ),
      PERMITIR,
      v['lambda-add-permission'],
    ),
    P(
      diz('Ligar o bucket à função'),
      diz('O aviso.json diz: quando chegar um arquivo terminado em .csv, rode a função processa.'),
      AVISAR,
      e.baldes.vendas?.avisos,
    ),
    P(
      diz('Mandar o arquivo'),
      diz('Agora é só copiar. O resto acontece sozinho.'),
      'aws s3 cp vendas.csv s3://vendas/',
      rodou(e, 'processa'),
    ),
    P(
      diz('Conferir o resultado'),
      diz('O total de cada produto, somado pela função.'),
      'aws dynamodb scan --table-name totais',
      v['dynamodb-scan'],
    ),
    P(
      diz('Mandar vários de uma vez'),
      diz('O for repete o comando. Cada arquivo dispara uma execução, e a tabela vai somando.'),
      'for d in 01 02 03; do aws s3 cp vendas.csv s3://vendas/dia-$d.csv; done',
      rodou(e, 'processa') > 3,
    ),
    P(
      diz('Ler o diário'),
      diz(
        'Uma linha por produto de cada arquivo, e o tempo que cada execução levou. É por esse tempo que a AWS cobra.',
      ),
      'aws logs tail /aws/lambda/processa --format short',
      v['logs-tail'],
    ),
    verPainel(v, diz('O sistema que você montou, desenhado.')),
  ],
  aws3(s, e, v) {
    const f = e.funcoes.site;
    const porta = f?.url?.porta ?? 9301;
    return [
      P(
        diz('Criar a tabela das visitas'),
        diz(
          'A função não guarda nada entre uma visita e outra. O contador precisa morar fora dela.',
        ),
        tabela('visitas', 'pagina'),
        e.tabelas.visitas,
      ),
      papel(e),
      P(
        diz('Criar a função'),
        diz('Empacota o site.py e cria a função em uma linha só.'),
        `zip site.zip site.py && ${criar('site')}`,
        f,
      ),
      P(
        diz('Dar um endereço a ela'),
        diz(
          'Com auth-type NONE, qualquer pessoa pode abrir. Na AWS de verdade o endereço termina em on.aws, e ainda é preciso liberar o acesso público. O endereço daqui é do jogo.',
        ),
        'aws lambda create-function-url-config --function-name site --auth-type NONE',
        f?.url,
      ),
      P(
        diz('Abrir no navegador'),
        diz(
          'Cada visita liga a função, soma um no contador e devolve a página. Abra mais de uma vez.',
        ),
        null,
        v.site,
        { url: `http://127.0.0.1:${porta}/` },
      ),
      P(
        diz('Mudar a página'),
        diz(
          'Faça a função cumprimentar quem visita pelo nome. Escreva a sua mudança ou use o exemplo.',
        ),
        'nano site.py',
        !SITES.includes(s.arquivos[CASA + 'site.py']),
        { exemplo: SITE_NOVO },
      ),
      P(
        diz('Mandar o código novo'),
        diz('A função na nuvem continua com o código antigo até você enviar outro pacote.'),
        refazer('site'),
        f && !SITES.includes(f.arquivos['site.py']),
      ),
      P(
        diz('Visitar com um nome'),
        diz('O que vem depois do ? chega para a função em queryStringParameters.'),
        `curl "http://127.0.0.1:${porta}/?nome=Bia"`,
        s.historico.some(l => /\?nome=/.test(l)),
      ),
      verPainel(v, diz('O endereço, a função e a tabela com o contador.')),
    ];
  },
  aws4: (s, e, v) => [
    P(
      diz('Criar a tabela'),
      diz('Cada pedido vira um item, e o id é a chave.'),
      tabela('pedidos', 'id'),
      e.tabelas.pedidos,
    ),
    P(
      diz('Criar a fila dos que falharam'),
      diz(
        'Ela vem primeiro porque a fila principal precisa saber para onde mandar o que deu errado.',
      ),
      'aws sqs create-queue --queue-name pedidos-falhos',
      e.filas['pedidos-falhos'],
    ),
    P(
      diz('Criar a fila de pedidos'),
      diz(
        'O fila.json diz: depois de 3 tentativas com erro, a mensagem vai para a pedidos-falhos.',
      ),
      'aws sqs create-queue --queue-name pedidos --attributes file://fila.json',
      e.filas.pedidos,
    ),
    papel(e),
    P(
      diz('Criar a função'),
      diz('Ela lê o pedido, calcula o valor e grava na tabela.'),
      `zip pedidos.zip pedidos.py && ${criar('pedidos')}`,
      e.funcoes.pedidos,
    ),
    P(
      diz('Ligar a fila à função'),
      diz('A partir daqui, a Lambda busca as mensagens sozinha.'),
      `aws lambda create-event-source-mapping --function-name pedidos --event-source-arn ${ARN}sqs:us-east-1:${CONTA}:pedidos --batch-size 1`,
      e.gatilhos.length,
    ),
    P(
      diz('Guardar o endereço da fila'),
      diz('O $( ) roda um comando e devolve a resposta. Aqui, ela fica na variável FILA.'),
      pegarFila,
      s.vars.FILA,
    ),
    P(
      diz('Fazer um pedido'),
      diz('Quem compra não espera a gravação: o pedido entra na fila e a loja já responde.'),
      mandar({ id: '1', produto: 'bolo', preco: 38, quantidade: 2 }),
      itens(e, 'pedidos').length,
    ),
    P(
      diz('Fazer um pedido com defeito'),
      diz('Este veio sem a quantidade. Veja o que acontece.'),
      mandar({ id: '2', produto: 'cafe', preco: 12.5 }),
      mensagens(e, 'pedidos-falhos').length || itens(e, 'pedidos').length > 1,
    ),
    verPainel(
      v,
      diz('O pedido com defeito não sumiu: está parado na pedidos-falhos, esperando você.'),
    ),
    P(
      diz('Descobrir o motivo'),
      diz('Procure a linha ERROR. A função tentou 3 vezes, e deu o mesmo erro nas 3.'),
      'aws logs tail /aws/lambda/pedidos --format short',
      v['logs-tail'],
    ),
    P(
      diz('Corrigir o código'),
      diz('Sem quantidade, conte como 1. Escreva a correção ou use o exemplo.'),
      'nano pedidos.py',
      !LISTA_PEDIDOS.includes(s.arquivos[CASA + 'pedidos.py']),
      { exemplo: PEDIDOS_NOVO },
    ),
    P(
      diz('Mandar o código novo'),
      diz('O && só envia se o pacote foi criado.'),
      refazer('pedidos'),
      e.funcoes.pedidos && !LISTA_PEDIDOS.includes(e.funcoes.pedidos.arquivos['pedidos.py']),
    ),
    P(
      diz('Devolver o pedido para a fila'),
      diz('As mensagens da fila de falhas voltam para a de origem e são processadas de novo.'),
      `aws sqs start-message-move-task --source-arn ${ARN}sqs:us-east-1:${CONTA}:pedidos-falhos`,
      itens(e, 'pedidos').length > 1,
    ),
    P(
      diz('Conferir'),
      diz('Os dois pedidos gravados, sem pedir nada de novo a quem comprou.'),
      'aws dynamodb scan --table-name pedidos',
      v['dynamodb-scan'],
    ),
  ],
};

export function passosAws(s, missao) {
  const parou = missao.id !== 'aws1' && !emulador(s);
  return [
    ...(parou
      ? [
          P(
            diz('Ligar o emulador'),
            diz(
              'Ele parou, e o que você tinha criado sumiu junto: tudo mora na memória dele. Seus arquivos continuam na pasta.',
            ),
            LIGAR,
            false,
          ),
        ]
      : []),
    ...PASSOS[missao.id](s, nuvem(s), s.visto),
  ];
}

// ---- consertos
const PAPEL_JA =
  'aws iam create-role --role-name funcoes --assume-role-policy-document file://confia.json';

const HORARIO = diz(`import json

HORARIO = {"seg a sex": "7h às 19h", "sab": "8h às 14h", "dom": "fechado"}

def lambda_handler(event, context):
    linhas = "".join(f"<li>{dia}: {hora}</li>" for dia, hora in HORARIO.items())
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "text/html; charset=utf-8"},
        "body": f"<h1>Horário da padaria</h1><ul>{linhas}</ul>",
    }
`);

const RUINS = [
  { id: '101', produto: 'bolo', preco: 38, quantidade: 1 },
  { id: '102', produto: 'cafe', preco: '12,50', quantidade: 2 },
  { id: '103', produto: 'pao', preco: 0.8, quantidade: 10 },
  { id: '104', produto: 'torta', preco: '45,00', quantidade: 1 },
];

const COBRA = PEDIDOS.replace('pedido["preco"] *', 'Decimal(pedido["preco"]) *');

export const CONSERTOS_AWS = [
  {
    id: 'a-handler',
    nome: diz('A função que ninguém acha'),
    nivel: diz('Fácil'),
    resumo: diz(
      'O endereço do horário da padaria responde "Internal Server Error". Ontem alguém recriou a função.',
    ),
    ...aula({ 'horario.py': HORARIO, 'confia.json': CONFIA }, [
      PAPEL_JA,
      'zip horario.zip horario.py',
      criar('horario', 'horario.handler'),
      'aws lambda create-function-url-config --function-name horario --auth-type NONE',
    ]),
    ok: s =>
      /7h às 19h|7 am to 7 pm/.test(
        S.acessar(s, `http://127.0.0.1:${nuvem(s).funcoes.horario?.url?.porta ?? 0}/`).html ?? '',
      ),
    pistas: [
      diz('Repita o que o visitante vê: `curl http://127.0.0.1:9301/`'),
      diz('O motivo está no diário da função: `aws logs tail /aws/lambda/horario --format short`'),
      diz(
        'A Lambda procura o nome que está no handler. Compare os dois: `aws lambda get-function-configuration --function-name horario --query Handler` e `cat horario.py`',
      ),
      diz(
        'O handler é arquivo.função. Corrija: `aws lambda update-function-configuration --function-name horario --handler horario.lambda_handler`',
      ),
    ],
    receita: [
      'aws lambda update-function-configuration --function-name horario --handler horario.lambda_handler',
    ],
    licao: diz(
      'O código estava certo o tempo todo. Quando a Lambda diz que o handler não existe, confira a configuração antes de mexer no programa.',
    ),
  },
  {
    id: 'a-aviso',
    nome: diz('O arquivo chega e nada acontece'),
    nivel: diz('Médio'),
    resumo: diz(
      'As vendas de hoje estão no bucket, mas a tabela de totais continua vazia. Não aparece erro em lugar nenhum.',
    ),
    ...aula(
      {
        'processa.py': PROCESSA,
        'vendas.csv': VENDAS,
        'confia.json': CONFIA,
        'aviso.json': avisoDe('.CSV'),
      },
      [
        'aws s3 mb s3://vendas',
        tabela('totais', 'produto'),
        PAPEL_JA,
        'zip processa.zip processa.py',
        criar('processa'),
        PERMITIR,
        AVISAR,
        'aws s3 cp vendas.csv s3://vendas/',
      ],
    ),
    ok: s => itens(nuvem(s), 'totais').length > 0,
    pistas: [
      diz(
        'O arquivo chegou? `aws s3 ls s3://vendas`. E a função rodou alguma vez? `aws logs tail /aws/lambda/processa --format short`',
      ),
      diz(
        'Se a função nunca rodou, o problema está antes dela, no aviso do bucket: `aws s3api get-bucket-notification-configuration --bucket vendas`',
      ),
      diz(
        'Olhe o filtro. Para o S3, .CSV e .csv são coisas diferentes. Corrija com `nano aviso.json`',
      ),
      diz(
        'Aplique: `aws s3api put-bucket-notification-configuration --bucket vendas --notification-configuration file://aviso.json`. O S3 não avisa de novo sobre o que já tinha chegado, então mande o arquivo outra vez: `aws s3 cp vendas.csv s3://vendas/`',
      ),
    ],
    receita: ["sed -i 's/\\.CSV/.csv/' aviso.json", AVISAR, 'aws s3 cp vendas.csv s3://vendas/'],
    licao: diz(
      'Sem erro e sem diário quer dizer que a função nem foi chamada. Nesse caso, investigue quem deveria chamar.',
    ),
  },
  {
    id: 'a-fila',
    nome: diz('Pedidos que não chegam'),
    nivel: diz('Difícil'),
    resumo: diz(
      'De quatro pedidos da manhã, só dois foram gravados. Quem comprou recebeu a confirmação de todos.',
    ),
    ...aula(
      { 'pedidos.py': COBRA, 'confia.json': CONFIA, 'fila.json': filaCom('pedidos-falhos') },
      [
        tabela('pedidos', 'id'),
        'aws sqs create-queue --queue-name pedidos-falhos',
        'aws sqs create-queue --queue-name pedidos --attributes file://fila.json',
        PAPEL_JA,
        'zip pedidos.zip pedidos.py',
        criar('pedidos'),
        `aws lambda create-event-source-mapping --function-name pedidos --event-source-arn ${ARN}sqs:us-east-1:${CONTA}:pedidos --batch-size 1`,
        pegarFila,
        ...RUINS.map(mandar),
      ],
    ),
    ok: s => {
      const e = nuvem(s);
      return (
        RUINS.every(p => itens(e, 'pedidos').some(i => i.id?.S === p.id)) &&
        !mensagens(e, 'pedidos').length &&
        !mensagens(e, 'pedidos-falhos').length
      );
    },
    pistas: [
      diz(
        'Os pedidos se perderam ou estão parados em algum lugar? Abra o Painel, ou veja as filas: `aws sqs list-queues`',
      ),
      diz(
        'Leia o motivo no diário: `aws logs tail /aws/lambda/pedidos --format short`. E compare com uma mensagem que falhou: `aws sqs receive-message --queue-url https://127.0.0.1:9297/000000000000/pedidos-falhos`',
      ),
      diz(
        'O preço veio como "12,50", com vírgula, e o Decimal só entende ponto. Em `nano pedidos.py`, troque pedido["preco"] por str(pedido["preco"]).replace(",", ".")',
      ),
      diz(
        'Mande o código: `zip pedidos.zip pedidos.py` e `aws lambda update-function-code --function-name pedidos --zip-file fileb://pedidos.zip`. Depois devolva os pedidos para a fila: `aws sqs start-message-move-task --source-arn arn:aws:sqs:us-east-1:000000000000:pedidos-falhos`',
      ),
    ],
    receita: [
      `sed -i 's/Decimal(pedido\\["preco"\\])/Decimal(str(pedido["preco"]).replace(",", "."))/' pedidos.py`,
      'zip pedidos.zip pedidos.py',
      'aws lambda update-function-code --function-name pedidos --zip-file fileb://pedidos.zip',
      `aws sqs start-message-move-task --source-arn ${ARN}sqs:us-east-1:${CONTA}:pedidos-falhos`,
    ],
    licao: diz(
      'A fila de falhas segurou os pedidos até a correção. Sem ela, as mensagens tentariam de novo por dias e depois sumiriam.',
    ),
  },
];

/** Quem dispara quem: [{ de: [nó], funcao, para: [nó] }], para o Painel desenhar. */
export function caminhos(e) {
  const no = (tipo, nome, nota) => ({ tipo, nome, nota });
  const nomeDe = a => a.split(':')[6];
  const linhas = Object.values(e.funcoes).map(f => ({
    de: [
      ...Object.entries(e.baldes).flatMap(([b, x]) =>
        (x.avisos?.LambdaFunctionConfigurations ?? [])
          .filter(r => nomeDe(r.LambdaFunctionArn) === f.FunctionName)
          .map(r =>
            no(
              'balde',
              b,
              (r.Filter?.Key?.FilterRules ?? [])
                .map(
                  q =>
                    diz`só ${q.Name.toLowerCase() === 'prefix' ? diz('começo') : diz('final')} ${q.Value}`,
                )
                .join(', '),
            ),
          ),
      ),
      ...e.gatilhos
        .filter(g => g.funcao === f.FunctionName)
        .map(g => no('fila', g.fila, g.ligado ? '' : diz('desligado'))),
      ...Object.values(e.topicos)
        .filter(t =>
          t.assinantes.some(i => i.Protocol === 'lambda' && nomeDe(i.Endpoint) === f.FunctionName),
        )
        .map(t => no('topico', t.nome)),
      ...(f.url ? [no('web', `127.0.0.1:${f.url.porta}`)] : []),
    ],
    funcao: f,
    para: (f.usa ?? []).map(u => {
      const [tipo, ...n] = u.split(':');
      return no(tipo, n.join(':'));
    }),
  }));
  for (const l of linhas) {
    // ler de quem disparou não é um destino
    l.para = l.para.filter(p => !l.de.some(d => d.tipo === p.tipo && d.nome === p.nome));
  }
  const filas = Object.values(e.filas)
    .filter(desvio)
    .map(f => ({
      de: [no('fila', f.nome, diz`depois de ${desvio(f).max} falhas`)],
      para: [no('fila', desvio(f).nome)],
    }));
  const avisos = Object.values(e.topicos).flatMap(t =>
    t.assinantes
      .filter(i => i.Protocol === 'sqs')
      .map(i => ({ de: [no('topico', t.nome)], para: [no('fila', i.Endpoint.split(':').at(-1))] })),
  );
  return [...linhas, ...filas, ...avisos];
}
