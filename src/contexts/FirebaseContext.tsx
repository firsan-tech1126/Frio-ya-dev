import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { DEFAULT_TENANT_ID } from '../config/tenant';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { HUB_LIST, type AdminRole, type ApprovalStatus } from '../utils/rbac';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  role: AdminRole | null;
  tenantId: string | null;
  hubIds: string[];
  approvalStatus: ApprovalStatus;
  authTimeEpochSec: number | null;
  isAdmin: boolean;
  canAccessAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  reauthenticateWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  authReady: false,
  user: null,
  role: null,
  tenantId: null,
  hubIds: [],
  approvalStatus: 'pendiente',
  authTimeEpochSec: null,
  isAdmin: false,
  canAccessAdmin: false,
  signInWithGoogle: async () => {},
  reauthenticateWithGoogle: async () => {},
  signOutUser: async () => {},
});

const ALL_HUB_IDS = HUB_LIST.map((h) => h.id);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [hubIds, setHubIds] = useState<string[]>([]);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('pendiente');
  const [authTimeEpochSec, setAuthTimeEpochSec] = useState<number | null>(null);

  const evaluateUserAccess = useCallback(async (currentUser: User) => {
    try {
      const tokenResult = await currentUser.getIdTokenResult();
      const authTime = Date.parse(tokenResult.authTime);
      setAuthTimeEpochSec(Number.isFinite(authTime) ? Math.floor(authTime / 1000) : null);

      const claimRole = tokenResult.claims.role as AdminRole | undefined;
      const claimTenant = tokenResult.claims.tenantId as string | undefined;

      if (claimRole && claimTenant === DEFAULT_TENANT_ID && currentUser.emailVerified) {
        setRole(claimRole);
        setTenantId(claimTenant);
        setHubIds(
          Array.isArray(tokenResult.claims.hubIds)
            ? (tokenResult.claims.hubIds as string[])
            : ALL_HUB_IDS
        );
        setApprovalStatus('aprobado');
        return;
      }

      if (currentUser.emailVerified && currentUser.email === ADMIN_EMAIL) {
        setRole('admin');
        setTenantId(DEFAULT_TENANT_ID);
        setHubIds(ALL_HUB_IDS);
        setApprovalStatus('aprobado');
        return;
      }

      const adminDocPath = `admins/${currentUser.uid}`;
      try {
        const snapshot = await getDoc(doc(db, 'admins', currentUser.uid));
        if (snapshot.exists()) {
          setRole('admin');
          setTenantId(DEFAULT_TENANT_ID);
          setHubIds(ALL_HUB_IDS);
          setApprovalStatus('aprobado');
          return;
        }
      } catch (error: unknown) {
        try {
          handleFirestoreError(error, OperationType.GET, adminDocPath);
        } catch {
          // Non-admin user
        }
      }

      setRole(null);
      setTenantId(null);
      setHubIds([]);
      setApprovalStatus('pendiente');
    } catch {
      setRole(null);
      setTenantId(null);
      setHubIds([]);
      setApprovalStatus('pendiente');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setRole(null);
        setTenantId(null);
        setHubIds([]);
        setApprovalStatus('pendiente');
        setAuthTimeEpochSec(null);
        setAuthReady(true);
        return;
      }

      void evaluateUserAccess(currentUser).finally(() => {
        setAuthReady(true);
      });
    });

    return unsubscribe;
  }, [evaluateUserAccess]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await evaluateUserAccess(result.user);
  }, [evaluateUserAccess]);

  const reauthenticateWithGoogle = useCallback(async () => {
    if (!auth.currentUser) return;
    const result = await reauthenticateWithPopup(auth.currentUser, googleProvider);
    await result.user.getIdToken(true);
    await evaluateUserAccess(result.user);
  }, [evaluateUserAccess]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isAdmin =
    Boolean(user?.emailVerified) &&
    tenantId === DEFAULT_TENANT_ID &&
    role === 'admin' &&
    approvalStatus === 'aprobado';

  const canAccessAdmin =
    Boolean(user?.emailVerified) &&
    tenantId === DEFAULT_TENANT_ID &&
    Boolean(role) &&
    approvalStatus === 'aprobado';

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        role,
        tenantId,
        hubIds,
        approvalStatus,
        authTimeEpochSec,
        isAdmin,
        canAccessAdmin,
        signInWithGoogle,
        reauthenticateWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  return useContext(FirebaseContext);
}
