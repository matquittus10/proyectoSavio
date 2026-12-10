function crearStorageEnMemoria() {
  const mapa = new Map();
  return {
    getItem(clave) {
      return mapa.has(clave) ? mapa.get(clave) : null;
    },
    setItem(clave, valor) {
      mapa.set(clave, String(valor));
    },
    removeItem(clave) {
      mapa.delete(clave);
    },
    clear() {
      mapa.clear();
    },
    get length() {
      return mapa.size;
    },
    key(indice) {
      return Array.from(mapa.keys())[indice] ?? null;
    }
  };
}

Object.defineProperty(globalThis, 'localStorage', {
  value: crearStorageEnMemoria(),
  configurable: true,
  writable: true
});
