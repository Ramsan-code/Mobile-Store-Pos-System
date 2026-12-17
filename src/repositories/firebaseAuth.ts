import type { DiscountPolicy } from '../../shared/checkout-pricing.mjs';
import { initializeApp } from '@firebase/app';
import { browserLocalPersistence, initializeAuth } from '@firebase/auth';
import type { UserRole } from '../types/database';

export interface AccountProfile {
  firebaseUid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  employeeId?: string;
  role: UserRole;
  status: 'active' | 'disabled';
  lastLoginAt?: string;
  permissions?: string[];
  permissionVersion?: number;
  permissionMode?: 'protected' | 'legacy' | 'explicit';
  permissionsUpdatedAt?: string;
  discountPolicy?: DiscountPolicy;
}

export function firebaseAuth() {
  const env = import.meta.env;
  if (!(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_AUTH_DOMAIN && env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_APP_ID)) return;
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  return initializeAuth(app, { persistence: browserLocalPersistence });
}
