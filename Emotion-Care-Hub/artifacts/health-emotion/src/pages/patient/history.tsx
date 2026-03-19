import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { FileText, UserRound, Phone, Mail, MapPin, AlertCircle, Loader2, Save, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PatientHistory() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [profileRes, doctorRes] = await Promise.allSettled([
        fetch(`/api/patients/${user.id}`, { headers: getAuthHeaders(), credentials: "include" }),
        fetch(`/api/patients/${user.id}/doctor`, { headers: getAuthHeaders(), credentials: "include" }),
      ]);

      if (profileRes.status === "fulfilled" && profileRes.value.ok) {
        setProfile(await profileRes.value.json());
      }
      if (doctorRes.status === "fulfilled" && doctorRes.value.ok) {
        setDoctor(await doctorRes.value.json());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-10">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Medical Records</h1>
            <p className="text-muted-foreground mt-1">Manage your health history and emergency contacts.</p>
          </div>
          <Button variant="outline" className="rounded-xl font-bold px-6">
            <Save className="w-4 h-4 mr-2" />
            Update Profile
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <section className="bg-card rounded-2xl border border-border p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6 border-b border-border pb-4">
                  <FileText className="w-6 h-6 text-primary" />
                  <h2 className="text-xl font-bold text-foreground">Medical History</h2>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                       <AlertCircle className="w-4 h-4 text-primary/60" /> Detailed History
                    </h3>
                    <div className="min-h-[200px] p-6 bg-muted/40 rounded-2xl border border-border text-foreground leading-relaxed">
                      {profile?.medicalHistory || "No detailed medical history recorded."}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-background border border-border rounded-xl">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Blood type</span>
                      <span className="text-lg font-black text-primary uppercase">{profile?.bloodType || "N/A"}</span>
                    </div>
                    <div className="p-4 bg-background border border-border rounded-xl">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Allergies</span>
                      <span className="text-sm font-medium text-foreground">{profile?.allergies || "None identified"}</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-card rounded-2xl border border-border p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6 border-b border-border pb-4">
                  <UserRound className="w-6 h-6 text-primary" />
                  <h2 className="text-xl font-bold text-foreground">Physical Profile</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                   <div className="text-center p-4">
                      <span className="text-xs text-muted-foreground block mb-1">Age</span>
                      <span className="text-xl font-bold">28</span>
                   </div>
                   <div className="text-center p-4 border-l border-border">
                      <span className="text-xs text-muted-foreground block mb-1">Height</span>
                      <span className="text-xl font-bold">175 cm</span>
                   </div>
                   <div className="text-center p-4 border-l border-border">
                      <span className="text-xs text-muted-foreground block mb-1">Weight</span>
                      <span className="text-xl font-bold">72 kg</span>
                   </div>
                   <div className="text-center p-4 border-l border-border">
                      <span className="text-xs text-muted-foreground block mb-1">BMI</span>
                      <span className="text-xl font-bold text-green-600">23.5</span>
                   </div>
                </div>
              </section>
            </div>

            <div className="space-y-8">
              <section className="bg-card rounded-2xl border border-border p-6 shadow-sm ring-2 ring-destructive/5 border-destructive/10">
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-destructive/10 rounded-lg text-destructive">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">Emergency Contacts</h2>
                </div>

                <div className="space-y-6">
                  {doctor && (
                    <div className="space-y-3">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Primary Physician</p>
                      <div className="bg-muted/30 p-4 rounded-xl border border-border group hover:border-primary/30 transition-colors">
                        <p className="font-bold text-foreground">Dr. {doctor.firstName} {doctor.lastName}</p>
                        <p className="text-xs text-muted-foreground mb-3">{doctor.specialization}</p>
                        <div className="space-y-2">
                          <a href={`tel:${doctor.phone}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                            <Phone className="w-3.5 h-3.5" /> {doctor.phone || "+1 (555) 000-0000"}
                          </a>
                          <a href={`mailto:${doctor.email}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                            <Mail className="w-3.5 h-3.5" /> {doctor.email}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                    <div className="space-y-3">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Family Contact</p>
                      <div className="bg-muted/30 p-4 rounded-xl border border-border group hover:border-primary/20 transition-all">
                        <p className="font-bold text-foreground truncate">John Doe (Brother)</p>
                        <div className="space-y-2 mt-3">
                          <a href="tel:+15551234567" className="flex items-center gap-2 text-sm text-primary hover:underline group-hover:translate-x-1 transition-transform">
                            <Phone className="w-3.5 h-3.5" /> +1 (555) 123-4567
                          </a>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="w-3.5 h-3.5" /> 123 Health St, NY
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Mental Health Support</p>
                      <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 group hover:border-primary/30 transition-all">
                        <p className="font-bold text-primary">Wellness Center Hotline</p>
                        <div className="space-y-2 mt-3">
                          <a href="tel:18005553333" className="flex items-center gap-2 text-sm text-primary hover:underline group-hover:translate-x-1 transition-transform">
                            <Phone className="w-3.5 h-3.5" /> 1-800-555-SAFE
                          </a>
                          <div className="flex items-center gap-2 text-sm text-primary/60">
                            <Clock className="w-3.5 h-3.5" /> Available 24/7
                          </div>
                        </div>
                      </div>
                    </div>
                </div>
              </section>

              <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
                <h4 className="font-bold text-primary mb-2">Need Help?</h4>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  If you are experiencing a medical emergency, please dial your local emergency number (911/999) immediately.
                </p>
                <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg">
                  Mental Health Crisis Line
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
