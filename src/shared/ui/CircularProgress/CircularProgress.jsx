import React from 'react';
import './CircularProgress.css';

const CircularProgress = ({ percentage, color = '#008040' }) => {
  const size = 64;
  const center = size / 2;
  const strokeWidth = 4;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;

  const validPct = isNaN(percentage) || percentage === null ? 0 : Math.min(percentage, 100);
  const strokeDashoffset = circumference - (validPct / 100) * circumference;

  return (
    <div className="circular-progress-wrapper">
      <svg className="circular-progress-svg" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />

        {validPct > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            style={{ transition: 'stroke-dashoffset 0.6s ease-in-out' }}
          />
        )}
      </svg>

      <span className="circular-progress-text">
        {percentage === null || isNaN(percentage) ? '-' : `${percentage.toFixed(1)}%`}
      </span>
    </div>
  );
};

export default CircularProgress;
