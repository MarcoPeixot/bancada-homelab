# Fontes

De onde vêm as informações do simulador e o que ainda está sem referência. As consultas foram feitas entre 26 e 28 de dezembro de 2026.

## Como ler esta lista

- **Fonte lida:** a página foi aberta e confirma o que está escrito ao lado.
- **Só no resumo da busca:** a informação apareceu no resultado de uma pesquisa, mas a página não foi aberta. Vale conferir.
- **Sem fonte:** não há registro de consulta. Não quer dizer que esteja errado.

As páginas do caderno foram escritas primeiro e conferidas depois. As fontes confirmam ou corrigiram o texto, mas não são a origem dele. Ter uma fonte na lista também não quer dizer que cada frase da página foi conferida.

## AWS

A trilha imita o AWS Emulator, o emulador local da própria AWS. Não é o programa original.

| O que foi conferido                                            | Fonte lida                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que é, que não tem custo próprio e que tudo some ao desligar | [What is AWS Emulator](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html)                                                                                                                                                                          |
| Instalação no Linux e no Docker                                | [Linux](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-linux.html), [Docker](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html), [requisitos](https://docs.aws.amazon.com/emulator/latest/userguide/setting-up.html) |
| Porta 9297, opções do comando e erros de credencial            | [CLI reference](https://docs.aws.amazon.com/emulator/latest/userguide/cli-reference.html)                                                                                                                                                                                   |
| Uso pelo comando `aws` e pelo boto3                            | [Point your SDK](https://docs.aws.amazon.com/emulator/latest/userguide/point-sdk-to-emulator.html)                                                                                                                                                                          |
| Que ele não serve para testar permissões                       | [Security](https://docs.aws.amazon.com/emulator/latest/userguide/security.html)                                                                                                                                                                                             |
| O erro `NotImplemented` e as diferenças em relação à AWS       | [Fidelity](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html)                                                                                                                                                                                             |
| Código aberto e licença                                        | [aws/aws-emulator](https://github.com/aws/aws-emulator)                                                                                                                                                                                                                     |

Sem fonte:

- O comportamento e as mensagens de Lambda, SQS e SNS.
- Quase tudo de S3 e DynamoDB. A documentação lida só mostra criar e listar buckets e um erro de nome curto ao criar tabela.
- Tempos, tamanhos e endereços que aparecem na tela, que são do simulador.

## Caderno

| Página                                | Fonte lida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2. O que muda de uma placa para outra | [Comparação de placas da NVIDIA](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/), [RTX 4060 Ti](https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/), [RTX 5080](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/)                                                                                                                                                                                                                          |
| 4. Largura de banda                   | Testes de [llama.cpp](https://github.com/ggml-org/llama.cpp/discussions/15013) e de [outras placas](https://github.com/XiongjieDai/GPU-Benchmarks-on-LLM-Inference); [modelos MoE](https://sebastianraschka.com/faq/docs/dense-qwen-vs-moe-qwen.html)¹                                                                                                                                                                                                                                                      |
| 7. Quantização                        | [Tabela do llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md); modelos no Ollama: [Llama 3.1 8B](https://ollama.com/library/llama3.1:8b), [Qwen3 32B](https://ollama.com/library/qwen3:32b), [Llama 3.3 70B](https://ollama.com/library/llama3.3:70b)                                                                                                                                                                                                                   |
| 8. Contexto                           | [Tamanho de contexto no Ollama](https://docs.ollama.com/context-length)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 9. Núcleos, threads e GHz             | [Hyper-Threading, da Intel](https://www.intel.com/content/www/us/en/gaming/resources/hyper-threading.html)¹, [nproc](https://man7.org/linux/man-pages/man1/nproc.1.html)                                                                                                                                                                                                                                                                                                                                    |
| 10. Soquete                           | [AM5](https://en.wikipedia.org/wiki/Socket_AM5) e [LGA 1151](https://en.wikipedia.org/wiki/LGA_1151), na Wikipédia; [corte da DDR5](https://www.kingston.com/br/blog/pc-performance/ddr5-overview), da Kingston                                                                                                                                                                                                                                                                                             |
| 11. RAM, VRAM e disco                 | [df](https://man7.org/linux/man-pages/man1/df.1.html)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 12. HD, SSD e NVMe                    | [M.2](https://en.wikipedia.org/wiki/M.2), na Wikipédia                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 13. RAID não é backup                 | [Regra 3-2-1, da CISA](https://www.cisa.gov/back-business-data), [RAID is not a backup](https://www.raidisnotabackup.com/)                                                                                                                                                                                                                                                                                                                                                                                  |
| 14. Cada cabo e os seus pinos         | [Playtool](https://www.playtool.com/pages/psuconnectors/connectors.html), [Moddiy](https://help.moddiy.com/en/article/pcie-6-pin-and-8-pin-connectors-explained-k8fm4g/)                                                                                                                                                                                                                                                                                                                                    |
| 15. Watts e a folga da fonte          | [Picos de consumo no ATX 3](https://www.smpspowersupply.com/atx3connectors.html)                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 16. Kernel, distro e shell            | [Alpine usa OpenRC](https://www.alpinelinux.org/about/), para o "quase todas" do `systemctl`                                                                                                                                                                                                                                                                                                                                                                                                                |
| 17. IP e porta                        | [ip(7)](https://man7.org/linux/man-pages/man7/ip.7.html), [ss](https://man7.org/linux/man-pages/man8/ss.8.html)                                                                                                                                                                                                                                                                                                                                                                                             |
| 18. SSH e o par de chaves             | [RFC 4252](https://www.rfc-editor.org/rfc/rfc4252.txt)                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 19. Contêiner e máquina virtual       | [O que é um contêiner](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/), [volumes](https://docs.docker.com/engine/storage/)                                                                                                                                                                                                                                                                                                                                             |
| 22. HPC e OpenHPC                     | [OpenHPC](https://openhpc.community/), [lista de componentes](https://github.com/openhpc/ohpc/wiki/Component-List-v3.x)                                                                                                                                                                                                                                                                                                                                                                                     |
| 23. Ligar sem disco: PXE              | [Warewulf](https://warewulf.org/docs/main/getting-started/provisioning.html), [MUNGE](https://github.com/dun/munge/wiki/Installation-Guide)                                                                                                                                                                                                                                                                                                                                                                 |
| 24. Slurm: a fila                     | [sinfo](https://slurm.schedmd.com/sinfo.html), [srun e sbatch](https://slurm.schedmd.com/quickstart.html), [uso em supercomputadores](https://blogs.nvidia.com/blog/nvidia-acquires-schedmd)                                                                                                                                                                                                                                                                                                                |
| 25. MPI                               | [Reduce](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Reduce.3.html), [Bcast](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Bcast.3.html)                                                                                                                                                                                                                                                                                                                                            |
| 27. A rede é o freio                  | [Teste de ping-pong](https://mvapich.cse.ohio-state.edu/benchmarks/), [InfiniBand](https://en.wikipedia.org/wiki/InfiniBand), na Wikipédia                                                                                                                                                                                                                                                                                                                                                                  |
| 28. Kubernetes                        | [Pod](https://kubernetes.io/docs/concepts/workloads/pods/), [Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/), [Service](https://kubernetes.io/docs/concepts/services-networking/service/), [os 5 minutos](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/), [k3s](https://docs.k3s.io/installation/requirements), [uso com IA](https://www.cncf.io/blog/2026/03/05/the-great-migration-why-every-ai-platform-is-converging-on-kubernetes/) |
| 29. Spark, Dask e Ray                 | Vagas com Spark: [33%](https://dev.to/gnana_6392e836fd500a957dc/data-engineer-skills-companies-want-in-2026-6877-posting-analysis-44p9) e [41%](https://365datascience.com/career-advice/data-engineer-job-market/)²; [Dask](https://docs.dask.org/en/stable/spark.html), [custo por tarefa](https://docs.dask.org/en/stable/best-practices.html), [Ray](https://docs.ray.io/en/latest/ray-core/patterns/too-fine-grained-tasks.html)                                                                       |
| 30. Dividir a IA entre PCs            | [RPC do llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/rpc/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 31. CUDA                              | [Guia da NVIDIA](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html), [ROCm](https://rocm.docs.amd.com/en/latest/what-is-rocm.html)                                                                                                                                                                                                                                                                                                                                 |
| 32. CuPy e Numba                      | [Numba](https://numba.readthedocs.io/en/stable/user/5minguide.html), [numba-cuda](https://numba.readthedocs.io/en/stable/cuda/index.html), [float64 em placa de jogo](https://en.wikipedia.org/wiki/GeForce_30_series), na Wikipédia                                                                                                                                                                                                                                                                        |
| 33. O preço de copiar                 | [PCI Express](https://en.wikipedia.org/wiki/PCI_Express), na Wikipédia                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 34. Medir sem se enganar              | [CuPy](https://docs.cupy.dev/en/stable/user_guide/performance.html), [PyTorch](https://docs.pytorch.org/docs/2.16/notes/cuda.html)                                                                                                                                                                                                                                                                                                                                                                          |
| 35. Um modelo em várias placas        | [Paralelismo no vLLM](https://docs.vllm.ai/en/latest/serving/parallelism_scaling.html), [segurança](https://docs.vllm.ai/en/latest/usage/security.html)                                                                                                                                                                                                                                                                                                                                                     |
| 36. Muita gente ao mesmo tempo        | [vLLM](https://github.com/vllm-project/vllm)                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

¹ Abriu na consulta, mas recusa acesso automático.

² Análises de sites de vagas. A de 41% usa só vagas dos Estados Unidos em 2024.

### Ver mais detalhes

Cada página tem um botão que abre um texto maior e os links das fontes dele. Os textos e os endereços ficam em `src/telas/caderno/detalhes.js`. Diferente do resto do caderno, esses textos foram escritos depois de ler as fontes. Os números vêm delas ou são conta feita com eles.

As páginas 1, 3, 5, 6, 20, 21 e 26, que não aparecem na tabela, têm fonte só ali. As páginas da Intel, da Kingston e da Cloudflare abrem no navegador, mas recusam acesso automático.

Ficou sem fonte registrada, por ser conhecimento geral:

- Página 10: atualizar a BIOS por pendrive, sem processador.
- Página 11: o OOM killer costuma encerrar o maior processo.
- Página 13: a reconstrução do RAID 5 pode levar horas.
- Página 18: criar uma chave por computador.
- Página 20: o disco de uma máquina parada costuma continuar na conta.
- Página 23: o TFTP é lento.
- Página 24: o nome do arquivo de saída e o fim do programa quando o tempo acaba.
- Página 25: o travamento quando dois processos esperam um pelo outro.
- Página 31: PyTorch, Ollama e llama.cpp funcionam com o ROCm.
- Página 32: por que o laço é lento em Python puro.

### Só no resumo da busca

- Ficha da [RX 9070 XT](https://www.amd.com/en/products/graphics/desktops/radeon/9000-series/amd-radeon-rx-9070xt.html) e da [A100](https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/a100/pdf/a100-80gb-datasheet-update-a4-nvidia-1485612-r12-web.pdf).
- Largura de banda da GTX 1650, RTX 3060, RTX 3090 e RTX 4060 Ti.
- Lista de processadores e atualização de BIOS, em um [guia da MSI](https://www.msi.com/blog/can-you-put-a-new-cpu-in-an-old-motherboard-a-cpu-compatibility-guide).
- Preço médio do kWh em 2026, em uma [calculadora de energia](https://calculadoraenergia.com.br/quanto-custa), que não é fonte oficial.
- O `sudo` para ver o nome do programa em cada porta.

### Afirmações sem fonte forte

- Jogos aproveitam de 6 a 8 núcleos.
- A qualidade cai rápido abaixo de 4 bits.
- O começo da conversa sai da janela quando o contexto enche.
- Deixar uns 40% de folga na fonte.
- O Slurm roda "boa parte" dos treinos de IA. A fonte diz que ele é usado para isso, sem dizer quanto.
- Uma placa de vídeo usada rende mais do que cinco mini PCs.
- A pasta compartilhada e o relógio vêm do próprio Linux. Isso foi deduzido por não estarem na lista do OpenHPC.

## Peças, preços e velocidades

| O que                                  | De onde vem                                                                                                                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mac mini: chips, memória e banda       | [Ficha da Apple](https://www.apple.com/br/mac-mini/specs/)                                                                                                                                                    |
| Mac mini: R$ 10.800 e R$ 19.000        | [MacMagazine](https://macmagazine.com.br/post/2026/08/25/preco-do-novo-mac-mini-sobe-ate-136-no-brasil-novo-mac-studio-pode-chegar-a-r2236-mil/)¹. O preço de cada opção extra é valor de jogo.               |
| Mini PC da Dell                        | [Starry Hope](https://www.starryhope.com/minipcs/models/dell-optiplex-7010-micro/) e [ServeTheHome](https://www.servethehome.com/introducing-project-tinyminimicro-home-lab-revolution/), que não são da Dell |
| Preços das outras peças                | Sem fonte. São estimativas do simulador.                                                                                                                                                                      |
| Preços da nuvem                        | Valores de jogo                                                                                                                                                                                               |
| Velocidade da IA e quadros por segundo | Estimativas, com a conta explicada em `src/regras/desempenho.js`                                                                                                                                              |
| Conta de luz                           | Estimativa: 40% da carga, com o kWh a R$ 0,90                                                                                                                                                                 |

## Cluster

Os tempos do cálculo de π e da rede foram medidos em um cluster de verdade, com cinco mini PCs. As medições originais não estão publicadas neste repositório. Os outros tempos são estimados.

## Terminal

| O que                     | Fonte lida                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Docker no Mac             | [Instalação](https://docs.docker.com/desktop/setup/install/mac-install/), [máquina virtual](https://docs.docker.com/desktop/features/vmm/) |
| Homebrew                  | [brew.sh](https://brew.sh/)                                                                                                                |
| Ollama no Mac e no Docker | [macOS](https://docs.ollama.com/macos), [Docker](https://docs.ollama.com/docker)                                                           |

As cores do prompt do Fedora, do Debian e do Arch foram pesquisadas, mas só no resumo da busca.

Sem fonte: a maior parte dos comandos e mensagens de Linux, Docker, git, vim e Python, e os consertos.

## Corrigir ou completar

Achou um erro ou uma fonte melhor? Abra uma issue ou envie a mudança com o link, seguindo o [CONTRIBUTING.md](CONTRIBUTING.md).

Licenças de código, fontes tipográficas e logos ficam em [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

## In English

This file lists where the simulator's information comes from and what still has no reference. "Fonte lida" means the page was opened and supports the text next to it. "Só no resumo da busca" means it was seen only in search results. "Sem fonte" means no source was recorded, not that the content is wrong. Prices, cloud costs and speeds are the simulator's own estimates unless a source is given.
