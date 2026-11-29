"use client";

import DragDropZone from "@/components/upload/DragDropZone";

export default function DashboardPage() {
  return (
    <main className="container mx-auto px-3 sm:px-6 py-6 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-10 text-center px-2">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-4 tracking-tight">
            Upload Prescription
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Upload or take a photo of your medical prescription. Our AI will automatically extract medicines and set up reminders.
          </p>
        </div>

        <DragDropZone />
      </div>
    </main>
  );
}
