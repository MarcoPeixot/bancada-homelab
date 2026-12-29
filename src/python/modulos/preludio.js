// Módulos escritos no próprio Python do simulador.

// O que é mais fácil escrever em Python do que em JavaScript.
export const PRELUDIO = {
  decimal: `import re
ROUND_HALF_UP, ROUND_HALF_EVEN, ROUND_DOWN = 'ROUND_HALF_UP', 'ROUND_HALF_EVEN', 'ROUND_DOWN'
class InvalidOperation(ArithmeticError): pass
def _le(v):
    if isinstance(v, Decimal): return v._n, v._e
    if isinstance(v, float): v = f'{v:.60f}'.rstrip('0').rstrip('.')
    m = re.fullmatch('([+-]?)([0-9]*)[.]?([0-9]*)(?:[eE]([+-]?[0-9]+))?', str(v).strip())
    if not m or not (m.group(2) or m.group(3)): raise InvalidOperation("[<class 'decimal.ConversionSyntax'>]")
    n, e = int((m.group(2) or '') + (m.group(3) or '')), len(m.group(3) or '') - int(m.group(4) or 0)
    if e < 0: n, e = n * 10 ** -e, 0
    return (-n if m.group(1) == '-' else n), e
def _novo(n, e):
    d = Decimal(0); d._n, d._e = n, e
    return d
def _junta(a, b):
    if isinstance(b, float) or not isinstance(b, (int, Decimal)): raise TypeError("unsupported operand type(s): 'decimal.Decimal' and '" + type(b).__name__ + "'")
    (x, p), (y, q) = _le(a), _le(b)
    e = max(p, q)
    return x * 10 ** (e - p), y * 10 ** (e - q), e
def _corta(n, d, modo):
    q, r = abs(n) // d, abs(n) % d
    if modo != ROUND_DOWN and (r * 2 > d or (r * 2 == d and (modo == ROUND_HALF_UP or q % 2))): q += 1
    return -q if n < 0 else q
class Decimal:
    def __init__(self, v='0'): self._n, self._e = _le(v) if not isinstance(v, int) else (int(v), 0)
    def __str__(self):
        t = str(abs(self._n)).zfill(self._e + 1)
        return ('-' if self._n < 0 else '') + (t[:-self._e] + '.' + t[-self._e:] if self._e else t)
    def __repr__(self): return "Decimal('" + str(self) + "')"
    def __format__(self, f):
        return format(float(self), f) if f else str(self)
    def __float__(self): return self._n / 10 ** self._e
    def __int__(self): return int(self._n / abs(self._n) if self._n else 0) * (abs(self._n) // 10 ** self._e)
    def __bool__(self): return self._n != 0
    def __neg__(self): return _novo(-self._n, self._e)
    def __abs__(self): return _novo(abs(self._n), self._e)
    def __add__(self, o):
        x, y, e = _junta(self, o)
        return _novo(x + y, e)
    def __radd__(self, o): return self + o
    def __sub__(self, o):
        x, y, e = _junta(self, o)
        return _novo(x - y, e)
    def __rsub__(self, o): return Decimal(o) - self
    def __mul__(self, o):
        _junta(self, o)
        y, q = _le(o)
        return _novo(self._n * y, self._e + q)
    def __rmul__(self, o): return self * o
    def __truediv__(self, o):
        x, y, e = _junta(self, o)
        if not y: raise ZeroDivisionError("[<class 'decimal.DivisionByZero'>]")
        k = max(0, 28 + len(str(abs(y))) - len(str(abs(x))))
        n = _corta(x * 10 ** k * (-1 if y < 0 else 1), abs(y), ROUND_HALF_EVEN)
        while k and n % 10 == 0: n, k = n // 10, k - 1
        return _novo(n, k)
    def __rtruediv__(self, o): return Decimal(o) / self
    def __floordiv__(self, o): return Decimal(int(self / o))
    def __mod__(self, o): return self - Decimal(o) * (self // o)
    def __eq__(self, o):
        if isinstance(o, float): return float(self) == o
        if not isinstance(o, (int, Decimal)): return False
        x, y, e = _junta(self, o)
        return x == y
    def __lt__(self, o):
        if isinstance(o, float): return float(self) < o
        x, y, e = _junta(self, o)
        return x < y
    def __round__(self, n=None): return int(self.quantize(Decimal(1))) if n is None else self.quantize(_novo(1, n))
    def quantize(self, exp, rounding=ROUND_HALF_EVEN):
        e = _le(exp)[1]
        return _novo(self._n * 10 ** (e - self._e) if e >= self._e else _corta(self._n, 10 ** (self._e - e), rounding), e)
`,
  'boto3.dynamodb.conditions': `class _Condicao:
    def __init__(self, t, n, v): self._t, self._n, self._v = t, n, v
    def __and__(self, o): return _Condicao('(' + self._t + ' AND ' + o._t + ')', self._n + o._n, self._v + o._v)
    def __or__(self, o): return _Condicao('(' + self._t + ' OR ' + o._t + ')', self._n + o._n, self._v + o._v)
class Attr:
    def __init__(self, nome): self._a = nome
    def _faz(self, t, *v): return _Condicao(t, [self._a], list(v))
    def eq(self, v): return self._faz('§ = ¤', v)
    def ne(self, v): return self._faz('§ <> ¤', v)
    def lt(self, v): return self._faz('§ < ¤', v)
    def lte(self, v): return self._faz('§ <= ¤', v)
    def gt(self, v): return self._faz('§ > ¤', v)
    def gte(self, v): return self._faz('§ >= ¤', v)
    def between(self, a, b): return self._faz('§ BETWEEN ¤ AND ¤', a, b)
    def begins_with(self, v): return self._faz('begins_with(§, ¤)', v)
    def contains(self, v): return self._faz('contains(§, ¤)', v)
    def exists(self): return self._faz('attribute_exists(§)')
    def not_exists(self): return self._faz('attribute_not_exists(§)')
class Key(Attr): pass
`,
  logging: `import sys, time
DEBUG, INFO, WARNING, ERROR, CRITICAL = 10, 20, 30, 40, 50
_NOMES = {10: 'DEBUG', 20: 'INFO', 30: 'WARNING', 40: 'ERROR', 50: 'CRITICAL'}
class Logger:
    def __init__(self, name): self.name, self.level = name, 0
    def setLevel(self, n): self.level = {v: k for k, v in _NOMES.items()}.get(n, n)
    def log(self, n, msg, *a):
        if n >= (self.level or _raiz.level):
            print(f'{_NOMES[n]}:{self.name}:{msg % a if a else msg}', file=sys.stderr)
    def debug(self, m, *a): self.log(10, m, *a)
    def info(self, m, *a): self.log(20, m, *a)
    def warning(self, m, *a): self.log(30, m, *a)
    def error(self, m, *a, **k): self.log(40, m, *a)
    def exception(self, m, *a): self.log(40, m, *a)
    def critical(self, m, *a): self.log(50, m, *a)
_raiz, _todos = Logger('root'), {}
_raiz.level = 30
def getLogger(name=None): return _todos.setdefault(name, Logger(name)) if name else _raiz
def basicConfig(level=30, **k): _raiz.setLevel(level)
def debug(m, *a): _raiz.debug(m, *a)
def info(m, *a): _raiz.info(m, *a)
def warning(m, *a): _raiz.warning(m, *a)
def error(m, *a): _raiz.error(m, *a)
`,
  csv: `def _campos(l, sep):
    r, x, dentro = [], '', False
    for ch in l:
        if ch == '"': dentro = not dentro
        elif ch == sep and not dentro:
            r.append(x)
            x = ''
        else: x += ch
    return r + [x]
def reader(f, delimiter=','): return [_campos(l.rstrip('\\r\\n'), delimiter) for l in f if l.strip()]
def DictReader(f, fieldnames=None, delimiter=','):
    ls = reader(f, delimiter)
    nomes = fieldnames or (ls.pop(0) if ls else [])
    return [dict(zip(nomes, l)) for l in ls]
def _texto(v, sep):
    v = '' if v is None else str(v)
    return '"' + v.replace('"', '""') + '"' if sep in v or '"' in v or '\\n' in v else v
class writer:
    def __init__(self, f, delimiter=','): self._f, self._d = f, delimiter
    def writerow(self, l): self._f.write(self._d.join([_texto(v, self._d) for v in l]) + '\\r\\n')
    def writerows(self, ls):
        for l in ls: self.writerow(l)
class DictWriter:
    def __init__(self, f, fieldnames, delimiter=','): self.fieldnames, self._w = fieldnames, writer(f, delimiter)
    def writeheader(self): self._w.writerow(self.fieldnames)
    def writerow(self, d): self._w.writerow([d.get(k, '') for k in self.fieldnames])
    def writerows(self, ls):
        for d in ls: self.writerow(d)
`,
  pathlib: `import os
class Path:
    def __init__(self, *p): self._p = os.path.join(*[str(x) for x in p]) if p else '.'
    def __truediv__(self, o): return Path(self._p, str(o))
    def __str__(self): return self._p
    def __repr__(self): return "PosixPath('" + self._p + "')"
    def __eq__(self, o): return str(self) == str(o)
    def __lt__(self, o): return str(self) < str(o)
    @property
    def name(self): return os.path.basename(self._p)
    @property
    def stem(self): return os.path.splitext(self.name)[0]
    @property
    def suffix(self): return os.path.splitext(self.name)[1]
    @property
    def parent(self): return Path(os.path.dirname(self._p) or '.')
    def exists(self): return os.path.exists(self._p)
    def is_file(self): return os.path.isfile(self._p)
    def is_dir(self): return os.path.isdir(self._p)
    def read_text(self, encoding=None):
        with open(self._p) as f: return f.read()
    def write_text(self, t, encoding=None):
        with open(self._p, 'w') as f: return f.write(t)
    def mkdir(self, parents=False, exist_ok=False): os.makedirs(self._p, exist_ok=exist_ok)
    def unlink(self): os.remove(self._p)
    def iterdir(self): return [Path(self._p, n) for n in os.listdir(self._p)]
    def glob(self, p): return [x for x in self.iterdir() if os._casa(x.name, p)]
    @staticmethod
    def home(): return Path(os.path.expanduser('~'))
    @staticmethod
    def cwd(): return Path(os.getcwd())
`,
  datetime: `import time
class timedelta:
    def __init__(self, days=0, seconds=0, microseconds=0, minutes=0, hours=0, weeks=0): self._s = (days + weeks * 7) * 86400 + hours * 3600 + minutes * 60 + seconds + microseconds / 1000000
    @property
    def days(self): return int(self._s // 86400)
    @property
    def seconds(self): return int(self._s % 86400)
    def total_seconds(self): return float(self._s)
    def __str__(self):
        r = self.seconds
        h = f'{r // 3600}:{r // 60 % 60:02}:{r % 60:02}'
        return h if not self.days else f'{self.days} day{"" if abs(self.days) == 1 else "s"}, {h}'
    def __repr__(self): return f'datetime.timedelta(days={self.days}, seconds={self.seconds})'
class date:
    def __init__(self, year, month, day): self._t = time._monta(year, month, day, 0, 0, 0); self._abre()
    def _abre(self): self.year, self.month, self.day, self.hour, self.minute, self.second = time._partes(self._t)
    @classmethod
    def _de(cls, t):
        d = cls(2000, 1, 1); d._t = t; d._abre(); return d
    @classmethod
    def today(cls): return cls._de(time.time())
    def strftime(self, f): return time._formata(f, self._t)
    def weekday(self): return (int(time._formata('%w', self._t)) + 6) % 7
    def isoformat(self): return self.strftime('%Y-%m-%d')
    def __str__(self): return self.isoformat()
    def __format__(self, f): return self.strftime(f) if f else str(self)
    def __sub__(self, o): return timedelta(seconds=self._t - o._t) if hasattr(o, '_t') else type(self)._de(self._t - o._s)
    def __add__(self, o): return type(self)._de(self._t + o._s)
    def __lt__(self, o): return self._t < o._t
    def __eq__(self, o): return hasattr(o, '_t') and self._t == o._t
class datetime(date):
    def __init__(self, year, month, day, hour=0, minute=0, second=0): self._t = time._monta(year, month, day, hour, minute, second); self._abre()
    @classmethod
    def now(cls, tz=None): return cls._de(time.time())
    @classmethod
    def fromtimestamp(cls, t): return cls._de(t)
    def timestamp(self): return float(self._t)
    def date(self): return date(self.year, self.month, self.day)
    def isoformat(self): return self.strftime('%Y-%m-%dT%H:%M:%S')
    def __str__(self): return self.strftime('%Y-%m-%d %H:%M:%S')
`,
};
