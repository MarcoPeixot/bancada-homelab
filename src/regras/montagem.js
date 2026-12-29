// Regras de montagem: o que encaixa, quanto gasta, quais cabos ligar e o que falta para funcionar.
// Uma montagem é { gabinete, placa, cpu, cooler, ram, disco, gpu1, gpu2, fonte }, cada chave com
// uma peça.
import { diz } from '../idioma.js';

const soma = (m, f) => Object.values(m).reduce((t, p) => t + f(p), 0);
export const num = n => n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: 1 });
export const gpus = m => [m.gpu1, m.gpu2].filter(Boolean);
export const vram = m => gpus(m).reduce((t, g) => t + g.vram, 0);
export const preco = m => soma(m, p => p.preco);

// 60 W cobrem placa-mãe, memória, disco e ventoinhas.
export const consumo = m =>
  (m.placa ? (m.placa.base ?? 60) : 0) +
  (m.cpu?.watts ?? 0) +
  gpus(m).reduce((t, g) => t + g.watts, 0);

/** Conta de luz estimada: ligada o mês inteiro a 40% da carga, com o kWh a R$ 0,90. */
export const energiaMes = m => ((consumo(m) * 0.4 * 24 * 30) / 1000) * 0.9;

/** Minutos de nobreak com a máquina trabalhando, a 60% do consumo máximo e 85% de eficiência. */
export const autonomia = m =>
  m.nobreak ? ((m.nobreak.wh * 0.85) / Math.max(10, consumo(m) * 0.6)) * 60 : 0;

export const fonteMinima = m => Math.ceil(consumo(m) * 1.4);

// Discos: o primeiro é o do sistema, os outros vão para as gavetas de dados.
export const DISCOS = ['disco', 'disco2', 'disco3'];
export const dados = m => [m.disco2, m.disco3].filter(Boolean);
export const espelho = m => (m.disco2 && m.disco3 && m.disco2.tb === m.disco3.tb ? m.disco2.tb : 0);

export const slotPara = (m, p) =>
  p.tipo === 'disco'
    ? (DISCOS.find(d => !m[d]) ?? 'disco')
    : p.tipo !== 'gpu'
      ? p.tipo
      : m.gpu1 && !m.gpu2 && m.placa?.slots === 2
        ? 'gpu2'
        : 'gpu1';

/** Por que a peça não encaixa agora, ou null se encaixa. */
export function encaixe(m, p) {
  const g = m.gabinete;
  if (p.tipo === 'gabinete') {
    if (p.mini || g?.mini || !g) return null; // troca a máquina inteira
    if (p.micro && m.placa && !m.placa.micro) {
      return diz`Não cabe: a ${m.placa.nome.replace(diz('Placa '), '')} é ATX, de 30 cm, e este gabinete aceita até micro-ATX, de 24 cm. A B550M serve.`;
    }
    if (p.micro && m.cooler?.radiador) {
      return diz(
        'Não cabe: o radiador do water cooler vai no teto, e a compacta não tem altura para ele. Troque por um cooler torre.',
      );
    }
    if (p.gpu && gpus(m).some(x => x.comp > p.gpu)) {
      return diz`Não cabe: a ${gpus(m).find(x => x.comp > p.gpu).nome} é comprida demais. Aqui entram placas de até ${num(p.gpu * 10)} cm.`;
    }
    if (DISCOS.filter(d => m[d] && !m[d].m2).length > p.discos) {
      return diz('Este gabinete só tem lugar para um disco com cabo. Tire os outros antes.');
    }
    return null;
  }
  if (g?.mini) {
    if (['placa', 'cpu', 'cooler', 'fonte'].includes(p.tipo)) {
      return diz`O ${g.curto} já vem com essa parte. Para escolher peça por peça, troque para uma torre na aba Gabinete.`;
    }
    if (p.tipo === 'ram' && m.ram?.fixo) {
      return diz`A memória do ${g.curto} é soldada na placa. Não dá para trocar nem aumentar.`;
    }
    if (p.tipo === 'rede') {
      return diz`O ${g.curto} não tem slot PCIe. A rede dele é a que já vem na placa.`;
    }
    if (g.pi && p.tipo === 'disco' && !p.m2) {
      return diz('Aqui o SSD vai em uma plaquinha em cima do Raspberry Pi, e ela só aceita M.2.');
    }
    if (p.tipo === 'gpu') {
      return diz(
        'Não tem onde encaixar: um mini PC não tem slot PCIe, e a fonte externa não daria conta de uma placa de vídeo.',
      );
    }
    if (p.tipo === 'disco' && !p.ssd) {
      return diz('Não cabe: este HD tem 3,5 polegadas, e o berço do mini PC é para discos de 2,5.');
    }
    if (p.tipo === 'disco' && !p.m2 && DISCOS.some(d => m[d] && !m[d].m2)) {
      return diz('O berço de 2,5 polegadas já está ocupado. A outra vaga é a do M.2.');
    }
  }
  if (p.tipo === 'ram' && !!p.so !== !!g?.mini) {
    return p.so
      ? diz(
          'Não entra: essa é memória de notebook (SODIMM), mais curta. A placa-mãe de torre usa pentes comuns.',
        )
      : diz(
          'Não entra: mini PCs usam memória de notebook (SODIMM), que tem quase metade do comprimento.',
        );
  }
  if (p.radiador && g?.micro) {
    return diz(
      'Não cabe: o radiador vai no teto, e esta caixa não tem altura para ele. Use o cooler torre.',
    );
  }
  if (p.tipo === 'nobreak' && m.placa && consumo(m) > p.watts) {
    return diz`Este nobreak aguenta ${num(p.watts)} W, e a máquina puxa até ${num(consumo(m))} W. Ele desligaria na primeira queda de luz.`;
  }
  if (p.tipo === 'placa' && g?.micro && !p.micro) {
    return diz`Não cabe: a ${p.nome.replace(diz('Placa '), '')} é ATX, de 30 cm, e este gabinete aceita até micro-ATX, de 24 cm.`;
  }
  if (p.tipo === 'gpu' && g?.gpu && p.comp > g.gpu) {
    return diz`Não cabe: a ${p.nome} tem ${num(p.comp * 10)} cm, e este gabinete aceita até ${num(g.gpu * 10)} cm.`;
  }
  if (p.tipo === 'disco' && !p.m2 && g?.discos === 1 && DISCOS.some(d => m[d] && !m[d].m2)) {
    return diz('Este gabinete só tem lugar para um disco com cabo, e ele está ocupado.');
  }
  if (!m.placa && (['cpu', 'cooler', 'ram', 'gpu', 'rede'].includes(p.tipo) || p.m2)) {
    return diz('Falta a placa-mãe. É nela que esta peça encaixa, então ela vem primeiro.');
  }
  if (p.tipo === 'cpu' && p.soquete !== m.placa.soquete) {
    return diz`Não entra: o ${p.nome} usa soquete ${p.soquete} e esta placa-mãe é ${m.placa.soquete}. Os contatos são diferentes, então um dos dois precisa mudar.`;
  }
  if (p.tipo === 'ram' && p.ddr !== m.placa.ddr) {
    return diz`Não entra: a memória é ${p.ddr} e a placa-mãe aceita ${m.placa.ddr}. O recorte do pente fica em outra posição justamente para impedir a troca.`;
  }
  if (p.tipo === 'cooler' && !m.cpu) {
    return diz('Falta o processador. O cooler vai em cima dele, com pasta térmica entre os dois.');
  }
  if (p.m2 && DISCOS.some(d => m[d]?.m2)) {
    return diz(
      'O encaixe M.2 desta placa-mãe já está ocupado. Use um disco SATA, que vai por cabo.',
    );
  }
  if (p.tipo === 'disco' && m[slotPara(m, p)]) {
    return diz('As três vagas de disco estão ocupadas. Remova um antes.');
  }
  if (p.tipo === 'gpu' && m[slotPara(m, p)]) {
    return m.placa.slots === 2
      ? diz('Os dois slots de placa de vídeo já estão ocupados. Remova uma antes.')
      : diz(
          'Esta placa-mãe só tem um slot para placa de vídeo e ele está ocupado. Remova a atual, ou use a X670E Creator para ter duas.',
        );
  }
  return null;
}

export function remover(m, slot) {
  const caem =
    slot === 'placa'
      ? ['cpu', 'cooler', 'ram', 'gpu1', 'gpu2', 'rede', ...DISCOS.filter(d => m[d]?.m2)]
      : slot === 'cpu'
        ? ['cooler']
        : [];
  return Object.fromEntries(Object.entries(m).filter(([s]) => s !== slot && !caem.includes(s)));
}

/** O que fica ao lado da máquina continua na bancada quando ela é trocada. */
const aoLado = m => Object.fromEntries(['nobreak', 'rack'].filter(s => m[s]).map(s => [s, m[s]]));

export const instalar = (m, p) => {
  const slot = slotPara(m, p);
  if (p.mini) return { gabinete: p, ...p.traz, ...aoLado(m) };
  if (p.tipo === 'gabinete') {
    return m.gabinete?.mini ? { gabinete: p, ...aoLado(m) } : { ...m, gabinete: p };
  }
  return { ...(m[slot] ? remover(m, slot) : m), [slot]: p };
};

/**
 * Os cabos que esta montagem pede, na ordem em que a falta deles aparece ao ligar. de e para: as
 * peças das duas pontas.
 */
export function cabosDe(m) {
  if (m.placa?.so || m.placa?.mac) return []; // mini PCs vêm com tudo ligado por dentro
  const l = [];
  const por = (id, de, para, nome, texto, falta, morta = false) =>
    m[de] && m[para] && l.push({ id, de, para, nome, texto, falta, morta });
  por(
    '24p',
    'fonte',
    'placa',
    diz('Energia da placa-mãe'),
    diz('O maior de todos, de 24 pinos. Sai da fonte e alimenta quase tudo o que está na placa.'),
    diz('Nada acontece. Sem o cabo de 24 pinos, a placa-mãe não recebe energia.'),
    true,
  );
  por(
    'botao',
    'placa',
    'placa',
    diz('Botão de ligar'),
    diz('Um fio fino que vem do gabinete e vai no canto de baixo da placa-mãe.'),
    diz('Você aperta o botão e nada acontece: o fio dele não está ligado na placa-mãe.'),
    true,
  );
  por(
    'eps',
    'fonte',
    'cpu',
    diz('Energia do processador'),
    diz(
      'De 4+4 pinos, no alto da placa-mãe. Parece o da placa de vídeo, mas o encaixe é diferente.',
    ),
    diz(
      'As ventoinhas giram, mas não aparece imagem. O processador tem um cabo de energia só dele, no alto da placa-mãe.',
    ),
  );
  por(
    'ventoinha',
    'cooler',
    'placa',
    diz('Ventoinha do cooler'),
    diz('Vai no conector CPU_FAN. É por ele que a placa-mãe controla a rotação.'),
    diz(
      'A BIOS parou com o aviso “CPU Fan Error”: a ventoinha do cooler não está ligada no CPU_FAN.',
    ),
  );
  for (const s of DISCOS) {
    if (m[s] && !m[s].m2) {
      const nome =
        m[s].nome +
        { disco: '', disco2: diz(', gaveta de cima'), disco3: diz(', gaveta de baixo') }[s];
      por(
        'dados-' + s,
        'placa',
        s,
        diz`Dados do ${nome}`,
        diz('Cabo SATA fino, da placa-mãe até o disco. É por ele que os arquivos passam.'),
        diz`A BIOS não encontrou um disco (${nome}): falta o cabo de dados até a placa-mãe.`,
      );
      por(
        'energia-' + s,
        'fonte',
        s,
        diz`Energia do ${nome}`,
        diz('Sai da fonte e vai no conector mais largo, ao lado do de dados.'),
        diz`A BIOS não encontrou um disco (${nome}): ele está sem o cabo de energia.`,
      );
    }
  }
  for (const s of ['gpu1', 'gpu2']) {
    if (m[s]?.watts > 75) {
      por(
        s,
        'fonte',
        s,
        diz`Energia da ${m[s].nome}`,
        diz`${m[s].pinos16 ? diz('Conector 12V-2x6, de 16 pinos') : diz('Conector PCIe, de 8 pinos')}. O slot sozinho entrega 75 W, e ela pede ${m[s].watts} W.`,
        diz`Ligou sem imagem. A ${m[s].nome} está sem o cabo de energia da fonte: o slot entrega 75 W e ela pede ${m[s].watts} W.`,
      );
    }
  }
  return l;
}

/** Dos cabos ligados, os que continuam no lugar depois de trocar ou remover peças. */
export const cabosQueFicam = (ligados, antes, depois) =>
  cabosDe(depois)
    .filter(
      c =>
        ligados.includes(c.id) && antes[c.de] === depois[c.de] && antes[c.para] === depois[c.para],
    )
    .map(c => c.id);

/**
 * Primeiro motivo para a máquina não ficar de pé, ou null se ela liga. ligados: os cabos já postos,
 * ou null se entram sozinhos.
 */
export function defeito(m, ligados = null) {
  const falta = {
    fonte: diz('a fonte: sem ela nada recebe energia'),
    placa: diz('a placa-mãe: ela liga todas as peças'),
    cpu: diz('o processador'),
    cooler: diz('o cooler: sem ele o processador superaquece em segundos'),
    ram: diz('a memória RAM: a placa-mãe só apita e não passa daí'),
    disco: diz('o disco: não há de onde carregar o sistema'),
  };
  for (const [slot, texto] of Object.entries(falta)) {
    if (!m[slot]) return { slot, texto: diz`Não liga. Falta ${texto}.` };
  }
  const solto = ligados && cabosDe(m).find(c => !ligados.includes(c.id));
  if (solto) return { slot: 'cabos', texto: solto.falta, morta: solto.morta };
  if (!m.cpu.video && !gpus(m).length) {
    return {
      slot: 'gpu1',
      texto: diz`Ligou sem imagem. O ${m.cpu.nome} não tem vídeo integrado, então você não consegue ver a BIOS nem instalar o sistema sem uma placa de vídeo.`,
    };
  }
  if (m.cooler.dissipa < m.cpu.watts) {
    return {
      slot: 'cooler',
      texto: diz`Desligou por temperatura. O ${m.cpu.nome} esquenta ${m.cpu.watts} W e este cooler dá conta de ${m.cooler.dissipa} W.`,
    };
  }
  if (m.fonte.watts < fonteMinima(m)) {
    return {
      slot: 'fonte',
      texto: diz`Reiniciou sob carga. A máquina puxa ${num(consumo(m))} W e tem picos acima disso. Com 40% de folga, a fonte precisa de ${num(fonteMinima(m))} W ou mais, e esta tem ${num(m.fonte.watts)} W.`,
    };
  }
  return null;
}
