import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { WebcamTracker } from "@/components/emotion/webcam-tracker";
import { useAuth } from "@/hooks/use-auth";
import { useMedicationAlarm } from "@/hooks/use-medication-alarm";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";
import {
  Play,
  Pause,
  BellRing,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  UserRound,
  Pill,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function getAuthHeaders() {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [medications, setMedications] = useState<any[]>([]);
  const [emotionHistory, setEmotionHistory] = useState<any[]>([]);
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { alarms, initAudio, clearAlarm } = useMedicationAlarm(medications);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [medsRes, emotionsRes, doctorRes] = await Promise.allSettled([
        fetch("/api/medications", { headers: getAuthHeaders(), credentials: "include" }),
        fetch("/api/emotions/my?limit=20", { headers: getAuthHeaders(), credentials: "include" }),
        fetch(`/api/patients/${user.id}/doctor`, { headers: getAuthHeaders(), credentials: "include" }),
      ]);

      if (medsRes.status === "fulfilled" && medsRes.value.ok) {
        setMedications(await medsRes.value.json());
      }
      if (emotionsRes.status === "fulfilled" && emotionsRes.value.ok) {
        const data = await emotionsRes.value.json();
        setEmotionHistory(
          data.reverse().map((e: any) => ({
            time: new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            eci: Math.round(e.eci * 100),
            emotion: e.emotion,
          }))
        );
      }
      if (doctorRes.status === "fulfilled" && doctorRes.value.ok) {
        setDoctor(await doctorRes.value.json());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMarkTaken = async (id: number) => {
    await fetch(`/api/medications/${id}/taken`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
    });
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, isTaken: true } : m)));
    clearAlarm(id);
  };

  const handleEmotionDetected = useCallback(
    async (data: { emotion: string; confidence: number; eci: number }) => {
      try {
        const res = await fetch("/api/emotions", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          credentials: "include",
          body: JSON.stringify(data),
        });
        if (res.ok) {
          const record = await res.json();
          setEmotionHistory((prev) => [
            ...prev.slice(-19),
            {
              time: new Date(record.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              eci: Math.round(record.eci * 100),
              emotion: record.emotion,
            },
          ]);
        }
      } catch {}
    },
    []
  );

  const toggleTracking = () => {
    initAudio();
    setIsTracking(!isTracking);
  };

  const getEmotionBadge = (emotion: string) => {
    const map: Record<string, string> = {
      happy: "bg-green-100 text-green-700",
      neutral: "bg-blue-100 text-blue-700",
      stressed: "bg-orange-100 text-orange-700",
      anxious: "bg-yellow-100 text-yellow-700",
      sad: "bg-indigo-100 text-indigo-700",
      angry: "bg-red-100 text-red-700",
      fearful: "bg-purple-100 text-purple-700",
      surprised: "bg-pink-100 text-pink-700",
      disgusted: "bg-amber-100 text-amber-700",
    };
    return map[emotion] || "bg-gray-100 text-gray-700";
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Welcome, {user?.firstName}
            </h1>
            <p className="text-muted-foreground mt-1">Your health & emotion dashboard.</p>
          </div>
          <Button
            onClick={toggleTracking}
            size="lg"
            className={`rounded-xl font-semibold shadow-lg transition-all duration-300 ${
              isTracking
                ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                : "bg-primary hover:bg-primary/90 text-primary-foreground"
            }`}
          >
            {isTracking ? (
              <><Pause className="w-5 h-5 mr-2" />Stop Tracking</>
            ) : (
              <><Play className="w-5 h-5 mr-2" />Start Tracking</>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">Live Emotion Tracker (CNN + RFC)</h2>
            </div>
            <WebcamTracker onEmotionDetected={handleEmotionDetected} isActive={isTracking} />
          </div>

          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">ECI Trend</h2>
            </div>
            {emotionHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={emotionHistory}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                  <Tooltip
                    formatter={(v: any, n: any, p: any) => [
                      `${v}%`,
                      "ECI",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="eci"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">
                {isTracking ? "Collecting emotion data..." : "Start tracking to see your ECI trend"}
              </div>
            )}
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Pill className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Medication Schedule</h2>
          </div>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
          ) : medications.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No medications prescribed.</p>
          ) : (
            <div className="space-y-3">
              {medications.map((med, i) => {
                const isAlarming = alarms.has(med.id);
                return (
                  <motion.div
                    key={med.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isAlarming
                        ? "bg-destructive/10 border-destructive/40 animate-pulse"
                        : med.isTaken
                        ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                        : "bg-background border-border"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isAlarming ? (
                        <BellRing className="w-5 h-5 text-destructive animate-bounce" />
                      ) : med.isTaken ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <Clock className="w-5 h-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-semibold text-foreground">{med.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {med.dosage} · {med.frequency} · {formatTime(med.scheduledTime)}
                        </p>
                        {med.instructions && (
                          <p className="text-xs text-muted-foreground italic mt-0.5">{med.instructions}</p>
                        )}
                      </div>
                    </div>
                    {!med.isTaken && (
                      <Button
                        size="sm"
                        variant={isAlarming ? "destructive" : "outline"}
                        onClick={() => handleMarkTaken(med.id)}
                        className="rounded-lg text-xs"
                      >
                        {isAlarming ? "Take Now!" : "Mark Taken"}
                      </Button>
                    )}
                    {med.isTaken && (
                      <span className="text-xs text-green-600 font-medium">Taken</span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {doctor && (
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <UserRound className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">Your Doctor</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xl">
                {doctor.firstName?.[0]}{doctor.lastName?.[0]}
              </div>
              <div className="flex-1">
                <p className="font-bold text-foreground text-lg">
                  Dr. {doctor.firstName} {doctor.lastName}
                </p>
                {doctor.specialization && (
                  <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                )}
                <div className="flex gap-4 mt-2">
                  {doctor.email && (
                    <a href={`mailto:${doctor.email}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
                      <Mail className="w-3 h-3" />
                      {doctor.email}
                    </a>
                  )}
                  {doctor.phone && (
                    <a href={`tel:${doctor.phone}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
                      <Phone className="w-3 h-3" />
                      {doctor.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
