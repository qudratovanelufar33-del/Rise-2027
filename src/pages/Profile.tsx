import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Camera, CheckCircle2, Trash2, User } from 'lucide-react';
import { Card } from '../components/ui';
import { useSettings } from '../lib/hooks';
import { makeT } from '../lib/i18n';
import type { Language, Settings } from '../lib/types';

const SOFT: CSSProperties = { background: 'color-mix(in srgb, var(--accent) 16%, transparent)' };

/** Center-crops an image to a 240 px square JPEG data URL, so it stays small in storage. */
function toAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 240;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('no canvas'));
        return;
      }
      const m = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad image'));
    };
    img.src = url;
  });
}

export default function Profile() {
  const { settings, loaded, update } = useSettings();
  const [draft, setDraft] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (loaded) setDraft(settings);
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!draft) return null;
  const t = makeT(draft.language);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      set('avatar', await toAvatar(file));
      setMsg('');
    } catch {
      setMsg(t('profile.photoError'));
    }
  };

  const save = async () => {
    await update(draft);
    setMsg(t('profile.saved'));
  };

  return (
    <>
      <Card title={t('profile.photo')} icon={User}>
        <div className="flex flex-col items-center gap-4">
          {draft.avatar ? (
            <img src={draft.avatar} alt="" className="h-28 w-28 rounded-full object-cover ring-2 ring-accent" />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-full" style={SOFT}>
              <User size={40} className="text-accent" strokeWidth={1.6} />
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <label className="btn-ghost flex cursor-pointer items-center gap-1.5">
              <Camera size={15} />
              {t('profile.changePhoto')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  pickPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {draft.avatar && (
              <button className="btn-ghost flex items-center gap-1.5" onClick={() => set('avatar', '')}>
                <Trash2 size={15} />
                {t('profile.removePhoto')}
              </button>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <div className="space-y-3.5">
          <Field label={t('profile.name')}>
            <input className="field" value={draft.displayName} onChange={(e) => set('displayName', e.target.value)} />
          </Field>
          <Field label={t('profile.city')}>
            <input className="field" value={draft.locationName} onChange={(e) => set('locationName', e.target.value)} />
          </Field>
          <Field label={t('profile.about')} hint={t('profile.aboutHint')}>
            <textarea className="field" rows={4} value={draft.about} onChange={(e) => set('about', e.target.value)} />
          </Field>
          <Field label={t('profile.goals')} hint={t('profile.goalsHint')}>
            <textarea className="field" rows={4} value={draft.goals} onChange={(e) => set('goals', e.target.value)} />
          </Field>
          <Field label={t('profile.language')}>
            <select
              className="field"
              value={draft.language}
              onChange={(e) => set('language', e.target.value as Language)}
            >
              <option value="uz">O'zbekcha</option>
              <option value="en">English</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <button className="btn flex items-center gap-1.5" onClick={save}>
          <CheckCircle2 size={16} />
          {t('profile.save')}
        </button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
    </>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </label>
  );
}
