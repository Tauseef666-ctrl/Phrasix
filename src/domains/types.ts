import type { DomainId } from './ids.js';

export interface ClarificationRule {
  question: string;
  askIfMissing: string[];
}

export interface AssumptionRule {
  text: string;
  whenMissing: string[];
}

export interface DomainProfile {
  id: DomainId;
  label: string;
  description: string;
  keywords: string[];
  role: string;
  suggestedRequirements: string[];
  suggestedConstraints: string[];
  deliverables: string[];
  assumptions: AssumptionRule[];
  clarifications: ClarificationRule[];
  edgeCases: string[];
  acceptanceCriteria: string[];
  validation: string[];
}
