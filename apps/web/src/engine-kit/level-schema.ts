import { z } from 'zod';

const localized = z.object({ ro: z.string().min(1), en: z.string().min(1) }).strict();
const anchor = z.string().min(1);

export const hintTrigger = z.union([
  z.object({ idleMs: z.number().int().min(3000).max(60000) }).strict(),
  z.object({ failedRuns: z.number().int().min(1).max(10) }).strict(),
  z.object({ movesWithoutSuccess: z.number().int().min(1).max(40) }).strict(),
]);

export const demoSpec = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ghost-tap'), target: anchor, repeat: z.number().int().min(1).max(3) }).strict(),
  z.object({ kind: z.literal('ghost-drag'), from: anchor, to: anchor }).strict(),
  z.object({ kind: z.literal('ghost-program'), commands: z.array(z.string()).min(1).max(8), thenTap: anchor }).strict(),
]);

export const levelEnvelope = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z]+-\d{2}$/),
  gameId: z.string().regex(/^[a-z0-9-]+$/),
  engine: z.string().regex(/^[a-z][a-z0-9-]*$/),
  order: z.number().int().min(1),
  access: z.enum(['free', 'plus']),
  title: localized,
  ageBand: z.enum(['3-6', '7-10']),
  grades: z.array(z.enum(['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare',
    'clasa-1', 'clasa-2', 'clasa-3', 'clasa-4'])).min(1),
  subject: z.enum(['orientare-spatiala', 'numeratie', 'adunare-egalitate',
    'siruri-numerice', 'limba-romana', 'modele-secvente']),
  competencies: z.array(z.object({ ref: z.string(), alignment: z.enum(['direct', 'proposed']) }).strict()).min(1),
  difficulty: z.number().int().min(1).max(5),
  pedagogy: z.object({ objective: localized, newConcept: localized, buildsOn: localized }).strict(),
  instruction: z.object({ text: localized, voice: z.string() }).strict(),
  demo: demoSpec.nullable(),
  hints: z.array(z.object({ trigger: hintTrigger, text: localized, voice: z.string(), highlight: anchor }).strict()).min(1).max(3),
  success: z.object({ voice: z.string(), sticker: z.string().regex(/^[a-z-]+\/[a-z]+$/) }).strict(),
  config: z.unknown(),
  verified: z.unknown().optional(),
}).strict();
