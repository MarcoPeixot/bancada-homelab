// Inglês de src/python/. À esquerda, o português como está no código.
export default {
  'O help() do Python de verdade abre o manual de uma função. Aqui, use dir(coisa) para ver o que ela sabe fazer.\n':
    "In real Python, help() opens a function's manual. Here, use dir(thing) to see what it offers.\n",
  "Unknown service: '{0}'. No simulador existem: {1}":
    "Unknown service: '{0}'. The simulator has: {1}",
  "No simulador, o resource só existe para dynamodb. Use boto3.client('{0}').":
    "In the simulator, resource only exists for dynamodb. Use boto3.client('{0}').",
  'json: {0} não existe neste simulador': "json: {0} doesn't exist in this simulator",
  '<matriz {0}, sem os valores no simulador>': '<{0} matrix, values not kept in the simulator>',
  'aqui só entram matrizes criadas com random.rand, zeros ou ones':
    'only matrices created with random.rand, zeros or ones work here',
  "No module named 'cupy'. No simulador, numpy, cupy e numba existem no objetivo GPU por dentro":
    "No module named 'cupy'. In the simulator, numpy, cupy and numba only exist in the goal Inside the GPU",
  'Esse nome não existe ainda. Confira a escrita e, se era um texto, coloque entre aspas.':
    "That name doesn't exist yet. Check the spelling and, if it was meant to be text, put it in quotes.",
  'No Python, os espaços no começo da linha dizem o que está dentro do quê. Use 4 espaços em cada nível.':
    "In Python, the spaces at the start of a line show what's inside what. Use 4 spaces for each level.",
  'O Python não entendeu essa linha. Procure parênteses ou aspas abertos e dois-pontos faltando no fim de if, for e def.':
    "Python didn't understand that line. Look for open parentheses or quotes, and a missing colon at the end of if, for and def.",
  'No simulador existem: {0}.': 'The simulator has: {0}.',
  'O arquivo não está nesse caminho. Confira com ls a pasta em que você está.':
    "The file isn't at that path. Use ls to check the folder you're in.",
  'Seu usuário não pode mexer nesse arquivo. Rode o script com sudo se ele for do sistema.':
    "Your user can't touch that file. Run the script with sudo if it belongs to the system.",
  'Essa chave não está no dicionário. Use .get(chave) para receber None em vez de erro.':
    "That key isn't in the dictionary. Use .get(key) to get None instead of an error.",
  'A lista é menor do que o índice pedido. O primeiro item é o 0.':
    'The list is shorter than the index you asked for. The first item is 0.',
  'Alguma conta dividiu por zero.': 'Something was divided by zero.',
  'A função se chamou sem parar. Falta uma condição de saída.':
    'The function called itself without stopping. It needs an exit condition.',
  'O boto3 é um pacote à parte. Instale com o gerenciador de pacotes: {0}.':
    'boto3 is a separate package. Install it with the package manager: {0}.',
  'Texto e número não se somam. Converta com int() ou str(), ou use f"...{valor}".':
    'You can\'t add text and numbers. Convert with int() or str(), or use f"...{value}".',
  'O texto não é um número. Lembre que input() sempre devolve texto.':
    "The text isn't a number. Remember that input() always returns text.",
  'O DynamoDB devolve números como Decimal, que o json não conhece. Use json.dumps(x, default=str) ou converta com int().':
    "DynamoDB returns numbers as Decimal, which json doesn't know. Use json.dumps(x, default=str) or convert with int().",
  'O simulador parou o programa porque ele não terminava. Parece um laço sem fim: confira a condição do while.':
    'The simulator stopped the program because it never finished. It looks like an endless loop: check the while condition.',
  'O simulador não baixa pacotes da internet. Funcionam os que já vêm com o Python: math, random, json, csv, re, os, sys, time, datetime, pathlib, subprocess, collections, statistics e urllib.':
    "The simulator doesn't download packages from the internet. The ones that come with Python work: math, random, json, csv, re, os, sys, time, datetime, pathlib, subprocess, collections, statistics and urllib.",
  'No {0} o comando é python3.': 'On {0} the command is python3.',
  "Exemplo: python3 -c 'print(2 + 2)'": "Example: python3 -c 'print(2 + 2)'",
  'Confira o nome com ls. Para criar um programa: nano ':
    'Check the name with ls. To create a program: nano ',
  'Este é o modo interativo: cada linha roda na hora. Para sair, exit() ou Ctrl+D.':
    'This is interactive mode: each line runs right away. To leave, exit() or Ctrl+D.',
  'Portas abaixo de 1024 são só do administrador. Use uma maior, como 8000.':
    'Ports below 1024 are only for the administrator. Use a higher one, like 8000.',
  'Outro programa já usa a porta {0}. Veja qual com sudo ss -tulpn.':
    'Another program is already using port {0}. See which one with sudo ss -tulpn.',
  'No Linux de verdade ele prende o terminal até o Ctrl+C. Aqui foi para o fundo, para você continuar digitando. Para parar: pkill python3':
    'On real Linux it holds the terminal until Ctrl+C. Here it went to the background, so you can keep typing. To stop it: pkill python3',
  '# ambiente virtual\n': '# virtual environment\n',
  'Um ambiente virtual guarda os pacotes de um projeto separados do sistema. Entrar nele: source {0}/bin/activate':
    "A virtual environment keeps a project's packages separate from the system. To enter it: source {0}/bin/activate",
  'yield só funciona sozinho na linha, ou depois de um =':
    'yield only works alone on a line, or after an =',
  'async e await ainda não estão no simulador': "async and await aren't in the simulator yet",
};
