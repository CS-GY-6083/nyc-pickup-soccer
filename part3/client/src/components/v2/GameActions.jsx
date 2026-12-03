// What you can do with one game, on its page: join or leave it in place
// (U3/U4, same API as Find & join and My games), see how full it is, add
// it to your calendar, or copy a link to share.
//
//   <GameActions game={game} onChanged={reload} />
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CalendarPlus, Check, Link2, LogIn, LogOut } from 'lucide-react';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { downloadGameIcs, gameUrl } from '../../lib/calendar.js';
import { cn } from '@/lib/utils.js';
import Button from './Button.jsx';
import ConfirmAction from './ConfirmAction.jsx';
import Icon from './Icon.jsx';
import IconSwap from './IconSwap.jsx';
import JoinButton from './JoinButton.jsx';
import { Notice } from './forms.jsx';
import { isUpcoming } from './gameState.js';

const PLAYS = ['player', 'organizer'];

/** "9 of 16 spots taken" with a bar; amber when nearly full, red when full. */
export function SpotsBar({ game }) {
  const taken = Number(game.signed_up) || 0;
  const max = Number(game.max_players) || 1;
  const pct = Math.min(100, Math.round((100 * taken) / max));
  const tone = taken >= max ? 'bg-destructive' : pct >= 75 ? 'bg-warning' : 'bg-primary';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[14px]">
        <span className="font-semibold text-foreground tnum">{taken} of {max} spots taken</span>
        <span className="text-muted-foreground tnum">{taken >= max ? 'Full' : `${max - taken} left`}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-3 dark:bg-surface-4" aria-hidden="true">
        <div className={cn('h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none', tone)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function GameActions({ game, onChanged }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [copied, setCopied] = useState(false);
  const messageRef = useRef(null);
  // After Join or Leave the button that was pressed is replaced, so move
  // focus to the result message (keyboard and screen-reader users).
  useEffect(() => {
    if (message) messageRef.current?.focus();
  }, [message]);
  const upcoming = isUpcoming(game) && game.game_state !== 'in_progress';
  const canPlay = user && PLAYS.includes(user.role);
  const inGame = game.my_registration === 'registered';
  const full = Number(game.spots_left) <= 0;

  async function act(path, verb) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await api(`/player/games/${game.game_id}/${path}`, { method: 'POST' });
      setMessage({ type: 'success', text: data.message ?? `Done: ${verb}.` });
      onChanged?.();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(gameUrl(game));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ type: 'error', text: "Couldn't copy the link. Copy it from the address bar instead." });
    }
  }

  let primary = null;
  if (upcoming && !user) {
    primary = (
      <Button to="/login" state={{ from: `/status?gameId=${game.game_id}` }}>
        <Icon icon={LogIn} tone="label" size="17px" />Log in to join
      </Button>
    );
  } else if (upcoming && canPlay && inGame) {
    primary = game.leave_closed ? (
      <Button variant="secondary" disabled title="Leaving closes 24 hours before kick-off">Leave closed</Button>
    ) : (
      <ConfirmAction
        size="md"
        prompt={`Leave game #${game.game_id}? Your spot opens for someone else.`}
        confirmLabel="Yes, leave"
        cancelLabel="Stay in"
        onConfirm={() => act('leave', 'left')}
        busy={busy}
        busyLabel="Leaving…"
      >
        <Icon icon={LogOut} tone="label" size="16px" />Leave game
      </ConfirmAction>
    );
  } else if (upcoming && canPlay && !full) {
    primary = (
      <JoinButton
        joined={false}
        disabled={busy}
        onClick={() => act('join', 'joined')}
        label={busy ? 'Joining…' : game.my_registration === 'cancelled' ? 'Join again' : 'Join game'}
      />
    );
  } else if (upcoming && canPlay && full) {
    primary = <p className="text-[14px] font-medium text-muted-foreground">This game is full.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {upcoming && <SpotsBar game={game} />}
      <div className="flex flex-wrap items-start gap-2">
        {primary}
        {upcoming && (
          <Button variant="secondary" onClick={() => downloadGameIcs(game)}>
            <Icon icon={CalendarPlus} tone="label" size="17px" />Add to calendar
          </Button>
        )}
        <Button variant="quiet" onClick={copyLink} aria-live="polite">
          <IconSwap swapKey={copied ? 'done' : 'copy'}>
            <Icon icon={copied ? Check : Link2} tone="label" size="17px" />
          </IconSwap>
          {copied ? 'Link copied' : 'Copy link'}
        </Button>
      </div>
      {message && (
        <div ref={messageRef} tabIndex={-1} className="outline-none">
          <Notice type={message.type} onDismiss={() => setMessage(null)}>{message.text}</Notice>
        </div>
      )}
      {upcoming && user?.role === 'admin' && (
        <p className="text-[13px] text-muted-foreground">
          Admins review bookings; players join from here. <Link to="/admin/games" className="font-semibold text-accent-ink">All games</Link>
        </p>
      )}
    </div>
  );
}
