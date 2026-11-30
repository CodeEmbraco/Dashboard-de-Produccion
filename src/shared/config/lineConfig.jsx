/**
 * Normaliza una ruta de imagen proveniente de la BD para servirla desde /public
 * (o la mantiene intacta si ya es una URL absoluta o data URI).
 */
export const normalizeLineImageUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  return `/${trimmed.replace(/^public\//i, '')}`;
};

const extractLineNumber = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : null;
};

/**
 * Resuelve cualquier identificador de ruta (ej. "linea01", "linea1", "1", "linea14")
 * contra el catálogo dinámico de líneas obtenido desde el backend.
 */
export const resolveLineFromCatalog = (rawKey, catalog = []) => {
  if (!rawKey) return null;

  const rawString = String(rawKey).trim();
  const clean = rawString.toLowerCase().replace(/[^a-z0-9]/g, '');
  const numericKey = extractLineNumber(clean);

  if (Array.isArray(catalog) && catalog.length > 0) {
    const exactMatch = catalog.find(
      (line) =>
        String(line.id || '').toLowerCase() === rawString.toLowerCase() ||
        String(line.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === clean ||
        String(line.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') === clean
    );

    if (exactMatch) return exactMatch;

    if (numericKey !== null) {
      const numericMatch = catalog.find(
        (line) => extractLineNumber(line.id) === numericKey
      );
      if (numericMatch) return numericMatch;
    }
  }

  // Fallback dinámico mientras carga el catálogo o si se consulta una línea fuera de él
  return {
    id: rawString,
    lineId: rawString,
    name: `Línea ${rawString}`,
    imgURL: null
  };
};
