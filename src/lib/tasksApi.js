import { supabase } from './supabase';

const TABLE = 'tasks';

function ensureClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }
  return supabase;
}

export async function fetchTasks(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from(TABLE)
    .select('id, user_id, title, quadrant, is_completed, position, created_at')
    .eq('user_id', userId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function insertTask({ userId, title, quadrant, position }) {
  const client = ensureClient();
  const { data, error } = await client
    .from(TABLE)
    .insert({
      user_id: userId,
      title,
      quadrant,
      is_completed: false,
      position,
    })
    .select('id, user_id, title, quadrant, is_completed, position, created_at')
    .single();

  if (error) throw error;
  return data;
}

export async function updateTaskRecord(taskId, userId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from(TABLE)
    .update(patch)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('id, user_id, title, quadrant, is_completed, position, created_at')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTaskRecord(taskId, userId) {
  const client = ensureClient();
  const { error } = await client
    .from(TABLE)
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function persistTaskPositions(userId, updates) {
  if (!updates.length) return;
  const client = ensureClient();

  const results = await Promise.all(
    updates.map(({ id, quadrant, position }) =>
      client
        .from(TABLE)
        .update({ quadrant, position })
        .eq('id', id)
        .eq('user_id', userId)
    )
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw failed.error;
  }
}
