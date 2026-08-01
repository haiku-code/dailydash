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

const THEME_KEY = 'dailydash-theme';

// The last successful brief/settings response, and whether the interests
// editor is open. Both live at module scope because a repaint replaces
// #app's innerHTML wholesale: state that should survive a repaint (the
// interest list to edit, whether the editor was left open) has to live
// outside the DOM that gets thrown away.
let current: BriefResponse | null = null;
let interestsOpen = false;

async function getBrief(): Promise<BriefResponse> {
  const response = await fetch('/api/brief', { cache: 'no-store' });
  if (!response.ok) throw new Error(`/api/brief responded ${response.status}`);
  return (await response.json()) as BriefResponse;
}

/** Fresh markup always renders the editor collapsed; re-apply open state after every repaint. */
function applyInterestsOpenState(): void {
  document.querySelector('.interests-editor')?.toggleAttribute('hidden', !interestsOpen);
}

function render(response: BriefResponse): void {
  current = response;
  app!.innerHTML = renderBrief(response.brief, systemNow(), response.settings);
  applyInterestsOpenState();
}

async function paint(): Promise<void> {
  render(await getBrief());
}

/** Switches the visible tab, lazy-loading the workshop panel the first time it opens. */
async function openTab(name: 'brief' | 'workshop'): Promise<void> {
  if (name === 'workshop') {
    const panel = document.querySelector('#panel-workshop');
    if (panel && !panel.innerHTML) panel.innerHTML = await loadWorkshopPanel();
  }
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

function toggleTheme(): void {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Private browsing throws on write. The theme still applies for this
    // session; it just will not survive a reload.
  }
}

/** PUTs the full interest list and repaints straight from the response - no second request. */
async function saveInterests(interests: string[]): Promise<void> {
  try {
    const response = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ interests }),
    });
    if (!response.ok) {
      console.error(`/api/settings responded ${response.status}: ${await response.text()}`);
      return;
    }
    render((await response.json()) as BriefResponse);
  } catch (error) {
    console.error(error);
  }
}

// One delegated click listener and one delegated submit listener, bound once
// at module scope. paint() only replaces innerHTML; it never re-attaches
// listeners, so nothing here can go stale when the DOM underneath it changes.

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;

  const themeButton = target.closest<HTMLElement>('[data-action="toggle-theme"]');
  if (themeButton) {
    toggleTheme();
    return;
  }

  const interestsToggle = target.closest<HTMLElement>('[data-action="toggle-interests"]');
  if (interestsToggle) {
    interestsOpen = !interestsOpen;
    applyInterestsOpenState();
    return;
  }

  const removeButton = target.closest<HTMLButtonElement>('[data-action="remove-interest"]');
  if (removeButton) {
    const interest = removeButton.dataset.interest;
    if (interest !== undefined && current) {
      void saveInterests(current.settings.interests.filter((existing) => existing !== interest));
    }
    return;
  }

  const tabButton = target.closest<HTMLButtonElement>('.tab');
  if (tabButton) {
    void openTab(tabButton.dataset.tab === 'workshop' ? 'workshop' : 'brief');
    return;
  }

  const refreshButton = target.closest<HTMLButtonElement>('#refresh');
  if (refreshButton) {
    void refresh(refreshButton);
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.dataset.action !== 'add-interest') return;
  event.preventDefault();

  if (!current) return;
  const input = form.querySelector<HTMLInputElement>('input[name="interest"]');
  const value = input?.value.trim() ?? '';
  if (!value) return;

  void saveInterests([...current.settings.interests, value]);
});

void paint().catch((error: unknown) => {
  app.innerHTML = `<p class="empty">Could not load the brief. Is the dev server running?</p>`;
  console.error(error);
});
