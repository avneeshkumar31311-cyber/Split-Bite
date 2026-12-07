import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { BillBreakdownPage } from './pages/BillBreakdownPage';
import { CheckoutPreviewPage } from './pages/CheckoutPreviewPage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { GuestEntryPage } from './pages/GuestEntryPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { LandingPage } from './pages/LandingPage';
import { LiveRoomPage } from './pages/LiveRoomPage';
import { LoginPage } from './pages/LoginPage';
import { MenuBrowserPage } from './pages/MenuBrowserPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderDetailsPage } from './pages/OrderDetailsPage';
import { OrderHistoryPage } from './pages/OrderHistoryPage';
import { RegisterPage } from './pages/RegisterPage';
import { RestaurantDetailsPage } from './pages/RestaurantDetailsPage';
import { RestaurantDiscoveryPage } from './pages/RestaurantDiscoveryPage';
import { SettingsPage } from './pages/SettingsPage';
import { SettlementDashboardPage } from './pages/SettlementDashboardPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { useAuthStore } from './store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) {
    return <Navigate to="/guest" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<AppLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/guest" element={<GuestEntryPage />} />
            <Route path="/join" element={<JoinRoomPage />} />
            <Route path="/join/:code" element={<JoinRoomPage />} />
            <Route path="/restaurants" element={<RestaurantDiscoveryPage />} />
            <Route path="/restaurants/:id" element={<RestaurantDetailsPage />} />
            <Route path="/restaurants/:id/menu" element={<MenuBrowserPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <HomeDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rooms/create"
              element={
                <ProtectedRoute>
                  <CreateRoomPage />
                </ProtectedRoute>
              }
            />
            <Route path="/rooms/:code" element={<LiveRoomPage />} />
            <Route
              path="/rooms/:code/bill"
              element={
                <ProtectedRoute>
                  <BillBreakdownPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rooms/:code/checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPreviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rooms/:code/settlements"
              element={
                <ProtectedRoute>
                  <SettlementDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <OrderHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history/:code"
              element={
                <ProtectedRoute>
                  <OrderDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfilePage />
                </ProtectedRoute>
              }
            />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
