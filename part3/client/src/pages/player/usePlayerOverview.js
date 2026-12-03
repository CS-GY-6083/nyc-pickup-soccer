// What the player home page (and the Play section of the organizer home)
// shows at a glance, from the player APIs that already exist: upcoming
// games I'm in, my past-year activity (U6), and games still to rate (U5).
// Any one of them failing just leaves its part out.
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { PLAYER_USE_CASES } from './playerUseCases.js';

export function usePlayerOverview() {
  const [overview, setOverview] = useState(null);
  useEffect(() => {
    let live = true;
    Promise.allSettled([api('/player/games'), api('/player/activity'), api('/player/ratings')]).then(([games, activity, ratings]) => {
      if (!live) return;
      const upcoming = games.status === 'fulfilled'
        ? games.value.games.filter((game) => game.my_registration === 'registered' && game.game_state !== 'cancelled' && game.game_state !== 'not_approved')
        : [];
      setOverview({
        upcoming,
        next: upcoming[0] ?? null,
        activity: activity.status === 'fulfilled' ? activity.value.summary : null,
        toRate: ratings.status === 'fulfilled' ? ratings.value.games.filter((game) => !game.rating).length : 0,
      });
    });
    return () => { live = false; };
  }, []);
  return overview;
}

/** The player menu with live badges: "2 upcoming", "3 to rate". */
export function playerMenu(overview) {
  if (!overview) return PLAYER_USE_CASES;
  return PLAYER_USE_CASES.map((item) => {
    if (item.to === '/player/games' && overview.upcoming.length) {
      return { ...item, badge: `${overview.upcoming.length} upcoming`, badgeTone: 'go' };
    }
    if (item.to === '/player/ratings' && overview.toRate) {
      return { ...item, badge: `${overview.toRate} to rate` };
    }
    return item;
  });
}
