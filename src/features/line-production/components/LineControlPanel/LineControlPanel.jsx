import React from 'react';
import LineSelector from '@shared/components/LineSelector/LineSelector';
import './LineControlPanel.css';

const LineControlPanel = ({
  selectedShift,
  onShiftChange,
  supervisor,
  onSupervisorChange,
  supervisors = [],
  lider,
  onLiderChange,
  leaders = [],
  currentLineId
}) => {
  return (
    <section className="line-control-panel">
      <div className="control-field">
        <label className="control-label">Línea:</label>
        <LineSelector currentLineId={currentLineId} />
      </div>

      <div className="control-field">
        <label className="control-label">Turno:</label>
        <select
          value={selectedShift}
          onChange={(e) => onShiftChange(e.target.value)}
        >
          <option value="0" disabled>
            --Selecciona--
          </option>
          <option value="1">1 (D)</option>
          <option value="2">2 (E)</option>
          <option value="3">3 (F)</option>
        </select>
      </div>

      <div className="control-field">
        <label className="control-label">Supervisor:</label>
        <select
          value={supervisor}
          onChange={(e) => onSupervisorChange(e.target.value)}
        >
          <option value="0" disabled>
            --Selecciona--
          </option>
          {supervisors.length > 0 ?
            (
              supervisors.map((s) => {
                const id = typeof s === 'object' ? s.id : s;
                const name = typeof s === 'object' ? s.name : s;
                return (
                  <option key={id} value={id}>
                    {name}
                  </option>
                );
              })
            ) : (
              <option value="Por definir">Por definir</option>
            )}
        </select>
      </div>

      <div className="control-field">
        <label className="control-label">Team Leader:</label>
        <select value={lider} onChange={(e) => onLiderChange(e.target.value)}>
          <option value="0" disabled>
            --Selecciona--
          </option>
          {leaders.length > 0 ?
            (
              leaders.map((l) => {
                const id = typeof l === 'object' ? l.id : l;
                const name = typeof l === 'object' ? l.name : l;
                return (
                  <option key={id} value={id}>
                    {name}
                  </option>
                );
              })
            ) : (
              <option value="Por definir">Por definir</option>
            )}
        </select>
      </div>
    </section>
  );
};

export default LineControlPanel;
