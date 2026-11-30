import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../../src/components/AdminShell';
import { DemoTag, Field, LinkRow, Panel, Pill, Segmented } from '../../../src/components/admin/kit';
import { Text } from '../../../src/components/ScaledText';
import { directoryList, hasFarewellCase, issuesFor, planStatus, quoteFor } from '../../../src/data/customerView';
import { caseStore } from '../../../src/data/caseStore';
import { proStore } from '../../../src/data/proStore';
import { colors, fonts, type } from '../../../src/theme';

type Filter = 'all' | 'active' | 'farewell' | 'issues';

/** Customers: search and filter every household. */
export default function AdminCustomers() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  caseStore.use();
  proStore.use();
  const rows = directoryList().filter((d) => {
    const hit = !q.trim() || `${d.label} ${d.accountOwner} ${d.pets.map((p) => p.name).join(' ')} ${d.zip}`.toLowerCase().includes(q.trim().toLowerCase());
    const f = filter === 'all' || (filter === 'active' && planStatus(d.key) === 'Active') || (filter === 'farewell' && hasFarewellCase(d.key)) || (filter === 'issues' && issuesFor(d.key).length > 0);
    return hit && f;
  });
  return (
    <AdminShell active="customers">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Customers</Text>
        <DemoTag />
      </View>
      <Field accessibilityLabel="Search customers" value={q} onChangeText={setQ} placeholder="Search by household, owner, pet or ZIP" style={{ maxWidth: 520 }} />
      <Segmented label="Filter customers" value={filter} onChange={setFilter} options={[['all', 'All'], ['active', 'Active plan'], ['farewell', 'Farewell'], ['issues', 'Open issues']]} />
      <Panel title={`${rows.length} ${rows.length === 1 ? 'household' : 'households'}`}>
        {rows.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>No households match.</Text> : null}
        {rows.map((d) => {
          const issues = issuesFor(d.key).length;
          return (
            <LinkRow
              key={d.key}
              href={`/admin/customers/${d.key}`}
              label={d.label}
              sub={`${d.pets.map((p) => p.name).join(', ')} · ${d.zip} · $${quoteFor(d.key).total}/mo demonstration pricing`}
              right={
                <View style={{ gap: 4, alignItems: 'flex-end' }}>
                  <Pill text={planStatus(d.key)} tone={hasFarewellCase(d.key) ? 'sage' : 'grey'} />
                  {issues > 0 ? <Pill text={`${issues} open ${issues === 1 ? 'issue' : 'issues'}`} tone="pink" /> : null}
                  {d.hasAccount ? <Pill text="Demo account" tone="gold" /> : null}
                </View>
              }
            />
          );
        })}
      </Panel>
    </AdminShell>
  );
}
