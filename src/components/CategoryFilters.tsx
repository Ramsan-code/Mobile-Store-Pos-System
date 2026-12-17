import { usePreferences } from '../locales/Preferences';
import type { Category } from '../types/database';
import { byCategoryOrder, catalogCategoryColor, categoryLabel } from '../utils/catalogCategories';

export type CategorySelection = { parent: string; child: string };

export default function CategoryFilters({ categories, selection, onSelect, pos = false, counts, total }: {
  categories: Category[];
  selection: CategorySelection;
  onSelect: (selection: CategorySelection) => void;
  pos?: boolean;
  counts?: Record<string,number>;
  total?: number;
}) {
  const { t, preferences } = usePreferences();
  const parents = categories.filter((item) => !item.parentId).sort(byCategoryOrder);
  const children = categories.filter((item) => item.parentId === selection.parent).sort(byCategoryOrder);
  const count = (id: string) => counts && <span className="category-count"> ({Object.hasOwn(counts,id) ? counts[id] : 0})</span>;
  const groupClass = pos ? 'pos-categories' : 'tabs';
  const className = (selected: boolean, neutral = false) =>
    selected && neutral ? `category-control ${pos ? 'active' : 'selected'}` : 'category-control';
  return <div className="category-filters">
    <div className={groupClass} role="group" aria-label={t('Parent categories')}>
      <button type="button" className={className(!selection.parent, true)} aria-pressed={!selection.parent}
        onClick={() => onSelect({ parent: '', child: '' })}>{t(pos ? 'All' : 'All products')}{total !== undefined && <span className="category-count"> ({total})</span>}</button>
      {parents.map((item) => <button type="button" key={item.id} className="category-control"
        aria-pressed={selection.parent === item.id} data-category-color={catalogCategoryColor(item)}
        onClick={() => onSelect({ parent: item.id, child: '' })}>{categoryLabel(item, preferences.language)}{count(item.id)}</button>)}
    </div>
    {children.length > 0 && <div className={`${groupClass} category-subfilters`} role="group" aria-label={t('Subcategories')}>
      <button type="button" className={className(!selection.child, true)} aria-pressed={!selection.child}
        onClick={() => onSelect({ ...selection, child: '' })}>{t('All in this category')}</button>
      {children.map((item) => <button type="button" key={item.id} className="category-control"
        aria-pressed={selection.child === item.id} data-category-color={catalogCategoryColor(item)}
        onClick={() => onSelect({ ...selection, child: item.id })}>{categoryLabel(item, preferences.language)}{count(item.id)}</button>)}
    </div>}
  </div>;
}
