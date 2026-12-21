import React, { useState, useRef, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, FileCode } from 'lucide-react';
import { exportToCSV, exportToExcel, exportToPDF } from '../services/exportService';
import { useToast } from '../context/ToastContext';

export default function ExportMenu({ filename = 'kuiky-export', title = 'Report', headers, rows }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { showToast } = useToast();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handle = (type) => {
    setOpen(false);
    if (!rows?.length) {
      showToast('No rows available to export.', 'danger');
      return;
    }
    if (type === 'csv') exportToCSV(filename, headers, rows);
    if (type === 'xlsx') exportToExcel(filename, title, headers, rows);
    if (type === 'pdf') exportToPDF(filename, title, headers, rows);
    showToast(`Exported ${rows.length} rows as ${type.toUpperCase()}.`, 'success');
  };

  return (
    <div className="crm-popover-wrap" ref={ref}>
      <button className="crm-btn crm-btn-secondary" onClick={() => setOpen((o) => !o)}>
        <Download size={15} /> Export
      </button>
      {open && (
        <div className="crm-popover" style={{ minWidth: 170 }}>
          <button className="crm-popover-item" onClick={() => handle('csv')}>
            <FileCode size={15} color="#475569" /> Export CSV
          </button>
          <button className="crm-popover-item" onClick={() => handle('xlsx')}>
            <FileSpreadsheet size={15} color="#059669" /> Export Excel (.xlsx)
          </button>
          <button className="crm-popover-item" onClick={() => handle('pdf')}>
            <FileText size={15} color="#dc2626" /> Export PDF
          </button>
        </div>
      )}
    </div>
  );
}
