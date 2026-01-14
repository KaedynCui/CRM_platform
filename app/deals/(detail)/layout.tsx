export default function DetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Clean layout - NO sidebar, only main content
  return (
    <div className="min-h-screen bg-slate-50">
      {children}
    </div>
  );
}
