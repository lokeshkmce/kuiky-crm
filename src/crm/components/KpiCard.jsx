import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';

export default function KpiCard({
  label,
  hint,
  value,
  icon: Icon,
  iconBg = '#eff6ff',
  iconColor = '#1d4ed8',
  delta,
  deltaType = 'up',
  showTrendIcon = true,
  footer,
  actionLabel,
  accentColor,
  to,
}) {
  const content = (
    <>
      <div className="crm-kpi-top">
        <div style={{ minWidth: 0 }}>
          <span className="crm-kpi-label">{label}</span>
          {hint && <span className="crm-kpi-hint">{hint}</span>}
        </div>
        {Icon && (
          <span className="crm-kpi-icon" style={{ background: iconBg, color: iconColor }}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="crm-kpi-value crm-num">{value}</div>
      <div className="crm-kpi-meta">
        {delta ? (
          <span className={`crm-delta ${deltaType}`}>
            {showTrendIcon && deltaType === 'up' && <TrendingUp size={12} />}
            {showTrendIcon && deltaType === 'down' && <TrendingDown size={12} />}
            {delta}
          </span>
        ) : (
          <span className="crm-kpi-footer-text">{footer || '\u00A0'}</span>
        )}
        {to && (
          <span className="crm-kpi-action">
            {actionLabel || 'View'} <ArrowRight size={13} />
          </span>
        )}
      </div>
    </>
  );

  const style = accentColor ? { borderTop: `3px solid ${accentColor}` } : undefined;

  if (to) {
    return (
      <Link to={to} className="crm-kpi-card clickable" style={style}>
        {content}
      </Link>
    );
  }
  return (
    <div className="crm-kpi-card" style={style}>
      {content}
    </div>
  );
}

