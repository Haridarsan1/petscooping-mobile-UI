import React from 'react';
import { View } from 'react-native';
import { AttentionRow } from './OverviewTab';
import { Card, H, Row } from './kit';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { useT } from '../../data/i18n';
import { needsAttention, useRecords } from '../../data/petRecords';
import type { HouseholdId } from '../../data/accounts';
import { go } from '../../nav';

/** Home: everything for all pets that needs the owner, sorted by date, one tap each. Hidden when nothing is due. */
export function NeedsAttentionCard({ householdId }: { householdId: HouseholdId }) {
  useRecords();
  const t = useT();
  const items = needsAttention(householdId);
  if (!items.length) return null;
  return (
    <View style={{ marginHorizontal: 20 }}>
      <Card tone="gold">
        <Row><H style={{ flex: 1 }}>{t('Needs attention')}</H><Badge tone="coral" label={String(items.length)} accessibilityLabel={`${items.length} items`} /></Row>
        {items.slice(0, 3).map((it) => <AttentionRow key={it.id} item={it} onOpen={() => go(it.href.includes('?') ? `${it.href}&pet=${it.petId}` : `${it.href}?pet=${it.petId}`)} />)}
        {items.length > 3 ? <Button label={t('See all {n}', { n: items.length })} variant="outline" height={44} fontSize={14} onPress={() => go('/health')} /> : null}
      </Card>
    </View>
  );
}
