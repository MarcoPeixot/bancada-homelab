// Roda uma função Lambda escrita em Python.
import { soltarSaida } from './arquivos.js';
import { chamar, converter } from './execucao.js';
import { objeto } from './modulos/apoio.js';
import { deJson, jsonDe } from './modulos/json.js';
import { importar } from './modulos/modulos.js';
import { nova } from './python.js';
import { str } from './texto.js';
import { ErroPy, ErroSintaxe, Estouro, I, PASSOS, execucao, trocarExecucao } from './valores.js';

/** Chama o handler com o evento. Devolve { valor } em JSON, { erro } no formato da AWS ou { tempo } se passou do limite.
 *  shortcut: cada chamada começa do zero; na AWS, as variáveis globais sobrevivem enquanto o ambiente está quente. Guardar os módulos entre chamadas se um exercício precisar disso. */
export function rodarLambda(c, handler, evento, de, limite) {
  const fora = execucao;
  const corte = handler.lastIndexOf('.');
  const modulo = handler.slice(0, corte).replaceAll('/', '.');
  const nome = handler.slice(corte + 1);
  const arq = `/var/task/${modulo}.py`;
  const eu = trocarExecucao(
    Object.assign(nova(c, arq, [arq]), {
      pilha: [],
      limite,
      passos: PASSOS - 1e6,
      versao: de.versao,
    }),
  );
  const erroDe = (errorType, errorMessage, stackTrace = []) => ({
    erro: { errorMessage, errorType, requestId: de.id, stackTrace },
  });
  let f = null;
  let r;
  try {
    f = importar(modulo).attrs.get(nome);
    execucao.pilha = [];
    if (!f) {
      return erroDe('Runtime.HandlerNotFound', `Handler '${nome}' missing on module '${modulo}'`);
    }
    const ctx = objeto('LambdaContext', {
      function_name: de.nome,
      function_version: '$LATEST',
      aws_request_id: de.id,
      memory_limit_in_mb: String(de.memoria),
      log_group_name: de.grupo,
      log_stream_name: de.fluxo,
      invoked_function_arn: de.arn,
      get_remaining_time_in_millis: () => I(Math.max(0, limite - execucao.dormiu) * 1000),
    });
    r = chamar(f, [deJson(JSON.stringify(evento)), ctx]);
    try {
      return { valor: jsonDe(r, null, false), dormiu: execucao.dormiu };
    } catch (e) {
      if (!(e instanceof ErroPy)) throw e;
      return erroDe('Runtime.MarshalError', `Unable to marshal response: ${str(e.obj)}`);
    }
  } catch (x0) {
    trocarExecucao(eu);
    const x = converter(x0);
    if (x instanceof Estouro || execucao.infinito) return { tempo: true };
    if (x instanceof ErroSintaxe) {
      return erroDe(
        'Runtime.UserCodeSyntaxError',
        `Syntax error in module '${modulo}': ${x.texto} (${modulo}.py, line ${x.l})`,
      );
    }
    if (!(x instanceof ErroPy)) throw x;
    let msg = '';
    try {
      msg = str(x.obj);
    } catch {
      /* o __str__ da pessoa também falhou */
    }
    if (!f && ['ModuleNotFoundError', 'ImportError'].includes(x.obj.cls.nome)) {
      return erroDe('Runtime.ImportModuleError', `Unable to import module '${modulo}': ${msg}`);
    }
    return {
      ...erroDe(
        x.obj.cls.nome,
        msg,
        x.rastro
          .filter(q => q.arq)
          .map(
            q =>
              `  File "${q.arq}", line ${q.l}, in ${q.nome}\n    ${(c.ler(q.arq) ?? '').split('\n')[q.l - 1]?.trim() ?? ''}\n`,
          ),
      ),
      dormiu: execucao.dormiu,
    };
  } finally {
    trocarExecucao(eu);
    soltarSaida();
    trocarExecucao(fora);
  }
}
