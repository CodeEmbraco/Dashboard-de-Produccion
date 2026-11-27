import { useState, useEffect, useRef } from 'react';
import lineProductionService from '../services/lineProductionService';

// Caché en memoria por lineId para evitar volver a consultar datos estáticos de la línea
const lineMetadataCache = new Map();

export const useLineMetadata = (lineId, fallbackName = '') => {
  const fallbackRef = useRef(fallbackName);
  fallbackRef.current = fallbackName;

  const [metadata, setMetadata] = useState(() => {
    if (lineId && lineMetadataCache.has(lineId)) {
      return lineMetadataCache.get(lineId);
    }
    return {
      name: fallbackName,
      supervisors: [],
      leaders: [],
      motivos: []
    };
  });

  useEffect(() => {
    if (!lineId) return;

    if (lineMetadataCache.has(lineId)) {
      setMetadata(lineMetadataCache.get(lineId));
      return;
    }

    let isMounted = true;

    const fetchLineInfo = async () => {
      try {
        const data = await lineProductionService.getLinesConfig(lineId);
        if (isMounted && data && data.LineId) {
          const parsedMetadata = {
            name: data.Nombre || fallbackRef.current || lineId,
            supervisors: Array.isArray(data.Supervisores)
              ? data.Supervisores.map((s) => ({
                  id: String(s.PersonalId),
                  name: s.Nombre
                }))
              : [],
            leaders: Array.isArray(data.Lideres)
              ? data.Lideres.map((l) => ({
                  id: String(l.PersonalId),
                  name: l.Nombre
                }))
              : [],
            motivos: Array.isArray(data.Motivos)
              ? data.Motivos.map((m) => ({
                  id: String(m.IdMotivo),
                  code: m.Codigo,
                  desc: m.Descripcion
                }))
              : []
          };
          lineMetadataCache.set(lineId, parsedMetadata);
          setMetadata(parsedMetadata);
        } else if (isMounted) {
          setMetadata((prev) => ({
            ...prev,
            name: fallbackRef.current || lineId
          }));
        }
      } catch (err) {
        console.error('Error al cargar configuración de línea:', err);
        if (isMounted) {
          setMetadata((prev) => ({
            ...prev,
            name: fallbackRef.current || lineId
          }));
        }
      }
    };

    fetchLineInfo();

    return () => {
      isMounted = false;
    };
  }, [lineId]);

  return metadata;
};
