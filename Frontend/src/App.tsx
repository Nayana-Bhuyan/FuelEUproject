import { useState } from 'react';

// Import the 4 files you created
import RouteManagementDashboard from './components/RoutesTab';
import FuelEUComplianceDashboard from './components/CompareTab';
import BankingDashboard from './components/BankingTab';
import PoolingPage from './components/PoolingTab';

function App() {
  // This state remembers which tab is currently active
  const [activeTab, setActiveTab] = useState('Routes');

  // This function decides which component to show based on the activeTab
  const renderContent = () => {
    switch (activeTab) {
      case 'Routes':
        return <RouteManagementDashboard />;
      case 'Compare':
        return <FuelEUComplianceDashboard />;
      case 'Banking':
        return <BankingDashboard />;
      case 'Pooling':
        return <PoolingPage />;
      default:
        return <RouteManagementDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* GLOBAL NAVIGATION BAR */}
      <nav className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold">FE</div>
             <h1 className="text-xl font-bold">FuelEU Master Dashboard</h1>
          </div>
          
          <div className="flex space-x-2 bg-slate-800 p-1 rounded-lg">
            {['Routes', 'Compare', 'Banking', 'Pooling'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* RENDER THE ACTIVE TAB */}
      <div className="w-full">
        {renderContent()}
      </div>
    </div>
  );
}

export default App;