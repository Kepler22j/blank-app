// lead module — validate + persist a landing-page lead. Route → module → db.
import { z } from 'zod';
import { query } from '../../lib/db';
import { logger } from '../../lib/logger';

// Input contract (secure: strict lengths, PDPA consent required).
export const LeadInput = z.object({
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(1).max(100), // LINE id or phone
  ritual: z.enum(['alms', 'sangha_dana', 'release_fish', 'prayer', 'custom']).default('custom'),
  note: z.string().trim().max(500).optional(),
  consent: z.boolean().refine((v) => v === true, { message: 'PDPA consent required' }),
  source: z.string().trim().max(40).default('web'),
});
export type LeadInput = z.infer<typeof LeadInput>;

// Insert an already-validated lead (parameterized SQL — never string-concat).
export async function insertLead(data: LeadInput): Promise<{ id: string }> {
  const rows = await query<{ id: string }>(
    `INSERT INTO leads (name, contact, ritual, note, consent, source)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [data.name, data.contact, data.ritual, data.note ?? null, data.consent, data.source],
  );
  const id = rows[0]?.id;
  // Log non-PII only (no name/contact) for PDPA hygiene.
  logger.info({ leadId: id, ritual: data.ritual, source: data.source }, 'lead.created');
  return { id };
}

export async function createLead(input: unknown): Promise<{ id: string }> {
  return insertLead(LeadInput.parse(input));
}
