import type { CategoryTotal, Currency } from '@splitrek/core';

import { IconBadge } from '@/components/ui';
import { categoryIcons } from '@/lib/icons';

import { AmountRow, largestOf } from './AmountRow';

const iconsByKey = new Map(Object.entries(categoryIcons).map(([name, icon]) => [name.toLowerCase(), icon]));

export function CategoryRows({ categories, currency }: { categories: CategoryTotal[]; currency: Currency }) {
  const largest = largestOf(categories);
  return categories.map(({ category, amount }) => (
    <AmountRow
      key={category ?? ''}
      title={category ?? 'No category'}
      amount={amount}
      largest={largest}
      currency={currency}
      left={<IconBadge name={category ? (iconsByKey.get(category.toLowerCase()) ?? 'pricetag') : 'help'} />}
    />
  ));
}
