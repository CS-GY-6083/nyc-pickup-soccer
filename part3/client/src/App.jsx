// Every page of the app and who may open it.
//
// The route guards (<RequireRole>) only decide what the UI shows; the
// server enforces the same rules on every API request.
//
// The public entry pages (search, log in, register) load with the app.
// Every other page is its own chunk, loaded the first time it is opened,
// so a visitor doesn't download the charts, maps and admin screens up
// front. <AppErrorBoundary> catches a crashed page, and reloads once if a
// chunk went missing after a redeploy.
import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import RequireRole from './auth/RequireRole.jsx';
import NavBar from './components/NavBar.jsx';
import Flash from './components/Flash.jsx';
import AppErrorBoundary from './components/AppErrorBoundary.jsx';
import RouteFocus from './components/RouteFocus.jsx';
import { Skeleton } from './components/v2/index.js';
import SiteFooter from './components/v2/SiteFooter.jsx';
import NotFound from './pages/NotFound.jsx';
import Home from './pages/public/Home.jsx';
import Login from './pages/public/Login.jsx';
import Register from './pages/public/Register.jsx';
import Goodbye from './pages/public/Goodbye.jsx';
import Logout from './pages/public/Logout.jsx';

// Public (Abhinav)
const GameStatus = lazy(() => import('./pages/public/GameStatus.jsx'));
const FieldMap = lazy(() => import('./pages/public/FieldMap.jsx'));
const FieldPage = lazy(() => import('./pages/public/FieldPage.jsx'));
// Player (Devansh; U5 and U6: Jason)
const PlayerHome = lazy(() => import('./pages/player/PlayerHome.jsx'));
const PlayerGames = lazy(() => import('./pages/player/PlayerGames.jsx'));
const PlayerSearch = lazy(() => import('./pages/player/PlayerSearch.jsx'));
const PlayerRatings = lazy(() => import('./pages/player/PlayerRatings.jsx'));
const PlayerActivity = lazy(() => import('./pages/player/PlayerActivity.jsx'));
// Organizer (Jason)
const OrganizerHome = lazy(() => import('./pages/organizer/OrganizerHome.jsx'));
const OrganizerGames = lazy(() => import('./pages/organizer/OrganizerGames.jsx'));
const CreateGame = lazy(() => import('./pages/organizer/CreateGame.jsx'));
const OrganizerRatings = lazy(() => import('./pages/organizer/OrganizerRatings.jsx'));
const FrequentPlayers = lazy(() => import('./pages/organizer/FrequentPlayers.jsx'));
const OrganizerReports = lazy(() => import('./pages/organizer/OrganizerReports.jsx'));
// Admin (Abhinav; reports: Devansh)
const AdminHome = lazy(() => import('./pages/admin/AdminHome.jsx'));
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings.jsx'));
const AdminFields = lazy(() => import('./pages/admin/AdminFields.jsx'));
const AdminClosures = lazy(() => import('./pages/admin/AdminClosures.jsx'));
const AdminGames = lazy(() => import('./pages/admin/AdminGames.jsx'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports.jsx'));

const PLAYERS = ['player', 'organizer']; // organizers can play too
const ORGANIZERS = ['organizer'];
const ADMINS = ['admin'];

const guard = (roles, page) => <RequireRole roles={roles}>{page}</RequireRole>;

function PageLoading() {
  return (
    <div className="mx-auto min-h-[60vh] w-full pt-2">
      <Skeleton rows={5} label="Loading the page" />
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      <NavBar />
      <RouteFocus />
      <main id="main" tabIndex={-1} className="container outline-none">
        <Flash />
        <AppErrorBoundary resetKey={pathname}>
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/status" element={<GameStatus />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/logout" element={<Logout />} />
              <Route path="/goodbye" element={<Goodbye />} />
              <Route path="/map" element={<FieldMap />} />
              <Route path="/fields/:id" element={<FieldPage />} />

              <Route path="/player" element={guard(['player'], <PlayerHome />)} />
              <Route path="/player/games" element={guard(PLAYERS, <PlayerGames />)} />
              <Route path="/player/search" element={guard(PLAYERS, <PlayerSearch />)} />
              <Route path="/player/ratings" element={guard(PLAYERS, <PlayerRatings />)} />
              <Route path="/player/activity" element={guard(PLAYERS, <PlayerActivity />)} />

              <Route path="/organizer" element={guard(ORGANIZERS, <OrganizerHome />)} />
              <Route path="/organizer/games" element={guard(ORGANIZERS, <OrganizerGames />)} />
              <Route path="/organizer/games/new" element={guard(ORGANIZERS, <CreateGame />)} />
              <Route path="/organizer/ratings" element={guard(ORGANIZERS, <OrganizerRatings />)} />
              <Route path="/organizer/players" element={guard(ORGANIZERS, <FrequentPlayers />)} />
              <Route path="/organizer/reports" element={guard(ORGANIZERS, <OrganizerReports />)} />

              <Route path="/admin" element={guard(ADMINS, <AdminHome />)} />
              <Route path="/admin/bookings" element={guard(ADMINS, <AdminBookings />)} />
              <Route path="/admin/fields" element={guard(ADMINS, <AdminFields />)} />
              <Route path="/admin/closures" element={guard(ADMINS, <AdminClosures />)} />
              <Route path="/admin/games" element={guard(ADMINS, <AdminGames />)} />
              <Route path="/admin/reports" element={guard(ADMINS, <AdminReports />)} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </main>
      <SiteFooter />
    </>
  );
}
