const palette = ['blue', 'purple', 'orange', 'teal', 'indigo', 'green', 'amber', 'slate', 'rose', 'cyan'] as const;

type CategoryColor = typeof palette[number];

// The original category IDs retain distinct colors even if their names or order change.
const originalColors = new Map<string, CategoryColor>([
  ['Mobile Phones', 'blue'],
  ['Accessories', 'purple'],
  ['Audio', 'orange'],
  ['Chargers', 'teal'],
  ['Earphones', 'indigo'],
  ['Mobile Cases', 'green'],
  ['Screen Protectors', 'amber'],
  ['Batteries', 'slate'],
  ['Power Banks', 'rose'],
  ['Other Products', 'cyan'],
]);

export function categoryColor(id: string): CategoryColor {
  const original = originalColors.get(id);
  if (original) return original;

  // FNV-1a assigns new IDs without depending on the other categories in a workspace.
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 16777619);
  }
  return palette[(hash >>> 0) % palette.length];
}
