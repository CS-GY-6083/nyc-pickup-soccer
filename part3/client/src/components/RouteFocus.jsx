// What a browser does on a full page load, done for in-app navigation:
// scroll to the top and move keyboard/screen-reader focus to the new
// page's heading, so it reads "Hosted games, heading level 1" instead of
// staying on the link that was clicked. Only a change of path counts:
// changing filters (the query string) keeps focus where it is.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

export default function RouteFocus() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    window.scrollTo(0, 0);
    // Pages load lazily, so the heading may arrive a moment later.
    let tries = 0;
    let timer;
    const focusHeading = () => {
      const heading = document.querySelector('#main h1');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      } else if (tries++ < 40) {
        timer = setTimeout(focusHeading, 50);
      } else {
        document.getElementById('main')?.focus({ preventScroll: true });
      }
    };
    focusHeading();
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
