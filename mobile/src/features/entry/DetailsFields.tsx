import { View } from 'react-native';

import { Chip, Field, Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import type { Draft } from './draft';

const commonCategories = ['Food', 'Transport', 'Stay', 'Tickets', 'Shopping', 'Other'];

interface DetailsFieldsProps {
  draft: Draft;
  usedCategories: string[];
  onChange: (patch: Partial<Draft>) => void;
}

export function DetailsFields({ draft, usedCategories, onChange }: DetailsFieldsProps) {
  return (
    <>
      <View accessibilityLabel="Category" style={{ gap: space.sm }}>
        <Txt variant="small" color="muted">
          Category
        </Txt>
        <Row wrap>
          {[...new Set([...commonCategories, ...usedCategories])].map((category) => (
            <Chip
              key={category}
              label={category}
              selected={category === draft.category}
              onPress={() => onChange({ category: category === draft.category ? '' : category })}
            />
          ))}
        </Row>
      </View>
      <Field label="Note" value={draft.note} onChangeText={(note) => onChange({ note })} />
      <View style={{ gap: space.sm }}>
        <Txt variant="small" color="muted">
          Something unknown? Mark it, and check it before settling up.
        </Txt>
        <Row>
          <Chip
            label="Needs info"
            selected={draft.needsInfo}
            onPress={() => onChange({ needsInfo: !draft.needsInfo })}
          />
        </Row>
      </View>
    </>
  );
}
