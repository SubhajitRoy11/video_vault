import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import AppLayout from './components/Layout/AppLayout';
import LoginPage from './components/Auth/LoginPage';
import RegisterPage from './components/Auth/RegisterPage';
import Dashboard from './components/Dashboard/Dashboard';
import UploadPage from './components/Upload/UploadPage';
import VideoLibrary from './components/VideoLibrary/VideoLibrary';
import VideoDetail from './components/VideoLibrary/VideoDetail';
import PlayerPage from './components/Player/PlayerPage';
import AdminUsers from './components/Dashboard/AdminUsers';
import LoadingScreen from './components/Layout/LoadingScreen';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/dashboard" replace />} />

    <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

    <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="upload" element={
        <PrivateRoute roles={['editor', 'admin']}><UploadPage /></PrivateRoute>
      } />
      <Route path="library" element={<VideoLibrary />} />
      <Route path="videos/:id" element={<VideoDetail />} />
      <Route path="videos/:id/play" element={<PlayerPage />} />
      <Route path="admin/users" element={
        <PrivateRoute roles={['admin']}><AdminUsers /></PrivateRoute>
      } />
    </Route>

    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#161920',
              color: '#f0f2f7',
              border: '1px solid #252b36',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '0.875rem',
            },
            success: { iconTheme: { primary: '#22d3a0', secondary: '#161920' } },
            error: { iconTheme: { primary: '#ff4d6d', secondary: '#161920' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
