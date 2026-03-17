import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Video, Loader2, BellRing, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function getAuthHeaders() {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientAppointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAlarm, setActiveAlarm] = useState<number | null>(null);

  const fetchAppointments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/appointments", { headers: getAuthHeaders(), credentials: "include" });
      if (res.ok) {
        setAppointments(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Alarms check loop
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      appointments.forEach(appt => {
        const apptDate = new Date(appt.scheduledAt);
        const diffMs = apptDate.getTime() - now.getTime();
        const diffMins = diffMs / (1000 * 60);

        // Alarm if within 5 minutes of meeting
        if (diffMins > 0 && diffMins <= 5 && appt.status === "scheduled") {
           if (activeAlarm !== appt.id) {
             setActiveAlarm(appt.id);
             // In a real app, play sound here
           }
        }
      });
    }, 30000); // Check every 30s
    return () => clearInterval(timer);
  }, [appointments, activeAlarm]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
          <p className="text-muted-foreground mt-1">View and manage your upcoming counselling sessions.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>
        ) : appointments.length === 0 ? (
          <div className="bg-card rounded-2xl border border-dashed border-border p-20 text-center">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">No appointments scheduled.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <AnimatePresence>
              {appointments.map((appt, i) => {
                const apptDate = new Date(appt.scheduledAt);
                const isOngoing = activeAlarm === appt.id;
                
                return (
                  <motion.div
                    key={appt.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={cn(
                      "bg-card rounded-2xl border p-6 flex flex-col md:flex-row gap-6 items-start md:items-center transition-all duration-300",
                      isOngoing ? "border-primary ring-4 ring-primary/10 shadow-lg" : "border-border hover:shadow-md"
                    )}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex flex-col items-center justify-center text-primary flex-shrink-0">
                      <span className="text-xs font-bold uppercase">{apptDate.toLocaleString('default', { month: 'short' })}</span>
                      <span className="text-2xl font-black">{apptDate.getDate()}</span>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          appt.status === "scheduled" ? "bg-blue-100 text-blue-700" : "bg-muted text-muted-foreground"
                        )}>
                          {appt.status}
                        </span>
                        {isOngoing && (
                          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-destructive/10 text-destructive text-[10px] font-black animate-bounce ring-1 ring-destructive/20">
                            <BellRing className="w-3 h-3" /> HAPPENING NOW!
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">Counselling Session</h3>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          {apptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({appt.duration} mins)
                        </div>
                        {appt.meetingLink && (
                          <div className="flex items-center gap-1.5 text-blue-600 font-medium">
                            <Video className="w-4 h-4" />
                            Virtual Meeting Available
                          </div>
                        )}
                      </div>
                      {appt.notes && (
                        <p className="mt-4 text-sm text-foreground/70 italic border-l-2 border-primary/20 pl-4 py-1.5 bg-muted/30 rounded-r-lg">
                          "{appt.notes}"
                        </p>
                      )}
                    </div>

                    <div className="w-full md:w-auto flex flex-col gap-2">
                       {appt.meetingLink && (
                         <Button
                           className="w-full md:w-auto font-bold rounded-xl"
                           onClick={() => window.open(appt.meetingLink, '_blank')}
                         >
                           <ExternalLink className="w-4 h-4 mr-2" />
                           Join Meeting
                         </Button>
                       )}
                       <Button variant="outline" className="w-full md:w-auto rounded-xl">
                         Reschedule
                       </Button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

import { cn } from "@/lib/utils";
