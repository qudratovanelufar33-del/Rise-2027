import { Bars, Card } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useRecords } from '../lib/hooks';
import { JUMP, WEIGHT, WORKOUT } from '../lib/modules';
import { lastNDays, num, sum, weekday } from '../lib/utils';

export default function Fitness() {
  const rows = useRecords();
  const workouts = rows.filter((r) => r.collection === 'workout' && r.data.type !== 'Rest day');

  // Training minutes per day over the last two weeks: a simple workout calendar.
  const days = lastNDays(14);
  const calendar = days.map((d) => ({
    label: weekday(d).slice(0, 2),
    value: sum(workouts.filter((r) => r.date === d).map((r) => num(r.data.minutes))),
  }));

  return (
    <>
      <Card title="Training minutes · last 14 days">
        <Bars items={calendar} unit="m" />
      </Card>
      <ModulePage def={WORKOUT} />
      <ModulePage def={JUMP} />
      <ModulePage def={WEIGHT} />
    </>
  );
}
