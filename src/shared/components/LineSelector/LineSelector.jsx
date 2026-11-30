import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLinesCatalog } from '@shared/hooks/useLinesCatalog';
import { resolveLineFromCatalog } from '@shared/config/lineConfig';

const LineSelector = ({ currentLineId }) => {
  const navigate = useNavigate();
  const { lines, loading } = useLinesCatalog();

  const selectedValue = useMemo(() => {
    if (!currentLineId) return lines[0]?.id || '';
    const resolved = resolveLineFromCatalog(currentLineId, lines);
    if (resolved?.id && lines.some((line) => line.id === resolved.id)) {
      return resolved.id;
    }
    return currentLineId;
  }, [currentLineId, lines]);

  const handleChange = (event) => {
    const selectedLineId = event.target.value;
    if (selectedLineId) {
      navigate(`/Produccion/${selectedLineId}`);
    }
  };

  return (
    <select
      value={selectedValue}
      onChange={handleChange}
      disabled={loading && lines.length === 0}
    >
      {lines.length === 0 ? (
        <option value={selectedValue}>
          {loading ? 'Cargando líneas...' : selectedValue || 'Sin líneas'}
        </option>
      ) : (
        lines.map((line) => (
          <option key={line.id} value={line.id}>
            {line.name}
          </option>
        ))
      )}
    </select>
  );
};

export default LineSelector;
