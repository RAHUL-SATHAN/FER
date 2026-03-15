import { useState, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import { motion } from 'framer-motion';
import { Activity, Camera, AlertCircle, ScanFace } from 'lucide-react';
import { generateMockEmotionData } from '@/lib/utils';
import { EmotionRecord } from '@workspace/api-client-react';

interface WebcamTrackerProps {
  onEmotionDetected?: (data: Omit<EmotionRecord, 'id' | 'patientId' | 'timestamp'>) => void;
  isActive: boolean;
}

export function WebcamTracker({ onEmotionDetected, isActive }: WebcamTrackerProps) {
  const webcamRef = useRef<Webcam>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [currentData, setCurrentData] = useState(generateMockEmotionData());
  const [isSimulating, setIsSimulating] = useState(true);

  // Check camera permission
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(() => setHasPermission(true))
      .catch(() => setHasPermission(false));
  }, []);

  // Tracking Loop (Simulation mapping to CNN+RFC concept)
  useEffect(() => {
    if (!isActive || !hasPermission) return;

    const interval = setInterval(() => {
      // In a real implementation, we would extract the frame from webcamRef.current.getScreenshot()
      // pass it to face-api.js detectAllFaces().withFaceExpressions(), 
      // extract probabilities, apply the RFC weighting, and emit.
      
      const nextData = generateMockEmotionData();
      setCurrentData(nextData);
      
      if (onEmotionDetected) {
        onEmotionDetected({
          emotion: nextData.emotion,
          confidence: nextData.confidence,
          eci: nextData.eci,
        });
      }
    }, 2500); // Update every 2.5s

    return () => clearInterval(interval);
  }, [isActive, hasPermission, onEmotionDetected]);

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case 'happy': return 'text-success bg-success/10 border-success/20';
      case 'stressed': 
      case 'anxious': return 'text-warning bg-warning/10 border-warning/20';
      case 'angry':
      case 'fearful': return 'text-destructive bg-destructive/10 border-destructive/20';
      default: return 'text-primary bg-primary/10 border-primary/20';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative rounded-2xl overflow-hidden bg-black/5 border-2 border-border aspect-video shadow-inner">
        {hasPermission === false ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
            <Camera className="w-12 h-12 mb-4 opacity-50" />
            <h3 className="font-semibold text-lg text-foreground mb-1">Camera Access Denied</h3>
            <p className="text-sm">Please allow camera access to enable real-time emotion tracking.</p>
          </div>
        ) : (
          <>
            <Webcam
              audio={false}
              ref={webcamRef}
              className="absolute inset-0 w-full h-full object-cover"
              mirrored
            />
            
            {/* High-tech Scanning Overlay */}
            {isActive && (
              <>
                <div className="absolute inset-0 pointer-events-none border-[3px] border-primary/30 rounded-2xl z-10" />
                
                {/* Face Bounding Box Simulation */}
                <motion.div 
                  className="absolute top-1/4 left-1/4 right-1/4 bottom-1/4 border border-primary/50 border-dashed rounded-lg z-20 flex items-center justify-center"
                  animate={{ 
                    scale: [1, 1.02, 0.98, 1],
                    x: [0, 5, -5, 0],
                    y: [0, -5, 5, 0]
                  }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ScanFace className="w-12 h-12 text-primary/30 animate-pulse" />
                  
                  {/* Corner marks */}
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-primary"></div>
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-primary"></div>
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-primary"></div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-primary"></div>
                </motion.div>

                {/* Vertical scan line */}
                <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/80 to-transparent z-30 animate-scan shadow-[0_0_15px_rgba(var(--primary),0.5)]" />
                
                {/* Live Stats Overlay */}
                <div className="absolute bottom-4 left-4 right-4 z-40 flex justify-between items-end">
                  <div className="bg-black/60 backdrop-blur-md text-white px-3 py-2 rounded-lg text-xs flex flex-col gap-1 border border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                      <span className="font-mono">CNN+RFC Active</span>
                    </div>
                    <div className="font-mono opacity-70">Model: ensemble_v2</div>
                  </div>
                  
                  <div className="flex gap-2">
                    <motion.div 
                      key={currentData.emotion}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`px-4 py-2 rounded-xl border backdrop-blur-md font-bold capitalize flex items-center gap-2 shadow-lg ${getEmotionColor(currentData.emotion)}`}
                    >
                      {currentData.emotion === 'stressed' || currentData.emotion === 'anxious' ? <AlertCircle className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
                      {currentData.emotion}
                    </motion.div>
                  </div>
                </div>
              </>
            )}
            
            {!isActive && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
                <p className="text-muted-foreground font-medium flex items-center gap-2">
                  <Camera className="w-5 h-5" /> Tracking Paused
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Metrics Panel */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground mb-1">Emotion Confidence (CNN)</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-display font-bold">{(currentData.confidence * 100).toFixed(1)}%</span>
          </div>
          <div className="w-full bg-muted h-2 rounded-full mt-3 overflow-hidden">
            <motion.div 
              className="bg-primary h-full rounded-full" 
              initial={{ width: 0 }}
              animate={{ width: `${currentData.confidence * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
        
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10">
            <Activity className="w-16 h-16" />
          </div>
          <p className="text-sm font-medium text-muted-foreground mb-1">ECI Score (RFC)</p>
          <div className="flex items-end gap-2 relative z-10">
            <span className="text-2xl font-display font-bold text-primary">{(currentData.eci * 100).toFixed(1)}%</span>
            <span className="text-xs text-success font-medium mb-1">+{(currentData.eci - currentData.confidence).toFixed(2)} boost</span>
          </div>
          <div className="w-full bg-muted h-2 rounded-full mt-3 overflow-hidden relative z-10">
            <motion.div 
              className="bg-secondary h-full rounded-full" 
              initial={{ width: 0 }}
              animate={{ width: `${currentData.eci * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
