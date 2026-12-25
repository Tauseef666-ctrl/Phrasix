import { z } from 'zod';

export const DOMAIN_IDS = [
  'software',
  'web',
  'frontend',
  'backend',
  'application',
  'design',
  'animation',
  'motion',
  '3d',
  'image',
  'video',
  'general',
] as const;

export const DomainIdSchema = z.enum(DOMAIN_IDS);

export type DomainId = (typeof DOMAIN_IDS)[number];
