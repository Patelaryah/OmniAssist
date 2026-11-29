import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { IssuedCredential, ManagedAccount, UserRole } from '../types';

export interface AppUserProfile {
  uid: string;
  loginId?: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt?: string;
  lastLoginAt?: string;
}

interface CreateAccountInput {
  loginId: string;
  password: string;
  displayName: string;
  email?: string;
  role: UserRole;
}

interface AuthContextType {
  currentUser: null;
  authToken: string | null;
  userProfile: AppUserProfile | null;
  role: UserRole;
  loading: boolean;
  adminSetupRequired: boolean;
  managedAccounts: ManagedAccount[];
  refreshManagedAccounts: () => Promise<void>;
  setupRootAdmin: (password: string, displayName?: string) => Promise<void>;
  loginWithIdAndPassword: (loginIdOrEmail: string, password: string) => Promise<void>;
  createManagedAccount: (input: CreateAccountInput) => Promise<IssuedCredential>;
  updateManagedAccountPassword: (accountId: string, newPassword: string) => Promise<IssuedCredential>;
  toggleManagedAccountStatus: (accountId: string) => Promise<void>;
  deleteManagedAccount: (accountId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<AppUserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('user');
  const [managedAccounts, setManagedAccounts] = useState<ManagedAccount[]>([]);
  const [adminSetupRequired, setAdminSetupRequired] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const checkAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as { adminSetupRequired?: boolean };
        setAdminSetupRequired(Boolean(data.adminSetupRequired));
      }
    } catch {
      // ignore initial status fetch error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const refreshManagedAccounts = useCallback(async () => {
    if (!authToken || userProfile?.role !== 'admin') {
      setManagedAccounts([]);
      return;
    }
    const res = await fetch('/api/admin/users', {
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });
    if (!res.ok) return;
    const data = (await res.json()) as { users?: ManagedAccount[] };
    if (Array.isArray(data.users)) {
      setManagedAccounts(data.users);
    }
  }, [authToken, userProfile?.role]);

  useEffect(() => {
    if (authToken && userProfile?.role === 'admin') {
      void refreshManagedAccounts();
    } else {
      setManagedAccounts([]);
    }
  }, [authToken, userProfile?.role, refreshManagedAccounts]);

  const setupRootAdmin = async (password: string, displayName?: string) => {
    const res = await fetch('/api/auth/setup-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, displayName })
    });
    const data = (await res.json()) as {
      token?: string;
      user?: AppUserProfile;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'Failed to complete first-run Admin setup.');
    }
    setAdminSetupRequired(false);
    setAuthToken(data.token);
    setUserProfile(data.user);
    setRole(data.user.role);
  };

  const loginWithIdAndPassword = async (loginIdOrEmail: string, password: string) => {
    const cleanInput = loginIdOrEmail.trim();
    if (!cleanInput || !password) {
      throw new Error('Please enter both User ID and Password.');
    }

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: cleanInput, password })
    });
    const data = (await res.json()) as {
      token?: string;
      user?: AppUserProfile;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'Invalid User ID or Password.');
    }

    setAdminSetupRequired(false);
    setAuthToken(data.token);
    setUserProfile(data.user);
    setRole(data.user.role);
  };

  const createManagedAccount = async (input: CreateAccountInput): Promise<IssuedCredential> => {
    if (!authToken || userProfile?.role !== 'admin') {
      throw new Error('Only an authenticated Administrator can create user accounts.');
    }

    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify(input)
    });
    const data = (await res.json()) as {
      user?: ManagedAccount;
      issuedCredential?: IssuedCredential;
      error?: string;
    };
    if (!res.ok || !data.user || !data.issuedCredential) {
      throw new Error(data.error || 'Unable to create user account.');
    }

    setManagedAccounts((prev) => [data.user as ManagedAccount, ...prev]);
    return data.issuedCredential;
  };

  const updateManagedAccountPassword = async (
    accountId: string,
    newPassword: string
  ): Promise<IssuedCredential> => {
    if (!authToken || userProfile?.role !== 'admin') {
      throw new Error('Only an Administrator can reset user passwords.');
    }

    const res = await fetch(`/api/admin/users/${encodeURIComponent(accountId)}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({ password: newPassword })
    });
    const data = (await res.json()) as {
      issuedCredential?: IssuedCredential;
      error?: string;
    };
    if (!res.ok || !data.issuedCredential) {
      throw new Error(data.error || 'Unable to reset password.');
    }
    return data.issuedCredential;
  };

  const toggleManagedAccountStatus = async (accountId: string) => {
    if (!authToken || userProfile?.role !== 'admin') {
      throw new Error('Only an Administrator can change account status.');
    }

    const res = await fetch(`/api/admin/users/${encodeURIComponent(accountId)}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });
    const data = (await res.json()) as { user?: ManagedAccount; error?: string };
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'Unable to update account status.');
    }

    setManagedAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? (data.user as ManagedAccount) : acc))
    );
  };

  const deleteManagedAccount = async (accountId: string) => {
    if (!authToken || userProfile?.role !== 'admin') {
      throw new Error('Only an Administrator can delete user accounts.');
    }

    const res = await fetch(`/api/admin/users/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });
    const data = (await res.json()) as { deletedId?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to delete account.');
    }

    setManagedAccounts((prev) => prev.filter((acc) => acc.id !== accountId));
  };

  const logout = async () => {
    setAuthToken(null);
    setUserProfile(null);
    setManagedAccounts([]);
    setRole('user');
    await checkAuthStatus();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser: null,
        authToken,
        userProfile,
        role,
        loading,
        adminSetupRequired,
        managedAccounts,
        refreshManagedAccounts,
        setupRootAdmin,
        loginWithIdAndPassword,
        createManagedAccount,
        updateManagedAccountPassword,
        toggleManagedAccountStatus,
        deleteManagedAccount,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
