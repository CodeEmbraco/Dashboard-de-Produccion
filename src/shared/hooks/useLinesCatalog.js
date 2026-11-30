import { useState, useEffect, useCallback } from 'react';
import linesCatalogService from '@shared/api/linesCatalogService';

export const useLinesCatalog = () => {
  const [lines, setLines] = useState(
    () => linesCatalogService.getCachedLinesCatalog() || []
  );
  const [loading, setLoading] = useState(
    () => !linesCatalogService.getCachedLinesCatalog()
  );
  const [error, setError] = useState(null);

  const loadCatalog = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const data = await linesCatalogService.getLinesCatalog({ forceRefresh });
      setLines(data);
    } catch (err) {
      console.error('Error al cargar el catálogo de líneas:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cached = linesCatalogService.getCachedLinesCatalog();
    if (cached) {
      setLines(cached);
      setLoading(false);
      return;
    }

    let isMounted = true;

    linesCatalogService
      .getLinesCatalog()
      .then((data) => {
        if (isMounted) {
          setLines(data);
          setError(null);
        }
      })
      .catch((err) => {
        console.error('Error al cargar el catálogo de líneas:', err);
        if (isMounted) {
          setError(err);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const refresh = useCallback(() => loadCatalog(true), [loadCatalog]);

  return {
    lines,
    loading,
    error,
    refresh
  };
};

export default useLinesCatalog;
