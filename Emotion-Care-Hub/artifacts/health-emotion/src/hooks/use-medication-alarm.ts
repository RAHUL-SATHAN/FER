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
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    const ctx = audioCtxRef.current;
    
    // Play a sequence of 2 high-pitched "alert" tones
    const playTone = (time: number, freq: number) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.type = 'triangle'; // Slightly richer than sine
      oscillator.frequency.setValueAtTime(freq, time);
      
      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(0.3, time + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.start(time);
      oscillator.stop(time + 0.35);
    };

    playTone(ctx.currentTime, 987.77); // B5
    playTone(ctx.currentTime + 0.4, 1318.51); // E6
  }, []);

  const playTestBeep = useCallback(() => {
    initAudio();
    setTimeout(playBeepSequence, 100);
  }, [initAudio, playBeepSequence]);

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

        const scheduledParts = med.scheduledTime.split(':');
        const currentParts = currentTimeStr.split(':');
        
        const scheduledMinutes = parseInt(scheduledParts[0]) * 60 + parseInt(scheduledParts[1]);
        const currentMinutes = parseInt(currentParts[0]) * 60 + parseInt(currentParts[1]);

        // If it's the exact time or past it
        if (currentMinutes >= scheduledMinutes && !updatedAlarms.has(med.id)) {
          updatedAlarms.add(med.id);
          newAlarmsTriggered = true;
        }
      });

      if (updatedAlarms.size > 0) {
        setAlarms(updatedAlarms);
        // Play sound if any alarm is active (will repeat every interval)
        playBeepSequence();
      } else if (alarms.size > 0) {
        setAlarms(new Set());
      }
    };

    // Check every 10 seconds for more responsiveness
    checkAlarms();
    const interval = setInterval(checkAlarms, 10000);
    return () => clearInterval(interval);
  }, [medications, alarms, playBeepSequence]);

  const clearAlarm = useCallback((medId: number) => {
    setAlarms(prev => {
      const next = new Set(prev);
      next.delete(medId);
      return next;
    });
  }, []);

  return { alarms, initAudio, clearAlarm, playTestBeep };
}
