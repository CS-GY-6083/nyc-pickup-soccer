// Organizer home page: the next 30 days in numbers, what needs my
// attention (games that ended but aren't marked completed, bookings
// waiting for an admin, delayed games), the organizer use cases, and the
// player ones (organizers can play in other people's games too).
// Owner: Jason (overview: Abhinav)
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BarChart3, CalendarClock, CalendarPlus, CircleCheck, ClipboardList, Hourglass, Star, UsersRound } from 'lucide-react';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import UseCaseMenu from '../../components/UseCaseMenu.jsx';
import {
  CARD, ConfirmAction, DelayedTag, Icon, Notice, Page, SectionHeading, Skeleton, StatTile, isUpcoming,
} from '../../components/v2/index.js';
import { formatDate, formatTime, kickoffIn, todayInNewYork } from '../../format.js';
import { NextGame } from '../player/NextGame.jsx';
import { playerMenu, usePlayerOverview } from '../player/usePlayerOverview.js';

const ORGANIZER_USE_CASES = [
  { to: '/organizer/games', icon: ClipboardList, title: 'My hosted games', text: 'Your games in the next 30 days, or any date range. See who signed up and mark games completed or cancelled.' },
  { to: '/organizer/games/new', icon: CalendarPlus, title: 'Create a game', text: 'Pick a field and an open time slot, then post a game. An admin approves the field booking.' },
  { to: '/organizer/ratings', icon: Star, title: 'Game ratings', text: 'Average rating and every comment for each of your games.' },
  { to: '/organizer/players', icon: UsersRound, title: 'Frequent players', text: 'Who played in your games most this year, and the games they played.' },
  { to: '/organizer/reports', icon: BarChart3, title: 'Reports', text: 'Sign-ups for last month, last year or any date range, month by month.' },
];

function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function useOrganizerOverview() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    const today = todayInNewYork();
    // Two weeks back too, to catch games that ended but aren't marked completed.
    Promise.all([
      api('/organizer/games', { params: { from: addDays(today, -14), to: addDays(today, 30) } }),
      api('/organizer/ratings'),
    ])
      .then(([hosted, ratings]) => {
        const games = hosted.games;
        const upcoming = games.filter((game) => isUpcoming(game));
        const rated = ratings.games.filter((game) => Number(game.rating_count) > 0);
        const count = rated.reduce((sum, game) => sum + Number(game.rating_count), 0);
        const total = rated.reduce((sum, game) => sum + Number(game.average_rating) * Number(game.rating_count), 0);
        setOverview({
          upcoming,
          signups: upcoming.reduce((sum, game) => sum + Number(game.signed_up), 0),
          toComplete: games.filter((game) => game.game_state === 'finished' && game.game_status === 'scheduled'),
          waiting: upcoming.filter((game) => game.game_state === 'pending_field'),
          delayed: upcoming.filter((game) => game.delayed),
          ratingCount: count,
          averageRating: count ? (total / count).toFixed(1) : null,
        });
      })
      .catch((err) => setError(err.message));
  }, []);
  useEffect(load, [load]);
  return { overview, error, reload: load };
}

function Attention({ overview, onChanged }) {
  const [message, setMessage] = useState(null);
  async function complete(game) {
    try {
      const data = await api(`/organizer/games/${game.game_id}/status`, { method: 'POST', body: { status: 'completed' } });
      setMessage({ type: 'success', text: data.message });
      onChanged();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }
  const { toComplete, waiting, delayed } = overview;
  const nothing = toComplete.length + waiting.length + delayed.length === 0;
  const where = (game) => `game #${game.game_id} at ${game.field_name}`;
  return (
    <div className={CARD}>
      {message && <Notice type={message.type} onDismiss={() => setMessage(null)} className="mb-4">{message.text}</Notice>}
      {nothing ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Icon icon={CircleCheck} tone="label" size="18px" className="text-accent-ink" />
          Nothing needs you right now.
        </p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {toComplete.map((game) => (
            <li key={`c${game.game_id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <p className="max-w-[60ch]">
                <span className="font-semibold">Ended {kickoffIn(game.start_time).toLowerCase()}:</span>{' '}
                <Link to={`/status?gameId=${game.game_id}`} className="text-accent-ink">{where(game)}</Link>. Mark it completed to close it off.
              </p>
              <ConfirmAction
                variant="primary"
                prompt={`Mark game #${game.game_id} completed?`}
                confirmLabel="Yes, completed"
                onConfirm={() => complete(game)}
              >
                Mark completed
              </ConfirmAction>
            </li>
          ))}
          {waiting.map((game) => (
            <li key={`w${game.game_id}`} className="flex items-center gap-2.5 py-3 first:pt-0 last:pb-0">
              <Icon icon={Hourglass} tone="label" size="17px" className="text-warning" />
              <p>
                <Link to={`/status?gameId=${game.game_id}`} className="text-accent-ink">{where(game)}</Link>, {formatDate(game.start_time)}, is waiting for an admin to approve the field.
              </p>
            </li>
          ))}
          {delayed.map((game) => (
            <li key={`d${game.game_id}`} className="flex flex-wrap items-center gap-2.5 py-3 first:pt-0 last:pb-0">
              <DelayedTag game={game} surface="card" />
              <p>
                <Link to={`/status?gameId=${game.game_id}`} className="text-accent-ink">{where(game)}</Link>, {formatDate(game.start_time)} {formatTime(game.start_time)}. Players see your note; set it back on time from Hosted games.
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function OrganizerHome() {
  const { user } = useAuth();
  const { overview, error, reload } = useOrganizerOverview();
  const player = usePlayerOverview();
  const menu = ORGANIZER_USE_CASES.map((item) => {
    if (item.to === '/organizer/games' && overview?.waiting.length) {
      return { ...item, badge: `${overview.waiting.length} waiting on the field` };
    }
    if (item.to === '/organizer/ratings' && overview?.averageRating) {
      return { ...item, badge: `${overview.averageRating} ★ average`, badgeTone: 'go' };
    }
    return item;
  });

  return (
    <Page title={`Welcome, ${user.name.split(' ')[0]}`} lede="Run your games, then lace up for someone else's.">
      {error && <Notice type="error" className="mb-6">{error}</Notice>}
      {!overview && !error && <Skeleton rows={2} label="Loading your games" />}
      {overview && (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Next 30 days" value={overview.upcoming.length} icon={CalendarClock} note={overview.upcoming.length === 1 ? 'Game you host' : 'Games you host'} />
            <StatTile label="Players signed up" value={overview.signups} icon={UsersRound} note="Across those games" />
            <StatTile label="Waiting on a field" value={overview.waiting.length} icon={Hourglass} note="Booking not approved yet" />
            <StatTile
              label="Average rating"
              value={overview.averageRating ?? '–'}
              icon={Star}
              note={overview.ratingCount ? `From ${overview.ratingCount} ${overview.ratingCount === 1 ? 'rating' : 'ratings'}` : 'No ratings yet'}
            />
          </dl>
          <section aria-labelledby="attention" className="mt-10">
            <SectionHeading id="attention">Needs your attention</SectionHeading>
            <Attention overview={overview} onChanged={reload} />
          </section>
        </>
      )}

      <section aria-labelledby="organize" className="mt-10">
        <SectionHeading id="organize">Organize</SectionHeading>
        <UseCaseMenu items={menu} />
      </section>

      <section aria-labelledby="play" className="mt-12">
        <SectionHeading id="play">Play</SectionHeading>
        <div className="mb-5">
          <NextGame overview={player} />
        </div>
        <UseCaseMenu items={playerMenu(player)} />
      </section>
    </Page>
  );
}
