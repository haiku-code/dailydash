import './styles.css';
import type { Brief } from '../types';
import { systemNow } from '../clock';
import { renderBrief, type ViewSettings } from './render';
import { loadWorkshopPanel } from './workshop';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

interface BriefResponse {
  brief: Brief | null;
  settings: ViewSettings;
}

async function getBrief(): Promise<BriefResponse> {
  const response = await fetch('/api/brief', { cache: 'no-store' });
  if (!response.ok) throw new Error(`/api/brief responded ${response.status}`);
  return (await response.json()) as BriefResponse;
}

function showTab(name: 'brief' | 'workshop'): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>('.tab')) {
    button.classList.toggle('is-active', button.dataset.tab === name);
  }
  document.querySelector('#panel-brief')?.toggleAttribute('hidden', name !== 'brief');
  document.querySelector('#panel-workshop')?.toggleAttribute('hidden', name !== 'workshop');
}

async function refresh(button: HTMLButtonElement): Promise<void> {
  const original = button.textContent;
  button.disabled = true;
  button.textContent = 'Refreshing…';
  try {
    const response = await fetch('/api/refresh', { method: 'POST' });
    if (!response.ok) throw new Error(await response.text());
    await paint();
  } catch (error) {
    button.textContent = 'Refresh failed';
    console.error(error);
    setTimeout(() => {
      button.disabled = false;
      button.textContent = original;
    }, 2500);
  }
}

async function paint(): Promise<void> {
  const { brief, settings } = await getBrief();
  app!.innerHTML = renderBrief(brief, systemNow(), settings);

  document.querySelector<HTMLButtonElement>('#refresh')?.addEventListener('click', (event) => {
    void refresh(event.currentTarget as HTMLButtonElement);
  });

  for (const button of document.querySelectorAll<HTMLButtonElement>('.tab')) {
    button.addEventListener('click', async () => {
      const tab = button.dataset.tab === 'workshop' ? 'workshop' : 'brief';
      if (tab === 'workshop') {
        const panel = document.querySelector('#panel-workshop');
        if (panel && !panel.innerHTML) panel.innerHTML = await loadWorkshopPanel();
      }
      showTab(tab);
    });
  }
}

void paint().catch((error: unknown) => {
  app.innerHTML = `<p class="empty">Could not load the brief. Is the dev server running?</p>`;
  console.error(error);
});
