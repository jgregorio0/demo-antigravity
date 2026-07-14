import React, { useState } from 'react';
import { Store, UserCircle2 } from 'lucide-react';
import Storefront from './components/Storefront.jsx';
import CustomerWidget from './components/CustomerWidget.jsx';
import AgentDashboard from './components/AgentDashboard.jsx';

export default function App() {
  const [activeView, setActiveView] = useState('customer'); // 'customer' or 'agent'
  const [currentPage, setCurrentPage] = useState('Boutique Storefront');

  const handlePageView = (page) => {
    setCurrentPage(page);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* View Switcher Top Header */}
      <header className="app-header">
        <div className="brand">
          <div className="brand-logo">N</div>
          <span className="brand-name">Nexus Live Support</span>
        </div>
        
        <div className="view-selector">
          <button
            className={`view-btn ${activeView === 'customer' ? 'active' : ''}`}
            onClick={() => setActiveView('customer')}
          >
            <Store size={16} />
            Customer Storefront
          </button>
          <button
            className={`view-btn ${activeView === 'agent' ? 'active' : ''}`}
            onClick={() => setActiveView('agent')}
          >
            <UserCircle2 size={16} />
            Agent Dashboard
          </button>
        </div>
        
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
          v1.0.0 (Local Preview)
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="workspace-container">
        {activeView === 'customer' ? (
          <>
            <Storefront onPageView={handlePageView} />
            <CustomerWidget currentPage={currentPage} />
          </>
        ) : (
          <AgentDashboard />
        )}
      </main>
    </div>
  );
}
