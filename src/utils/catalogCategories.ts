import { productCode } from '../../shared/retail-labels.mjs';
import type { Language } from '../locales/Preferences';
import type { Category, Product } from '../types/database';
import { categoryColor } from './categoryColors';

export function categoryLabel(category: Category, language: Language) {
  if (language === 'en' || !category.ta) return category.en;
  return language === 'ta' ? category.ta : `${category.ta} · ${category.en}`;
}

export const byCategoryOrder = (a: Category, b: Category) => a.order - b.order;

export function catalogCategoryColor(category: Category) {
  return categoryColor(category.parentId ?? category.id);
}

export function matchesCategory(product: Product, categories: Map<string, Category>, parent: string, child = '') {
  if (child) return product.category === child && categories.get(child)?.parentId === parent;
  return !parent || product.category === parent || categories.get(product.category)?.parentId === parent;
}

export function matchesProductSearch(product: Product, search: string) {
  return `${product.name} ${product.sku} ${productCode(product)} ${product.brand ?? ''} ${product.model ?? ''}`.toLowerCase().includes(search.trim().toLowerCase());
}
