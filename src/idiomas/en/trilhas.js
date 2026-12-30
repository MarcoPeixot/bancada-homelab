// Inglês de src/trilhas/. À esquerda, o português como está no código.
export default {
  [`# Roda sozinho quando um arquivo chega ao bucket: soma as vendas por produto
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
`]: `# Runs by itself when a file lands in the bucket: adds up sales by product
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
`,
  [`#!/bin/bash
# Monta o caminho inteiro: arquivo no S3 -> funcao Lambda -> tabela no DynamoDB
echo "1. bucket que recebe os arquivos"
{0}
echo "2. tabela que guarda os totais"
{1} --query TableDescription.TableStatus --output text
echo "3. papel que a funcao usa"
aws iam create-role --role-name funcoes --assume-role-policy-document file://confia.json --query Role.Arn --output text
echo "4. funcao com o seu codigo"
zip processa.zip processa.py
{2} --query State --output text
echo "5. aviso: chegou arquivo .csv, roda a funcao"
{3} --query Statement --output text > /dev/null
{4}
echo "Pronto. Mande um arquivo: aws s3 cp vendas.csv s3://vendas/"
`]: `#!/bin/bash
# Builds the whole path: file in S3 -> Lambda function -> table in DynamoDB
echo "1. bucket that receives the files"
{0}
echo "2. table that keeps the totals"
{1} --query TableDescription.TableStatus --output text
echo "3. role the function uses"
aws iam create-role --role-name funcoes --assume-role-policy-document file://confia.json --query Role.Arn --output text
echo "4. function with your code"
zip processa.zip processa.py
{2} --query State --output text
echo "5. notification: a .csv file arrives, the function runs"
{3} --query Statement --output text > /dev/null
{4}
echo "Done. Send a file: aws s3 cp vendas.csv s3://vendas/"
`,
  [`# O mesmo codigo que falaria com a AWS de verdade. Quem decide o endereco e a configuracao.
import boto3

s3 = boto3.client("s3")
tabela = boto3.resource("dynamodb").Table("totais")

novas = "produto,quantidade,preco\\nsuco,4,9.00\\ncafe,3,12.50\\n"
s3.put_object(Bucket="vendas", Key="pelo-python.csv", Body=novas)

for item in sorted(tabela.scan()["Items"], key=lambda i: i["vendido"], reverse=True):
    print(f"{item['produto']:8} R$ {item['vendido']:>8.2f}")
`]: `# The same code that would talk to the real AWS. The configuration decides the address.
import boto3

s3 = boto3.client("s3")
tabela = boto3.resource("dynamodb").Table("totais")

novas = "produto,quantidade,preco\\nsuco,4,9.00\\ncafe,3,12.50\\n"
s3.put_object(Bucket="vendas", Key="pelo-python.csv", Body=novas)

for item in sorted(tabela.scan()["Items"], key=lambda i: i["vendido"], reverse=True):
    print(f"{item['produto']:8} R$ {item['vendido']:>8.2f}")
`,
  '    nome = event.get("queryStringParameters", {}).get("nome", "visitante")\n    acessos = r':
    '    nome = event.get("queryStringParameters", {}).get("nome", "visitor")\n    acessos = r',
  '<p>Você é': '<p>You are',
  '<p>Oi, {nome}! Você é': '<p>Hi, {nome}! You are',
  [`
# aponta o comando aws e o boto3 para o emulador desta maquina
{0}
`]: `
# points the aws command and boto3 to the emulator on this machine
{0}
`,
  'Tudo pronto': 'All set up',
  'Teste rápido': 'Quick test',
  'Um comando monta um sistema inteiro: o arquivo chega, uma função processa e o resultado vai para uma tabela.':
    'One command builds a whole system: the file arrives, a function processes it and the result goes into a table.',
  Fácil: 'Easy',
  'Do zero ao primeiro arquivo': 'From zero to your first file',
  'Instale o emulador da AWS como na vida real, aponte o terminal para ele e guarde um arquivo no S3.':
    'Install the AWS emulator just like in real life, point the terminal at it and store a file in S3.',
  Médio: 'Medium',
  'Processar arquivos sozinho': 'Process files automatically',
  'Construa, peça por peça, o sistema do teste rápido: S3, uma função Lambda em Python e o DynamoDB.':
    'Build the quick test system piece by piece: S3, a Lambda function in Python and DynamoDB.',
  'Página sem servidor': 'Serverless page',
  'Uma função que responde no navegador e conta as visitas. Sem nginx e sem máquina ligada à espera.':
    'A function that answers in the browser and counts visits. No nginx and no machine sitting there waiting.',
  Difícil: 'Hard',
  'Loja com fila de pedidos': 'Store with an order queue',
  'Os pedidos entram em uma fila e uma função grava cada um. Quando um vem errado, nada se perde.':
    'Orders go into a queue and a function saves each one. When one comes in wrong, nothing gets lost.',
  'Ver no Painel': 'View in the Dashboard',
  'Criar o papel da função': "Create the function's role",
  'Na AWS, todo programa age em nome de um papel, que diz o que ele pode fazer. O confia.json deixa a Lambda usar este. O emulador não testa permissão: na conta de verdade, falta dar acesso ao que a função usa.':
    "In AWS, every program acts on behalf of a role, which says what it can do. confia.json lets Lambda use this one. The emulator doesn't check permissions: on a real account, you'd still need to grant access to what the function uses.",
  'O montar.sh roda os comandos da AWS em sequência. Leia com cat montar.sh se quiser ver cada um.':
    'montar.sh runs the AWS commands in order. Read it with cat montar.sh if you want to see each one.',
  'Mandar um arquivo': 'Send a file',
  'É uma planilha de vendas. Só de chegar ao bucket, ela dispara a função, que soma tudo em Python.':
    "It's a sales spreadsheet. Just landing in the bucket triggers the function, which adds everything up in Python.",
  'O caminho aparece desenhado: bucket, função e tabela, com o que cada um guarda agora.':
    'You can see the path drawn out: bucket, function and table, with what each one holds right now.',
  'Conferir o resultado': 'Check the result',
  'O total vendido por produto, já somado. O scan lê a tabela inteira.':
    'The total sold per product, already added up. The scan reads the whole table.',
  'Ler o diário da função': "Read the function's log",
  'Tudo o que a função escreve com print vai para o CloudWatch Logs. É aqui que se descobre um erro.':
    'Everything the function writes with print goes to CloudWatch Logs. This is where you track down an error.',
  'Testar pelo seu programa': 'Test from your own program',
  'O boto3 é a biblioteca da AWS para Python. O teste.py manda mais vendas e lê os totais. Mude o que quiser com nano teste.py e rode de novo.':
    'boto3 is the AWS library for Python. teste.py sends more sales and reads the totals. Change whatever you like with nano teste.py and run it again.',
  'Atualizar a lista de programas': 'Update the program list',
  'O apt é a loja do Ubuntu. O sudo na frente pede permissão de administrador.':
    "apt is Ubuntu's app store. The sudo in front asks for administrator permission.",
  'Instalar o comando aws': 'Install the aws command',
  'É a AWS CLI, o programa oficial para falar com a AWS pelo terminal.':
    "It's the AWS CLI, the official program for talking to AWS from the terminal.",
  'Baixar o emulador': 'Download the emulator',
  'O AWS Emulator é da própria AWS, gratuito e não pede conta. Ele não está na loja do Ubuntu, então o pacote vem do site.':
    "The AWS Emulator is made by AWS itself, free, and needs no account. It isn't in Ubuntu's store, so the package comes from the website.",
  'Instalar o emulador': 'Install the emulator',
  'O ./ diz que é um arquivo desta pasta, e não um programa da loja.':
    "The ./ says it's a file in this folder, not a program from the store.",
  'Ligar o emulador': 'Start the emulator',
  'O & deixa o programa rodando no fundo e devolve o terminal para você.':
    'The & leaves the program running in the background and gives the terminal back to you.',
  'Apontar para ele': 'Point to it',
  'Sem isto, o comando aws procuraria a AWS de verdade. Esta linha diz onde está a configuração do emulador.':
    "Without this, the aws command would look for the real AWS. This line says where the emulator's configuration is.",
  'Usar as chaves dele': 'Use its keys',
  'O emulador cria chaves próprias, que só valem aqui. Nenhuma chave sua entra nesta história.':
    'The emulator creates its own keys, which only work here. None of your keys are involved.',
  'Conferir quem é você': 'Check who you are',
  'A conta 000000000000 é a do emulador. Se aparecer outra, você está falando com a AWS de verdade.':
    "Account 000000000000 is the emulator's. If you see another one, you're talking to the real AWS.",
  'Criar um bucket': 'Create a bucket',
  'O S3 guarda arquivos em buckets. O nome só leva letras minúsculas, números e hífen.':
    'S3 stores files in buckets. The name can only have lowercase letters, numbers and hyphens.',
  'O && roda o segundo comando só se o primeiro deu certo.':
    'The && runs the second command only if the first one worked.',
  'echo "meu primeiro arquivo" > oi.txt && aws s3 cp oi.txt s3://fotos-da-ana/':
    'echo "my first file" > oi.txt && aws s3 cp oi.txt s3://fotos-da-ana/',
  'Listar o que está lá': "List what's there",
  'Compare com o ls comum: a ideia é a mesma, só muda o lugar.':
    'Compare it with the regular ls: same idea, different place.',
  'Veja o bucket com o arquivo dentro.': 'See the bucket with the file inside.',
  'Ler o código': 'Read the code',
  'Esta função recebe o aviso de que um arquivo chegou, abre o arquivo e soma as vendas.':
    'This function is told that a file arrived, opens it and adds up the sales.',
  Empacotar: 'Package it',
  'A Lambda recebe o código dentro de um .zip.': 'Lambda takes the code inside a .zip.',
  'Criar o bucket': 'Create the bucket',
  'É a porta de entrada: tudo começa quando um arquivo chega aqui.':
    "It's the front door: everything starts when a file arrives here.",
  'Criar a tabela': 'Create the table',
  'No DynamoDB você só declara a chave, que aqui é o produto. Os outros campos aparecem conforme são gravados.':
    'In DynamoDB you only declare the key, which here is the product. The other fields show up as they are saved.',
  'Criar a função': 'Create the function',
  'O handler processa.lambda_handler quer dizer: arquivo processa, função lambda_handler.':
    'The handler processa.lambda_handler means: file processa, function lambda_handler.',
  'Deixar o S3 chamar a função': 'Let S3 call the function',
  'Na AWS, um serviço só chama o outro com permissão. Esta vale apenas para o bucket vendas.':
    'In AWS, a service can only call another one with permission. This one only covers the vendas bucket.',
  'Ligar o bucket à função': 'Link the bucket to the function',
  'O aviso.json diz: quando chegar um arquivo terminado em .csv, rode a função processa.':
    'aviso.json says: when a file ending in .csv arrives, run the processa function.',
  'Mandar o arquivo': 'Send the file',
  'Agora é só copiar. O resto acontece sozinho.': 'Now just copy it. The rest happens by itself.',
  'O total de cada produto, somado pela função.':
    'The total for each product, added up by the function.',
  'Mandar vários de uma vez': 'Send several at once',
  'O for repete o comando. Cada arquivo dispara uma execução, e a tabela vai somando.':
    'The for repeats the command. Each file triggers a run, and the table keeps adding up.',
  'Ler o diário': 'Read the log',
  'Uma linha por produto de cada arquivo, e o tempo que cada execução levou. É por esse tempo que a AWS cobra.':
    'One line per product in each file, plus the time each run took. That time is what AWS charges for.',
  'O sistema que você montou, desenhado.': 'The system you built, drawn out.',
  'Criar a tabela das visitas': 'Create the visits table',
  'A função não guarda nada entre uma visita e outra. O contador precisa morar fora dela.':
    'The function keeps nothing between one visit and the next. The counter has to live outside it.',
  'Empacota o site.py e cria a função em uma linha só.':
    'Packages site.py and creates the function in a single line.',
  'Dar um endereço a ela': 'Give it an address',
  'Com auth-type NONE, qualquer pessoa pode abrir. Na AWS de verdade o endereço termina em on.aws, e ainda é preciso liberar o acesso público. O endereço daqui é do jogo.':
    'With auth-type NONE, anyone can open it. On the real AWS the address ends in on.aws, and you also have to allow public access. This address belongs to the game.',
  'Abrir no navegador': 'Open in the browser',
  'Cada visita liga a função, soma um no contador e devolve a página. Abra mais de uma vez.':
    'Each visit starts the function, adds one to the counter and returns the page. Open it more than once.',
  'Mudar a página': 'Change the page',
  'Faça a função cumprimentar quem visita pelo nome. Escreva a sua mudança ou use o exemplo.':
    'Make the function greet visitors by name. Write your own change or use the example.',
  'Mandar o código novo': 'Send the new code',
  'A função na nuvem continua com o código antigo até você enviar outro pacote.':
    'The function in the cloud keeps the old code until you send another package.',
  'Visitar com um nome': 'Visit with a name',
  'O que vem depois do ? chega para a função em queryStringParameters.':
    'Whatever comes after the ? reaches the function in queryStringParameters.',
  'O endereço, a função e a tabela com o contador.':
    'The address, the function and the table with the counter.',
  'Cada pedido vira um item, e o id é a chave.':
    'Each order becomes an item, and the id is the key.',
  'Criar a fila dos que falharam': 'Create the queue for failed orders',
  'Ela vem primeiro porque a fila principal precisa saber para onde mandar o que deu errado.':
    'It comes first because the main queue needs to know where to send what went wrong.',
  'Criar a fila de pedidos': 'Create the order queue',
  'O fila.json diz: depois de 3 tentativas com erro, a mensagem vai para a pedidos-falhos.':
    'fila.json says: after 3 failed attempts, the message goes to pedidos-falhos.',
  'Ela lê o pedido, calcula o valor e grava na tabela.':
    'It reads the order, works out the total and saves it to the table.',
  'Ligar a fila à função': 'Link the queue to the function',
  'A partir daqui, a Lambda busca as mensagens sozinha.':
    'From here on, Lambda fetches the messages by itself.',
  'Guardar o endereço da fila': "Save the queue's address",
  'O $( ) roda um comando e devolve a resposta. Aqui, ela fica na variável FILA.':
    'The $( ) runs a command and returns its answer. Here, it goes into the FILA variable.',
  'Fazer um pedido': 'Place an order',
  'Quem compra não espera a gravação: o pedido entra na fila e a loja já responde.':
    "The customer doesn't wait for the save: the order enters the queue and the store answers right away.",
  'Fazer um pedido com defeito': 'Place a broken order',
  'Este veio sem a quantidade. Veja o que acontece.':
    'This one came without the quantity. See what happens.',
  'O pedido com defeito não sumiu: está parado na pedidos-falhos, esperando você.':
    "The broken order didn't vanish: it's sitting in pedidos-falhos, waiting for you.",
  'Descobrir o motivo': 'Find out why',
  'Procure a linha ERROR. A função tentou 3 vezes, e deu o mesmo erro nas 3.':
    'Look for the ERROR line. The function tried 3 times and hit the same error all 3 times.',
  'Corrigir o código': 'Fix the code',
  'Sem quantidade, conte como 1. Escreva a correção ou use o exemplo.':
    "If there's no quantity, count it as 1. Write the fix or use the example.",
  'O && só envia se o pacote foi criado.': 'The && only sends it if the package was created.',
  'Devolver o pedido para a fila': 'Return the order to the queue',
  'As mensagens da fila de falhas voltam para a de origem e são processadas de novo.':
    'The messages in the failure queue go back to the original one and are processed again.',
  Conferir: 'Check',
  'Os dois pedidos gravados, sem pedir nada de novo a quem comprou.':
    'Both orders saved, without asking the customer for anything again.',
  'Ele parou, e o que você tinha criado sumiu junto: tudo mora na memória dele. Seus arquivos continuam na pasta.':
    "It stopped, and everything you had created went with it: it all lives in the emulator's memory. Your files are still in the folder.",
  [`import json

HORARIO = {"seg a sex": "7h às 19h", "sab": "8h às 14h", "dom": "fechado"}

def lambda_handler(event, context):
    linhas = "".join(f"<li>{dia}: {hora}</li>" for dia, hora in HORARIO.items())
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "text/html; charset=utf-8"},
        "body": f"<h1>Horário da padaria</h1><ul>{linhas}</ul>",
    }
`]: `import json

HORARIO = {"Mon to Fri": "7 am to 7 pm", "Sat": "8 am to 2 pm", "Sun": "closed"}

def lambda_handler(event, context):
    linhas = "".join(f"<li>{dia}: {hora}</li>" for dia, hora in HORARIO.items())
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "text/html; charset=utf-8"},
        "body": f"<h1>Bakery hours</h1><ul>{linhas}</ul>",
    }
`,
  'A função que ninguém acha': 'The function nobody can find',
  'O endereço do horário da padaria responde "Internal Server Error". Ontem alguém recriou a função.':
    'The bakery hours address answers "Internal Server Error". Yesterday someone recreated the function.',
  'Repita o que o visitante vê: `curl http://127.0.0.1:9301/`':
    'Repeat what the visitor sees: `curl http://127.0.0.1:9301/`',
  'O motivo está no diário da função: `aws logs tail /aws/lambda/horario --format short`':
    "The reason is in the function's log: `aws logs tail /aws/lambda/horario --format short`",
  'A Lambda procura o nome que está no handler. Compare os dois: `aws lambda get-function-configuration --function-name horario --query Handler` e `cat horario.py`':
    'Lambda looks for the name in the handler. Compare the two: `aws lambda get-function-configuration --function-name horario --query Handler` and `cat horario.py`',
  'O handler é arquivo.função. Corrija: `aws lambda update-function-configuration --function-name horario --handler horario.lambda_handler`':
    'The handler is file.function. Fix it: `aws lambda update-function-configuration --function-name horario --handler horario.lambda_handler`',
  'O código estava certo o tempo todo. Quando a Lambda diz que o handler não existe, confira a configuração antes de mexer no programa.':
    "The code was right all along. When Lambda says the handler doesn't exist, check the configuration before touching the program.",
  'O arquivo chega e nada acontece': 'The file arrives and nothing happens',
  'As vendas de hoje estão no bucket, mas a tabela de totais continua vazia. Não aparece erro em lugar nenhum.':
    "Today's sales are in the bucket, but the totals table is still empty. There's no error anywhere.",
  'O arquivo chegou? `aws s3 ls s3://vendas`. E a função rodou alguma vez? `aws logs tail /aws/lambda/processa --format short`':
    'Did the file arrive? `aws s3 ls s3://vendas`. And did the function ever run? `aws logs tail /aws/lambda/processa --format short`',
  'Se a função nunca rodou, o problema está antes dela, no aviso do bucket: `aws s3api get-bucket-notification-configuration --bucket vendas`':
    "If the function never ran, the problem comes before it, in the bucket's notification: `aws s3api get-bucket-notification-configuration --bucket vendas`",
  'Olhe o filtro. Para o S3, .CSV e .csv são coisas diferentes. Corrija com `nano aviso.json`':
    'Look at the filter. To S3, .CSV and .csv are different things. Fix it with `nano aviso.json`',
  'Aplique: `aws s3api put-bucket-notification-configuration --bucket vendas --notification-configuration file://aviso.json`. O S3 não avisa de novo sobre o que já tinha chegado, então mande o arquivo outra vez: `aws s3 cp vendas.csv s3://vendas/`':
    "Apply it: `aws s3api put-bucket-notification-configuration --bucket vendas --notification-configuration file://aviso.json`. S3 won't notify again about what had already arrived, so send the file once more: `aws s3 cp vendas.csv s3://vendas/`",
  'Sem erro e sem diário quer dizer que a função nem foi chamada. Nesse caso, investigue quem deveria chamar.':
    'No error and no log means the function was never even called. When that happens, look into whoever should have called it.',
  'Pedidos que não chegam': 'Orders that never arrive',
  'De quatro pedidos da manhã, só dois foram gravados. Quem comprou recebeu a confirmação de todos.':
    'Out of four orders this morning, only two were saved. Every customer got a confirmation.',
  'Os pedidos se perderam ou estão parados em algum lugar? Abra o Painel, ou veja as filas: `aws sqs list-queues`':
    'Are the orders lost, or stuck somewhere? Open the Dashboard, or list the queues: `aws sqs list-queues`',
  'Leia o motivo no diário: `aws logs tail /aws/lambda/pedidos --format short`. E compare com uma mensagem que falhou: `aws sqs receive-message --queue-url https://127.0.0.1:9297/000000000000/pedidos-falhos`':
    'Read the reason in the log: `aws logs tail /aws/lambda/pedidos --format short`. Then compare it with a message that failed: `aws sqs receive-message --queue-url https://127.0.0.1:9297/000000000000/pedidos-falhos`',
  'O preço veio como "12,50", com vírgula, e o Decimal só entende ponto. Em `nano pedidos.py`, troque pedido["preco"] por str(pedido["preco"]).replace(",", ".")':
    'The price came in as "12,50", with a comma, and Decimal only understands a decimal point. In `nano pedidos.py`, change pedido["preco"] to str(pedido["preco"]).replace(",", ".")',
  'Mande o código: `zip pedidos.zip pedidos.py` e `aws lambda update-function-code --function-name pedidos --zip-file fileb://pedidos.zip`. Depois devolva os pedidos para a fila: `aws sqs start-message-move-task --source-arn arn:aws:sqs:us-east-1:000000000000:pedidos-falhos`':
    'Send the code: `zip pedidos.zip pedidos.py` and `aws lambda update-function-code --function-name pedidos --zip-file fileb://pedidos.zip`. Then return the orders to the queue: `aws sqs start-message-move-task --source-arn arn:aws:sqs:us-east-1:000000000000:pedidos-falhos`',
  'A fila de falhas segurou os pedidos até a correção. Sem ela, as mensagens tentariam de novo por dias e depois sumiriam.':
    'The failure queue held on to the orders until the fix. Without it, the messages would keep retrying for days and then vanish.',
  'só {0} {1}': 'only {0} {1}',
  começo: 'prefix',
  final: 'suffix',
  'depois de {0} falhas': 'after {0} failures',
  [`#!/bin/bash
# o mesmo cálculo, com cada vez mais processos
for n in 1 2 4 8 16 32; do
    srun -n $n ./pi
done
`]: `#!/bin/bash
# the same calculation, with more and more processes
for n in 1 2 4 8 16 32; do
    srun -n $n ./pi
done
`,
  [`import time
import numpy as np
import cupy as cp

for n in [100, 2000, 8000]:
    a = np.random.rand(n, n).astype(np.float32)

    t = time.perf_counter()
    np.dot(a, a)
    cpu = time.perf_counter() - t

    t = time.perf_counter()
    b = cp.asarray(a)                    # copia da RAM para a VRAM
    cp.cuda.Stream.null.synchronize()
    copia = time.perf_counter() - t

    t = time.perf_counter()
    cp.dot(b, b)
    cp.cuda.Stream.null.synchronize()    # espera a placa terminar
    gpu = time.perf_counter() - t

    print(f"{n:5} x {n:<5} CPU {cpu * 1000:9.3f} ms   copia {copia * 1000:7.3f} ms   GPU {gpu * 1000:8.3f} ms")
`]: `import time
import numpy as np
import cupy as cp

for n in [100, 2000, 8000]:
    a = np.random.rand(n, n).astype(np.float32)

    t = time.perf_counter()
    np.dot(a, a)
    cpu = time.perf_counter() - t

    t = time.perf_counter()
    b = cp.asarray(a)                    # copy from RAM to VRAM
    cp.cuda.Stream.null.synchronize()
    copia = time.perf_counter() - t

    t = time.perf_counter()
    cp.dot(b, b)
    cp.cuda.Stream.null.synchronize()    # wait for the card to finish
    gpu = time.perf_counter() - t

    print(f"{n:5} x {n:<5} CPU {cpu * 1000:9.3f} ms   copy {copia * 1000:7.3f} ms   GPU {gpu * 1000:8.3f} ms")
`,
  [`import time
from numba import njit

def soma(n):
    total = 0.0
    for i in range(n):
        total += (i % 7) * 0.5
    return total

rapida = njit(soma)

for nome, f in [("Python puro", soma), ("Numba, primeira vez", rapida), ("Numba, segunda vez", rapida)]:
    t = time.perf_counter()
    f(100000)
    print(f"{nome:20} {(time.perf_counter() - t) * 1000:9.3f} ms")
`]: `import time
from numba import njit

def soma(n):
    total = 0.0
    for i in range(n):
        total += (i % 7) * 0.5
    return total

rapida = njit(soma)

for nome, f in [("Plain Python", soma), ("Numba, first run", rapida), ("Numba, second run", rapida)]:
    t = time.perf_counter()
    f(100000)
    print(f"{nome:20} {(time.perf_counter() - t) * 1000:9.3f} ms")
`,
  'Cluster do zero': 'Cluster from scratch',
  Montagem: 'Build',
  'Cinco mini PCs com um Ubuntu esquecido. Instale o Rocky em um, crie a imagem dos outros quatro e faça todos ligarem pela rede.':
    'Five mini PCs with a forgotten Ubuntu. Install Rocky on one, create the image for the other four and get them all to boot over the network.',
  'O primeiro cluster': 'The first cluster',
  Começo: 'Beginner',
  'Com os workers no ar, configure o Slurm. O mesmo cálculo de π fica 21 vezes mais rápido.':
    'With the workers up, configure Slurm. The same π calculation gets 21 times faster.',
  'Um site que não cai': 'A website that stays up',
  Mercado: 'Industry',
  'Kubernetes em cinco máquinas. Desligue uma no meio do caminho e o site continua no ar.':
    'Kubernetes on five machines. Turn one off along the way and the website stays up.',
  'IA dividida entre PCs': 'AI split across PCs',
  'Um modelo de 32B não cabe em nenhum dos mini PCs. Somando a memória dos cinco, cabe.':
    "A 32B model doesn't fit in any of the mini PCs. Add up the memory of all five and it does.",
  'Meça quando a placa de vídeo ganha do processador, e quando a cópia dos dados estraga tudo.':
    'Measure when the graphics card beats the processor, and when copying the data ruins everything.',
  'IA para a empresa inteira': 'AI for the whole company',
  'Dois servidores com placa de vídeo, Ray e vLLM: um modelo grande atendendo muita gente ao mesmo tempo.':
    'Two servers with graphics cards, Ray and vLLM: one large model serving lots of people at once.',
  'Ver se todos respondem': 'See if they all answer',
  'O pdsh manda o mesmo comando para várias máquinas de uma vez. c[1-4] quer dizer de c1 até c4.':
    'pdsh sends the same command to several machines at once. c[1-4] means c1 through c4.',
  'Ver as duas redes': 'See the two networks',
  'O master tem um pé em cada mundo: o Wi-Fi vai para a internet, e a {0} vai para o switch. Ela ainda não tem endereço.':
    'The master has a foot in each world: Wi-Fi goes to the internet, and {0} goes to the switch. It has no address yet.',
  'Dar um endereço fixo ao master': 'Give the master a fixed address',
  'Os workers vão procurar o master sempre no mesmo lugar. Por isso ele não pode mudar.':
    "The workers will always look for the master in the same place. That's why it can't change.",
  'Abrir a rede interna': 'Open up the internal network',
  'O firewall e o SELinux barrariam o boot pela rede. Desligar é uma troca: só vale porque o switch não encosta em nenhuma outra rede.':
    "The firewall and SELinux would block booting over the network. Turning them off is a trade-off: it's only OK because the switch doesn't touch any other network.",
  'Somar o repositório do OpenHPC': 'Add the OpenHPC repository',
  'O OpenHPC reúne os programas de cluster, já testados juntos.':
    'OpenHPC gathers the cluster programs, already tested together.',
  'Ligar o repositório crb': 'Enable the crb repository',
  'Ele vem com o Rocky, mas desligado, e guarda peças de que o OpenHPC precisa.':
    'It comes with Rocky, but disabled, and holds pieces that OpenHPC needs.',
  'Instalar as ferramentas no master': 'Install the tools on the master',
  'O Warewulf entrega o sistema aos workers. O Slurm vai cuidar da fila. O ohpc-base traz o pdsh.':
    'Warewulf delivers the system to the workers. Slurm will take care of the queue. ohpc-base brings pdsh.',
  'Dizer ao Warewulf qual é a rede': 'Tell Warewulf which network to use',
  'Troque o endereço de exemplo pelo do master. O template static faz ele responder só para quem está cadastrado.':
    "Replace the example address with the master's. The static template makes it answer only machines that are registered.",
  'Ligar o Warewulf': 'Start Warewulf',
  'O configure liga três serviços: o DHCP dá endereços, o TFTP entrega o começo do boot e o NFS compartilha as pastas.':
    'configure starts three services: DHCP hands out addresses, TFTP delivers the start of the boot and NFS shares the folders.',
  'Baixar a imagem dos workers': "Download the workers' image",
  'Em vez de instalar quatro vezes, você prepara um sistema só. Os quatro vão carregar uma cópia dele.':
    'Instead of installing four times, you prepare a single system. All four will load a copy of it.',
  'Somar o OpenHPC na imagem': 'Add OpenHPC to the image',
  'A imagem é outro Linux, separado do master. O image exec roda um comando lá dentro.':
    'The image is another Linux, separate from the master. image exec runs a command inside it.',
  'Instalar o que o worker usa': 'Install what the worker uses',
  'O cliente do Slurm, o acerto de relógio e os módulos.':
    'The Slurm client, clock sync and the modules.',
  'Ligar os serviços na imagem': 'Enable the services in the image',
  'Assim todo worker já acorda com eles no ar.':
    'That way every worker wakes up with them already running.',
  'Levar a chave e o relógio': 'Bring the key and the clock',
  'O overlay é uma camada de arquivos por cima da imagem. A chave do munge prova quem é do cluster, e o chrony copia a hora do master.':
    "The overlay is a layer of files on top of the image. The munge key proves who belongs to the cluster, and chrony copies the master's time.",
  'Criar um perfil para os workers': 'Create a profile for the workers',
  'O que é igual nos quatro fica no perfil, e não se repete em cada cadastro.':
    "Whatever is the same on all four goes in the profile, so you don't repeat it for each one.",
  'Tentar ligar sem cadastro': 'Try booting without registering',
  'Vai dar errado, e é para dar. O ether-wake liga uma máquina pela rede, pelo MAC. Este é o do c1.':
    "It will fail, and it's supposed to. ether-wake turns on a machine over the network, by its MAC. This one is c1's.",
  'Cadastrar o c1': 'Register c1',
  'É aqui que nasce o nome: este MAC se chama c1, usa este endereço e carrega esta imagem.':
    'This is where the name is born: this MAC is called c1, uses this address and loads this image.',
  'Escrever o cadastro dos outros': 'Write the script for the others',
  'Um script com três linhas iguais, mudando o nome, o endereço e o MAC.':
    'A script with the same line three times, changing the name, the address and the MAC.',
  '#!/bin/bash\n# os MACs anotados na BIOS\n': '#!/bin/bash\n# the MACs noted down in the BIOS\n',
  'Rodar o cadastro': 'Run the script',
  'Agora o master conhece os quatro.': 'Now the master knows all four.',
  'Conferir a lista': 'Check the list',
  'Compare com o que você anotou. Um MAC trocado aqui é um worker com o nome errado.':
    'Compare it with what you wrote down. A swapped MAC here is a worker with the wrong name.',
  'Atualizar os serviços': 'Update the services',
  'O overlay build monta os arquivos de cada worker, e o configure avisa o DHCP.':
    "overlay build puts together each worker's files, and configure lets DHCP know.",
  'Ligar a segurança': 'Turn on security',
  'O munge confere a chave de quem fala com o master.':
    'munge checks the key of anyone talking to the master.',
  'Ligar os quatro': 'Turn on all four',
  'Olhe o rack: cada um pergunta quem é, recebe o endereço e carrega o sistema na memória.':
    'Watch the rack: each one asks who it is, gets its address and loads the system into memory.',
  'Era a meta da aula: quatro workers vivos em um comando só. O próximo objetivo, O primeiro cluster, continua daqui e põe o Slurm para trabalhar.':
    'This was the goal of the lesson: four workers alive in a single command. The next goal, The first cluster, picks up from here and puts Slurm to work.',
  'É o cluster que você montou, agora com o sistema já no ar. O pdsh manda o mesmo comando para c1 até c4.':
    "It's the cluster you built, now with the system already running. pdsh sends the same command to c1 through c4.",
  'Aqui o Rocky, a imagem e o cadastro dos workers já vêm prontos. É isso que o Cluster do zero ensina a fazer. O pdsh manda o mesmo comando para c1 até c4.':
    "Here Rocky, the image and the worker registration come ready-made. That's what Cluster from scratch teaches you to do. pdsh sends the same command to c1 through c4.",
  'Contar os núcleos': 'Count the cores',
  'O Slurm precisa saber o que cada worker tem. São 4 núcleos, e cada um atende 2 filas: 8 threads.':
    'Slurm needs to know what each worker has. There are 4 cores, and each one handles 2 threads: 8 in all.',
  'Descrever os workers': 'Describe the workers',
  'O slurm.conf lista as máquinas e a fila. Os números têm de bater com o lscpu. O editor tem um exemplo pronto para colar.':
    'slurm.conf lists the machines and the queue. The numbers have to match lscpu. The editor has an example ready to paste.',
  'Ligar o chefe da fila': 'Start the queue boss',
  'O slurmctld roda no master e decide quem trabalha. Nos workers já roda o slurmd, que obedece.':
    'slurmctld runs on the master and decides who works. The workers already run slurmd, which obeys.',
  'Ver os workers livres': 'See the free workers',
  'idle quer dizer livre. Se algum aparecer como drain ou down, tem algo errado.':
    'idle means free. If any shows up as drain or down, something is wrong.',
  'Mandar trabalho para os quatro': 'Send work to all four',
  'O srun espalha um comando. Cada linha da resposta vem de uma máquina.':
    'srun spreads a command around. Each line of the answer comes from one machine.',
  'Ler o programa': 'Read the program',
  'O MPI dá um número a cada processo. Cada um soma as próprias fatias, e no fim todos juntam o resultado em uma mensagem só.':
    'MPI gives each process a number. Each one adds up its own slices, and at the end they all combine the result in a single message.',
  'Instalar o compilador e o MPI': 'Install the compiler and MPI',
  'O master ainda não tem com o que compilar. O OpenHPC traz os dois, feitos um para o outro, e entrega aos workers pela pasta compartilhada.':
    'The master has nothing to compile with yet. OpenHPC brings both, made for each other, and delivers them to the workers through the shared folder.',
  Compilar: 'Compile',
  'A pasta pessoal é a mesma em todas as máquinas, por NFS. Compilou aqui, já está em todas.':
    "The home folder is the same on every machine, over NFS. Compile it here and it's already on all of them.",
  'Escrever um trabalho': 'Write a job',
  'Em um cluster de verdade ninguém fica esperando: você deixa o pedido na fila. As linhas #SBATCH dizem o que ele precisa.':
    'On a real cluster nobody sits around waiting: you leave your request in the queue. The #SBATCH lines say what it needs.',
  'Pôr na fila': 'Put it in the queue',
  'Olhe os workers acenderem.': 'Watch the workers light up.',
  'Espiar a fila': 'Peek at the queue',
  'R é de rodando. PD seria esperando vaga.': 'R means running. PD would be waiting for a spot.',
  'Ler o resultado': 'Read the result',
  'A saída foi para um arquivo, porque ninguém estava olhando.':
    'The output went to a file, because nobody was watching.',
  'Preparar a medição': 'Prepare the benchmark',
  'O mesmo cálculo com 1, 2, 4, 8, 16 e 32 processos.':
    'The same calculation with 1, 2, 4, 8, 16 and 32 processes.',
  Medir: 'Measure',
  'Estes são os tempos que o grupo mediu no cluster de verdade.':
    'These are the times the group measured on the real cluster.',
  'Ver a curva': 'See the curve',
  'Até 16 quase dobra a cada passo. De 16 para 32 ganha pouco: os núcleos acabaram, e agora dois processos dividem o mesmo.':
    'Up to 16 it almost doubles at each step. From 16 to 32 it gains little: the cores ran out, and now two processes share the same one.',
  'Medir a rede': 'Measure the network',
  'Na mesma máquina, a ida e volta de uma mensagem leva 0,25 microssegundo. Compile o teste e compare com duas máquinas.':
    "On the same machine, a message's round trip takes 0.25 microseconds. Compile the test and compare it with two machines.",
  'Instalar o Kubernetes no master': 'Install Kubernetes on the master',
  'O k3s é o Kubernetes em um arquivo só, muito usado em homelab.':
    'k3s is Kubernetes in a single file, very popular in homelabs.',
  'Pegar a senha do cluster': 'Get the cluster password',
  'Quem quiser entrar no cluster precisa dela. Aqui ela fica guardada em uma variável.':
    "Anyone who wants to join the cluster needs it. Here it's saved in a variable.",
  'Juntar os workers': 'Join the workers',
  'O mesmo instalador, agora dizendo onde está o master e qual é a senha.':
    'The same installer, now told where the master is and what the password is.',
  'Ver as cinco máquinas': 'See the five machines',
  'Todas devem estar Ready.': 'They should all be Ready.',
  'Descrever o site': 'Describe the website',
  'O Deployment pede três cópias. O Service dá um endereço único para elas. Você diz o que quer, não como fazer.':
    'The Deployment asks for three copies. The Service gives them a single address. You say what you want, not how to get there.',
  Aplicar: 'Apply',
  'Ele lê o pedido e começa a cumprir.': 'It reads the request and starts carrying it out.',
  'Ver onde foram parar': 'See where they ended up',
  'Cada cópia é um pod. Repare na coluna NODE: ele espalhou sozinho.':
    'Each copy is a pod. Look at the NODE column: it spread them out by itself.',
  'Abrir o site': 'Open the website',
  'Recarregue algumas vezes: o Hostname muda, porque cada pedido cai em uma cópia.':
    'Reload a few times: the Hostname changes, because each request lands on a different copy.',
  'Desligar uma máquina': 'Turn off a machine',
  'Agora o teste de verdade. Derrube um worker que tem uma cópia do site.':
    'Now the real test. Take down a worker that has a copy of the website.',
  'Ver o conserto automático': 'See the automatic repair',
  'A cópia que estava lá aparece como Terminating, e outra já nasceu em uma máquina viva. Aqui é na hora. De verdade, ele espera uns 5 minutos para ter certeza.':
    "The copy that was there shows as Terminating, and another one is already up on a live machine. Here it's instant. In real life, it waits about 5 minutes to be sure.",
  'Abrir o site de novo': 'Open the website again',
  'Continua no ar, com uma máquina a menos.': 'Still up, with one machine fewer.',
  'Aguentar mais gente': 'Handle more people',
  'Seis cópias em vez de três, com uma linha.': 'Six copies instead of three, with one line.',
  'Ver o mapa': 'See the map',
  'O Painel mostra as cópias em cada máquina.': 'The Dashboard shows the copies on each machine.',
  'Ver os modelos': 'See the models',
  'Cada mini PC tem 16 GB, e uns 12 livres. Compare com o tamanho dos arquivos.':
    'Each mini PC has 16 GB, with about 12 free. Compare that with the size of the files.',
  'Tentar em uma máquina só': 'Try on a single machine',
  'Vai dar erro, e é para dar: o modelo pede 21,9 GB.':
    "It will fail, and it's supposed to: the model needs 21.9 GB.",
  'llama-cli -m {0} -p "Quem é você?"': 'llama-cli -m {0} -p "Who are you?"',
  'Emprestar a memória dos workers': "Borrow the workers' memory",
  'O ggml-rpc-server deixa outra máquina usar a memória e o processador desta. É um recurso experimental do llama.cpp e não tem senha: só em rede isolada.':
    "ggml-rpc-server lets another machine use this one's memory and processor. It's an experimental llama.cpp feature with no password: only use it on an isolated network.",
  'Rodar dividido': 'Run it split',
  'Cada máquina guarda um quinto do modelo. Os workers acendem enquanto ele escreve.':
    'Each machine holds a fifth of the model. The workers light up while it writes.',
  'llama-cli -m {0} {1} -p "Quem é você?"': 'llama-cli -m {0} {1} -p "Who are you?"',
  'Rodar o modelo pequeno sozinho': 'Run the small model alone',
  'O de 8B cabe em uma máquina. Guarde a velocidade.':
    'The 8B one fits on one machine. Remember the speed.',
  'Rodar o pequeno dividido': 'Run the small one split',
  'Agora em cinco máquinas. Ficou mais rápido?': 'Now on five machines. Did it get faster?',
  'Ver a divisão': 'See the split',
  'Dividir faz caber, não faz correr: uma máquina trabalha por vez, e ainda há o vaivém pela rede.':
    'Splitting makes it fit, not go faster: one machine works at a time, plus the back and forth over the network.',
  'Ver a placa': 'See the card',
  'O CUDA é a forma de programar placas da NVIDIA. A versão dele aparece no canto do nvidia-smi.':
    'CUDA is the way to program NVIDIA cards. Its version shows in the corner of nvidia-smi.',
  'O NumPy faz contas com matrizes no processador. O CuPy tem os mesmos nomes, só que na placa.':
    'NumPy does matrix math on the processor. CuPy has the same names, but on the card.',
  'Na matriz pequena o processador ganha: a conta acaba antes de a cópia compensar. Na grande, a placa dispara.':
    'With the small matrix the processor wins: the math is over before the copy pays off. With the big one, the card takes off.',
  'Tirar a espera': 'Remove the wait',
  'Este sed apaga as linhas que esperam a placa terminar. Rode de novo depois.':
    'This sed deletes the lines that wait for the card to finish. Run it again afterward.',
  'Medir errado': 'Measure it wrong',
  'O tempo da GPU ficou quase zero, e é mentira: o programa só deixou o pedido e seguiu em frente.':
    "The GPU time dropped to almost zero, and it's a lie: the program just dropped off the request and moved on.",
  'Acelerar um laço': 'Speed up a loop',
  'O Numba traduz uma função do Python para código de máquina. A primeira chamada paga a tradução.':
    'Numba translates a Python function into machine code. The first call pays for the translation.',
  'Cada um dos dois servidores tem uma RTX 3090, de 24 GB.':
    'Each of the two servers has an RTX 3090 with 24 GB.',
  'Tentar em um servidor só': 'Try on a single server',
  'Este modelo, em 8 bits, pede uns 34 GB. Vai faltar memória.':
    'This model, in 8 bits, needs about 34 GB. It will run out of memory.',
  'Começar o Ray': 'Start Ray',
  'O Ray junta máquinas e entrega tarefas de Python para elas. O vLLM usa ele para falar com a outra placa.':
    'Ray joins machines together and hands them Python tasks. vLLM uses it to talk to the other card.',
  'Juntar o segundo servidor': 'Join the second server',
  'Ele entra pelo endereço do primeiro.': "It joins using the first one's address.",
  'Devem aparecer duas GPUs.': 'You should see two GPUs.',
  'Servir o modelo dividido': 'Serve the split model',
  'pipeline-parallel-size 2: metade das camadas em cada servidor.':
    'pipeline-parallel-size 2: half the layers on each server.',
  'Chamar a API': 'Call the API',
  'É o mesmo formato da API da OpenAI. Um programa que já usa essa API só troca o endereço.':
    "It's the same format as the OpenAI API. A program that already uses that API only changes the address.",
  'Medir com uma pessoa': 'Measure with one person',
  'Uma conversa por vez.': 'One conversation at a time.',
  'Medir com 32 pessoas': 'Measure with 32 people',
  'O vLLM junta as conversas em um lote só. Cada uma fica um pouco mais lenta, e o total sobe muito.':
    'vLLM groups the conversations into a single batch. Each one gets a bit slower, and the total goes way up.',
  'Um worker sumiu': 'A worker went missing',
  'Os trabalhos de 32 processos não saem mais da fila. Os menores funcionam.':
    'The 32-process jobs no longer leave the queue. The smaller ones still work.',
  'Pergunte ao Slurm como estão os workers: `sinfo`': 'Ask Slurm how the workers are: `sinfo`',
  'O asterisco em down* diz que o worker não responde. Qual é, e por quê? `sinfo -R`':
    "The asterisk in down* says the worker isn't answering. Which one is it, and why? `sinfo -R`",
  'Ele está vivo na rede? `ping -c 3 c3`': 'Is it alive on the network? `ping -c 3 c3`',
  'Está desligado. Dá para ligar sem levantar da cadeira, com um sinal pela rede: `sudo etherwake c3`':
    "It's off. You can turn it on without leaving your chair, with a signal over the network: `sudo etherwake c3`",
  'Com ReturnToService=1, o worker que volta entra na fila sozinho. Os outros três nem perceberam a falta dele.':
    "With ReturnToService=1, a worker that comes back joins the queue by itself. The other three didn't even notice it was gone.",
  'A credencial vencida': 'The expired credential',
  'O sinfo diz que está tudo livre, mas todo trabalho que cai no c2 falha na hora.':
    'sinfo says everything is free, but every job that lands on c2 fails right away.',
  'Repita o erro: `srun -N 4 hostname`': 'Repeat the error: `srun -N 4 hostname`',
  'Credencial vencida sem ninguém ter mexido em senha? Ela vale por poucos minutos. Compare os relógios: `pdsh -w c[1-4] date`':
    "An expired credential when nobody touched a password? It's only good for a few minutes. Compare the clocks: `pdsh -w c[1-4] date`",
  'O c2 está uma hora e meia atrasado. Quem acerta a hora é o chrony: `pdsh -w c2 chronyc tracking`':
    'c2 is an hour and a half behind. chrony is what sets the time: `pdsh -w c2 chronyc tracking`',
  'Mande acertar de uma vez: `pdsh -w c2 sudo chronyc makestep`':
    'Tell it to fix the time in one go: `pdsh -w c2 sudo chronyc makestep`',
  'Em um cluster, relógio é segurança. O munge assina cada pedido com a hora, para ninguém reaproveitar um antigo.':
    'In a cluster, the clock is security. munge signs each request with the time, so nobody can reuse an old one.',
  'O arquivo que só existe no master': 'The file that only exists on the master',
  'O programa está lá, compilado e testado. Mesmo assim, o c4 jura que ele não existe.':
    "The program is there, compiled and tested. Even so, c4 swears it doesn't exist.",
  'Repita o erro: `srun -n 16 ./pi`': 'Repeat the error: `srun -n 16 ./pi`',
  'O que o c4 enxerga na pasta pessoal? Compare: `pdsh -w c[1-4] ls`':
    'What does c4 see in the home folder? Compare: `pdsh -w c[1-4] ls`',
  'As pastas vêm do master pela rede. Veja quem está com elas: `pdsh -w c[1-4] df -h /home`':
    'The folders come from the master over the network. See who has them: `pdsh -w c[1-4] df -h /home`',
  'Falta montar no c4: `pdsh -w c4 sudo mount -a`':
    'c4 still needs to mount it: `pdsh -w c4 sudo mount -a`',
  'Os workers não têm disco: tudo o que eles usam vem do master por NFS. Se o worker liga antes de o master estar pronto, a pasta não monta.':
    "The workers are diskless: everything they use comes from the master over NFS. If a worker turns on before the master is ready, the folder doesn't mount.",
  'Núcleos que não existem': "Cores that don't exist",
  'Alguém ajustou o slurm.conf para “aproveitar melhor as máquinas”. Agora nenhum trabalho roda.':
    'Someone tweaked slurm.conf to "get more out of the machines". Now no job runs.',
  'Como estão os workers? `sinfo` e depois `sinfo -R`':
    'How are the workers? `sinfo` and then `sinfo -R`',
  'Low socket*core*thread count: o worker tem menos núcleos do que foi prometido. Quantos tem de verdade? `pdsh -w c1 lscpu`':
    'Low socket*core*thread count: the worker has fewer cores than promised. How many does it really have? `pdsh -w c1 lscpu`',
  'E quanto o arquivo diz? `grep NodeName {0}`':
    'And how many does the file say? `grep NodeName {0}`',
  'Corrija para CPUs=8 e CoresPerSocket=4 com `sudo nano {0}`, e mande reler: `sudo scontrol reconfigure`':
    'Set it back to CPUs=8 and CoresPerSocket=4 with `sudo nano {0}`, and have it read the file again: `sudo scontrol reconfigure`',
  'O Slurm não confia de novo sozinho. Libere os workers: `sudo scontrol update nodename=c[1-4] state=resume`':
    "Slurm won't trust them again on its own. Release the workers: `sudo scontrol update nodename=c[1-4] state=resume`",
  'drain é proposital: o Slurm tira da fila uma máquina em que não confia e espera uma pessoa decidir.':
    "drain is on purpose: Slurm takes a machine it doesn't trust out of the queue and waits for a person to decide.",
  'A aplicação que reinicia sem parar': 'The app that keeps restarting',
  'O site novo foi publicado no Kubernetes e nunca abriu. A contagem de RESTARTS só sobe.':
    'The new website was published on Kubernetes and never opened. The RESTARTS count just keeps climbing.',
  'Veja o estado das cópias: `sudo kubectl get pods`':
    'Check the state of the copies: `sudo kubectl get pods`',
  'CrashLoopBackOff: ele liga, cai e o Kubernetes tenta de novo, esperando cada vez mais. O que ele disse antes de cair? `sudo kubectl logs deploy/site`':
    'CrashLoopBackOff: it starts, crashes and Kubernetes tries again, waiting longer each time. What did it say before crashing? `sudo kubectl logs deploy/site`',
  'A opção -porta não existe. A mensagem mostra o nome certo.':
    "There's no -porta option. The message shows the right name.",
  'Troque --porta por --port no arquivo e aplique: `nano site.yaml` e depois `sudo kubectl apply -f site.yaml`':
    'Change --porta to --port in the file and apply it: `nano site.yaml` and then `sudo kubectl apply -f site.yaml`',
  'CrashLoopBackOff não é o defeito, é a reação a ele. O motivo está quase sempre no kubectl logs.':
    "CrashLoopBackOff isn't the fault, it's the reaction to it. The reason is almost always in kubectl logs.",
  'Morto por falta de memória': 'Killed for lack of memory',
  'O painel da empresa cai segundos depois de ligar, e o log não mostra erro nenhum.':
    'The company dashboard crashes seconds after starting, and the log shows no error at all.',
  'Veja o estado: `sudo kubectl get pods`': 'Check the state: `sudo kubectl get pods`',
  'OOMKilled: o Linux matou o programa por passar do limite de memória. Qual é o limite? `sudo kubectl describe pod painel`':
    "OOMKilled: Linux killed the program for going over its memory limit. What's the limit? `sudo kubectl describe pod painel`",
  'Compare o limite com o uso no pico. As máquinas têm memória livre? `sudo kubectl top nodes`':
    'Compare the limit with the peak usage. Do the machines have free memory? `sudo kubectl top nodes`',
  'Suba o limite para 256Mi em painel.yaml e aplique: `sudo kubectl apply -f painel.yaml`':
    'Raise the limit to 256Mi in painel.yaml and apply it: `sudo kubectl apply -f painel.yaml`',
  'O limite protege os vizinhos de um programa que cresce sem parar. Curto demais, ele derruba quem está saudável. Meça antes de escolher.':
    'The limit protects the neighbors from a program that grows nonstop. Set too low, it takes down a healthy one. Measure before you choose.',
  [`#!/usr/bin/env python3
# Soma as vendas do dia e grava o resumo
import csv

total = 0
vendas = 0
with open("/home/ana/vendas.csv") as f:
    for linha in csv.DictReader(f):
        total += float(linha["valor"])
        vendas += 1

with open("/home/ana/resumo.txt", "w") as f:
    f.write(f"{vendas} vendas, total R$ {total:.2f}\\n")
print("resumo pronto")
`]: `#!/usr/bin/env python3
# Adds up the sales of the day and saves the summary
import csv

total = 0
vendas = 0
with open("/home/ana/vendas.csv") as f:
    for linha in csv.DictReader(f):
        total += float(linha["valor"])
        vendas += 1

with open("/home/ana/resumo.txt", "w") as f:
    f.write(f"{vendas} sales, total R$ {total:.2f}\\n")
print("summary ready")
`,
  'O site caiu': 'The website is down',
  'Alguém mexeu na configuração ontem à noite e a loja amanheceu fora do ar.':
    'Someone touched the configuration last night, and this morning the store was offline.',
  'Comece perguntando ao sistema o que houve com o serviço: `systemctl status nginx`':
    'Start by asking the system what happened to the service: `systemctl status nginx`',
  'O nginx sabe conferir a própria configuração: `sudo nginx -t`. Ele diz o arquivo e a linha.':
    'nginx can check its own configuration: `sudo nginx -t`. It tells you the file and the line.',
  'Toda instrução termina com ponto e vírgula. Abra com `sudo nano /etc/nginx/sites-enabled/default` e olhe a linha do listen.':
    'Every instruction ends with a semicolon. Open it with `sudo nano /etc/nginx/sites-enabled/default` and look at the listen line.',
  'Corrigiu? O serviço ainda está parado: `sudo systemctl restart nginx`':
    'Fixed it? The service is still stopped: `sudo systemctl restart nginx`',
  'Rode sudo nginx -t antes de reiniciar. Se houver erro, o site antigo continua no ar enquanto você corrige.':
    "Run sudo nginx -t before restarting. If there's an error, the old website stays up while you fix it.",
  'Acesso negado': 'Access denied',
  'O site responde, mas todo mundo vê "403 Forbidden".':
    'The website answers, but everyone sees "403 Forbidden".',
  'Veja o que o próprio servidor recebe: `curl localhost`':
    'See what the server itself gets: `curl localhost`',
  'O nginx anota os erros: `sudo tail /var/log/nginx/error.log`':
    'nginx writes down its errors: `sudo tail /var/log/nginx/error.log`',
  'Compare as permissões: `ls -l /var/www/html`. O nginx roda com outro usuário e precisa poder ler.':
    'Compare the permissions: `ls -l /var/www/html`. nginx runs as another user and needs to be able to read.',
  '644 quer dizer que o dono escreve e todos leem: `sudo chmod 644 /var/www/html/index.html`':
    '644 means the owner writes and everyone reads: `sudo chmod 644 /var/www/html/index.html`',
  'Arquivos de site costumam ser 644 e pastas 755. Evite 777: ele deixa qualquer programa alterar a sua página.':
    'Website files are usually 644 and folders 755. Avoid 777: it lets any program change your page.',
  'Só funciona de dentro': 'Only works from inside',
  'No servidor o site abre. De qualquer outro computador, a página nunca carrega.':
    'On the server, the website opens. From any other computer, the page never loads.',
  'Confirme que o site está vivo: `curl localhost`':
    'Confirm that the website is alive: `curl localhost`',
  'Se funciona por dentro e demora por fora, algo está barrando no caminho. Veja: `sudo ufw status`':
    'If it works from inside and hangs from outside, something is blocking the way. Check: `sudo ufw status`',
  'O site usa a porta 80, e ela não está na lista.':
    "The website uses port 80, and it isn't on the list.",
  'Libere: `sudo ufw allow 80/tcp`': 'Allow it: `sudo ufw allow 80/tcp`',
  'Conexão recusada quer dizer que ninguém escuta na porta. Tempo esgotado quase sempre é firewall.':
    'Connection refused means nobody is listening on the port. A timeout is almost always a firewall.',
  'Porta ocupada': 'Port in use',
  'Depois de reiniciar, a loja sumiu e no lugar dela aparece uma página de teste.':
    'After a restart, the store vanished and a test page shows up in its place.',
  'O nginx tentou subir e não conseguiu. Veja o motivo: `journalctl -u nginx`':
    "nginx tried to start and couldn't. See why: `journalctl -u nginx`",
  'Só um programa por vez pode usar uma porta. Descubra quem está na 80: `sudo ss -tulpn`':
    "Only one program at a time can use a port. Find out who's on 80: `sudo ss -tulpn`",
  'docker-proxy é um contêiner. Qual deles? `sudo docker ps`':
    'docker-proxy is a container. Which one? `sudo docker ps`',
  'Tire o contêiner de teste com `sudo docker rm -f teste` e ligue o site: `sudo systemctl start nginx`':
    'Remove the test container with `sudo docker rm -f teste` and start the website: `sudo systemctl start nginx`',
  'O contêiner tinha --restart always, então voltaria a cada partida. Por isso apagar é melhor do que só parar.':
    "The container had --restart always, so it would come back at every boot. That's why deleting it beats just stopping it.",
  'Disco cheio': 'Disk full',
  'O banco de dados parou e nenhum programa consegue gravar nada.':
    'The database stopped and no program can write anything.',
  '[debug] carrinho atualizado\n': '[debug] cart updated\n',
  'venda 1021 R$ 34,00\nvenda 1022 R$ 12,50\n': 'sale 1021 R$ 34.00\nsale 1022 R$ 12.50\n',
  'Veja quanto sobra em cada disco: `df -h`': 'See how much is left on each disk: `df -h`',
  'Siga o tamanho pasta por pasta: `sudo du -sh /var/*`, depois entre na maior.':
    'Follow the size folder by folder: `sudo du -sh /var/*`, then go into the biggest one.',
  'O culpado está em /var/log. Liste com tamanhos: `ls -lhS /var/log/loja`':
    'The culprit is in /var/log. List it with sizes: `ls -lhS /var/log/loja`',
  'Esvazie só o arquivo de debug: `sudo truncate -s 0 /var/log/loja/debug.log`. Depois ligue o banco: `sudo systemctl start postgresql`':
    'Empty only the debug file: `sudo truncate -s 0 /var/log/loja/debug.log`. Then start the database: `sudo systemctl start postgresql`',
  'Logs crescem para sempre se ninguém cuidar. O logrotate corta e compacta os antigos sozinho.':
    'Logs grow forever if nobody looks after them. logrotate trims and compresses the old ones by itself.',
  'O nginx está no ar, mas o painel atrás dele não abre.':
    "nginx is up, but the dashboard behind it won't open.",
  '502 quer dizer que o nginx repassou o pedido e ninguém respondeu. Para onde ele repassa? `grep proxy_pass /etc/nginx/sites-enabled/default`':
    '502 means nginx passed the request along and nobody answered. Where does it pass it to? `grep proxy_pass /etc/nginx/sites-enabled/default`',
  'Tem alguém na porta 3000? `sudo ss -tulpn`': 'Is anyone on port 3000? `sudo ss -tulpn`',
  'O painel roda em um contêiner. Mostre também os parados: `sudo docker ps -a`':
    'The dashboard runs in a container. Show the stopped ones too: `sudo docker ps -a`',
  'Ligue de novo: `sudo docker start painel`': 'Start it again: `sudo docker start painel`',
  'Ele caiu porque a máquina reiniciou e o contêiner não tinha --restart always.':
    "It went down because the machine restarted and the container didn't have --restart always.",
  'A IA ficou lenta': 'The AI got slow',
  'Depois de uma atualização, o modelo passou de 44 para 6 tokens por segundo.':
    'After an update, the model dropped from 44 to 6 tokens per second.',
  'Rode o modelo e veja onde ele está: `ollama run llama3.1:8b oi` e depois `ollama ps`':
    'Run the model and see where it is: `ollama run llama3.1:8b hi` and then `ollama ps`',
  '100% CPU: ele não está usando a placa. O sistema enxerga ela? `nvidia-smi`':
    "100% CPU: it isn't using the card. Can the system see it? `nvidia-smi`",
  'O driver sumiu na atualização. Instale de novo: `sudo ubuntu-drivers install`':
    'The driver vanished in the update. Install it again: `sudo ubuntu-drivers install`',
  'Reinicie com `sudo reboot`, converse com o modelo e confirme em `ollama ps` que está 100% GPU.':
    "Restart with `sudo reboot`, chat with the model and confirm in `ollama ps` that it's 100% GPU.",
  'ollama run llama3.1:8b oi': 'ollama run llama3.1:8b hi',
  'O driver precisa combinar com a versão do kernel. Depois de atualizar o sistema, confira o nvidia-smi.':
    'The driver has to match the kernel version. After updating the system, check nvidia-smi.',
  'O backup que nunca rodou': 'The backup that never ran',
  'O backup está agendado há meses, mas a pasta está vazia.':
    'The backup has been scheduled for months, but the folder is empty.',
  'Veja o que está agendado: `sudo crontab -l`': "See what's scheduled: `sudo crontab -l`",
  'O cron anota o que tentou fazer: `journalctl -u cron`':
    'cron writes down what it tried to do: `journalctl -u cron`',
  'Permission denied em um script quase sempre é falta da permissão de execução: `ls -l /usr/local/bin`':
    'Permission denied on a script is almost always a missing execute permission: `ls -l /usr/local/bin`',
  'Corrija com `sudo chmod +x /usr/local/bin/backup.sh` e teste agora: `sudo /usr/local/bin/backup.sh`':
    'Fix it with `sudo chmod +x /usr/local/bin/backup.sh` and test it now: `sudo /usr/local/bin/backup.sh`',
  'Teste o backup no dia em que criar, e tente abrir uma cópia de vez em quando.':
    'Test the backup the day you create it, and try opening a copy every now and then.',
  'Um disco do espelho morreu': 'A mirror drive died',
  'A nuvem da família continua no ar, mas só um dos discos está segurando tudo. Um disco novo já foi colocado no lugar.':
    'The family cloud is still up, but only one of the drives is holding everything. A new drive is already in place.',
  'Veja como está o espelho: `cat /proc/mdstat`. [U_] quer dizer que falta um.':
    'See how the mirror is doing: `cat /proc/mdstat`. [U_] means one is missing.',
  'Mais detalhes: `sudo mdadm --detail /dev/md0`': 'More details: `sudo mdadm --detail /dev/md0`',
  'Ache o disco novo, que aparece sem nada dentro: `lsblk`':
    'Find the new drive, which shows up with nothing inside: `lsblk`',
  'Coloque ele no espelho: `sudo mdadm --manage /dev/md0 --add /dev/sdc`. Não formate nada: os dados bons estão no outro.':
    "Add it to the mirror: `sudo mdadm --manage /dev/md0 --add /dev/sdc`. Don't format anything: the good data is on the other one.",
  'O espelho compra tempo para trocar o disco, e só. Enquanto ele copia, um segundo defeito leva tudo: tenha backup.':
    "A mirror buys you time to replace the drive, and that's all. While it copies, a second failure takes everything: keep a backup.",
  'Processador no talo': 'Processor maxed out',
  'O servidor está quente e lento, e ninguém sabe que programa é aquele.':
    'The server is hot and slow, and nobody knows what that program is.',
  'ELF minerador\n': 'ELF miner\n',
  'Quem está usando o processador? `top`': "Who's using the processor? `top`",
  'O programa mora em uma pasta escondida dentro de /tmp. Isso não é do sistema: `ls -la /tmp`':
    "The program lives in a hidden folder inside /tmp. That's not part of the system: `ls -la /tmp`",
  'Encerre com `kill` e o número do PID. Se ele voltar depois de um tempo, alguma coisa liga ele de novo.':
    'End it with `kill` and the PID number. If it comes back after a while, something is starting it again.',
  'Veja os agendamentos: `crontab -l`. Apague a tarefa com `crontab -r`, a pasta com `rm -r /tmp/.x` e o processo com `kill`.':
    'Check the schedule: `crontab -l`. Delete the task with `crontab -r`, the folder with `rm -r /tmp/.x` and the process with `kill`.',
  'Alguém entrou com a senha do usuário: está em journalctl -u ssh. O próximo passo real é trocar senha por chave SSH e reinstalar o servidor.':
    "Someone got in with the user's password: it's in journalctl -u ssh. The real next step is to switch from passwords to an SSH key and reinstall the server.",
  'O commit de sexta-feira': 'The Friday commit',
  'Alguém atualizou a página na sexta à tarde e a loja ficou em branco. A pasta do site está no git.':
    'Someone updated the page on Friday afternoon and the store went blank. The website folder is in git.',
  'git commit -m "Página da loja"': 'git commit -m "Store page"',
  'git commit -m "Libera o site para os buscadores"':
    'git commit -m "Open the site to search engines"',
  'git commit -am "ajustes finais"': 'git commit -am "final tweaks"',
  'Entre na pasta do site e veja o que mudou por último: `cd /var/www/html` e depois `git log --oneline`':
    'Go into the website folder and see what changed last: `cd /var/www/html` and then `git log --oneline`',
  'O que o último commit fez? `git show`. As linhas com - são as que ele apagou.':
    'What did the last commit do? `git show`. The lines with - are the ones it deleted.',
  'O git revert cria um commit novo que desfaz outro, sem apagar a história.':
    'git revert creates a new commit that undoes another one, without erasing history.',
  'Desfaça o último: `git revert HEAD`': 'Undo the last one: `git revert HEAD`',
  'Commits pequenos e com mensagem clara deixam fácil achar e desfazer um erro. "ajustes finais" não ajudou ninguém.':
    'Small commits with a clear message make it easy to find and undo a mistake. "final tweaks" didn\'t help anyone.',
  'O relatório quebrou': 'The report broke',
  'O programa em Python que soma as vendas do dia parou de funcionar hoje de manhã.':
    "The Python program that adds up the day's sales stopped working this morning.",
  'Rode e leia o erro até o fim: `python3 relatorio.py`':
    'Run it and read the error to the end: `python3 relatorio.py`',
  'A última linha diz o que houve, e a de cima mostra onde: o float() recebeu um texto vazio.':
    'The last line says what happened, and the one above shows where: float() got empty text.',
  'De onde veio esse vazio? `cat vendas.csv`. O pedido 1023 está sem valor.':
    'Where did that blank come from? `cat vendas.csv`. Order 1023 has no value.',
  'Abra com `vim relatorio.py` e troque `float(linha["valor"])` por `float(linha["valor"] or 0)`. Salve com :wq e rode de novo.':
    'Open it with `vim relatorio.py` and change `float(linha["valor"])` to `float(linha["valor"] or 0)`. Save with :wq and run it again.',
  'Dados que vêm de fora sempre têm surpresas. Um bom programa trata o campo vazio em vez de confiar que ele nunca aparece.':
    'Data from outside always has surprises. A good program handles the empty field instead of trusting it will never show up.',
  'O painel que não abre': "The dashboard that won't open",
  'O contêiner do painel está rodando, mas a página não carrega na porta 3000.':
    "The dashboard container is running, but the page doesn't load on port 3000.",
  'Ele está mesmo de pé? `sudo docker ps`': 'Is it really up? `sudo docker ps`',
  'Olhe a coluna PORTS. O número da esquerda é a porta do servidor, e o da direita é a de dentro do contêiner.':
    "Look at the PORTS column. The number on the left is the server's port, and the one on the right is the port inside the container.",
  'Em que porta o programa atende lá dentro? Ele conta ao ligar: `sudo docker logs painel`':
    'Which port does the program answer on in there? It says so when it starts: `sudo docker logs painel`',
  'Não dá para trocar a porta de um contêiner pronto. Apague com `sudo docker rm -f painel` e crie de novo: `sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana`':
    "You can't change the port of an existing container. Delete it with `sudo docker rm -f painel` and create it again: `sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana`",
  'No -p, a ordem é sempre servidor:contêiner. A página de cada imagem diz qual porta o programa usa por dentro.':
    "In -p, the order is always server:container. Each image's page says which port the program uses inside.",
  'O banco que cai ao ligar': "The database that won't stay up",
  'O banco de dados da loja sobe e cai em seguida, toda vez.':
    "The store's database starts and crashes right after, every time.",
  'Mostre também os contêineres parados: `sudo docker ps -a`':
    'Show the stopped containers too: `sudo docker ps -a`',
  'Todo contêiner guarda o que o programa disse antes de cair: `sudo docker logs loja-banco-1`':
    'Every container keeps what the program said before crashing: `sudo docker logs loja-banco-1`',
  'Falta uma variável de ambiente. O arquivo está em ~/loja: `cd loja` e depois `cat compose.yaml`':
    'An environment variable is missing. The file is in ~/loja: `cd loja` and then `cat compose.yaml`',
  'Abra com `nano compose.yaml` e ponha, abaixo de image, `    environment:` e na linha seguinte `      POSTGRES_PASSWORD: uma-senha`. Depois: `sudo docker compose up -d`':
    'Open it with `nano compose.yaml` and add, below image, `    environment:` and on the next line `      POSTGRES_PASSWORD: a-password`. Then: `sudo docker compose up -d`',
  'Quando um contêiner cai, o docker logs quase sempre conta o motivo. Imagens de banco pedem a senha inicial em uma variável de ambiente.':
    'When a container crashes, docker logs almost always tells you why. Database images ask for the initial password in an environment variable.',
  'As fotos sumiram': 'The photos are gone',
  'Alguém recriou o contêiner da nuvem da família para atualizar, e ela voltou vazia.':
    'Someone recreated the family cloud container to update it, and it came back empty.',
  'Onde este contêiner guarda os dados? Procure Mounts em `sudo docker inspect nuvem`':
    'Where does this container keep its data? Look for Mounts in `sudo docker inspect nuvem`',
  'Mounts está vazio: ele foi criado sem o -v. Será que o volume antigo ainda existe? `sudo docker volume ls`':
    'Mounts is empty: it was created without -v. Could the old volume still exist? `sudo docker volume ls`',
  'Confira o que há nele: `sudo docker run --rm -v nuvem_dados:/dados debian ls /dados/fotos`':
    "Check what's in it: `sudo docker run --rm -v nuvem_dados:/dados debian ls /dados/fotos`",
  'Recrie com o volume no lugar certo: `sudo docker rm -f nuvem` e `sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud`':
    'Recreate it with the volume in the right place: `sudo docker rm -f nuvem` and `sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud`',
  'Contêiner é descartável, volume não. Com um compose.yaml, o -v fica escrito e ninguém esquece dele na próxima atualização.':
    "Containers are disposable, volumes aren't. With a compose.yaml, the -v is written down and nobody forgets it in the next update.",
  'O site não atualiza': "The website won't update",
  'O horário da loja mudou no arquivo, mas quem abre o site continua vendo o antigo.':
    "The store's hours changed in the file, but anyone who opens the website still sees the old ones.",
  "sed -i 's/das 7h às 19h/das 6h às 20h/' index.html":
    "sed -i 's/from 7 am to 7 pm/from 6 am to 8 pm/' index.html",
  'Compare o arquivo com o que o site entrega: `cat loja/index.html` e `curl localhost`':
    'Compare the file with what the website serves: `cat loja/index.html` and `curl localhost`',
  'Este contêiner não usa a pasta: a página foi copiada para dentro da imagem. Veja a receita: `cat loja/Dockerfile`':
    "This container doesn't use the folder: the page was copied into the image. See the recipe: `cat loja/Dockerfile`",
  'Construa a imagem de novo, com o arquivo atual: `sudo docker build -t loja loja`. Ela muda, mas o contêiner antigo continua com a versão antiga.':
    'Build the image again, with the current file: `sudo docker build -t loja loja`. It changes, but the old container stays on the old version.',
  'Troque o contêiner: `sudo docker rm -f loja` e `sudo docker run -d --name loja -p 80:80 --restart always loja`':
    'Replace the container: `sudo docker rm -f loja` and `sudo docker run -d --name loja -p 80:80 --restart always loja`',
  'O arquivo vira imagem no build, e a imagem vira contêiner no run. Mudou o arquivo, refaça os dois passos.':
    'The file becomes an image at build, and the image becomes a container at run. If the file changed, redo both steps.',
  'O contêiner sem placa': 'The container with no card',
  'A IA foi para um contêiner e ficou lenta. A placa de vídeo está boa e o driver funciona.':
    'The AI moved to a container and got slow. The graphics card is fine and the driver works.',
  'Converse e veja onde o modelo está: `sudo docker exec ollama ollama run llama3.1:8b oi` e depois `sudo docker exec ollama ollama ps`':
    'Chat and see where the model is: `sudo docker exec ollama ollama run llama3.1:8b hi` and then `sudo docker exec ollama ollama ps`',
  'A placa funciona no servidor? `nvidia-smi`. E o Ollama, o que ele achou ao ligar? `sudo docker logs ollama`':
    'Does the card work on the server? `nvidia-smi`. And Ollama, what did it find when it started? `sudo docker logs ollama`',
  'Um contêiner só recebe a placa se você pedir no docker run, com --gpus=all. Os modelos estão em um volume: `sudo docker volume ls`':
    'A container only gets the card if you ask for it in docker run, with --gpus=all. The models are in a volume: `sudo docker volume ls`',
  'Recrie com a placa: `sudo docker rm -f ollama` e `sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama`. Depois converse e confira o ollama ps.':
    'Recreate it with the card: `sudo docker rm -f ollama` and `sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama`. Then chat and check ollama ps.',
  'O contêiner não vê as peças da máquina por padrão. Como os modelos estavam em um volume, recriar não baixou nada de novo.':
    "A container doesn't see the machine's parts by default. Since the models were in a volume, recreating it didn't download anything again.",
  'Dois contêineres que não se acham': "Two containers that can't find each other",
  'A nuvem e o banco estão no ar, cada um no seu contêiner, mas a página mostra erro interno.':
    'The cloud and the database are up, each in its own container, but the page shows an internal error.',
  'Vá para a pasta e veja se os dois estão de pé: `cd nuvem` e `sudo docker compose ps`':
    'Go to the folder and see if both are up: `cd nuvem` and `sudo docker compose ps`',
  'O que a nuvem reclama? `sudo docker compose logs nuvem`':
    'What is the cloud complaining about? `sudo docker compose logs nuvem`',
  'Ela procura o banco em localhost. Dentro de um contêiner, localhost é o próprio contêiner. No compose, um acha o outro pelo nome do serviço.':
    'It looks for the database at localhost. Inside a container, localhost is the container itself. In compose, one finds the other by the service name.',
  'Troque o endereço: `nano compose.yaml`, com POSTGRES_HOST: banco. Depois aplique: `sudo docker compose up -d`':
    'Change the address: `nano compose.yaml`, with POSTGRES_HOST: banco. Then apply it: `sudo docker compose up -d`',
  'O compose cria uma rede para o projeto, e nela cada serviço atende pelo próprio nome. Por isso o banco nem precisa abrir porta para fora.':
    "compose creates a network for the project, and on it each service answers to its own name. That's why the database doesn't even need to open a port to the outside.",
  'Memória RAM': 'RAM',
  'SSD M.2': 'M.2 SSD',
  'Um quadradinho de metal de uns 4 cm.': 'A little metal square about 4 cm wide.',
  'A tampa de metal espalha o calor para o cooler. Embaixo ficam os contatos que encostam no soquete.':
    'The metal lid spreads the heat to the cooler. Underneath are the contacts that touch the socket.',
  'Placa de rede': 'Network card',
  'Dois pentes compridos e finos, com contatos dourados na borda.':
    'Two long, thin sticks with gold contacts along the edge.',
  'Os pentes vão em pé, em dupla. O recorte entre os contatos impede encaixar ao contrário.':
    'The sticks stand upright, in pairs. The notch between the contacts keeps them from going in backward.',
  'Placa Wi-Fi': 'Wi-Fi card',
  'Uma plaquinha do tamanho de um chiclete, deitada na placa-mãe.':
    'A little board the size of a stick of gum, lying flat on the motherboard.',
  'Ele encaixa direto na placa-mãe, sem cabo. Os quadrados pretos são os chips que guardam os dados.':
    'It plugs straight into the motherboard, no cable. The black squares are the chips that hold the data.',
  Bateria: 'Battery',
  'Uma caixa pesada de metal, com um círculo grande na tampa.':
    'A heavy metal box with a big circle on the lid.',
  'Dentro há discos girando e uma agulha que lê. Por isso é grande, barato por terabyte e mais lento.':
    "Inside are spinning platters and a needle that reads them. That's why it's big, cheap per terabyte and slower.",
  'Leitor de cartão': 'Card reader',
  'Uma caixinha fina e leve, com dois conectores chatos na borda.':
    'A thin, light little box with two flat connectors on the edge.',
  'Tem o tamanho de um disco de notebook e usa dois cabos: um de dados e um de energia.':
    "It's the size of a laptop drive and uses two cables: one for data and one for power.",
  'A maior placa de encaixe, com ventoinhas e saídas de vídeo atrás.':
    'The biggest add-in card, with fans and video outputs on the back.',
  'Ela tem processador, memória e refrigeração próprios. É quase um segundo computador.':
    "It has its own processor, memory and cooling. It's almost a second computer.",
  'Cooler do processador': 'Processor cooler',
  'Ventoinha do gabinete': 'Case fan',
  'Um bloco alto de lâminas de metal com uma ventoinha no meio.':
    'A tall block of metal fins with a fan in the middle.',
  'Os tubos de cobre levam o calor até as lâminas, e a ventoinha empurra o ar por elas.':
    'The copper tubes carry the heat to the fins, and the fan pushes air through them.',
  'Water cooler': 'Liquid cooler',
  'Cooler torre': 'Tower cooler',
  'Um bloco redondo ligado por duas mangueiras a um radiador.':
    'A round block connected by two hoses to a radiator.',
  'A bomba leva a água quente do processador até o radiador, onde as ventoinhas esfriam.':
    'The pump moves hot water from the processor to the radiator, where the fans cool it.',
  'Uma caixa preta com grade e ventoinha, no chão do gabinete.':
    'A black box with a grille and a fan, at the bottom of the case.',
  'Transforma os 127 ou 220 V da tomada em 12 V, que é o que as peças usam.':
    'Turns the 127 or 220 V from the outlet into 12 V, which is what the parts use.',
  'Uma placa pequena com um dissipador e portas de rede na ponta.':
    'A small card with a heatsink and network ports at the end.',
  'Troca a rede de 1 ou 2,5 Gb/s da placa-mãe por uma de 10. Útil em servidor de arquivos e em cluster.':
    "Swaps the motherboard's 1 or 2.5 Gb/s network for a 10 Gb/s one. Useful in file servers and clusters.",
  'A placa grande, cheia de encaixes, que ocupa quase todo o fundo.':
    'The big board, full of slots, that fills almost the whole back of the case.',
  'Todas as outras peças se ligam nela. O soquete dela decide qual processador você pode usar.':
    'All the other parts connect to it. Its socket decides which processor you can use.',
  'Alto-falante': 'Speaker',
  'Uma ventoinha redonda e baixa sobre um miolo de cobre.':
    'A low, round fan on top of a copper core.',
  'É o modelo simples que vem na caixa de alguns processadores. Serve para os de até uns 65 W.':
    "It's the simple model that comes in the box with some processors. Good for ones up to about 65 W.",
  'O processador': 'The processor',
  'O SSD M.2': 'The M.2 SSD',
  'A bateria': 'The battery',
  'A memória RAM': 'The RAM',
  'O que vai neste encaixe?': 'What goes in this slot?',
  'Um quadrado cheio de contatos, no alto da placa-mãe.':
    'A square full of contacts, near the top of the motherboard.',
  'É o soquete. AM5, AM4 e LGA1700 têm formatos diferentes, para ninguém encaixar o processador errado.':
    "It's the socket. AM5, AM4 and LGA1700 have different shapes, so nobody can install the wrong processor.",
  'A placa de vídeo': 'The graphics card',
  'O cabo SATA': 'The SATA cable',
  'O que vai nestes encaixes?': 'What goes in these slots?',
  'Quatro ranhuras compridas ao lado do processador.': 'Four long slots next to the processor.',
  'Com dois pentes, use os slots alternados, em geral o segundo e o quarto. Assim a placa lê os dois ao mesmo tempo.':
    'With two sticks, use alternating slots, usually the second and the fourth. That way the board reads both at once.',
  'O HD': 'The hard drive',
  'A fonte': 'The power supply',
  'Uma ranhura larga, deitada no meio da placa-mãe, com reforço de metal.':
    'A wide slot, lying across the middle of the motherboard, with metal reinforcement.',
  'É o PCIe x16, o mais largo. O reforço existe porque a placa de vídeo é pesada.':
    "It's the PCIe x16 slot, the widest one. The reinforcement is there because graphics cards are heavy.",
  'A placa de rede': 'The network card',
  'Um conector pequeno e baixo, com lugar para um parafuso mais adiante.':
    'A small, low connector, with a spot for a screw a little farther along.',
  'Ele fica perto do processador porque fala direto com ele, pelo PCIe. Daí vem a velocidade do NVMe.':
    "It sits near the processor because it talks straight to it, over PCIe. That's where NVMe gets its speed.",
  'Energia da placa de vídeo': 'Graphics card power',
  'Dados do SSD': 'SSD data',
  'Que cabo é este?': 'What cable is this?',
  'O conector mais largo de todos, com 24 pinos.': 'The widest connector of all, with 24 pins.',
  'Sai da fonte e alimenta quase tudo o que está na placa-mãe. Sem ele, nada acende.':
    'It comes from the power supply and feeds almost everything on the motherboard. Without it, nothing lights up.',
  'Energia do SSD': 'SSD power',
  'Um conector de 8 pinos no canto de cima da placa-mãe.':
    'An 8-pin connector in the top corner of the motherboard.',
  'Parece o da placa de vídeo, mas os recortes são outros. É o cabo mais esquecido em uma primeira montagem.':
    "It looks like the graphics card's, but the notches are different. It's the most forgotten cable in a first build.",
  'Um cabo fino e chato, com sete contatos, da placa-mãe até o disco.':
    'A thin, flat cable with seven contacts, from the motherboard to the drive.',
  'É o SATA de dados. O de energia é o mais largo, e vem da fonte.':
    "It's the SATA data cable. The power one is wider and comes from the power supply.",
  'Um conector chato com 15 contatos, que vem da fonte até o disco.':
    'A flat connector with 15 contacts, running from the power supply to the drive.',
  'No SATA, o conector largo é o de energia. Os dois têm um cantinho em L, para não entrar virado.':
    "On SATA, the wide connector is power. Both have a little L-shaped corner so they can't go in upside down.",
  'Um conector de 8 pinos que vai na lateral da placa de vídeo.':
    'An 8-pin connector that goes into the side of the graphics card.',
  'O slot entrega só 75 W. O que passar disso vem por este cabo.':
    'The slot only delivers 75 W. Anything beyond that comes through this cable.',
  'Um conector pequeno, de 4 pinos em linha, perto do processador.':
    'A small connector, 4 pins in a row, near the processor.',
  'Vai no CPU_FAN. A placa-mãe mede a rotação por ele e se recusa a seguir se a ventoinha não girar.':
    "It goes on CPU_FAN. The motherboard reads the fan speed through it and refuses to continue if the fan isn't spinning.",
  'Desliga depois de três minutos': 'Shuts off after three minutes',
  '“Ele liga, abre tudo, e uns minutos depois apaga de repente. Se eu ligar logo em seguida, apaga ainda mais rápido.”':
    '“It turns on, everything opens, and a few minutes later it suddenly dies. If I turn it right back on, it dies even faster.”',
  'Ligou e mostrou imagem. Em três minutos, desligou sozinho.':
    'It turned on and showed a picture. Three minutes later, it shut itself off.',
  'Ver a temperatura na BIOS': 'Check the temperature in the BIOS',
  'Processador: 71 °C, subindo. 84 °C. 97 °C. Apagou.':
    'Processor: 71 °C and rising. 84 °C. 97 °C. It shut off.',
  'Olhar as ventoinhas com a máquina ligada': "Look at the fans while it's running",
  'As da placa de vídeo param e voltam, o normal. A do cooler do processador não gira.':
    "The graphics card fans stop and start, which is normal. The processor cooler fan isn't spinning.",
  'Medir a fonte': 'Test the power supply',
  '12,1 V sem carga e 12,0 V com carga. Dentro do esperado.':
    '12.1 V with no load and 12.0 V under load. Within the expected range.',
  'Passar o teste de memória': 'Run a memory test',
  'Não terminou: a máquina apagou antes.': "It didn't finish: the machine shut off first.",
  'Desligar por temperatura é proteção. O padrão entrega: quente, ele cai mais cedo. A ventoinha estava boa, só sem o cabo.':
    "Shutting off from heat is a safety feature. The pattern gives it away: when it's hot, it dies sooner. The fan was fine, just unplugged.",
  'Apita e não passa daí': 'Beeps and goes no further',
  '“Limpei a poeira por dentro. Agora as ventoinhas giram, a tela fica preta e ele apita três vezes.”':
    '“I cleaned out the dust. Now the fans spin, the screen stays black and it beeps three times.”',
  'Tudo gira. A tela fica preta. Três bipes longos.':
    'Everything spins. The screen stays black. Three long beeps.',
  'Ler o manual da placa-mãe': 'Read the motherboard manual',
  'Três bipes longos: memória não detectada. A luz DRAM fica acesa.':
    'Three long beeps: no memory detected. The DRAM light stays on.',
  '12,1 V. Dentro do esperado.': '12.1 V. Within the expected range.',
  'Testar outro monitor': 'Try another monitor',
  'Também fica preto.': 'It stays black too.',
  'Olhar os pentes de perto': 'Look closely at the sticks',
  'Um dos lados está mais alto, e a trava não fechou.':
    "One side is sitting higher, and the latch didn't close.",
  'Memória mal encaixada é a causa mais comum depois de uma limpeza. O pente só está no lugar quando as travas fecham com um clique.':
    'Badly seated memory is the most common cause after a cleaning. A stick is only in place when the latches click shut.',
  'Nem sinal de vida': 'No sign of life',
  '“Caiu um raio aqui perto. Depois disso, aperto o botão e não acontece nada.”':
    '“Lightning struck nearby. Since then, I press the button and nothing happens.”',
  'Nada. Nenhuma luz, nenhum som.': 'Nothing. No lights, no sound.',
  'Testar a tomada com um abajur': 'Test the outlet with a lamp',
  'O abajur acende. A tomada está boa.': 'The lamp lights up. The outlet is fine.',
  'Conferir a chave atrás da fonte': 'Check the switch on the power supply',
  'Está na posição ligada.': "It's in the on position.",
  'Ligar o botão direto na placa, com uma chave de fenda':
    'Bridge the power button pins on the board with a screwdriver',
  'Também não acontece nada. O botão não é o problema.':
    "Still nothing. The button isn't the problem.",
  'Medir a fonte fora da máquina': 'Test the power supply outside the machine',
  '0 V em todos os fios. Ela nem tenta ligar.': "0 V on every wire. It doesn't even try to start.",
  'Sem nenhuma luz, comece pela energia: tomada, chave, cabo e fonte. Um nobreak ou um filtro de linha decente protege contra a próxima.':
    'With no lights at all, start with the power: outlet, switch, cable and power supply. A UPS or a decent surge protector guards against the next one.',
  'Liga, mas a tela fica preta': 'Turns on, but the screen stays black',
  '“Coloquei a placa de vídeo nova. Tudo gira, menos ela, e o monitor diz que não tem sinal.”':
    "“I put in the new graphics card. Everything spins except the card, and the monitor says there's no signal.”",
  'As ventoinhas do gabinete giram. O monitor diz “sem sinal”.':
    'The case fans spin. The monitor says “no signal”.',
  'Pôr o monitor na saída da placa-mãe': 'Plug the monitor into the motherboard output',
  'Apareceu imagem. O resto da máquina está funcionando.':
    'A picture showed up. The rest of the machine is working.',
  'Olhar as luzes da placa-mãe': 'Look at the motherboard lights',
  'A luz VGA fica acesa.': 'The VGA light stays on.',
  'Encostar a mão na placa de vídeo': 'Touch the graphics card',
  'Fria e parada, sem nenhuma luz.': 'Cold and still, with no lights.',
  '12,1 V, com folga de potência.': '12.1 V, with power to spare.',
  'Se a imagem sai pela placa-mãe, o problema está na placa de vídeo ou no que chega até ela. Placas acima de 75 W não ligam só com o slot.':
    "If the motherboard output gives a picture, the problem is the graphics card or whatever feeds it. Cards above 75 W won't start on the slot alone.",
  'Nenhum sistema encontrado': 'No system found',
  '“Mudei o computador de mesa. Agora ele diz que não tem sistema para carregar. Perdi tudo?”':
    "“I moved the computer to another desk. Now it says there's no system to load. Did I lose everything?”",
  'Aparece a marca da placa-mãe e depois: No bootable device found.':
    'The motherboard logo appears, and then: No bootable device found.',
  'Abrir a BIOS': 'Open the BIOS',
  'Processador e memória aparecem. A lista de discos está vazia.':
    'The processor and memory show up. The drive list is empty.',
  'Encostar o ouvido e a mão no disco': 'Listen to the drive and touch it',
  'É um SSD: não faz barulho. Está morno, então recebe energia.':
    "It's an SSD, so it makes no noise. It's warm, so it's getting power.",
  'Ligar o disco em outro computador': 'Connect the drive to another computer',
  'Abriu normalmente. Os arquivos estão todos lá.': 'It opened normally. The files are all there.',
  'Nenhum erro.': 'No errors.',
  'Disco que some da BIOS nem sempre morreu. Antes de formatar ou comprar, troque o cabo: o SATA se solta com um tranco.':
    "A drive that vanishes from the BIOS isn't always dead. Before you format it or buy another, swap the cable: a bump can knock SATA loose.",
  'Reinicia só no meio do jogo': 'Restarts only in the middle of a game',
  '“Navegando, fica o dia inteiro ligado. É abrir um jogo pesado e ele reinicia, sem tela azul nem aviso.”':
    '“For browsing, it stays on all day. But open a heavy game and it restarts, with no blue screen and no warning.”',
  'Ligou e funciona. Ao abrir o jogo, reiniciou em 40 segundos.':
    'It turned on and works. When the game opened, it restarted within 40 seconds.',
  'Ver as temperaturas durante o jogo': 'Check the temperatures during the game',
  'Processador a 68 °C e placa de vídeo a 64 °C. Tudo normal.':
    'Processor at 68 °C and graphics card at 64 °C. All normal.',
  'Quatro voltas, nenhum erro.': 'Four passes, no errors.',
  'Medir a fonte durante o jogo': 'Test the power supply during the game',
  '12,1 V parado. No jogo, cai para 11,1 V e a máquina reinicia. O mínimo é 11,4 V.':
    '12.1 V at idle. In the game, it drops to 11.1 V and the machine restarts. The minimum is 11.4 V.',
  'Testar a placa de vídeo em outro computador': 'Test the graphics card in another computer',
  'Rodou o mesmo jogo por uma hora.': 'It ran the same game for an hour.',
  'Reiniciar sob carga, com temperatura boa, aponta para a energia. Uma fonte velha aguenta o dia a dia e cede nos picos.':
    'Restarting under load, with good temperatures, points to the power. An old power supply handles everyday use and gives out at the peaks.',
  'Metade da memória sumiu': 'Half the memory is gone',
  '“Comprei 32 GB e o sistema mostra 16. Já tirei e pus de volta duas vezes.”':
    "“I bought 32 GB and the system shows 16. I've already taken it out and put it back twice.”",
  'Ligou normalmente. A BIOS mostra 16 GB.': 'It turned on normally. The BIOS shows 16 GB.',
  'Trocar os pentes de lugar': 'Swap the sticks around',
  'O pente A funciona nos dois lugares. O pente B não aparece em nenhum.':
    "Stick A works in both slots. Stick B doesn't show up in either one.",
  'Usar só o pente B': 'Use only stick B',
  'Três bipes, tela preta.': 'Three beeps, black screen.',
  'Olhar os contatos dos slots': 'Look at the slot contacts',
  'Limpos e retos.': 'Clean and straight.',
  'Testar outro pente no mesmo slot': 'Try another stick in the same slot',
  'Funcionou. O slot está bom.': 'It worked. The slot is fine.',
  'Trocar de lugar separa peça de encaixe: se o defeito anda junto com o pente, a culpa é do pente. A garantia de memória costuma ser longa.':
    'Swapping places tells a bad part from a bad slot: if the fault follows the stick, the stick is to blame. Memory warranties tend to be long.',
  'Cabo: {0}': 'Cable: {0}',
  'A peça aparece na sua mão, em 3D. Diga o nome dela. Oito perguntas por rodada.':
    "The part appears in your hand, in 3D. Say what it's called. Eight questions per round.",
  'O que vai aqui?': 'What goes here?',
  'Um encaixe aceso ou um cabo solto. Diga para que serve.':
    "A lit-up slot or a loose cable. Say what it's for.",
  'Conferir o Mac': 'Check the Mac',
  'Mostra o chip, os núcleos e a memória. No Mac a memória é uma só, dividida entre o processador e a GPU.':
    'Shows the chip, the cores and the memory. A Mac has a single pool of memory, shared by the processor and the GPU.',
  'Instalar o Homebrew': 'Install Homebrew',
  'O macOS não tem um apt. O Homebrew é a loja do terminal que quase todo mundo usa. O curl baixa o instalador e o bash executa.':
    "macOS doesn't have apt. Homebrew is the terminal app store almost everyone uses. curl downloads the installer and bash runs it.",
  'Guardar o caminho do Homebrew': 'Save the Homebrew path',
  'Os programas dele ficam em /opt/homebrew, onde o terminal não procura. Esta linha no .zprofile resolve para as próximas vezes.':
    "Its programs live in /opt/homebrew, where the terminal doesn't look. This line in .zprofile fixes that from now on.",
  'Usar o caminho agora': 'Use the path now',
  'O .zprofile só é lido quando o terminal abre. O eval faz a mesma linha valer já.':
    'The .zprofile file is only read when the terminal opens. eval makes the same line work right away.',
  'Não deixar o Mac dormir': 'Keep the Mac awake',
  'Um servidor precisa ficar acordado. O autorestart religa o Mac quando a luz volta.':
    'A server has to stay awake. autorestart turns the Mac back on when the power returns.',
  'Instalar o Ollama': 'Install Ollama',
  'Este vai direto no macOS, sem Docker. Um contêiner no Mac não enxerga a GPU, e o modelo rodaria só no processador.':
    "This one goes straight on macOS, without Docker. A container on a Mac can't see the GPU, so the model would run on the processor alone.",
  'Ligar o Ollama': 'Start Ollama',
  'O brew services liga agora e de novo toda vez que você entrar na conta.':
    'brew services starts it now and again every time you log in.',
  'Instalar o uv': 'Install uv',
  'Ele roda programas em Python em um canto separado, sem misturar com o Python do sistema.':
    "It runs Python programs in their own corner, without mixing with the system's Python.",
  'Dar uma tela de conversa': 'Add a chat screen',
  'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama.':
    'Open WebUI is a page like the ones the famous assistants have, but connected to your Ollama.',
  'Conversar pela tela': 'Chat on the screen',
  'No Mac mini o navegador está na própria máquina, então localhost funciona.':
    'On the Mac mini the browser is on the same machine, so localhost works.',
  'Instalar o Docker Desktop': 'Install Docker Desktop',
  'Contêineres são um recurso do Linux, e o Mac não é Linux. O Docker Desktop resolve isso com uma máquina virtual escondida. O --cask instala aplicativos com janela. Em empresas grandes ele é pago.':
    "Containers are a Linux feature, and the Mac isn't Linux. Docker Desktop solves that with a hidden virtual machine. --cask installs apps that have windows. Large companies have to pay for it.",
  'Tentar usar': 'Try to use it',
  'Instalar não basta. Leia o erro: o comando existe, mas não acha ninguém do outro lado.':
    "Installing isn't enough. Read the error: the command exists, but nobody answers on the other end.",
  'Abrir o Docker Desktop': 'Open Docker Desktop',
  'É ele que liga o Linux. Se você fechar o aplicativo, os contêineres param junto.':
    "It's what starts Linux. If you close the app, the containers stop too.",
  'Ver o Linux escondido': 'See the hidden Linux',
  'Este contêiner só diz em que sistema está. Compare com uname -a fora dele, que responde Darwin.':
    "This container just says what system it's on. Compare it with uname -a outside the container, which answers Darwin.",
  'Criar a pasta do site': 'Create the website folder',
  'Ela fica no Mac, na sua pasta pessoal.': 'It lives on the Mac, in your home folder.',
  'Escrever a página': 'Write the page',
  'O > grava o texto no arquivo.': 'The > writes the text to the file.',
  "echo '<h1>Direto do Mac mini</h1>' > ~/site/index.html":
    "echo '<h1>Straight from the Mac mini</h1>' > ~/site/index.html",
  'Subir o site': 'Put the website online',
  'O -v mostra a pasta do Mac para o Linux do Docker, e o -p traz a porta 80 do contêiner para a 8080 do Mac.':
    "-v shows the Mac folder to Docker's Linux, and -p brings the container's port 80 to port 8080 on the Mac.",
  'O navegador está no próprio Mac, então localhost funciona.':
    'The browser is on the Mac itself, so localhost works.',
  'Liberar programas fechados': 'Allow proprietary software',
  'O Fedora só traz software livre. O RPM Fusion é o repositório que tem o driver da NVIDIA e a Steam.':
    'Fedora only ships open-source software. RPM Fusion is the repository that has the NVIDIA driver and Steam.',
  'Liberar programas não livres': 'Allow non-free software',
  'O Debian separa o que não é software livre, como o driver da NVIDIA. O sed troca um texto dentro do arquivo de repositórios.':
    "Debian keeps software that isn't open source separate, like the NVIDIA driver. sed swaps a piece of text inside the repository file.",
  'Ligar o repositório multilib': 'Turn on the multilib repository',
  'A Steam fica nele, e ele vem comentado com #. O sed tira o # só daquele bloco.':
    'Steam is in it, and it comes commented out with #. sed removes the # from that block only.',
  'O apt é a loja do {0}. O sudo na frente pede permissão de administrador.':
    "apt is {0}'s app store. The sudo in front asks for administrator permission.",
  'O pacman é a loja do Arch. -Sy baixa a lista do que existe.':
    "pacman is Arch's app store. -Sy downloads the list of what's available.",
  'Instalar o driver da NVIDIA': 'Install the NVIDIA driver',
  'Sem o driver, o Linux vê a placa mas não consegue usar. Tudo rodaria no processador, bem mais lento.':
    "Without the driver, Linux sees the card but can't use it. Everything would run on the processor, much slower.",
  Reiniciar: 'Restart',
  'O driver só entra em uso quando o sistema liga de novo.':
    'The driver only takes effect when the system starts up again.',
  'Ver a placa funcionando': 'See the card working',
  'Mostra as placas de vídeo, a temperatura e quanta VRAM está em uso.':
    'Shows the graphics cards, the temperature and how much VRAM is in use.',
  'Ligar o {0}': 'Start {0}',
  'No {0}, instalar não liga. O enable --now liga agora e em toda partida.':
    "On {0}, installing doesn't start it. enable --now starts it now and at every boot.",
  'Entrar no servidor': 'Log in to the server',
  'A máquina está em um data center. O SSH abre um terminal dela no seu computador, com tudo criptografado.':
    'The machine is in a data center. SSH opens its terminal on your computer, with everything encrypted.',
  'Liberar a porta no firewall': 'Open the port in the firewall',
  'O Fedora vem com o firewall ligado. Esta regra deixa entrar quem procura a porta {0}.':
    'Fedora comes with the firewall on. This rule lets in anyone looking for port {0}.',
  'Aplicar a regra': 'Apply the rule',
  'A regra com --permanent fica guardada. O reload faz ela valer agora.':
    'A rule with --permanent is saved for later. reload makes it take effect now.',
  'Preparar o banco': 'Prepare the database',
  'No {0} o banco vem vazio. Este comando cria os arquivos dele.':
    'On {0} the database starts out empty. This command creates its files.',
  [`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Meu servidor</title>
  <style>
    body { font-family: sans-serif; background: #10233f; color: #fff; text-align: center; padding: 15vh 20px; }
    h1 { color: #ffd21f; }
  </style>
</head>
<body>
  <h1>Está no ar</h1>
  <p>Esta página sai do servidor que eu montei.</p>
</body>
</html>
`]: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My server</title>
  <style>
    body { font-family: sans-serif; background: #10233f; color: #fff; text-align: center; padding: 15vh 20px; }
    h1 { color: #ffd21f; }
  </style>
</head>
<body>
  <h1>It's live</h1>
  <p>This page comes from the server I built.</p>
</body>
</html>
`,
  [`#!/bin/bash
# Compacta os dados da empresa e apaga cópias antigas
set -e
destino=/srv/backup
mkdir -p $destino
tar -czf $destino/empresa-$(date +%F).tar.gz -C /srv empresa
find $destino -name "empresa-*.tar.gz" -mtime +14
echo "backup pronto: $(ls $destino | wc -l) arquivo(s)"
`]: `#!/bin/bash
# Compresses the company data and deletes old copies
set -e
destino=/srv/backup
mkdir -p $destino
tar -czf $destino/empresa-$(date +%F).tar.gz -C /srv empresa
find $destino -name "empresa-*.tar.gz" -mtime +14
echo "backup ready: $(ls $destino | wc -l) file(s)"
`,
  'Colocar dois discos iguais': 'Put in two matching drives',
  'Esta máquina não tem dois discos de dados do mesmo tamanho. Desligue, volte à bancada e instale.':
    "This machine doesn't have two data drives of the same size. Shut it down, go back to the workbench and install them.",
  'Espelhar os dois discos': 'Mirror the two drives',
  'O RAID 1 grava tudo nos dois ao mesmo tempo. Se um queimar, o outro continua com uma cópia completa.':
    'RAID 1 writes everything to both at the same time. If one dies, the other still has a full copy.',
  'Criar o sistema de arquivos': 'Create the file system',
  'Um disco novo é um espaço em branco. O ext4 organiza esse espaço em pastas e arquivos.':
    'A new drive is a blank space. ext4 organizes that space into folders and files.',
  'Criar a pasta': 'Create the folder',
  'Montar o disco na pasta': 'Mount the drive on the folder',
  'No Linux não existe D: ou E:. Um disco aparece dentro de uma pasta que você escolhe.':
    'Linux has no D: or E:. A drive shows up inside a folder you choose.',
  'Montar sozinho ao ligar': 'Mount it automatically at startup',
  'O arquivo /etc/fstab diz o que montar em cada partida. Sem esta linha, o disco some depois de reiniciar.':
    'The /etc/fstab file says what to mount at every boot. Without this line, the drive disappears after a restart.',
  'Virar dono da pasta': 'Take ownership of the folder',
  'Ela nasceu do root, porque você usou sudo. $USER é trocado pelo seu nome de usuário.':
    'It was created as root, because you used sudo. $USER is replaced with your username.',
  'Compartilhar a pasta': 'Share the folder',
  'O smb.conf diz o que o Samba mostra na rede. O tee -a acrescenta estas três linhas no fim do arquivo.':
    'smb.conf says what Samba shows on the network. tee -a adds these three lines to the end of the file.',
  'Criar a senha de rede': 'Create the network password',
  'O Samba guarda senhas próprias, separadas das do Linux.':
    'Samba keeps its own passwords, separate from the Linux ones.',
  'Aplicar a configuração': 'Apply the configuration',
  'O serviço só lê o arquivo quando liga.': 'The service only reads the file when it starts.',
  'Ligar o Samba': 'Start Samba',
  'Abrir no seu notebook': 'Open it on your laptop',
  'É o mesmo protocolo de pasta de rede do Windows e do Mac. Envie umas fotos por ali.':
    "It's the same network folder protocol that Windows and Macs use. Send a few photos that way.",
  'Instalar o Docker': 'Install Docker',
  'Ele roda cada programa em um contêiner, com tudo o que o programa precisa, sem espalhar arquivos pelo sistema.':
    'It runs each program in a container, with everything the program needs, without scattering files around the system.',
  'Usar o Docker sem sudo': 'Use Docker without sudo',
  'Quem está no grupo docker manda no Docker direto. Em um servidor de verdade, isso equivale a dar poder de administrador.':
    "Anyone in the docker group controls Docker directly. On a real server, that's the same as giving them administrator power.",
  'Fazer o grupo valer agora': 'Make the group take effect now',
  'Um grupo novo só entra em uso no próximo login. O newgrp adianta isso.':
    'A new group only takes effect at the next login. newgrp speeds that up.',
  'Guardar a chave da NVIDIA': 'Save the NVIDIA key',
  'Com ela, o apt confere se os pacotes vieram mesmo da NVIDIA e não foram trocados no caminho.':
    "With it, apt checks that the packages really came from NVIDIA and weren't swapped along the way.",
  'Somar o repositório dela': 'Add its repository',
  'O sed encaixa na linha o lugar da chave, e o tee grava o resultado na pasta de repositórios.':
    "sed fits the key's location into the line, and tee saves the result in the repositories folder.",
  'Agora com o repositório novo.': 'Now with the new repository.',
  'Somar o repositório da NVIDIA': 'Add the NVIDIA repository',
  'O Fedora guarda um arquivo por repositório nesta pasta.':
    'Fedora keeps one file per repository in this folder.',
  'Instalar a ponte com a placa': 'Install the bridge to the card',
  'Um contêiner não enxerga a placa de vídeo sozinho. Este pacote entrega ela para quem pedir.':
    "A container can't see the graphics card on its own. This package hands it to whoever asks.",
  'Avisar o Docker': 'Tell Docker',
  'Escreve a novidade no daemon.json, que é a configuração do Docker.':
    "Writes the change to daemon.json, which is Docker's configuration.",
  'Reiniciar o Docker': 'Restart Docker',
  'Ele só lê a configuração quando liga.': 'It only reads the configuration when it starts.',
  ' O :Z avisa o SELinux, a proteção extra do Fedora, que o contêiner pode usar a pasta.':
    " The :Z tells SELinux, Fedora's extra protection, that the container can use the folder.",
  'Baixar o {0}': 'Download {0}',
  'São {0} GB de pesos, que ficam guardados no {1}': "That's {0} GB of weights, kept on the {1}",
  'volume, fora do contêiner. Se você apagar o contêiner, eles continuam lá.':
    "volume, outside the container. If you delete the container, they're still there.",
  'disco.': 'drive.',
  'Conversar com ele': 'Chat with it',
  'O --verbose mostra a velocidade no fim. Compare com a estimativa que você viu antes.':
    '--verbose shows the speed at the end. Compare it with the estimate you saw earlier.',
  '{0} run {1} --verbose "O que é um servidor?"': '{0} run {1} --verbose "What is a server?"',
  'Ver onde ele está rodando': "See where it's running",
  'A coluna PROCESSOR diz quanto do modelo ficou na placa de vídeo.':
    'The PROCESSOR column shows how much of the model ended up on the graphics card.',
  'O modelo saiu da memória quando a máquina reiniciou. Converse com ele de novo para carregar, e depois olhe com ollama ps.':
    'The model left memory when the machine restarted. Chat with it again to load it, then check with ollama ps.',
  '{0} run {1} "Oi"': '{0} run {1} "Hi"',
  'Chamar pela API': 'Call it through the API',
  'É assim que um site ou aplicativo seu conversa com o modelo: um pedido em JSON para a porta 11434.':
    'This is how your own website or app talks to the model: a JSON request to port 11434.',
  'curl localhost:11434/api/generate -d \'{"model":"{0}","prompt":"O que é VRAM?","stream":false}\'':
    'curl localhost:11434/api/generate -d \'{"model":"{0}","prompt":"What is VRAM?","stream":false}\'',
  'Achar a placa de vídeo': 'Find the graphics card',
  'O | passa a saída de um comando para o outro. Aqui, o grep mostra só as linhas com VGA.':
    "The | passes one command's output to another. Here, grep shows only the lines with VGA.",
  'Instalar um teste de vídeo': 'Install a graphics test',
  'Placas AMD não precisam de driver à parte: ele já vem no Linux. Este programa mede a placa.':
    "AMD cards don't need a separate driver: it already comes with Linux. This program benchmarks the card.",
  'Instalar a Steam': 'Install Steam',
  'A Steam traz o Proton, que faz jogos de Windows rodarem no Linux.':
    'Steam comes with Proton, which makes Windows games run on Linux.',
  Jogar: 'Play',
  'Abre o jogo na sua máquina. Compare as resoluções e os limites de quadros.':
    'Opens the game on your machine. Compare the resolutions and the frame rate limits.',
  'Achar as peças': 'Find the parts',
  'Lista o que está ligado na placa-mãe.': "Lists what's connected to the motherboard.",
  ' Procure a sua placa de vídeo na saída.': ' Look for your graphics card in the output.',
  'Subir o Ollama': 'Start Ollama',
  'O -v guarda os modelos em um volume e o -p abre a porta da API.{0}':
    '-v keeps the models in a volume and -p opens the API port.{0}',
  ' Os --device entregam a placa AMD ao contêiner, e a etiqueta rocm é a versão feita para ela.':
    ' The --device flags hand the AMD card to the container, and the rocm tag is the version made for it.',
  ' O --gpus=all entrega a placa de vídeo ao contêiner.':
    ' --gpus=all hands the graphics card to the container.',
  'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama. O --network=host faz ele usar a rede do servidor.':
    "Open WebUI is a page like the ones the famous assistants have, but connected to your Ollama. --network=host makes it use the server's network.",
  'Baixa o instalador e passa direto para o sh executar. O | liga a saída de um comando na entrada do outro.':
    "Downloads the installer and passes it straight to sh to run. The | connects one command's output to the next one's input.",
  'O Fedora vem com o firewall ligado, e a página usa a porta 8080.':
    'Fedora comes with the firewall on, and the page uses port 8080.',
  'Usar do seu notebook': 'Use it from your laptop',
  'Abra a página de outro computador da casa e faça uma pergunta. Quem responde é a máquina que você montou.':
    'Open the page on another computer at home and ask a question. The one answering is the machine you built.',
  'Conhecer o processador': 'Get to know the processor',
  'Os de final T gastam pouca energia. É por isso que um mini PC pode ficar ligado o dia inteiro.':
    "Models ending in T use little power. That's why a mini PC can stay on all day.",
  'Cada programa do homelab roda em um contêiner. O compose sobe todos a partir de um arquivo só.':
    'Each homelab program runs in a container. compose starts them all from a single file.',
  'Criar a pasta do homelab': 'Create the homelab folder',
  'O arquivo e os dados dos programas ficam juntos aqui. Copiar esta pasta é o seu backup.':
    "The file and the programs' data live together here. Copying this folder is your backup.",
  'Entrar na pasta': 'Go into the folder',
  'O compose procura o arquivo dele na pasta em que você está.':
    "compose looks for its file in the folder you're in.",
  'Descrever os serviços': 'Describe the services',
  'Um painel para os contêineres, um cofre de senhas e um monitor. O editor tem um exemplo pronto para colar.':
    'A dashboard for the containers, a password vault and a monitor. The editor has a ready-made example to paste.',
  'Subir tudo': 'Start everything',
  'Lê o arquivo e liga os três de uma vez.': 'Reads the file and starts all three at once.',
  'Ver quanto pesa': 'See how heavy it is',
  'Três serviços no ar, e o mini PC quase não sente.':
    'Three services running, and the mini PC barely notices.',
  'Abrir o cofre de senhas': 'Open the password vault',
  'Acesse do seu notebook, pelo endereço do mini PC na rede de casa.':
    "Go there from your laptop, using the mini PC's address on your home network.",
  'Abrir o monitor': 'Open the monitor',
  'O Uptime Kuma avisa quando algum serviço cai.':
    'Uptime Kuma lets you know when a service goes down.',
  'Ver os discos': 'See the disks',
  'O disco do sistema aparece dividido em partes. Os outros dois estão vazios.':
    'The system disk shows up split into partitions. The other two are empty.',
  'Instalar as ferramentas': 'Install the tools',
  'O mdadm junta discos em um espelho. O Samba mostra pastas do servidor para os outros aparelhos da casa.':
    "mdadm joins drives into a mirror. Samba shows the server's folders to the other devices at home.",
  'É nela que as fotos e os arquivos vão morar.': 'This is where the photos and files will live.',
  'Conferir o espelho': 'Check the mirror',
  'Procure "clean" e os dois discos em "active sync".':
    'Look for "clean" and both drives in "active sync".',
  'Instalar as ferramentas de disco': 'Install the disk tools',
  'O mdadm junta discos em um espelho.': 'mdadm joins drives into a mirror.',
  'Subir o Nextcloud': 'Start Nextcloud',
  'É o programa que faz o papel do iCloud. O -v guarda os dados no espelho, fora do contêiner, e o --restart liga ele junto com a máquina.':
    "It's the program that plays the role of iCloud. -v keeps the data on the mirror, outside the container, and --restart starts it along with the machine.",
  'Abrir a sua nuvem': 'Open your cloud',
  'Acesse do seu notebook, pelo endereço do servidor na rede de casa.':
    "Go there from your laptop, using the server's address on your home network.",
  'mdadm para os discos, Samba para as pastas da rede e PostgreSQL para o banco de dados.':
    'mdadm for the drives, Samba for the network folders and PostgreSQL for the database.',
  'Tudo o que a empresa grava vai ficar aqui.': 'Everything the company saves will live here.',
  'Criar o banco da empresa': 'Create the company database',
  'O banco tem um administrador próprio, o usuário postgres. O sudo -u roda o comando como ele.':
    'The database has its own administrator, the postgres user. sudo -u runs the command as that user.',
  'mdadm para os discos, Docker para os programas e o compose para subir vários de uma vez.':
    'mdadm for the drives, Docker for the programs and compose to start several at once.',
  'Assim você edita os arquivos sem sudo. $USER é trocado pelo seu nome de usuário.':
    'That way you can edit the files without sudo. $USER is replaced with your username.',
  'Um arquivo só diz quais programas rodam, em que portas e onde guardam dados. O editor tem um exemplo pronto para colar.':
    'A single file says which programs run, on which ports and where they keep data. The editor has a ready-made example to paste.',
  'Lê o arquivo e liga os quatro serviços. O mesmo arquivo recria a empresa inteira em outra máquina.':
    'Reads the file and starts the four services. The same file recreates the whole company on another machine.',
  'Abrir o painel de monitoramento': 'Open the monitoring dashboard',
  'Instalar o firewall': 'Install the firewall',
  'O ufw é o jeito simples de controlar quais portas ficam abertas.':
    'ufw is the simple way to control which ports stay open.',
  'Liberar o SSH no firewall': 'Allow SSH in the firewall',
  'Sempre libere a sua entrada antes de ligar o firewall. Ao contrário, você fica trancado do lado de fora.':
    'Always allow your own way in before you turn on the firewall. The other way around, you get locked out.',
  'Liberar a pasta de rede': 'Allow the network folder',
  'O ufw conhece alguns programas pelo nome. Este abre a porta 445, do Samba.':
    'ufw knows some programs by name. This one opens port 445, for Samba.',
  'Ligar o firewall': 'Turn on the firewall',
  'A partir daqui, só passa o que você liberou.':
    'From here on, only what you allowed gets through.',
  ' As portas publicadas pelo Docker passam por fora do ufw.':
    ' Ports published by Docker bypass ufw.',
  'Escrever o backup': 'Write the backup',
  'O espelho não protege contra apagar algo por engano. Este script guarda uma cópia compactada em outro disco.':
    "The mirror doesn't protect you from deleting something by mistake. This script keeps a compressed copy on another drive.",
  'Permitir a execução': 'Make it executable',
  'Um arquivo de texto só vira programa quando tem a permissão x.':
    'A text file only becomes a program when it has the x permission.',
  'Testar o backup': 'Test the backup',
  'Backup que nunca foi testado não conta.': "A backup that's never been tested doesn't count.",
  'Agendar para toda noite': 'Schedule it for every night',
  'O cron roda comandos em horários marcados. Os cinco campos são minuto, hora, dia, mês e dia da semana.':
    'cron runs commands at set times. The five fields are minute, hour, day, month and day of the week.',
  'Conhecer a memória': 'Get to know the memory',
  'Mostra quanta RAM a máquina tem e quanta está livre. O -h deixa os números legíveis.':
    'Shows how much RAM the machine has and how much is free. -h makes the numbers readable.',
  'Rodar o primeiro contêiner': 'Run your first container',
  'O Docker baixa a imagem, cria o contêiner, mostra a mensagem e termina. Se ela apareceu, está tudo certo.':
    'Docker downloads the image, creates the container, shows the message and exits. If you see the message, everything works.',
  'A página fica no servidor, fora do contêiner.':
    'The page stays on the server, outside the container.',
  'Escrever a sua página': 'Write your page',
  'Abre um editor dentro do terminal. Escreva a sua página ou cole o exemplo, salve e saia.':
    'Opens an editor inside the terminal. Write your page or paste the example, then save and exit.',
  'Subir o servidor web': 'Start the web server',
  'O -p liga a porta 80 do servidor à 80 do contêiner. O -v mostra a sua pasta lá dentro, no lugar em que o nginx procura páginas.{0}':
    "-p connects the server's port 80 to the container's port 80. -v shows your folder inside it, in the place where nginx looks for pages.{0}",
  'Escrever a receita da imagem': 'Write the image recipe',
  'O Dockerfile diz como montar a sua imagem: partir do nginx e copiar a página para dentro.':
    'The Dockerfile says how to build your image: start from nginx and copy the page into it.',
  'Construir a imagem': 'Build the image',
  'O -t dá um nome a ela. A mesma imagem roda igual em qualquer servidor com Docker.':
    '-t gives it a name. The same image runs the same way on any server with Docker.',
  'Subir o seu site': 'Put your website online',
  'O -p liga a porta 80 do servidor à 80 do contêiner, e o --restart liga ele de novo se a máquina reiniciar.':
    "-p connects the server's port 80 to the container's port 80, and --restart starts it again if the machine restarts.",
  'Ver o que está rodando': "See what's running",
  'Mostra os contêineres no ar e as portas de cada um.':
    'Shows the running containers and the ports each one uses.',
  'Testar de dentro': 'Test from inside',
  'O curl pede a página e mostra o que voltou.': 'curl requests the page and shows what came back.',
  'Abrir de fora': 'Open it from outside',
  'Este endereço vale na internet inteira.': 'This address works anywhere on the internet.',
  'Abra do seu notebook, pelo endereço do servidor na rede de casa.':
    "Open it on your laptop, using the server's address on your home network.",
  'Olhar dentro do contêiner': 'Look inside the container',
  'O exec roda um comando lá dentro. Com -it e bash no fim, você entra nele: docker exec -it web bash.':
    'exec runs a command in there. With -it and bash at the end, you go inside: docker exec -it web bash.',
  'Barrar invasores': 'Keep intruders out',
  'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste. Ele cuida do servidor inteiro, então fica fora do Docker.':
    'Every server on the internet gets password attempts all day long. fail2ban blocks anyone who keeps trying. It looks after the whole server, so it stays outside Docker.',
  'Ver quem foi bloqueado': 'See who got blocked',
  'Em poucos minutos no ar, já apareceram os primeiros.':
    'A few minutes online, and the first ones have already shown up.',
  'Subir o banco de dados': 'Start the database',
  'O -e passa a senha para o PostgreSQL, e o -v guarda os dados em um volume. Sem o volume, apagar o contêiner apaga o banco.':
    '-e passes the password to PostgreSQL, and -v keeps the data in a volume. Without the volume, deleting the container deletes the database.',
  'Criar o banco do site': 'Create the website database',
  'O psql está dentro do contêiner, então o comando vai pelo exec.':
    'psql is inside the container, so the command goes through exec.',
  'Instalar o servidor web': 'Install the web server',
  'O nginx recebe os pedidos de quem abre o seu site e devolve a página.':
    'nginx takes requests from people opening your website and sends back the page.',
  'Ver se ele está no ar': "Check that it's running",
  'O systemctl cuida dos serviços, que são programas que rodam o tempo todo. Procure "active (running)".':
    'systemctl looks after services, which are programs that run all the time. Look for "active (running)".',
  'O curl pede a página e mostra o código que voltou.':
    'curl requests the page and shows the code that came back.',
  'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste.':
    'Every server on the internet gets password attempts all day long. fail2ban blocks anyone who keeps trying.',
  'Instalar o banco de dados': 'Install the database',
  'O PostgreSQL guarda os dados do site, como usuários e pedidos.':
    "PostgreSQL stores the website's data, like users and orders.",
  'Ver os comandos': 'See the commands',
  'Lista tudo o que funciona aqui. O man explica cada um: man grep.':
    'Lists everything that works here. man explains each one: man grep.',
  'Mostra os discos e onde cada um está montado.': 'Shows the disks and where each one is mounted.',
  'Instalar um resumo da máquina': 'Install a machine summary',
  'Um clássico de quem gosta de Linux.': 'A classic among Linux fans.',
  'Ver a sua máquina': 'See your machine',
  'Mostra o sistema e as peças em um quadro só.':
    'Shows the system and the parts in a single panel.',
  'Sair de casa': 'Leave the house',
  'Leve o notebook para a rua e tente o mesmo endereço, usando o 4G do celular. Não vai abrir: 192.168 só existe dentro da sua rede.':
    "Take the laptop out and try the same address, using your phone's 4G. It will not open: 192.168 only exists inside your network.",
  'Instalar o Tailscale': 'Install Tailscale',
  'O instalador oficial descobre a sua distribuição, instala o programa e liga o serviço.':
    'The official installer finds out your distribution, installs the program and starts the service.',
  'Entrar na sua rede': 'Join your network',
  'Ele mostra um link para você entrar com a sua conta. Os aparelhos que usam a mesma conta passam a se enxergar.':
    'It shows a link for you to sign in to your account. Devices on the same account start to see each other.',
  'Descobrir o endereço novo': 'Find the new address',
  'Cada aparelho ganha um que começa com 100. Ele não muda, nem quando você troca de rede.':
    'Each device gets one that starts with 100. It does not change, even when you switch networks.',
  'Tentar de novo, da rua': 'Try again, from outside',
  'Agora o caminho existe. Mas o Nextcloud desconfia de endereços que ele não conhece.':
    'Now there is a path. But Nextcloud does not trust addresses it does not know.',
  'Apresentar o endereço ao Nextcloud': 'Introduce the address to Nextcloud',
  'O occ é o comando de administração dele. O -u roda como www-data, o usuário do servidor web, e a lista trusted_domains diz por quais endereços ele atende.':
    'occ is its admin command. The -u runs it as www-data, the web server user, and the trusted_domains list says which addresses it answers on.',
  'Ver as fotos da rua': 'See the photos from outside',
  'Abra outra vez, ainda no 4G, e envie umas fotos. Elas vão direto para o espelho em casa.':
    'Open it once more, still on 4G, and upload a few photos. They go straight to the mirror at home.',
};
