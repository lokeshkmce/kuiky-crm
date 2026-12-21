import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowRight, Shield, Store } from 'lucide-react';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useCrmStore } from '../context/CrmStoreContext';
import { loginApi } from '../services/kuikyApi';
import { extractApiError } from '../services/crmClient';
import kuikyLogoDark from '../assets/kuiky-logo-dark.png';
import kuikyLogoLight from '../assets/kuiky-logo.png';

export default function CrmLoginPage() {
  const { login } = useCrmAuth();
  const { data, refreshLiveData } = useCrmStore();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your Kuiky username/email/phone and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await loginApi(username, password);
      if (!res.accessToken) {
        setError('Login succeeded but server did not return a JWT access token.');
        setLoading(false);
        return;
      }
      login(res.user, res.accessToken, res.refreshToken);
      refreshLiveData();
      navigate('/crm/dashboard', { replace: true });
    } catch (err) {
      setError(`Backend login failed: ${extractApiError(err, 'Invalid credentials')}`);
    } finally {
      setLoading(false);
    }
  };

  const enterPreview = () => {
    const fallback = data.staffUsers[0] || {
      id: 1,
      username: 'admin.kuiky',
      full_name: 'Arjun Menon',
      email: 'arjun@kuiky.in',
      role_code: 'super_admin',
    };
    login(fallback);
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
            Sign in with your live <strong style={{ color: '#fff' }}>/kukiy/m/auth/login/</strong> account to obtain a
            real Bearer JWT for protected API reads and writes.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 12.5, color: '#94a3b8' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="#60a5fa" /> Live Django JWT Auth
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Lock size={15} color="#60a5fa" /> Super Admin Console
          </span>
        </div>
      </div>

      <div className="crm-login-panel">
        <div className="crm-login-card">
          <img src={kuikyLogoLight} alt="Kuiky" style={{ height: 40, width: 'auto', marginBottom: 18, display: 'block' }} />
          <h2 style={{ margin: '0 0 22px', fontSize: 25, color: '#0f172a' }}>Super Admin Sign In</h2>

          <form onSubmit={handleSubmit}>
            <div className="crm-field">
              <label>Username, Email, or Mobile Number</label>
              <input
                className="crm-input"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError('');
                }}
                placeholder="e.g., seller1@gmail.com or 10-digit phone"
                autoComplete="username"
              />
            </div>
            <div className="crm-field">
              <label>Password</label>
              <input
                className="crm-input"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                autoComplete="current-password"
              />
            </div>
            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', fontSize: 12.5, padding: '9px 11px', borderRadius: 8, marginBottom: 12 }}>
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="crm-btn crm-btn-primary crm-login-submit"
            >
              {loading ? 'Signing in…' : 'Sign in with Kuiky API'} <ArrowRight size={17} />
            </button>
          </form>

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Link to="/admin/login" className="crm-btn crm-btn-secondary crm-btn-sm">
                <Shield size={13} color="#2563eb" /> Admin Login
              </Link>
              <Link to="/seller/login" className="crm-btn crm-btn-secondary crm-btn-sm">
                <Store size={13} color="#059669" /> Seller Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
