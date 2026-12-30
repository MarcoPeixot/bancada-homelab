# Bancada de homelab

Um simulador 3D para aprender a montar computadores e usar Linux, direto no navegador. Você escolhe as peças, liga os cabos, instala o sistema e usa o terminal até a IA, o site ou o cluster responder. Dá para errar sem queimar uma placa nem derrubar um site de verdade.

**[Abrir o simulador](https://bancada-homelab.vercel.app)** · [Open in English](https://bancada-homelab.vercel.app/?lang=en) · [About, in English](#in-english)

![Torre aberta na bancada, com duas placas de vídeo e a lista de peças ao lado](docs/bancada.jpg)

## O que dá para fazer

- **Atender clientes** que contam o problema com as próprias palavras. Cada pedido ensina uma ferramenta: Docker, Tailscale, tokens por segundo.
- **Montar** torres, mini PCs, um Mac mini, um rack ou uma máquina na nuvem, com cabos ligados um a um se você quiser.
- **Usar um terminal Linux** com Ubuntu, Debian, Fedora, Arch, Rocky ou macOS: arquivos, serviços, firewall, `git`, `vim`, `python3`, Docker e Compose.
- **Rodar IA local** e ver como a VRAM muda a velocidade da resposta.
- **Praticar AWS** (S3, Lambda, DynamoDB, SQS) em um emulador, sem conta e sem cobrança.
- **Montar um cluster** com Slurm, MPI, Kubernetes e IA dividida entre máquinas.
- **Consertar** servidores e computadores quebrados, investigando pelo terminal ou pelas peças.
- **Ler o caderno**, com os conceitos explicados e ilustrados. Cada página abre mais detalhes e leva até a fonte.

Tudo é simulado na página: nenhum comando sai do navegador. Os preços são de referência, vistos em dezembro de 2026, com o link da loja em cada peça. As velocidades são estimativas. O [FONTES.md](FONTES.md) lista de onde vêm as informações e o que ainda está sem referência.

## Como executar

O projeto não tem dependências para instalar nem etapa de build. Você precisa de um servidor de arquivos, porque o navegador não carrega módulos direto do disco:

```bash
python3 -m http.server 4173
```

Depois abra <http://localhost:4173>. É preciso internet: o three.js e as fontes vêm de servidores de fora, e o simulador não foi feito para funcionar offline.

## Como testar

Com o [Node](https://nodejs.org) 22 ou mais novo:

```bash
npm test
```

Ele roda os mesmos testes duas vezes, em português e em inglês. Eles cobrem as regras de montagem, os comandos do terminal e os roteiros seguidos do começo ao fim. Na tradução, conferem se os textos marcados com `diz` no código e os do `index.html` têm uma versão em inglês com os mesmos valores. Não avaliam a qualidade da tradução, não veem um texto que ficou sem marcar e não abrem a página: o 3D e as telas precisam ser conferidos no navegador.

## Como o código está organizado

| Pasta          | O que tem                                                                 |
| -------------- | ------------------------------------------------------------------------- |
| `src/app.js`   | Entrada: guarda a montagem e liga as telas, a cena e as regras            |
| `src/regras/`  | Peças, preços, compatibilidade, desempenho e objetivos                    |
| `src/cena/`    | A bancada em 3D: gabinetes, peças, cabos e rack                           |
| `src/linux/`   | O sistema simulado: shell, comandos, pacotes, serviços, git, vim e Docker |
| `src/python/`  | Um interpretador pequeno de Python                                        |
| `src/aws/`     | O emulador da AWS e o comando `aws`                                       |
| `src/cluster/` | Slurm, Kubernetes, Warewulf e IA distribuída                              |
| `src/trilhas/` | Os roteiros passo a passo e os consertos                                  |
| `src/telas/`   | Terminal, navegador, painéis e caderno                                    |
| `src/jogos/`   | A corrida e o treino de mira                                              |
| `src/idiomas/` | Os textos em inglês                                                       |
| `estilos/`     | O CSS, uma folha por parte da tela                                        |
| `testes/`      | Os testes, que rodam só com o Node                                        |

## Como contribuir

Correções, objetivos novos e traduções são bem-vindos. O [CONTRIBUTING.md](CONTRIBUTING.md) explica o padrão do código e onde cada coisa entra.

## Licença

O código próprio usa a [licença MIT](LICENSE): pode usar, mudar e distribuir, mantendo o aviso de autoria.

O que é de terceiros segue a licença de cada um, listada em [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt): o [three.js](https://threejs.org), as fontes do Google Fonts e os logos em texto das distribuições, que vêm do neofetch e do fastfetch.

Marcas e nomes de produtos pertencem aos seus donos. O projeto não tem ligação com eles.

## In English

**Homelab Workbench** is a 3D simulator for learning to build computers and use Linux, right in the browser. Pick the parts, connect the cables, install the system and use the terminal until the AI, the website or the cluster answers.

**[Open the simulator in English](https://bancada-homelab.vercel.app/?lang=en)**. Without `?lang=en` it opens in Portuguese, and you can switch on any screen. To run it locally, serve the folder with `python3 -m http.server 4173` and open <http://localhost:4173>. You need an internet connection: three.js and the fonts come from outside servers, and offline use is not supported. To test, run `npm test` (Node 22 or newer). It covers the assembly rules, the terminal commands and the step-by-step guides in both languages, and checks that texts marked with `diz` or written in `index.html` have an English version with the same values. It can't see a text that nobody marked, does not judge the translation and does not open the page. The code and its comments are in Portuguese, and [CONTRIBUTING.md](CONTRIBUTING.md#in-english) has a short guide in English.

Information sources, and what still has no reference, are listed in [FONTES.md](FONTES.md) (in Portuguese, with a short note in English).

Released under the [MIT license](LICENSE). Third-party parts keep their own licenses, listed in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
