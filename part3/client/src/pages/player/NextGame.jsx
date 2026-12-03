// "Your next game" for the player home and the organizer home's Play
// section: the soonest game I'm in, with a countdown and Add to calendar,
// and my past year in numbers (U6). `overview` comes from usePlayerOverview().
import { Link } from 'react-router';
import { CalendarPlus, Clock3, MapPin, Trophy } from 'lucide-react';
import { Board, BoardRow, Button, EmptyState, Icon, Skeleton, StatTile } from '../../components/v2/index.js';
import { downloadGameIcs } from '../../lib/calendar.js';
import { fieldPhoto } from '../../lib/fieldPhotos.js';
import { formatTime, kickoffIn } from '../../format.js';

export function NextGame({ overview }) {
  if (!overview) return <Skeleton rows={2} label="Loading your next game" />;
  const { next, upcoming } = overview;
  if (!next) {
    return (
      <EmptyState title="No games coming up." action={<Button to="/player/search">Find a game</Button>}>
        Join a game and it shows up here with a countdown.
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-[15px] font-semibold text-accent-ink tnum">
        {kickoffIn(next.start_time)}, {formatTime(next.start_time)}
      </p>
      <Board label="Your next game" columns={false}>
        <BoardRow
          size="lg"
          game={next}
          photo={fieldPhoto(next.field_id)}
          href={`/status?gameId=${next.game_id}`}
          linkComponent={Link}
          action={(
            <Button variant="secondary" size="sm" onClick={() => downloadGameIcs(next)}>
              <Icon icon={CalendarPlus} tone="label" size="16px" />Add to calendar
            </Button>
          )}
        />
      </Board>
      {upcoming.length > 1 && (
        <Link to="/player/games" className="px-1 text-[14px] font-semibold text-accent-ink no-underline hover:underline">
          {upcoming.length - 1} more {upcoming.length === 2 ? 'game' : 'games'} coming up
        </Link>
      )}
    </div>
  );
}

export function YearInNumbers({ activity }) {
  if (!activity) return null;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <StatTile label="Games played" value={activity.games_played} icon={Trophy} note="Past year" />
      <StatTile label="Hours played" value={activity.hours_played} unit="h" icon={Clock3} note="Past year" />
      <StatTile label="Fields visited" value={activity.fields_visited} icon={MapPin} note="Past year" />
    </dl>
  );
}
