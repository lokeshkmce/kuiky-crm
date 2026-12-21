import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowRight } from 'lucide-react';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useCrmStore } from '../context/CrmStoreContext';
import kuikyLogoDark from '../assets/kuiky-logo-dark.png';
import kuikyLogoLight from '../assets/kuiky-logo.png';

export default function CrmLoginPage() {
  const { login } = useCrmAuth();
  const { data } = useCrmStore();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin.kuiky');
  const [password, setPassword] = useState('demo-staff-password');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const staff = data.staffUsers.find(
      (s) =>
        (s.username === username.trim() || s.email === username.trim()) &&
        s.is_active &&
        s.role_code === 'super_admin'
    );
    if (!staff) {
      setError('Invalid Super Admin username or deactivated account.');
      return;
    }
    login(staff);
    navigate('/crm/dashboard', { replace: true });
  };

  return (
    <div className="crm-login-screen">
      <div className="crm-login-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src={kuikyLogoDark} alt="Kuiky" style={{ height: 48, width: 'auto', objectFit: 'contain' }} />
        </div>

        <div style={{ maxWidth: 460 }}>
          <h1 style={{ fontSize: 38, lineHeight: 1.12, margin: '0 0 16px', letterSpacing: '-0.03em' }}>
            One unified console for retail, food, finance, and operations.
          </h1>
          <p style={{ fontSize: 15, color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
            Isolated staff authentication, 7-role RBAC enforcement, immutable audit logging, and real-time
            order, payout, and catalog workflows designed for <strong style={{ color: '#fff' }}>/kukiy/crm/</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 12.5, color: '#94a3b8' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="#60a5fa" /> Isolated Staff Auth Realm
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Lock size={15} color="#60a5fa" /> Customer OTP Tokens Rejected
          </span>
        </div>
      </div>

      <div className="crm-login-panel">
        <div className="crm-login-card">
          <img src={kuikyLogoLight} alt="Kuiky" style={{ height: 40, width: 'auto', marginBottom: 18, display: 'block' }} />
          <h2 style={{ margin: '0 0 4px', fontSize: 22, color: '#0f172a' }}>Super Admin Sign In</h2>
          <p style={{ margin: '0 0 22px', fontSize: 13.5, color: '#64748b' }}>
            Static preview mode — use any staff username below or click a role card.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="crm-field">
              <label>Staff Username or Email</label>
              <input
                className="crm-input"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError('');
                }}
                placeholder="admin.kuiky"
              />
            </div>
            <div className="crm-field">
              <label>Password</label>
              <input
                className="crm-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', fontSize: 12.5, padding: '8px 10px', borderRadius: 8, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <button type="submit" className="crm-btn crm-btn-primary" style={{ width: '100%', height: 42 }}>
              Sign in as Super Admin <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
