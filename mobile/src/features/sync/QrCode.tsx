import qrcode from 'qrcode-generator';
import { View } from 'react-native';

import { FixedLook, radius, useTheme } from '@/theme';

const targetSize = 280;
const quietModules = 4;

interface Run {
  isDark: boolean;
  length: number;
}

/** Neighbouring squares of one colour become one view, which keeps the number of views small. */
function toRows(text: string): Run[][] {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const modules = Array.from({ length: code.getModuleCount() }, (_, index) => index);
  return modules.map((row) =>
    modules.reduce<Run[]>((runs, column) => {
      const isDark = code.isDark(row, column);
      const last = runs.at(-1);
      if (last?.isDark === isDark) last.length += 1;
      else runs.push({ isDark, length: 1 });
      return runs;
    }, []),
  );
}

export function QrCode({ text, label }: { text: string; label: string }) {
  return (
    // Many cameras cannot read a light code on a dark background.
    <FixedLook value="light">
      <Code text={text} label={label} />
    </FixedLook>
  );
}

function Code({ text, label }: { text: string; label: string }) {
  const theme = useTheme();
  const rows = toRows(text);
  const size = Math.floor(targetSize / (rows.length + 2 * quietModules));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ alignSelf: 'center', padding: size * quietModules, backgroundColor: theme.surface, borderRadius: radius.md }}>
      {rows.map((runs, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {runs.map(({ isDark, length }, index) => (
            <View
              key={index}
              style={{ width: size * length, height: size, backgroundColor: isDark ? theme.text : theme.surface }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
