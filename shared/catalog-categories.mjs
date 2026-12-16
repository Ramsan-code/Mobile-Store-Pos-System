const nameKey = (name) => name.trim().normalize('NFC').toLowerCase();

export function duplicateCategoryName(categories, item) {
  return ['en', 'ta'].some((language) => {
    const name = nameKey(item[language]);
    return name && categories.some((other) => other.id !== item.id && other.parentId === item.parentId &&
      nameKey(other[language]) === name);
  });
}

export function validCategoryHierarchy(categories) {
  const byId = new Map(categories.map((item) => [item.id, item]));
  if (byId.size !== categories.length) return false;
  const siblingNames = new Map();
  for (const item of categories) {
    if (item.parentId === undefined) continue;
    const parent = byId.get(item.parentId);
    if (!parent || parent.parentId !== undefined || (item.active && !parent.active)) return false;
    if (!siblingNames.has(parent.id)) siblingNames.set(parent.id, { en: new Set(), ta: new Set() });
    const names = siblingNames.get(parent.id);
    for (const language of ['en', 'ta']) {
      const name = nameKey(item[language]);
      if (!name || names[language].has(name)) return false;
      names[language].add(name);
    }
  }
  return true;
}
