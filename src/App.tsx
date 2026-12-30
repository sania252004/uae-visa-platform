import React from 'react';
import { useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AIAssistantDrawer } from './components/AIAssistantDrawer';
import { NotificationDrawer } from './components/NotificationDrawer';
import { SecurityPolicyModal } from './components/SecurityPolicyModal';
import { PhotoGuideModal } from './components/PhotoGuideModal';
import { HomePage } from './pages/HomePage';
import { ApplyPage } from './pages/ApplyPage';
import { FlightsPage } from './pages/FlightsPage';
import { TrackPage } from './pages/TrackPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import { AdminPanelPage } from './pages/AdminPanelPage';

const App: React.FC = () => {
  const { page } = useStore();

  return (
    <div className="flex min-h-screen flex-col bg-sand-50 text-navy-900">
      <Navbar />
      <main className="flex-1">
        {page === 'home' && <HomePage />}
        {page === 'apply' && <ApplyPage />}
        {page === 'flights' && <FlightsPage />}
        {page === 'track' && <TrackPage />}
        {page === 'staff' && <StaffDashboardPage />}
        {page === 'admin' && <AdminPanelPage />}
      </main>
      <Footer />

      {/* Global Overlays */}
      <AIAssistantDrawer />
      <NotificationDrawer />
      <SecurityPolicyModal />
      <PhotoGuideModal />
    </div>
  );
};

export default App;
