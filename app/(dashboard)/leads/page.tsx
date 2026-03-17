export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import Link from 'next/link'

const LABEL_COLORS: Record<string, string> = {
  INTERESTED: 'bg-green-900 text-green-300 border-green-800',
  MEETING_BOOKED: 'bg-blue-900 text-blue-300 border-blue-800',
  NOT_INTERESTED: 'bg-gray-800 text-gray-400 border-gray-700',
  DO_NOT_CONTACT: 'bg-red-900 text-red-300 border-red-800',
  WRONG_PERSON: 'bg-gray-800 text-gray-500 border-gray-700',
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; label?: string }>
}) {
  const { clientId: filterClientId, label: filterLabel } = await searchParams
  const supabase = createServiceClient()

  const [{ data: clients }, leadsQuery] = await Promise.all([
    supabase.from('clients').select('id, name, slug').order('name'),
    supabase
      .from('leads')
      .select('*, clients(id, name, slug)')
      .not('plusvibe_label', 'is', null)
      .order('updated_at', { ascending: false })
      .limit(1000),
  ])

  let leads = leadsQuery.data ?? []
  if (filterClientId) leads = leads.filter(l => (l as any).clients?.id === filterClientId)
  if (filterLabel) leads = leads.filter(l => l.plusvibe_label === filterLabel)

  // Get distinct labels for filter
  const allLabels = [...new Set((leadsQuery.data ?? []).map(l => l.plusvibe_label).filter(Boolean))] as string[]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Interested Leads</h1>
          <span className="text-sm text-gray-500">{leads.length} leads</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-4 flex-wrap items-start">
        {/* Client filter */}
        <div className="flex gap-2 flex-wrap">
          <a
            href="/leads"
            className={`text-xs px-3 py-1 rounded-full border transition-colors ${
              !filterClientId && !filterLabel ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-700 text-gray-400 hover:text-white'
            }`}
          >
            All
          </a>
          {clients?.map(c => {
            const count = (leadsQuery.data ?? []).filter(l => (l as any).clients?.id === c.id).length
            if (!count) return null
            const params = new URLSearchParams()
            params.set('clientId', c.id)
            if (filterLabel) params.set('label', filterLabel)
            return (
              <a
                key={c.id}
                href={`/leads?${params.toString()}`}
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

        {/* Label filter */}
        {allLabels.length > 0 && (
          <div className="flex gap-2 flex-wrap border-l border-gray-800 pl-4 ml-2">
            {allLabels.map(label => {
              const params = new URLSearchParams()
              if (filterClientId) params.set('clientId', filterClientId)
              params.set('label', label)
              return (
                <a
                  key={label}
                  href={`/leads?${params.toString()}`}
                  className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                    filterLabel === label
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border-gray-700 text-gray-400 hover:text-white'
                  }`}
                >
                  {label.replace(/_/g, ' ')}
                </a>
              )
            })}
          </div>
        )}
      </div>

      {leads.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          No leads found. They'll appear here when Plusvibe webhooks fire label-change events.
        </div>
      ) : (
        <div className="rounded-lg border border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Name</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Company</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Client</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Label</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Mobile</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Notes</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead, i) => {
                const client = (lead as any).clients
                const label = lead.plusvibe_label ?? ''
                return (
                  <tr
                    key={lead.id}
                    className={`border-b border-gray-800 hover:bg-gray-900 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-900/30'}`}
                  >
                    <td className="px-4 py-3 text-white font-medium">
                      {[lead.first_name, lead.last_name].filter(Boolean).join(' ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-300 font-mono text-xs">{lead.email}</td>
                    <td className="px-4 py-3 text-gray-400">{lead.company ?? '—'}</td>
                    <td className="px-4 py-3">
                      {client ? (
                        <Link href={`/clients/${client.id}`} className="text-blue-400 hover:text-blue-300 transition-colors text-xs">
                          {client.name}
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium ${LABEL_COLORS[label] ?? 'bg-gray-800 text-gray-400 border-gray-700'}`}>
                        {label.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{lead.mobile ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{lead.notes ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-gray-500 text-xs">
                      {lead.updated_at ? new Date(lead.updated_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
