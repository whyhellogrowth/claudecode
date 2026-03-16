const BASE_URL = 'https://api.plusvibe.ai/api/v1'

function headers() {
  return {
    'Content-Type': 'application/json',
    'x-api-key': process.env.PLUSVIBE_API_KEY!,
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, { headers: headers() })
  if (!res.ok) throw new Error(`Plusvibe API ${res.status}: ${await res.text()}`)
  return res.json()
}

// GET /api/v1/workspaces
export async function getWorkspaces(): Promise<Array<{ id: string; name: string }>> {
  return get('/workspaces')
}

// GET /api/v1/campaign/list?workspace_id=&skip=&limit=
export async function listCampaigns(workspaceId: string, skip = 0, limit = 200) {
  return get<Array<{ _id: string; id: string; name: string; status: string; created_at: string }>>
    (`/campaign/list?workspace_id=${workspaceId}&skip=${skip}&limit=${limit}`)
}

// GET /api/v1/campaign/stats?workspace_id=&start_date=&end_date=&campaign_id=
export async function getCampaignStats(
  workspaceId: string,
  startDate: string,
  endDate: string,
  campaignId?: string
) {
  const params = new URLSearchParams({ workspace_id: workspaceId, start_date: startDate, end_date: endDate })
  if (campaignId) params.set('campaign_id', campaignId)
  return get<Array<{
    _id: string
    camp_name: string
    status: string
    lead_count: number
    completed_lead_count: number
    lead_contacted_count: number
    sent_count: number
    unique_opened_count: number
    replied_count: number
    bounced_count: number
    unsubscribed_count: number
    positive_reply_count: number
    new_lead_contacted_count: number
    new_completed_lead_count: number
    start_date: string
    end_date: string
  }>>(`/campaign/stats?${params}`)
}

// GET /api/v1/account/list?workspace_id=&skip=&limit=
export async function listEmailAccounts(workspaceId: string, skip = 0, limit = 500) {
  const res = await get<{ accounts: any[] }>(`/account/list?workspace_id=${workspaceId}&skip=${skip}&limit=${limit}`)
  return res.accounts ?? []
}
