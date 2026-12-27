import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { space } from '@/theme';

import { ErrorText } from './ErrorText';

interface GroupProps {
  label: string;
  error?: string;
  children: ReactNode;
}

export function Group({ label, error, children }: GroupProps) {
  return (
    <View accessibilityLabel={label} style={{ gap: space.sm }}>
      <Txt bold>{label}</Txt>
      {children}
      <ErrorText message={error} />
    </View>
  );
}
