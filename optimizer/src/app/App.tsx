import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './AppContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { ToastContainer } from '../components/ToastContainer';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { LandingPage } from '../modules/landing/LandingPage';
import { AuthPage } from '../modules/auth/AuthPage';
import { DashboardPage } from '../modules/dashboard/DashboardPage';
import { ImageOptimizerPage } from '../modules/image-optimizer/ImageOptimizerPage';
import { ImageConverterPage } from '../modules/image-converter/ImageConverterPage';
import { ImageResizerPage } from '../modules/image-resizer/ImageResizerPage';
import { ImageCompressorPage } from '../modules/image-compressor/ImageCompressorPage';
import { ImageEditorPage } from '../modules/image-editor/ImageEditorPage';
import { BatchProcessingPage } from '../modules/batch-processing/BatchProcessingPage';
import { HistoryPage } from '../modules/history/HistoryPage';
import { FavoritesPage } from '../modules/favorites/FavoritesPage';
import { PreferencesPage } from '../modules/preferences/PreferencesPage';
import { AccountPage } from '../modules/account/AccountPage';
import { PdfToolsRoutes } from '../modules/pdf-tools/routes';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/register" element={<AuthPage initialMode="register" />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <WorkspaceLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="optimizer" element={<ImageOptimizerPage />} />
            <Route path="converter" element={<ImageConverterPage />} />
            <Route path="resizer" element={<ImageResizerPage />} />
            <Route path="compressor" element={<ImageCompressorPage />} />
            <Route path="editor" element={<ImageEditorPage />} />
            <Route path="batch" element={<BatchProcessingPage />} />
            <Route path="pdf-tools/*" element={<PdfToolsRoutes />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="preferences" element={<PreferencesPage />} />
            <Route path="account" element={<AccountPage />} />
          </Route>

          {/* Backwards compatibility redirect from old /workspace route */}
          <Route path="/workspace" element={<Navigate to="/app/optimizer" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
