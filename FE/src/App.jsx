import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import ToastContainer from './components/common/ToastContainer';
import ErrorBoundary from './components/common/ErrorBoundary';

import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import DetailsPage from './pages/DetailsPage';
import BookingPage from './pages/BookingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import ProfilePage from './pages/ProfilePage';
import PricingPage from './pages/PricingPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <PreferencesProvider>
            <ErrorBoundary>
              <Routes>
                <Route element={<Layout />}>
                  {/* Public routes (matches CE1) */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />

                  {/* Protected routes (matches CE1 requireLogin() on browse, details, booking, pricing, my-bookings, profile) */}
                  <Route
                    path="/browse"
                    element={
                      <ProtectedRoute>
                        <BrowsePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/listings/:id"
                    element={
                      <ProtectedRoute>
                        <DetailsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/details"
                    element={
                      <ProtectedRoute>
                        <DetailsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/booking"
                    element={
                      <ProtectedRoute>
                        <BookingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/booking/:id"
                    element={
                      <ProtectedRoute>
                        <BookingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/pricing"
                    element={
                      <ProtectedRoute>
                        <PricingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-bookings"
                    element={
                      <ProtectedRoute>
                        <MyBookingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Helpful redirects for CE1 .html URLs */}
                  <Route path="/index.html" element={<Navigate to="/" replace />} />
                  <Route path="/browse.html" element={<Navigate to="/browse" replace />} />
                  <Route path="/pricing.html" element={<Navigate to="/pricing" replace />} />
                  <Route path="/about.html" element={<Navigate to="/about" replace />} />
                  <Route path="/contact.html" element={<Navigate to="/contact" replace />} />
                  <Route path="/login.html" element={<Navigate to="/login" replace />} />
                  <Route path="/signup.html" element={<Navigate to="/signup" replace />} />
                  <Route path="/my-bookings.html" element={<Navigate to="/my-bookings" replace />} />
                  <Route path="/profile.html" element={<Navigate to="/profile" replace />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </ErrorBoundary>
            <ToastContainer />
          </PreferencesProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
