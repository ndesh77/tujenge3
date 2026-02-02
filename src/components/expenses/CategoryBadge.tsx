import { ExpenseCategory } from '@/types/expense';

interface CategoryBadgeProps {
  category: ExpenseCategory;
}

const categoryStyles: Record<ExpenseCategory, string> = {
  Materials: 'badge-materials',
  Labor: 'badge-labor',
  Equipment: 'badge-equipment',
  Transport: 'badge-transport',
  Services: 'badge-services',
  Other: 'badge-other',
};

export function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className={`badge-category ${categoryStyles[category]}`}>
      {category}
    </span>
  );
}
