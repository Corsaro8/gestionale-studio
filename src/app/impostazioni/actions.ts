'use server';

import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { encryptPassword } from '@/lib/crypto';
import { PEC_PRESETS } from '@/lib/pec-providers';
import type { ProviderPEC } from '@/lib/types';

export async function addEmailAccount(formData: FormData) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('unauthorized');

  const tipo = formData.get('tipo') as 'imap' | 'pec';
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const nome = (formData.get('nome') as string) || email;
  let imap_host = (formData.get('imap_host') as string) || '';
  let imap_port = parseInt((formData.get('imap_port') as string) || '993', 10);
  let smtp_host = (formData.get('smtp_host') as string) || '';
  let smtp_port = parseInt((formData.get('smtp_port') as string) || '465', 10);
  let encryption = (formData.get('encryption') as 'ssl'|'starttls'|'none') || 'ssl';
  const provider = (formData.get('provider') as string) || null;

  // Se è PEC con provider noto, auto-fill
  if (tipo === 'pec' && provider && provider !== 'altro') {
    const preset = PEC_PRESETS[provider as ProviderPEC];
    if (preset) {
      imap_host = preset.imap_host;
      imap_port = preset.imap_port;
      smtp_host = preset.smtp_host;
      smtp_port = preset.smtp_port;
      encryption = preset.encryption;
    }
  }

  const { error } = await sb.from('email_accounts').insert({
    user_id: user.id,
    nome,
    tipo,
    provider,
    email,
    imap_host,
    imap_port,
    smtp_host,
    smtp_port,
    encryption,
    password_encrypted: encryptPassword(password),
    attivo: true,
  });
  if (error) throw new Error(error.message);

  revalidatePath('/impostazioni');
}

export async function deleteEmailAccount(id: string) {
  const sb = await supabaseServer();
  await sb.from('email_accounts').delete().eq('id', id);
  revalidatePath('/impostazioni');
}
