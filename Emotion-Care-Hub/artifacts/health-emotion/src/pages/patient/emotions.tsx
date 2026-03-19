import { useState, useCallback, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { WebcamTracker } from "@/components/emotion/webcam-tracker";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Play, Pause, TrendingUp } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientEmotions() {
  const { user } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [emotionHistory, setEmotionHistory] = useState<any[]>([]);

  const fetchEmotions = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/emotions/my?limit=20", { 
        headers: getAuthHeaders(), 
        credentials: "include" 
      });
      if (res.ok) {
        const data = await res.json();
        setEmotionHistory(
          data.reverse().map((e: any) => ({
            time: new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            eci: Math.round(e.eci * 100),
            emotion: e.emotion,
          }))
        );
      }
    } catch {}
  }, [user]);

  useEffect(() => {
    fetchEmotions();
  }, [fetchEmotions]);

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

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Live Emotion Tracking</h1>
            <p className="text-muted-foreground mt-1">Monitor your emotional well-being in real-time.</p>
          </div>
          <Button
            onClick={() => setIsTracking(!isTracking)}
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
          <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground text-lg">Live Tracker (CNN + RFC)</h2>
            </div>
            <div className="aspect-video bg-black/90 rounded-xl overflow-hidden relative border border-primary/20 shadow-inner group">
              <WebcamTracker onEmotionDetected={handleEmotionDetected} isActive={isTracking} />
              
              {/* Overlay Status */}
              <div className="absolute top-4 right-4 flex gap-2">
                <div className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border",
                  isTracking ? "bg-green-500/20 text-green-400 border-green-500/30" : "bg-muted/20 text-muted-foreground border-white/10"
                )}>
                  {isTracking ? "System Live" : "System Standby"}
                </div>
              </div>

              {!isTracking && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm z-10 transition-all duration-500">
                  <div className="text-center group-hover:scale-105 transition-transform">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary/20">
                      <Activity className="w-10 h-10 text-primary opacity-40" />
                    </div>
                    <p className="text-sm font-bold text-muted-foreground tracking-tight uppercase">Ready for Analysis</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-6 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-6">
              <Activity className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground text-lg">ECI Trend Analysis</h2>
            </div>
            <div className="flex-1 min-h-[300px]">
              {emotionHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={emotionHistory}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))' }}
                      formatter={(v: any) => [`${v}%`, "ECI"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="eci"
                      stroke="hsl(var(--primary))"
                      strokeWidth={3}
                      dot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--background))' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm border-2 border-dashed border-border rounded-xl">
                  {isTracking ? "Collecting emotion data..." : "Start tracking to visualize your emotional trend"}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

import { cn } from "@/lib/utils";
import { Activity } from "lucide-react";
