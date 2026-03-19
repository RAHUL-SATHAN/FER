import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Users, 
  PillBottle, 
  Calendar, 
  Activity, 
  Settings, 
  LogOut,
  Bell,
  Menu,
  HeartPulse
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetingAlarmSystem } from "@/components/MeetingAlarmSystem";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const navItems = {
    patient: [
      { name: "Overview", href: "/patient/dashboard", icon: LayoutDashboard },
      { name: "Emotion Tracker", href: "/patient/emotions", icon: Activity },
      { name: "Medications", href: "/patient/medications", icon: PillBottle },
      { name: "Appointments", href: "/patient/appointments", icon: Calendar },
      { name: "Medical History", href: "/patient/history", icon: Users },
    ],
    doctor: [
      { name: "Dashboard", href: "/doctor/dashboard", icon: LayoutDashboard },
      { name: "My Patients", href: "/doctor/dashboard", icon: Users },
      { name: "Prescriptions", href: "/doctor/dashboard", icon: PillBottle },
    ],
    counsellor: [
      { name: "Dashboard", href: "/counsellor/dashboard", icon: LayoutDashboard },
      { name: "Appointments", href: "/counsellor/dashboard", icon: Calendar },
      { name: "Patient Records", href: "/counsellor/dashboard", icon: Users },
    ],
    admin: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "User Management", href: "/admin/dashboard", icon: Users },
      { name: "System Overview", href: "/admin/dashboard", icon: Activity },
    ]
  };

  const currentNav = user?.role ? navItems[user.role] : [];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card hidden md:flex flex-col flex-shrink-0 z-20 shadow-sm relative">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2 text-primary">
            <HeartPulse className="h-6 w-6" />
            <span className="font-display font-bold text-lg tracking-tight">HealthEmotion</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-4 flex flex-col gap-1.5">
          <div className="mb-4 px-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Menu</p>
          </div>
          {currentNav.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || location.startsWith(`${item.href}/`);
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="flex flex-col flex-1 overflow-hidden">
              <span className="text-sm font-semibold truncate">{user?.firstName} {user?.lastName}</span>
              <span className="text-xs text-muted-foreground capitalize">{user?.role}</span>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 border-transparent hover:border-destructive/20 transition-colors"
            onClick={logout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 border-b border-border bg-card/80 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10">
          <div className="flex items-center md:hidden gap-3">
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2 text-primary">
              <HeartPulse className="h-5 w-5" />
              <span className="font-display font-bold">HealthEmotion</span>
            </div>
          </div>
          <div className="hidden md:block">
            <h1 className="text-sm font-medium text-muted-foreground">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground rounded-full">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-destructive border-2 border-card"></span>
            </Button>
          </div>
        </header>
        <div className="flex-1 overflow-auto bg-background/50 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
      <MeetingAlarmSystem />
    </div>
  );
}
