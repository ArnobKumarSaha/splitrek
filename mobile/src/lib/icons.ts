import type { Entry } from '@splitrek/core';
import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const kindIcons: Record<Entry['kind'], IconName> = {
  expense: 'receipt',
  transfer: 'arrow-redo',
  exchange: 'swap-horizontal',
  refund: 'return-down-back',
  pool: 'wallet',
};

export const categoryIcons: Record<string, IconName> = {
  Food: 'restaurant',
  Drinks: 'wine',
  Transport: 'bus',
  Stay: 'bed',
  Tickets: 'ticket',
  Activities: 'compass',
  Shopping: 'bag-handle',
  Groceries: 'basket',
  Health: 'medkit',
  Other: 'pricetag',
};

export function entryIcon(entry: Entry): IconName {
  if (entry.kind === 'transfer' && entry.isSettlement) return 'checkmark-done';
  if (entry.kind === 'transfer' && entry.fromGroupCash && entry.toGroupCash) return 'hand-right';
  return (entry.category && categoryIcons[entry.category]) || kindIcons[entry.kind];
}
