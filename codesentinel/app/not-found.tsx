import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center px-6">
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,59,48,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,48,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      <div className="relative z-10 text-center max-w-md">
        <div className="w-16 h-16 bg-red-500/20 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <div className="text-red-500 font-mono text-5xl font-bold mb-2">404</div>
        <h1 className="text-white font-mono font-bold text-xl mb-3">Page Not Found</h1>
        <p className="text-zinc-500 font-mono text-sm mb-8 leading-relaxed">
          This page doesn&apos;t exist or the scan report may have expired.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link href="/"
            className="flex items-center gap-2 bg-red-500 hover:bg-red-400 text-white font-mono font-bold text-sm px-5 py-2.5 rounded-xl transition-all">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>
            Back to Scanner
          </Link>
          <Link href="/history"
            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono font-bold text-sm px-5 py-2.5 rounded-xl transition-all">
            View History
          </Link>
        </div>
      </div>
    </div>
  );
}
