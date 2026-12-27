import { getCalendars } from 'expo-localization';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { IconButton, Txt } from '@/components/ui';
import { radius, space, useTheme } from '@/theme';

import { dayNumber, longDate, monthOf, monthTitle, monthWeeks, shiftMonth, weekdayLetters } from './dates';

const monday = 2;

interface CalendarProps {
  value: string;
  today: string;
  onSelect: (date: string) => void;
}

export function Calendar({ value, today, onSelect }: CalendarProps) {
  const theme = useTheme();
  const [month, setMonth] = useState(monthOf(value));
  const firstWeekday = (getCalendars()[0]?.firstWeekday ?? monday) - 1;
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: theme.surface, paddingBottom: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} />
        <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
          <Txt align="center" bold>
            {monthTitle(month)}
          </Txt>
        </View>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weekdayLetters(firstWeekday).map((letters) => (
          <View key={letters} style={{ flex: 1, paddingVertical: space.xs }}>
            <Txt variant="small" color="muted" align="center">
              {letters}
            </Txt>
          </View>
        ))}
      </View>
      {monthWeeks(month, firstWeekday).map((week, index) => (
        <View key={`${month}-${index}`} style={{ flexDirection: 'row' }}>
          {week.map((date, day) =>
            date ? (
              <Day
                key={date}
                date={date}
                isSelected={date === value}
                isToday={date === today}
                onPress={() => onSelect(date)}
              />
            ) : (
              <View key={day} style={{ flex: 1 }} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

interface DayProps {
  date: string;
  isSelected: boolean;
  isToday: boolean;
  onPress: () => void;
}

function Day({ date, isSelected, isToday, onPress }: DayProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isToday ? `${longDate(date)}, today` : longDate(date)}
      aria-selected={isSelected}
      onPress={onPress}
      style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          borderWidth: 1.5,
          borderColor: isSelected || isToday ? theme.primary : 'transparent',
          backgroundColor: isSelected ? theme.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Txt color={isSelected ? 'onPrimary' : 'text'} bold={isSelected || isToday}>
          {dayNumber(date)}
        </Txt>
      </View>
    </Pressable>
  );
}
