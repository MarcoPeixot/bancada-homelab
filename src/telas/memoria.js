// O que fica salvo no navegador.

/** A montagem em andamento, para continuar depois. */
export const CHAVE = 'bancada-homelab';
/** Os objetivos já cumpridos. */
export const FEITOS = 'bancada-feitos';
/** O cluster que a pessoa montou, para seguir de um objetivo ao outro. */
export const CLUSTER = 'bancada-cluster';

export const guardar = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* sem armazenamento, segue sem salvar */
  }
};

export const buscar = k => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
