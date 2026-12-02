import React from 'react';
import { StaffDay, DayItem } from './StaffDay';
import { useAccount, useCan } from '../../data/session';
import { TODAY, minutesOf, serviceName, useSchedule, routeFor } from '../../data/schedule';
import { TRAINER_SESSIONS, VET_VISITS } from '../../data/proContent';
import { directoryFor } from '../../data/households';
import { VET_NOTE } from '../../data/servicesContent';
import { patientsFor } from '../../data/vetPatients';
import { dogsWithPlans } from '../../data/trainingPlans';
import { Button } from '../Button';
import { go } from '../../nav';

const petImage = (household: string, petId?: string) => directoryFor(household)?.pets.find((p) => p.id === petId)?.image;

/** Trainer: today's training sessions, from the shared schedule. */
export function TrainerToday() {
  const { visits } = useSchedule();
  const me = useAccount();
  const items: DayItem[] = routeFor(me?.id ?? 'trainer-t01', TODAY, visits).map((v) => ({
    id: v.id, time: v.time, title: v.who.split(' · ')[0], sub: `${v.who} · ${TRAINER_SESSIONS.find((t) => t.id === v.id)?.topic ?? serviceName(v.service)}`,
    image: petImage(v.household, v.petId), tags: v.status === 'arrived' ? ['In session'] : TRAINER_SESSIONS.find((t) => t.id === v.id)?.tags, done: v.status === 'done', href: `/pro/session/${v.id}`, cta: 'Open session',
  }));
  return <StaffDay heading={`${items.length} sessions today`} subline="Trainer T-01 · add notes and assign homework" items={items} kind="trainer" extra={<Button label={`Training plans (${dogsWithPlans().length})`} variant="dark" height={52} fontSize={15} onPress={() => go('/pro/training')} />} />;
}

/** Independent vet: today's home vet visits, with the independent licensed vet note. */
export function VetToday() {
  const { visits } = useSchedule();
  const me = useAccount();
  const can = useCan('vet.view');
  const items: DayItem[] = can
    ? routeFor(me?.id ?? 'vet-v03', TODAY, visits).map((v) => ({
        id: v.id, time: v.time, title: v.who.split(' · ')[0], sub: `${v.who} · ${VET_VISITS.find((x) => x.id === v.id)?.reason ?? 'Home vet visit'}`,
        image: petImage(v.household, v.petId), done: v.status === 'done', href: `/pro/vet/${v.id}`, cta: 'Open visit',
      }))
    : [];
  void minutesOf;
  const patients = patientsFor(me?.id ?? 'vet-v03').length;
  return <StaffDay heading={`${items.length} home vet visits`} subline="Independent vet V-03 · notes and vaccine records" items={items} footnote={VET_NOTE} kind="vet" extra={<Button label={`Patients (${patients})`} variant="dark" height={52} fontSize={15} onPress={() => go('/pro/patients')} />} />;
}
