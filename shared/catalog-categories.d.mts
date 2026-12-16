import type { Category } from '../src/types/database';

export function duplicateCategoryName(categories: Category[], item: Category): boolean;
export function validCategoryHierarchy(categories: Category[]): boolean;
