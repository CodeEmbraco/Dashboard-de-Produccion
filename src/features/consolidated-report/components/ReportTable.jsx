import React from 'react';

const TOTAL_COLUMNS = 10;

const ReportTable = ({
  filteredData = [],
  totals,
  loading = false,
  exportingLineId = null,
  onExportLine
}) => {
  const isEmpty = !loading && filteredData.length === 0;

  return (
    <div className="report-table-wrapper">
      <table className="report-table">
        <thead>
          <tr className="main-header-row">
            <th rowSpan="2" className="col-name">Nombre de la línea de producción</th>
            <th rowSpan="2">Plan</th>
            <th rowSpan="2">Real</th>
            <th rowSpan="2">% Cumplimiento</th>
            <th rowSpan="2">Delta</th>
            <th rowSpan="2">UPH</th>
            <th colSpan="3" className="col-group-header">PÉRDIDAS (min)</th>
            <th rowSpan="2">Detalle</th>
          </tr>
          <tr className="sub-header-row">
            <th>Calculadas</th>
            <th>Justificadas</th>
            <th>No Justificadas</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={TOTAL_COLUMNS} className="report-state-cell">
                Cargando información del reporte...
              </td>
            </tr>
          ) : isEmpty ? (
            <tr>
              <td colSpan={TOTAL_COLUMNS} className="report-state-cell">
                No hay información disponible para los filtros seleccionados.
              </td>
            </tr>
          ) : (
            filteredData.map((row) => {
              const isExportingRow = exportingLineId === row.id;

              return (
                <tr key={row.id}>
                  <td className="col-name-cell">
                    <span className="line-text-name">{row.name}</span>
                  </td>
                  <td className="bold-num">{row.plan}</td>
                  <td className="bold-num">{row.real}</td>
                  <td>
                    <div className="pct-progress-cell">
                      <span>{row.pct}%</span>
                      <div className="mini-bar-bg">
                        <div
                          className="mini-bar-fill bg-green"
                          style={{ width: `${Math.min(Math.max(row.pct, 0), 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                  <td className={row.delta < 0 ? 'text-red' : 'text-green'}>
                    {row.delta > 0 ? `+${row.delta}` : row.delta}
                  </td>
                  <td>{row.uph}</td>
                  <td>{row.perdidaCalculada}</td>
                  <td>{row.perdidaJustificada}</td>
                  <td>{row.perdidaNoJustificada}</td>
                  <td>
                    <button
                      type="button"
                      className="export-line-btn"
                      onClick={() => onExportLine?.(row)}
                      disabled={isExportingRow}
                      title={`Exportar desglose de ${row.name} a Excel`}
                    >
                      {isExportingRow ? 'Exportando...' : '📊 Excel'}
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        {!loading && filteredData.length > 0 && (
          <tfoot>
            <tr className="total-row">
              <td className="col-name-cell">TOTAL</td>
              <td>{totals.totalPlan}</td>
              <td>{totals.totalReal}</td>
              <td>
                <div className="pct-progress-cell">
                  <span>{totals.totalPct}%</span>
                  <div className="mini-bar-bg">
                    <div
                      className="mini-bar-fill bg-green"
                      style={{ width: `${Math.min(Math.max(totals.totalPct, 0), 100)}%` }}
                    ></div>
                  </div>
                </div>
              </td>
              <td className={totals.totalDelta < 0 ? 'text-red' : 'text-green'}>
                {totals.totalDelta > 0 ? `+${totals.totalDelta}` : totals.totalDelta}
              </td>
              <td>{totals.avgUph}</td>
              <td>{totals.totalPerdidaCalculada}</td>
              <td>{totals.totalPerdidaJustificada}</td>
              <td>{totals.totalPerdidaNoJustificada}</td>
              <td></td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};

export default ReportTable;
