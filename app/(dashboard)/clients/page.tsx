export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { PeriodTabs } from '@/components/PeriodTabs'

function fmt(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
  return n.toString()
}

function pct(num: number, den: number): string {
  if (!den) return '—'
  return ((num / den) * 100).toFixed(1) + '%'
}

function invoiceBadge(status: string | null, dueDate: string | null) {
  if (!status || status === 'DRAFT') return null
  const map: Record<string, string> = {
    PAID: 'bg-green-900 text-green-300 border-green-800',
    SENT: 'bg-blue-900 text-blue-300 border-blue-800',
    OVERDUE: 'bg-red-900 text-red-300 border-red-800',
  }
  let label = status
  if (status === 'PAID' && dueDate) {
    const days = Math.round((new Date(dueDate).getTime() - Date.now()) / 86400000)
    if (days > 0) label = `Paid (${days}d until next)`
  }
  if (status === 'OVERDUE') label = 'Invoice Overdue'
  return (
    <span className={`text-xs px-2 py-1 rounded border font-medium ${map[status] ?? 'bg-gray-800 text-gray-400 border-gray-700'}`}>
      {label}
    </span>
  )
}

type Period = '7d' | '30d' | 'all'

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: rawPeriod } = await searchParams
  const period: Period = (rawPeriod === '7d' || rawPeriod === 'all') ? rawPeriod : '30d'

  const supabase = createServiceClient()

  const [{ data: clients }, { data: statsRows }, { data: invoices }] = await Promise.all([
    supabase.from('clients').select('id, name, slug, status').order('name'),
    supabase.from('client_stats').select('*'),
    supabase.from('invoices').select('client_id, status, amount_cents, due_date').order('created_at', { ascending: false }),
  ])

  if (!clients?.length) {
    return (
      <div className="text-center py-20 text-gray-500">
        <p className="text-lg">No clients yet.</p>
        <p className="text-sm mt-2">Run a sync to pull data from Plusvibe.</p>
      </div>
    )
  }

  const statsMap = Object.fromEntries(statsRows?.map(s => [s.client_id, s]) ?? [])
  const invoiceMap = Object.fromEntries(
    clients.map(c => [c.id, invoices?.find(i => i.client_id === c.id) ?? null])
  )

  // Pick which columns to show based on period
  const periodLabel = period === '7d' ? '7 Days' : period === '30d' ? '30 Days' : 'All Time'

  type StatRow = NonNullable<typeof statsRows>[number]
  function getStats(s: StatRow | undefined) {
    if (!s) return { contacted: null, replied: null, positive: null, sent: null }
    if (period === '7d') return { contacted: s.contacted_7d, replied: s.replied_7d, positive: s.positive_7d, sent: s.sent_7d }
    if (period === 'all') return { contacted: s.contacted_all, replied: s.replied_all, positive: s.positive_all, sent: s.sent_all }
    return { contacted: s.contacted_30d, replied: s.replied_30d, positive: s.positive_30d, sent: s.sent_30d }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Clients</h1>
          <span className="text-sm text-gray-500">{clients.length} clients</span>
        </div>
        <PeriodTabs current={period} basePath="/clients" />
      </div>

      <div className="space-y-3">
        {clients.map(client => {
          const s = statsMap[client.id]
          const inv = invoiceMap[client.id]
          const { contacted, replied, positive, sent } = getStats(s)

          const replyRateContacted = s && contacted != null ? pct(replied!, contacted) : '—'
          const replyRateSent = s && sent != null ? pct(replied!, sent) : '—'
          const positiveRatio = s ? pct(s.positive_all, s.replied_all) : '—'
          const positiveRate = s && contacted != null ? pct(positive!, contacted) : '—'

          return (
            <div key={client.id} className="rounded-lg border border-gray-800 bg-gray-900/40 overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
                <div className="flex items-center gap-3">
                  <Link
                    href={`/clients/${client.id}`}
                    className="font-semibold text-white hover:text-blue-400 transition-colors"
                  >
                    {client.name}
                  </Link>
                  <Link href={`/clients/${client.id}`} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                    Campaigns ↗
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  {invoiceBadge(inv?.status ?? null, inv?.due_date ?? null)}
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-6 divide-x divide-gray-800">
                {/* Leads Remaining (Total) */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold text-white">
                    {s ? fmt(s.leads_remaining) : '—'}
                    <span className="text-gray-500 font-normal text-sm ml-1">({s ? fmt(s.total_leads) : '—'})</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Remaining (Total)</div>
                </div>

                {/* Contacted */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold text-white">
                    {contacted != null ? fmt(contacted) : '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Contacted ({periodLabel})</div>
                </div>

                {/* Reply Rates */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold">
                    <span className="text-green-400">{replyRateContacted}</span>
                    <span className="text-gray-600 mx-1">/</span>
                    <span className="text-purple-400">{replyRateSent}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Reply (contacted / sent)</div>
                </div>

                {/* Positive Ratio (all time) */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold text-white">{positiveRatio}</div>
                  <div className="text-xs text-gray-500 mt-0.5">Pos. Ratio (all time)</div>
                </div>

                {/* Positive Rate */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold text-pink-400">{positiveRate}</div>
                  <div className="text-xs text-gray-500 mt-0.5">Positive Rate ({periodLabel})</div>
                </div>

                {/* Positive count */}
                <div className="px-4 py-3">
                  <div className="text-base font-semibold text-white">
                    {positive != null ? positive : '—'}
                    <span className="text-gray-500 font-normal text-sm ml-1">({s ? fmt(s.positive_all) : '—'})</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">Positive ({periodLabel} / All)</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
