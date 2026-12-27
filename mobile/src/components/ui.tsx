import { Ionicons } from '@expo/vector-icons';
import type { ReactNode, Ref } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps, TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';
import type { Theme } from '@/theme';

import { useKeyboardOverlap } from './useKeyboardOverlap';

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

export function Icon({ name, size = 22, color = 'text' }: { name: IconName; size?: number; color?: keyof Theme }) {
  return <Ionicons name={name} size={size} color={useTheme()[color]} />;
}

/** Round tinted icon that marks what a row is about. */
export function IconBadge({ name, color = 'primary' }: { name: IconName; color?: keyof Theme }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: theme.raised,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={name} size={20} color={color} />
    </View>
  );
}

const avatarColors = ['#2F7DD1', '#B4552D', '#7A4FC4', '#23804F', '#B23A6F', '#8A6A12', '#25788A', '#A83C3C'];

/** The colour follows the id, so a person looks the same on every screen and phone. */
export function Avatar({ id, name, size = 32 }: { id: string; name: string; size?: number }) {
  const hash = [...id].reduce((acc, character) => (acc * 31 + character.charCodeAt(0)) >>> 0, 7);
  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: avatarColors[hash % avatarColors.length],
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: size * 0.42, fontWeight: '700' }}>
        {[...name.trim()][0]?.toUpperCase() ?? '?'}
      </Text>
    </View>
  );
}

/** Scrollable page; `footer` stays pinned below the content, directly above the keyboard while typing. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ref, overlap, onLayout } = useKeyboardOverlap();
  const bottomInset = overlap > 0 ? 0 : insets.bottom;
  return (
    <View ref={ref} onLayout={onLayout} style={{ flex: 1, backgroundColor: theme.background, paddingBottom: overlap }}>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: footer ? space.lg : bottomInset + space.xl }}>
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            paddingHorizontal: space.lg,
            paddingTop: space.md,
            paddingBottom: bottomInset + space.md,
            backgroundColor: theme.background,
            borderTopWidth: 1,
            borderTopColor: theme.border,
          }}>
          {footer}
        </View>
      ) : null}
    </View>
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
        borderRadius: radius.lg,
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
  icon?: IconName;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
}

export function Button({ label, spokenLabel = label, icon, onPress, kind = 'primary', disabled, busy }: ButtonProps) {
  const theme = useTheme();
  const isPrimary = kind === 'primary';
  const color = isPrimary ? 'onPrimary' : kind === 'danger' ? 'negative' : 'primary';
  const isOff = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenLabel}
      accessibilityState={{ disabled: isOff, busy }}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: isPrimary ? 52 : 48,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        backgroundColor: isPrimary ? theme.primary : theme.raised,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isOff ? 0.45 : pressed ? 0.75 : 1,
      })}>
      {busy ? (
        <ActivityIndicator color={theme[color]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={20} color={color} /> : null}
          <Txt color={color} bold>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: keyof Theme;
  disabled?: boolean;
}

export function IconButton({ icon, label, onPress, color = 'text', disabled }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}>
      <Icon name={icon} color={color} />
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Shows the person's avatar instead of an icon. */
  personId?: string;
}

export function Chip({ label, selected, onPress, icon, personId }: ChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 44,
        paddingLeft: personId ? space.sm : space.md,
        paddingRight: space.lg,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: selected ? theme.primary : theme.border,
        backgroundColor: selected ? theme.selected : theme.surface,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
      }}>
      {personId ? <Avatar id={personId} name={label} size={28} /> : null}
      {icon ? <Icon name={icon} size={18} color={selected ? 'primary' : 'muted'} /> : null}
      <Txt bold={selected}>{label}</Txt>
    </Pressable>
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  ref?: Ref<TextInputInstance>;
}

export function Field({ label, error, ...input }: FieldProps) {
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
          borderColor: error ? theme.negative : 'transparent',
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          backgroundColor: theme.raised,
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

type NumberFieldProps = Omit<FieldProps, 'keyboardType' | 'inputMode'> & { whole?: boolean };

/** Opens the phone's number keypad; `whole` hides the decimal key. */
export function NumberField({ whole, ...field }: NumberFieldProps) {
  return <Field placeholder="0" autoCorrect={false} {...field} keyboardType={whole ? 'number-pad' : 'decimal-pad'} />;
}

interface ListRowProps {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
}

export function ListRow({ title, subtitle, left, right, onPress }: ListRowProps) {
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
      {left}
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
