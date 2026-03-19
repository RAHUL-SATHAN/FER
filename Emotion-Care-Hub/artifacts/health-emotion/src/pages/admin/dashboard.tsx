import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users, UserPlus, ShieldAlert, Activity, Loader2, X, CheckCircle, XCircle, Edit2, Trash2, Plus
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function getAuthHeaders() {
  const token = localStorage.getItem("health_emotion_token");
  return token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
}

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-red-100 text-red-700",
  doctor: "bg-blue-100 text-blue-700",
  counsellor: "bg-purple-100 text-purple-700",
  patient: "bg-green-100 text-green-700",
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [assignModal, setAssignModal] = useState<any>(null);
  const [assignDoctorId, setAssignDoctorId] = useState("");
  const [form, setForm] = useState({
    username: "", email: "", password: "", role: "patient",
    firstName: "", lastName: "", phone: "",
  });

  const stats = {
    patients: users.filter(u => u.role === "patient").length,
    doctors: users.filter(u => u.role === "doctor").length,
    counsellors: users.filter(u => u.role === "counsellor").length,
    admins: users.filter(u => u.role === "admin").length,
  };

  const fetchUsers = async () => {
    setLoading(true);
    const res = await fetch("/api/users", { headers: getAuthHeaders(), credentials: "include" });
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  };

  const fetchDoctors = async () => {
    const res = await fetch("/api/doctors", { headers: getAuthHeaders(), credentials: "include" });
    if (res.ok) setDoctors(await res.json());
  };

  useEffect(() => {
    fetchUsers();
    fetchDoctors();
  }, []);

  const filtered = filterRole === "all" ? users : users.filter(u => u.role === filterRole);

  const openAddUser = () => {
    setEditingUser(null);
    setForm({ username: "", email: "", password: "", role: "patient", firstName: "", lastName: "", phone: "" });
    setShowForm(true);
  };

  const openEditUser = (u: any) => {
    setEditingUser(u);
    setForm({ username: u.username, email: u.email, password: "", role: u.role, firstName: u.firstName, lastName: u.lastName, phone: u.phone || "" });
    setShowForm(true);
  };

  const saveUser = async () => {
    setSaving(true);
    try {
      if (editingUser) {
        const res = await fetch(`/api/users/${editingUser.id}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          credentials: "include",
          body: JSON.stringify({ email: form.email, firstName: form.firstName, lastName: form.lastName, phone: form.phone }),
        });
        if (res.ok) {
          const updated = await res.json();
          setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
          setShowForm(false);
        }
      } else {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: getAuthHeaders(),
          credentials: "include",
          body: JSON.stringify(form),
        });
        if (res.ok) {
          await fetchUsers();
          setShowForm(false);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: any) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    if (res.ok) {
      const updated = await res.json();
      setUsers(prev => prev.map(x => x.id === u.id ? updated : x));
    }
  };

  const deleteUser = async (id: number) => {
    await fetch(`/api/users/${id}`, { method: "DELETE", headers: getAuthHeaders(), credentials: "include" });
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  const assignDoctor = async () => {
    if (!assignModal || !assignDoctorId) return;
    await fetch("/api/assign-doctor", {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify({ patientId: assignModal.id, doctorId: parseInt(assignDoctorId) }),
    });
    setAssignModal(null);
    setAssignDoctorId("");
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">System Administration</h1>
            <p className="text-muted-foreground text-sm">Manage users, roles, and system settings.</p>
          </div>
          <Button onClick={openAddUser} className="rounded-xl">
            <UserPlus className="w-4 h-4 mr-2" /> Add User
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Patients", val: stats.patients, icon: Users, color: "text-green-600", bg: "bg-green-500/10" },
            { label: "Doctors", val: stats.doctors, icon: Activity, color: "text-blue-600", bg: "bg-blue-500/10" },
            { label: "Counsellors", val: stats.counsellors, icon: Users, color: "text-purple-600", bg: "bg-purple-500/10" },
            { label: "Admins", val: stats.admins, icon: ShieldAlert, color: "text-red-600", bg: "bg-red-500/10" },
          ].map((s, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.bg} ${s.color}`}>
                <s.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{s.val}</p>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-card border border-border rounded-2xl p-5 shadow-sm overflow-hidden"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-foreground">{editingUser ? "Edit User" : "Create New User"}</h3>
                <Button size="sm" variant="ghost" onClick={() => setShowForm(false)} className="h-7 w-7 p-0 rounded-lg">
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">First Name *</label>
                  <Input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} className="mt-1 h-9" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Last Name *</label>
                  <Input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} className="mt-1 h-9" />
                </div>
                {!editingUser && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Username *</label>
                    <Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} className="mt-1 h-9" />
                  </div>
                )}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Email *</label>
                  <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="mt-1 h-9" />
                </div>
                {!editingUser && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Password *</label>
                    <Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className="mt-1 h-9" />
                  </div>
                )}
                {!editingUser && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Role *</label>
                    <select
                      value={form.role}
                      onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                      className="mt-1 w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                      <option value="counsellor">Counsellor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Phone</label>
                  <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1 h-9" />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" onClick={saveUser} disabled={saving} className="rounded-lg">
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : editingUser ? "Update" : "Create"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowForm(false)} className="rounded-lg">Cancel</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {assignModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-card rounded-2xl border border-border p-6 shadow-xl w-full max-w-sm">
              <h3 className="font-semibold text-foreground mb-4">Assign Doctor to {assignModal.firstName} {assignModal.lastName}</h3>
              <select
                value={assignDoctorId}
                onChange={e => setAssignDoctorId(e.target.value)}
                className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select doctor...</option>
                {doctors.map(d => (
                  <option key={d.userId} value={d.userId}>Dr. {d.firstName} {d.lastName} - {d.specialization || "General"}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <Button size="sm" onClick={assignDoctor} className="rounded-lg">Assign</Button>
                <Button size="sm" variant="ghost" onClick={() => setAssignModal(null)} className="rounded-lg">Cancel</Button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              Users
            </h2>
            <div className="flex gap-2">
              {["all", "patient", "doctor", "counsellor", "admin"].map(role => (
                <button
                  key={role}
                  onClick={() => setFilterRole(role)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                    filterRole === role ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map(u => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                            {u.firstName?.[0]}{u.lastName?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{u.firstName} {u.lastName}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{u.username}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${ROLE_COLORS[u.role] || "bg-gray-100 text-gray-700"}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.isActive ? (
                          <span className="flex items-center gap-1 text-xs text-green-600"><CheckCircle className="w-3 h-3" />Active</span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-red-500"><XCircle className="w-3 h-3" />Inactive</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {u.role === "patient" && (
                            <Button size="sm" variant="ghost" onClick={() => setAssignModal(u)} className="h-7 px-2 rounded-lg text-xs text-blue-600 hover:text-blue-600">
                              Assign Dr.
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => openEditUser(u)} className="h-7 w-7 p-0 rounded-lg">
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => toggleActive(u)} className={`h-7 px-2 rounded-lg text-xs ${u.isActive ? "text-orange-500 hover:text-orange-500" : "text-green-600 hover:text-green-600"}`}>
                            {u.isActive ? "Disable" : "Enable"}
                          </Button>
                          {u.id !== user?.id && (
                            <Button size="sm" variant="ghost" onClick={() => deleteUser(u.id)} className="h-7 w-7 p-0 rounded-lg text-destructive hover:text-destructive">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
