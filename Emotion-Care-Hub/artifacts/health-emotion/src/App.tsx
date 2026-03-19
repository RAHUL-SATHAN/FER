import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";

// Pages
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import PatientDashboard from "@/pages/patient/dashboard";
import PatientEmotions from "@/pages/patient/emotions";
import PatientMedications from "@/pages/patient/medications";
import PatientAppointments from "@/pages/patient/appointments";
import PatientHistory from "@/pages/patient/history";
import DoctorDashboard from "@/pages/doctor/dashboard";
import CounsellorDashboard from "@/pages/counsellor/dashboard";
import AdminDashboard from "@/pages/admin/dashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

// Guarded Route Component
function ProtectedRoute({ component: Component, allowedRoles }: { component: any, allowedRoles: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background text-primary">Loading...</div>;
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!allowedRoles.includes(user.role)) {
    // Redirect to their proper dashboard if they try to access wrong route
    return <Redirect to={`/${user.role}/dashboard`} />;
  }

  return <Component />;
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <Switch>
      <Route path="/login">
        {user ? <Redirect to={`/${user.role}/dashboard`} /> : <Login />}
      </Route>
      
      {/* Patient Routes */}
      <Route path="/patient/dashboard">
        <ProtectedRoute component={PatientDashboard} allowedRoles={['patient']} />
      </Route>
      <Route path="/patient/emotions">
        <ProtectedRoute component={PatientEmotions} allowedRoles={['patient']} />
      </Route>
      <Route path="/patient/medications">
        <ProtectedRoute component={PatientMedications} allowedRoles={['patient']} />
      </Route>
      <Route path="/patient/appointments">
        <ProtectedRoute component={PatientAppointments} allowedRoles={['patient']} />
      </Route>
      <Route path="/patient/history">
        <ProtectedRoute component={PatientHistory} allowedRoles={['patient']} />
      </Route>

      {/* Doctor Routes */}
      <Route path="/doctor/dashboard">
        <ProtectedRoute component={DoctorDashboard} allowedRoles={['doctor']} />
      </Route>
      
      {/* Counsellor Routes */}
      <Route path="/counsellor/dashboard">
        <ProtectedRoute component={CounsellorDashboard} allowedRoles={['counsellor']} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute component={AdminDashboard} allowedRoles={['admin']} />
      </Route>

      {/* Redirect sub-routes to their main dashboard (all features are on the dashboard) */}
      <Route path="/patient/:rest*">
        {user ? <Redirect to="/patient/dashboard" /> : <Redirect to="/login" />}
      </Route>
      <Route path="/doctor/:rest*">
        {user ? <Redirect to="/doctor/dashboard" /> : <Redirect to="/login" />}
      </Route>
      <Route path="/counsellor/:rest*">
        {user ? <Redirect to="/counsellor/dashboard" /> : <Redirect to="/login" />}
      </Route>
      <Route path="/admin/:rest*">
        {user ? <Redirect to="/admin/dashboard" /> : <Redirect to="/login" />}
      </Route>

      <Route path="/">
        {user ? <Redirect to={`/${user.role}/dashboard`} /> : <Redirect to="/login" />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
