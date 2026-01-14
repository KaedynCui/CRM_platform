import Link from "next/link";
import { Search, ArrowLeft, FileText, User } from "lucide-react";
import { search, SearchResult } from "@/lib/search";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const results = await search(query);

  // Separate results by type for display
  const dealResults = results.filter((r) => r.type === "DEAL");
  const contactResults = results.filter((r) => r.type === "CONTACT");

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="flex h-16 items-center px-6 gap-4">
          <Link
            href="/admin/deals"
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Back to Deals</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Search Results
          </h1>
          {query && (
            <p className="text-slate-600">
              {results.length} result{results.length !== 1 ? "s" : ""} for{" "}
              <span className="font-medium text-slate-900">&quot;{query}&quot;</span>
            </p>
          )}
        </div>

        {!query || query.length < 2 ? (
          <EmptyState
            icon={<Search className="h-12 w-12 text-slate-300" />}
            title="Enter a search term"
            description="Search for deals by name or contacts by name, email, or phone"
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Search className="h-12 w-12 text-slate-300" />}
            title="No results found"
            description={`We couldn't find any deals or contacts matching "${query}"`}
          />
        ) : (
          <div className="space-y-6">
            {/* Deals Section */}
            {dealResults.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Deals ({dealResults.length})
                </h2>
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <ul className="divide-y divide-slate-100">
                    {dealResults.map((result) => (
                      <ResultItem key={result.id} result={result} />
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* Contacts Section */}
            {contactResults.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <User className="h-5 w-5 text-emerald-600" />
                  Contacts ({contactResults.length})
                </h2>
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <ul className="divide-y divide-slate-100">
                    {contactResults.map((result) => (
                      <ResultItem key={result.id} result={result} />
                    ))}
                  </ul>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function ResultItem({ result }: { result: SearchResult }) {
  return (
    <li>
      <Link
        href={result.url}
        className="flex items-center gap-4 px-4 py-4 hover:bg-slate-50 transition-colors group"
      >
        {/* Icon */}
        <div
          className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${
            result.type === "DEAL"
              ? "bg-blue-100 text-blue-600"
              : "bg-emerald-100 text-emerald-600"
          }`}
        >
          {result.type === "DEAL" ? (
            <FileText className="h-5 w-5" />
          ) : (
            <User className="h-5 w-5" />
          )}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
              {result.title}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                result.type === "DEAL"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {result.type}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 truncate">
            {result.subtitle}
          </p>
        </div>
      </Link>
    </li>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center py-16">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="text-lg font-medium text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-500 max-w-md mx-auto">{description}</p>
    </div>
  );
}
