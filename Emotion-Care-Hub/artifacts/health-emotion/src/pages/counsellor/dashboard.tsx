import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Calendar, Video, Clock, User, Plus, Loader2, X, ExternalLink, UserRound, Pill, TrendingUp, Activity
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function CounsellorDashboard() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientMeds, setPatientMeds] = useState<any[]>([]);
  const [patientEmotions, setPatientEmotions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: "",
    scheduledAt: "",
    duration: "45",
    notes: "",
    meetingLink: "",
  });

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch("/api/appointments", { headers: getAuthHeaders(), credentials: "include" })
        .then(r => r.ok ? r.json() : []),
      fetch("/api/patients", { headers: getAuthHeaders(), credentials: "include" })
        .then(r => r.ok ? r.json() : []),
    ]).then(([appts, pts]) => {
      setAppointments(appts);
      setPatients(pts);
    }).finally(() => setLoading(false));
  }, [user]);

  const viewPatient = async (patient: any) => {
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

  const saveAppointment = async () => {
    if (!form.patientId || !form.scheduledAt) return;
    setSaving(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify({
          patientId: parseInt(form.patientId),
          counsellorId: user!.id,
          scheduledAt: form.scheduledAt,
          duration: parseInt(form.duration),
          notes: form.notes,
          meetingLink: form.meetingLink,
        }),
      });
      if (res.ok) {
        const appt = await res.json();
        setAppointments(prev => [appt, ...prev]);
        setShowForm(false);
        setForm({ patientId: "", scheduledAt: "", duration: "45", notes: "", meetingLink: "" });
      }
    } finally {
      setSaving(false);
    }
  };

  const cancelAppointment = async (id: number) => {
    await fetch(`/api/appointments/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify({ status: "cancelled" }),
    });
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: "cancelled" } : a));
  };

  const statusColor = (status: string) =>
    status === "scheduled" ? "bg-blue-100 text-blue-700" :
    status === "completed" ? "bg-green-100 text-green-700" :
    "bg-red-100 text-red-700";

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Counselling Schedule</h1>
            <p className="text-muted-foreground text-sm">Manage appointments and view patient records.</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> Schedule Appointment
          </Button>
        </div>

        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-card border border-border rounded-2xl p-5 shadow-sm overflow-hidden"
            >
              <h3 className="font-semibold text-foreground mb-4">New Appointment</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Patient *</label>
                  <select
                    value={form.patientId}
                    onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))}
                    className="mt-1 w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select patient...</option>
                    {patients.map(p => (
                      <option key={p.userId} value={p.userId}>{p.firstName} {p.lastName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Date & Time *</label>
                  <Input type="datetime-local" value={form.scheduledAt} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))} className="mt-1 h-9" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Duration (minutes)</label>
                  <Input type="number" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} placeholder="45" className="mt-1 h-9" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Meeting Link</label>
                  <Input value={form.meetingLink} onChange={e => setForm(f => ({ ...f, meetingLink: e.target.value }))} placeholder="https://meet.example.com/..." className="mt-1 h-9" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground">Notes</label>
                  <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Session notes..." className="mt-1 h-9" />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" onClick={saveAppointment} disabled={saving} className="rounded-lg">
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : "Schedule"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowForm(false)} className="rounded-lg">Cancel</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* =========================================================
            OVERVIEW TAB 
        ========================================================= */}
        {(location === "/counsellor/dashboard" || location === "/counsellor") && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Upcoming Appointments ({appointments.filter(a => a.status === 'scheduled').length})
              </h3>
              {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
              ) : appointments.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border p-8 text-center text-muted-foreground">
                  No appointments scheduled.
                </div>
              ) : (
                appointments.map((appt, i) => (
                  <motion.div
                    key={appt.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground text-sm">Patient #{appt.patientId}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(appt.scheduledAt).toLocaleString()}
                          <span>· {appt.duration || 30} min</span>
                        </div>
                        {appt.notes && <p className="text-xs text-muted-foreground mt-1">{appt.notes}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(appt.status)}`}>
                        {appt.status}
                      </span>
                      {appt.meetingLink && (
                        <a href={appt.meetingLink} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" className="rounded-lg h-7 text-xs gap-1">
                            <Video className="w-3 h-3" /> Join
                          </Button>
                        </a>
                      )}
                      {appt.status === "scheduled" && (
                        <Button size="sm" variant="ghost" onClick={() => cancelAppointment(appt.id)} className="rounded-lg h-7 text-xs text-destructive hover:text-destructive">
                          Cancel
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <UserRound className="w-4 h-4 text-primary" />
                Quick Patient Lookup
              </h3>
              {patients.length === 0 ? (
                <p className="text-sm text-muted-foreground">No patients found.</p>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                  {patients.map(p => (
                    <button
                      key={p.id}
                      onClick={() => viewPatient(p)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        selectedPatient?.id === p.id
                          ? "bg-primary/10 border-primary/30"
                          : "bg-card border-border hover:border-primary/20"
                      }`}
                    >
                      <p className="font-medium text-sm text-foreground">{p.firstName} {p.lastName}</p>
                      <p className="text-xs text-muted-foreground">{p.email}</p>
                    </button>
                  ))}
                </div>
              )}

              {selectedPatient && (
                <div className="bg-card border border-border rounded-2xl p-4 shadow-sm mt-2">
                  <h4 className="font-semibold text-sm text-foreground mb-2">
                    {selectedPatient.firstName}'s Overview
                  </h4>
                  {selectedPatient.medicalHistory && (
                    <div className="bg-muted/40 rounded-lg p-2 text-xs mb-2">
                      <p className="font-medium text-muted-foreground mb-0.5">Medical Snippet</p>
                      <span className="line-clamp-2">{selectedPatient.medicalHistory}</span>
                    </div>
                  )}
                  <p className="text-xs font-medium text-muted-foreground mt-2 mb-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Emotion History</p>
                  {patientEmotions.length > 0 ? (
                    <ResponsiveContainer width="100%" height={100}>
                      <LineChart data={patientEmotions}>
                        <XAxis dataKey="time" hide />
                        <YAxis domain={[0, 100]} hide />
                        <Tooltip formatter={(v: any) => [`${v}%`, "ECI"]} />
                        <Line type="monotone" dataKey="eci" stroke="hsl(var(--primary))" strokeWidth={1.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-xs text-muted-foreground">No emotion data yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================
            APPOINTMENTS TAB 
        ========================================================= */}
        {location.startsWith("/counsellor/appointments") && (
          <div className="max-w-4xl mx-auto w-full space-y-6">
            <h3 className="font-semibold text-xl text-foreground flex items-center gap-2 mb-6">
              <Calendar className="w-5 h-5 text-primary" />
              All Appointments
            </h3>
            
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
            ) : appointments.length === 0 ? (
              <div className="bg-card rounded-2xl border border-border p-12 text-center text-muted-foreground flex flex-col items-center">
                <Calendar className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <h3 className="font-semibold text-foreground mb-1">No Appointments</h3>
                <p>You have no scheduled appointments. Click "Schedule Appointment" above to create one.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {appointments.map((appt, i) => (
                  <motion.div
                    key={appt.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-primary/20 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground text-base">Patient #{appt.patientId}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Clock className="w-4 h-4" />
                          {new Date(appt.scheduledAt).toLocaleString()}
                          <span>· {appt.duration || 30} minutes</span>
                        </div>
                        {appt.notes && (
                          <div className="mt-2 bg-muted/50 rounded-lg p-2 text-xs text-muted-foreground border border-border/50">
                            <strong>Notes: </strong>{appt.notes}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${statusColor(appt.status)}`}>
                        {appt.status}
                      </span>
                      <div className="flex gap-2 mt-2">
                        {appt.meetingLink && (
                          <a href={appt.meetingLink} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="default" className="rounded-lg text-xs gap-1 bg-blue-600 hover:bg-blue-700">
                              <Video className="w-3 h-3" /> Join Video
                            </Button>
                          </a>
                        )}
                        {appt.status === "scheduled" && (
                          <Button size="sm" variant="outline" onClick={() => cancelAppointment(appt.id)} className="rounded-lg text-xs text-destructive hover:bg-destructive hover:text-destructive-foreground">
                            Cancel Session
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            PATIENT RECORDS TAB
        ========================================================= */}
        {location.startsWith("/counsellor/records") && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            <div className="lg:col-span-1 bg-card rounded-2xl border border-border p-4 shadow-sm h-full max-h-[70vh] flex flex-col">
              <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2 shrink-0">
                <UserRound className="w-4 h-4 text-primary" />
                Assigned Patients ({patients.length})
              </h3>
              {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
              ) : patients.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No patients assigned.</p>
              ) : (
                <div className="space-y-2 overflow-y-auto flex-1 pr-2">
                  {patients.map(p => (
                    <button
                      key={p.id}
                      onClick={() => viewPatient(p)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        selectedPatient?.id === p.id
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-background border-border hover:border-primary/20 hover:bg-primary/5"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
                          {p.firstName?.[0]}{p.lastName?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{p.firstName} {p.lastName}</p>
                          <p className="text-xs text-muted-foreground">{p.email}</p>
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
                  <p className="text-sm text-muted-foreground">Click on a patient to view their clinical records and emotional history.</p>
                </div>
              ) : (
                <div className="bg-card rounded-2xl border border-border p-6 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold text-xl text-foreground">Detailed Medical Records</h3>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/20 p-5 rounded-2xl border border-border">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Full Name</p>
                        <p className="font-bold text-lg">{selectedPatient.firstName} {selectedPatient.lastName}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Contact</p>
                        <p className="font-medium text-sm text-foreground">{selectedPatient.email}<br/>{selectedPatient.phone || "No phone"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Date of Birth</p>
                        <p className="font-medium">{selectedPatient.dateOfBirth ? new Date(selectedPatient.dateOfBirth).toLocaleDateString() : "Not specified"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Known Allergies</p>
                        {selectedPatient.allergies ? (
                          <p className="text-sm text-destructive font-medium">{selectedPatient.allergies}</p>
                        ) : (
                          <p className="text-sm text-muted-foreground italic">None</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Clinical Background</p>
                      <div className="bg-muted/30 rounded-xl p-5 border border-border min-h-[100px] text-sm leading-relaxed text-foreground">
                        {selectedPatient.medicalHistory ? (
                          selectedPatient.medicalHistory
                        ) : (
                          <span className="text-muted-foreground italic">No detailed clinical background has been documented.</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2">
                       <p className="text-xs font-bold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
                         <Activity className="w-3 h-3" /> Recent Emotional State
                       </p>
                       <div className="bg-card border border-border rounded-xl p-5">
                         {patientEmotions.length > 0 ? (
                           <ResponsiveContainer width="100%" height={200}>
                             <LineChart data={patientEmotions}>
                               <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                               <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                               <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                               <Tooltip />
                               <Line type="monotone" dataKey="eci" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                             </LineChart>
                           </ResponsiveContainer>
                         ) : (
                           <p className="text-sm text-muted-foreground text-center py-8">No emotion analytics collected.</p>
                         )}
                       </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
