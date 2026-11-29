"use client";

import { useState, useRef } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldAlert,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import PrescriptionViewer from "./PrescriptionViewer";

interface Medicine {
  id: string;
  name: string;
  dosage: string;
  food_relation: string;
  duration_days: number;
  durationDefaulted: boolean;
}

type InvalidField = {
  id: string;
  field: "name" | "dosage" | "duration_days";
};

export default function EditableMedicineTable({
  prescriptionId,
  initialMedicines,
  imagePreviewUrl,
  onComplete,
}: {
  prescriptionId: string;
  initialMedicines: any[];
  imagePreviewUrl?: string | null;
  onComplete: () => void;
}) {
  const nextIdRef = useRef(0);
  const makeId = () => {
    nextIdRef.current += 1;
    return `med-${nextIdRef.current}`;
  };

  const [medicines, setMedicines] = useState<Medicine[]>(() =>
    initialMedicines.map((m) => {
      const hasValidDuration =
        typeof m.duration_days === "number" && m.duration_days >= 1;
      return {
        id: makeId(),
        name: m.name || "",
        dosage: m.dosage || "",
        food_relation: m.food_relation || "After Food",
        duration_days: hasValidDuration ? m.duration_days : 7,
        durationDefaulted: !hasValidDuration,
      };
    })
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<InvalidField | null>(null);
  const [showMobileImage, setShowMobileImage] = useState(false);

  const handleUpdate = (
    id: string,
    field: "name" | "dosage" | "food_relation" | "duration_days",
    value: string | number
  ) => {
    setError(null);
    if (fieldError?.id === id && fieldError.field === field) {
      setFieldError(null);
    }
    setMedicines((prev) =>
      prev.map((med) =>
        med.id === id
          ? {
              ...med,
              [field]: value,
              ...(field === "duration_days" ? { durationDefaulted: false } : {}),
            }
          : med
      )
    );
  };

  const handleRemove = (id: string) => {
    setError(null);
    if (fieldError?.id === id) {
      setFieldError(null);
    }
    setMedicines((prev) => prev.filter((med) => med.id !== id));
  };

  const handleAdd = () => {
    setError(null);
    setFieldError(null);
    setMedicines((prev) => [
      ...prev,
      {
        id: makeId(),
        name: "",
        dosage: "",
        food_relation: "After Food",
        duration_days: 7,
        durationDefaulted: true,
      },
    ]);
  };

  const validateMedicines = (): { message: string; invalid: InvalidField | null } | null => {
    if (medicines.length === 0) {
      return { message: "Add at least one medicine before saving.", invalid: null };
    }
    for (let i = 0; i < medicines.length; i++) {
      const med = medicines[i];
      if (!med.name.trim()) {
        return {
          message: `Medicine #${i + 1} is missing a name. Fill it in or remove the empty row.`,
          invalid: { id: med.id, field: "name" },
        };
      }
      if (!med.dosage.trim()) {
        return {
          message: `Medicine #${i + 1} (${med.name.trim()}) is missing a dosage.`,
          invalid: { id: med.id, field: "dosage" },
        };
      }
      if (!Number.isFinite(med.duration_days) || med.duration_days < 1) {
        return {
          message: `Medicine #${i + 1} (${med.name.trim()}) must have a duration of at least 1 day.`,
          invalid: { id: med.id, field: "duration_days" },
        };
      }
    }
    return null;
  };

  const handleSave = async () => {
    const validation = validateMedicines();
    if (validation) {
      setError(validation.message);
      setFieldError(validation.invalid);
      toast.error(validation.message);
      return;
    }

    setIsSaving(true);
    setError(null);
    setFieldError(null);

    const payload = medicines.map((m) => ({
      name: m.name.trim(),
      dosage: m.dosage.trim(),
      food_relation: m.food_relation,
      duration_days: Math.max(1, Math.round(m.duration_days)),
    }));

    try {
      const token = localStorage.getItem("mediremind_token");
      const res = await fetch(
        `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001").replace(/\/$/, "")}/api/prescription/${prescriptionId}/medicines`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ medicines: payload }),
        }
      );

      if (!res.ok) {
        let message = "Failed to save medicines. Please try again.";
        try {
          const data = await res.json();
          if (data?.detail) message = data.detail;
          else if (data?.message) message = data.message;
        } catch {
          // ignore non-JSON error body
        }
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(
        `${payload.length} ${payload.length === 1 ? "medicine" : "medicines"} saved to your schedule`
      );
      onComplete();
    } catch {
      const message = "Unable to reach the server. Your edits are still here—please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const isFieldInvalid = (id: string, field: InvalidField["field"]) =>
    fieldError?.id === id && fieldError.field === field;

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 border-b border-border pb-4 gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            <Edit2 className="w-5 h-5 text-primary" />
            Review Medicines
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Verify extracted names, dosages, meal timing, and course duration against your prescription.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-xl hover:bg-secondary/80 font-medium text-sm transition-colors border border-border self-start sm:self-auto w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="w-4 h-4" /> Add Row
        </button>
      </div>

      {/* Inline Medical Verification Disclaimer */}
      <div
        role="note"
        className="mb-5 p-3 sm:p-3.5 rounded-xl bg-secondary/70 border border-border flex items-start gap-2.5 text-xs sm:text-sm text-foreground"
      >
        <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="font-semibold">Verify before saving:</span> MediRemind AI assists with transcription, not medical advice. Confirm every medicine name, dosage, and duration against the original prescription.
        </p>
      </div>

      {/* Mobile Collapsible Prescription Reference Viewer (< lg) */}
      {imagePreviewUrl && (
        <div className="lg:hidden mb-5">
          <button
            type="button"
            onClick={() => setShowMobileImage((prev) => !prev)}
            aria-expanded={showMobileImage}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-secondary/60 border border-border text-sm font-semibold text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2">
              {showMobileImage ? <EyeOff className="w-4 h-4 text-primary" /> : <Eye className="w-4 h-4 text-primary" />}
              {showMobileImage ? "Hide Prescription Photo" : "View Prescription Photo"}
            </span>
            <span className="text-xs text-muted-foreground">Reference</span>
          </button>
          <AnimatePresence>
            {showMobileImage && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 rounded-2xl border border-border bg-background p-2.5">
                  <PrescriptionViewer
                    src={imagePreviewUrl}
                    alt="Uploaded prescription reference"
                    maxHeightClass="max-h-80"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Main Content: Side-by-side on lg+ when imagePreviewUrl is present */}
      <div className={imagePreviewUrl ? "lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start" : ""}>
        {imagePreviewUrl && (
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20 rounded-2xl border border-border bg-background p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
              Original Prescription
            </p>
            <PrescriptionViewer
              src={imagePreviewUrl}
              alt="Uploaded prescription reference"
              maxHeightClass="max-h-[460px]"
            />
          </aside>
        )}

        <div className={imagePreviewUrl ? "lg:col-span-7" : ""}>
          {/* Mobile Card View (< md) */}
          <div className="block md:hidden space-y-4 mb-6">
            <AnimatePresence>
              {medicines.map((med, idx) => (
                <motion.div
                  key={med.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="p-4 rounded-2xl bg-secondary/40 border border-border space-y-3 relative"
                >
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <span className="text-xs font-bold text-primary tracking-wide uppercase">
                      Medicine #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(med.id)}
                      aria-label={`Remove medicine ${idx + 1}`}
                      className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title="Remove medicine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor={`med-name-mobile-${med.id}`}
                      className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1"
                    >
                      Medicine Name
                    </label>
                    <input
                      id={`med-name-mobile-${med.id}`}
                      aria-invalid={isFieldInvalid(med.id, "name")}
                      value={med.name}
                      onChange={(e) => handleUpdate(med.id, "name", e.target.value)}
                      className={`bg-background border px-3 py-2 rounded-xl w-full text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                        isFieldInvalid(med.id, "name")
                          ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                          : "border-border focus:border-primary focus-visible:ring-ring"
                      }`}
                      placeholder="e.g. Paracetamol"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor={`med-dosage-mobile-${med.id}`}
                        className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1"
                      >
                        Dosage
                      </label>
                      <input
                        id={`med-dosage-mobile-${med.id}`}
                        aria-invalid={isFieldInvalid(med.id, "dosage")}
                        value={med.dosage}
                        onChange={(e) => handleUpdate(med.id, "dosage", e.target.value)}
                        className={`bg-background border px-3 py-2 rounded-xl w-full text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                          isFieldInvalid(med.id, "dosage")
                            ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                            : "border-border focus:border-primary focus-visible:ring-ring"
                        }`}
                        placeholder="e.g. 500mg"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label
                          htmlFor={`med-duration-mobile-${med.id}`}
                          className="block text-[11px] font-semibold text-muted-foreground uppercase"
                        >
                          Duration (Days)
                        </label>
                        {med.durationDefaulted && (
                          <span
                            title="Duration was not detected and defaulted to 7 days — please verify"
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20"
                          >
                            Verify
                          </span>
                        )}
                      </div>
                      <input
                        id={`med-duration-mobile-${med.id}`}
                        aria-invalid={isFieldInvalid(med.id, "duration_days")}
                        type="number"
                        min={1}
                        max={365}
                        value={med.duration_days}
                        onChange={(e) =>
                          handleUpdate(
                            med.id,
                            "duration_days",
                            e.target.value === "" ? 0 : parseInt(e.target.value, 10)
                          )
                        }
                        className={`bg-background border px-3 py-2 rounded-xl w-full text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                          isFieldInvalid(med.id, "duration_days")
                            ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                            : "border-border focus:border-primary focus-visible:ring-ring"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`med-timing-mobile-${med.id}`}
                      className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1"
                    >
                      Timing
                    </label>
                    <select
                      id={`med-timing-mobile-${med.id}`}
                      value={med.food_relation}
                      onChange={(e) => handleUpdate(med.id, "food_relation", e.target.value)}
                      className="bg-background border border-border focus:border-primary px-3 py-2 rounded-xl w-full text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                    >
                      <option value="Before Food">Before Food</option>
                      <option value="After Food">After Food</option>
                      <option value="With Food">With Food</option>
                    </select>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block overflow-x-auto mb-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-sm">
                  <th className="pb-3 font-medium px-2">Medicine Name</th>
                  <th className="pb-3 font-medium px-2">Dosage</th>
                  <th className="pb-3 font-medium px-2">Timing</th>
                  <th className="pb-3 font-medium px-2 w-28">Days</th>
                  <th className="pb-3 font-medium px-2">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <AnimatePresence>
                  {medicines.map((med, idx) => (
                    <motion.tr
                      key={med.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="group hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-3 px-2">
                        <input
                          aria-label={`Medicine ${idx + 1} name`}
                          aria-invalid={isFieldInvalid(med.id, "name")}
                          value={med.name}
                          onChange={(e) => handleUpdate(med.id, "name", e.target.value)}
                          className={`bg-transparent border px-3 py-2 rounded-lg w-full text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                            isFieldInvalid(med.id, "name")
                              ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                              : "border-transparent hover:border-border focus:border-primary focus-visible:ring-ring"
                          }`}
                          placeholder="e.g. Paracetamol"
                        />
                      </td>
                      <td className="py-3 px-2">
                        <input
                          aria-label={`Medicine ${idx + 1} dosage`}
                          aria-invalid={isFieldInvalid(med.id, "dosage")}
                          value={med.dosage}
                          onChange={(e) => handleUpdate(med.id, "dosage", e.target.value)}
                          className={`bg-transparent border px-3 py-2 rounded-lg w-full text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                            isFieldInvalid(med.id, "dosage")
                              ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                              : "border-transparent hover:border-border focus:border-primary focus-visible:ring-ring"
                          }`}
                          placeholder="e.g. 500mg"
                        />
                      </td>
                      <td className="py-3 px-2">
                        <select
                          aria-label={`Medicine ${idx + 1} meal timing`}
                          value={med.food_relation}
                          onChange={(e) => handleUpdate(med.id, "food_relation", e.target.value)}
                          className="bg-transparent border border-transparent hover:border-border focus:border-primary px-3 py-2 rounded-lg w-full text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors appearance-none"
                        >
                          <option className="bg-background text-foreground" value="Before Food">
                            Before Food
                          </option>
                          <option className="bg-background text-foreground" value="After Food">
                            After Food
                          </option>
                          <option className="bg-background text-foreground" value="With Food">
                            With Food
                          </option>
                        </select>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            aria-label={`Medicine ${idx + 1} duration in days`}
                            aria-invalid={isFieldInvalid(med.id, "duration_days")}
                            type="number"
                            min={1}
                            max={365}
                            value={med.duration_days}
                            onChange={(e) =>
                              handleUpdate(
                                med.id,
                                "duration_days",
                                e.target.value === "" ? 0 : parseInt(e.target.value, 10)
                              )
                            }
                            className={`bg-transparent border px-2.5 py-2 rounded-lg w-16 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 transition-colors ${
                              isFieldInvalid(med.id, "duration_days")
                                ? "border-destructive ring-2 ring-destructive/40 focus-visible:ring-destructive"
                                : "border-transparent hover:border-border focus:border-primary focus-visible:ring-ring"
                            }`}
                          />
                          {med.durationDefaulted && (
                            <span
                              title="Duration was not detected and defaulted to 7 days — please verify"
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0"
                            >
                              Verify
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(med.id)}
                          aria-label={`Remove medicine ${idx + 1}`}
                          title="Remove medicine"
                          className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          <div className="sticky bottom-0 z-20 -mx-4 px-4 py-3 bg-card/95 backdrop-blur-md border-t border-border md:static md:mx-0 md:px-0 md:py-0 md:bg-transparent md:backdrop-blur-none md:border-t-0">
            {medicines.length > 0 && !error && (
              <p className="mb-2.5 text-xs text-muted-foreground text-center md:text-left">
                Ready to schedule{" "}
                <span className="font-semibold text-foreground">
                  {medicines.length} {medicines.length === 1 ? "medicine" : "medicines"}
                </span>{" "}
                ({Array.from(new Set(medicines.map((m) => m.food_relation))).join(" · ")})
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="mb-3 p-3.5 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive text-xs sm:text-sm font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base sm:text-lg shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving details...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Save &amp; Continue to Reminders
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
