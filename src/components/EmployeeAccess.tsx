import { createContext, useContext } from 'react';
import { hasAccess } from '../../shared/employee-access.mjs';
import type { AccountProfile } from '../repositories/firebaseAuth';

const Context = createContext<AccountProfile | undefined>(undefined);
export const AccessProvider = Context.Provider;

export function useAccess() {
  const profile = useContext(Context);
  return (permission: string) => !profile || hasAccess(profile,permission);
}

export function useEmployeeAccount() {
  return useContext(Context);
}
