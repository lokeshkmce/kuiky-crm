import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import kuikyLogoDark from '../../crm/assets/kuiky-logo-dark.png';
import kuikyLogoLight from '../../crm/assets/kuiky-logo.png';

export default function PortalLogin({
  title,
  subtitle,
  heroTitle,
  heroDescription,
  demoEmail,
  onSubmit,
  redirectTo,
  otherPortalLabel,
  otherPortalTo,
}) {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Enter your mobile number / email and password.');
      return;
    }
    setLoading(true);
    setError('');
    const res = await onSubmit(identifier.trim(), password, false);
    setLoading(false);
    if (res?.ok) {
      navigate(redirectTo, { replace: true });
    } else {
      setError(res?.error || 'Invalid mobile / email or password.');
    }
  };

  const handlePreview = async () => {
    const res = await onSubmit(demoEmail, '', true);
    if (res?.ok) navigate(redirectTo, { replace: true });
  };

  return (
    <div className="crm-login-screen">
      <div className="crm-login-hero">
        <div>
          <img src={kuikyLogoDark} alt="Kuiky" style={{ height: 48, width: 'auto', objectFit: 'contain' }} />
        </div>
        <div style={{ maxWidth: 460 }}>
          <h1 style={{ fontSize: 38, lineHeight: 1.12, margin: '0 0 14px', letterSpacing: '-0.03em' }}>
            {heroTitle}
          </h1>
          <p style={{ fontSize: 15, color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>{heroDescription}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12.5, color: '#94a3b8' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="#60a5fa" /> Live Auth · /kukiy/m/auth/login/
          </span>
        </div>
      </div>

      <div className="crm-login-panel">
        <div className="crm-login-card">
          <img src={kuikyLogoLight} alt="Kuiky" style={{ height: 38, width: 'auto', marginBottom: 16, display: 'block' }} />
          <h2 style={{ margin: '0 0 6px', fontSize: 25, color: '#0f172a' }}>{title}</h2>
          <p style={{ margin: '0 0 22px', fontSize: 14.5, color: '#64748b' }}>{subtitle}</p>

          <form onSubmit={handleSubmit}>
            <div className="crm-field">
              <label>Mobile Number or Email</label>
              <input
                className="crm-input"
                type="text"
                value={identifier}
                onChange={(e) => { setIdentifier(e.target.value); setError(''); }}
                placeholder="e.g., seller1@gmail.com or 1234567890"
                autoComplete="username"
                required
              />
            </div>
            <div className="crm-field">
              <label>Password</label>
              <input
                className="crm-input"
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                autoComplete="current-password"
                required
              />
            </div>
            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', fontSize: 12.5, padding: '8px 10px', borderRadius: 8, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} className="crm-btn crm-btn-primary crm-login-submit">
              {loading ? 'Signing in…' : 'Sign In'} <ArrowRight size={17} />
            </button>
          </form>

          {otherPortalTo && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #e2e8f0', textAlign: 'center', fontSize: 13, color: '#64748b' }}>
              <Link to={otherPortalTo} className="crm-link">{otherPortalLabel}</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
