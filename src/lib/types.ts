// Tipi condivisi dell'app

export type Categoria =
  | 'pec_enti'
  | 'documenti'
  | 'consulenza'
  | 'scadenza_fiscale'
  | 'amministrazione'
  | 'nuovo_cliente'
  | 'spam'
  | 'altro';

export type Urgenza = 'alta' | 'media' | 'bassa';

export type StatoEmail =
  | 'nuovo'
  | 'in_corso'
  | 'in_attesa'
  | 'risposto'
  | 'archiviato'
  | 'delegato';

export type StatoTask =
  | 'da_fare'
  | 'in_lavorazione'
  | 'in_attesa'
  | 'pronto'
  | 'chiuso';

export type TipoAccount = 'imap' | 'pec';

export type ProviderPEC =
  | 'aruba'
  | 'legalmail'
  | 'infocert'
  | 'postecert'
  | 'namirial'
  | 'register'
  | 'altro';

export interface EmailAccount {
  id: string;
  user_id: string;
  nome: string;
  tipo: TipoAccount;
  provider: string | null;
  email: string;
  imap_host: string;
  imap_port: number;
  smtp_host: string;
  smtp_port: number;
  encryption: 'ssl' | 'starttls' | 'none';
  password_encrypted: string;
  attivo: boolean;
  last_sync_at: string | null;
  last_uid_seen: number;
  sync_interval_minutes: number;
  historical_import_done: boolean;
  historical_import_until: string | null;
}

export interface Classificazione {
  categoria: Categoria;
  urgenza: Urgenza;
  cliente_nome: string | null;
  cliente_piva: string | null;
  sintesi: string;
  azione_suggerita: string | null;
  scadenza_estratta: string | null;    // ISO date
  importi_estratti: { voce: string; importo: number }[];
  task_suggerito: {
    titolo: string;
    scadenza: string | null;
  } | null;
  risposta_richiesta: boolean;
  motivazione: string;
}

export interface StyleProfile {
  apertura: string;         // "Ciao <nome>,"
  chiusura: string;         // "A presto, Maurizio"
  firma: string;
  tono: string;             // "cordiale, diretto"
  lunghezza_media_parole: number;
  frasi_ricorrenti: string[];
  evita: string[];
}

export interface ParsedEmailBasic {
  messageId?: string;
  uid: number;
  subject: string;
  from: { name?: string; address: string };
  to: string[];
  cc: string[];
  date: Date;
  bodyPlain: string;
  bodyHtml: string;
  attachments: {
    filename: string;
    contentType: string;
    size: number;
    content: Buffer;
  }[];
}
