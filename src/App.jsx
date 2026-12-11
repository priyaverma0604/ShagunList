import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import HowItWorksPage from './pages/HowItWorksPage.jsx';
import RegistryGuestPage from './pages/RegistryGuestPage.jsx';
import RegistryManagePage from './pages/RegistryManagePage.jsx';
import InstallAppBanner from './components/InstallAppBanner.jsx';
import { initNativeChrome } from './lib/native.js';

export default function App() {
  useEffect(() => {
    initNativeChrome();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/r/:slug" element={<RegistryGuestPage />} />
        <Route path="/r/:slug/manage" element={<RegistryManagePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <InstallAppBanner />
    </BrowserRouter>
  );
}
