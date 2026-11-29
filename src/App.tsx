/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { LoginPage } from './components/LoginPage';
import { Header } from './components/Header';
import { AdminView } from './components/AdminView';
import { CompanyMemberView } from './components/CompanyMemberView';
import { UserHudView } from './components/UserHudView';
import { SplitView } from './components/SplitView';
import { ArchitectureModal } from './components/ArchitectureModal';
import { DotNetSolutionViewer } from './components/DotNetSolutionViewer';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { Radio } from 'lucide-react';

function AppContent() {
  const { currentUser, userProfile, loading } = useAuth();
  const { currentRole, setCurrentRole } = useWorkspace();
  const [isSplitView, setIsSplitView] = useState(false);
  const [isArchitectureModalOpen, setIsArchitectureModalOpen] = useState(false);
  const [isDotNetModalOpen, setIsDotNetModalOpen] = useState(false);
  const [isGoogleDriveModalOpen, setIsGoogleDriveModalOpen] = useState(false);

  // Sync workspace role upon authenticated user login
  useEffect(() => {
    if (userProfile?.role) {
      setCurrentRole(userProfile.role);
      setIsSplitView(false);
    }
  }, [userProfile?.uid, userProfile?.role, setCurrentRole]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 shadow-xl shadow-blue-500/25 mb-4 animate-pulse">
          <Radio className="w-7 h-7 text-white" />
        </div>
        <div className="text-slate-200 text-sm font-semibold tracking-wide">
          Verifying OmniAssist Enterprise Session...
        </div>
        <div className="text-slate-500 text-xs mt-1">
          Secured with Role-Based Access Control
        </div>
      </div>
    );
  }

  // Not logged in -> Show Enterprise Login Page
  if (!currentUser && !userProfile) {
    return <LoginPage />;
  }

  const effectiveRole = userProfile?.role === 'admin' ? currentRole : (userProfile?.role || 'user');

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans select-none antialiased">
      <Header
        onOpenArchitectureModal={() => setIsArchitectureModalOpen(true)}
        onOpenDotNetModal={() => setIsDotNetModalOpen(true)}
        onOpenGoogleDriveModal={() => setIsGoogleDriveModalOpen(true)}
        isSplitView={isSplitView}
        setIsSplitView={setIsSplitView}
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        {isSplitView && userProfile?.role === 'admin' ? (
          <SplitView />
        ) : effectiveRole === 'admin' ? (
          <AdminView />
        ) : effectiveRole === 'company_member' ? (
          <CompanyMemberView />
        ) : (
          <UserHudView />
        )}
      </main>

      <ArchitectureModal
        isOpen={isArchitectureModalOpen}
        onClose={() => setIsArchitectureModalOpen(false)}
      />

      <DotNetSolutionViewer
        isOpen={isDotNetModalOpen}
        onClose={() => setIsDotNetModalOpen(false)}
      />

      <GoogleDriveModal
        isOpen={isGoogleDriveModalOpen}
        onClose={() => setIsGoogleDriveModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <AppContent />
      </WorkspaceProvider>
    </AuthProvider>
  );
}
