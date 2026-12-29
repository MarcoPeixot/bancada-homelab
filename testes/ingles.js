// Liga o inglês nos testes: node --import ./testes/ingles.js --test
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: chave => (chave === 'bancada-idioma' ? 'en' : null), setItem() {} },
  configurable: true,
});
