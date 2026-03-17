export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

const LABEL_COLORS: Record<string, string> = {
  INTERESTED: 'bg-green-100 text-green-800',
  MEETING_BOOKED: 'bg-blue-100 text-blue-800',
  NOT_INTERESTED: 'bg-gray-100 text-gray-600',
}

export default async function PublicLeadsPage({
  params,
}: {
  params: Promise<{ clientSlug: string }>
}) {
  const { clientSlug } = await params
  const supabase = createServiceClient()

  const { data: client } = await supabase
    .from('clients')
    .select('id, name, slug')
    .eq('slug', clientSlug)
    .single()

  if (!client) notFound()

  const { data: leads } = await supabase
    .from('leads')
    .select('id, first_name, last_name, email, company, mobile, plusvibe_label, notes, updated_at')
    .eq('client_id', client.id)
    .eq('is_public', true)
    .not('plusvibe_label', 'is', null)
    .order('updated_at', { ascending: false })

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">{client.name}</h1>
          <p className="text-gray-500 mt-1">Interested leads</p>
        </div>

        {!leads?.length ? (
          <div className="text-center py-16 text-gray-400">
            No interested leads yet.
          </div>
        ) : (
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Name</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Company</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Email</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Mobile</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead, i) => {
                  const label = lead.plusvibe_label ?? ''
                  return (
                    <tr
                      key={lead.id}
                      className={`border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                    >
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {[lead.first_name, lead.last_name].filter(Boolean).join(' ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{lead.company ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs font-mono">{lead.email}</td>
                      <td className="px-4 py-3 text-gray-600">{lead.mobile ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${LABEL_COLORS[label] ?? 'bg-gray-100 text-gray-600'}`}>
                          {label.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{lead.notes ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-gray-400 mt-6 text-center">
          Updated {new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>
    </div>
  )
}
