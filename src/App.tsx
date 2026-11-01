/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { Header } from './components/Header';
import { AdminView } from './components/AdminView';
import { CompanyMemberView } from './components/CompanyMemberView';
import { UserHudView } from './components/UserHudView';
import { SplitView } from './components/SplitView';
import { ArchitectureModal } from './components/ArchitectureModal';
import { DotNetSolutionViewer } from './components/DotNetSolutionViewer';
import { GoogleDriveModal } from './components/GoogleDriveModal';

function MainWorkspace() {
  const { currentRole } = useWorkspace();
  const [isSplitView, setIsSplitView] = useState(false);
  const [isArchitectureModalOpen, setIsArchitectureModalOpen] = useState(false);
  const [isDotNetModalOpen, setIsDotNetModalOpen] = useState(false);
  const [isGoogleDriveModalOpen, setIsGoogleDriveModalOpen] = useState(false);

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
        {isSplitView ? (
          <SplitView />
        ) : currentRole === 'admin' ? (
          <AdminView />
        ) : currentRole === 'company_member' ? (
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
    <WorkspaceProvider>
      <MainWorkspace />
    </WorkspaceProvider>
  );
}
