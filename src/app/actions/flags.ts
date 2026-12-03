'use server';

import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';

async function sb() {
  const s = await supabaseServer();
  const { data: { user } } = await s.auth.getUser();
  if (!user) throw new Error('unauthorized');
  return { s, user };
}

function refresh() {
  revalidatePath('/', 'layout');
}

export async function setTaskDone(id: string, done: boolean) {
  const { s, user } = await sb();
  await s.from('tasks').update(done
    ? { stato: 'chiuso', closed_at: new Date().toISOString(), closed_by: user.id }
    : { stato: 'da_fare', closed_at: null, closed_by: null }).eq('id', id);
  refresh();
}

export async function setTaskStar(id: string, on: boolean) {
  const { s } = await sb();
  await s.from('tasks').update({ importante: on }).eq('id', id);
  refresh();
}

export async function moveTask(id: string, stato: string) {
  const { s, user } = await sb();
  const closed = stato === 'chiuso';
  await s.from('tasks').update({ stato, closed_at: closed ? new Date().toISOString() : null, closed_by: closed ? user.id : null }).eq('id', id);
  refresh();
}

export async function setEmailStar(id: string, on: boolean) {
  const { s } = await sb();
  await s.from('emails').update({ importante: on }).eq('id', id);
  refresh();
}

export async function setEmailRead(id: string, letta: boolean) {
  const { s } = await sb();
  await s.from('emails').update({ letta }).eq('id', id);
  refresh();
}

export async function setScadenzaDone(id: string, done: boolean) {
  const { s } = await sb();
  await s.from('scadenze').update({ completata: done, completata_at: done ? new Date().toISOString() : null }).eq('id', id);
  refresh();
}
