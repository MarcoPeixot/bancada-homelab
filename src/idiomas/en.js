// Todo o inglês do simulador, em um lugar só. Quem usa é idioma.js.
import aws from './en/aws.js';
import caderno from './en/caderno.js';
import cena from './en/cena.js';
import cluster from './en/cluster.js';
import comum from './en/comum.js';
import detalhes from './en/detalhes.js';
import jogos from './en/jogos.js';
import linux from './en/linux.js';
import pagina from './en/pagina.js';
import python from './en/python.js';
import regras from './en/regras.js';
import telas from './en/telas.js';
import trilhas from './en/trilhas.js';

export default new Map(
  [
    aws,
    caderno,
    cena,
    cluster,
    comum,
    detalhes,
    jogos,
    linux,
    pagina,
    python,
    regras,
    telas,
    trilhas,
  ].flatMap(Object.entries),
);
