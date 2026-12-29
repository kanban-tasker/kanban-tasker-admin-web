import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthGate } from '../auth/AuthGate';
import { Loading } from '../components/Page';
import { AdminLayout } from './AdminLayout';
import { queryClient } from './queryClient';
import { ThemeProvider } from './ThemeProvider';

const Feedback = lazy(() => import('../pages/FeedbackPage'));

const FeedbackDetail = lazy(() => import('../pages/FeedbackDetailPage'));

const Announcements = lazy(() => import('../pages/AnnouncementsPage'));

const AnnouncementEditor = lazy(() => import('../pages/AnnouncementEditorPage'));

const Users = lazy(() => import('../pages/UsersPage'));

const UserDetail = lazy(() => import('../pages/UserDetailPage'));
const Overview = lazy(() => import('../pages/OverviewPage'));
const Audit = lazy(() => import('../pages/AuditPage'));
const AuditDetail = lazy(() => import('../pages/AuditDetailPage'));
const Operations = lazy(() => import('../pages/OperationsPage'));
const OperationDetail = lazy(() => import('../pages/OperationDetailPage'));
const SystemStatus = lazy(() => import('../pages/SystemStatusPage'));

export function App() {
  return (
    <ThemeProvider>
      <AppErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthGate>
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route element={<AdminLayout />}>
                    <Route index element={<Navigate to="/overview" replace />} />
                    <Route path="overview" element={<Overview />} />
                    <Route path="system" element={<SystemStatus />} />
                    <Route path="audit" element={<Audit />} />
                    <Route path="audit/:id" element={<AuditDetail />} />
                    <Route path="operations" element={<Operations />} />
                    <Route path="operations/:kind" element={<Operations />} />
                    <Route path="operations/:kind/:id" element={<OperationDetail />} />
                    <Route path="feedback" element={<Feedback />} />
                    <Route path="feedback/:id" element={<FeedbackDetail />} />
                    <Route path="announcements" element={<Announcements />} />
                    <Route path="announcements/new" element={<AnnouncementEditor />} />
                    <Route path="announcements/:id" element={<AnnouncementEditor />} />
                    <Route path="users" element={<Users />} />
                    <Route path="users/:id" element={<UserDetail />} />
                    <Route path="*" element={<Navigate to="/overview" replace />} />
                  </Route>
                </Routes>
              </Suspense>
            </AuthGate>
          </BrowserRouter>
        </QueryClientProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  );
}
