'use client';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../library/db';

export default function FinancesTab() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [income, setIncome] = useState('');
  const [expense, setExpense] = useState('');
  const [note, setNote] = useState('');

  const entries = useLiveQuery(() => db.finances.orderBy('date').reverse().toArray(), []);

  const totalIncome = (entries ?? []).filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = (entries ?? []).filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const net = totalIncome - totalExpense;

  const addEntry = async () => {
    const inc = parseFloat(income) || 0;
    const exp = parseFloat(expense) || 0;
    if (!date || (inc <= 0 && exp <= 0)) return;
    if (inc > 0) {
      await db.finances.add({
        date,
        type: 'income',
        category: source || description || 'Income',
        amount: inc,
        note: note.trim(),
      });
    }
    if (exp > 0) {
      await db.finances.add({
        date,
        type: 'expense',
        category: source || description || 'Expense',
        amount: exp,
        note: note.trim(),
        
      });
    }
    setSource('');
    setDescription('');
    setIncome('');
    setExpense('');
    setNote('');
  };

  const remove = async (id?: number) => {
    if (id != null) await db.finances.delete(id);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Financial Tracker</h2>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Total Income</div>
          <div className="text-xl font-bold text-emerald-400">R {totalIncome.toFixed(2)}</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Total Expenses</div>
          <div className="text-xl font-bold text-red-400">R {totalExpense.toFixed(2)}</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Net Position</div>
          <div className={`text-xl font-bold ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            R {net.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-6">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
        <input value={source} onChange={e => setSource(e.target.value)} placeholder="Income Source" className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
        <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
        <input value={income} onChange={e => setIncome(e.target.value)} placeholder="Income (R)" type="number" className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
        <input value={expense} onChange={e => setExpense(e.target.value)} placeholder="Expense (R)" type="number" className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
        <input value={note} onChange={e => setNote(e.target.value)} placeholder="Notes" className="px-3 py-2 rounded bg-slate-900 border border-slate-700 text-sm" />
      </div>

      <button onClick={addEntry} className="mb-6 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium">
        Add Entry
      </button>

      <div className="space-y-2">
        {(entries ?? []).map(e => (
          <div key={e.id} className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-lg text-sm">
            <div className="flex gap-3 flex-wrap items-center">
              <span className="font-mono text-slate-500">{e.date}</span>
              <span className={`px-2 py-0.5 rounded text-xs font-bold ${e.type === 'income' ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}`}>
                {e.type.toUpperCase()}
              </span>
              <span className="font-medium">{e.category}</span>
              <span>R {e.amount.toFixed(2)}</span>
              {e.note && <span className="text-slate-400">— {e.note}</span>}
            </div>
            <button onClick={() => remove(e.id)} className="text-red-400 text-xs">Delete</button>
          </div>
        ))}
        {(entries ?? []).length === 0 && <p className="text-slate-500">No entries yet.</p>}
      </div>
    </div>
  );
}