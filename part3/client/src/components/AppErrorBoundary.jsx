// Catches a crash in any page, so one broken page shows a message with a
// way out instead of a blank screen. It resets when the user navigates
// (App.jsx passes the path as `resetKey`).
//
// After a redeploy, an open tab may ask for a page chunk that no longer
// exists ("Failed to fetch dynamically imported module"). That is not a
// bug in the page: reloading fetches the new version. We reload once
// automatically, and offer a button if it happens again within a minute.
import { Component } from 'react';
import { RefreshCw, House } from 'lucide-react';
import { Button, Icon, Page } from './v2/index.js';

const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Unable to preload CSS/i;
const RELOADED_AT = 'chunk-reload-at';

export function isChunkError(error) {
  return CHUNK_ERROR.test(`${error?.name ?? ''} ${error?.message ?? ''}`);
}

export default class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (!isChunkError(error)) {
      console.error(error);
      return;
    }
    const last = Number(sessionStorage.getItem(RELOADED_AT) ?? 0);
    if (Date.now() - last > 60_000) {
      sessionStorage.setItem(RELOADED_AT, String(Date.now()));
      window.location.reload();
    }
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const update = isChunkError(error);
    return (
      <Page
        title={update ? 'The site was just updated' : 'Something went wrong'}
        lede={update
          ? 'A newer version of NYC Pickup Soccer is live. Reload to get it; nothing you saved is lost.'
          : 'This page hit an unexpected problem. Your data is safe. Reload to try again, or go back to the start.'}
        width="narrow"
      >
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => window.location.reload()}>
            <Icon icon={RefreshCw} tone="label" size="17px" />Reload
          </Button>
          <Button variant="secondary" href="/">
            <Icon icon={House} tone="label" size="17px" />Go to the start
          </Button>
        </div>
      </Page>
    );
  }
}
