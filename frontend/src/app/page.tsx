"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import { Pill, ArrowRight, FileText, Clock, Bell, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

const SAMPLE_PRESCRIPTION = [
  { raw: "Tab. Omeprazole 20mg", note: "1 cap OD · a.c. dinner × 14d" },
  { raw: "Tab. Metformin 500mg", note: "1 tab OD · before breakfast × 30d" },
  { raw: "Cap. Amoxicillin 500mg", note: "1 cap BD · p.c. × 5d" },
];

const SAMPLE_SCHEDULE = [
  { time: "08:00", med: "Metformin", dosage: "500mg", food: "Before Food", duration: "30 days" },
  { time: "09:00", med: "Amoxicillin", dosage: "500mg", food: "After Food", duration: "5 days" },
  { time: "19:30", med: "Omeprazole", dosage: "20mg", food: "Before Food", duration: "14 days" },
  { time: "21:00", med: "Amoxicillin", dosage: "500mg", food: "After Food", duration: "5 days" },
];

const CLINICAL_EASE = [0.16, 1, 0.3, 1] as const;

export default function LandingPage() {
  const { token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (token) {
      router.push("/dashboard");
    }
  }, [token, router]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300">
      {/* Navbar */}
      <nav className="container mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2 font-bold text-xl sm:text-2xl tracking-tight">
          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-xl">
            <Pill className="text-primary w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <span>MediRemind</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-6">
          <ThemeToggle />
          <Link
            href="/login"
            className="text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="text-xs sm:text-sm font-semibold bg-primary text-primary-foreground px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-md hover:opacity-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto w-full text-center"
        >
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight mb-4 sm:mb-6 text-balance">
            Never miss a dose <br className="hidden md:block" />
            <span className="text-primary">ever again.</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 sm:mb-10 text-balance leading-relaxed px-2">
            Snap or upload your prescription. MediRemind extracts every medicine, lets you verify dosages side by side, and sends timed Telegram reminders.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto px-4">
            <Link
              href="/register"
              className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 sm:px-8 py-3.5 sm:py-4 rounded-full font-bold text-base sm:text-lg w-full sm:w-auto shadow-md hover:opacity-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Start for free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground border border-border px-6 sm:px-8 py-3.5 sm:py-4 rounded-full font-semibold text-base sm:text-lg w-full sm:w-auto hover:bg-secondary/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Sign in
            </Link>
          </div>
        </motion.div>

        {/* Before / After Prescription-to-Schedule Preview */}
        <motion.section
          aria-label="Prescription to schedule preview"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: CLINICAL_EASE }}
          className="max-w-5xl mx-auto mt-12 sm:mt-16 w-full"
        >
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 sm:gap-6 items-stretch">
            {/* Before: Prescription Slip */}
            <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-card border border-border p-5 sm:p-7 shadow-sm flex flex-col justify-between text-left">
              <div>
                <div className="flex items-center justify-between border-b border-border pb-3.5 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-secondary text-primary">
                      <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Before
                      </p>
                      <h2 className="text-base sm:text-lg font-bold text-foreground">
                        Uploaded Prescription
                      </h2>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
                    Rx
                  </span>
                </div>

                <ul className="space-y-3">
                  {SAMPLE_PRESCRIPTION.map((item, idx) => (
                    <motion.li
                      key={item.raw}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.2 + idx * 0.06, ease: CLINICAL_EASE }}
                      className="p-3.5 rounded-xl bg-secondary/50 border border-border"
                    >
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {item.raw}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground mt-1">
                        {item.note}
                      </p>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-muted-foreground mt-4 pt-3 border-t border-border">
                Abbreviations like <span className="font-mono text-foreground">a.c.</span>,{" "}
                <span className="font-mono text-foreground">p.c.</span>, and{" "}
                <span className="font-mono text-foreground">BD</span> are decoded automatically for your review.
              </p>
            </div>

            {/* Center Connector */}
            <div className="lg:col-span-1 flex items-center justify-center py-1 lg:py-0">
              <div className="inline-flex lg:flex-col items-center gap-1.5 px-3 py-2 rounded-full bg-primary/10 text-primary border border-primary/20">
                <ArrowRight className="w-4 h-4 rotate-90 lg:rotate-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Schedule
                </span>
              </div>
            </div>

            {/* After: Structured Daily Schedule */}
            <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-card border border-border p-5 sm:p-7 shadow-sm flex flex-col justify-between text-left">
              <div>
                <div className="flex items-center justify-between border-b border-border pb-3.5 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        After
                      </p>
                      <h2 className="text-base sm:text-lg font-bold text-foreground">
                        Verified Daily Schedule
                      </h2>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {SAMPLE_SCHEDULE.map((slot, idx) => (
                    <motion.li
                      key={`${slot.time}-${slot.med}`}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.3 + idx * 0.06, ease: CLINICAL_EASE }}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/40 border border-border"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2.5 py-1.5 rounded-lg shrink-0">
                          {slot.time}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {slot.med}{" "}
                            <span className="font-normal text-muted-foreground">
                              {slot.dosage}
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {slot.duration}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 border ${
                          slot.food === "Before Food"
                            ? "bg-secondary text-secondary-foreground border-border"
                            : "bg-primary/10 text-primary border-primary/20"
                        }`}
                      >
                        {slot.food}
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
                <Bell className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  Telegram alert at <span className="font-mono font-semibold text-foreground">09:00</span>: &ldquo;Time for Amoxicillin 500mg (After Food)&rdquo;
                </span>
              </div>
            </div>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 sm:py-8 px-4 text-center text-muted-foreground text-xs sm:text-sm space-y-1">
        <p>© 2026 MediRemind AI. Designed for health.</p>
        <p className="text-xs">
          AI-extracted schedules should always be verified against your original prescription.
        </p>
      </footer>
    </div>
  );
}
