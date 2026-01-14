"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";

function NewContactContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const dealId = searchParams.get("dealId");

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 text-blue-600 mb-6">
          <UserPlus className="h-8 w-8" />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Add New Contact
        </h1>

        <p className="text-slate-600 mb-6">
          This feature is coming soon.
          {dealId && (
            <span className="block mt-2 text-sm text-slate-500">
              Contact will be linked to deal: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">{dealId}</code>
            </span>
          )}
        </p>

        <div className="flex flex-col gap-3">
          {dealId ? (
            <Link
              href={`/deals/${dealId}`}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Deal
            </Link>
          ) : (
            <button
              onClick={() => router.back()}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NewContactPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-slate-500">Loading...</div>
        </div>
      }
    >
      <NewContactContent />
    </Suspense>
  );
}
