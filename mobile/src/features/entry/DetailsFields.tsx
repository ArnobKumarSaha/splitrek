import { View } from 'react-native';

import { Chip, Field, Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import { CategoryPicker } from './CategoryPicker';
import type { Draft } from './draft';

interface DetailsFieldsProps {
  draft: Draft;
  /** Given only when the category has no place of its own on the screen. */
  usedCategories?: string[];
  onChange: (patch: Partial<Draft>) => void;
}

export function DetailsFields({ draft, usedCategories, onChange }: DetailsFieldsProps) {
  return (
    <>
      <Field label="Note" value={draft.note} onChangeText={(note) => onChange({ note })} />
      <View style={{ gap: space.sm }}>
        <Txt variant="small" color="muted">
          Not sure about something? Mark it, and check it before settling up.
        </Txt>
        <Row>
          <Chip
            label="Needs info"
            icon={draft.needsInfo ? 'checkbox' : 'square-outline'}
            selected={draft.needsInfo}
            onPress={() => onChange({ needsInfo: !draft.needsInfo })}
          />
        </Row>
      </View>
      {usedCategories ? (
        <CategoryPicker
          value={draft.category}
          usedCategories={usedCategories}
          onChange={(category) => onChange({ category })}
        />
      ) : null}
    </>
  );
}
