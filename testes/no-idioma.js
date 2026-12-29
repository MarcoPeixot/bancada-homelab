// Cada idioma confere a própria frase: assim um texto em português não passa por certo no inglês.
import { INGLES } from '../src/idioma.js';

export const noIdioma = (portugues, ingles) => (INGLES ? ingles : portugues);
