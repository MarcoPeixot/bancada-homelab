import test from 'node:test';
import assert from 'node:assert/strict';
import { dividir, lote } from '../src/cluster/ia.js';
import { abrirNomes, fecharNomes } from '../src/cluster/nos.js';
import { painelCluster } from '../src/cluster/painel.js';
import { deOnde, guardarCluster, seguirCluster } from '../src/cluster/partida.js';
import { executar, prompt, visitar } from '../src/linux/linux.js';
import { iniciar } from '../src/linux/sistema/partida.js';
import { gravar } from '../src/linux/sistema/pastas.js';
import { MODELOS } from '../src/regras/desempenho.js';
import { instalar } from '../src/regras/montagem.js';
import { peca } from '../src/regras/pecas.js';
import { MISSOES_CLUSTER } from '../src/trilhas/cluster.js';
import { servidorQuebrado } from '../src/trilhas/consertos.js';
import { passos } from '../src/trilhas/passos.js';
import { diz } from '../src/idioma.js';
import { noIdioma } from './no-idioma.js';

const montar = ids => ids.split(' ').reduce((m, id) => instalar(m, peca(id)), {});
const PC = montar('m3080i3 so4-16 nvme');

const abrir = id => {
  const x = MISSOES_CLUSTER.find(y => y.id === id);
  const m = montar(x.pecas);
  return { x, m, s: iniciar(servidorQuebrado(x, m), m) };
};

const roda = (s, m, ...l) => {
  let r;
  for (const c of l) {
    r = executar(s, c, m);
    s = r.s;
  }
  return {
    s,
    texto: r.saida
      .map(x => x.t ?? '')
      .join('\n')
      .replace(/\x1b\[[\d;]*m/g, ''),
  };
};

const completar = (id, s0) => {
  let { x, m, s } = abrir(id);
  let n = 0;
  s = s0 ? iniciar(s0, m) : s;
  for (let p; (p = passos(s, m, x).find(q => !q.ok)) && n < 40; n++) {
    if (p.painel) {
      assert.doesNotMatch(painelCluster(s, String), /undefined|NaN/);
      s = { ...s, visto: { ...s.visto, painel: true } };
    } else if (p.url) {
      const v = visitar(s, p.url);
      assert.equal(v.r.status, 200, `${id}: ${JSON.stringify(v.r)}`);
      s = v.s;
    } else {
      const r = executar(s, p.cmd, m);
      s = r.s;
      const errou = r.saida.some(y => y.c === 'erro');
      assert.equal(
        errou,
        noIdioma(/^Tentar /, /^Try /).test(p.titulo),
        `${id}: ${p.cmd}: ${JSON.stringify(r.saida)}`,
      );
      if (r.acao?.tipo === 'nano') {
        assert.equal(gravar(s, r.acao.caminho, p.exemplo, r.acao.root), null);
      }
    }
    assert.ok(
      passos(s, m, x).find(q => q.titulo === p.titulo)?.ok,
      `${id}: ${p.titulo} não concluiu: ${JSON.stringify(s.historico.slice(-1))}`,
    );
  }
  assert.ok(
    passos(s, m, x).every(q => q.ok),
    id,
  );
  return JSON.parse(JSON.stringify(s));
};

test('cluster: seguir cada roteiro ao pé da letra completa o objetivo', () => {
  for (const { id } of MISSOES_CLUSTER) completar(id);
});

test('cluster contínuo: em qualquer ordem, o próximo objetivo segue de onde a pessoa parou', () => {
  const missao = id => MISSOES_CLUSTER.find(x => x.id === id);
  const fim = (g, id, s0) => {
    const s = completar(id, s0);
    s.cluster.feitas = [...new Set([...(s.cluster.feitas ?? []), id])];
    return guardarCluster(g, s);
  };
  let g;
  for (const ordem of [
    ['cl0', 'cl1', 'cl2', 'cl3'],
    ['cl0', 'cl1', 'cl3', 'cl2'],
    ['cl0', 'cl2', 'cl1', 'cl3'],
    ['cl0', 'cl2', 'cl3', 'cl1'],
    ['cl0', 'cl3', 'cl1', 'cl2'],
    ['cl0', 'cl3', 'cl2', 'cl1'],
    ['cl1', 'cl2', 'cl3'],
    ['cl2', 'cl3'],
  ]) {
    g = [];
    for (const id of ordem) {
      const de = deOnde(g, missao(id));
      assert.equal(!!de, id !== ordem[0], `${ordem}: ${id}`);
      const s0 = de && seguirCluster(de, missao(id));
      if (s0) {
        const m = abrir(id).m;
        const falta = passos(iniciar(s0, m), m, missao(id))
          .filter(p => p.ok)
          .map(p => p.titulo);
        assert.deepEqual(falta, [], `${ordem}: ${id} já começou com passos prontos`);
      }
      g = fim(g, id, s0);
    }
    assert.deepEqual(g.at(-1).cluster.feitas, ordem);
  }
  g = fim([], 'cl0');
  g[0].arquivos['/home/ana/meu.txt'] = 'oi';
  g = fim(g, 'cl1', seguirCluster(g[0], missao('cl1')));
  const s = seguirCluster(deOnde(g, missao('cl2')), missao('cl2'));
  assert.equal(s.arquivos['/home/ana/meu.txt'], 'oi');
  assert.ok(s.arquivos['/home/ana/pi']);
  assert.ok(g[1].historico.length, 'o retrato guardado não muda');
  assert.deepEqual(
    deOnde(g, missao('cl1')).cluster.feitas,
    ['cl0'],
    'recomeçar volta ao fim do objetivo anterior',
  );
  assert.equal(deOnde(g, missao('cl0')), null);
  assert.equal(
    guardarCluster(g, { cluster: { feitas: ['cl1'] } }),
    g,
    'a base pronta não apaga o cluster da pessoa',
  );
  assert.equal(
    deOnde(guardarCluster(g, { cluster: { feitas: ['cl0'] } }), missao('cl2')).cluster.feitas
      .length,
    1,
    'montar do zero de novo substitui o antigo',
  );
});

test('cluster: nomes, fila, worker desligado e sessão no worker', () => {
  assert.deepEqual(abrirNomes('c[1-3],x9'), ['c1', 'c2', 'c3', 'x9']);
  assert.equal(fecharNomes(['c1', 'c2', 'c4']), 'c[1-2,4]');
  let { s, m } = abrir('cl2');
  assert.match(roda(s, m, 'srun -n 33 hostname').texto, /not available/);
  assert.match(roda(s, m, 'srun -n 0 hostname').texto, /Invalid numeric/);
  s = roda(
    s,
    m,
    'mpicc pi.c -o pi',
    "printf '#!/bin/bash\\n#SBATCH -n 32\\nsrun ./pi\\n' > t.sh",
    'ssh c3 sudo poweroff',
    'sbatch t.sh',
  ).s;
  s = roda(s, m, 'sbatch -N 4 t.sh').s;
  assert.match(roda(s, m, 'squeue').texto, /PD/);
  assert.match(roda(s, m, 'sinfo').texto, /down\*\s+c3/);
  s = roda(s, m, 'scancel 1', 'scancel 2').s;
  assert.equal(s.cluster.fila.length, 0);
  s = roda(s, m, 'sudo etherwake c3', 'sbatch t.sh').s;
  assert.match(roda(s, m, 'squeue').texto, / R /);
  s = roda(s, m, 'ls').s;
  assert.match(roda(s, m, 'cat slurm-3.out').texto, /1\.6198/);
  s = roda(s, m, 'ssh c1').s;
  assert.match(prompt(s), /@c1/);
  assert.equal(roda(s, m, 'hostname').texto, 'c1');
  s = roda(s, m, 'echo oi > nota', 'exit').s;
  assert.equal(roda(s, m, 'hostname').texto, 'master');
  assert.equal(roda(s, m, 'cat nota').texto, 'oi', 'a pasta pessoal é a mesma');
  assert.equal(iniciar(roda(s, m, 'ssh c1').s, m).no, null);
});

test('cluster: Kubernetes mantém o número de cópias, e o YAML torto dá erro', () => {
  let { s, m } = abrir('cl2');
  s = roda(s, m, 'curl -sfL https://get.k3s.io | sh -').s;
  assert.match(roda(s, m, 'kubectl get nodes').texto, /permission denied/);
  assert.match(
    roda(
      s,
      m,
      'pdsh -w c1 "curl -sfL https://get.k3s.io | K3S_URL=https://master:6443 K3S_TOKEN=x sh -"',
    ).texto,
    /token/,
  );
  gravar(
    s,
    '/home/ana/a.yaml',
    'kind: Deployment\nmetadata:\n  name: a\nspec:\n  replicas: 2\n  template:\n    spec:\n      containers:\n      - name: a\n        image: naoexiste\n',
    false,
  );
  s = roda(s, m, 'sudo kubectl apply -f a.yaml').s;
  assert.match(roda(s, m, 'sudo kubectl get pods').texto, /ImagePullBackOff/);
  const p = s.cluster.k3s.pods[0].nome;
  s = roda(s, m, `sudo kubectl delete pod ${p}`).s;
  assert.equal(s.cluster.k3s.pods.length, 2);
  assert.ok(!s.cluster.k3s.pods.some(x => x.nome === p));
  gravar(s, '/home/ana/b.yaml', 'kind: Deployment\n\tx: 1\n', false);
  assert.match(roda(s, m, 'sudo kubectl apply -f b.yaml').texto, /error/);
  for (const l of [
    'kubectl',
    'sudo kubectl',
    'sudo kubectl get',
    'sudo kubectl scale deployment',
    'sudo kubectl logs',
    'sudo kubectl describe pod',
    'sudo kubectl drain',
    'sudo kubectl rollout',
    'srun',
    'sbatch',
    'scontrol',
    'pdsh',
    'pdsh -w',
    'ssh',
    'ssh c9',
    'llama-cli',
    'vllm',
    'ray',
    'ping',
    'module',
    'mpicc',
    'date',
    'df -h',
    'help',
    'squeue x',
    'etherwake',
  ]) {
    roda(s, m, l);
  }
});

test('cluster: dividir faz caber mas não acelera, e lote rende mais no total', () => {
  assert.ok(dividir(PC, MODELOS.m32, 0).falta);
  assert.ok(dividir(PC, MODELOS.m32, 4).tps > 1);
  assert.ok(dividir(PC, MODELOS.m8, 4).tps < dividir(PC, MODELOS.m8, 0).tps);
  assert.ok(lote(32) > lote(1) * 8 && lote(32) / 32 < lote(1));
});

test('cluster do zero: fora de ordem dá erro com pista, e só liga quem está cadastrado', () => {
  let { s, m } = abrir('cl0');
  const mac = 'sudo ether-wake d8:9e:f3:1a:20:c1';
  assert.match(prompt(s), /^\[ana@master ~\]\$/);
  assert.match(roda(s, m, 'cat /etc/os-release').texto, /Rocky/);
  assert.match(roda(s, m, 'pdsh -w c1 uptime').texto, /not found/);
  assert.match(roda(s, m, 'sudo wwctl node list').texto, /not found/);
  assert.match(roda(s, m, 'sudo dnf -y install ohpc-base').texto, /Unable to find/);
  assert.match(roda(s, m, mac).texto, /PXE-E51/);
  assert.match(roda(s, m, 'sudo nmcli con up enp0s31f6').texto, /failed/);
  const x = MISSOES_CLUSTER[0];
  const ate = t => {
    for (let p; (p = passos(s, m, x).find(q => !q.ok)).titulo !== t;) {
      const r = executar(s, p.cmd, m);
      s = r.s;
      if (r.acao?.tipo === 'nano') gravar(s, r.acao.caminho, p.exemplo, r.acao.root);
    }
  };
  ate(diz('Rodar o cadastro'));
  assert.match(roda(s, m, mac).texto, /configure --all/, 'cadastrado, mas o DHCP não sabe');
  assert.match(roda(s, m, 'pdsh -w c1 uptime').texto, /resolve/);
  ate(diz('Ligar os quatro'));
  const sem = roda(s, m, 'sudo systemctl start firewalld', mac);
  assert.match(sem.texto, /firewall/);
  assert.ok(!sem.s.cluster.nos.c1);
  s = roda(s, m, mac).s;
  assert.deepEqual(Object.keys(s.cluster.nos), ['c1']);
  assert.ok(s.cluster.nos.c1.slurmd);
  assert.match(roda(s, m, 'ssh c1 hostname').texto, /^c1$/);
  s = iniciar(s, m);
  assert.ok(s.servicos.dhcpd.on && !s.fw.ativo);
  assert.match(roda(s, m, 'ip a').texto, /10\.10\.10\.1\/24/);
  for (const l of [
    'wwctl',
    'sudo wwctl',
    'sudo wwctl image',
    'sudo wwctl image exec rocky-9',
    'sudo wwctl image exec rocky-9 -- ls',
    'sudo wwctl overlay import',
    'sudo wwctl node add',
    'sudo wwctl node add c9',
    'sudo wwctl profile set',
    'sudo wwctl node delete c1',
    'nmcli',
    'nmcli con',
    'sudo ether-wake',
    'sudo ether-wake c3',
    'sudo dnf install htop',
    'dnf',
    'sudo dnf config-manager',
    'getenforce',
    'fastfetch',
    'hostnamectl',
    'mpicc',
    'sinfo',
    'man wwctl',
    'journalctl -u warewulfd',
    'python3 --version',
    'help',
  ]) {
    assert.doesNotMatch(roda(s, m, l).texto, /undefined|NaN/, l);
  }
});
