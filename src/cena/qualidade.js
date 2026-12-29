// Quando a máquina não acompanha, o 3D baixa a qualidade em vez de travar.
const LENTO = 0.03; // segundos por quadro

/**
 * Recebe o tempo de cada quadro, em segundos, e devolve o nível: 0 é o melhor, `ultimo` o mais leve.
 * Olha um segundo por vez, e vale o quadro do meio, para um engasgo sozinho não contar. Só baixa
 * depois de dois segundos lentos seguidos, porque a abertura da página sempre tem um.
 */
export function criarQualidade(ultimo) {
  const prova = Math.min(2, ultimo);
  let nivel = 0;
  let inicio = 0; // o tempo do quadro antes de baixar
  let fixo = false;
  let seguidos = 0;
  let tempos = [];
  let soma = 0;
  return tempo => {
    if (fixo) return nivel;
    tempos.push(tempo);
    soma += tempo;
    if (soma < 1 || tempos.length < 3) return nivel;
    const meio = tempos.sort((a, b) => a - b)[tempos.length >> 1];
    tempos = [];
    soma = 0;
    if (meio <= LENTO) {
      seguidos = 0;
      if (nivel) inicio = Infinity; // já se viu que baixar adianta
      return nivel;
    }
    if (++seguidos < 2) return nivel;
    seguidos = 0;
    if (!nivel) inicio = meio;
    if (nivel === prova) {
      // Baixar não adiantou: quem segura é a tela, como na economia de energia, e não o desenho.
      fixo = meio > inicio * 0.9;
      inicio = Infinity;
    }
    nivel = fixo ? 0 : Math.min(nivel + 1, ultimo);
    return nivel;
  };
}
