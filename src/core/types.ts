import type { DomainId } from '../domains/ids.js';
import type { CompiledPrompt } from './schema.js';

export interface AnalyzedRequest {
  originalInput: string;
  goal: string;
  context: string[];
  requirements: string[];
  constraints: string[];
}

export interface ClassificationResult {
  domain: DomainId;
  relatedDomains: DomainId[];
  scores: Partial<Record<DomainId, number>>;
}

export interface CompilationDiagnostics {
  warnings: string[];
  clarificationQuestions: string[];
}

export interface CompileResult {
  prompt: CompiledPrompt;
  diagnostics: CompilationDiagnostics;
}

export interface PromptEnrichment {
  role?: string;
  suggestedRequirements: string[];
  suggestedConstraints: string[];
  deliverables: string[];
  assumptions: string[];
  edgeCases: string[];
  acceptanceCriteria: string[];
  validation: string[];
  clarificationQuestions: string[];
}
