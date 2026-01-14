"use client";

import { useRouter } from "next/navigation";
import { BarChart3, ArrowLeft, Briefcase } from "lucide-react";
import Navbar from "@/components/layout/navbar";

export default function DashboardPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar />

      <main className="flex-1 flex items-center justify-center py-12 px-6">
        <div className="max-w-lg w-full text-center">
          {/* Icon */}
          <div className="mx-auto w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mb-6">
            <BarChart3 className="h-10 w-10 text-blue-600" />
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Dashboard (Coming Soon)
          </h1>

          {/* Subtitle */}
          <p className="text-slate-600 mb-8">
            This is a temporary placeholder. We&apos;ll plug analytics here next.
          </p>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => router.push("/deals")}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Kanban
            </button>

            <button
              onClick={() => router.push("/admin/deals")}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
            >
              <Briefcase className="h-4 w-4" />
              View Deals
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
