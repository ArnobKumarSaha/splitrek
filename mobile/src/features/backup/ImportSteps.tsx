import { Card, IconBadge, ListRow, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';

const steps: { icon: IconName; title: string; subtitle: string }[] = [
  { icon: 'archive', title: '1. Get the backup file', subtitle: 'In the trip on the other phone: Export, then Backup.' },
  { icon: 'folder-open', title: '2. Choose it here', subtitle: 'Its name ends in .json.' },
  { icon: 'checkmark-done', title: '3. Check and import', subtitle: 'Nothing is saved until you confirm.' },
];

export function ImportSteps() {
  return (
    <Card>
      <Txt variant="heading">Bring a trip to this phone</Txt>
      {steps.map(({ icon, title, subtitle }) => (
        <ListRow key={title} left={<IconBadge name={icon} />} title={title} subtitle={subtitle} />
      ))}
    </Card>
  );
}
