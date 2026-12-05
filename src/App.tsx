import { ComplaintsPage, ComplaintDetailPage } from './pages/Complaints/Complaints';
import { AdminAnimalDetails } from './pages/Admin/AnimalDetails/AnimalDetails';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { I18nProvider } from './contexts/I18nContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute';

import { PublicLayout } from './layouts/PublicLayout/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout/AdminLayout';
import { ShelterLayout } from './layouts/ShelterLayout/ShelterLayout';

import { HomePage } from './pages/HomePage/HomePage';
import { FindPetPage } from './pages/FindPetPage/FindPetPage';
import { PetDetailPage } from './pages/PetDetailPage/PetDetailPage';
import { ShelterMapPage } from './pages/ShelterMapPage/ShelterMapPage';
import { ShelterDirectoryPage } from './pages/ShelterDirectoryPage/ShelterDirectoryPage';
import { ShelterProfilePage } from './pages/ShelterProfilePage/ShelterProfilePage';
import { PetQuizPage } from './pages/PetQuizPage/PetQuizPage';
import { ReportStrayPage } from './pages/ReportStrayPage/ReportStrayPage';
import { TrackStrayReportPage } from './pages/TrackStrayReportPage/TrackStrayReportPage';
import { VerifyReportContactPage } from './pages/VerifyReportContactPage/VerifyReportContactPage';
import { EventsPage } from './pages/EventsPage/EventsPage';
import { DonatePage } from './pages/DonatePage/DonatePage';
import { AdoptionGuidePage } from './pages/AdoptionGuidePage/AdoptionGuidePage';
import { AboutPage } from './pages/AboutPage/AboutPage';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { RegisterPage } from './pages/RegisterPage/RegisterPage';
import { FavoritesPage } from './pages/FavoritesPage/FavoritesPage';
import { MyInquiriesPage } from './pages/MyInquiriesPage/MyInquiriesPage';
import { MyStrayReportsPage } from './pages/Adopter/MyStrayReports/MyStrayReports';
import { ProfilePage } from './pages/ProfilePage/ProfilePage';
import { NotificationsPage } from './pages/NotificationsPage/NotificationsPage';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage';
import { MessagesPage } from './pages/MessagesPage/MessagesPage';

// Platform Admin Pages
import { AdminDashboard } from './pages/Admin/Dashboard/Dashboard';
import { ShelterManagement } from './pages/Admin/ShelterManagement/ShelterManagement';
import { RegisterShelter } from './pages/Admin/RegisterShelter/RegisterShelter';
import { EditShelter } from './pages/Admin/EditShelter/EditShelter';
import { ShelterAccounts } from './pages/Admin/ShelterAccounts/ShelterAccounts';
import { UserManagement } from './pages/Admin/UserManagement/UserManagement';
import { AdminAnimalManagement } from './pages/Admin/AnimalManagement/AnimalManagement';
import { AdminAnimalForm } from './pages/Admin/AnimalForm/AdminAnimalForm';
import { AdoptionMonitoring } from './pages/Admin/AdoptionMonitoring/AdoptionMonitoring';
import { StrayReportManagement } from './pages/Admin/StrayReportManagement/StrayReportManagement';
import { AdminReports } from './pages/Admin/Reports/Reports';
import { ShelterMessages } from './pages/Admin/ShelterMessages/ShelterMessages';
import { AuditLogs } from './pages/Admin/AuditLogs/AuditLogs';
import { PlatformSettings } from './pages/Admin/PlatformSettings/PlatformSettings';
import { DashboardAccountSettings } from './pages/Admin/AccountSettings/AccountSettings';

// Shelter Admin Pages
import { ShelterAdminDashboard } from './pages/ShelterAdmin/Dashboard/Dashboard';
import { MyShelter } from './pages/ShelterAdmin/MyShelter/MyShelter';
import { ShelterAnimalListings } from './pages/ShelterAdmin/AnimalListings/AnimalListings';
import { ShelterAnimalDetails } from './pages/ShelterAdmin/AnimalDetails/AnimalDetails';
import { AdoptionManagement } from './pages/ShelterAdmin/AdoptionManagement/AdoptionManagement';
import { AdoptionHistory } from './pages/ShelterAdmin/AdoptionHistory/AdoptionHistory';
import { AssignedReports } from './pages/ShelterAdmin/AssignedReports/AssignedReports';
import { ContactAdministrator } from './pages/ShelterAdmin/ContactAdministrator/ContactAdministrator';
import { UserMessages } from './pages/ShelterAdmin/UserMessages/UserMessages';
import { ShelterStatistics } from './pages/ShelterAdmin/Statistics/Statistics';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <AuthProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public & Adopter Routes (Admins are automatically redirected to their dedicated dashboards) */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/home" element={<Navigate to="/" replace />} />
                    <Route path="/pets" element={<FindPetPage />} />
                    <Route path="/find-pet" element={<Navigate to="/pets" replace />} />
                    <Route path="/pets/:id" element={<PetDetailPage />} />
                    <Route path="/map" element={<ShelterMapPage />} />
                    <Route path="/shelter-map" element={<Navigate to="/map" replace />} />
                    <Route path="/shelters" element={<ShelterDirectoryPage />} />
                    <Route path="/shelters/:slug" element={<ShelterProfilePage />} />
                    <Route path="/quiz" element={<PetQuizPage />} />
                    <Route path="/report" element={<ReportStrayPage />} />
                    <Route path="/report/track" element={<TrackStrayReportPage />} />
                    <Route path="/report/verify" element={<VerifyReportContactPage />} />
                    <Route
                      path="/my-reports"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <MyStrayReportsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/events" element={<EventsPage />} />
                    <Route path="/donate" element={<DonatePage />} />
                    <Route path="/guide" element={<AdoptionGuidePage />} />
                    <Route path="/adoption-guide" element={<Navigate to="/guide" replace />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* Adopter-specific routes */}
                    <Route
                      path="/favorites"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <FavoritesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/inquiries"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <MyInquiriesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <NotificationsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/messages"
                      element={
                        <ProtectedRoute allowedRoles={['adopter']}>
                          <MessagesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/complaints" element={<ProtectedRoute allowedRoles={['adopter']}><ComplaintsPage /></ProtectedRoute>} />
                    <Route path="/complaints/:id" element={<ProtectedRoute allowedRoles={['adopter']}><ComplaintDetailPage /></ProtectedRoute>} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Platform Administrator Dedicated Dashboard */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['platform_admin']}>
                        <AdminLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="shelters" element={<ShelterManagement />} />
                    <Route path="shelters/register" element={<RegisterShelter />} />
                    <Route path="shelters/:id/edit" element={<EditShelter />} />
                    <Route path="shelters/:id/accounts" element={<ShelterAccounts />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="stray-reports" element={<StrayReportManagement />} />
                    <Route path="animals" element={<AdminAnimalManagement />} />
                    <Route path="animals/add" element={<AdminAnimalForm mode="create" />} />
                    <Route path="animals/:id" element={<AdminAnimalDetails />} />
                    <Route path="animals/:id/edit" element={<AdminAnimalForm mode="edit" />} />
                    <Route path="adoptions" element={<AdoptionMonitoring />} />
                    <Route path="messages" element={<ShelterMessages />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="notifications" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="shelter-reports" element={<ComplaintsPage />} />
                    <Route path="shelter-reports/:id" element={<ComplaintDetailPage />} />
                    <Route path="user-reports" element={<ComplaintsPage />} />
                    <Route path="user-reports/:id" element={<ComplaintDetailPage />} />
                    <Route path="audit-logs" element={<AuditLogs />} />
                    <Route path="settings" element={<PlatformSettings />} />
                    <Route path="account" element={<DashboardAccountSettings />} />
                    <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                  </Route>

                  {/* Shelter Administrator Dedicated Dashboard */}
                  <Route
                    path="/shelter"
                    element={
                      <ProtectedRoute allowedRoles={['shelter_admin']}>
                        <ShelterLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/shelter/dashboard" replace />} />
                    <Route path="dashboard" element={<ShelterAdminDashboard />} />
                    <Route path="my-shelter" element={<MyShelter />} />
                    <Route path="animals" element={<ShelterAnimalListings />} />
                    <Route path="animals/:id" element={<ShelterAnimalDetails />} />
                    <Route path="adoptions" element={<AdoptionManagement />} />
                    <Route path="history" element={<AdoptionHistory />} />
                    <Route path="stray-reports" element={<AssignedReports />} />
                    <Route path="user-messages" element={<UserMessages />} />
                    <Route path="contact-admin" element={<ContactAdministrator />} />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="complaints" element={<ComplaintsPage />} />
                    <Route path="complaints/:id" element={<ComplaintDetailPage />} />
                    <Route path="statistics" element={<ShelterStatistics />} />
                    <Route path="account" element={<DashboardAccountSettings />} />
                    <Route path="*" element={<Navigate to="/shelter/dashboard" replace />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </I18nProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
