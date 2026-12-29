// O Painel do cluster, em HTML.
import { diz } from '../idioma.js';
import { PI, num } from './nos.js';
import { estadoNo } from './slurm.js';

const COR = {
  idle: [diz('livre'), '#1d8a4d'],
  alloc: [diz('trabalhando'), '#0d4a96'],
  drain: [diz('fora da fila'), '#b3541e'],
  'down*': [diz('não responde'), '#b3261e'],
  ligado: [diz('ligado'), '#1d8a4d'],
  desligado: [diz('desligado'), '#b3261e'],
};

function curva(med) {
  const ns = Object.keys(med)
    .map(Number)
    .sort((a, b) => a - b);
  const X = n => 60 + Math.log2(n) * 88;
  const Y = g => 330 - (g / 34) * 300;
  const ganho = n => 34.8664 / med[n];
  const pts = ns.map(n => `${X(n)},${Y(ganho(n))}`).join(' ');
  const ideal = [1, 2, 4, 8, 16, 32].map(n => `${X(n)},${Y(n)}`).join(' ');
  return diz`<figure style="background:#fff;border:1px solid var(--linha);max-width:680px"><svg viewBox="0 0 560 380" role="img" aria-label="Ganho de velocidade: ${ns.map(n => diz`${n} processos, ${num(ganho(n))} vezes`).join('; ')}" font-size="14" fill="#3c4a60">${[0, 8, 16, 24, 32].map(g => `<path d="M60 ${Y(g)}H510" stroke="#d3dbe5"/><text x="50" y="${Y(g) + 5}" text-anchor="end">${g}×</text>`).join('')}${[1, 2, 4, 8, 16, 32].map(n => `<text x="${X(n)}" y="354" text-anchor="middle">${n}</text>`).join('')}<text x="285" y="375" text-anchor="middle">processos</text><polyline points="${ideal}" fill="none" stroke="#5a6779" stroke-width="2" stroke-dasharray="5 5"/><text x="${X(16) - 8}" y="${Y(20)}" text-anchor="end">se dobrasse sempre</text><polyline points="${pts}" fill="none" stroke="#0d4a96" stroke-width="3"/>${ns.map(n => `<circle cx="${X(n)}" cy="${Y(ganho(n))}" r="5" fill="#0d4a96"/>${n > 2 ? `<text x="${X(n) + 8}" y="${Y(ganho(n)) + 18}" fill="#0e1c2f" font-weight="600">${num(ganho(n))}×</text>` : ''}`).join('')}</svg></figure>`;
}

/**
 * Desenho do cluster em HTML. Só entra texto que o próprio simulador criou, menos os nomes do
 * Kubernetes, que passam por h.
 */
export function painelCluster(s, h) {
  const cl = s.cluster;
  const k = cl.k3s;
  const nomes = [s.host, ...Object.keys(cl.nos)];
  const linha = n => {
    const no = cl.nos[n];
    const e = !no
      ? 'ligado'
      : ((s.servicos.slurmctld?.on && cl.conf ? estadoNo(s, n) : null) ??
        (no.on ? 'ligado' : 'desligado'));
    const [t, cor] = COR[no && !no.on ? 'desligado' : e];
    const pods = k?.pods.filter(p => p.no === n && !p.fim) ?? [];
    const ia = cl.ia?.partes.includes(n);
    return `<tr><th>${h(n)}</th><td><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${cor};margin-right:8px"></i>${t}</td>${k ? `<td>${pods.map(p => h(p.dep)).join(', ') || diz('nenhuma cópia')}</td>` : ''}${cl.ia ? `<td>${ia ? diz`<div class="trilho"><i style="width:${Math.min(100, (cl.ia.parte / 24) * 100)}%"></i></div>${num(cl.ia.parte)} GB do modelo` : diz('sem parte')}</td>` : ''}</tr>`;
  };
  const n = Object.keys(cl.medidas).length;
  const l = Object.entries(cl.lotes ?? {});
  return diz`<div class="app"><div><h4>O cluster agora</h4><p>${cl.ia ? diz`${cl.ia.modelo} dividido em ${cl.ia.partes.length} ${cl.ia.partes.length > 1 ? 'partes' : diz('parte')}.` : k ? diz('Cada cópia do site e a máquina em que ela está.') : diz('Um master que manda e os workers que calculam.')}</p></div><table><tr><th>Máquina</th><th>Estado</th>${k ? diz('<th>Cópias</th>') : ''}${cl.ia ? diz('<th>IA</th>') : ''}</tr>${nomes.map(linha).join('')}</table>
    ${n > 1 ? diz`<div><h4>Quanto cada processo ajuda</h4><p>${Object.keys(cl.medidas).every(x => PI[x]) ? diz('Tempos medidos em um cluster de verdade.') : diz('Os pontos fora de 1, 2, 4, 8, 16 e 32 são estimados.')}</p></div>${curva(cl.medidas)}` : ''}${l.length ? diz`<table><tr><th>Conversas juntas</th><th>Total (tokens/s)</th><th>Cada uma</th></tr>${l.map(([q, t]) => `<tr><td>${q}</td><td>${num(t, 0)}</td><td>${num(t / q)}</td></tr>`).join('')}</table><p>Velocidades estimadas.</p>` : ''}</div>`;
}
