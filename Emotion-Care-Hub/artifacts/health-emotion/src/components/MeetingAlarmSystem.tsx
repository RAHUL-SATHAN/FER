import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BellRing, Video, Phone, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function MeetingAlarmSystem() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [activeMeeting, setActiveMeeting] = useState<any | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [isRinging, setIsRinging] = useState(false);

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
  }, []);

  const playRingtone = useCallback(() => {
    if (!audioCtxRef.current) return;
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    const ctx = audioCtxRef.current;
    
    // Play a "ringing" pattern
    const playTone = (time: number, freq: number, duration: number) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(freq, time);
      
      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(0.2, time + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, time + duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.start(time);
      oscillator.stop(time + duration);
    };

    // Ringing pattern: Two bursts of sound
    const now = ctx.currentTime;
    playTone(now, 440, 0.4); // A4
    playTone(now + 0.5, 440, 0.4);
    playTone(now + 1.2, 554.37, 0.4); // C#5
    playTone(now + 1.7, 554.37, 0.4);
  }, []);

  const fetchAppointments = useCallback(async () => {
    if (!user || user.role !== 'patient') return;
    try {
      const token = localStorage.getItem("health_emotion_token");
      const res = await fetch("/api/appointments", { 
        headers: { Authorization: `Bearer ${token}` }, 
        credentials: "include" 
      });
      if (res.ok) {
        setAppointments(await res.json());
      }
    } catch (e) {}
  }, [user]);

  useEffect(() => {
    fetchAppointments();
    const interval = setInterval(fetchAppointments, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [fetchAppointments]);

  useEffect(() => {
    if (!appointments.length) return;

    const checkMeetings = () => {
      const now = new Date();
      appointments.forEach(appt => {
        if (appt.status !== 'scheduled') return;

        const apptDate = new Date(appt.scheduledAt);
        const diffMs = apptDate.getTime() - now.getTime();
        const diffMins = diffMs / (1000 * 60);

        // Ring exactly at the time, or up to 2 minutes after if not joined
        if (diffMins <= 0 && diffMins >= -2) {
          if (!activeMeeting || activeMeeting.id !== appt.id) {
            setActiveMeeting(appt);
            setIsRinging(true);
            initAudio(); // Try to init if not done
          }
        }
      });
    };

    const timer = setInterval(checkMeetings, 10000);
    return () => clearInterval(timer);
  }, [appointments, activeMeeting, initAudio]);

  useEffect(() => {
    let interval: any;
    if (isRinging) {
      playRingtone();
      interval = setInterval(playRingtone, 3000);
    }
    return () => clearInterval(interval);
  }, [isRinging, playRingtone]);

  const handleJoin = () => {
    setIsRinging(false);
    if (activeMeeting?.meetingLink) {
      window.open(activeMeeting.meetingLink, '_blank');
    }
    // Update status in backend locally to stop alarm
    setAppointments(prev => prev.map(a => a.id === activeMeeting.id ? {...a, status: 'completed'} : a));
    setActiveMeeting(null);
  };

  const handleDismiss = () => {
    setIsRinging(false);
    setActiveMeeting(null);
  };

  if (!activeMeeting) return null;

  return (
    <Dialog open={!!activeMeeting} onOpenChange={(open) => !open && handleDismiss()}>
      <DialogContent className="sm:max-w-[450px] border-primary/20 bg-background/95 backdrop-blur-xl shadow-2xl p-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-primary animate-pulse" />
        
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center border border-primary/30"
              >
                <Phone className="w-10 h-10 text-primary animate-tada" />
              </motion.div>
              <div className="absolute -top-1 -right-1">
                <span className="flex h-4 w-4 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-destructive"></span>
                </span>
              </div>
            </div>
          </div>

          <DialogHeader className="text-center space-y-2">
            <DialogTitle className="text-2xl font-black tracking-tight text-foreground flex items-center justify-center gap-2">
              Appointment Starting Now!
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-lg font-medium">
              Your professional counselling session is ready. High-priority connection available.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-8 bg-muted/50 rounded-2xl p-6 border border-border/50">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-background rounded-xl flex items-center justify-center shadow-sm border border-border">
                 <Video className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">Virtual Meeting Link Generated</p>
                <p className="text-xs text-muted-foreground truncate">{activeMeeting.meetingLink || 'Zoom Link Ready'}</p>
              </div>
            </div>
            {activeMeeting.notes && (
               <p className="mt-4 text-xs text-muted-foreground italic border-l-2 border-primary/20 pl-3">
                 Note: {activeMeeting.notes}
               </p>
            )}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              onClick={handleDismiss}
              className="h-12 rounded-xl border-border font-bold text-muted-foreground hover:bg-muted"
            >
              <X className="w-4 h-4 mr-2" />
              Dismiss
            </Button>
            <Button 
              onClick={handleJoin}
              className="h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-black shadow-lg shadow-primary/20"
            >
              <Video className="w-4 h-4 mr-2" />
              Join Zoom Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
