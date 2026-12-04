import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CircularProgress } from '@shared/ui';
import fabricaImg from '@assets/fabrica_nidec.png';
import sakamotoFeliImg from '@assets/reynosa/sakamoto feli.png';
import placeholderImg from '@assets/placeholder.png';
import './PlantSummarySidebar.css';

const LINES_PER_PAGE = 4;

const PlantSummarySidebar = ({
  linesData = [],
  currentIndex = 0,
  onSelectLine,
  totalPlanta = 0,
  metaPlanta = 0,
  getTargetMeta,
  getStatusColor
}) => {
  const totalPages = Math.max(1, Math.ceil(linesData.length / LINES_PER_PAGE));
  const currentPage = Math.min(
    Math.floor(Math.max(0, currentIndex) / LINES_PER_PAGE),
    totalPages - 1
  );
  const startIndex = currentPage * LINES_PER_PAGE;
  const visibleLines = linesData.slice(startIndex, startIndex + LINES_PER_PAGE);

  const handleGoToPage = (nextPage) => {
    const clampedPage = Math.min(Math.max(nextPage, 0), totalPages - 1);
    if (onSelectLine) {
      onSelectLine(clampedPage * LINES_PER_PAGE);
    }
  };

  return (
    <aside className="sidebar-summary">
      <img src={sakamotoFeliImg} alt="Sakamoto Feli" className="zero-character" />

      <div className="sidebar-header-title">
        <h3 className="sidebar-title">RESUMEN GENERAL</h3>
        <div className="sidebar-title-underline"></div>
      </div>

      <div className="summary-list">
        <div className="summary-item total-planta-item">
          <div className="summary-item-left">
            <div className="line-icon-circle black-circle">
              <img src={fabricaImg} alt="Planta" className="sidebar-factory-icon" />
            </div>
            <div className="line-info">
              <div className="line-name">TOTAL PLANTA</div>
              <div className="line-val-group">
                <span className="line-val green-text">{totalPlanta}</span>
                <span className="line-meta"> / {metaPlanta}</span>
              </div>
            </div>
          </div>

          <CircularProgress
            percentage={
              metaPlanta > 0
                ? Math.min(100, (totalPlanta / metaPlanta) * 100)
                : 0
            }
            color="#008040"
          />
        </div>

        {visibleLines.map((item, localIdx) => {
          const globalIdx = startIndex + localIdx;
          const targetItemMeta = getTargetMeta(item);
          const rawPct = targetItemMeta > 0 ? (item.total / targetItemMeta) * 100 : item.eficiencia;
          const pct = Math.min(100, Number(rawPct) || 0);
          const isSelected = globalIdx === currentIndex;
          const statusColor = getStatusColor(item.total, targetItemMeta);
          const colorHex =
            statusColor === 'status-green'
              ? '#008040'
              : statusColor === 'status-yellow'
                ? '#d97706'
                : '#dc2626';

          return (
            <div
              key={item.id}
              className={`summary-item ${isSelected ? 'active-green-row' : ''}`}
              onClick={() => onSelectLine(globalIdx)}
            >
              <div className="summary-item-left">
                <div className="line-icon-circle green-icon-circle">
                  <img
                    src={item.iconImg || placeholderImg}
                    alt={item.title}
                    className="sidebar-product-icon"
                  />
                </div>
                <div className="line-info">
                  <div className="line-name">{item.title}</div>
                  <div className="line-val-group">
                    <span className="line-val green-text">{item.total}</span>
                    <span className="line-meta"> / {targetItemMeta}</span>
                  </div>
                </div>
              </div>

              <CircularProgress percentage={pct} color={colorHex} />
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="sidebar-pagination" aria-label="Paginación de líneas">
          <button
            type="button"
            className="sidebar-page-btn"
            onClick={() => handleGoToPage(currentPage - 1)}
            disabled={currentPage === 0}
            aria-label="Página anterior"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="sidebar-page-indicators">
            {Array.from({ length: totalPages }, (_, pageIdx) => (
              <button
                key={pageIdx}
                type="button"
                className={`sidebar-page-dot ${pageIdx === currentPage ? 'active' : ''}`}
                onClick={() => handleGoToPage(pageIdx)}
                aria-label={`Ir a página ${pageIdx + 1}`}
                aria-current={pageIdx === currentPage ? 'page' : undefined}
              />
            ))}
            <span className="sidebar-page-counter">
              {currentPage + 1} / {totalPages}
            </span>
          </div>

          <button
            type="button"
            className="sidebar-page-btn"
            onClick={() => handleGoToPage(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            aria-label="Página siguiente"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </aside>
  );
};

export default PlantSummarySidebar;
