import React from 'react';
import { MultiSelectDropdown } from '@shared/ui';
import { REPORT_SHIFT_OPTIONS } from '../adapters/reportAdapter';

const ReportFiltersBar = ({
  selectedShift,
  onShiftChange,
  shiftOptions = REPORT_SHIFT_OPTIONS,
  lineOptions,
  selectedLines,
  onToggleLineSelect
}) => {
  return (
    <div className="report-filters-bar">
      <div className="filter-group">
        <label>Turno</label>
        <select
          className="filter-select"
          value={selectedShift}
          onChange={(e) => onShiftChange(e.target.value)}
        >
          {shiftOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <MultiSelectDropdown
        label="Línea de producción"
        options={lineOptions}
        selectedValues={selectedLines}
        onToggleOption={onToggleLineSelect}
        allSelectedLabel="Todas las líneas"
      />
    </div>
  );
};

export default ReportFiltersBar;
