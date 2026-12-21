import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send, Lock, Clock } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

export function TicketsListPage() {
  const { data } = useCrmStore();
  const { can } = useCrmAuth();
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  if (!can('support.view')) return <AccessDeniedCard moduleName="Support Helpdesk" />;

  const rows = data.tickets.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Support Helpdesk</h1>
          <p className="crm-page-subtitle">Dispute resolution, SLA tracking, customer replies, and internal staff notes.</p>
        </div>
      </div>

      <div className="crm-card">
        <div className="crm-filter-bar">
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting">Waiting</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select className="crm-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'ticket_number', label: 'Ticket #', render: (t) => <Link to={`/crm/support/${t.id}`} className="crm-link crm-num">{t.ticket_number}</Link> },
            { key: 'subject', label: 'Subject', render: (t) => <div><strong>{t.subject}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{t.category} · {t.requester_type}</div></div> },
            { key: 'order_id', label: 'Order', render: (t) => t.order_id ? <Link to={`/crm/orders/${t.order_id}`} className="crm-link crm-num">{t.order_id}</Link> : '—' },
            { key: 'priority', label: 'Priority', render: (t) => <StatusBadge status={t.priority} /> },
            { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
            { key: 'assigned_to', label: 'Assignee' },
            { key: 'sla_due_at', label: 'SLA Due', render: (t) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}><Clock size={12} color="#d97706" /> {formatDateTime(t.sla_due_at)}</span> },
          ]}
        />
      </div>
    </div>
  );
}

export function TicketDetailPage() {
  const { id } = useParams();
  const { data, updateTicket, addTicketMessage } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  if (!can('support.view')) return <AccessDeniedCard moduleName="Ticket Detail" />;
  const ticket = data.tickets.find((t) => String(t.id) === String(id));
  if (!ticket) return <div className="crm-card"><div className="crm-empty">Ticket not found. <Link to="/crm/support" className="crm-link">Back</Link></div></div>;

  const canWrite = can('support.write');

  const send = () => {
    if (!body.trim()) return;
    addTicketMessage(ticket.id, body.trim(), isInternal);
    setBody('');
    showToast(isInternal ? 'Internal staff note saved.' : 'Reply sent to requester.', 'success');
  };

  return (
    <div>
      <div className="crm-breadcrumb"><Link to="/crm/support">Support</Link> / <span>{ticket.ticket_number}</span></div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">{ticket.ticket_number} <StatusBadge status={ticket.status} /> <StatusBadge status={ticket.priority} /></h1>
          <p className="crm-page-subtitle">{ticket.subject}</p>
        </div>
        <Link to="/crm/support" className="crm-btn crm-btn-secondary"><ArrowLeft size={15} /> Back</Link>
      </div>

      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Conversation Thread</h2></div>
          <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ticket.messages.map((m) => (
              <div
                key={m.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: m.is_internal_note ? '1px solid #fcd34d' : '1px solid #e2e8f0',
                  background: m.is_internal_note ? '#fefce8' : m.sender_type === 'staff' ? '#f8fafc' : '#ffffff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, fontSize: 12 }}>
                  <span style={{ fontWeight: 700, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {m.sender_name}
                    {m.is_internal_note && <span className="crm-badge crm-badge-gold"><Lock size={10} /> Internal Note</span>}
                  </span>
                  <span style={{ color: '#94a3b8' }}>{formatDateTime(m.created_at)}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.5 }}>{m.body}</p>
              </div>
            ))}

            {canWrite && (
              <div style={{ marginTop: 10, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
                <textarea
                  className="crm-textarea"
                  placeholder={isInternal ? 'Write a private staff-only note…' : 'Write a reply to the requester…'}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, cursor: 'pointer' }}>
                    <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                    Mark as internal note (hidden from customer)
                  </label>
                  <button className={`crm-btn ${isInternal ? 'crm-btn-gold' : 'crm-btn-primary'}`} onClick={send} disabled={!body.trim()}>
                    <Send size={14} /> {isInternal ? 'Add Note' : 'Send Reply'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Ticket Metadata</h2></div>
          <div className="crm-card-body">
            <div className="crm-field">
              <label>Status</label>
              <select
                className="crm-select"
                disabled={!canWrite}
                value={ticket.status}
                onChange={(e) => { updateTicket(ticket.id, { status: e.target.value }); showToast('Status updated.', 'success'); }}
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="crm-field">
              <label>Priority</label>
              <select
                className="crm-select"
                disabled={!canWrite}
                value={ticket.priority}
                onChange={(e) => { updateTicket(ticket.id, { priority: e.target.value }); showToast('Priority updated.', 'success'); }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="crm-kv" style={{ marginTop: 12 }}>
              <span className="crm-kv-label">Category</span><span className="crm-kv-val">{ticket.category}</span>
              <span className="crm-kv-label">Assignee</span><span className="crm-kv-val">{ticket.assigned_to}</span>
              <span className="crm-kv-label">Linked Order</span>
              <span className="crm-kv-val">{ticket.order_id ? <Link to={`/crm/orders/${ticket.order_id}`} className="crm-link">{ticket.order_id}</Link> : '—'}</span>
              <span className="crm-kv-label">SLA Due</span><span className="crm-kv-val">{formatDateTime(ticket.sla_due_at)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
