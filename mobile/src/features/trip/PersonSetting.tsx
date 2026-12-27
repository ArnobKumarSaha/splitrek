import type { Person } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Button, Field, IconButton, Txt } from '@/components/ui';
import { removePerson, savePerson } from '@/store/tripStore';
import { space } from '@/theme';

import { Columns } from './Columns';
import { ErrorText } from './ErrorText';
import { nameError } from './names';
import { useAction } from './useAction';

interface PersonSettingProps {
  person: Person;
  otherNames: string[];
  removalBlock?: string;
}

export function PersonSetting({ person, otherNames, removalBlock }: PersonSettingProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [showBlock, setShowBlock] = useState(false);
  const { busy, error, run } = useAction();

  if (draft !== null) {
    const invalid = nameError(draft, otherNames);
    const save = () =>
      run(async () => {
        await savePerson({ ...person, name: draft.trim() });
        setDraft(null);
      });
    return (
      <View style={{ gap: space.sm }}>
        <Field
          label={`New name for ${person.name}`}
          value={draft}
          onChangeText={setDraft}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (!invalid && !busy) void save();
          }}
          error={invalid}
        />
        <Columns>
          <Button kind="secondary" label="Cancel" onPress={() => setDraft(null)} />
          <Button label="Save" disabled={Boolean(invalid)} busy={busy} onPress={save} />
        </Columns>
        <ErrorText message={error} />
      </View>
    );
  }
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Avatar id={person.id} name={person.name} />
        <View style={{ flex: 1, paddingLeft: space.xs }}>
          <Txt>{person.name}</Txt>
        </View>
        <IconButton icon="pencil" color="muted" label={`Rename ${person.name}`} onPress={() => setDraft(person.name)} />
        <IconButton
          icon="trash-outline"
          color="muted"
          label={`Remove ${person.name}`}
          disabled={busy}
          onPress={() => (removalBlock ? setShowBlock(true) : run(() => removePerson(person)))}
        />
      </View>
      <ErrorText message={error || (showBlock ? removalBlock : undefined)} />
    </View>
  );
}
