import { useEffect, useState, useCallback } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';
import LoginPage from './features/auth/pages/loginPage';
import RegisterPage from './features/auth/pages/RegisterPage';
import VerifyEmailPage from './features/auth/pages/VerifyEmailPage';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from './features/auth/pages/ResetPasswordPage';
import { logoutUser } from './features/auth/api/auth.api';
import AppLayout from './layouts/AppLayout';
import ProfilePage from './features/user/pages/ProfilePage';
import EditProfilePage from './features/user/pages/EditProfilePage';
import type { AuthUser } from './features/auth/types/auth.types';
import { setAccessToken, restoreSession } from './api/http';
import { getMyProfile } from './features/user/api/profile.api';
import AdminLoginPage from './features/admin/auth/pages/AdminLoginPage';
import AdminUsersPage from './features/admin/users/pages/AdminUsersPage';
import AdminLayout from './features/admin/components/AdminLayout';
import {
  refreshAdminSession,
  logoutAdmin,
} from './features/admin/auth/api/admin-auth.api';
import { RealtimeProvider } from './context/RealtimeContext';
import HomePage from './features/rides/pages/HomePage';
import VehiclesPage from './features/vehicles/pages/VehiclesPage';
import AddVehiclePage from './features/vehicles/pages/AddVehiclePage';
import EditVehiclePage from './features/vehicles/pages/EditVehiclePage';
import VehicleDocumentsPage from './features/vehicles/pages/VehicleDocumentsPage';
import RideSearchPage from './features/rides/pages/RideSearchPage';
import CreateRidePage from './features/rides/pages/CreateRidePage';
import RideDetailsPage from './features/rides/pages/RideDetailsPage';
import MyRidesPage from './features/rides/pages/MyRidesPage';
import EditRidePage from './features/rides/pages/EditRidePage';
import BookingDetailsPage from './features/bookings/pages/BookingDetailsPage';
import RideRequestsPage from './features/rides/pages/RideRequestsPage';
import BookingSuccessPage from './features/bookings/pages/BookingSuccessPage';
import AdminRidesPage from './features/admin/rides/pages/AdminRidesPage';
import AdminBookingsPage from './features/admin/bookings/pages/AdminBookingPage';
import AdminVehiclesPage from './features/admin/vehicles/pages/AdminVehiclesPage';
import DriverRideDetailsPage from './features/rides/pages/DriverRideDetailsPage';
import RecurringRidesPage from './features/recurring-rides/pages/RecurringRidesPage';
import RecurringRideDetailsPage from './features/recurring-rides/pages/RecurringRideDetailsPage';
import AdminRecurringRidesPage from './features/admin/recurring-rides/pages/AdminRecurringRidesPage';
import MessagesPage from './features/chat/pages/MessagePage';
import NotificationsPage from './features/notifications/pages/NotificationsPage';
import AdminNotificationsPage from './features/admin/notifications/pages/AdminNotificationsPage';
import LiveTripTrackingPage from './features/rides/pages/LiveTripTrackingPage';
import ActiveTripPage from './features/rides/pages/ActiveTripPage';
import SafetyCenterPage from './features/safety/pages/SafetyCenterPage';
import AdminSafetyIncidentsPage from './features/admin/safety/pages/AdminSafetyIncidentsPage';
import PaymentHistoryPage from './features/payments/pages/PaymentHistoryPage';
import AdminPaymentsPage from './features/admin/payments/pages/AdminPaymentsPage';
import MyReviewsPage from './features/reviews/pages/MyReviewsPage';

function GoogleCallbackHandler({
  onLoginSuccess,
}: {
  onLoginSuccess: (token: string, user: AuthUser) => void;
}) {
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function completeGoogleLogin() {
      try {
        const token = await restoreSession();

        if (!token) {
          throw new Error('Unable to restore Google login session.');
        }

        const profile = await getMyProfile();

        if (!isMounted) return;

        const authenticatedUser: AuthUser = {
          id: profile.id,
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          role: profile.role,
        };

        onLoginSuccess(token, authenticatedUser);
        navigate('/home', { replace: true });
      } catch {
        if (isMounted) {
          navigate('/login?error=google-login-failed', {
            replace: true,
          });
        }
      }
    }

    void completeGoogleLogin();

    return () => {
      isMounted = false;
    };
  }, [navigate, onLoginSuccess]);

  return <div>Signing you in...</div>;
}

const FullScreenLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-sm text-gray-400">
    Restoring your session...
  </div>
);

function App() {
  const isInitialAdminPath = window.location.pathname.startsWith('/admin');

  // Regular user session
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(!isInitialAdminPath);

  // Separate admin session
  const [adminAccessToken, setAdminAccessToken] = useState<string | null>(null);

  const [isAdminInitializing, setIsAdminInitializing] =
    useState(isInitialAdminPath);

  useEffect(() => {
    function handleSessionExpired() {
      setAccessToken(null);
      setAccessTokenState((prev) => (prev !== null ? null : prev));
      setUser((prev) => (prev !== null ? null : prev));
    }

    window.addEventListener('ridezo:session-expired', handleSessionExpired);

    return () => {
      window.removeEventListener(
        'ridezo:session-expired',
        handleSessionExpired,
      );
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initializeActiveSession() {
      if (window.location.pathname.startsWith('/admin')) {
        try {
          const session = await refreshAdminSession();

          if (isMounted) {
            setAdminAccessToken(session.accessToken);
          }
        } catch {
          if (isMounted) {
            setAdminAccessToken(null);
          }
        } finally {
          if (isMounted) {
            setIsAdminInitializing(false);
            setIsInitializing(false);
          }
        }
      } else {
        try {
          const token = await restoreSession();

          if (!token) return;

          const profile = await getMyProfile();

          if (!isMounted) return;

          const authenticatedUser: AuthUser = {
            id: profile.id,
            firstName: profile.firstName,
            lastName: profile.lastName,
            email: profile.email,
            role: profile.role,
          };

          setAccessToken(token);
          setAccessTokenState(token);
          setUser(authenticatedUser);
        } catch {
          setAccessToken(null);

          if (isMounted) {
            setAccessTokenState(null);
            setUser(null);
          }
        } finally {
          if (isMounted) {
            setIsInitializing(false);
            setIsAdminInitializing(false);
          }
        }
      }
    }

    void initializeActiveSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLoginSuccess = useCallback(
    (token: string, authenticatedUser: AuthUser) => {
      setAccessToken(token);
      setAccessTokenState(token);
      setUser(authenticatedUser);
    },
    [],
  );

  const handleAdminLoginSuccess = useCallback((token: string) => {
    setAdminAccessToken(token);
  }, []);

  const handleLogout = useCallback(async () => {
    setAccessToken(null);
    setAccessTokenState(null);
    setUser(null);

    try {
      await logoutUser();
    } catch (error) {
      console.error('Logout request failed:', error);
    }
  }, []);

  const handleAdminLogout = useCallback(async () => {
    setAdminAccessToken(null);

    try {
      await logoutAdmin();
    } catch (error) {
      console.error('Admin logout request failed:', error);
    } finally {
      window.location.replace('/admin/login');
    }
  }, []);

  return (
    <RealtimeProvider accessToken={accessToken}>
      <BrowserRouter>
        <Routes>
          {/* Regular user authentication */}

          <Route
            path="/login"
            element={
              isInitializing ? (
                <FullScreenLoader />
              ) : accessToken && user ? (
                <Navigate to="/home" replace />
              ) : (
                <LoginPage onLoginSuccess={handleLoginSuccess} />
              )
            }
          />

          <Route
            path="/auth/google/callback"
            element={
              <GoogleCallbackHandler onLoginSuccess={handleLoginSuccess} />
            }
          />

          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify-reset-otp" element={<VerifyEmailPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Admin authentication */}

          <Route
            path="/admin/login"
            element={
              isAdminInitializing ? (
                <FullScreenLoader />
              ) : adminAccessToken ? (
                <Navigate to="/admin/users" replace />
              ) : (
                <AdminLoginPage onLoginSuccess={handleAdminLoginSuccess} />
              )
            }
          />

          {/* Admin protected routes */}

          <Route
            path="/admin"
            element={
              isAdminInitializing ? (
                <FullScreenLoader />
              ) : adminAccessToken ? (
                <AdminLayout onLogout={handleAdminLogout} />
              ) : (
                <Navigate to="/admin/login" replace />
              )
            }
          >
            <Route index element={<Navigate to="/admin/users" replace />} />

            <Route
              path="users"
              element={<AdminUsersPage accessToken={adminAccessToken!} />}
            />

            <Route
              path="bookings"
              element={<AdminBookingsPage accessToken={adminAccessToken!} />}
            />
            <Route
              path="vehicles"
              element={<AdminVehiclesPage accessToken={adminAccessToken!} />}
            />
            <Route
              path="rides"
              element={<AdminRidesPage accessToken={adminAccessToken!} />}
            />
            <Route
              path="recurring-rides"
              element={
                <AdminRecurringRidesPage accessToken={adminAccessToken!} />
              }
            />
            <Route
              path="notifications"
              element={
                <AdminNotificationsPage accessToken={adminAccessToken!} />
              }
            />
            <Route
              path="safety"
              element={
                <AdminSafetyIncidentsPage accessToken={adminAccessToken!} />
              }
            />
            <Route
              path="payments"
              element={<AdminPaymentsPage accessToken={adminAccessToken!} />}
            />
          </Route>

          {/* Regular user protected routes: Navbar + Sidebar + Footer */}

          <Route
            element={
              isInitializing ? (
                <FullScreenLoader />
              ) : accessToken && user ? (
                <AppLayout user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          >
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/edit" element={<EditProfilePage />} />

            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/vehicles/add" element={<AddVehiclePage />} />

            <Route
              path="/vehicles/:vehicleId/edit"
              element={<EditVehiclePage />}
            />

            <Route
              path="/vehicles/:vehicleId/documents"
              element={<VehicleDocumentsPage />}
            />
          </Route>

          {/* Full-width protected routes: Navbar + Footer */}

          <Route
            element={
              isInitializing ? (
                <FullScreenLoader />
              ) : accessToken && user ? (
                <AppLayout
                  user={user}
                  onLogout={handleLogout}
                  showSidebar={false}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          >
            <Route path="/home" element={<HomePage />} />
            <Route path="/rides/search" element={<RideSearchPage />} />
            <Route path="/rides/create" element={<CreateRidePage />} />
            <Route path="/rides/:rideId" element={<RideDetailsPage />} />
            <Route
              path="/rides/:rideId/host"
              element={<DriverRideDetailsPage />}
            />
            <Route path="/rides/:rideId/active" element={<ActiveTripPage />} />
            <Route
              path="/rides/:rideId/track"
              element={<LiveTripTrackingPage />}
            />
            <Route path="/safety" element={<SafetyCenterPage />} />
            <Route
              path="/rides/:rideId/safety"
              element={<SafetyCenterPage />}
            />
            <Route path="/my-rides" element={<MyRidesPage />} />
            <Route path="/recurring-rides" element={<RecurringRidesPage />} />
            <Route
              path="/recurring-rides/:id"
              element={<RecurringRideDetailsPage />}
            />
            <Route
              path="/recurring-rides/:scheduleId/edit"
              element={<EditRidePage />}
            />
            <Route path="/rides/:rideId/edit" element={<EditRidePage />} />
            <Route
              path="/bookings/:bookingId"
              element={<BookingDetailsPage />}
            />
            <Route
              path="/rides/:rideId/requests"
              element={<RideRequestsPage />}
            />
            <Route path="/my-rides/requests" element={<RideRequestsPage />} />
            <Route path="/booking-success" element={<BookingSuccessPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="payments" element={<PaymentHistoryPage />} />
            <Route path="/reviews" element={<MyReviewsPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/chat" element={<Navigate to="/messages" replace />} />
          </Route>

          {/* Fallback */}

          <Route
            path="*"
            element={
              isInitializing || isAdminInitializing ? (
                <FullScreenLoader />
              ) : window.location.pathname.startsWith('/admin') ? (
                <Navigate
                  to={adminAccessToken ? '/admin/users' : '/admin/login'}
                  replace
                />
              ) : accessToken && user ? (
                <Navigate to="/home" replace />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </RealtimeProvider>
  );
}

export default App;
