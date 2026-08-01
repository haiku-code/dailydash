/**
 * The Workshop tab.
 *
 * Deliberately empty in the repo: it renders whatever is in `workshop.local.md`
 * at the project root, and that file is gitignored. Notes, steps and prompts
 * are handed out separately and stay out of version control, so the codebase
 * an agent reads here is only ever the app itself.
 *
 * No file, no tab content. That is the expected state of a fresh clone.
 */

const PLACEHOLDER = `
  <div class="workshop-empty">
    <h2>Nothing loaded</h2>
    <p>
      This tab renders <code>workshop.local.md</code> from the project root.
      Drop the file in and reload.
    </p>
  </div>`;

function renderMarkdown(source: string): string {
  const escaped = source
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/^- (.*)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^(?!<[hul])(.+)$/gm, '<p>$1</p>');
}

export async function loadWorkshopPanel(): Promise<string> {
  try {
    const response = await fetch('/workshop.local.md', { cache: 'no-store' });
    if (!response.ok) return PLACEHOLDER;
    const text = await response.text();
    if (!text.trim() || text.trimStart().startsWith('<!doctype')) return PLACEHOLDER;
    return `<div class="workshop">${renderMarkdown(text)}</div>`;
  } catch {
    return PLACEHOLDER;
  }
}
