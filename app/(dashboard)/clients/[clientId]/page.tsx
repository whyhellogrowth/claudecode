export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'

export default async function ClientDetailPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  const supabase = createServiceClient()

  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .single()

  if (!client) notFound()

  const { data: campaigns } = await supabase
    .from('campaigns')
    .select('*')
    .eq('client_id', clientId)
    .order('sent_count', { ascending: false })

  const statusColor: Record<string, string> = {
    ACTIVE: 'bg-green-900 text-green-300',
    PAUSED: 'bg-yellow-900 text-yellow-300',
    COMPLETED: 'bg-blue-900 text-blue-300',
    DRAFT: 'bg-gray-800 text-gray-400',
    INACTIVE: 'bg-gray-800 text-gray-500',
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/clients" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">← Clients</Link>
        <h1 className="text-xl font-semibold mt-2">{client.name}</h1>
      </div>

      <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Campaigns</h2>
      <div className="rounded-lg border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Campaign</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Leads</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Sent</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Reply Rate</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Positive</th>
              <th className="text-right px-4 py-3 text-gray-400 font-medium">Bounce Rate</th>
            </tr>
          </thead>
          <tbody>
            {campaigns?.map((c, i) => {
              // Match Plusvibe: reply rate = replied / leads_contacted (not emails sent)
              const replyRate = c.lead_contacted_count > 0 ? ((c.replied_count / c.lead_contacted_count) * 100).toFixed(1) : null
              const positiveRate = c.replied_count > 0 ? ((c.positive_reply_count / c.replied_count) * 100).toFixed(1) : null
              const bounceRate = c.sent_count > 0 ? ((c.bounced_count / c.sent_count) * 100).toFixed(2) : null

              return (
                <tr key={c.id} className={`border-b border-gray-800 hover:bg-gray-900 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-900/30'}`}>
                  <td className="px-4 py-3 font-medium text-white max-w-xs truncate">{c.name}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${statusColor[c.status ?? ''] ?? 'bg-gray-800 text-gray-400'}`}>
                      {c.status ?? 'UNKNOWN'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-300">{(c.lead_count ?? 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-300">{(c.sent_count ?? 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    {replyRate ? <span className="text-green-400 font-medium">{replyRate}%</span> : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {positiveRate ? <span className="text-blue-400 font-medium">{positiveRate}%</span> : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {bounceRate ? (
                      <span className={parseFloat(bounceRate) > 3 ? 'text-red-400 font-medium' : 'text-gray-300'}>{bounceRate}%</span>
                    ) : <span className="text-gray-500">—</span>}
                  </td>
                </tr>
              )
            })}
            {!campaigns?.length && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No campaigns found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
