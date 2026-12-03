// Player home page: my next game, my past year in numbers, and the
// player use cases with live badges ("2 upcoming", "3 to rate").
// Owner: Devansh (overview: Abhinav)
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext.jsx';
import UseCaseMenu from '../../components/UseCaseMenu.jsx';
import { Page, SectionHeading } from '../../components/v2/index.js';
import { NextGame, YearInNumbers } from './NextGame.jsx';
import { playerMenu, usePlayerOverview } from './usePlayerOverview.js';

export default function PlayerHome() {
  const { user } = useAuth();
  const overview = usePlayerOverview();
  return (
    <Page title={`Welcome, ${user.name.split(' ')[0]}`} lede="Find a game, check your fixtures, and rate the ones you played.">
      <section aria-labelledby="next-game">
        <SectionHeading id="next-game">Your next game</SectionHeading>
        <NextGame overview={overview} />
      </section>

      {overview?.activity && (
        <section aria-labelledby="past-year" className="mt-10">
          <SectionHeading
            id="past-year"
            aside={<Link to="/player/activity" className="text-[15px] font-semibold text-accent-ink no-underline hover:underline">Month by month</Link>}
          >
            Your past year
          </SectionHeading>
          <YearInNumbers activity={overview.activity} />
        </section>
      )}

      <section aria-labelledby="player-menu" className="mt-10">
        <SectionHeading id="player-menu">Everything you can do</SectionHeading>
        <UseCaseMenu items={playerMenu(overview)} />
      </section>
    </Page>
  );
}
