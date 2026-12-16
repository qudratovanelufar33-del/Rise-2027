import { Card, Ring } from '../components/ui';
import { ModulePage } from '../components/ModulePage';
import { useRecords, useSettings } from '../lib/hooks';
import { SESSION, TASK, VOCAB } from '../lib/modules';
import { dateKey, num, sum } from '../lib/utils';

export default function Study() {
  const rows = useRecords();
  const { settings: s } = useSettings();
  const today = dateKey();

  const minutes = sum(
    rows.filter((r) => r.collection === 'session' && r.date === today).map((r) => num(r.data.minutes))
  );
  const pct = (minutes / Math.max(1, s.studyTargetMin)) * 100;

  return (
    <>
      <Card title="Today's study goal">
        <div className="flex items-center gap-4">
          <Ring value={pct} size={96} label="of goal" />
          <div>
            <div className="text-2xl font-semibold tabular-nums">{minutes} min</div>
            <div className="text-xs text-muted">Daily target {s.studyTargetMin} min (change in Settings)</div>
          </div>
        </div>
      </Card>
      <ModulePage def={SESSION} />
      <ModulePage def={TASK} />
      <ModulePage def={VOCAB} />
    </>
  );
}
