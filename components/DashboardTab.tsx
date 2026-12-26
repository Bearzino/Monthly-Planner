'use client';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../library/db';

export default function DashboardTab() {
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const habitDays = useLiveQuery(() => db.habitDays.toArray(), []);
  const finances = useLiveQuery(() => db.finances.toArray(), []);

  const studyDays = (plans ?? []).filter(p => p.slot_0415 || p.slot_0530).length;
  const gymDone = (habitDays ?? []).filter(h => h.gym).length;
  const wakeDone = (habitDays ?? []).filter(h => h.wake).length;
  const totalScore = (habitDays ?? []).reduce((s, h) => s + (h.score || 0), 0);

  const income = (finances ?? []).filter(f => f.type === 'income').reduce((s, f) => s + f.amount, 0);
  const expense = (finances ?? []).filter(f => f.type === 'expense').reduce((s, f) => s + f.amount, 0);
  const net = income - expense;

  const sections = [
    {
      title: 'Education',
      items: [
        { label: 'Study Days', value: `${studyDays} / ${plans?.length ?? 31}`, target: 'Daily' },
        { label: 'Maths/P.Sciences Target', value: '20–25h each', target: 'Monthly' },
        { label: 'Tests Completed', value: '4+', target: 'Monthly' },
      ],
    },
    {
      title: 'Fitness',
      items: [
        { label: 'Gym Sessions Done', value: `${gymDone}`, target: '16–20' },
        { label: 'Wake 04:00 Done', value: `${wakeDone}`, target: 'Daily' },
      ],
    },
    {
      title: 'Growth Connect',
      items: [
        { label: 'New Prospects', value: 'Track in habits', target: '50' },
        { label: 'Meetings', value: 'Track in habits', target: '8' },
        { label: 'Revenue Target', value: 'R5,000+', target: 'Monthly' },
      ],
    },
    {
      title: 'Real Estate',
      items: [
        { label: 'Buyer/Seller Leads', value: 'Track in habits', target: '50' },
        { label: 'Appointments', value: 'Track in habits', target: '8' },
        { label: 'Commission Pipeline', value: 'R10,000+', target: 'Monthly' },
      ],
    },
    {
      title: 'Personal Finance',
      items: [
        { label: 'Total Income', value: `R ${income.toFixed(2)}`, target: 'R10,000+' },
        { label: 'Total Expenses', value: `R ${expense.toFixed(2)}`, target: '—' },
        { label: 'Net Position', value: `R ${net.toFixed(2)}`, target: 'Positive' },
      ],
    },
    {
      title: 'Habit Consistency',
      items: [
        { label: 'Total Habit Score', value: `${totalScore}`, target: `${(habitDays?.length ?? 0) * 8}` },
      ],
    },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Monthly Dashboard</h2>
      <div className="grid md:grid-cols-2 gap-5">
        {sections.map(sec => (
          <div key={sec.title} className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <h3 className="text-emerald-400 font-bold text-sm uppercase tracking-wider mb-4">{sec.title}</h3>
            <div className="space-y-2.5">
              {sec.items.map(item => (
                <div key={item.label} className="flex justify-between items-center text-sm border-b border-slate-800/60 pb-1.5">
                  <span className="text-slate-300">{item.label}</span>
                  <div className="text-right">
                    <div className="font-bold">{item.value}</div>
                    <div className="text-[10px] text-slate-500">Target: {item.target}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}