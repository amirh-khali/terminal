import './app.css';
import App from './App.svelte';

// iOS keeps 100dvh behind the on-screen keyboard; size the app to the visible area so the border stays in view.
const fitToVisibleViewport = () => {
  const vv = window.visualViewport;
  const el = document.getElementById('app');
  if (!vv || !el) return;
  el.style.height = `${vv.height}px`;
  window.scrollTo(0, 0);
};
window.visualViewport?.addEventListener('resize', fitToVisibleViewport);
fitToVisibleViewport();

const app = new App({
  target: document.getElementById('app')!,
});

export default app;
