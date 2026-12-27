'use client';
import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../library/db';
import ExcelImport from './ExcelImport';
import { Trash2 } from 'lucide-react';
import { pushToCloud } from '@/library/sync';

const SLOTS = [
  { key: 'slot_0400', label: '04:00–04:15', tag: 'Wake & Prep', start: 240, end: 255 },
  { key: 'slot_0415', label: '04:15–05:15', tag: 'Study 1', start: 255, end: 315 },
  { key: 'slot_0515', label: '05:15–05:30', tag: 'Break', start: 315, end: 330 },
  { key: 'slot_0530', label: '05:30–06:15', tag: 'Study 2', start: 330, end: 375 },
  { key: 'slot_0615', label: '06:15–06:45', tag: 'Breakfast', start: 375, end: 405 },
  { key: 'slot_0645', label: '06:45–07:45', tag: 'Travel', start: 405, end: 465 },
  { key: 'slot_0800', label: '08:00–18:00', tag: 'Work', start: 480, end: 1080 },
  { key: 'slot_1800', label: '18:00–19:00', tag: 'Dinner', start: 1080, end: 1140 },
  { key: 'slot_1900', label: '19:00–20:00', tag: 'Gym', start: 1140, end: 1200 },
  { key: 'slot_2000', label: '20:00–20:30', tag: 'Shower', start: 1200, end: 1230 },
  { key: 'slot_2030', label: '20:30–21:00', tag: 'Income Block', start: 1230, end: 1260 },
  { key: 'slot_2100', label: '21:00–21:30', tag: 'Wind Down', start: 1260, end: 1290 },
  { key: 'sleep', label: '21:30', tag: 'Sleep', start: 1290, end: 1440 },
] as const;

export default function PlannerTab() {
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const [selectedDay, setSelectedDay] = useState(1);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);

  const dayPlan = useLiveQuery(
    () => db.plans.where('day').equals(selectedDay).first(),
    [selectedDay]
  );

  const clearPlanner = async () => {
    const confirmed = window.confirm(
      'Clear all 30-Day Planner data? This will remove all imported days and time slots.'
    );
    if (!confirmed) return;
    await db.plans.clear();
  };

  const updateSlot = async (key: string, value: string) => {
    if (!dayPlan?.id) return;
    await db.plans.update(dayPlan.id, { [key]: value });
    pushToCloud()
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">
            Day {selectedDay}
            {dayPlan && (
              <span className="ml-2 text-base font-normal text-slate-400">
                {dayPlan.date} · {dayPlan.dayOfWeek}
              </span>
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ExcelImport />
          <button
            onClick={clearPlanner}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-900/60 hover:bg-red-800 border border-red-700/60 text-red-200 text-sm font-medium transition"
          >
            <Trash2 size={15} />
            Clear Planner
          </button>
          <button
            onClick={() => setSelectedDay(d => Math.max(1, d - 1))}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            ← Prev
          </button>
          <button
            onClick={() => setSelectedDay(d => Math.min(daysInMonth, d + 1))}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={month}
          onChange={e => {
            setMonth(Number(e.target.value));
            setSelectedDay(1);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i}>
              {new Date(2026, i, 1).toLocaleString('en-ZA', { month: 'long' })}
            </option>
          ))}
        </select>

        <input
          type="number"
          value={year}
          onChange={e => {
            setYear(Number(e.target.value));
            setSelectedDay(1);
          }}
          className="w-24 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2">
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => (
          <button
            key={d}
            onClick={() => setSelectedDay(d)}
            className={`shrink-0 w-9 h-9 rounded-lg text-xs font-mono font-bold transition ${
              d === selectedDay
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:border-slate-600'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {!dayPlan ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-700 text-center text-slate-400">
          No plan for Day {selectedDay} yet. Import your Excel file or add a plan.
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {SLOTS.map(slot => {
              const isActive = nowMinutes >= slot.start && nowMinutes < slot.end;
              return (
                <div
                  key={slot.key}
                  className={`group p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center gap-2 md:gap-6 ${
                    isActive
                      ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-950/30'
                      : 'bg-slate-900 border-slate-800 hover:border-emerald-700/60'
                  }`}
                >
                  <div className="md:w-48 shrink-0">
                    <div className={`font-mono text-xs ${isActive ? 'text-emerald-300 font-bold' : 'text-emerald-400'}`}>
                      {slot.label} {isActive && '• NOW'}
                    </div>
                    <div className="text-[11px] text-slate-500 uppercase tracking-wider">{slot.tag}</div>
                  </div>
                  <input
                    key={`${dayPlan.id}-${slot.key}`}
                    type="text"
                    defaultValue={(dayPlan as any)[slot.key] || ''}
                    onBlur={(e) => updateSlot(slot.key, e.target.value)}
                    placeholder="Add activity..."
                    className="flex-1 bg-transparent border-b border-transparent focus:border-emerald-500 outline-none py-1 text-sm text-slate-100 placeholder:text-slate-600"
                  />
                  await pushToCloud();
                </div>
              );
            })}
          </div>

          {/* ONE Daily Check-in card */}
          <div className="mt-4 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex flex-wrap gap-6">
              {[
                { key: 'studyDone', label: 'Study Done' },
                { key: 'gymDone', label: 'Gym Done' },
                { key: 'growthReDone', label: 'Growth/RE Done' },
              ].map(item => (
                <label key={item.key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean((dayPlan as any)[item.key])}
                    onChange={async (e) => {
                      if (!dayPlan?.id) return;
                      await db.plans.update(dayPlan.id, { [item.key]: e.target.checked });
                      pushToCloud()
                    }}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  {item.label}
                </label>
              ))}
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">Notes</div>
              <input
                type="text"
                key={`notes-${dayPlan.id}`}
                defaultValue={(dayPlan as any).notes || ''}
                onBlur={async (e) => {
                  if (!dayPlan?.id) return;
                  await db.plans.update(dayPlan.id, { notes: e.target.value });
                }}
                placeholder="Add notes for the day..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}