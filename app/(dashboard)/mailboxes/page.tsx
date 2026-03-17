export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'

export default async function MailboxesPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; status?: string }>
}) {
  const { clientId: filterClientId, status: filterStatus } = await searchParams
  const supabase = createServiceClient()

  const [{ data: accounts }, { data: clients }] = await Promise.all([
    supabase.from('email_accounts').select('*, clients(id, name)').order('status').order('email'),
    supabase.from('clients').select('id, name').order('name'),
  ])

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

  // Apply filters
  let filtered = accounts ?? []
  if (filterClientId) filtered = filtered.filter(a => (a as any).clients?.id === filterClientId)
  if (filterStatus) filtered = filtered.filter(a => a.status === filterStatus)

  // Summary counts (from full set, not filtered)
  const all = accounts ?? []
  const connected = all.filter(a => a.status === 'CONNECTED').length
  const alerts = all.filter(a => a.status === 'ALERT').length
  const disconnected = all.filter(a => a.status === 'DISCONNECTED').length

  const activeClient = clients?.find(c => c.id === filterClientId)

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Mailboxes</h1>
          <div className="flex gap-3 text-sm">
            <span className="text-gray-400">{all.length} total</span>
            <span className="text-green-400">{connected} connected</span>
            {alerts > 0 && <span className="text-red-400 font-medium">{alerts} alerts</span>}
            {disconnected > 0 && <span className="text-gray-500">{disconnected} disconnected</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm">
          {/* Status filter */}
          <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
            {[
              { label: 'All', value: '' },
              { label: 'Alerts', value: 'ALERT' },
              { label: 'Connected', value: 'CONNECTED' },
              { label: 'Disconnected', value: 'DISCONNECTED' },
            ].map(opt => {
              const params = new URLSearchParams()
              if (opt.value) params.set('status', opt.value)
              if (filterClientId) params.set('clientId', filterClientId)
              const href = `/mailboxes?${params.toString()}`
              const isActive = (filterStatus ?? '') === opt.value
              return (
                <a
                  key={opt.value}
                  href={href}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    isActive ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </a>
              )
            })}
          </div>
        </div>
      </div>

      {/* Client filter pills */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <a
          href="/mailboxes"
          className={`text-xs px-3 py-1 rounded-full border transition-colors ${
            !filterClientId ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-700 text-gray-400 hover:text-white'
          }`}
        >
          All clients
        </a>
        {clients?.map(c => {
          const count = all.filter(a => (a as any).clients?.id === c.id).length
          const params = new URLSearchParams()
          params.set('clientId', c.id)
          if (filterStatus) params.set('status', filterStatus)
          return (
            <a
              key={c.id}
              href={`/mailboxes?${params.toString()}`}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                filterClientId === c.id
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'border-gray-700 text-gray-400 hover:text-white'
              }`}
            >
              {c.name} <span className="text-gray-500">({count})</span>
            </a>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          {filterClientId || filterStatus ? 'No mailboxes match filters.' : 'No mailboxes found. Run a sync first.'}
        </div>
      ) : (
        <div className="rounded-lg border border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
                {!filterClientId && <th className="text-left px-4 py-3 text-gray-400 font-medium">Client</th>}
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
              {filtered.map((a, i) => (
                <tr
                  key={a.id}
                  className={`border-b border-gray-800 transition-colors ${
                    a.status === 'ALERT'
                      ? 'bg-red-950/20 hover:bg-red-950/30'
                      : i % 2 === 0 ? 'hover:bg-gray-900' : 'bg-gray-900/30 hover:bg-gray-900'
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono text-xs text-white">{a.email}</td>
                  {!filterClientId && (
                    <td className="px-4 py-2.5 text-gray-300 text-xs">{(a as any).clients?.name ?? '—'}</td>
                  )}
                  <td className="px-4 py-2.5">{statusBadge(a.status)}</td>
                  <td className="px-4 py-2.5 text-gray-400 text-xs">{a.provider?.replace('_', ' ') ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-gray-300">{a.daily_limit ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-gray-300">{a.emails_sent_today}</td>
                  <td className={`px-4 py-2.5 text-right font-medium ${healthColor(a.health_7d)}`}>
                    {a.health_7d != null ? `${a.health_7d.toFixed(0)}%` : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {a.bounce_rate_3d != null ? (
                      <span className={a.bounce_rate_3d > 3 ? 'text-red-400 font-medium' : 'text-gray-300'}>
                        {a.bounce_rate_3d.toFixed(1)}%
                      </span>
                    ) : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {a.reply_rate_7d != null ? (
                      <span className="text-green-400">{a.reply_rate_7d.toFixed(1)}%</span>
                    ) : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded ${a.warmup_status === 'ACTIVE' ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                      {a.warmup_status ?? 'OFF'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
