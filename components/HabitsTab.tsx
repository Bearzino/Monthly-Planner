'use client';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../library/db';
import { pushToCloud } from '../library/sync';

const HABIT_COLS = [
  { key: 'wake', label: 'Wake 04:00' },
  { key: 'study', label: 'Study' },
  { key: 'work', label: 'Work' },
  { key: 'gym', label: 'Gym' },
  { key: 'growthRe', label: 'Growth/RE' },
  { key: 'water', label: 'Water' },
  { key: 'noSpend', label: 'No Spend' },
  { key: 'sleep', label: 'Sleep 21:30' },
] as const;

export default function HabitsTab() {
  const habitDays = useLiveQuery(() => db.habitDays.orderBy('date').toArray(), []);

  const toggle = async (id: number | undefined, key: string, current: boolean) => {
    if (id == null) return;
    const row = habitDays?.find(h => h.id === id);
    if (!row) return;
    const updated = { ...row, [key]: !current };
    const score = HABIT_COLS.filter(c => Boolean((updated as any)[c.key])).length;
    await db.habitDays.update(id, { [key]: !current, score });
  };

  const saveNotes = async (id: number | undefined, notes: string) => {
    if (id == null) return;
    await db.habitDays.update(id, { notes });
  };

  const totalScore = (habitDays ?? []).reduce((sum, d) => sum + (d.score || 0), 0);
  const maxScore = (habitDays?.length ?? 0) * 8;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Habit Tracker</h2>
        <div className="text-sm text-slate-400">
          Total Score: <span className="text-emerald-400 font-bold">{totalScore}</span> / {maxScore}
        </div>
      </div>

      {(!habitDays || habitDays.length === 0) && (
        <div className="p-8 rounded-xl border border-dashed border-slate-700 text-center text-slate-400">
          No habit rows yet. Import your Excel file from the 30-Day Planner tab.
        </div>
      )}

      <div className="space-y-3">
        {(habitDays ?? []).map(row => (
          <div key={row.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="font-mono text-emerald-400 text-sm">{row.date}</span>
                <span className="ml-2 text-slate-400 text-sm">{row.day}</span>
              </div>
              <div className="text-xs font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300">
                Score: {row.score}/8
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
              {HABIT_COLS.map(col => {
                const checked = Boolean((row as any)[col.key]);
                return (
                  <label
                    key={col.key}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition ${
                      checked
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(row.id, col.key, checked)}
                      
                      className="w-4 h-4 accent-emerald-500"
                    />
                    {col.label}
                    
                    await pushToCloud();

                  </label>
                );
              })}
            </div>

            <input
              type="text"
              defaultValue={row.notes || ''}
              onBlur={e => saveNotes(row.id, e.target.value)}
              placeholder="Notes..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200"
            />
          </div>
        ))}
      </div>
    </div>
  );
}