import type { QuickEntryIssue } from '@splitrek/core';

import { Card, Txt } from '@/components/ui';

import { issueText } from './quickEntry';

export function QuickEntryIssues({ issues }: { issues: QuickEntryIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <Card tone="warning">
      <Txt bold color="onWarning">
        Check before saving
      </Txt>
      {[...new Set(issues.map(issueText))].map((text) => (
        <Txt key={text} variant="small" color="onWarning">
          {text}
        </Txt>
      ))}
    </Card>
  );
}
