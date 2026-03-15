import { useState, useEffect, useCallback, useRef } from "react";
import { Medication } from "@workspace/api-client-react";

export function useMedicationAlarm(medications: Medication[] | undefined) {
  const [alarms, setAlarms] = useState<Set<number>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Initialize AudioContext on first user interaction to bypass browser autoplay blocks
  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
  }, []);

  const playBeepSequence = useCallback(() => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    // Play 3 short beeps
    for (let i = 0; i < 3; i++) {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, ctx.currentTime + (i * 0.4)); // 880Hz (A5)
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime + (i * 0.4));
      gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + (i * 0.4) + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (i * 0.4) + 0.2);
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.start(ctx.currentTime + (i * 0.4));
      oscillator.stop(ctx.currentTime + (i * 0.4) + 0.25);
    }
  }, []);

  useEffect(() => {
    if (!medications) return;

    const checkAlarms = () => {
      const now = new Date();
      const currentTimeStr = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
      
      let newAlarmsTriggered = false;
      const updatedAlarms = new Set(alarms);

      medications.forEach(med => {
        if (med.isTaken || !med.isActive) {
          updatedAlarms.delete(med.id);
          return;
        }

        // Compare HH:mm formats safely
        const scheduledParts = med.scheduledTime.split(':');
        const currentParts = currentTimeStr.split(':');
        
        const scheduledMinutes = parseInt(scheduledParts[0]) * 60 + parseInt(scheduledParts[1]);
        const currentMinutes = parseInt(currentParts[0]) * 60 + parseInt(currentParts[1]);

        // If it's past the scheduled time and we haven't alarmed yet
        if (currentMinutes >= scheduledMinutes && !updatedAlarms.has(med.id)) {
          updatedAlarms.add(med.id);
          newAlarmsTriggered = true;
        }
      });

      if (newAlarmsTriggered) {
        setAlarms(updatedAlarms);
        playBeepSequence();
      }
    };

    // Check every 30 seconds
    checkAlarms();
    const interval = setInterval(checkAlarms, 30000);
    return () => clearInterval(interval);
  }, [medications, alarms, playBeepSequence]);

  const clearAlarm = useCallback((medId: number) => {
    setAlarms(prev => {
      const next = new Set(prev);
      next.delete(medId);
      return next;
    });
  }, []);

  return { alarms, initAudio, clearAlarm };
}
