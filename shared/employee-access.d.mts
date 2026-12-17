import type { UserRole } from '../src/types/database';
interface Profile { role: UserRole; access?: { version: number; grants: string[] }; permissions?: string[] }
export interface AccessPage { id: string; path: string; label: string; tamil: string; locked: boolean }
export interface AccessAction { id: string; scope: string; label: string; tamil: string; locked: boolean }
export const pages: readonly AccessPage[];
export const actions: readonly AccessAction[];
export const employeeRoles: readonly Exclude<UserRole, 'admin'>[];
export function delegable(role: UserRole, id: string): boolean;
export function normalizeGrants(role: UserRole, values: unknown): string[];
export function suggestedTemplate(role: UserRole): string[];
export function effectiveGrants(profile: Profile): string[];
export function accessVersion(profile: Profile): number;
export function hasAccess(profile: Profile, permission: string): boolean;
export function pageForPath(path: string): AccessPage | undefined;
export function canAccessPath(profile: Profile, path: string): boolean;
export const warrantyPermissions: Readonly<Record<string, string>>;
