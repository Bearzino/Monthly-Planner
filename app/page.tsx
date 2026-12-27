'use client';
import { useState, useEffect } from 'react';
import {
  Calendar, BarChart3, CheckSquare, Wallet, ClipboardCheck,
  Download, Upload, Clock
} from 'lucide-react';
import PlannerTab from '../components/PlannerTab';
import DashboardTab from '../components/DashboardTab';
import HabitsTab from '../components/HabitsTab';
import FinancesTab from '../components/FinancesTab';
import ReviewTab from '../components/ReviewTab';
import { pushToCloud, pullFromCloud } from '../library/sync';

const NAV = [
  { id: 'planner', label: '30-Day Planner', short: 'Planner', icon: Calendar },
  { id: 'dashboard', label: 'Monthly Dashboard', short: 'Dash', icon: BarChart3 },
  { id: 'habits', label: 'Habit Tracker', short: 'Habits', icon: CheckSquare },
  { id: 'finances', label: 'Financial Tracker', short: 'Money', icon: Wallet },
  { id: 'review', label: 'Weekly Review', short: 'Review', icon: ClipboardCheck },
];

export default function Home() {
  const [tab, setTab] = useState('planner');
  const [clock, setClock] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(now.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' }));
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);

    if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(console.error);
  }
  pullFromCloud()
  },
  
  
  []);

  const exportData = async () => {
    const { db } = await import('../library/db');
    const data = {
      plans: await db.plans.toArray(),
      habits: await db.habits.toArray(),
      finances: await db.finances.toArray(),
      reviews: await db.reviews.toArray(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { db } = await import('../library/db');
    const text = await file.text();
    const data = JSON.parse(text);
    if (data.plans) await db.plans.bulkPut(data.plans);
    if (data.habits) await db.habits.bulkPut(data.habits);
    if (data.finances) await db.finances.bulkPut(data.finances);
    if (data.reviews) await db.reviews.bulkPut(data.reviews);
    alert('Backup restored!');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-800 bg-slate-900/50 p-4">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-slate-950">30</div>
          <div>
            <h1 className="font-bold text-sm leading-tight">Master Planner</h1>
            <p className="text-[11px] text-slate-400">Local-first PWA</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5 flex-1">
          {NAV.map(item => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-slate-800 flex flex-col gap-2">
          <button onClick={exportData} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium">
            <Download size={15} /> Export Backup (.json)
          </button>
          <label className="flex cursor-pointer items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium">
            <Upload size={15} /> Restore Backup
            <input type="file" accept=".json" onChange={importJson} className="hidden" />
          </label>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur border-b border-slate-800 px-4 md:px-8 py-3 flex items-center justify-between">
          <span className="md:hidden font-bold text-emerald-400">30-Day Planner</span>
          <span className="hidden md:block text-sm text-slate-400">
            {NAV.find(n => n.id === tab)?.label}
          </span>
          <div className="flex items-center gap-2 text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-emerald-400">
            <Clock size={14} />
            {clock || '--:--'}
          </div>
          <button
             onClick={async () => {
           await pushToCloud();
           alert('Synced to cloud ☁️');
           }}
           className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-medium">
          ☁ Push
          </button>

         <button
         onClick={async () => {
         const ok = await pullFromCloud();
         alert(ok ? 'Pulled from cloud ⬇' : 'No cloud backup found');
         }}
         className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium">⬇ Pull
         </button>
         
          <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur border-b border-slate-800 px-4 md:px-8 py-3 flex items-center justify-between gap-2">
         <span className="md:hidden font-bold text-emerald-400">30-Day Planner</span>
         <span className="hidden md:block text-sm text-slate-400">
         {NAV.find(n => n.id === tab)?.label}
         </span>

  <div className="flex items-center gap-2">
    {/* Mobile Backup / Restore icons */}
    <button
      onClick={exportData}
      title="Export Backup (.json)"
      className="md:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800"
    >
      <Download size={16} />
    </button>
    <label
      title="Restore Backup (.json)"
      className="md:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 cursor-pointer"
    >
      <Upload size={16} />
      <input type="file" accept=".json" onChange={importJson} className="hidden" />
    </label>

    <div className="flex items-center gap-2 text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-emerald-400">
      <Clock size={14} />
      {clock || '--:--'}
    </div>
  </div>
</header>
        </header>

        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 overflow-y-auto max-w-5xl w-full mx-auto">
          {tab === 'planner' && <PlannerTab />}
          {tab === 'dashboard' && <DashboardTab />}
          {tab === 'habits' && <HabitsTab />}
          {tab === 'finances' && <FinancesTab />}
          {tab === 'review' && <ReviewTab />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur border-t border-slate-800 flex justify-around py-2">
        {NAV.map(item => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium ${
                active ? 'text-emerald-400' : 'text-slate-500'
              }`}
            >
              <Icon size={20} />
              {item.short}
            </button>
          );
        })}
      </nav>
    </div>
  );
}