import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HeartPulse, Loader2, User, Lock, Activity } from "lucide-react";
import { motion } from "framer-motion";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password123");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    try {
      await login({ email, password });
    } catch (err: any) {
      setError(err.message || "Failed to login");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoFill = (role: string) => {
    const credMap: Record<string, { user: string; pass: string }> = {
      patient: { user: "patient1@example.com", pass: "patient123" },
      doctor: { user: "doctor1@example.com", pass: "doctor123" },
      counsellor: { user: "counsellor1@example.com", pass: "counsellor123" },
      admin: { user: "admin@example.com", pass: "admin123" },
    };
    const creds = credMap[role] || { user: role, pass: `${role}123` };
    setEmail(creds.user);
    setPassword(creds.pass);
  };

  return (
    <div className="min-h-screen w-full flex bg-background relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/10 rounded-full blur-[100px]" />

      <div className="flex-1 flex flex-col justify-center items-center p-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="bg-card border border-border/50 shadow-2xl rounded-3xl p-8 backdrop-blur-sm">
            <div className="flex flex-col items-center mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 border border-primary/20 shadow-inner">
                <HeartPulse className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">HealthEmotion</h1>
              <p className="text-sm text-muted-foreground text-center mt-2 max-w-[250px]">
                Multimodal Emotion Recognition System for Healthcare
              </p>
            </div>

            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg p-3 mb-6 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wide">Email Address</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 bg-background/50 border-border focus:bg-background transition-colors rounded-xl"
                    placeholder="Enter your email address"
                    required
                    type="email"
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wide">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-12 bg-background/50 border-border focus:bg-background transition-colors rounded-xl"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 hover:-translate-y-0.5 transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In"}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-border/50">
              <p className="text-xs font-medium text-muted-foreground text-center mb-4 uppercase tracking-wider">Demo Access Portals</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => handleDemoFill('patient')} className="text-xs rounded-lg hover:bg-primary/5 hover:text-primary border-border/60">
                  Patient View
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleDemoFill('doctor')} className="text-xs rounded-lg hover:bg-primary/5 hover:text-primary border-border/60">
                  Doctor View
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleDemoFill('counsellor')} className="text-xs rounded-lg hover:bg-primary/5 hover:text-primary border-border/60">
                  Counsellor View
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleDemoFill('admin')} className="text-xs rounded-lg hover:bg-primary/5 hover:text-primary border-border/60">
                  Admin View
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
      
      {/* Decorative right side panel */}
      <div className="hidden lg:flex flex-1 bg-slate-900 relative items-center justify-center overflow-hidden">
        <img 
          src={`${import.meta.env.BASE_URL}images/clinical-bg.png`} 
          alt="Clinical Background" 
          className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-overlay"
        />
        <div className="relative z-10 max-w-md text-white p-8">
          <div className="flex items-center gap-3 mb-6">
            <Activity className="w-10 h-10 text-secondary" />
            <h2 className="text-3xl font-display font-bold">CNN + RFC Model</h2>
          </div>
          <p className="text-lg text-slate-300 leading-relaxed font-light">
            Our multimodal system utilizes Convolutional Neural Networks for facial feature extraction, enhanced by Random Forest Classifiers to generate highly accurate Emotion Confidence Index (ECI) scores.
          </p>
        </div>
      </div>
    </div>
  );
}

function AlertCircle(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  )
}
