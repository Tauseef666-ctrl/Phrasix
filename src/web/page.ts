import { listDomainProfiles } from '../domains/registry.js';
import { LEVELS } from '../core/schema.js';
import { PRODUCT_NAME, TAGLINE } from '../identity.js';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderPage(): string {
  const domainOptions = listDomainProfiles()
    .map(
      (profile) =>
        `<option value="${escapeHtml(profile.id)}">${escapeHtml(profile.label)} (${escapeHtml(profile.id)})</option>`,
    )
    .join('\n          ');
  const levelOptions = LEVELS.map(
    (level) =>
      `<option value="${level}"${level === 'standard' ? ' selected' : ''}>${level}</option>`,
  ).join('\n          ');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(PRODUCT_NAME)} — ${escapeHtml(TAGLINE)}</title>
    <style>
      :root { color-scheme: dark; --bg: #0f172a; --panel: #172033; --border: #334155; --text: #e2e8f0; --muted: #94a3b8; --accent: #6366f1; }
      * { box-sizing: border-box; }
      body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
      main { max-width: 900px; margin: 0 auto; padding: 2rem 1rem 3rem; }
      h1 { margin: 0 0 .25rem; font-size: clamp(1.75rem, 5vw, 2.5rem); }
      p.tagline { margin: 0 0 1.5rem; color: var(--muted); }
      form, section { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 1rem; margin-bottom: 1rem; }
      label { display: block; font-size: .875rem; color: var(--muted); margin-bottom: .35rem; }
      textarea { width: 100%; min-height: 7rem; resize: vertical; }
      textarea, select, button, pre { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--border); border-radius: 8px; }
      textarea, select { padding: .6rem; width: 100%; }
      .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: .75rem; margin-top: .75rem; }
      .actions { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; margin-top: 1rem; }
      button { padding: .6rem 1rem; cursor: pointer; background: var(--accent); border-color: var(--accent); font-weight: 600; }
      button.secondary { background: var(--bg); border-color: var(--border); font-weight: 400; }
      button:disabled { opacity: .6; cursor: wait; }
      #status { color: var(--muted); font-size: .9rem; }
      #status.error { color: #fca5a5; }
      pre { margin: 0; padding: 1rem; white-space: pre-wrap; overflow-wrap: anywhere; min-height: 3rem; }
      h2 { font-size: 1rem; margin: 0 0 .5rem; }
      [hidden] { display: none !important; }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(PRODUCT_NAME)}</h1>
      <p class="tagline">${escapeHtml(TAGLINE)} — local-only prompt compiler. Nothing leaves this machine.</p>
      <form id="compile-form">
        <label for="input">Describe what you want to build or create</label>
        <textarea id="input" name="input" required placeholder="Build a portfolio website with hero, projects, and contact sections using React and TypeScript."></textarea>
        <div class="row">
          <div>
            <label for="level">Level</label>
            <select id="level" name="level">
          ${levelOptions}
            </select>
          </div>
          <div>
            <label for="domain">Domain</label>
            <select id="domain" name="domain">
              <option value="">Auto-detect</option>
              ${domainOptions}
            </select>
          </div>
          <div>
            <label for="format">Format</label>
            <select id="format" name="format">
              <option value="markdown" selected>markdown</option>
              <option value="json">json</option>
            </select>
          </div>
        </div>
        <div class="actions">
          <button type="submit" id="compile-button">Compile prompt</button>
          <span id="status" role="status" aria-live="polite"></span>
        </div>
      </form>
      <section id="diagnostics-section" hidden>
        <h2>Diagnostics</h2>
        <pre id="diagnostics"></pre>
      </section>
      <section>
        <h2>Compiled prompt</h2>
        <div class="actions" style="margin-top: 0; margin-bottom: .75rem">
          <button type="button" class="secondary" id="copy-button" disabled>Copy</button>
        </div>
        <pre id="output" aria-live="polite"></pre>
      </section>
    </main>
    <script>
      const form = document.getElementById('compile-form');
      const status = document.getElementById('status');
      const output = document.getElementById('output');
      const diagnostics = document.getElementById('diagnostics');
      const diagnosticsSection = document.getElementById('diagnostics-section');
      const copyButton = document.getElementById('copy-button');
      const compileButton = document.getElementById('compile-button');

      function setStatus(message, isError) {
        status.textContent = message;
        status.className = isError ? 'error' : '';
      }

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = {
          input: document.getElementById('input').value,
          level: document.getElementById('level').value,
          format: document.getElementById('format').value,
        };
        const domain = document.getElementById('domain').value;
        if (domain) payload.domain = domain;

        compileButton.disabled = true;
        setStatus('Compiling…', false);
        try {
          const response = await fetch('/api/compile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || 'Compilation failed.');
          output.textContent = data.output || '';
          copyButton.disabled = !data.output;
          diagnostics.textContent = data.diagnostics?.text || '';
          diagnosticsSection.hidden = !data.diagnostics?.text;
          setStatus('Compiled.', false);
        } catch (error) {
          setStatus(error instanceof Error ? error.message : String(error), true);
        } finally {
          compileButton.disabled = false;
        }
      });

      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(output.textContent || '');
          setStatus('Copied to clipboard.', false);
        } catch {
          setStatus('Could not copy; select the output manually.', true);
        }
      });
    </script>
  </body>
</html>
`;
}
