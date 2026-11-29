"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

export default function ServerWarmup() {
  const pathname = usePathname();
  const isDashboardUpload = pathname === "/dashboard";
  const [isAwake, setIsAwake] = useState(false);
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (!isDashboardUpload) return;

    let hideTimeout: ReturnType<typeof setTimeout> | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    const checkHealth = async () => {
      try {
        const url = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001";
        const res = await fetch(`${url}/health/`);
        if (res.ok) {
          setIsAwake(true);
          hideTimeout = setTimeout(() => setShow(false), 1000);
          if (interval) {
            clearInterval(interval);
            interval = null;
          }
        }
      } catch {
        // Service is still starting up
      }
    };

    checkHealth();
    interval = setInterval(checkHealth, 5000);

    return () => {
      if (interval) clearInterval(interval);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, [isDashboardUpload]);

  if (!isDashboardUpload) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="fixed top-3 sm:top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[92vw] max-w-sm"
          role="status"
          aria-live="polite"
        >
          <div className="bg-card/90 backdrop-blur-md border border-border shadow-xl rounded-2xl sm:rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-4">
            {!isAwake ? (
              <>
                <div className="relative flex h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 bg-primary"></span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                    Connecting to AI service...
                  </span>
                  <span className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate">
                    This may take up to a minute on first load
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                </div>
                <span className="text-xs sm:text-sm font-bold text-foreground">
                  AI service ready
                </span>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
