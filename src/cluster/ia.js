// IA dividida entre máquinas: llama.cpp, vLLM e Ray.
import { diz } from '../idioma.js';
import { erro, tabela } from '../linux/comandos/apoio.js';
import * as S from '../linux/sistema.js';
import { MODELOS } from '../regras/desempenho.js';
import { num } from './nos.js';

export const ARQS = { 'qwen3-32b-q4_k_m.gguf': 'm32', 'llama-3.1-8b-q4_k_m.gguf': 'm8' };
const ESPERA = 0.01; // segundos por worker a cada token: estimativa do vaivém do RPC
const FALA = diz(
  'Um modelo repartido: eu caibo em vários computadores, mas não corro mais por isso.',
);

export function dividir(m, modelo, k) {
  const total = modelo.arquivo + modelo.contexto;
  const cada = m.ram.gb - 4;
  return total > cada * (k + 1)
    ? { falta: total, tem: cada * (k + 1) }
    : { tps: 1 / (modelo.arquivo / (0.6 * m.ram.banda) + ESPERA * k), parte: total / (k + 1) };
}

export function llama(a, c) {
  const { s, m } = c;
  const pega = (...n) => {
    const i = a.findIndex(x => n.includes(x));
    return i < 0 ? undefined : a[i + 1];
  };
  const arq = pega('-m', '--model');
  const p = arq && S.caminho(s, arq);
  const nome = p && p.split('/').at(-1);
  const x = MODELOS[ARQS[nome]];
  if (!arq) {
    return erro(
      'error: --model is required',
      diz('Exemplo: llama-cli -m modelos/llama-3.1-8b-q4_k_m.gguf -p "oi"'),
    );
  }
  if (!S.existe(s, p) || !x) {
    return erro(
      `llama_model_load: error loading model: failed to open ${arq}: No such file or directory`,
      diz('Veja os arquivos com: ls -lh modelos'),
    );
  }
  const alvos = pega('--rpc')?.split(',') ?? [];
  const fora = alvos.find(t => {
    const [n, porta] = t.split(':');
    return !s.cluster.rpc.includes(n) || !s.cluster.nos[n]?.on || porta !== '50052';
  });
  if (fora) {
    return erro(
      `Failed to connect to ${fora}`,
      diz(
        'Nesse endereço não há um ggml-rpc-server ouvindo. Ligue com: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"',
      ),
    );
  }
  const r = dividir(m, x, alvos.length);
  if (r.falta) {
    s.visto.naoCoube = true;
    return erro(
      `ggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer of size ${Math.round(x.arquivo * 1e9)}\nllama_model_load: error loading model: unable to allocate CPU buffer`,
      diz`O modelo pede ${num(r.falta)} GB, e aqui há ${r.tem} GB livres${alvos.length ? diz(' somando as máquinas') : ''}. ${alvos.length ? diz('Inclua mais workers.') : diz('Some a memória dos workers com --rpc.')}`,
    );
  }
  s.cluster.ia = {
    modelo: x.nome,
    partes: [s.host, ...alvos.map(t => t.split(':')[0])],
    parte: r.parte,
  };
  s.visto[(alvos.length ? 'dividida-' : 'sozinha-') + ARQS[nome]] = true;
  const linhas = [s.host, ...alvos].map(
    (t, i) =>
      `load_tensors: ${(i ? `RPC[${t}]` : 'CPU').padEnd(18)} model buffer size = ${((x.arquivo / (alvos.length + 1)) * 1000).toFixed(0).padStart(6)} MB`,
  );
  const n = Math.ceil(FALA.length / 4);
  return {
    saida: [
      { t: linhas.join('\n'), c: 'tabela', ms: 900, nos: alvos.map(t => t.split(':')[0]) },
      { t: FALA, ritmo: Math.max(r.tps, 1) * 4, nos: alvos.map(t => t.split(':')[0]) },
      {
        t: diz`\nllama_perf_context_print: eval time = ${((n / r.tps) * 1000).toFixed(0)} ms / ${n} runs (${r.tps.toFixed(2)} tokens per second, estimado)`,
        c: 'tabela',
      },
    ],
    dica: diz(
      'O texto é pronto e a velocidade é estimada: tamanho do modelo dividido pela velocidade da memória, mais o vaivém pela rede.',
    ),
  };
}

export const FP8 = 'Qwen/Qwen3-32B-FP8';
const PESO = 34;

/**
 * Tokens por segundo do vLLM com n conversas juntas. Estimativa: juntar conversas aproveita a mesma
 * leitura dos pesos, até a conta saturar.
 */
export const lote = n => (17 * n) / (1 + n / 24);

export function vllm(a, c) {
  const { s, m } = c;
  const cl = s.cluster;
  const val = n => {
    const x = a.find(y => y.startsWith(n + '='));
    return x ? x.slice(n.length + 1) : a.includes(n) ? a[a.indexOf(n) + 1] : undefined;
  };
  if (a[0] === 'serve') {
    const modelo = a[1]?.[0] === '-' ? val('--model') : a[1];
    if (modelo !== FP8) {
      return erro(
        `OSError: ${modelo ?? 'None'} is not a local folder and is not a valid model identifier listed on 'https://huggingface.co/models'`,
        diz`Neste laboratório o modelo baixado é ${FP8}`,
      );
    }
    if (!s.driverAtivo) {
      return erro(
        'RuntimeError: No CUDA GPUs are available',
        diz('Confira a placa com nvidia-smi.'),
      );
    }
    const partes = +(val('--pipeline-parallel-size') ?? 1) * +(val('--tensor-parallel-size') ?? 1);
    const tem =
      val('--distributed-executor-backend') === 'ray'
        ? cl.ray.filter(n => n === s.host || cl.nos[n]?.on).length
        : 1;
    if (partes > tem) {
      return erro(
        `ValueError: World size (${partes}) is larger than the number of available GPUs (${tem}) in this node.`,
        diz(
          'Para usar a placa da outra máquina, as duas precisam estar no mesmo Ray: ray status. E o vLLM precisa de --distributed-executor-backend ray.',
        ),
      );
    }
    if (PESO / partes > m.gpu1.vram * 0.9) {
      s.visto.vcheio = true;
      return erro(
        `torch.OutOfMemoryError: CUDA out of memory. Tried to allocate 1.17 GiB. GPU 0 has a total capacity of ${m.gpu1.vram}.00 GiB`,
        diz`Este modelo pede uns ${PESO} GB, e a placa tem ${m.gpu1.vram}. Divida entre as duas máquinas.`,
      );
    }
    cl.servindo = [
      {
        porta: 8000,
        proc: 'vllm',
        geral: true,
        respostas: [
          JSON.stringify({
            object: 'list',
            data: [{ id: modelo, object: 'model', owned_by: 'vllm' }],
          }) + '\n',
        ],
      },
    ];
    cl.ia = { modelo: 'Qwen3 32B FP8', partes: cl.ray.slice(0, partes), parte: PESO / partes };
    return {
      saida: [
        {
          t: `INFO Initializing a V1 LLM engine with config: model='${modelo}', pipeline_parallel_size=${val('--pipeline-parallel-size') ?? 1}`,
          ms: 900,
        },
        { barra: 'Loading safetensors', gb: PESO, ms: 2600 },
        { t: 'INFO Application startup complete.\nINFO Uvicorn running on http://0.0.0.0:8000' },
      ],
      dica: diz('Ele segue ligado em segundo plano. Este terminal continua livre.'),
    };
  }
  if (a[0] === 'bench') {
    if (!cl.servindo.length) {
      return erro(
        'aiohttp.client_exceptions.ClientConnectorError: Cannot connect to host localhost:8000',
        diz('O servidor não está no ar. Ligue com vllm serve antes.'),
      );
    }
    const n = Math.min(256, Math.max(1, +(val('--max-concurrency') ?? 1)));
    const t = lote(n);
    cl.lotes = { ...cl.lotes, [n]: t };
    return {
      saida: [
        { t: '', nl: false, ms: 1600, nos: Object.keys(cl.nos) },
        {
          t: diz`============ Serving Benchmark Result ============\nMaximum request concurrency:       ${n}\nOutput token throughput (tok/s):   ${t.toFixed(1)}\nPor conversa (tok/s):              ${(t / n).toFixed(1)}\n==================================================`,
          c: 'tabela',
        },
      ],
      dica: diz('Valores estimados. O que vale reparar é a proporção entre uma conversa e muitas.'),
    };
  }
  return erro(
    `vllm: error: argument subparser: invalid choice: '${a[0] ?? ''}' (choose from 'serve', 'bench')`,
    diz`Exemplo: vllm serve ${FP8}`,
  );
}

export function ray(a, c) {
  const { s } = c;
  const cl = s.cluster;
  const eu = s.noNome ?? s.host;
  const chefe = Object.hasOwn(cl.nos, cl.ray[0] ?? '') ? null : cl.ray[0];
  if (a[0] === 'start') {
    if (a.includes('--head')) {
      if (s.noNome) {
        return erro(diz('Ray runtime: comece o Ray no servidor principal'), diz('Volte com exit.'));
      }
      cl.ray = [eu];
      return {
        saida: `Local node IP: 10.10.10.1\n\nRay runtime started.\n\nTo add another node to this Ray cluster, run\n  ray start --address='${eu}:6379'`,
      };
    }
    const alvo =
      a.find(x => x.startsWith('--address'))?.split('=')[1] ?? a[a.indexOf('--address') + 1];
    if (!chefe || alvo !== `${chefe}:6379`) {
      return erro(
        `ConnectionError: Could not connect to Ray at ${alvo ?? diz('(sem endereço)')}`,
        diz('Ligue antes o Ray na primeira máquina, com ray start --head --port=6379.'),
      );
    }
    if (!cl.ray.includes(eu)) cl.ray.push(eu);
    return 'Ray runtime started.';
  }
  if (a[0] === 'stop') {
    cl.ray = eu === chefe ? [] : cl.ray.filter(n => n !== eu);
    return 'Stopped all Ray processes.';
  }
  if (a[0] === 'status') {
    if (!cl.ray.length) {
      return erro(
        'ConnectionError: Could not find any running Ray instance.',
        diz('Ligue com: ray start --head --port=6379'),
      );
    }
    s.visto.ray = cl.ray.length;
    return tabela(
      `======== Autoscaler status ========\nActive:\n${cl.ray.map(n => ` 1 node_${S.codigo(n)}  (${n})`).join('\n')}\n\nResources\n 0.0/${cl.ray.length * c.m.cpu.nucleos * 2}.0 CPU\n 0.0/${cl.ray.length}.0 GPU`,
    );
  }
  return erro(
    'Usage: ray [OPTIONS] COMMAND [ARGS]...',
    diz('Aqui funcionam ray start, ray status e ray stop.'),
  );
}
