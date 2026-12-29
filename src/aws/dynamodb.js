// DynamoDB: tabelas, chaves e expressões.
import { diz } from '../idioma.js';
import { agora, arn, nao, novoId, ter } from './base.js';

const TIPOS = ['S', 'N', 'B', 'BOOL', 'NULL', 'M', 'L', 'SS', 'NS', 'BS'];

const RESERVADAS = new Set(
  'NAME STATUS DATE TOTAL COUNT VALUE VALUES DATA TIME YEAR MONTH DAY USER TYPE KEY ITEM ITEMS SIZE ORDER STATE URL ROLE GROUP LOCATION HASH INDEX LANGUAGE PATH PUBLIC SOURCE COMMENT OWNER TIMESTAMP'.split(
    ' ',
  ),
);

const tabelaDe = (x, n, longo) =>
  ter(x.e.tabelas, n) ??
  nao(
    'ResourceNotFoundException',
    longo ? `Requested resource not found: Table: ${n} not found` : 'Requested resource not found',
    diz`Tabelas que existem: ${Object.keys(x.e.tabelas).join(', ') || diz('nenhuma')}.`,
  );

const invalido = (t, dica) => nao('ValidationException', t, dica);

function conferirItem(item, onde) {
  for (const [k, v] of Object.entries(item)) {
    const t = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : [];
    if (t.length !== 1 || !TIPOS.includes(t[0])) {
      nao(
        'ParamValidation',
        `Parameter validation failed:\nInvalid type for parameter ${onde}.${k}, value: ${JSON.stringify(v)}, valid types: ${TIPOS.join(', ')}`,
        diz`Cada valor do DynamoDB diz o próprio tipo: {"${k}": {"S": "texto"}} ou {"${k}": {"N": "10"}}.`,
      );
    }
    if (t[0] === 'N' && (typeof v.N !== 'string' || !v.N.trim() || isNaN(v.N))) {
      invalido(
        `The parameter cannot be converted to a numeric value: ${v.N}`,
        diz('Número também vai entre aspas: {"N": "10"}.'),
      );
    }
    if (t[0] === 'M') conferirItem(v.M, `${onde}.${k}`);
  }
}

/** A chave que identifica o item, como texto. */
function chaveDe(t, item, exata) {
  if (exata && Object.keys(item).length !== t.KeySchema.length) {
    invalido(
      'The provided key element does not match the schema',
      diz`A chave desta tabela é: ${t.KeySchema.map(k => k.AttributeName).join(diz(' e '))}.`,
    );
  }
  return JSON.stringify(
    t.KeySchema.map(({ AttributeName: n }) => {
      const v = ter(item, n);
      const tipo = t.AttributeDefinitions.find(d => d.AttributeName === n).AttributeType;
      if (!v) {
        invalido(
          exata
            ? 'The provided key element does not match the schema'
            : `One or more parameter values were invalid: Missing the key ${n} in the item`,
          diz`A chave desta tabela é: ${t.KeySchema.map(k => k.AttributeName).join(diz(' e '))}. Todo item precisa dela.`,
        );
      }
      if (!(tipo in v)) {
        invalido(
          exata
            ? 'The provided key element does not match the schema'
            : `One or more parameter values were invalid: Type mismatch for key ${n} expected: ${tipo} actual: ${Object.keys(v)[0]}`,
          diz`A chave ${n} foi criada como ${tipo === 'S' ? diz('texto (S)') : diz('número (N)')}.`,
        );
      }
      return tipo === 'N' ? Number(v.N) : v[tipo];
    }),
  );
}

/** Nome de atributo em uma expressão: #apelido, ou o nome direto se não for palavra reservada. */
function nomeReal(n, nomes, tipo) {
  if (n[0] === '#') {
    return (
      ter(nomes, n) ??
      invalido(
        `Invalid ${tipo}: An expression attribute name used in the document path is not defined; attribute name: ${n}`,
      )
    );
  }
  if (RESERVADAS.has(n.toUpperCase())) {
    invalido(
      `Invalid ${tipo}: Attribute name is a reserved keyword; reserved keyword: ${n}`,
      diz`"${n}" é palavra reservada do DynamoDB. Use um apelido: troque por #${n} e passe --expression-attribute-names '{"#${n}":"${n}"}'.`,
    );
  }
  return n;
}

const valorDe = (n, vals, tipo) =>
  ter(vals, n) ??
  invalido(
    `Invalid ${tipo}: An expression attribute value used in expression is not defined; attribute value: ${n}`,
    diz('Todo :nome da expressão precisa aparecer em ExpressionAttributeValues.'),
  );

const buscar = (item, caminho, nomes, tipo) =>
  caminho.split('.').reduce((o, k) => ter(o?.M, nomeReal(k, nomes, tipo)), { M: item });

const comparar = (a, b) => {
  if (!a || !b) return NaN;
  const t = Object.keys(a)[0];
  if (!(t in b)) return NaN;
  const [p, q] = t === 'N' ? [+a.N, +b.N] : [a[t], b[t]];
  return p < q ? -1 : p > q ? 1 : JSON.stringify(p) === JSON.stringify(q) ? 0 : NaN;
};

/** Avalia uma condição do DynamoDB para um item: preco > :p AND begins_with(nome, :n) */
function condicao(texto, item, nomes, vals, tipo) {
  const f = texto.match(/<>|<=|>=|[=<>(),]|:\w+|#?\w[\w.#-]*/g) ?? [];
  let i = 0;
  const ruim = () =>
    invalido(
      `Invalid ${tipo}: Syntax error; token: "${f[i] ?? '<EOF>'}", near: "${f.slice(Math.max(0, i - 1), i + 2).join(' ')}"`,
    );
  const eh = p => f[i]?.toUpperCase() === p;
  const come = p => (eh(p) ? !!++i : false);
  const exige = p => come(p) || ruim();
  const operando = () => {
    const n = f[i++];
    if (!n || /^[=<>(),]/.test(n)) {
      i--;
      ruim();
    }
    if (n === 'size' && f[i] === '(') {
      i++;
      const v = operando();
      exige(')');
      const y = v && Object.values(v)[0];
      return y == null ? undefined : { N: String(y.length ?? Object.keys(y).length) };
    }
    return n[0] === ':' ? valorDe(n, vals, tipo) : buscar(item, n, nomes, tipo);
  };
  const termo = () => {
    if (come('NOT')) return !termo();
    if (come('(')) {
      const r = ou();
      exige(')');
      return r;
    }
    const fn = f[i + 1] === '(' && f[i];
    if (fn && fn !== 'size') {
      i += 2;
      const a = operando();
      const b = come(',') ? operando() : null;
      exige(')');
      const v = a && Object.values(a)[0];
      const w = b && Object.values(b)[0];
      return (
        {
          attribute_exists: () => !!a,
          attribute_not_exists: () => !a,
          begins_with: () => typeof v === 'string' && v.startsWith(w),
          contains: () =>
            typeof v === 'string'
              ? v.includes(w)
              : !!v?.some?.(y => y === w || comparar(y, b) === 0),
          attribute_type: () => !!a && w in a,
        }[fn]?.() ?? invalido(`Invalid ${tipo}: Invalid function name; function: ${fn}`)
      );
    }
    const a = operando();
    const op = f[i]?.toUpperCase();
    if (come('BETWEEN')) {
      const b = operando();
      exige('AND');
      const c = operando();
      return comparar(a, b) >= 0 && comparar(a, c) <= 0;
    }
    if (come('IN')) {
      exige('(');
      let r = false;
      do r = comparar(a, operando()) === 0 || r;
      while (come(','));
      exige(')');
      return r;
    }
    if (!['=', '<>', '<', '<=', '>', '>='].includes(op)) ruim();
    i++;
    const r = comparar(a, operando());
    return op === '='
      ? r === 0
      : op === '<>'
        ? r !== 0
        : op === '<'
          ? r < 0
          : op === '<='
            ? r <= 0
            : op === '>'
              ? r > 0
              : r >= 0;
  };
  const e = () => {
    let r = termo();
    while (come('AND')) {
      const q = termo();
      r = r && q;
    }
    return r;
  };
  const ou = () => {
    let r = e();
    while (come('OR')) {
      const q = e();
      r = r || q;
    }
    return r;
  };
  const r = ou();
  if (i < f.length) ruim();
  return r;
}

/** SET, ADD e REMOVE em um item. */
function mudarItem(item, texto, nomes, vals) {
  const tipo = 'UpdateExpression';
  const partes = texto
    .trim()
    .split(/\b(SET|REMOVE|ADD|DELETE)\b/i)
    .slice(1);
  const antes = structuredClone(item);
  if (!partes.length) {
    invalido(
      `Invalid ${tipo}: Syntax error; token: "${texto.trim().split(/\s/)[0]}", near: "${texto.trim().slice(0, 20)}"`,
      diz('A expressão começa com SET, ADD ou REMOVE: SET preco = :p'),
    );
  }
  const num = v =>
    v && 'N' in v
      ? +v.N
      : invalido(
          'An operand in the update expression has an incorrect data type',
          diz('Só dá para somar números (N).'),
        );
  const lado = t => {
    t = t.trim();
    let m;
    if ((m = t.match(/^if_not_exists\(\s*([^,]+),\s*(.+)\)$/))) {
      return buscar(antes, m[1].trim(), nomes, tipo) ?? lado(m[2]);
    }
    if ((m = t.match(/^list_append\(\s*([^,]+(?:\([^)]*\))?),\s*(.+)\)$/))) {
      return { L: [...(lado(m[1])?.L ?? []), ...(lado(m[2])?.L ?? [])] };
    }
    if ((m = t.match(/^((?:[^()]|\([^()]*\))+?)\s*([+-])\s*([^+]+)$/))) {
      return {
        N: String(+(num(lado(m[1])) + (m[2] === '+' ? 1 : -1) * num(lado(m[3]))).toFixed(10)),
      };
    }
    return t[0] === ':'
      ? valorDe(t, vals, tipo)
      : (buscar(antes, t, nomes, tipo) ??
          invalido(
            'The provided expression refers to an attribute that does not exist in the item',
            diz('O item ainda não tem esse campo. Use if_not_exists(campo, :zero).'),
          ));
  };
  const alvo = c => {
    const p = c
      .trim()
      .split('.')
      .map(k => nomeReal(k, nomes, tipo));
    const fim = p.pop();
    return [
      p.reduce(
        (o, k) =>
          ter(o, k)?.M ??
          invalido('The document path provided in the update expression is invalid for update'),
        item,
      ),
      fim,
    ];
  };
  for (let i = 0; i < partes.length; i += 2) {
    for (const c of partes[i + 1].split(/,(?![^(]*\))/).filter(y => y.trim())) {
      const acao = partes[i].toUpperCase();
      if (acao === 'REMOVE') {
        const [o, k] = alvo(c);
        delete o[k];
        continue;
      }
      if (acao === 'SET') {
        const j = c.indexOf('=');
        if (j < 0) invalido(`Invalid ${tipo}: Syntax error; token: "<EOF>", near: "${c.trim()}"`);
        const [o, k] = alvo(c.slice(0, j));
        o[k] = lado(c.slice(j + 1));
        continue;
      }
      const [n, v] = c.trim().split(/\s+/);
      const [o, k] = alvo(n);
      const val = valorDe(v ?? '', vals, tipo);
      if (acao === 'DELETE') invalido('DELETE only supports set data types');
      o[k] = { N: String(+((o[k] ? num(o[k]) : 0) + num(val)).toFixed(10)) };
    }
  }
  return antes;
}

const checar = (p, item) => {
  if (
    p.ConditionExpression &&
    !condicao(
      p.ConditionExpression,
      item ?? {},
      p.ExpressionAttributeNames,
      p.ExpressionAttributeValues,
      'ConditionExpression',
    )
  ) {
    nao(
      'ConditionalCheckFailedException',
      'The conditional request failed',
      diz(
        'A condição não valeu, então nada foi gravado. É assim que se evita processar a mesma coisa duas vezes.',
      ),
    );
  }
};

const projetar = (p, item) =>
  !p.ProjectionExpression
    ? item
    : Object.fromEntries(
        p.ProjectionExpression.split(',')
          .map(n => nomeReal(n.trim(), p.ExpressionAttributeNames, 'ProjectionExpression'))
          .filter(n => ter(item, n))
          .map(n => [n, item[n]]),
      );

function listarItens(p, x, por) {
  const t = tabelaDe(x, p.TableName);
  const vistos = Object.values(t.itens).filter(
    it =>
      !por ||
      condicao(
        por,
        it,
        p.ExpressionAttributeNames,
        p.ExpressionAttributeValues,
        'KeyConditionExpression',
      ),
  );
  const ordem = por && t.KeySchema[1]?.AttributeName;
  if (ordem) {
    vistos.sort((a, b) => comparar(a[ordem], b[ordem]) * (p.ScanIndexForward === false ? -1 : 1));
  }
  const l = vistos
    .slice(0, p.Limit ?? Infinity)
    .filter(
      it =>
        !p.FilterExpression ||
        condicao(
          p.FilterExpression,
          it,
          p.ExpressionAttributeNames,
          p.ExpressionAttributeValues,
          'FilterExpression',
        ),
    );
  return {
    ...(p.Select === 'COUNT' ? {} : { Items: l.map(it => projetar(p, it)) }),
    Count: l.length,
    ScannedCount: vistos.length,
  };
}

const fichaTabela = t => ({
  AttributeDefinitions: t.AttributeDefinitions,
  TableName: t.TableName,
  KeySchema: t.KeySchema,
  TableStatus: 'ACTIVE',
  CreationDateTime: t.criada,
  ProvisionedThroughput: {
    NumberOfDecreasesToday: 0,
    ReadCapacityUnits: 0,
    WriteCapacityUnits: 0,
    ...t.vazao,
  },
  TableSizeBytes: JSON.stringify(t.itens).length - 2,
  ItemCount: Object.keys(t.itens).length,
  TableArn: arn('dynamodb', `table/${t.TableName}`),
  TableId: t.id,
  ...(t.vazao ? {} : { BillingModeSummary: { BillingMode: 'PAY_PER_REQUEST' } }),
});

const COND =
  'ConditionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} ReturnValues';

export const OPS_DYNAMODB = {
  CreateTable: [
    'TableName! AttributeDefinitions!* KeySchema!* BillingMode ProvisionedThroughput{}',
    (p, x) => {
      if (p.TableName.length < 3) {
        invalido(
          `1 validation error detected: Value '${p.TableName}' at 'tableName' failed to satisfy constraint: Member must have length greater than or equal to 3`,
          diz('O nome da tabela precisa de pelo menos 3 letras.'),
        );
      }
      const nomes = p.AttributeDefinitions.map(d => d.AttributeName);
      const chaves = p.KeySchema.map(k => k.AttributeName);
      if (chaves.some(k => !nomes.includes(k))) {
        invalido(
          `One or more parameter values were invalid: Some index key attributes are not defined in AttributeDefinitions. Keys: [${chaves.join(', ')}], AttributeDefinitions: [${nomes.join(', ')}]`,
          diz('O nome em --key-schema precisa ser igual ao de --attribute-definitions.'),
        );
      }
      if (nomes.length > chaves.length) {
        invalido(
          'One or more parameter values were invalid: Number of attributes in KeySchema does not exactly match number of attributes defined in AttributeDefinitions',
          diz(
            'Em --attribute-definitions vão só os campos da chave. Os outros campos do item não precisam ser declarados.',
          ),
        );
      }
      if (p.KeySchema[0].KeyType !== 'HASH') {
        invalido('Invalid KeySchema: The first KeySchemaElement is not a HASH key type');
      }
      if (p.BillingMode !== 'PAY_PER_REQUEST' && !p.ProvisionedThroughput) {
        invalido(
          'One or more parameter values were invalid: ReadCapacityUnits and WriteCapacityUnits must both be specified when BillingMode is PROVISIONED',
          diz('O mais simples é pagar por uso: --billing-mode PAY_PER_REQUEST'),
        );
      }
      if (ter(x.e.tabelas, p.TableName)) {
        nao('ResourceInUseException', `Table already exists: ${p.TableName}`);
      }
      const t = (x.e.tabelas[p.TableName] = {
        TableName: p.TableName,
        AttributeDefinitions: p.AttributeDefinitions,
        KeySchema: p.KeySchema,
        vazao: p.BillingMode === 'PAY_PER_REQUEST' ? null : p.ProvisionedThroughput,
        criada: agora(),
        id: novoId(),
        itens: {},
      });
      return { TableDescription: { ...fichaTabela(t), TableStatus: 'CREATING' } };
    },
  ],
  ListTables: ['', (p, x) => ({ TableNames: Object.keys(x.e.tabelas).sort() })],
  DescribeTable: ['TableName!', (p, x) => ({ Table: fichaTabela(tabelaDe(x, p.TableName, true)) })],
  DeleteTable: [
    'TableName!',
    (p, x) => {
      const t = tabelaDe(x, p.TableName, true);
      delete x.e.tabelas[p.TableName];
      return { TableDescription: { ...fichaTabela(t), TableStatus: 'DELETING' } };
    },
  ],
  PutItem: [
    'TableName! Item!{} ' + COND,
    (p, x) => {
      const t = tabelaDe(x, p.TableName);
      conferirItem(p.Item, 'Item');
      const k = chaveDe(t, p.Item);
      const antes = ter(t.itens, k);
      checar(p, antes);
      t.itens[k] = p.Item;
      return p.ReturnValues === 'ALL_OLD' && antes ? { Attributes: antes } : {};
    },
  ],
  GetItem: [
    'TableName! Key!{} ProjectionExpression ExpressionAttributeNames{} ConsistentRead?',
    (p, x) => {
      const t = tabelaDe(x, p.TableName);
      conferirItem(p.Key, 'Key');
      const i = ter(t.itens, chaveDe(t, p.Key, true));
      return i ? { Item: projetar(p, i) } : {};
    },
  ],
  DeleteItem: [
    'TableName! Key!{} ' + COND,
    (p, x) => {
      const t = tabelaDe(x, p.TableName);
      conferirItem(p.Key, 'Key');
      const k = chaveDe(t, p.Key, true);
      const antes = ter(t.itens, k);
      checar(p, antes);
      delete t.itens[k];
      return p.ReturnValues === 'ALL_OLD' && antes ? { Attributes: antes } : {};
    },
  ],
  UpdateItem: [
    'TableName! Key!{} UpdateExpression ' + COND,
    (p, x) => {
      const t = tabelaDe(x, p.TableName);
      conferirItem(p.Key, 'Key');
      const k = chaveDe(t, p.Key, true);
      checar(p, ter(t.itens, k));
      const novo = structuredClone(ter(t.itens, k) ?? p.Key);
      const antes = p.UpdateExpression
        ? mudarItem(
            novo,
            p.UpdateExpression,
            p.ExpressionAttributeNames,
            p.ExpressionAttributeValues,
          )
        : novo;
      conferirItem(novo, 'Item');
      if (chaveDe(t, novo) !== k) {
        invalido(
          `One or more parameter values were invalid: Cannot update attribute ${t.KeySchema[0].AttributeName}. This attribute is part of the key`,
        );
      }
      t.itens[k] = novo;
      const so = o =>
        Object.fromEntries(
          Object.entries(o).filter(([n, v]) => JSON.stringify(v) !== JSON.stringify(antes[n])),
        );
      return (
        {
          ALL_NEW: { Attributes: novo },
          ALL_OLD: { Attributes: antes },
          UPDATED_NEW: { Attributes: so(novo) },
        }[p.ReturnValues] ?? {}
      );
    },
  ],
  Scan: [
    'TableName! FilterExpression ProjectionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} Limit# Select',
    (p, x) => listarItens(p, x),
  ],
  Query: [
    'TableName! KeyConditionExpression! FilterExpression ProjectionExpression ExpressionAttributeNames{} ExpressionAttributeValues{} Limit# Select ScanIndexForward?',
    (p, x) => {
      const chave = tabelaDe(x, p.TableName).KeySchema[0].AttributeName;
      const tem = p.KeyConditionExpression.split(/[^\w#]+/).some(
        n => (ter(p.ExpressionAttributeNames, n) ?? n) === chave,
      );
      return tem
        ? listarItens(p, x, p.KeyConditionExpression)
        : invalido(
            `Query condition missed key schema element: ${chave}`,
            diz`O query procura pela chave, que aqui é ${chave}. Para procurar por outro campo, use scan com --filter-expression.`,
          );
    },
  ],
};
