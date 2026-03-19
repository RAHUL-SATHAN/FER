import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { 
  Activity, 
  Pill, 
  Calendar, 
  UserRound, 
  ChevronRight, 
  TrendingUp, 
  Clock, 
  AlertCircle,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const [medications, setMedications] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [emotionHistory, setEmotionHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [medsRes, emotionsRes, appointmentsRes] = await Promise.allSettled([
        fetch("/api/medications", { headers: getAuthHeaders(), credentials: "include" }),
        fetch("/api/emotions/my?limit=5", { headers: getAuthHeaders(), credentials: "include" }),
        fetch("/api/appointments", { headers: getAuthHeaders(), credentials: "include" }),
      ]);

      if (medsRes.status === "fulfilled" && medsRes.value.ok) {
        setMedications(await medsRes.value.json());
      }
      if (emotionsRes.status === "fulfilled" && emotionsRes.value.ok) {
        setEmotionHistory(await emotionsRes.value.json());
      }
      if (appointmentsRes.status === "fulfilled" && appointmentsRes.value.ok) {
        setAppointments(await appointmentsRes.value.json());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const nextAppt = appointments.find(a => a.status === "scheduled");
  const pendingMeds = medications.filter(m => !m.isTaken);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-foreground">
              Hello, {user?.firstName}
            </h1>
            <p className="text-muted-foreground mt-1 text-lg">Here's a quick look at your health status today.</p>
          </div>
          <div className="flex gap-3">
             <Link href="/patient/emotions">
               <Button className="rounded-xl font-bold shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90">
                 Start Tracking
               </Button>
             </Link>
          </div>
        </header>

        {/* Quick Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
           <SummaryCard 
             title="Emotions" 
             value={emotionHistory[0]?.emotion || "N/A"} 
             icon={Activity} 
             color="text-blue-600" 
             bg="bg-blue-50"
             label="Current Status"
           />
           <SummaryCard 
             title="Medications" 
             value={`${pendingMeds.length} Left`} 
             icon={Pill} 
             color="text-amber-600" 
             bg="bg-amber-50"
             label="Remaining Today"
           />
           <SummaryCard 
             title="Next Session" 
             value={nextAppt ? new Date(nextAppt.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : "None"} 
             icon={Calendar} 
             color="text-green-600" 
             bg="bg-green-50"
             label="Counselling"
           />
           <SummaryCard 
             title="ECI Score" 
             value={emotionHistory[0] ? `${Math.round(emotionHistory[0].eci * 100)}%` : "N/A"} 
             icon={TrendingUp} 
             color="text-purple-600" 
             bg="bg-purple-50"
             label="Emotional Index"
           />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <div className="xl:col-span-2 space-y-8">
            {/* Emotions Section */}
            <ModulePreview
              title="Recent Emotion Activity"
              icon={Activity}
              href="/patient/emotions"
            >
              {emotionHistory.length > 0 ? (
                <div className="space-y-3">
                  {emotionHistory.map((rec, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl border border-border/50">
                      <div className="flex items-center gap-3">
                         <div className="w-2 h-2 rounded-full bg-primary" />
                         <span className="font-semibold capitalize">{rec.emotion}</span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
                        <span>ECI: {Math.round(rec.eci * 100)}%</span>
                        <span>{new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">No recent tracking data.</p>
                </div>
              )}
            </ModulePreview>

            {/* Medications Section */}
            <ModulePreview
              title="Medication Schedule"
              icon={Pill}
              href="/patient/medications"
            >
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {medications.length > 0 ? medications.slice(0, 4).map((med, i) => (
                   <div key={i} className={cn("p-4 rounded-xl border flex items-center justify-between transition-all", med.isTaken ? "bg-green-50/50 border-green-100" : "bg-background border-border shadow-sm")}>
                     <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", med.isTaken ? "bg-green-500 text-white" : "bg-primary/10 text-primary")}>
                           <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm leading-none mb-1">{med.name}</p>
                          <p className="text-xs text-muted-foreground">{med.scheduledTime}</p>
                        </div>
                     </div>
                     {med.isTaken && <span className="text-[10px] font-bold text-green-600 uppercase">Taken</span>}
                   </div>
                 )) : (
                   <p className="col-span-2 text-center py-6 text-sm text-muted-foreground">No medications prescribed.</p>
                 )}
               </div>
            </ModulePreview>
          </div>

          <div className="space-y-8">
             {/* Appointments Section */}
             <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                   <h3 className="font-bold text-lg flex items-center gap-2">
                     <Calendar className="w-5 h-5 text-primary" />
                     Live Sessions
                   </h3>
                   <Link href="/patient/appointments" className="text-xs font-bold text-primary hover:underline">View All</Link>
                </div>
                {nextAppt ? (
                  <div className="p-5 bg-primary/5 border border-primary/20 rounded-2xl">
                    <div className="flex items-center gap-2 mb-3">
                       <Clock className="w-4 h-4 text-primary" />
                       <span className="text-xs font-bold text-primary tracking-wide">Next Session</span>
                    </div>
                    <p className="font-black text-2xl text-foreground mb-1">
                      {new Date(nextAppt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-sm text-muted-foreground mb-6">
                      {new Date(nextAppt.scheduledAt).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                    <Link href="/patient/appointments">
                      <Button className="w-full rounded-xl font-bold bg-primary text-white py-6">
                        Confirm Attendance
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-muted/30 border border-border/50 rounded-2xl">
                    <p className="text-xs text-muted-foreground">No sessions scheduled.</p>
                  </div>
                )}
             </div>

             {/* Medical Profile Section */}
             <div className="bg-card rounded-3xl border border-border p-6 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl pointer-events-none" />
                <div className="flex items-center justify-between mb-6">
                   <h3 className="font-bold text-lg flex items-center gap-2">
                     <UserRound className="w-5 h-5 text-primary" />
                     Your Profile
                   </h3>
                   <Link href="/patient/history" className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5">
                     Details <ChevronRight className="w-3 h-3" />
                   </Link>
                </div>
                <div className="space-y-4">
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white font-black text-xl">
                        {user?.firstName?.[0]}{user?.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-bold text-foreground capitalize">{user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-muted-foreground italic">Registered Patient</p>
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="p-3 bg-muted/40 rounded-xl">
                         <span className="text-[10px] text-muted-foreground font-bold uppercase block mb-0.5 tracking-tighter">Blood</span>
                         <span className="text-sm font-black">B+ Positive</span>
                      </div>
                      <div className="p-3 bg-muted/40 rounded-xl">
                         <span className="text-[10px] text-muted-foreground font-bold uppercase block mb-0.5 tracking-tighter">Emergency</span>
                         <span className="text-xs font-black truncate">Dr. Shah</span>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function SummaryCard({ title, value, icon: Icon, color, bg, label }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-card rounded-3xl border border-border p-6 shadow-sm hover:shadow-md transition-all group"
    >
      <div className="flex items-center justify-between mb-4">
         <div className={cn("p-2.5 rounded-2xl transition-transform group-hover:scale-110", bg)}>
            <Icon className={cn("w-5 h-5", color)} />
         </div>
         <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{title}</span>
      </div>
      <p className="text-2xl font-black text-foreground mb-0.5">{value}</p>
      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-tighter">{label}</p>
    </motion.div>
  );
}

function ModulePreview({ title, icon: Icon, children, href }: any) {
  return (
     <div className="bg-card rounded-3xl border border-border p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8">
           <h3 className="text-2xl font-black text-foreground flex items-center gap-3">
             <div className="w-1.5 h-8 bg-primary rounded-full mr-1" />
             {title}
           </h3>
           <Link href={href}>
             <Button variant="ghost" className="text-sm font-bold text-primary gap-1 group">
               Full Module <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
             </Button>
           </Link>
        </div>
        {children}
     </div>
  );
}

import { cn } from "@/lib/utils";
