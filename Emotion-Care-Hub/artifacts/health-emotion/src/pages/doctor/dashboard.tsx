import { useState, useEffect } from "react";
import { useLocation } from "wouter";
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
  const [location, setLocation] = useLocation();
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
    // If on overview and clicking a patient, maybe stay on overview. If on a specific tab, stay on that tab. 
    // They are just switching the active patient context.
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
            {!selectedPatient ? (
              <div className="bg-card rounded-2xl border border-border p-10 shadow-sm flex flex-col items-center justify-center text-center h-full min-h-[400px]">
                <UserRound className="w-12 h-12 text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold text-foreground mb-1">Select a Patient</h3>
                <p className="text-sm text-muted-foreground">Click on a patient from the roster to view their {location.split('/').pop()}.</p>
              </div>
            ) : (
              <>
                {/* OVERVIEW TAB */}
                {(location === "/doctor/dashboard" || location === "/doctor") && (
                  <div className="space-y-4">
                    <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                      <h3 className="font-semibold text-xl text-foreground mb-1">
                        {selectedPatient.firstName} {selectedPatient.lastName}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">{selectedPatient.email} · {selectedPatient.phone || "No phone provided"}</p>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-primary/5 rounded-xl p-4 border border-primary/10">
                           <p className="text-xs font-bold text-primary uppercase tracking-wider mb-1">Recent ECI Trend</p>
                           <p className="text-2xl font-black text-foreground">
                             {patientEmotions.length > 0 ? patientEmotions[patientEmotions.length - 1].eci + "%" : "N/A"}
                           </p>
                        </div>
                        <div className="bg-primary/5 rounded-xl p-4 border border-primary/10">
                           <p className="text-xs font-bold text-primary uppercase tracking-wider mb-1">Active Medications</p>
                           <p className="text-2xl font-black text-foreground">{patientMeds.length}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-4 h-4 text-primary" />
                        <h3 className="font-semibold text-foreground">Emotion History</h3>
                      </div>
                      {patientEmotions.length > 0 ? (
                        <ResponsiveContainer width="100%" height={200}>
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
                  </div>
                )}

                {/* LIVE PATIENT TRACING TAB */}
                {location.startsWith("/doctor/tracing") && (
                  <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-primary" />
                        <h3 className="font-semibold text-xl text-foreground">Live Patient Tracing</h3>
                      </div>
                      <Button 
                        onClick={() => { setShowMonitor(true); setIsTracking(true); setCurrentEmotion(null); }} 
                        className="rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Video className="w-4 h-4 mr-2" /> Start Live Monitor
                      </Button>
                    </div>
                    
                    <div className="bg-muted/30 rounded-xl p-8 text-center border border-border mt-4">
                      <Video className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                      <h4 className="text-lg font-medium text-foreground mb-2">Real-time Emotion Analytics</h4>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        Initiate a live tracing session to monitor {selectedPatient.firstName}'s facial expressions and emotional complexity index in real-time.
                      </p>
                    </div>
                  </div>
                )}

                {/* PATIENT MEDICAL RECORDS TAB */}
                {location.startsWith("/doctor/records") && (
                  <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-6">
                      <UserRound className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold text-xl text-foreground">Medical Records</h3>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Full Name</p>
                          <p className="font-medium">{selectedPatient.firstName} {selectedPatient.lastName}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Contact Details</p>
                          <p className="font-medium text-sm">{selectedPatient.email}<br/>{selectedPatient.phone || "No phone provided"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Date of Birth</p>
                          <p className="font-medium">{selectedPatient.dateOfBirth ? new Date(selectedPatient.dateOfBirth).toLocaleDateString() : "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Gender</p>
                          <p className="font-medium capitalize">{selectedPatient.gender || "Not specified"}</p>
                        </div>
                      </div>

                      <div className="border-t border-border pt-6">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Clinical History</p>
                        <div className="bg-muted/20 rounded-xl p-4 border border-border min-h-[100px]">
                          {selectedPatient.medicalHistory ? (
                            <p className="text-sm leading-relaxed">{selectedPatient.medicalHistory}</p>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No medical history documented for this patient.</p>
                          )}
                        </div>
                      </div>

                      <div className="pt-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                          <AlertCircle className="w-3 h-3 text-destructive" /> Known Allergies
                        </p>
                        <div className="bg-destructive/5 rounded-xl p-4 border border-destructive/20 min-h-[60px]">
                          {selectedPatient.allergies ? (
                            <p className="text-sm text-destructive font-medium">{selectedPatient.allergies}</p>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No known allergies reported.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* PATIENT MEDICATIONS TAB */}
                {location.startsWith("/doctor/medications") && (
                  <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <Pill className="w-5 h-5 text-primary" />
                        <h3 className="font-semibold text-xl text-foreground">Prescriptions</h3>
                      </div>
                      <Button size="sm" onClick={openAddMed} className="rounded-lg">
                        <Plus className="w-4 h-4 mr-1" /> Prescribe New
                      </Button>
                    </div>

                    <AnimatePresence>
                      {showMedForm && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-muted/40 rounded-xl p-4 mb-6 border border-border overflow-hidden"
                        >
                          <h4 className="font-semibold text-sm mb-3">{editingMed ? "Edit Prescription" : "New Prescription"}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Medication Name *</label>
                              <Input value={medForm.name} onChange={e => setMedForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Sertraline" className="mt-1" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Dosage *</label>
                              <Input value={medForm.dosage} onChange={e => setMedForm(f => ({ ...f, dosage: e.target.value }))} placeholder="e.g. 50mg" className="mt-1" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Frequency *</label>
                              <Input value={medForm.frequency} onChange={e => setMedForm(f => ({ ...f, frequency: e.target.value }))} placeholder="e.g. Once daily" className="mt-1" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Scheduled Time *</label>
                              <Input type="time" value={medForm.scheduledTime} onChange={e => setMedForm(f => ({ ...f, scheduledTime: e.target.value }))} className="mt-1" />
                            </div>
                            <div className="md:col-span-2">
                              <label className="text-xs font-medium text-muted-foreground">Special Instructions</label>
                              <Input value={medForm.instructions} onChange={e => setMedForm(f => ({ ...f, instructions: e.target.value }))} placeholder="e.g. Take with food" className="mt-1" />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-4">
                            <Button variant="ghost" onClick={() => setShowMedForm(false)} className="rounded-lg">Cancel</Button>
                            <Button onClick={saveMedication} disabled={saving} className="rounded-lg">
                              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                              {editingMed ? "Update Prescription" : "Save Prescription"}
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {patientMeds.length === 0 ? (
                      <div className="text-center py-10 bg-muted/20 rounded-xl border border-border">
                        <Pill className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                        <p className="text-muted-foreground font-medium">No active medications.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {patientMeds.map(med => (
                          <div key={med.id} className="flex items-center justify-between p-4 bg-background rounded-xl border border-border shadow-sm hover:border-primary/30 transition-colors">
                            <div>
                              <p className="font-bold text-base text-foreground mb-1 text-primary">{med.name} <span className="text-muted-foreground font-normal text-sm">({med.dosage})</span></p>
                              <p className="text-sm font-medium text-foreground">{med.frequency} at {med.scheduledTime}</p>
                              {med.instructions && <p className="text-xs text-muted-foreground mt-1 bg-muted inline-block px-2 py-1 rounded-md">Instructions: {med.instructions}</p>}
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button size="sm" variant="outline" onClick={() => openEditMed(med)} className="rounded-lg text-xs h-8">
                                Edit
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => deleteMedication(med.id)} className="rounded-lg text-xs h-8 text-destructive border-transparent hover:border-destructive/30 hover:bg-destructive/10">
                                Remove
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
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
