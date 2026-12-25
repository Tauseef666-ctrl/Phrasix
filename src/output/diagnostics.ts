import type { CompilationDiagnostics } from '../core/types.js';

export function renderDiagnostics(diagnostics: CompilationDiagnostics): string {
  const lines: string[] = [];
  if (diagnostics.warnings.length > 0) {
    lines.push('Warnings:', ...diagnostics.warnings.map((item) => `- ${item}`), '');
  }
  if (diagnostics.clarificationQuestions.length > 0) {
    lines.push(
      'Clarification questions:',
      ...diagnostics.clarificationQuestions.map((item) => `- ${item}`),
      '',
    );
  }
  return lines.length > 0 ? `${lines.join('\n').trimEnd()}\n` : '';
}
