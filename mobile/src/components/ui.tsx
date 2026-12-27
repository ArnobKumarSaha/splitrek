import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { TextInputProps, TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space, useTheme } from '@/theme';
import type { Theme } from '@/theme';

interface TxtProps {
  children: ReactNode;
  variant?: 'title' | 'heading' | 'body' | 'small';
  color?: keyof Theme;
  align?: TextStyle['textAlign'];
  bold?: boolean;
  lines?: number;
}

const textStyles: Record<NonNullable<TxtProps['variant']>, TextStyle> = {
  title: { fontSize: 26, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16 },
  small: { fontSize: 13 },
};

export function Txt({ children, variant = 'body', color = 'text', align, bold, lines }: TxtProps) {
  const theme = useTheme();
  return (
    <Text
      numberOfLines={lines}
      style={[
        textStyles[variant],
        { color: theme[color], textAlign: align, fontVariant: ['tabular-nums'] },
        bold && { fontWeight: '600' },
      ]}>
      {children}
    </Text>
  );
}

/** Scrollable page; `footer` stays pinned below the content. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: footer ? space.lg : insets.bottom + space.xl }}>
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            padding: space.lg,
            paddingBottom: insets.bottom + space.md,
            backgroundColor: theme.surface,
            borderTopWidth: 1,
            borderTopColor: theme.border,
          }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, tone = 'surface' }: { children: ReactNode; tone?: 'surface' | 'warning' }) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme[tone],
        borderColor: theme.border,
        borderWidth: 1,
        borderRadius: 12,
        padding: space.lg,
        gap: space.md,
      }}>
      {children}
    </View>
  );
}

export function Row({ children, wrap }: { children: ReactNode; wrap?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: wrap ? 'wrap' : 'nowrap' }}>
      {children}
    </View>
  );
}

interface ButtonProps {
  label: string;
  /** Spoken instead of the label when several buttons share one. */
  spokenLabel?: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
}

export function Button({ label, spokenLabel = label, onPress, kind = 'primary', disabled, busy }: ButtonProps) {
  const theme = useTheme();
  const isPrimary = kind === 'primary';
  const color = isPrimary ? theme.onPrimary : kind === 'danger' ? theme.negative : theme.primary;
  const isOff = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenLabel}
      accessibilityState={{ disabled: isOff, busy }}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: space.lg,
        borderRadius: 10,
        borderWidth: isPrimary ? 0 : 1,
        borderColor: theme.border,
        backgroundColor: isPrimary ? theme.primary : theme.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isOff ? 0.45 : pressed ? 0.75 : 1,
      })}>
      {busy ? <ActivityIndicator color={color} /> : <Text style={{ color, fontSize: 16, fontWeight: '600' }}>{label}</Text>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 44,
        paddingHorizontal: space.lg,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: selected ? theme.primary : theme.border,
        backgroundColor: selected ? theme.selected : theme.surface,
        justifyContent: 'center',
      }}>
      <Txt bold={selected}>{label}</Txt>
    </Pressable>
  );
}

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: space.xs, flexGrow: 1, flexShrink: 1 }}>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.muted}
        {...input}
        style={{
          minHeight: 48,
          minWidth: 0,
          borderWidth: 1,
          borderColor: error ? theme.negative : theme.border,
          borderRadius: 10,
          paddingHorizontal: space.md,
          backgroundColor: theme.surface,
          color: theme.text,
          fontSize: 16,
        }}
      />
      {error ? (
        <Txt variant="small" color="negative">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

interface ListRowProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
}

export function ListRow({ title, subtitle, right, onPress }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 48,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt>{title}</Txt>
        {subtitle ? (
          <Txt variant="small" color="muted">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}
