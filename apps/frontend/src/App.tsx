import { Center, Spinner } from '@chakra-ui/react';
import { Routes, Route } from 'react-router-dom';

import { AdminRoute } from './components/AdminRoute';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StaffRoute } from './components/StaffRoute';
import { useSite } from './contexts/SiteContext';
import { AdminPage } from './pages/AdminPage';
import { CharactersPage } from './pages/CharactersPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscordCallbackPage } from './pages/DiscordCallbackPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StaffPage } from './pages/StaffPage';
import { TicketsPage } from './pages/TicketsPage';
import { VipPage } from './pages/VipPage';
import { WhitelistPage } from './pages/WhitelistPage';

export default function App() {
  const { isLoading } = useSite();

  if (isLoading) {
    return (
      <Center minH="80vh">
        <Spinner size="lg" />
      </Center>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/discord/callback" element={<DiscordCallbackPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/whitelist"
        element={
          <ProtectedRoute>
            <WhitelistPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/vip"
        element={
          <ProtectedRoute>
            <VipPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/tickets"
        element={
          <ProtectedRoute>
            <TicketsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/characters"
        element={
          <ProtectedRoute>
            <CharactersPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff"
        element={
          <StaffRoute>
            <StaffPage />
          </StaffRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminPage />
          </AdminRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
