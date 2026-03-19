import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, UserRound, Pill, Plus, X, Activity, Clock, Loader2, TrendingUp, Video, AlertCircle, CheckCircle, Play, Pause } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { WebcamTracker } from "@/components/emotion/webcam-tracker";
import { cn } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
}

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientMeds, setPatientMeds] = useState<any[]>([]);
  const [patientEmotions, setPatientEmotions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMedForm, setShowMedForm] = useState(false);
  const [editingMed, setEditingMed] = useState<any>(null);
  const [medForm, setMedForm] = useState({
    name: "", dosage: "", frequency: "", scheduledTime: "", instructions: ""
  });
  const [saving, setSaving] = useState(false);
  
  // Monitoring State
  const [showMonitor, setShowMonitor] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<any>(null);

  const getRiskReport = (eci: number, emotion: string) => {
    if (!emotion) return null;
    if (eci >= 0.70 && ["angry", "fearful", "sad", "disgusted"].includes(emotion)) {
      return { level: "High Risk", color: "text-red-700 bg-red-100 border-red-200", icon: AlertCircle, text: "Elevated negative emotions indicating potential pain or severe stress. Immediate review recommended." };
    }
    if (eci >= 0.40 && ["sad", "fearful", "angry", "disgusted"].includes(emotion)) {
      return { level: "Mild Concern", color: "text-amber-700 bg-amber-100 border-amber-200", icon: AlertCircle, text: "Moderate stress or negative emotion detected. Follow-up advised." };
    }
    return { level: "Normal", color: "text-green-700 bg-green-100 border-green-200", icon: CheckCircle, text: "Patient appears stable and relaxed." };
  };

  useEffect(() => {
    if (!user) return;
    fetch(`/api/doctors/${user.id}/patients`, { headers: getAuthHeaders(), credentials: "include" })
      .then(r => r.ok ? r.json() : [])
      .then(setPatients)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const selectPatient = async (patient: any) => {
    setSelectedPatient(patient);
    const [medsRes, emotionsRes] = await Promise.allSettled([
      fetch(`/api/medications/patient/${patient.userId}`, { headers: getAuthHeaders(), credentials: "include" }),
      fetch(`/api/emotions/patient/${patient.userId}?limit=20`, { headers: getAuthHeaders(), credentials: "include" }),
    ]);
    if (medsRes.status === "fulfilled" && medsRes.value.ok) setPatientMeds(await medsRes.value.json());
    if (emotionsRes.status === "fulfilled" && emotionsRes.value.ok) {
      const data = await emotionsRes.value.json();
      setPatientEmotions(data.reverse().map((e: any) => ({
        time: new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        eci: Math.round(e.eci * 100),
        emotion: e.emotion,
      })));
    }
  };

  const openAddMed = () => {
    setEditingMed(null);
    setMedForm({ name: "", dosage: "", frequency: "", scheduledTime: "", instructions: "" });
    setShowMedForm(true);
  };

  const openEditMed = (med: any) => {
    setEditingMed(med);
    setMedForm({
      name: med.name, dosage: med.dosage, frequency: med.frequency,
      scheduledTime: med.scheduledTime, instructions: med.instructions || ""
    });
    setShowMedForm(true);
  };

  const saveMedication = async () => {
    if (!selectedPatient || !medForm.name || !medForm.dosage || !medForm.frequency || !medForm.scheduledTime) return;
    setSaving(true);
    try {
      if (editingMed) {
        const res = await fetch(`/api/medications/${editingMed.id}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          credentials: "include",
          body: JSON.stringify(medForm),
        });
        if (res.ok) {
          const updated = await res.json();
          setPatientMeds(prev => prev.map(m => m.id === editingMed.id ? updated : m));
        }
      } else {
        const res = await fetch("/api/medications", {
          method: "POST",
          headers: getAuthHeaders(),
          credentials: "include",
          body: JSON.stringify({ ...medForm, patientId: selectedPatient.userId }),
        });
        if (res.ok) {
          const created = await res.json();
          setPatientMeds(prev => [...prev, created]);
        }
      }
      setShowMedForm(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteMedication = async (id: number) => {
    await fetch(`/api/medications/${id}`, { method: "DELETE", headers: getAuthHeaders(), credentials: "include" });
    setPatientMeds(prev => prev.filter(m => m.id !== id));
  };

  const filtered = patients.filter(p =>
    `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Patient Roster</h1>
            <p className="text-muted-foreground text-sm">Monitor emotion metrics and manage treatments.</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search patients..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-card rounded-xl border-border"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-card rounded-2xl border border-border p-4 shadow-sm">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <UserRound className="w-4 h-4 text-primary" />
              My Patients ({filtered.length})
            </h3>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
            ) : filtered.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-6">No patients assigned.</p>
            ) : (
              <div className="space-y-2">
                {filtered.map(patient => (
                  <button
                    key={patient.id}
                    onClick={() => selectPatient(patient)}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      selectedPatient?.id === patient.id
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-background border-border hover:border-primary/20 hover:bg-primary/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
                        {patient.firstName?.[0]}{patient.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{patient.firstName} {patient.lastName}</p>
                        <p className="text-xs text-muted-foreground">{patient.email}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            {selectedPatient ? (
              <>
                <div className="bg-card rounded-2xl border border-border p-5 shadow-sm relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-start mb-1">
                    <h3 className="font-semibold text-xl text-foreground">
                      {selectedPatient.firstName} {selectedPatient.lastName}
                    </h3>
                    <Button 
                      size="sm" 
                      onClick={() => { setShowMonitor(true); setIsTracking(true); setCurrentEmotion(null); }} 
                      className="rounded-xl shadow-md mt-2 sm:mt-0 font-bold bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Video className="w-4 h-4 mr-2" /> Monitor Status
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{selectedPatient.email} · {selectedPatient.phone || "No phone"}</p>
                  {selectedPatient.medicalHistory && (
                    <div className="bg-muted/40 rounded-lg p-3 text-sm text-foreground">
                      <p className="font-medium text-xs text-muted-foreground mb-1">Medical History</p>
                      {selectedPatient.medicalHistory}
                    </div>
                  )}
                  {selectedPatient.allergies && (
                    <div className="bg-destructive/10 rounded-lg p-3 text-sm mt-2">
                      <p className="font-medium text-xs text-destructive mb-1">Allergies</p>
                      {selectedPatient.allergies}
                    </div>
                  )}
                </div>

                <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-foreground">Emotion History (ECI Trend)</h3>
                    </div>
                  </div>
                  {patientEmotions.length > 0 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={patientEmotions}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                        <Tooltip />
                        <Line type="monotone" dataKey="eci" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-8">No emotion data recorded yet.</p>
                  )}
                </div>

                <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-foreground">Medications</h3>
                    </div>
                    <Button size="sm" onClick={openAddMed} className="rounded-lg text-xs">
                      <Plus className="w-3 h-3 mr-1" /> Add
                    </Button>
                  </div>

                  <AnimatePresence>
                    {showMedForm && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-muted/40 rounded-xl p-4 mb-4 border border-border overflow-hidden"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Medication Name *</label>
                            <Input value={medForm.name} onChange={e => setMedForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Sertraline" className="mt-1 h-9" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Dosage *</label>
                            <Input value={medForm.dosage} onChange={e => setMedForm(f => ({ ...f, dosage: e.target.value }))} placeholder="e.g. 50mg" className="mt-1 h-9" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Frequency *</label>
                            <Input value={medForm.frequency} onChange={e => setMedForm(f => ({ ...f, frequency: e.target.value }))} placeholder="e.g. Once daily" className="mt-1 h-9" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Scheduled Time *</label>
                            <Input type="time" value={medForm.scheduledTime} onChange={e => setMedForm(f => ({ ...f, scheduledTime: e.target.value }))} className="mt-1 h-9" />
                          </div>
                          <div className="col-span-2">
                            <label className="text-xs font-medium text-muted-foreground">Instructions</label>
                            <Input value={medForm.instructions} onChange={e => setMedForm(f => ({ ...f, instructions: e.target.value }))} placeholder="e.g. Take with food" className="mt-1 h-9" />
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <Button size="sm" onClick={saveMedication} disabled={saving} className="rounded-lg text-xs">
                            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : editingMed ? "Update" : "Save"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setShowMedForm(false)} className="rounded-lg text-xs">
                            <X className="w-3 h-3 mr-1" /> Cancel
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {patientMeds.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No medications prescribed.</p>
                  ) : (
                    <div className="space-y-2">
                      {patientMeds.map(med => (
                        <div key={med.id} className="flex items-center justify-between p-3 bg-background rounded-xl border border-border">
                          <div>
                            <p className="font-medium text-sm text-foreground">{med.name}</p>
                            <p className="text-xs text-muted-foreground">{med.dosage} · {med.frequency} · {med.scheduledTime}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="ghost" onClick={() => openEditMed(med)} className="h-7 w-7 p-0 rounded-lg">
                              <Activity className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => deleteMedication(med.id)} className="h-7 w-7 p-0 rounded-lg text-destructive hover:text-destructive">
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-card rounded-2xl border border-border p-10 shadow-sm flex flex-col items-center justify-center text-center">
                <UserRound className="w-12 h-12 text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold text-foreground mb-1">Select a Patient</h3>
                <p className="text-sm text-muted-foreground">Click on a patient to view their records and manage medications.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Monitor Modal */}
      <AnimatePresence>
        {showMonitor && selectedPatient && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex justify-center p-4 md:p-8 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card border border-border shadow-2xl rounded-3xl w-full max-w-4xl overflow-hidden flex flex-col my-auto"
            >
              <div className="p-6 border-b border-border flex justify-between items-center bg-muted/30">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-primary" />
                    Live Emotion Monitor
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Analyzing metrics for {selectedPatient.firstName} {selectedPatient.lastName}
                  </p>
                </div>
                <Button variant="ghost" size="icon" className="rounded-full bg-background" onClick={() => { setShowMonitor(false); setIsTracking(false); }}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                     <h3 className="font-semibold text-sm">Patient Video Feed</h3>
                     <Button 
                       size="sm" 
                       variant={isTracking ? "destructive" : "default"} 
                       className="rounded-lg h-8 text-xs font-bold"
                       onClick={() => setIsTracking(!isTracking)}
                     >
                       {isTracking ? <><Pause className="w-3 h-3 mr-1" /> Pause</> : <><Play className="w-3 h-3 mr-1" /> Resume</>}
                     </Button>
                  </div>
                  <div className="aspect-video bg-black rounded-2xl overflow-hidden relative border border-primary/20 shadow-inner">
                    <WebcamTracker isActive={isTracking} onEmotionDetected={setCurrentEmotion} />
                    {!isTracking && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm z-10">
                        <p className="font-bold text-muted-foreground">Feed Paused</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-sm mb-3">Live Analysis</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-muted/40 border border-border rounded-2xl p-4 text-center">
                         <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Detected Emotion</p>
                         <p className="text-2xl font-black capitalize">{currentEmotion?.emotion || "--"}</p>
                      </div>
                      <div className="bg-muted/40 border border-border rounded-2xl p-4 text-center">
                         <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Confidence Rating</p>
                         <p className="text-2xl font-black">{currentEmotion ? Math.round(currentEmotion.confidence * 100) : "--"}%</p>
                      </div>
                      <div className="col-span-2 bg-primary/5 border border-primary/20 rounded-2xl p-4 flex justify-between items-center">
                         <div>
                           <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">Emotion Complexity Index (ECI)</p>
                           <p className="text-sm font-medium text-muted-foreground">Overall stress/intensity score</p>
                         </div>
                         <p className="text-3xl font-black text-primary">{currentEmotion ? Math.round(currentEmotion.eci * 100) : "--"}%</p>
                      </div>
                    </div>
                  </div>
                  
                  {currentEmotion && (() => {
                    const report = getRiskReport(currentEmotion.eci, currentEmotion.emotion);
                    if (!report) return null;
                    const ReportIcon = report.icon;
                    return (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={report.level}
                        className={cn("rounded-2xl border p-5", report.color)}
                      >
                        <div className="flex items-center gap-2 mb-2">
                           <ReportIcon className="w-5 h-5" />
                           <h3 className="font-bold text-lg">Risk Report: {report.level}</h3>
                        </div>
                        <p className="text-sm font-medium opacity-90">{report.text}</p>
                      </motion.div>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
