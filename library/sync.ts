import { createClient } from '@supabase/supabase-js';
import { db } from './db';

const STATE_ID = 'master-planner';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Supabase env vars are missing. Check Vercel Environment Variables.');
  }

  return createClient(url, key);
}

export async function pushToCloud() {
  const supabase = getSupabase();

  const data = {
    plans: await db.plans.toArray(),
    habits: await db.habits.toArray(),
    habitDays: await db.habitDays.toArray(),
    finances: await db.finances.toArray(),
    reviews: await db.reviews.toArray(),
  };

  const { error } = await supabase
    .from('planner_state')
    .upsert({ id: STATE_ID, data, updated_at: new Date().toISOString() });

  if (error) console.error('Push error:', error);
}

export async function pullFromCloud() {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('planner_state')
    .select('data')
    .eq('id', STATE_ID)
    .single();

  if (error || !data?.data) return false;

  const d = data.data;

  await db.transaction(
    'rw',
    db.plans,
    db.habits,
    db.habitDays,
    db.finances,
    db.reviews,
    async () => {
      await db.plans.clear();
      await db.habits.clear();
      await db.habitDays.clear();
      await db.finances.clear();
      await db.reviews.clear();

      if (d.plans?.length) await db.plans.bulkPut(d.plans);
      if (d.habits?.length) await db.habits.bulkPut(d.habits);
      if (d.habitDays?.length) await db.habitDays.bulkPut(d.habitDays);
      if (d.finances?.length) await db.finances.bulkPut(d.finances);
      if (d.reviews?.length) await db.reviews.bulkPut(d.reviews);
    }
  );

  return true;
}