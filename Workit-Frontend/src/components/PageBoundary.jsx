import { Component } from 'react';
import { Notice } from './ui/Feedback';

// A failed lazy import stays rejected until the browser reloads the app.
export default class PageBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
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
