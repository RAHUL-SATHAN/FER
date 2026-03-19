import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { useMedicationAlarm } from "@/hooks/use-medication-alarm";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";
import { Pill, BellRing, CheckCircle2, Clock, Loader2, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientMedications() {
  const { user } = useAuth();
  const [medications, setMedications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { alarms, initAudio, clearAlarm, playTestBeep } = useMedicationAlarm(medications);

  const fetchMedications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/medications", { headers: getAuthHeaders(), credentials: "include" });
      if (res.ok) {
        setMedications(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMedications();
  }, [fetchMedications]);

  const handleMarkTaken = async (id: number) => {
    initAudio();
    await fetch(`/api/medications/${id}/taken`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
    });
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, isTaken: true } : m)));
    clearAlarm(id);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Medications</h1>
            <p className="text-muted-foreground mt-1">Manage your prescriptions and daily dosage schedule.</p>
          </div>
          <Button 
            variant="outline" 
            onClick={playTestBeep}
            className="rounded-xl font-bold flex gap-2 items-center"
          >
            <BellRing className="w-4 h-4 text-primary" />
            Test Alarm Sound
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>
        ) : medications.length === 0 ? (
          <div className="bg-card rounded-2xl border border-dashed border-border p-20 text-center">
            <Pill className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">No medications currently prescribed.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence>
              {medications.map((med, i) => {
                const isAlarming = alarms.has(med.id);
                // Check if missed (time passed and not taken)
                const scheduledTime = new Date(`${new Date().toDateString()} ${med.scheduledTime}`);
                const isMissed = !med.isTaken && new Date() > scheduledTime && !isAlarming;

                return (
                  <motion.div
                    key={med.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className={cn(
                      "group bg-card rounded-2xl border p-6 transition-all duration-300 relative overflow-hidden",
                      isAlarming ? "border-destructive ring-2 ring-destructive/20 animate-pulse shadow-xl" : "border-border hover:shadow-md",
                      med.isTaken && "opacity-80"
                    )}
                  >
                    {isMissed && (
                      <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />
                    )}

                    <div className="flex gap-6">
                      <div className={cn(
                        "w-24 h-24 rounded-2xl overflow-hidden border border-border bg-muted flex-shrink-0 flex items-center justify-center",
                        !med.imageUrl && "opacity-40"
                      )}>
                        {med.imageUrl ? (
                          <img src={med.imageUrl} alt={med.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        ) : (
                          <Pill className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="text-xl font-bold text-foreground mb-1">{med.name}</h3>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="w-4 h-4" />
                              <span>{formatTime(med.scheduledTime)}</span>
                              <span className="mx-1">•</span>
                              <span>{med.dosage}</span>
                            </div>
                          </div>
                          {isAlarming ? (
                            <div className="bg-destructive/10 text-destructive p-2 rounded-full animate-bounce">
                              <BellRing className="w-5 h-5" />
                            </div>
                          ) : med.isTaken ? (
                            <div className="bg-green-100 dark:bg-green-900/30 text-green-600 p-2 rounded-full">
                              <CheckCircle2 className="w-5 h-5" />
                            </div>
                          ) : isMissed ? (
                            <div className="bg-amber-100 dark:bg-amber-900/30 text-amber-600 p-2 rounded-full flex items-center gap-1.5 px-3">
                              <AlertTriangle className="w-4 h-4" />
                              <span className="text-xs font-bold uppercase tracking-tighter">Missed</span>
                            </div>
                          ) : null}
                        </div>

                        <p className="text-sm text-foreground/80 mb-4">{med.instructions || "Follow standard dosage instructions."}</p>

                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/50">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest">{med.frequency}</span>
                          {!med.isTaken && (
                            <Button
                              size="sm"
                              variant={isAlarming ? "destructive" : isMissed ? "secondary" : "outline"}
                              onClick={() => handleMarkTaken(med.id)}
                              className="rounded-xl font-semibold px-6"
                            >
                              {isAlarming ? "Take Pill Now" : isMissed ? "Take Missed Dose" : "Mark Taken"}
                            </Button>
                          )}
                        </div>
                      </div>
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
