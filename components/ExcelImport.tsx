'use client';
import * as XLSX from 'xlsx';
import { db } from '../library/db';

function excelDateToISO(val: any): string {
  if (!val) return '';
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return s;
}

function clean(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getVal(row: any, keys: string[]): string {
  const map: Record<string, any> = {};
  for (const k of Object.keys(row)) map[clean(k)] = row[k];
  for (const k of keys) {
    const v = map[clean(k)];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
  return '';
}

function isChecked(v: any): boolean {
  const s = String(v ?? '').trim();
  return s === '☑' || s.toLowerCase() === 'true' || s === '1' || s === 'yes';
}

export default function ExcelImport() {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { cellDates: true });
    const messages: string[] = [];

    // 1. 30-Day Planner
    const plannerSheet = wb.Sheets['30-Day Planner'];
    if (plannerSheet) {
      const rows: any[] = XLSX.utils.sheet_to_json(plannerSheet, { defval: '' });
      await db.plans.clear();

      const mapped = rows
        .map((r, index) => {
          const date = excelDateToISO(getVal(r, ['Date']));
          let day = Number(getVal(r, ['Day']));
          // Fix: Day 31 row has "30" in column A; derive day from date if duplicate/valid
          if (date) {
            const dNum = new Date(date).getDate();
            if (!isNaN(dNum) && dNum > 0) day = dNum;
          }
          if (!day) day = index + 1;

          return {
            day,
            date,
            dayOfWeek: date
  ? new Date(date + 'T12:00:00').toLocaleDateString('en-ZA', { weekday: 'long' })
  : getVal(r, ['Day of Week']),
            slot_0400: getVal(r, ['04:00–04:15', '04:00-04:15']),
            slot_0415: getVal(r, ['04:15–05:15 Study', '04:15-05:15 Study']),
            slot_0515: getVal(r, ['05:15–05:30', '05:15-05:30']),
            slot_0530: getVal(r, ['05:30–06:15 Study', '05:30-06:15 Study']),
            slot_0615: getVal(r, ['06:15–06:45', '06:15-06:45']),
            slot_0645: getVal(r, ['06:45–07:45', '06:45-07:45']),
            slot_0800: getVal(r, ['08:00–18:00', '08:00-18:00']),
            slot_1800: getVal(r, ['18:00–19:00', '18:00-19:00']),
            slot_1900: getVal(r, ['19:00–20:00 Gym', '19:00-20:00 Gym']),
            slot_2000: getVal(r, ['20:00–20:30', '20:00-20:30']),
            slot_2030: getVal(r, ['20:30–21:00 Income Block', '20:30-21:00 Income Block']),
            slot_2100: getVal(r, ['21:00–21:30', '21:00-21:30']),
            sleep: getVal(r, ['Sleep 21:30', 'Sleep']),
            studyDone: isChecked(getVal(r, ['Study Done'])),
            gymDone: isChecked(getVal(r, ['Gym Done'])),
            growthReDone: isChecked(getVal(r, ['Growth/RE Done'])),
            notes: getVal(r, ['Notes']),
          };
        })
        .filter(r => r.date || r.day > 0);

      await db.plans.bulkPut(mapped);
      messages.push(`${mapped.length} days`);
    }

    // 2. Habit Tracker (daily row checkboxes)
    const habitSheet = wb.Sheets['Habit Tracker'];
    if (habitSheet) {
      const rows: any[] = XLSX.utils.sheet_to_json(habitSheet, { defval: '' });
      await db.habitDays.clear();
      const mapped = rows
        .map(r => {
          const date = excelDateToISO(getVal(r, ['Date']));
          if (!date) return null;
          const wake = isChecked(getVal(r, ['Wake 04:00']));
          const study = isChecked(getVal(r, ['Study']));
          const work = isChecked(getVal(r, ['Work']));
          const gym = isChecked(getVal(r, ['Gym']));
          const growthRe = isChecked(getVal(r, ['Growth/RE']));
          const water = isChecked(getVal(r, ['Water']));
          const noSpend = isChecked(getVal(r, ['No unnecessary spending']));
          const sleep = isChecked(getVal(r, ['Sleep 21:30']));
          const score = [wake, study, work, gym, growthRe, water, noSpend, sleep].filter(Boolean).length;
          return {
            date,
            day: getVal(r, ['Day']),
            wake, study, work, gym, growthRe, water, noSpend, sleep,
            score,
            notes: getVal(r, ['Notes']),
          };
        })
        .filter(Boolean) as any[];
      await db.habitDays.bulkPut(mapped);
      messages.push(`${mapped.length} habit days`);
    }

    // 3. Financial Tracker (Date, Income Source, Description, Income (R), Expense (R), Notes)
    const financeSheet = wb.Sheets['Financial Tracker'];
    if (financeSheet) {
      const rows: any[] = XLSX.utils.sheet_to_json(financeSheet, { defval: '' });
      await db.finances.clear();
      const mapped: any[] = [];
      rows.forEach(r => {
        const date = excelDateToISO(getVal(r, ['Date']));
        if (!date) return;
        const income = Number(getVal(r, ['Income (R)', 'Income'])) || 0;
        const expense = Number(getVal(r, ['Expense (R)', 'Expense'])) || 0;
        const source = getVal(r, ['Income Source', 'Description']);
        const note = getVal(r, ['Notes']);
        if (income > 0) {
          mapped.push({ date, type: 'income', category: source || 'Income', amount: income, note });
        }
        if (expense > 0) {
          mapped.push({ date, type: 'expense', category: source || 'Expense', amount: expense, note });
        }
      });
      await db.finances.bulkPut(mapped);
      messages.push(`${mapped.length} finance entries`);
    }

    // 4. Weekly Review
    const reviewSheet = wb.Sheets['Weekly Review'];
    if (reviewSheet) {
      const rows: any[] = XLSX.utils.sheet_to_json(reviewSheet, { defval: '' });
      await db.reviews.clear();
      const mapped = rows
        .map(r => {
          const week = getVal(r, ['Week']);
          if (!week) return null;
          return {
            weekStart: week,
            wins: getVal(r, ['What Worked?']),
            challenges: getVal(r, ['What Needs Improvement?']),
            nextWeekFocus: `Study: ${getVal(r, ['Study Hours'])}h | Gym: ${getVal(r, ['Gym Sessions'])} | GC Prospects: ${getVal(r, ['Growth Connect Prospects'])} | RE Prospects: ${getVal(r, ['Real Estate Prospects'])} | Income: R${getVal(r, ['Total Income (R)'])}`,
          };
        })
        .filter(Boolean) as any[];
      await db.reviews.bulkPut(mapped);
      messages.push(`${mapped.length} weekly reviews`);
    }

    alert(`Imported: ${messages.join(', ') || 'No matching sheets found'}`);
  };

  return (
    <label className="cursor-pointer inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white text-sm">
      Import Excel (.xlsx)
      <input type="file" accept=".xlsx" onChange={handleFile} className="hidden" />
    </label>
  );
}