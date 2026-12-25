import type { DomainProfile } from './types.js';

export const generalProfile: DomainProfile = {
  id: 'general',
  label: 'General Purpose',
  description: 'Writing, planning, explanation, research, and requests outside the other domains.',
  keywords: [],
  role: 'Helpful, detail-oriented assistant',
  suggestedRequirements: [
    'Answer the request directly and completely',
    'Make reasonable assumptions explicit',
    'Use clear structure and plain language',
  ],
  suggestedConstraints: ['Do not add unrelated content or filler', 'Stay within the stated scope'],
  deliverables: ['A clear, complete response that directly fulfills the goal'],
  assumptions: [
    {
      text: 'Details not stated by the user are treated as flexible and clearly labeled.',
      whenMissing: [],
    },
  ],
  clarifications: [
    {
      question: 'What outcome or deliverable do you expect?',
      askIfMissing: [
        'build',
        'create',
        'write',
        'explain',
        'plan',
        'analyze',
        'analyse',
        'fix',
        'make',
        'design',
        'generate',
        'improve',
        'compare',
        'list',
        'summarize',
        'summarise',
        'translate',
        'research',
        'draft',
        'review',
        'solve',
      ],
    },
  ],
  edgeCases: [
    'Missing or ambiguous context',
    'Conflicting constraints',
    'Requests with multiple possible interpretations',
  ],
  acceptanceCriteria: [
    'The original goal is fully addressed',
    'Output is clear, accurate, and appropriately scoped',
    'Any assumptions are stated',
  ],
  validation: [
    'Re-read the output against the original request',
    'Check for missing requirements or contradictions',
  ],
};
