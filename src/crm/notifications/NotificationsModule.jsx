import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Save } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

function NotifTabs({ active }) {
  return (
    <div className="crm-tabs">
      <Link to="/crm/notifications" className={`crm-tab ${active === 'inbox' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Alert Inbox</Link>
      <Link to="/crm/notifications/templates" className={`crm-tab ${active === 'templates' ? 'active' : ''}`} style={{ textDecoration: 'none' }}>Templates</Link>
    </div>
  );
}

export function NotificationsPage() {
  const { data, markNotificationRead, markAllNotificationsRead } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();

  if (!can('notifications.view')) return <AccessDeniedCard moduleName="Notifications" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Notifications</h1>
          <p className="crm-page-subtitle">Real-time operational alerts for approvals, low stock, refunds, and SLA escalations.</p>
        </div>
        <button className="crm-btn crm-btn-secondary" onClick={() => { markAllNotificationsRead(); showToast('All alerts marked read.', 'success'); }}>
          <CheckCheck size={15} /> Mark All Read
        </button>
      </div>
      <NotifTabs active="inbox" />
      <div className="crm-card">
        {data.notifications.map((n) => (
          <div
            key={n.id}
            style={{
              padding: '15px 20px',
              borderBottom: '1px solid #f1f5f9',
              background: n.is_read ? '#fff' : '#fefce8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {!n.is_read && <span style={{ width: 8, height: 8, borderRadius: 99, background: '#f59e0b' }} />}
                <strong style={{ fontSize: 14 }}>{n.title}</strong>
                <StatusBadge status={n.channel} dot={false} />
              </div>
              <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>{n.body}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{formatDateTime(n.created_at)}</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {n.link && <Link to={n.link} className="crm-btn crm-btn-secondary crm-btn-sm">Open</Link>}
              {!n.is_read && (
                <button className="crm-btn crm-btn-ghost crm-btn-sm" onClick={() => markNotificationRead(n.id)}>
                  Mark read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TemplatesPage() {
  const { data, saveTemplate } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(null);

  if (!can('notifications.view')) return <AccessDeniedCard moduleName="Notification Templates" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Notification Templates</h1>
          <p className="crm-page-subtitle">Configure SMS, Email, WhatsApp, and in-app event message templates.</p>
        </div>
      </div>
      <NotifTabs active="templates" />
      <div className="crm-grid-2">
        {data.notificationTemplates.map((t) => (
          <div className="crm-card" key={t.id}>
            <div className="crm-card-header">
              <div>
                <code style={{ fontWeight: 700, fontSize: 12.5 }}>{t.event_key}</code>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{t.subject}</div>
              </div>
              <StatusBadge status={t.channel} dot={false} />
            </div>
            <div className="crm-card-body">
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8 }}>{t.body_template}</p>
              <PermissionGate allow="notifications.write">
                <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => setEditing({ ...t })}>Edit Template</button>
              </PermissionGate>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit ${editing?.event_key}`}
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="crm-btn crm-btn-primary" onClick={() => { saveTemplate(editing); setEditing(null); showToast('Template saved.', 'success'); }}>
              <Save size={14} /> Save
            </button>
          </>
        }
      >
        {editing && (
          <>
            <div className="crm-field"><label>Subject</label><input className="crm-input" value={editing.subject} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} /></div>
            <div className="crm-field"><label>Body Template</label><textarea className="crm-textarea" value={editing.body_template} onChange={(e) => setEditing({ ...editing, body_template: e.target.value })} /></div>
          </>
        )}
      </Modal>
    </div>
  );
}
