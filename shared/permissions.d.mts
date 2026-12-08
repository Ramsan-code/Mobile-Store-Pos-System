import type { UserRole } from '../src/types/database';

export const roles: Readonly<Record<UserRole, readonly string[]>>;
export function permits(role: UserRole, permission: string): boolean;
export function canVisit(role: UserRole, path: string): boolean;
