"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Pill, LogOut, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <Pill className="w-10 h-10 text-primary" />
          <p className="text-muted-foreground font-medium">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  const isUploadActive = pathname === "/dashboard";
  const isHistoryActive = pathname === "/dashboard/history";

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <nav
        aria-label="Dashboard navigation"
        className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-40"
      >
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="flex items-center gap-1.5 sm:gap-2 font-bold text-lg sm:text-xl tracking-tight rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="p-1.5 bg-primary/10 rounded-lg">
              <Pill className="text-primary w-5 h-5" />
            </div>
            <span className="hidden sm:inline">MediRemind</span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-4">
            <Link
              href="/dashboard"
              aria-current={isUploadActive ? "page" : undefined}
              className={`text-xs sm:text-sm px-2.5 py-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isUploadActive
                  ? "font-semibold text-primary bg-primary/10"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Upload Prescription
            </Link>
            <Link
              href="/dashboard/history"
              aria-current={isHistoryActive ? "page" : undefined}
              className={`text-xs sm:text-sm px-2.5 py-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isHistoryActive
                  ? "font-semibold text-primary bg-primary/10"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Schedule &amp; History
            </Link>

            <div className="h-4 sm:h-6 w-px bg-border mx-0.5 sm:mx-1" aria-hidden="true" />

            <div className="flex items-center gap-1 sm:gap-3">
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2 text-sm text-foreground font-medium bg-secondary px-3 py-1.5 rounded-full border border-border">
                <User className="w-4 h-4 text-muted-foreground" />
                <span>{user?.name?.split(" ")[0]}</span>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                title="Log Out"
                className="p-1.5 sm:p-2 hover:bg-destructive/10 rounded-full text-muted-foreground hover:text-destructive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {children}
    </div>
  );
}
