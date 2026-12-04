import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
// Self-hosted variable fonts, bundled and served from the same origin as the page so first paint
// never waits on a third-party stylesheet. Each file only downloads the unicode subsets in use.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './index.css';

// Opts the page into the scroll-reveal start state. Without this class every revealed block is
// simply visible, which is what a visitor gets if this script never runs.
document.documentElement.classList.add('js');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
