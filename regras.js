// Catálogo e regras do simulador. Sem DOM nem 3D: testado com `node --test`.
// Uma montagem é { gabinete, placa, cpu, cooler, ram, disco, gpu1, gpu2, fonte }, cada chave com uma peça.
// Mini PCs são gabinetes que já trazem placa, processador, cooler e fonte: essas peças têm `fixo`.

// Preços são valores de jogo, não cotação.
const fixas = (id, watts, dissipa, fonte, placa, cpu) => ({
  placa: { id: id + '-placa', tipo: 'placa', slots: 0, so: true, base: 8, ddr: 'DDR4', soquete: 'soldado', ...placa, preco: 0, fixo: true }, cpu: { id: id + '-cpu', tipo: 'cpu', soquete: 'soldado', marca: 'Intel', watts, ...cpu, preco: 0, fixo: true },
  cooler: { id: id + '-cooler', tipo: 'cooler', nome: 'Cooler do mini PC', dissipa, preco: 0, fixo: true }, fonte: { id: id + '-fonte', tipo: 'fonte', nome: `Fonte externa de ${fonte} W`, watts: fonte, preco: 0, fixo: true },
});
export const PECAS = [
  // gpu: comprimento máximo da placa de vídeo, em unidades de 10 cm. discos: quantas vagas o gabinete tem
  { id: 'gtorre', tipo: 'gabinete', nome: 'Torre branca com vidro', preco: 280, discos: 3 },
  { id: 'gmadeira', tipo: 'gabinete', nome: 'Torre com frente de madeira', preco: 650, discos: 3 },
  { id: 'gcompacta', tipo: 'gabinete', nome: 'Compacta micro-ATX', preco: 220, discos: 1, micro: true, gpu: 2.6 },
  { id: 'm3080', tipo: 'gabinete', nome: 'Dell OptiPlex 3080 Micro (usado)', curto: 'OptiPlex Micro', preco: 1100, discos: 2, mini: true, traz: fixas('m3080', 35, 35, 65, { nome: 'OptiPlex 3080 Micro' }, { nome: 'Core i5-10500T', chip: 'i5-10500T', nucleos: 6, video: 5, fps: 60 }) },
  { id: 'm3080i3', tipo: 'gabinete', nome: 'Dell OptiPlex 3080 Micro, Core i3 (usado)', curto: 'OptiPlex Micro', preco: 850, discos: 2, mini: true, traz: fixas('m3080i3', 35, 35, 65, { nome: 'OptiPlex 3080 Micro' }, { nome: 'Core i3-10100T', chip: 'i3-10100T', nucleos: 4, video: 5, fps: 55 }) },
  { id: 'm7010', tipo: 'gabinete', nome: 'Dell OptiPlex 7010 Micro', curto: 'OptiPlex Micro', preco: 2600, discos: 2, mini: true, traz: fixas('m7010', 35, 35, 90, { nome: 'OptiPlex 7010 Micro' }, { nome: 'Core i5-13500T', chip: 'i5-13500T', nucleos: 14, linhas: 20, video: 10, fps: 90 }) },
  { id: 'mn100', tipo: 'gabinete', nome: 'Mini PC N100', curto: 'N100', preco: 750, discos: 2, mini: true, traz: fixas('mn100', 6, 10, 36, { nome: 'Mini PC N100', base: 5, canal: 1 }, { nome: 'Processor N100', chip: 'N100', nucleos: 4, linhas: 4, video: 4, fps: 30 }) },

  { id: 'pi5', tipo: 'gabinete', nome: 'Raspberry Pi 5, 16 GB', curto: 'Raspberry Pi', preco: 1300, discos: 0, mini: true, pi: true, traz: { ...fixas('pi5', 8, 12, 27, { nome: 'Raspberry Pi 5', base: 3 }, { nome: 'Cortex-A76', marca: 'ARM', arm: true, chip: 'BCM2712', nucleos: 4, linhas: 4, video: 2, fps: 12 }), ram: { id: 'pi5-ram', tipo: 'ram', nome: '16 GB LPDDR4X soldada', gb: 16, ddr: 'LPDDR4X', banda: 17, so: true, preco: 0, fixo: true } } },

  { id: 'b550m', tipo: 'placa', nome: 'Placa B550M', preco: 700, soquete: 'AM4', ddr: 'DDR4', slots: 1, micro: true },
  { id: 'b650', tipo: 'placa', nome: 'Placa B650', preco: 1200, soquete: 'AM5', ddr: 'DDR5', slots: 1 },
  { id: 'x670e', tipo: 'placa', nome: 'Placa X670E Creator', preco: 3200, soquete: 'AM5', ddr: 'DDR5', slots: 2 },

  { id: 'h610m', tipo: 'placa', nome: 'Placa H610M', preco: 550, soquete: 'LGA1700', ddr: 'DDR4', slots: 1, micro: true },
  { id: 'z790', tipo: 'placa', nome: 'Placa Z790', preco: 1900, soquete: 'LGA1700', ddr: 'DDR5', slots: 1 },

  // fps: teto de quadros que o processador sustenta em um jogo pesado
  { id: 'r5600g', tipo: 'cpu', nome: 'Ryzen 5 5600G', preco: 800, soquete: 'AM4', nucleos: 6, watts: 65, video: 16, fps: 85 },
  { id: 'r5700x', tipo: 'cpu', nome: 'Ryzen 7 5700X', preco: 1100, soquete: 'AM4', nucleos: 8, watts: 65, video: 0, fps: 105 },
  { id: 'r7600', tipo: 'cpu', nome: 'Ryzen 5 7600', preco: 1300, soquete: 'AM5', nucleos: 6, watts: 65, video: 5, fps: 130 },
  { id: 'r7800x3d', tipo: 'cpu', nome: 'Ryzen 7 7800X3D', preco: 2600, soquete: 'AM5', nucleos: 8, watts: 120, video: 5, fps: 180 },
  { id: 'r7950x', tipo: 'cpu', nome: 'Ryzen 9 7950X', preco: 3300, soquete: 'AM5', nucleos: 16, watts: 170, video: 5, fps: 145 },

  { id: 'i312100', tipo: 'cpu', nome: 'Core i3-12100', marca: 'Intel', preco: 750, soquete: 'LGA1700', nucleos: 4, watts: 60, video: 5, fps: 105 },
  { id: 'i514400', tipo: 'cpu', nome: 'Core i5-14400', marca: 'Intel', preco: 1300, soquete: 'LGA1700', nucleos: 10, linhas: 16, watts: 65, video: 6, fps: 130 },
  { id: 'i714700k', tipo: 'cpu', nome: 'Core i7-14700K', marca: 'Intel', preco: 2700, soquete: 'LGA1700', nucleos: 20, linhas: 28, watts: 253, video: 6, fps: 165 },

  { id: 'box', tipo: 'cooler', nome: 'Cooler box', preco: 120, dissipa: 65 },
  { id: 'torre', tipo: 'cooler', nome: 'Cooler torre dupla', preco: 350, dissipa: 220 },
  { id: 'aio', tipo: 'cooler', nome: 'Water cooler 240 mm', preco: 700, dissipa: 280, radiador: true },

  // banda: DDR4-3200 e DDR5-5200 em dual channel, em GB/s
  { id: 'd4-16', tipo: 'ram', nome: '16 GB DDR4 (2×8)', preco: 350, gb: 16, ddr: 'DDR4', banda: 51 },
  { id: 'd4-32', tipo: 'ram', nome: '32 GB DDR4 (2×16)', preco: 650, gb: 32, ddr: 'DDR4', banda: 51 },
  { id: 'd5-32', tipo: 'ram', nome: '32 GB DDR5 (2×16)', preco: 900, gb: 32, ddr: 'DDR5', banda: 83 },
  { id: 'd5-64', tipo: 'ram', nome: '64 GB DDR5 (2×32)', preco: 1700, gb: 64, ddr: 'DDR5', banda: 83 },

  { id: 'so4-16', tipo: 'ram', nome: '16 GB DDR4 SODIMM (2×8)', preco: 330, gb: 16, ddr: 'DDR4', banda: 51, so: true },
  { id: 'so4-32', tipo: 'ram', nome: '32 GB DDR4 SODIMM (2×16)', preco: 620, gb: 32, ddr: 'DDR4', banda: 51, so: true },
  { id: 'so4-64', tipo: 'ram', nome: '64 GB DDR4 SODIMM (2×32)', preco: 1250, gb: 64, ddr: 'DDR4', banda: 51, so: true },

  { id: 'hdd', tipo: 'disco', nome: 'HD 4 TB', preco: 600, tb: 4, mbs: 180, ssd: false, m2: false },
  { id: 'sata', tipo: 'disco', nome: 'SSD SATA 1 TB', preco: 450, tb: 1, mbs: 550, ssd: true, m2: false },
  { id: 'nvme', tipo: 'disco', nome: 'SSD NVMe 2 TB', preco: 900, tb: 2, mbs: 3500, ssd: true, m2: true },
  { id: 'sata2', tipo: 'disco', nome: 'SSD SATA 2 TB', preco: 800, tb: 2, mbs: 550, ssd: true, m2: false },
  { id: 'nvme1', tipo: 'disco', nome: 'SSD NVMe 1 TB', preco: 480, tb: 1, mbs: 3500, ssd: true, m2: true },
  { id: 'nvme5', tipo: 'disco', nome: 'SSD NVMe 4 TB, PCIe 5.0', preco: 4200, tb: 4, mbs: 14000, ssd: true, m2: true },

  // fps: desempenho relativo em jogos, com a RTX 3060 valendo 100
  { id: 'g1650', tipo: 'gpu', nome: 'GTX 1650', chip: 'TU117', preco: 900, vram: 4, banda: 128, watts: 75, comp: 1.9, esp: 0.38, fps: 40 },
  { id: 'g3060', tipo: 'gpu', nome: 'RTX 3060', chip: 'GA106', preco: 1900, vram: 12, banda: 360, watts: 170, comp: 2.42, esp: 0.4, fps: 100 },
  { id: 'g4060ti', tipo: 'gpu', nome: 'RTX 4060 Ti', chip: 'AD106', preco: 3200, vram: 16, banda: 288, watts: 165, comp: 2.5, esp: 0.42, fps: 133 },
  { id: 'g5070', tipo: 'gpu', nome: 'RTX 5070', pinos16: true, chip: 'GB205', preco: 4800, vram: 12, banda: 672, watts: 250, comp: 2.45, esp: 0.42, fps: 215 },
  { id: 'g3090', tipo: 'gpu', nome: 'RTX 3090 (usada)', chip: 'GA102', preco: 5000, vram: 24, banda: 936, watts: 350, comp: 3.13, esp: 0.56, fps: 205 },
  { id: 'rx9070xt', tipo: 'gpu', nome: 'RX 9070 XT', chip: 'Navi 48', amd: true, preco: 5200, vram: 16, banda: 640, watts: 304, comp: 2.9, esp: 0.5, fps: 265 },
  { id: 'g5080', tipo: 'gpu', nome: 'RTX 5080', pinos16: true, chip: 'GB203', preco: 9500, vram: 16, banda: 960, watts: 360, comp: 3.04, esp: 0.42, fps: 310 },
  { id: 'g5090', tipo: 'gpu', nome: 'RTX 5090', pinos16: true, chip: 'GB202', preco: 20000, vram: 32, banda: 1792, watts: 575, comp: 3.04, esp: 0.5, fps: 450 },

  { id: 'r2g', tipo: 'rede', nome: 'Placa de rede 2,5 Gb/s', chip: 'Intel Corporation Ethernet Controller I226-V', preco: 180, gbps: 2.5 },
  { id: 'r10g', tipo: 'rede', nome: 'Placa de rede 10 Gb/s', chip: 'Intel Corporation Ethernet Controller X550', preco: 750, gbps: 10 },

  { id: 'rk6', tipo: 'rack', nome: 'Rack aberto de 6 prateleiras', preco: 350 },
  { id: 'rk6s', tipo: 'rack', nome: 'Rack com switch de 8 portas', preco: 520, switch: true },

  { id: 'nb600', tipo: 'nobreak', nome: 'Nobreak 600 VA', preco: 450, watts: 300, wh: 84 },
  { id: 'nb1500', tipo: 'nobreak', nome: 'Nobreak 1500 VA', preco: 1500, watts: 900, wh: 216 },

  { id: 'f450', tipo: 'fonte', nome: 'Fonte 450 W', preco: 300, watts: 450 },
  { id: 'f650', tipo: 'fonte', nome: 'Fonte 650 W', preco: 500, watts: 650 },
  { id: 'f850', tipo: 'fonte', nome: 'Fonte 850 W', preco: 800, watts: 850 },
  { id: 'f1200', tipo: 'fonte', nome: 'Fonte 1200 W', preco: 1600, watts: 1200 },
  { id: 'f1600', tipo: 'fonte', nome: 'Fonte 1600 W', preco: 2600, watts: 1600 },
];
export const peca = id => PECAS.find(p => p.id === id);

// ---- Mac mini. Núcleos, memória e banda: ficha da Apple. Só os preços de R$ 10.800 e R$ 19.000 foram divulgados; o que cada opção acrescenta é valor de jogo.
export const MAC_CHIPS = [
  { id: 'm6', nome: 'M6', nucleos: 12, gpu: 12, preco: 10800, mems: [16, 24, 32], ssds: [256, 512, 1000, 2000], banda: gb => gb > 16 ? 170 : 153, watts: 45, para: 'Servidor de casa, Docker e modelos pequenos.' },
  { id: 'm5p', nome: 'M5 Pro', nucleos: 15, gpu: 16, preco: 19000, mems: [24, 48, 64], ssds: [512, 1000, 2000, 4000], banda: () => 307, watts: 90, para: 'O dobro da velocidade de memória: é o que conta para IA.' },
  { id: 'm5px', nome: 'M5 Pro, 18 núcleos', curto: 'M5 Pro', nucleos: 18, gpu: 20, preco: 21500, mems: [24, 48, 64], ssds: [512, 1000, 2000, 4000], banda: () => 307, watts: 100, para: 'Mais núcleos para compilar e rodar muita coisa junta. Na IA, a memória é a mesma.' },
];
export const MAC = { chip: 'm6', gb: 16, ssd: 256, rede: 2.5 };
/** Acerta uma configuração que o chip não oferece. */
export function acertarMac(c) { const k = MAC_CHIPS.find(x => x.id === c?.chip) ?? MAC_CHIPS[0]; return { chip: k.id, gb: k.mems.includes(+c?.gb) ? +c.gb : k.mems[0], ssd: k.ssds.includes(+c?.ssd) ? +c.ssd : k.ssds[0], rede: +c?.rede === 10 ? 10 : 2.5 }; }
export const extraMac = { gb: (k, v) => (v - k.mems[0]) * 325, ssd: (k, v) => Math.round((v - k.ssds[0]) / 256) * 1100, rede: v => v === 10 ? 1000 : 0 };
export function precoMac(c) { const k = MAC_CHIPS.find(x => x.id === c.chip); return k.preco + extraMac.gb(k, c.gb) + extraMac.ssd(k, c.ssd) + extraMac.rede(c.rede); }
/** O Mac configurado no mesmo formato de uma montagem. Tudo é soldado: outra configuração é outro Mac. */
export function maquinaMac(c) {
  const k = MAC_CHIPS.find(x => x.id === c.chip), id = `mac-${c.chip}-${c.gb}-${c.ssd}-${c.rede}`, tb = c.ssd / 1000, f = { preco: 0, fixo: true };
  const traz = { placa: { id, tipo: 'placa', nome: 'Mac mini', mac: true, slots: 0, soquete: 'soldado', base: 5, rede: c.rede, ...f }, cpu: { id, tipo: 'cpu', nome: 'Apple ' + (k.curto ?? k.nome), marca: 'Apple', nucleos: k.nucleos, linhas: k.nucleos, gpu: k.gpu, watts: k.watts, video: 60, fps: 100, ...f }, cooler: { id, tipo: 'cooler', nome: 'Ventoinha do Mac mini', dissipa: 155, ...f }, ram: { id, tipo: 'ram', nome: `${c.gb} GB de memória unificada`, gb: c.gb, banda: k.banda(c.gb), ...f }, disco: { id, tipo: 'disco', nome: `SSD de ${c.ssd < 1000 ? c.ssd + ' GB' : tb + ' TB'}`, tb, mbs: 6000, ssd: true, m2: true, ...f }, fonte: { id, tipo: 'fonte', nome: 'Fonte interna', watts: 155, ...f } };
  return { gabinete: { id, tipo: 'gabinete', nome: 'Mac mini', mac: true, preco: precoMac(c), traz }, ...traz };
}
/** Quanto da memória unificada o macOS deixa para a GPU: dois terços até 36 GB, três quartos acima. Regra de uso comum, aproximada. */
export const memoriaGpuMac = gb => gb * (gb > 36 ? 0.75 : 2 / 3);

// arquivo: GGUF Q4_K_M; contexto: cache KV de 8 mil tokens. Em GB.
export const MODELOS = {
  m8: { nome: 'Llama 3.1 8B', tag: 'llama3.1:8b', hash: '46e0c10c039e', arquivo: 4.9, contexto: 1.1 },
  m32: { nome: 'Qwen3 32B', tag: 'qwen3:32b', hash: '030ee887880f', arquivo: 19.8, contexto: 2.1 },
  m70: { nome: 'Llama 3.3 70B', tag: 'llama3.3:70b', hash: 'a6eb4748fd29', arquivo: 42.5, contexto: 2.7 },
};

// base: quadros por segundo com a placa de índice 100 em 1080p. cpu: quanto o teto do processador rende neste jogo.
export const JOGOS = {
  mundo: { nome: 'Corrida em mundo aberto', base: 70, cpu: 1, vram: 1 },
  arena: { nome: 'Treino de mira competitivo', base: 230, cpu: 2.4, vram: 0.5 },
};
export const TELAS = { '1080p': { fator: 1, vram: 8 }, '1440p': { fator: 0.68, vram: 10 }, '4K': { fator: 0.37, vram: 12 } };
/** Quadros por segundo estimados e quem está segurando. Só uma placa trabalha: jogos atuais não somam duas. */
export function quadros(m, jogo, tela) {
  const g = gpus(m).toSorted((a, b) => b.fps - a.fps)[0], falta = g && g.vram < tela.vram * jogo.vram;
  const placa = (g?.fps ?? m.cpu.video) / 100 * jogo.base * tela.fator * (falta ? 0.6 : 1), cpu = m.cpu.fps * jogo.cpu;
  return { fps: Math.min(placa, cpu), limite: placa > cpu ? 'processador' : falta ? 'VRAM' : 'placa de vídeo', uso: Math.min(1, cpu / placa) };
}

export const TRILHAS = {
  jogos: ['Jogos', 'Monte um PC para jogar e sinta a diferença entre 30, 60 e 120 quadros por segundo.'],
  ia: ['IA local', 'Rode modelos de linguagem na sua própria máquina, sem mandar nada para fora.'],
  casa: ['On-premise', 'Servidores que ficam com você: site, nuvem pessoal e o servidor de uma empresa.'],
  mini: ['Mini PC e Mac', 'Homelab que cabe na mão: mini PCs de escritório e o Mac mini. Gastam pouca luz e ficam ligados o dia inteiro.'],
  hardware: ['Hardware', 'Reconheça peças, encaixes e cabos, e descubra por que um computador parou.'],
  nuvem: ['Nuvem', 'Alugue uma máquina em um data center, acesse por SSH e cuide da conta no fim do mês.'],
  aws: ['AWS', 'S3, Lambda, DynamoDB e filas em uma AWS simulada, sem conta e sem cobrança. Já abre no terminal: não precisa montar nada.'],
  cluster: ['Cluster', 'Vários computadores trabalhando como um só: Slurm e MPI, Kubernetes e IA dividida entre máquinas.'],
  conserto: ['Conserto', 'O servidor já existe e algo quebrou. Investigue pelo terminal e coloque de volta no ar.'],
};
// pronta: uma montagem que cumpre o objetivo. docker: o modo de fábrica dos objetivos que dá para fazer com ou sem contêineres
export const MISSOES = [
  { id: 'j1080', pronta: 'b550m r5600g box d4-16 sata g3060 f450', trilha: 'jogos', nome: 'Primeiro PC gamer', resumo: 'Jogo de mundo aberto em 1080p, com folga para ficar fluido.', orcamento: 5500, ram: 16, ssd: true, tela: '1080p', fps: 60 },
  { id: 'j1440', pronta: 'b650 r7600 box d5-32 nvme rx9070xt f850', trilha: 'jogos', nome: 'Jogar em 1440p', resumo: 'Mais resolução e 100 quadros por segundo. A placa de vídeo passa a mandar.', orcamento: 11500, ram: 32, ssd: true, tela: '1440p', fps: 100 },
  { id: 'j4k', pronta: 'b650 r7800x3d torre d5-32 sata g5090 f1200', trilha: 'jogos', nome: '4K sem concessões', resumo: 'Quatro vezes mais pontos que 1080p, com tudo no máximo.', orcamento: 28000, ram: 32, ssd: true, tela: '4K', fps: 100 },

  { id: 'ia8', docker: false, pronta: 'b550m r5600g box d4-16 sata g3060 f450', trilha: 'ia', nome: 'IA local de entrada', resumo: 'Um assistente de 8 bilhões de parâmetros, do tipo que cabe em uma placa comum.', orcamento: 5500, ram: 16, modelo: 'm8', tps: 20 },
  { id: 'ia32', docker: false, pronta: 'b650 r7600 box d5-32 nvme g3090 f850', trilha: 'ia', nome: 'IA local séria', resumo: 'Um modelo de 32 bilhões de parâmetros. A VRAM vira o centro do projeto.', orcamento: 10500, ram: 32, modelo: 'm32', tps: 15 },
  { id: 'ia70', docker: false, pronta: 'x670e r7600 box d5-32 nvme g3090 g3090 f1200', trilha: 'ia', nome: 'IA local pesada', resumo: 'Um modelo de 70 bilhões de parâmetros. Nenhuma placa desta loja aguenta sozinha.', orcamento: 20000, ram: 32, modelo: 'm70', tps: 10 },

  { id: 'site', docker: false, pronta: 'b550m r5600g box d4-16 sata f450', trilha: 'casa', nome: 'Site pequeno', resumo: 'Servidor web com banco de dados. Não precisa de placa de vídeo.', orcamento: 3000, ram: 16, ssd: true },
  { id: 'nas', docker: true, pronta: 'b550m r5600g box d4-16 sata hdd hdd f450', trilha: 'casa', nome: 'Nuvem pessoal', resumo: 'O seu próprio iCloud: fotos e arquivos em dois discos espelhados, para não perder nada se um queimar.', orcamento: 4500, ram: 16, ssd: true, raid: 4 },
  { id: 'empresa', docker: true, pronta: 'b650 r7950x torre d5-64 nvme hdd hdd f450', trilha: 'casa', nome: 'Servidor de empresa', resumo: 'Arquivos, banco de dados e outros serviços para a equipe, com backup automático e firewall.', orcamento: 10000, ram: 64, ssd: true, raid: 4, nucleos: 16 },

  { id: 'lab', pronta: 'm3080 so4-16 nvme', trilha: 'mini', nome: 'Homelab em um mini PC', resumo: 'Um computador de escritório usado vira servidor: painel, cofre de senhas e monitor, sem subir a conta de luz.', orcamento: 3500, ram: 16, ssd: true, watts: 65 },
  { id: 'macia', trilha: 'mini', mac: true, nome: 'Mac mini com IA', resumo: 'O Ollama direto no macOS. A memória do Mac serve de VRAM, então escolha pensando no modelo.', orcamento: 16000, ram: 24, modelo: 'm8', tps: 18 },
  { id: 'macia32', trilha: 'mini', mac: true, nome: 'Mac mini com IA grande', resumo: 'Um modelo de 32 bilhões de parâmetros em uma caixa de 13 cm. Quanto de memória ele pede?', orcamento: 30000, ram: 24, modelo: 'm32', tps: 8 },
  { id: 'macdocker', trilha: 'mini', mac: true, nome: 'Docker no Mac mini', resumo: 'No Mac, o Docker precisa do Docker Desktop, que liga um Linux escondido. Suba um site e entenda a diferença.', orcamento: 14000, ram: 16 },

  { id: 'nsite', docker: false, trilha: 'nuvem', nome: 'Site na nuvem', resumo: 'Uma máquina virtual no ar o mês inteiro, perto de quem acessa do Brasil.', mes: 260, ram: 4, latencia: 50, portas: [22, 80] },
  { id: 'nia', docker: false, trilha: 'nuvem', nome: 'IA na nuvem', resumo: 'Um modelo de 32 bilhões de parâmetros em uma GPU alugada por hora.', mes: 1800, ram: 32, portas: [22], modelo: 'm32', tps: 15, disco: 40 },

  { id: 'livre', pronta: 'b550m r5600g box d4-16 sata f450', trilha: 'livre', nome: 'Montagem livre', resumo: 'Sem objetivo e sem orçamento.', orcamento: Infinity, ram: 0 },
];

// ---- nuvem: preços por hora, valores de jogo
export const REGIOES = [{ id: 'sp', nome: 'São Paulo', ms: 12, fator: 1.35 }, { id: 'us', nome: 'Virgínia, EUA', ms: 125, fator: 1 }, { id: 'eu', nome: 'Frankfurt, Alemanha', ms: 210, fator: 1.1 }];
export const TAMANHOS = [
  { id: 'p', nome: 'Pequena', nucleos: 2, gb: 4, hora: 0.22 }, { id: 'm', nome: 'Média', nucleos: 4, gb: 16, hora: 0.95 }, { id: 'g', nome: 'Grande', nucleos: 16, gb: 64, hora: 3.8 },
  { id: 'l4', nome: 'GPU L4', nucleos: 8, gb: 32, hora: 4.2, gpu: { id: 'l4', nome: 'L4', chip: 'AD104GL', pro: true, vram: 24, banda: 300, watts: 72, fps: 0 } },
  { id: 'a10', nome: 'GPU A10', nucleos: 8, gb: 32, hora: 6.5, gpu: { id: 'a10', nome: 'A10', chip: 'GA102GL', pro: true, vram: 24, banda: 600, watts: 150, fps: 0 } },
  { id: 'a100', nome: 'GPU A100', nucleos: 12, gb: 170, hora: 21, gpu: { id: 'a100', nome: 'A100 80GB', chip: 'GA100', pro: true, vram: 80, banda: 2039, watts: 400, fps: 0 } },
];
export const custoMes = v => { const t = TAMANHOS.find(x => x.id === v.tamanho), r = REGIOES.find(x => x.id === v.regiao); return t.hora * r.fator * v.horas * 30 + v.disco * 0.5; };
/** A máquina virtual no mesmo formato de uma montagem, para o Linux não saber a diferença. */
export function maquinaVirtual(v) {
  const t = TAMANHOS.find(x => x.id === v.tamanho);
  return {
    vm: true, placa: { nome: 'Máquina virtual', slots: 1, soquete: 'VM' }, cpu: { nome: 'EPYC', nucleos: t.nucleos / 2, video: 0, fps: 0, watts: 0 }, ram: { nome: `${t.gb} GB`, gb: t.gb, banda: 80 },
    disco: { id: 'vm', nome: `Disco de ${v.disco} GB`, tb: v.disco / 1000, mbs: 500, ssd: true, m2: true }, ...(t.gpu ? { gpu1: t.gpu } : {}),
  };
}
export function avaliarNuvem(v, missao) {
  const m = maquinaVirtual(v), r = REGIOES.find(x => x.id === v.regiao), custo = custoMes(v);
  const itens = [{ ok: custo <= missao.mes, texto: `R$ ${num(Math.round(custo))} por mês, o limite é R$ ${num(missao.mes)}` }, { ok: m.ram.gb >= missao.ram, texto: `${m.ram.gb} GB de memória, o objetivo pede ${missao.ram} GB` }];
  if (missao.latencia) itens.push({ ok: r.ms <= missao.latencia, texto: `${r.nome} responde em ${r.ms} ms para quem está no Brasil. O limite é ${missao.latencia} ms` });
  if (missao.disco) itens.push({ ok: v.disco >= missao.disco, texto: `Disco de ${v.disco} GB, o sistema e o modelo pedem ${missao.disco} GB` });
  for (const p of missao.portas) itens.push({ ok: v.portas.includes(p), texto: v.portas.includes(p) ? p === 22 ? 'Porta 22 aberta, para entrar por SSH' : 'Porta 80 aberta, para o site aparecer' : p === 22 ? 'Porta 22 fechada: você não consegue entrar por SSH' : 'Porta 80 fechada: ninguém consegue abrir o site' });
  if (missao.modelo) itens.push(itemModelo(m, missao));
  return itens;
}

const soma = (m, f) => Object.values(m).reduce((t, p) => t + f(p), 0);
const num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const gpus = m => [m.gpu1, m.gpu2].filter(Boolean);
export const vram = m => gpus(m).reduce((t, g) => t + g.vram, 0);
export const preco = m => soma(m, p => p.preco);
// 60 W cobrem placa-mãe, memória, disco e ventoinhas.
export const consumo = m => (m.placa ? m.placa.base ?? 60 : 0) + (m.cpu?.watts ?? 0) + gpus(m).reduce((t, g) => t + g.watts, 0);
/** Conta de luz estimada: ligada o mês inteiro a 40% da carga, com o kWh a R$ 0,90. */
export const energiaMes = m => consumo(m) * 0.4 * 24 * 30 / 1000 * 0.9;
/** Minutos de nobreak com a máquina trabalhando, a 60% do consumo máximo e 85% de eficiência. */
export const autonomia = m => m.nobreak ? m.nobreak.wh * 0.85 / Math.max(10, consumo(m) * 0.6) * 60 : 0;
export const fonteMinima = m => Math.ceil(consumo(m) * 1.4);

// Discos: o primeiro é o do sistema, os outros vão para as gavetas de dados.
export const DISCOS = ['disco', 'disco2', 'disco3'];
export const dados = m => [m.disco2, m.disco3].filter(Boolean);
export const espelho = m => m.disco2 && m.disco3 && m.disco2.tb === m.disco3.tb ? m.disco2.tb : 0;
export const slotPara = (m, p) => p.tipo === 'disco' ? DISCOS.find(d => !m[d]) ?? 'disco' : p.tipo !== 'gpu' ? p.tipo : m.gpu1 && !m.gpu2 && m.placa?.slots === 2 ? 'gpu2' : 'gpu1';

/** Por que a peça não encaixa agora, ou null se encaixa. */
export function encaixe(m, p) {
  const g = m.gabinete;
  if (p.tipo === 'gabinete') {
    if (p.mini || g?.mini || !g) return null; // troca a máquina inteira
    if (p.micro && m.placa && !m.placa.micro) return `Não cabe: a ${m.placa.nome.replace('Placa ', '')} é ATX, de 30 cm, e este gabinete aceita até micro-ATX, de 24 cm. A B550M serve.`;
    if (p.micro && m.cooler?.radiador) return 'Não cabe: o radiador do water cooler vai no teto, e a compacta não tem altura para ele. Troque por um cooler torre.';
    if (p.gpu && gpus(m).some(x => x.comp > p.gpu)) return `Não cabe: a ${gpus(m).find(x => x.comp > p.gpu).nome} é comprida demais. Aqui entram placas de até ${num(p.gpu * 10)} cm.`;
    if (DISCOS.filter(d => m[d] && !m[d].m2).length > p.discos) return 'Este gabinete só tem lugar para um disco com cabo. Tire os outros antes.';
    return null;
  }
  if (g?.mini) {
    if (['placa', 'cpu', 'cooler', 'fonte'].includes(p.tipo)) return `O ${g.curto} já vem com essa parte. Para escolher peça por peça, troque para uma torre na aba Gabinete.`;
    if (p.tipo === 'ram' && m.ram?.fixo) return `A memória do ${g.curto} é soldada na placa. Não dá para trocar nem aumentar.`;
    if (p.tipo === 'rede') return `O ${g.curto} não tem slot PCIe. A rede dele é a que já vem na placa.`;
    if (g.pi && p.tipo === 'disco' && !p.m2) return 'Aqui o SSD vai em uma plaquinha em cima do Raspberry Pi, e ela só aceita M.2.';
    if (p.tipo === 'gpu') return 'Não tem onde encaixar: um mini PC não tem slot PCIe, e a fonte externa não daria conta de uma placa de vídeo.';
    if (p.tipo === 'disco' && !p.ssd) return 'Não cabe: este HD tem 3,5 polegadas, e o berço do mini PC é para discos de 2,5.';
    if (p.tipo === 'disco' && !p.m2 && DISCOS.some(d => m[d] && !m[d].m2)) return 'O berço de 2,5 polegadas já está ocupado. A outra vaga é a do M.2.';
  }
  if (p.tipo === 'ram' && !!p.so !== !!(g?.mini)) return p.so ? 'Não entra: essa é memória de notebook (SODIMM), mais curta. A placa-mãe de torre usa pentes comuns.' : 'Não entra: mini PCs usam memória de notebook (SODIMM), que tem quase metade do comprimento.';
  if (p.radiador && g?.micro) return 'Não cabe: o radiador vai no teto, e esta caixa não tem altura para ele. Use o cooler torre.';
  if (p.tipo === 'nobreak' && m.placa && consumo(m) > p.watts) return `Este nobreak aguenta ${num(p.watts)} W, e a máquina puxa até ${num(consumo(m))} W. Ele desligaria na primeira queda de luz.`;
  if (p.tipo === 'placa' && g?.micro && !p.micro) return `Não cabe: a ${p.nome.replace('Placa ', '')} é ATX, de 30 cm, e este gabinete aceita até micro-ATX, de 24 cm.`;
  if (p.tipo === 'gpu' && g?.gpu && p.comp > g.gpu) return `Não cabe: a ${p.nome} tem ${num(p.comp * 10)} cm, e este gabinete aceita até ${num(g.gpu * 10)} cm.`;
  if (p.tipo === 'disco' && !p.m2 && g?.discos === 1 && DISCOS.some(d => m[d] && !m[d].m2)) return 'Este gabinete só tem lugar para um disco com cabo, e ele está ocupado.';
  if (!m.placa && (['cpu', 'cooler', 'ram', 'gpu', 'rede'].includes(p.tipo) || p.m2))
    return 'Falta a placa-mãe. É nela que esta peça encaixa, então ela vem primeiro.';
  if (p.tipo === 'cpu' && p.soquete !== m.placa.soquete)
    return `Não entra: o ${p.nome} usa soquete ${p.soquete} e esta placa-mãe é ${m.placa.soquete}. Os contatos são diferentes, então um dos dois precisa mudar.`;
  if (p.tipo === 'ram' && p.ddr !== m.placa.ddr)
    return `Não entra: a memória é ${p.ddr} e a placa-mãe aceita ${m.placa.ddr}. O recorte do pente fica em outra posição justamente para impedir a troca.`;
  if (p.tipo === 'cooler' && !m.cpu)
    return 'Falta o processador. O cooler vai em cima dele, com pasta térmica entre os dois.';
  if (p.m2 && DISCOS.some(d => m[d]?.m2))
    return 'O encaixe M.2 desta placa-mãe já está ocupado. Use um disco SATA, que vai por cabo.';
  if (p.tipo === 'disco' && m[slotPara(m, p)])
    return 'As três vagas de disco estão ocupadas. Remova um antes.';
  if (p.tipo === 'gpu' && m[slotPara(m, p)])
    return m.placa.slots === 2
      ? 'Os dois slots de placa de vídeo já estão ocupados. Remova uma antes.'
      : 'Esta placa-mãe só tem um slot para placa de vídeo e ele está ocupado. Remova a atual, ou use a X670E Creator para ter duas.';
  return null;
}

export function remover(m, slot) {
  const caem = slot === 'placa' ? ['cpu', 'cooler', 'ram', 'gpu1', 'gpu2', 'rede', ...DISCOS.filter(d => m[d]?.m2)] : slot === 'cpu' ? ['cooler'] : [];
  return Object.fromEntries(Object.entries(m).filter(([s]) => s !== slot && !caem.includes(s)));
}

/** O que fica ao lado da máquina continua na bancada quando ela é trocada. */
const aoLado = m => Object.fromEntries(['nobreak', 'rack'].filter(s => m[s]).map(s => [s, m[s]]));
export const instalar = (m, p) => {
  const slot = slotPara(m, p);
  if (p.mini) return { gabinete: p, ...p.traz, ...aoLado(m) };
  if (p.tipo === 'gabinete') return m.gabinete?.mini ? { gabinete: p, ...aoLado(m) } : { ...m, gabinete: p };
  return { ...(m[slot] ? remover(m, slot) : m), [slot]: p };
};

/** Os cabos que esta montagem pede, na ordem em que a falta deles aparece ao ligar. de e para: as peças das duas pontas. */
export function cabosDe(m) {
  if (m.placa?.so || m.placa?.mac) return []; // mini PCs vêm com tudo ligado por dentro
  const l = [], por = (id, de, para, nome, texto, falta, morta = false) => m[de] && m[para] && l.push({ id, de, para, nome, texto, falta, morta });
  por('24p', 'fonte', 'placa', 'Energia da placa-mãe', 'O maior de todos, de 24 pinos. Sai da fonte e alimenta quase tudo o que está na placa.', 'Nada acontece. Sem o cabo de 24 pinos, a placa-mãe não recebe energia.', true);
  por('botao', 'placa', 'placa', 'Botão de ligar', 'Um fio fino que vem do gabinete e vai no canto de baixo da placa-mãe.', 'Você aperta o botão e nada acontece: o fio dele não está ligado na placa-mãe.', true);
  por('eps', 'fonte', 'cpu', 'Energia do processador', 'De 4+4 pinos, no alto da placa-mãe. Parece o da placa de vídeo, mas o encaixe é diferente.', 'As ventoinhas giram, mas não aparece imagem. O processador tem um cabo de energia só dele, no alto da placa-mãe.');
  por('ventoinha', 'cooler', 'placa', 'Ventoinha do cooler', 'Vai no conector CPU_FAN. É por ele que a placa-mãe controla a rotação.', 'A BIOS parou com o aviso “CPU Fan Error”: a ventoinha do cooler não está ligada no CPU_FAN.');
  for (const s of DISCOS) if (m[s] && !m[s].m2) {
    const nome = m[s].nome + { disco: '', disco2: ', gaveta de cima', disco3: ', gaveta de baixo' }[s];
    por('dados-' + s, 'placa', s, `Dados do ${nome}`, 'Cabo SATA fino, da placa-mãe até o disco. É por ele que os arquivos passam.', `A BIOS não encontrou um disco (${nome}): falta o cabo de dados até a placa-mãe.`);
    por('energia-' + s, 'fonte', s, `Energia do ${nome}`, 'Sai da fonte e vai no conector mais largo, ao lado do de dados.', `A BIOS não encontrou um disco (${nome}): ele está sem o cabo de energia.`);
  }
  for (const s of ['gpu1', 'gpu2']) if (m[s]?.watts > 75)
    por(s, 'fonte', s, `Energia da ${m[s].nome}`, `${m[s].pinos16 ? 'Conector 12V-2x6, de 16 pinos' : 'Conector PCIe, de 8 pinos'}. O slot sozinho entrega 75 W, e ela pede ${m[s].watts} W.`, `Ligou sem imagem. A ${m[s].nome} está sem o cabo de energia da fonte: o slot entrega 75 W e ela pede ${m[s].watts} W.`);
  return l;
}
/** Dos cabos ligados, os que continuam no lugar depois de trocar ou remover peças. */
export const cabosQueFicam = (ligados, antes, depois) => cabosDe(depois).filter(c => ligados.includes(c.id) && antes[c.de] === depois[c.de] && antes[c.para] === depois[c.para]).map(c => c.id);

/** Primeiro motivo para a máquina não ficar de pé, ou null se ela liga. ligados: os cabos já postos, ou null se entram sozinhos. */
export function defeito(m, ligados = null) {
  const falta = { fonte: 'a fonte: sem ela nada recebe energia', placa: 'a placa-mãe: ela liga todas as peças', cpu: 'o processador', cooler: 'o cooler: sem ele o processador superaquece em segundos', ram: 'a memória RAM: a placa-mãe só apita e não passa daí', disco: 'o disco: não há de onde carregar o sistema' };
  for (const [slot, texto] of Object.entries(falta)) if (!m[slot]) return { slot, texto: `Não liga. Falta ${texto}.` };
  const solto = ligados && cabosDe(m).find(c => !ligados.includes(c.id));
  if (solto) return { slot: 'cabos', texto: solto.falta, morta: solto.morta };
  if (!m.cpu.video && !gpus(m).length)
    return { slot: 'gpu1', texto: `Ligou sem imagem. O ${m.cpu.nome} não tem vídeo integrado, então você não consegue ver a BIOS nem instalar o sistema sem uma placa de vídeo.` };
  if (m.cooler.dissipa < m.cpu.watts)
    return { slot: 'cooler', texto: `Desligou por temperatura. O ${m.cpu.nome} esquenta ${m.cpu.watts} W e este cooler dá conta de ${m.cooler.dissipa} W.` };
  if (m.fonte.watts < fonteMinima(m))
    return { slot: 'fonte', texto: `Reiniciou sob carga. A máquina puxa ${num(consumo(m))} W e tem picos acima disso. Com 40% de folga, a fonte precisa de ${num(fonteMinima(m))} W ou mais, e esta tem ${num(m.fonte.watts)} W.` };
  return null;
}

/** Estima onde o modelo roda e a quantos tokens/s. Gerar um token exige ler todos os pesos,
 *  então o tempo é tamanho ÷ banda de cada memória, com 60% de eficiência. */
export function rodar(m, modelo) {
  const total = modelo.arquivo + modelo.contexto, k = m.placa?.canal ?? 2; // com um canal só, a memória entrega metade
  if (m.placa?.mac && !m.semMetal) {
    const cabe = memoriaGpuMac(m.ram.gb), carga = modelo.arquivo * 1000 / m.disco.mbs;
    return total <= cabe ? { onde: 'inteiro na GPU, pela memória unificada', tps: 0.6 * m.ram.banda / modelo.arquivo, carga, uso: [total], naGpu: 1 } : { onde: 'não carrega: falta memória', tps: 0, carga, falta: total };
  }
  const uso = []; // GB em cada placa, da mais rápida para a mais lenta
  let resta = total, tempo = 0;
  for (const g of gpus(m).sort((a, b) => b.banda - a.banda)) {
    const parte = Math.min(resta, g.vram - 0.5); // 0,5 GB do driver
    resta -= parte;
    uso.push(parte);
    tempo += (parte / total) * modelo.arquivo / g.banda;
  }
  const carga = modelo.arquivo * 1000 / m.disco.mbs;
  if (resta < 1e-6) return { onde: 'inteiro na GPU', tps: 0.6 / tempo, carga, uso, naGpu: 1 };
  if (resta > m.ram.gb - 4) return { onde: 'não carrega: falta memória', tps: 0, carga, falta: resta }; // 4 GB do sistema
  const onde = resta < total ? `${Math.round(100 * (1 - resta / total))}% na GPU, resto na RAM` : 'só na RAM';
  return { onde, tps: 0.6 / (tempo + (resta / total) * modelo.arquivo / (m.ram.banda * k / 2)), carga, uso, naGpu: 1 - resta / total };
}

function itemModelo(m, missao) {
  const x = MODELOS[missao.modelo], r = rodar(m, x);
  return { ok: r.tps >= missao.tps, texto: `${x.nome} ${r.tps ? `a ${num(r.tps)} tokens/s, ${r.onde}` : r.onde}. O objetivo pede ${missao.tps} tokens/s` };
}
export function avaliar(m, missao) {
  if (missao.id === 'livre') return [];
  const itens = [
    { ok: preco(m) <= missao.orcamento, texto: `Custou R$ ${num(preco(m))} de R$ ${num(missao.orcamento)}` },
    { ok: m.ram.gb >= missao.ram, texto: `${m.ram.gb} GB de RAM, o objetivo pede ${missao.ram} GB` },
  ];
  if (missao.watts) itens.push({ ok: consumo(m) <= missao.watts, texto: `Puxa até ${num(consumo(m))} W, o objetivo pede no máximo ${missao.watts} W` });
  if (missao.nucleos) itens.push({ ok: m.cpu.nucleos >= missao.nucleos, texto: `${m.cpu.nucleos} núcleos, o objetivo pede ${missao.nucleos}` });
  if (missao.ssd) itens.push({ ok: m.disco.ssd, texto: m.disco.ssd ? 'Sistema em um SSD' : 'O primeiro disco é um HD, e o sistema fica lento: comece por um SSD' });
  if (missao.raid) itens.push({ ok: espelho(m) >= missao.raid, texto: espelho(m) ? `Dois discos iguais de ${espelho(m)} TB para espelhar` : `Faltam dois discos iguais de ${missao.raid} TB, além do disco do sistema` });
  if (missao.tela) {
    const q = quadros(m, JOGOS.mundo, TELAS[missao.tela]);
    itens.push({ ok: q.fps >= missao.fps, texto: `${Math.round(q.fps)} quadros por segundo em ${missao.tela}, o objetivo pede ${missao.fps}. Quem segura é ${q.limite === 'processador' ? 'o processador' : 'a ' + q.limite}` });
  }
  if (missao.modelo) itens.push(itemModelo(m, missao));
  return itens;
}
