export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'

export default async function MailboxesPage() {
  const supabase = createServiceClient()

  const { data: accounts } = await supabase
    .from('email_accounts')
    .select('*, clients(name)')
    .order('status')
    .order('email')

  function healthColor(score: number | null) {
    if (score === null) return 'text-gray-500'
    if (score >= 80) return 'text-green-400'
    if (score >= 50) return 'text-yellow-400'
    return 'text-red-400'
  }

  function statusBadge(status: string | null) {
    const map: Record<string, string> = {
      CONNECTED: 'bg-green-900 text-green-300',
      ALERT: 'bg-red-900 text-red-300',
      DISCONNECTED: 'bg-gray-800 text-gray-400',
    }
    return (
      <span className={`text-xs px-2 py-0.5 rounded font-medium ${map[status ?? ''] ?? 'bg-gray-800 text-gray-400'}`}>
        {status ?? 'UNKNOWN'}
      </span>
    )
  }

  const alerts = accounts?.filter(a => a.status === 'ALERT').length ?? 0

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Mailboxes</h1>
        <div className="flex gap-4 text-sm text-gray-400">
          <span>{accounts?.length ?? 0} total</span>
          {alerts > 0 && <span className="text-red-400 font-medium">{alerts} alerts</span>}
        </div>
      </div>

      <div className="rounded-lg border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Client</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Provider</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Daily Limit</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Sent Today</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">7d Health</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">3d Bounce</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">7d Reply</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Warmup</th>
            </tr>
          </thead>
          <tbody>
            {accounts?.map((a, i) => (
              <tr
                key={a.id}
                className={`border-b border-gray-800 transition-colors ${a.status === 'ALERT' ? 'bg-red-950/20 hover:bg-red-950/30' : i % 2 === 0 ? 'hover:bg-gray-900' : 'bg-gray-900/30 hover:bg-gray-900'}`}
              >
                <td className="px-4 py-3 font-mono text-xs text-white">{a.email}</td>
                <td className="px-4 py-3 text-gray-300">{(a as any).clients?.name ?? '—'}</td>
                <td className="px-4 py-3">{statusBadge(a.status)}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{a.provider?.replace('_', ' ') ?? '—'}</td>
                <td className="px-4 py-3 text-right text-gray-300">{a.daily_limit ?? '—'}</td>
                <td className="px-4 py-3 text-right text-gray-300">{a.emails_sent_today}</td>
                <td className={`px-4 py-3 text-right font-medium ${healthColor(a.health_7d)}`}>
                  {a.health_7d != null ? `${a.health_7d.toFixed(0)}%` : '—'}
                </td>
                <td className="px-4 py-3 text-right">
                  {a.bounce_rate_3d != null ? (
                    <span className={a.bounce_rate_3d > 3 ? 'text-red-400 font-medium' : 'text-gray-300'}>
                      {a.bounce_rate_3d.toFixed(1)}%
                    </span>
                  ) : <span className="text-gray-500">—</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  {a.reply_rate_7d != null ? (
                    <span className="text-green-400">{a.reply_rate_7d.toFixed(1)}%</span>
                  ) : <span className="text-gray-500">—</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded ${a.warmup_status === 'ACTIVE' ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                    {a.warmup_status ?? 'OFF'}
                  </span>
                </td>
              </tr>
            ))}
            {!accounts?.length && (
              <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-500">No mailboxes found. Run a sync first.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
