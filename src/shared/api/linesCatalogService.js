import httpClient from './httpClient';
import { normalizeLineImageUrl } from '@shared/config/lineConfig';

let linesCatalogCache = null;
let linesCatalogPromise = null;

const mapCatalogItem = (item) => {
  const lineId = String(item.LineId ?? item.lineId ?? item.id ?? '').trim();
  return {
    id: lineId,
    lineId,
    name: item.Nombre ?? item.nombre ?? item.name ?? lineId,
    imgURL: normalizeLineImageUrl(item.ImageUrl ?? item.imageUrl ?? item.imgURL ?? null)
  };
};

export const linesCatalogService = {
  getCachedLinesCatalog: () => linesCatalogCache,

  clearCache: () => {
    linesCatalogCache = null;
    linesCatalogPromise = null;
  },

  getLinesCatalog: async ({ forceRefresh = false } = {}) => {
    if (!forceRefresh && linesCatalogCache) {
      return linesCatalogCache;
    }

    if (!forceRefresh && linesCatalogPromise) {
      return linesCatalogPromise;
    }

    linesCatalogPromise = httpClient
      .get('api/lines/get-lines-catalog')
      .then((response) => {
        const rawList = Array.isArray(response.data) ? response.data : [];
        const normalized = rawList
          .map(mapCatalogItem)
          .filter((line) => Boolean(line.id));
        linesCatalogCache = normalized;
        return normalized;
      })
      .catch((error) => {
        linesCatalogPromise = null;
        throw error;
      });

    return linesCatalogPromise;
  }
};

export default linesCatalogService;
