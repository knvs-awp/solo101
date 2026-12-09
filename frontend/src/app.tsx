
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';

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

function LoginPage() {
  return <PlaceholderPage title="Login" />;
}

function RegisterPage() {
  return <PlaceholderPage title="Register" />;
}

function NotFoundPage() {
  return <PlaceholderPage title="Page Not Found" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main application routes */}
        <Route element={<AppLayout />}>
          <Route
            path="/"
            element={<PlaceholderPage title="Welcome to Sports Hub" />}
          />

          <Route
            path="/matches"
            element={<PlaceholderPage title="Find Partners" />}
          />

          <Route
            path="/events"
            element={<PlaceholderPage title="Sessions" />}
          />

          <Route
            path="/friends"
            element={<PlaceholderPage title="Friends" />}
          />

          <Route
            path="/achievements"
            element={<PlaceholderPage title="Achievements" />}
          />

          <Route
            path="/gyms"
            element={<PlaceholderPage title="Gyms" />}
          />

          <Route
            path="/profile"
            element={<PlaceholderPage title="My Profile" />}
          />
        </Route>

        {/* Authentication routes (without main application layout) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Unknown routes */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
