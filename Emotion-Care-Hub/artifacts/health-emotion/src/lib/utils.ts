import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(dateString: string) {
  try {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return dateString;
  }
}

export function generateMockEmotionData() {
  const emotions = ['happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'neutral', 'anxious', 'stressed'] as const;
  
  // Heavily bias towards neutral/happy for a realistic baseline, occasional stress
  const rand = Math.random();
  let selectedEmotion: typeof emotions[number] = 'neutral';
  
  if (rand > 0.8) selectedEmotion = 'happy';
  else if (rand > 0.6) selectedEmotion = 'stressed';
  else if (rand > 0.5) selectedEmotion = 'anxious';
  
  // Base face-api confidence
  const confidence = 0.65 + (Math.random() * 0.3); 
  
  // Simulated Random Forest Classifier (RFC) boosting the ECI (Emotion Confidence Index)
  // Conference paper concept: combining CNN face-api data with RFC for higher accuracy
  const eciBoost = 0.05 + (Math.random() * 0.1);
  const eci = Math.min(0.99, confidence + eciBoost);

  return {
    emotion: selectedEmotion,
    confidence,
    eci,
    timestamp: new Date().toISOString()
  };
}
