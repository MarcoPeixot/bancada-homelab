// O pacote .zip que a Lambda recebe.

// ---- o pacote .zip que a Lambda recebe
export const ZIP = 'PK\x03\x04';

export const abrirZip = t => {
  try {
    return t.startsWith(ZIP) ? JSON.parse(t.slice(ZIP.length)) : null;
  } catch {
    return null;
  }
};
