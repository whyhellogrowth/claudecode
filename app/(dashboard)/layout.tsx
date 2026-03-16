import Link from 'next/link'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-3 flex items-center gap-6">
        <span className="font-semibold text-white tracking-tight">Agency OS</span>
        <Link href="/clients" className="text-sm text-gray-400 hover:text-white transition-colors">Clients</Link>
        <Link href="/mailboxes" className="text-sm text-gray-400 hover:text-white transition-colors">Mailboxes</Link>
        <Link href="/leads" className="text-sm text-gray-400 hover:text-white transition-colors">Interested Leads</Link>
        <Link href="/sales-room" className="text-sm text-gray-400 hover:text-white transition-colors">Sales Room</Link>
      </nav>
      <main className="px-6 py-6 max-w-[1400px] mx-auto">
        {children}
      </main>
    </div>
  )
}
