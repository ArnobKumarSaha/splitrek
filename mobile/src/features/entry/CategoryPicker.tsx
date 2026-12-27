import { useWindowDimensions } from 'react-native';

import { categoryIcons } from '@/lib/icons';

import { Group } from './Group';
import { OptionGrid } from './OptionGrid';

const tileWidth = 74;

interface CategoryPickerProps {
  value: string;
  usedCategories: string[];
  onChange: (category: string) => void;
}

export function CategoryPicker({ value, usedCategories, onChange }: CategoryPickerProps) {
  const { width, fontScale } = useWindowDimensions();
  const options = [...new Set([...Object.keys(categoryIcons), ...usedCategories])].map((category) => ({
    value: category,
    label: category,
    icon: categoryIcons[category] ?? 'pricetag',
  }));
  return (
    <Group label="Category (optional)">
      <OptionGrid
        label="Category"
        options={options}
        value={value}
        columns={Math.min(5, Math.max(2, Math.floor(width / (tileWidth * fontScale))))}
        onChange={(category) => onChange(category === value ? '' : category)}
      />
    </Group>
  );
}
