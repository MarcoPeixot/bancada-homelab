// Idioma da página: português por padrão, inglês quando a pessoa escolhe.
// O português fica escrito no código, dentro de diz(...), e serve de chave para achar o inglês em
// idiomas/en/. O inglês só é baixado por quem escolhe inglês.
const CHAVE = 'bancada-idioma';
const PONTO = 'bancada-ponto'; // index.html também olha para ele

const guardado = () => {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null; // sem armazenamento, fica em português
  }
};

export const INGLES = guardado() === 'en';
/** Para números e datas: toLocaleString(LOCAL). */
export const LOCAL = INGLES ? 'en-US' : 'pt-BR';

const TEXTOS = INGLES ? (await import('./idiomas/en.js')).default : new Map();

/**
 * O texto no idioma escolhido: diz('Ligar') ou, com valores no meio, diz`Faltam ${n} peças`.
 * A chave do segundo é 'Faltam {0} peças'. Sem tradução, sai em português.
 */
export function diz(texto, ...valores) {
  if (typeof texto === 'string') return TEXTOS.get(texto) ?? texto;
  const chave = texto.reduce((tudo, parte, i) => `${tudo}{${i - 1}}${parte}`);
  const en = TEXTOS.get(chave);
  if (en === undefined) return texto.reduce((tudo, parte, i) => tudo + valores[i - 1] + parte);
  return valores.length ? en.replace(/\{(\d+)\}/g, (_, i) => valores[i]) : en;
}

/**
 * Troca o idioma e recarrega a página, porque os textos são escolhidos quando os arquivos carregam.
 * ponto: o que a tela aberta precisa para reabrir como estava. Vale só para esta aba.
 */
export function trocarIdioma(ponto) {
  try {
    if (ponto) sessionStorage.setItem(PONTO, JSON.stringify(ponto));
    localStorage.setItem(CHAVE, INGLES ? 'pt' : 'en');
  } catch {
    return; // sem armazenamento, recarregar só perderia a partida
  }
  location.reload();
}

/** O ponto deixado pela troca de idioma, uma vez só, ou null. */
export function pontoDaTroca() {
  try {
    const ponto = JSON.parse(sessionStorage.getItem(PONTO));
    sessionStorage.removeItem(PONTO);
    return ponto;
  } catch {
    return null;
  }
}

/** Traduz o que já vem escrito no index.html. */
export function traduzirPagina(raiz = document) {
  if (!INGLES) return;
  raiz.documentElement.lang = 'en';
  raiz.title = diz(raiz.title);
  const nos = raiz.createTreeWalker(raiz.body, NodeFilter.SHOW_TEXT);
  while (nos.nextNode()) {
    const no = nos.currentNode;
    const texto = no.data.trim().replace(/\s+/g, ' ');
    if (texto) no.data = no.data.replace(/\S[\s\S]*\S|\S/, () => diz(texto));
  }
  for (const nome of ['aria-label', 'title', 'placeholder', 'alt'])
    for (const el of raiz.querySelectorAll(`[${nome}]`))
      el.setAttribute(nome, diz(el.getAttribute(nome)));
}
