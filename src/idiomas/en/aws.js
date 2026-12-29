// Inglês de src/aws/. À esquerda, o português como está no código.
export default {
  'Confira o JSON: chaves e textos vão entre aspas duplas, e não sobra vírgula no fim.':
    "Check the JSON: keys and text go in double quotes, and there's no comma left at the end.",
  'quem é você': 'who you are',
  'arquivos, comando a comando': 'files, command by command',
  funções: 'functions',
  tabelas: 'tables',
  filas: 'queues',
  'papéis e permissões': 'roles and permissions',
  diários: 'logs',
  parâmetros: 'parameters',
  'aws configure: fora do simulador': 'aws configure: not in the simulator',
  'O programa de verdade pergunta a chave, a senha e a região. Com o emulador não precisa: ele cria esse arquivo sozinho. Aqui funcionam configure list, get e set.':
    "The real program asks for the key, the secret and the region. With the emulator you don't need it: it creates that file on its own. What works here: configure list, get and set.",
  'Exemplo: aws s3 ls': 'Example: aws s3 ls',
  [`aws <serviço> <operação> [opções]

Serviços neste simulador
{0}

aws <serviço> help mostra as operações.`]: `aws <service> <operation> [options]

Services in this simulator
{0}

aws <service> help shows the operations.`,
  'O {0} existe na AWS, mas não neste simulador. Aqui tem: {1}.':
    '{0} exists on AWS, but not in this simulator. Available here: {1}.',
  'Confira o nome do serviço. Aqui tem: {0}.': 'Check the service name. Available here: {0}.',
  'Operações de {0} neste simulador\n  {1}': '{0} operations in this simulator\n  {1}',
  '  (obrigatório)': '  (required)',
  '  sem opções': '  no options',
  'Este simulador tem, em {0}: {1}.': 'For {0}, this simulator has: {1}.',
  'No fim do comando vai o arquivo que recebe a resposta: resposta.json. Para ver direto na tela, use /dev/stdout.':
    'The command ends with the file that gets the response: response.json. To see it right on the screen, use /dev/stdout.',
  'No fim do comando vai o nome do arquivo que recebe o conteúdo.':
    'The command ends with the name of the file that gets the content.',
  'Sobrou uma palavra no comando. Valores com espaço precisam de aspas.':
    "There's an extra word in the command. Values with spaces need quotes.",
  'A função deu erro. O motivo está {0}, e o relato completo em: aws logs tail /aws/lambda/{1}':
    'The function failed. The reason is {0}, and the full report is in: aws logs tail /aws/lambda/{1}',
  acima: 'above',
  'em ': 'in ',
  'Exemplo: aws logs tail /aws/lambda/minha-funcao':
    'Example: aws logs tail /aws/lambda/minha-funcao',
  'Diários que existem: {0}.': 'Existing logs: {0}.',
  'nenhum. O de uma função nasce quando ela roda pela primeira vez':
    "none. A function's log is created the first time it runs",
  'No programa de verdade, --follow fica esperando linhas novas até o Ctrl+C. Aqui, repita o comando.':
    'In the real program, --follow keeps waiting for new lines until Ctrl+C. Here, repeat the command.',
  Perfil: 'ProfileNotFound',
  'Aponte para o emulador:\n{0}': 'Point to the emulator:\n{0}',
  'Ligue o emulador com aws-emulator & e depois aponte para ele. Ele cria as próprias chaves.':
    'Start the emulator with aws-emulator & and then point to it. It creates its own keys.',
  'O endereço começa com https://': 'The address starts with https://',
  'Esse é o endereço da AWS de verdade, e o simulador não sai para a internet. {0}':
    "That's the real AWS address, and the simulator doesn't reach the internet. {0}",
  'O emulador escuta na porta {0}.': 'The emulator listens on port {0}.',
  'O emulador não está ligado. Ligue com: aws-emulator &':
    "The emulator isn't running. Start it with: aws-emulator &",
  'O emulador só fala HTTPS. Troque http por https.':
    'The emulator only speaks HTTPS. Change http to https.',
  'O certificado é do próprio emulador, e o seu programa não o conhece. O arquivo config dele já aponta para o certificado: {0}':
    "The certificate is the emulator's own, and your program doesn't know it. The emulator's config file already points to the certificate: {0}",
  'Essas chaves não são as do emulador que está ligado. Ele cria chaves novas a cada partida, em ~/{0}/emulator_credentials.':
    "Those keys aren't from the emulator that's running. It creates new keys every time it starts, in ~/{0}/emulator_credentials.",
  'A função {0} disparava a si mesma sem parar, e o simulador cortou o laço. Isso acontece quando ela grava no mesmo lugar que a dispara. Na AWS, isso vira conta alta.':
    'The {0} function kept triggering itself, and the simulator cut the loop. That happens when it writes to the same place that triggers it. On AWS, that turns into a big bill.',
  rodou: 'ran',
  'rodou {0} vezes': 'ran {0} times',
  'Isso disparou a função {0}, que {1}{2}. Diário: aws logs tail /aws/lambda/{3}':
    'That triggered the {0} function, which {1}{2}. Log: aws logs tail /aws/lambda/{3}',
  ' e falhou': ' and failed',
  ' e falhou em {0}': ' and failed on {0}',
  ' sem erro': ' with no errors',
  'A mensagem falhou vezes demais e foi para a fila {0}.':
    'The message failed too many times and went to the {0} queue.',
  "Exemplos: --query 'FunctionUrl'  --query 'Buckets[].Name'  --query 'length(Items)'":
    "Examples: --query 'FunctionUrl'  --query 'Buckets[].Name'  --query 'length(Items)'",
  [`-----BEGIN CERTIFICATE-----
(certificado do emulador)
-----END CERTIFICATE-----
`]: `-----BEGIN CERTIFICATE-----
(emulator certificate)
-----END CERTIFICATE-----
`,
  '(certificado para programas em Java)\n': '(certificate for Java programs)\n',
  'aws-emulator: fora do simulador': 'aws-emulator: not in the simulator',
  'O programa de verdade aceita outras portas. Aqui ele usa sempre a {0}.':
    'The real program accepts other ports. Here it always uses {0}.',
  'O emulador já está ligado. Confira com: ps aux | grep aws-emulator':
    'The emulator is already running. Check with: ps aux | grep aws-emulator',
  'O emulador ficou rodando no fundo. Tudo o que você criar fica na memória dele: se ele parar, some.':
    "The emulator is running in the background. Everything you create stays in its memory: if it stops, it's all gone.",
  'O simulador mostra json e text.': 'The simulator shows json and text.',
  'Confira o nome com ls. O caminho depois de {0} começa na pasta em que você está.':
    "Check the name with ls. The path after {0} starts in the folder you're in.",
  'A forma curta é Nome=valor,Outro=valor, sem espaços. Também vale JSON entre aspas simples.':
    'The short form is Name=value,Other=value, with no spaces. JSON in single quotes works too.',
  'No JSON, nomes e textos vão entre aspas duplas. Coloque tudo entre aspas simples por fora: \'{"id": {"S": "1"}}\'':
    'In JSON, names and text go in double quotes. Put single quotes around the whole thing: \'{"id": {"S": "1"}}\'',
  'É fileb, com b de binário, porque o .zip não é texto.':
    "It's fileb, with a b for binary, because a .zip isn't text.",
  'O comando espera o --payload em base64. Para escrever o JSON direto, acrescente: --cli-binary-format raw-in-base64-out':
    'The command expects --payload in base64. To write the JSON directly, add: --cli-binary-format raw-in-base64-out',
  'Este comando aceita, no simulador: {0}.': 'In the simulator, this command accepts: {0}.',
  'nenhuma opção': 'no options',
  'Confira o nome com ls.': 'Check the name with ls.',
  'Para enviar uma pasta inteira: aws s3 cp pasta s3://bucket --recursive':
    'To upload a whole folder: aws s3 cp folder s3://bucket --recursive',
  'Veja o que tem lá: aws s3 ls s3://{0} --recursive':
    "See what's in there: aws s3 ls s3://{0} --recursive",
  'Aqui existem: aws s3 mb, ls, cp, mv, rm, sync e rb.':
    'Available here: aws s3 mb, ls, cp, mv, rm, sync and rb.',
  'Primeiro o nome do pacote, depois o que vai dentro: zip funcao.zip funcao.py':
    'First the package name, then what goes inside: zip funcao.zip funcao.py',
  'Confira o nome do arquivo com ls. Para uma pasta inteira, use zip -r.':
    'Check the file name with ls. For a whole folder, use zip -r.',
  'Exemplo: unzip -l funcao.zip mostra o que tem dentro.':
    "Example: unzip -l funcao.zip shows what's inside.",
  'Tabelas que existem: {0}.': 'Existing tables: {0}.',
  nenhuma: 'none',
  'Cada valor do DynamoDB diz o próprio tipo: {"{0}": {"S": "texto"}} ou {"{1}": {"N": "10"}}.':
    'Every DynamoDB value states its own type: {"{0}": {"S": "text"}} or {"{1}": {"N": "10"}}.',
  'Número também vai entre aspas: {"N": "10"}.': 'Numbers go in quotes too: {"N": "10"}.',
  'A chave desta tabela é: {0}.': "This table's key is: {0}.",
  'A chave desta tabela é: {0}. Todo item precisa dela.':
    "This table's key is: {0}. Every item needs it.",
  'A chave {0} foi criada como {1}.': 'The key {0} was created as {1}.',
  'texto (S)': 'text (S)',
  'número (N)': 'number (N)',
  '"{0}" é palavra reservada do DynamoDB. Use um apelido: troque por #{1} e passe --expression-attribute-names \'{"#{2}":"{3}"}\'.':
    '"{0}" is a reserved word in DynamoDB. Use an alias: change it to #{1} and pass --expression-attribute-names \'{"#{2}":"{3}"}\'.',
  'Todo :nome da expressão precisa aparecer em ExpressionAttributeValues.':
    'Every :name in the expression must appear in ExpressionAttributeValues.',
  'A expressão começa com SET, ADD ou REMOVE: SET preco = :p':
    'The expression starts with SET, ADD or REMOVE: SET preco = :p',
  'Só dá para somar números (N).': 'You can only add numbers (N).',
  'O item ainda não tem esse campo. Use if_not_exists(campo, :zero).':
    "The item doesn't have that field yet. Use if_not_exists(field, :zero).",
  'A condição não valeu, então nada foi gravado. É assim que se evita processar a mesma coisa duas vezes.':
    "The condition wasn't met, so nothing was saved. That's how you avoid processing the same thing twice.",
  'O nome da tabela precisa de pelo menos 3 letras.': 'The table name needs at least 3 characters.',
  'O nome em --key-schema precisa ser igual ao de --attribute-definitions.':
    'The name in --key-schema must match the one in --attribute-definitions.',
  'Em --attribute-definitions vão só os campos da chave. Os outros campos do item não precisam ser declarados.':
    "Only the key fields go in --attribute-definitions. The item's other fields don't need to be declared.",
  'O mais simples é pagar por uso: --billing-mode PAY_PER_REQUEST':
    'The simplest choice is to pay per use: --billing-mode PAY_PER_REQUEST',
  'O query procura pela chave, que aqui é {0}. Para procurar por outro campo, use scan com --filter-expression.':
    'A query searches by the key, which here is {0}. To search by another field, use scan with --filter-expression.',
  'Funções que existem: {0}.': 'Existing functions: {0}.',
  'Mande o pacote com --zip-file fileb://funcao.zip':
    'Send the package with --zip-file fileb://funcao.zip',
  'O arquivo não é um .zip. Crie com: zip funcao.zip funcao.py':
    "The file isn't a .zip. Create one with: zip funcao.zip funcao.py",
  'Neste simulador as funções rodam em Python: --runtime python3.13':
    'In this simulator, functions run in Python: --runtime python3.13',
  'O handler é arquivo.função: soma.lambda_handler quer dizer a função lambda_handler do arquivo soma.py.':
    'The handler is file.function: soma.lambda_handler means the lambda_handler function in the file soma.py.',
  'Uma função pode rodar por no máximo 15 minutos, que são 900 segundos.':
    'A function can run for 15 minutes at most, which is 900 seconds.',
  'O --role é o ARN inteiro: arn:aws:iam::{0}:role/NOME':
    '--role is the whole ARN: arn:aws:iam::{0}:role/NAME',
  'Para trocar o código: aws lambda update-function-code --function-name {0} --zip-file fileb://funcao.zip':
    'To change the code: aws lambda update-function-code --function-name {0} --zip-file fileb://funcao.zip',
  'Acrescente --runtime python3.13 --handler arquivo.função':
    'Add --runtime python3.13 --handler file.function',
  'O --payload precisa ser JSON.': '--payload must be JSON.',
  'Neste simulador a origem é uma fila do SQS.': 'In this simulator, the source is an SQS queue.',
  'Filas que existem: {0}. O --queue-url pede o endereço inteiro: veja com aws sqs list-queues.':
    'Existing queues: {0}. --queue-url needs the whole address: see it with aws sqs list-queues.',
  'Veja os tópicos com aws sns list-topics.': 'See the topics with aws sns list-topics.',
  'O ReceiptHandle muda a cada receive-message. Use o da última leitura.':
    'The ReceiptHandle changes with every receive-message. Use the one from the last read.',
  'Este comando devolve mensagens de uma fila de mensagens mortas para a fila de origem.':
    'This command moves messages from a dead-letter queue back to the source queue.',
  'O destino precisa existir, e o endereço é o ARN dele.':
    'The destination must exist, and the address is its ARN.',
  'Crie antes a fila que vai receber as mensagens que falharem.':
    'First create the queue that will receive the messages that fail.',
  'O diário de uma função só nasce depois que ela roda pela primeira vez.':
    "A function's log is only created after it runs for the first time.",
  'Acrescente --overwrite': 'Add --overwrite',
  'Parâmetros que existem: {0}.': 'Existing parameters: {0}.',
  'O simulador tem, em {0}: {1}.': 'For {0}, the simulator has: {1}.',
  'Buckets que existem: {0}. Crie com: aws s3 mb s3://{1}':
    'Existing buckets: {0}. Create one with: aws s3 mb s3://{1}',
  'Veja o que tem no bucket: aws s3 ls s3://{0} --recursive':
    "See what's in the bucket: aws s3 ls s3://{0} --recursive",
  'Nome de bucket tem de 3 a 63 letras minúsculas, números, pontos ou hífens.':
    'A bucket name has 3 to 63 lowercase letters, numbers, dots or hyphens.',
  'Esvazie antes: aws s3 rm s3://{0} --recursive': 'Empty it first: aws s3 rm s3://{0} --recursive',
  'Não existe um objeto com essa chave.': "There's no object with that key.",
  'O {0} "{1}" não existe. Confira o nome e crie o destino antes de ligar o aviso.':
    'The {0} "{1}" doesn\'t exist. Check the name and create the destination before turning on the notification.',
};
