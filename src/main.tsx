import '@fontsource-variable/figtree/index.css';
import '@fontsource-variable/literata/index.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

// A phone slides the whole page up when the keyboard opens, and the bar with Save goes off the screen.
// Fit the app above the keyboard instead, and keep the line being written in view.
const view = window.visualViewport;
const page = document.documentElement;
function fit() {
  // Not innerHeight: an iPhone makes it smaller by as much as it slid the page.
  const typing = view!.scale === 1 && view!.height < page.clientHeight - 100;
  page.style.setProperty('--app', typing ? `${view!.height}px` : '100dvh');
  page.classList.toggle('typing', typing);
  if (!typing) return;
  window.scrollTo(0, 0);
  const field = document.activeElement as HTMLElement | null;
  (field?.isContentEditable ? getSelection()?.focusNode?.parentElement : field)?.scrollIntoView({ block: 'nearest' });
}
view?.addEventListener('resize', fit);
view?.addEventListener('scroll', fit);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
