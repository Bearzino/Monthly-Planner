'use client';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../library/db';

export default function ReviewTab() {
  const reviews = useLiveQuery(() => db.reviews.orderBy('weekStart').toArray(), []);

  const [week, setWeek] = useState('Week 1');
  const [studyHours, setStudyHours] = useState('');
  const [gymSessions, setGymSessions] = useState('');
  const [gcProspects, setGcProspects] = useState('');
  const [reProspects, setReProspects] = useState('');
  const [totalIncome, setTotalIncome] = useState('');
  const [worked, setWorked] = useState('');
  const [improve, setImprove] = useState('');

  const saveReview = async () => {
    await db.reviews.add({
      weekStart: week,
      wins: worked,
      challenges: improve,
      nextWeekFocus: `Study: ${studyHours}h | Gym: ${gymSessions} | GC Prospects: ${gcProspects} | RE Prospects: ${reProspects} | Income: R${totalIncome}`,
    });
    setStudyHours(''); setGymSessions(''); setGcProspects(''); setReProspects(''); setTotalIncome('');
    setWorked(''); setImprove('');
  };

  const remove = async (id?: number) => {
    if (id != null) await db.reviews.delete(id);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Weekly Review</h2>

      <div className="grid md:grid-cols-2 gap-3 mb-6 p-4 rounded-xl bg-slate-900 border border-slate-800">
        <select value={week} onChange={e => setWeek(e.target.value)} className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm">
          {['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'].map(w => <option key={w}>{w}</option>)}
        </select>
        <input value={studyHours} onChange={e => setStudyHours(e.target.value)} placeholder="Study Hours" type="number" className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <input value={gymSessions} onChange={e => setGymSessions(e.target.value)} placeholder="Gym Sessions" type="number" className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <input value={gcProspects} onChange={e => setGcProspects(e.target.value)} placeholder="Growth Connect Prospects" type="number" className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <input value={reProspects} onChange={e => setReProspects(e.target.value)} placeholder="Real Estate Prospects" type="number" className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <input value={totalIncome} onChange={e => setTotalIncome(e.target.value)} placeholder="Total Income (R)" type="number" className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <textarea value={worked} onChange={e => setWorked(e.target.value)} placeholder="What Worked?" rows={2} className="md:col-span-2 px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <textarea value={improve} onChange={e => setImprove(e.target.value)} placeholder="What Needs Improvement?" rows={2} className="md:col-span-2 px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm" />
        <button onClick={saveReview} className="md:col-span-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium">
          Save Weekly Review
        </button>
      </div>

      <div className="space-y-3">
        {(reviews ?? []).map(r => (
          <div key={r.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="flex justify-between items-center mb-2">
              <span className="font-mono text-emerald-400 font-bold">{r.weekStart}</span>
              <button onClick={() => remove(r.id)} className="text-red-400 text-xs">Delete</button>
            </div>
            <p className="text-xs text-slate-400 mb-2">{r.nextWeekFocus}</p>
            <p className="text-sm"><b>What Worked:</b> {r.wins}</p>
            <p className="text-sm"><b>Improve:</b> {r.challenges}</p>
          </div>
        ))}
        {(reviews ?? []).length === 0 && <p className="text-slate-500">No weekly reviews yet.</p>}
      </div>
    </div>
  );
}