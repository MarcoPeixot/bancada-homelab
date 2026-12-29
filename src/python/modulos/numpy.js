// numpy e cupy: só o que os exemplos do cluster usam.
import { diz } from '../../idioma.js';
import { NUM, chamar, lista } from '../execucao.js';
import { I, N, Tupla, execucao, lancar, nat } from '../valores.js';
import { anotado, mod, objeto } from './apoio.js';

// numpy, cupy e numba: só o que a aula de GPU usa. Vêm com o pacote do CuPy, em máquinas com placa
// da NVIDIA.
// shortcut: as matrizes guardam tamanho e tempo, não os valores. Fazer as contas de verdade se um
// exercício precisar do resultado.
function matriz(gpu, ...lados) {
  const o = objeto('ndarray', {
    shape: new Tupla(lados.map(I)),
    size: I(lados.reduce((a, b) => a * b, 1)),
    nbytes: I(lados.reduce((a, b) => a * b, 1) * 4),
    ndim: I(lados.length),
    astype: () => o,
    dtype: 'float32',
  });
  o.gpu = gpu;
  o.lados = lados;
  o.cls.attrs.set(
    '__repr__',
    Object.assign(
      nat('__repr__', () => diz`<matriz ${lados.join(' x ')}, sem os valores no simulador>`),
      { liga: true },
    ),
  );
  return o;
}

const ehMatriz = (a, gpu) => {
  if (!a?.lados) {
    lancar('TypeError', diz('aqui só entram matrizes criadas com random.rand, zeros ou ones'));
  }
  if (a.gpu !== gpu) {
    lancar(
      'TypeError',
      gpu
        ? "Unsupported type <class 'numpy.ndarray'>"
        : 'Implicit conversion to a NumPy array is not allowed. Please use `.get()` to construct a NumPy array explicitly.',
    );
  }
  return a;
};

const contas = (a, b) => {
  if (a.lados.at(-1) !== b.lados[0]) {
    lancar('ValueError', `shapes (${a.lados}) and (${b.lados}) not aligned`);
  }
  return 2 * a.lados[0] * a.lados.at(-1) * (b.lados[1] ?? 1);
};

function matematica(gpu) {
  const placa = () => execucao.c.m.gpu1;
  const nova = l =>
    matriz(
      gpu,
      ...l
        .flatMap(x => (x instanceof Tupla || Array.isArray(x) ? lista(x) : [x]))
        .filter(NUM)
        .map(N),
    );
  // estimativas: 16 operações por ciclo e núcleo no processador, e um terço da banda da placa em
  // contas por byte
  const dot = ([a, b]) => {
    ehMatriz(a, gpu);
    ehMatriz(b, gpu);
    const n = contas(a, b);
    if (gpu) {
      execucao.fila = (execucao.fila ?? 0) + 6e-5 + n / (placa().banda * 2.8e10);
      execucao.dormiu += 1e-5;
    } else {
      execucao.dormiu += 8e-6 + n / (execucao.c.m.cpu.nucleos * 6.4e10);
    }
    return matriz(gpu, a.lados[0], ...(b.lados[1] ? [b.lados[1]] : []));
  };
  const itens = {
    float32: 'float32',
    float64: 'float64',
    zeros: nova,
    ones: nova,
    random: objeto('random', { rand: nova }),
    dot,
    matmul: dot,
  };
  if (!gpu) return itens;
  const copiar = a => {
    execucao.dormiu += 1e-4 + a.lados.reduce((x, y) => x * y, 4) / 2e10;
  };
  const esperarPlaca = () => {
    execucao.dormiu += execucao.fila ?? 0;
    execucao.fila = 0;
    return null;
  };
  return {
    ...itens,
    asarray: ([a]) => {
      if (a.gpu) return a;
      ehMatriz(a, false);
      if (a.lados.reduce((x, y) => x * y, 4) > placa().vram * 1e9) {
        lancar('MemoryError', 'Out of memory allocating on the GPU');
      }
      copiar(a);
      return matriz(true, ...a.lados);
    },
    asnumpy: ([a]) => {
      ehMatriz(a, true);
      esperarPlaca();
      copiar(a);
      return matriz(false, ...a.lados);
    },
    cuda: objeto('cuda', {
      Stream: objeto('Stream', { null: objeto('Stream', { synchronize: esperarPlaca }) }),
    }),
  };
}

const comCupy = f => () =>
  execucao.c.s.pacotes.includes('cupy')
    ? f()
    : lancar(
        'ModuleNotFoundError',
        diz(
          "No module named 'cupy'. No simulador, numpy, cupy e numba existem no objetivo GPU por dentro",
        ),
      );

export const NUMPY = {
  numpy: comCupy(() => mod('numpy', matematica(false))),
  cupy: comCupy(() => mod('cupy', matematica(true))),
  numba: comCupy(() =>
    mod('numba', {
      njit: ([f]) => {
        let pronta = false;
        return nat('njit', (a, kw) => {
          const antes = performance.now();
          const r = chamar(f, a, kw);
          const real = anotado(() => (performance.now() - antes) / 1000);
          execucao.dormiu += real / 90 - real + (pronta ? 0 : 0.42);
          pronta = true;
          return r;
        });
      },
    }),
  ),
};
