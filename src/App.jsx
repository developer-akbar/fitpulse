import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { initDB } from './db/database';
import BottomNav from './components/nav/BottomNav';
import Dashboard from './pages/Dashboard';
import Activity from './pages/Activity';
import Nutrition from './pages/Nutrition';
import Sleep from './pages/Sleep';
import Vitals from './pages/Vitals';
import More from './pages/More';
import SplashScreen from './components/ui/SplashScreen';

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    initDB()
      .then(() => setReady(true))
      .catch(err => { console.error(err); setReady(true); }); // fail gracefully
  }, []);

  if (!ready) return <SplashScreen />;

  return (
    <BrowserRouter>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-void)' }}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/nutrition" element={<Nutrition />} />
          <Route path="/sleep" element={<Sleep />} />
          <Route path="/vitals" element={<Vitals />} />
          <Route path="/more" element={<More />} />
        </Routes>
        <BottomNav />
      </div>
    </BrowserRouter>
  );
}
