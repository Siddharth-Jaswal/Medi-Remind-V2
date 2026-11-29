"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { Clock, Calendar, CheckCircle, FileText, Loader2, ArrowLeft, Trash2, Plus, AlertCircle, Settings, X } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function HistoryPage() {
  const { token, user, updateUser } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Tab State
  const [activeTab, setActiveTab] = useState<"reminders" | "prescriptions" | "settings">("reminders");
  
  // State for Add Reminder inline form
  const [addingForMed, setAddingForMed] = useState<string | null>(null);
  const [newTime, setNewTime] = useState("");

  // Deletion modal state (prescription or individual reminder)
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingReminder, setDeletingReminder] = useState<{ id: string; label: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isDeleteModalOpen = Boolean(deletingId || deletingReminder);

  useEffect(() => {
    if (!isDeleteModalOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = setTimeout(() => {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusable?.[0]?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        setDeletingId(null);
        setDeletingReminder(null);
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isDeleteModalOpen, isDeleting]);

  // Settings Telegram Chat ID state
  const [chatIdInput, setChatIdInput] = useState(user?.telegram_chat_id || "");
  const [isSavingChatId, setIsSavingChatId] = useState(false);
  const [chatIdError, setChatIdError] = useState<string | null>(null);

  useEffect(() => {
    setChatIdInput(user?.telegram_chat_id || "");
  }, [user?.telegram_chat_id]);

  const fetchHistory = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/prescription/history`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      
      if (!res.ok) throw new Error("Failed to load history");
      
      const data = await res.json();
      setHistory(data.history || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const toggleReminder = async (reminderId: string) => {
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/reminders/${reminderId}/toggle`, {
        method: "PATCH",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        await fetchHistory();
      } else {
        let message = "Failed to update reminder";
        try {
          const data = await res.json();
          if (data?.detail) message = data.detail;
        } catch {
          // ignore non-JSON error
        }
        toast.error(message);
      }
    } catch {
      toast.error("Unable to reach the server to update reminder");
    }
  };

  const confirmDeleteReminder = async () => {
    if (!deletingReminder) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/reminders/${deletingReminder.id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Reminder deleted");
        setDeletingReminder(null);
        await fetchHistory();
      } else {
        let message = "Failed to delete reminder";
        try {
          const data = await res.json();
          if (data?.detail) message = data.detail;
        } catch {
          // ignore non-JSON error
        }
        toast.error(message);
      }
    } catch {
      toast.error("Unable to reach the server to delete reminder");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddReminder = async (medicineId: string) => {
    if (!newTime) {
      toast.error("Please select a reminder time");
      return;
    }
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/reminders/`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}` 
        },
        body: JSON.stringify({ medicine_id: medicineId, reminder_time: newTime })
      });
      if (res.ok) {
        setAddingForMed(null);
        setNewTime("");
        toast.success("Reminder added");
        await fetchHistory();
      } else {
        let message = "Failed to add reminder";
        try {
          const data = await res.json();
          if (data?.detail) message = data.detail;
        } catch {
          // ignore non-JSON error
        }
        toast.error(message);
      }
    } catch {
      toast.error("Unable to reach the server to add reminder");
    }
  };

  const handleUpdateChatId = async () => {
    const trimmed = chatIdInput.trim();
    if (!trimmed) {
      const message = "Please enter your Telegram Chat ID.";
      setChatIdError(message);
      toast.error(message);
      return;
    }
    setIsSavingChatId(true);
    setChatIdError(null);
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/telegram/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ chat_id: trimmed })
      });
      if (res.ok) {
        updateUser({ telegram_chat_id: trimmed });
        toast.success("Telegram Chat ID updated and verified!");
      } else {
        let message = "Verification failed";
        try {
          const err = await res.json();
          if (err?.detail) message = err.detail;
        } catch {
          // ignore non-JSON error
        }
        setChatIdError(message);
        toast.error(message);
      }
    } catch {
      const message = "Failed to connect to server";
      setChatIdError(message);
      toast.error(message);
    } finally {
      setIsSavingChatId(false);
    }
  };

  const confirmDeletePrescription = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    
    try {
      const res = await fetch(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/prescription/${deletingId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Prescription deleted successfully");
        setDeletingId(null);
        fetchHistory();
      } else {
        toast.error("Failed to delete prescription");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    } finally {
      setIsDeleting(false);
    }
  };

  const allReminders = history.flatMap(p => 
    p.medicines.flatMap((m: any) => 
      m.reminders.map((r: any) => ({
        ...r,
        medicineName: m.name,
        dosage: m.dosage,
        food: m.food_relation,
        durationDays: m.duration_days,
      }))
    )
  ).sort((a, b) => a.time.localeCompare(b.time));

  const activeReminders = allReminders.filter((r) => Boolean(r.active));
  const nowHHMM = new Date().toTimeString().slice(0, 5);
  const nextTodayDose = activeReminders.find((r) => (r.time || "") >= nowHHMM);
  const nextDose = nextTodayDose || activeReminders[0] || null;
  const isNextDoseTomorrow = Boolean(nextDose && !nextTodayDose);

  const reminderGroups = [
    {
      label: "Morning",
      items: allReminders.filter((r) => (r.time || "") < "12:00"),
    },
    {
      label: "Afternoon",
      items: allReminders.filter((r) => (r.time || "") >= "12:00" && (r.time || "") < "17:00"),
    },
    {
      label: "Evening",
      items: allReminders.filter((r) => (r.time || "") >= "17:00"),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <>
      <main className="container mx-auto px-3 sm:px-6 py-6 sm:py-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-10">
            <div className="flex items-center gap-3 sm:gap-4">
              <Link
                href="/dashboard"
                aria-label="Back to upload prescription"
                className="p-2 bg-secondary hover:bg-secondary/80 rounded-full transition-colors border border-border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="w-5 h-5 text-muted-foreground" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Schedule &amp; History</h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">Welcome back, {user?.name}. Manage your reminders.</p>
              </div>
            </div>
          </div>

          {/* Pill Tabs */}
          <div
            role="tablist"
            aria-label="Dashboard sections"
            className="grid grid-cols-3 p-1 bg-secondary rounded-xl sm:rounded-2xl w-full md:w-fit mb-6 sm:mb-8 border border-border text-center"
          >
            <button
              type="button"
              role="tab"
              id="tab-reminders"
              aria-controls="panel-reminders"
              aria-selected={activeTab === "reminders"}
              onClick={() => setActiveTab("reminders")}
              className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-lg sm:rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === "reminders" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {activeTab === "reminders" && (
                <motion.div
                  layoutId="pillTab"
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-primary rounded-lg sm:rounded-xl shadow-md"
                />
              )}
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 relative z-10 shrink-0" />
              <span className="relative z-10 truncate">Reminders</span>
            </button>
            <button
              type="button"
              role="tab"
              id="tab-prescriptions"
              aria-controls="panel-prescriptions"
              aria-selected={activeTab === "prescriptions"}
              onClick={() => setActiveTab("prescriptions")}
              className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-lg sm:rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === "prescriptions" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {activeTab === "prescriptions" && (
                <motion.div
                  layoutId="pillTab"
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-primary rounded-lg sm:rounded-xl shadow-md"
                />
              )}
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 relative z-10 shrink-0" />
              <span className="relative z-10 truncate">Prescriptions</span>
            </button>
            <button
              type="button"
              role="tab"
              id="tab-settings"
              aria-controls="panel-settings"
              aria-selected={activeTab === "settings"}
              onClick={() => setActiveTab("settings")}
              className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-lg sm:rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === "settings" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {activeTab === "settings" && (
                <motion.div
                  layoutId="pillTab"
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-primary rounded-lg sm:rounded-xl shadow-md"
                />
              )}
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 relative z-10 shrink-0" />
              <span className="relative z-10 truncate">Settings</span>
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-24 sm:py-32">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : error ? (
            <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-2xl flex items-center gap-3 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === "reminders" ? (
                <motion.div 
                  key="reminders"
                  role="tabpanel"
                  id="panel-reminders"
                  aria-labelledby="tab-reminders"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {allReminders.length === 0 ? (
                    <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-8 sm:p-16 text-center shadow-sm">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                        <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                      </div>
                      <p className="text-lg sm:text-xl font-semibold mb-2">No active reminders</p>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-8 max-w-sm mx-auto">You don&apos;t have any reminders scheduled yet. Add one from your past prescriptions.</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("prescriptions")}
                        className="px-5 sm:px-6 py-2.5 sm:py-3 bg-secondary text-foreground text-sm font-semibold rounded-xl hover:bg-secondary/80 transition-colors border border-border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        View Prescriptions
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {nextDose ? (
                        <div className="rounded-2xl bg-secondary/60 border border-border px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg shrink-0">
                              {nextDose.time}
                            </span>
                            <p className="text-xs sm:text-sm text-foreground font-medium truncate">
                              {isNextDoseTomorrow ? "All doses complete today · Next tomorrow: " : "Next dose: "}
                              <span className="font-bold">{nextDose.medicineName}</span>{" "}
                              <span className="text-muted-foreground">
                                ({nextDose.dosage} · {nextDose.food})
                              </span>
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-muted-foreground shrink-0">
                            {activeReminders.length} of {allReminders.length} active
                          </span>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-secondary/40 border border-border px-4 sm:px-5 py-3 text-xs sm:text-sm text-muted-foreground">
                          All {allReminders.length} reminders are currently paused. Toggle a switch below to resume alerts.
                        </div>
                      )}
                      {reminderGroups.map((group) => (
                        <section key={group.label} aria-label={`${group.label} reminders`} className="space-y-3">
                          <div className="flex items-center justify-between px-1">
                            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
                              {group.label}
                            </h2>
                            <span className="text-xs font-medium text-muted-foreground">
                              {group.items.length}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            {group.items.map((r, idx) => (
                              <motion.div 
                                key={r.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: idx * 0.04 }}
                                className={`flex items-center justify-between p-4 sm:p-5 rounded-2xl border shadow-sm transition-all gap-3 ${
                                  r.active ? "bg-card border-border hover:shadow-md" : "bg-secondary/50 border-transparent opacity-60 grayscale-[0.5]"
                                }`}
                              >
                                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                  <div className={`font-mono font-bold text-base sm:text-lg px-3 sm:px-4 py-2 sm:py-3 rounded-xl shrink-0 ${
                                    r.active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                                  }`}>
                                    {r.time}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-sm sm:text-base text-foreground leading-tight truncate">{r.medicineName}</p>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">
                                      {r.dosage} • {r.food}
                                      {r.durationDays ? ` • ${r.durationDays}d course` : ""}
                                    </p>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={Boolean(r.active)}
                                    aria-label={`Toggle ${r.time} reminder for ${r.medicineName}`}
                                    onClick={() => toggleReminder(r.id)}
                                    className={`w-11 sm:w-12 h-6 sm:h-7 rounded-full flex items-center p-0.5 sm:p-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                      r.active ? "bg-primary justify-end" : "bg-muted-foreground/30 justify-start"
                                    }`}
                                  >
                                    <motion.div
                                      layout
                                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                      className="w-5 h-5 bg-card rounded-full shadow-md"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingReminder({ id: r.id, label: `${r.time} (${r.medicineName})` })}
                                    aria-label={`Delete ${r.time} reminder for ${r.medicineName}`}
                                    className="p-1.5 sm:p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-colors ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    title="Delete reminder"
                                  >
                                    <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                  </button>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : activeTab === "prescriptions" ? (
                <motion.div 
                  key="prescriptions"
                  role="tabpanel"
                  id="panel-prescriptions"
                  aria-labelledby="tab-prescriptions"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 sm:space-y-6"
                >
                  {history.length === 0 ? (
                    <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-8 sm:p-16 text-center shadow-sm">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                        <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                      </div>
                      <p className="text-lg sm:text-xl font-semibold mb-2">No prescriptions yet</p>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-8 max-w-sm mx-auto">Upload a prescription to start tracking your medicines and get automated reminders.</p>
                      <Link href="/dashboard" className="inline-block px-5 sm:px-6 py-2.5 sm:py-3 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:opacity-90 transition-all shadow-md">
                        Upload Prescription
                      </Link>
                    </div>
                  ) : (
                    history.map((prescription, pIdx) => (
                      <motion.div 
                        key={prescription._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: pIdx * 0.1 }}
                        className="bg-card border border-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 overflow-hidden shadow-sm"
                      >
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3 border-b border-border pb-4 sm:pb-6">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-xs font-bold text-primary uppercase tracking-wider">Prescription Record</p>
                              <div className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-md flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Processed
                              </div>
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                              Added on {new Date(prescription.created_at).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                            </p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setDeletingId(prescription._id)}
                            aria-label={`Delete prescription from ${new Date(prescription.created_at).toLocaleDateString()}`}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-destructive hover:bg-destructive/10 rounded-xl transition-colors border border-transparent hover:border-destructive/20 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Delete
                          </button>
                        </div>

                        {/* Mobile Cards View (< md) */}
                        <div className="block md:hidden space-y-3">
                          {prescription.medicines.map((m: any) => (
                            <div key={m._id} className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-bold text-sm text-foreground">{m.name}</p>
                                  <p className="text-xs text-muted-foreground">{m.dosage} • {m.food_relation}</p>
                                </div>
                              </div>

                              <div className="pt-1">
                                <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1.5">Scheduled Times</p>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {m.reminders.map((r: any) => (
                                    <span key={r.id} className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                                      r.active ? "bg-primary/10 text-primary border-primary/20" : "bg-secondary text-muted-foreground border-transparent"
                                    }`}>
                                      {r.time}
                                    </span>
                                  ))}
                                  
                                  {addingForMed === m._id ? (
                                    <div className="flex items-center gap-1 bg-secondary border border-border p-1 rounded-lg">
                                      <input 
                                        type="time" 
                                        aria-label={`New reminder time for ${m.name}`}
                                        value={newTime}
                                        onChange={(e) => setNewTime(e.target.value)}
                                        className="bg-transparent text-foreground text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded border-none px-1 font-medium"
                                        autoFocus
                                      />
                                      <button 
                                        type="button"
                                        aria-label="Save reminder time"
                                        onClick={() => handleAddReminder(m._id)}
                                        className="p-1 bg-primary text-primary-foreground rounded-md hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        <CheckCircle className="w-3 h-3" />
                                      </button>
                                      <button 
                                        type="button"
                                        aria-label="Cancel adding reminder"
                                        onClick={() => setAddingForMed(null)}
                                        className="p-1 text-muted-foreground hover:text-foreground rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button 
                                      type="button"
                                      aria-label={`Add reminder time for ${m.name}`}
                                      onClick={() => {
                                        setAddingForMed(m._id);
                                        setNewTime("08:00");
                                      }}
                                      className="p-1 border border-dashed border-border text-muted-foreground hover:text-primary hover:border-primary/50 rounded-md flex items-center gap-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span className="text-[11px]">Add</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table View (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="text-muted-foreground border-b border-border">
                                <th className="pb-3 font-medium min-w-[150px]">Medicine</th>
                                <th className="pb-3 font-medium">Dosage</th>
                                <th className="pb-3 font-medium">Timing</th>
                                <th className="pb-3 font-medium">Reminders</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {prescription.medicines.map((m: any) => (
                                <tr key={m._id} className="hover:bg-secondary/30 transition-colors">
                                  <td className="py-4 font-semibold text-foreground">{m.name}</td>
                                  <td className="py-4 text-muted-foreground">{m.dosage}</td>
                                  <td className="py-4 text-muted-foreground">{m.food_relation}</td>
                                  <td className="py-4">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {m.reminders.map((r: any) => (
                                        <span key={r.id} className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                                          r.active ? "bg-primary/10 text-primary border-primary/20" : "bg-secondary text-muted-foreground border-transparent"
                                        }`}>
                                          {r.time}
                                        </span>
                                      ))}
                                      
                                      {/* Add Reminder Inline */}
                                      {addingForMed === m._id ? (
                                        <div className="flex items-center gap-1 bg-secondary border border-border p-1 rounded-lg">
                                          <input 
                                            type="time" 
                                            aria-label={`New reminder time for ${m.name}`}
                                            value={newTime}
                                            onChange={(e) => setNewTime(e.target.value)}
                                            className="bg-transparent text-foreground text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded border-none px-2 font-medium"
                                            autoFocus
                                          />
                                          <button 
                                            type="button"
                                            aria-label="Save reminder time"
                                            onClick={() => handleAddReminder(m._id)}
                                            className="p-1 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                          >
                                            <CheckCircle className="w-3.5 h-3.5" />
                                          </button>
                                          <button 
                                            type="button"
                                            aria-label="Cancel adding reminder"
                                            onClick={() => setAddingForMed(null)}
                                            className="p-1 text-muted-foreground hover:text-foreground transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ) : (
                                        <button 
                                          type="button"
                                          aria-label={`Add new reminder time for ${m.name}`}
                                          onClick={() => {
                                            setAddingForMed(m._id);
                                            setNewTime("08:00");
                                          }}
                                          className="p-1.5 border border-dashed border-border text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 rounded-lg flex items-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                          title="Add new reminder time"
                                        >
                                          <Plus className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    ))
                  )}
                </motion.div>
              ) : (
                <motion.div 
                  key="settings"
                  role="tabpanel"
                  id="panel-settings"
                  aria-labelledby="tab-settings"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm max-w-2xl">
                    <h2 className="text-lg sm:text-xl font-bold mb-4 flex items-center gap-2">
                      <Settings className="w-5 h-5 text-primary" /> Profile Settings
                    </h2>
                    <div className="mb-4 sm:mb-6">
                      <p className="text-xs sm:text-sm text-muted-foreground mb-1">Name</p>
                      <p className="text-sm sm:text-base font-semibold text-foreground">{user?.name}</p>
                    </div>
                    <div className="mb-4 sm:mb-6">
                      <p className="text-xs sm:text-sm text-muted-foreground mb-1">Email</p>
                      <p className="text-sm sm:text-base font-semibold text-foreground">{user?.email}</p>
                    </div>
                    
                    <hr className="border-border my-4 sm:my-6" />
                    
                    <h3 className="font-bold text-sm sm:text-base mb-2 sm:mb-3">Telegram Notifications</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                      Update your Telegram Chat ID to change where your medicine reminders are sent. 
                      A verification message will be sent to confirm the change.
                    </p>

                    <ol className="list-decimal list-inside text-xs sm:text-sm text-muted-foreground space-y-1.5 mb-5 bg-secondary/50 border border-border rounded-xl p-3.5">
                      <li>Open Telegram and search for <strong className="text-foreground">@userinfobot</strong></li>
                      <li>Click <strong className="text-foreground">Start</strong> to get your numeric Chat ID</li>
                      <li>Paste your ID below and click <strong className="text-foreground">Update Chat ID</strong></li>
                    </ol>
                    
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-end max-w-md">
                      <div className="w-full">
                        <label htmlFor="chatIdInput" className="block text-xs sm:text-sm font-medium text-foreground mb-1.5">Chat ID</label>
                        <input 
                          type="text" 
                          id="chatIdInput"
                          value={chatIdInput}
                          onChange={(e) => {
                            setChatIdError(null);
                            setChatIdInput(e.target.value);
                          }}
                          placeholder="e.g. 123456789"
                          className="w-full bg-secondary border border-border rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all font-medium"
                        />
                      </div>
                      <button 
                        type="button"
                        onClick={handleUpdateChatId}
                        disabled={isSavingChatId || !chatIdInput.trim()}
                        className="w-full sm:w-auto py-2.5 sm:py-3 px-5 sm:px-6 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-sm whitespace-nowrap text-sm flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isSavingChatId ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Verifying...
                          </>
                        ) : (
                          "Update Chat ID"
                        )}
                      </button>
                    </div>
                    {chatIdError && (
                      <div
                        role="alert"
                        className="mt-3 p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive text-xs sm:text-sm font-medium flex items-start gap-2 max-w-md"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{chatIdError}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Delete Confirmation Modal (Prescription or Reminder) */}
      <AnimatePresence>
        {(deletingId || deletingReminder) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isDeleting) {
                setDeletingId(null);
                setDeletingReminder(null);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          >
            <motion.div 
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-3xl p-8 max-w-sm w-full shadow-lg"
            >
              <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-6">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
              <h2 id="delete-dialog-title" className="text-xl font-bold mb-2 text-foreground">
                {deletingId ? "Delete Prescription?" : "Delete Reminder?"}
              </h2>
              <p className="text-muted-foreground mb-8 text-sm">
                {deletingId
                  ? "This action cannot be undone. All associated medicines and active reminders will be permanently removed."
                  : `This will permanently remove the reminder for ${deletingReminder?.label}.`}
              </p>
              
              <div className="flex items-center gap-3 w-full">
                <button 
                  type="button"
                  onClick={() => {
                    setDeletingId(null);
                    setDeletingReminder(null);
                  }}
                  disabled={isDeleting}
                  className="flex-1 py-3 px-4 bg-secondary text-secondary-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={deletingId ? confirmDeletePrescription : confirmDeleteReminder}
                  disabled={isDeleting}
                  className="flex-1 py-3 px-4 bg-destructive text-destructive-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
