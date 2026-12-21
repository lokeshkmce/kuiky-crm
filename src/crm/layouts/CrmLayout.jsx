import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import CrmSidebar from './CrmSidebar';
import CrmTopbar from './CrmTopbar';

export default function CrmLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="crm-shell">
      <CrmSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className={`crm-main ${collapsed ? 'collapsed' : ''}`}>
        <CrmTopbar onOpenMobile={() => setMobileOpen(true)} />
        <main className="crm-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
