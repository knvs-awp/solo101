
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import HomePage from './features/home/HomePage';
import ProfilePage from './features/profile/ProfilePage';
import MatchesPage from './features/matches/MatchesPage';
import EventsPage from './features/events/EventsPage';
import FriendsPage from './features/friends/FriendsPage';
import AchievementsPage from './features/achievements/AchievementsPage';
import GymsPage from './features/gyms/GymsPage';
import LoginPage from './features/auth/LoginPage';
import RegisterPage from './features/auth/RegisterPage';
import { AuthProvider, RequireAuth } from './lib/auth';

// Temporary placeholder page
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="space-y-3">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="text-muted-foreground">
        This page is currently under development.
      </p>
    </div>
  );
}

function NotFoundPage() {
  return <PlaceholderPage title="Page Not Found" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Main application routes */}
          <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
            <Route
              path="/"
              element={<HomePage />}
            />

            <Route
              path="/matches"
              element={<MatchesPage />}
            />

            <Route
              path="/events"
              element={<EventsPage />}
            />

            <Route 
              path="friends"
              element={<FriendsPage />}
            />

            <Route 
              path="achievements"
              element={<AchievementsPage />}
            />

            <Route
              path="gyms"
              element={<GymsPage />}
            />

            <Route
              path="/profile"
              element={<ProfilePage />}
            />
          </Route>

          {/* Authentication routes (without main application layout) */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Unknown routes */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
