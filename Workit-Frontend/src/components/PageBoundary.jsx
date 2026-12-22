import { Component } from 'react';
import { Notice } from './ui/Feedback';

// A failed lazy import stays rejected until the browser reloads the app.
export default class PageBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // A stale deployment or interrupted chunk request can poison the module cache.
    if (!/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(error.message)) return;
    if (!navigator.onLine) return;
    try {
      const key = 'workit:last-chunk-reload';
      const now = Date.now();
      if (now - Number(sessionStorage.getItem(key)) < 60_000) return;
      sessionStorage.setItem(key, String(now));
    } catch {
      // Without storage we cannot guard against a reload loop. Keep manual Retry.
      return;
    }
    window.location.reload();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="shell py-10">
        <Notice retry={() => window.location.reload()}>
          This page couldn’t load. Retry to reload Workit.
        </Notice>
      </main>
    );
  }
}
