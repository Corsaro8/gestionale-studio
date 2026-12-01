// Preset IMAP+SMTP per i principali provider PEC italiani.
// Fonti ufficiali verificate 2026.

import type { ProviderPEC } from './types';

export interface PECPreset {
  label: string;
  imap_host: string;
  imap_port: number;
  smtp_host: string;
  smtp_port: number;
  encryption: 'ssl' | 'starttls';
  nota?: string;
}

export const PEC_PRESETS: Record<ProviderPEC, PECPreset> = {
  aruba: {
    label: 'Aruba PEC',
    imap_host: 'imaps.pec.aruba.it',
    imap_port: 993,
    smtp_host: 'smtps.pec.aruba.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  legalmail: {
    label: 'Legalmail (InfoCert)',
    imap_host: 'mbox.cert.legalmail.it',
    imap_port: 993,
    smtp_host: 'sendm.cert.legalmail.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  infocert: {
    label: 'InfoCert',
    imap_host: 'mbox.cert.legalmail.it',
    imap_port: 993,
    smtp_host: 'sendm.cert.legalmail.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  postecert: {
    label: 'PosteCert',
    imap_host: 'postacert.poste.it',
    imap_port: 993,
    smtp_host: 'postacert.poste.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  namirial: {
    label: 'Namirial PEC',
    imap_host: 'imap.sicurezzapostale.it',
    imap_port: 993,
    smtp_host: 'smtp.sicurezzapostale.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  register: {
    label: 'Register.it PEC',
    imap_host: 'imaps.pec.register.it',
    imap_port: 993,
    smtp_host: 'smtps.pec.register.it',
    smtp_port: 465,
    encryption: 'ssl',
  },
  altro: {
    label: 'Altro (configurazione manuale)',
    imap_host: '',
    imap_port: 993,
    smtp_host: '',
    smtp_port: 465,
    encryption: 'ssl',
    nota: 'Inserisci host IMAP e SMTP manualmente',
  },
};

export function detectPECProvider(email: string): ProviderPEC | null {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  if (domain.includes('aruba')) return 'aruba';
  if (domain.includes('legalmail')) return 'legalmail';
  if (domain.includes('infocert') || domain.includes('legalmail')) return 'infocert';
  if (domain.includes('poste')) return 'postecert';
  if (domain.includes('namirial') || domain.includes('sicurezzapostale')) return 'namirial';
  if (domain.includes('register')) return 'register';
  return null;
}
