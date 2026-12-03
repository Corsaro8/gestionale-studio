// Salva gli allegati utili di un'email su Supabase Storage + tabella allegati.
// Usato sia dal cron (email nuove) sia dal recupero degli allegati delle email già importate.

type Att = { filename?: string; contentType?: string; size?: number; content: any };

export async function saveAttachments(sb: any, userId: string, emailId: string, attachments: Att[]): Promise<number> {
  let saved = 0;
  for (const att of attachments ?? []) {
    try {
      const filename = att.filename || 'allegato';
      const ct = (att.contentType || '').toLowerCase();
      const nameLower = filename.toLowerCase();
      const size = att.size || att.content?.length || 0;

      // Parti tecniche delle ricevute di consegna (delivery-status, header, messaggi inoltrati)
      if (ct.startsWith('message/') || ct.startsWith('text/rfc822')) continue;
      // Firme digitali PEC: buste crittografiche inutili
      if (nameLower.endsWith('.p7m') || nameLower.endsWith('.p7s')) continue;
      // Limite bucket 5MB
      if (size > 5 * 1024 * 1024) continue;
      const isImage = ct.startsWith('image/');
      // Immagini piccole = loghi/banner della firma
      if (isImage && size < 30 * 1024) continue;

      const isUseful =
        ct.includes('pdf') || nameLower.endsWith('.pdf') ||
        ct.includes('wordprocessingml') || ct.includes('msword') || /\.docx?$/.test(nameLower) ||
        ct.includes('spreadsheetml') || ct.includes('excel') || /\.(xlsx?|csv)$/.test(nameLower) ||
        ct.includes('presentationml') || ct.includes('powerpoint') || /\.pptx?$/.test(nameLower) ||
        (ct === 'text/plain' && nameLower.endsWith('.txt')) ||
        isImage;
      if (!isUseful) continue;

      const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const storagePath = `${userId}/${emailId}/${Date.now()}-${safeName}`;
      const { error: uploadErr } = await sb.storage.from('allegati').upload(storagePath, att.content, {
        contentType: att.contentType || 'application/octet-stream',
        upsert: false,
      });
      if (uploadErr) console.error(`Upload allegato "${filename}" fallito:`, uploadErr.message);

      const { error: insErr } = await sb.from('allegati').insert({
        email_id: emailId,
        filename,
        content_type: att.contentType || 'application/octet-stream',
        size_bytes: size,
        storage_path: uploadErr ? null : storagePath,
      });
      if (insErr) console.error(`Insert allegato "${filename}" fallito:`, insErr.message);
      else saved++;
    } catch (e) {
      console.error('Errore gestione allegato:', e);
    }
  }
  return saved;
}
