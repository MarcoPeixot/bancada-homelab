# Como contribuir

Obrigado por querer ajudar. Este guia mostra como mexer no projeto sem quebrar o que já funciona.

## Antes de começar

1. Rode o simulador como o [README](README.md#como-executar) explica.
2. Crie um branch a partir do `main`.
3. Para uma mudança grande, abra uma issue antes e conte a ideia.

## Antes de enviar

Ao enviar uma contribuição, você concorda em publicá-la sob a [licença MIT](LICENSE) do projeto. Se copiar algo de outro lugar, confira se a licença permite e acrescente o aviso em [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

```bash
npm test
```

```bash
npm run format
```

O segundo comando usa o Prettier pelo `npx`, que baixa o programa na primeira vez. O GitHub repete os testes e confere a formatação em cada pull request. Depois, abra a página e jogue a parte que você mudou nos dois idiomas, no computador e em tela de celular.

## Padrão do código

- **Nomes em português**, sem acento: `montagem`, `instalar`, `guardar`. Ficam em inglês só os nomes que existem fora daqui, como `docker` ou `kubectl`.
- **Cada arquivo começa com uma ou duas linhas** que dizem o que ele faz.
- **Comentários explicam o porquê**, quando o código não consegue mostrar.
- **O estado do terminal é JSON puro.** Ele é salvo no navegador e copiado a cada comando, então não guarde nele funções nem classes.
- **`src/regras`, `src/linux`, `src/python`, `src/aws` e `src/cluster` não tocam na página.** Por isso os testes rodam só com o Node.
- **Sem dependências novas e sem etapa de build.**

Alguns nomes curtos se repetem em todo o código:

| Nome | O que é                                                     |
| ---- | ----------------------------------------------------------- |
| `s`  | O estado do sistema simulado: arquivos, serviços, processos |
| `m`  | A máquina montada, com as peças                             |
| `c`  | O contexto de um comando: `c.s`, `c.m` e a entrada          |
| `a`  | Os argumentos do comando                                    |
| `S`  | Tudo de `src/linux/sistema.js`                              |
| `$`  | Atalho para `document.getElementById`                       |

## Onde cada coisa entra

- **Uma peça nova:** `src/regras/pecas.js`. Se o formato for diferente, desenhe em `src/cena/pecas.js`.
- **Um comando de terminal:** o arquivo do assunto em `src/linux/comandos/` e uma linha em `src/linux/manual.js`.
- **Um objetivo:** `src/regras/missoes.js`, com os passos em `src/trilhas/passos.js`.
- **Um conserto:** `src/trilhas/consertos.js` (pelo terminal) ou `src/trilhas/hardware.js` (pelas peças).
- **Uma página do caderno:** `src/telas/caderno/paginas.js`, e o que aparece em “Ver mais detalhes” em `src/telas/caderno/detalhes.js`, com o link da fonte. Só use uma fonte que você leu e que confirma o texto.

## Textos e tradução

O português fica no código e serve de chave para achar o inglês. O texto que o simulador escreve vai dentro de `diz`:

```js
diz('Peça removida.');
diz`Faltam ${n} peças`; // a chave é 'Faltam {0} peças'
```

O texto que já vem escrito no `index.html` fica lá, sem `diz`: a página o traduz ao abrir, com o inglês de `src/idiomas/en/pagina.js`.

O inglês fica em `src/idiomas/en/`, em um arquivo por parte do simulador:

```js
'Peça removida.': 'Part removed.',
'Faltam {0} peças': '{0} parts to go',
```

- Ao criar ou mudar um texto, atualize o inglês também. O `npm test` avisa se um texto marcado com `diz` ou escrito no `index.html` ficou sem inglês, ou se sobrou inglês sem uso. Ele não vê um texto que você esqueceu de marcar: confira na página, nos dois idiomas.
- Comandos, opções, caminhos, nomes de arquivos e a saída que imita programas reais ficam iguais nos dois idiomas, sem `diz`. Só o texto de exemplo dentro deles, como o título de uma página, pode ser traduzido, se o comando continuar funcionando nos dois.
- Não compare textos traduzidos no código. Para uma regra, use um campo próprio, como `som: 'bipe'`.
- Para números, use `toLocaleString(LOCAL)`.

## In English

- Run it with `python3 -m http.server 4173`, test it with `npm test` and format it with `npm run format`. GitHub repeats the tests and the format check on every pull request.
- Code, names and comments are in Portuguese. Please keep that, and ask in an issue if a name is unclear.
- Text that the simulator writes from code goes in Portuguese inside `diz(...)`. Text already in `index.html` stays there without `diz` and is translated when the page opens. The English for both goes in `src/idiomas/en/`.
- Commands, options, paths, file names and output that imitates real programs stay the same in both languages, without `diz`. Only sample text inside them, such as a page title, may be translated, as long as the command still works in both.
- The tests fail if a text in `diz(...)` or in `index.html` has no English. They can't see a text in the code that nobody marked, so check the page in both languages too.
- Contributions are published under the project's [MIT license](LICENSE). If you copy something from elsewhere, add its notice to [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
- Fixing or improving the English is a great first contribution.
