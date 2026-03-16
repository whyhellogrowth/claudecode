import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import * as plusvibe from '@/lib/plusvibe/client'

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function getDateRange(daysBack: number) {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - daysBack)
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  }
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-sync-secret')
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const results: Record<string, unknown> = {}

  // 1. Sync workspaces → clients
  // API returns: [{ id, name }]
  const workspaces = await plusvibe.getWorkspaces()
  const clientUpserts = workspaces.map(ws => ({
    plusvibe_workspace_id: ws.id,
    name: ws.name,
    slug: slugify(ws.name),
  }))
  const { data: syncedClients, error: clientError } = await supabase
    .from('clients')
    .upsert(clientUpserts, { onConflict: 'plusvibe_workspace_id', ignoreDuplicates: false })
    .select()
  results.clients = { synced: syncedClients?.length ?? 0, error: clientError?.message }

  // Build lookup: plusvibe workspace id → db client id
  const { data: allClients } = await supabase.from('clients').select('id, plusvibe_workspace_id')
  const clientMap = Object.fromEntries(allClients?.map(c => [c.plusvibe_workspace_id, c.id]) ?? [])

  // 2. Sync campaigns per workspace
  // /campaign/list returns basic fields only (no metrics) — use /campaign/stats for cumulative totals
  const { startDate: statsStart, endDate: statsEnd } = getDateRange(3650) // ~10 years = all time
  let totalCampaigns = 0

  for (const ws of workspaces) {
    const clientId = clientMap[ws.id]
    if (!clientId) continue

    try {
      // Get cumulative stats for all campaigns in this workspace (all-time)
      const stats = await plusvibe.getCampaignStats(ws.id, statsStart, statsEnd)
      if (!stats?.length) continue

      const upserts = stats.map(c => ({
        plusvibe_id: c._id,
        client_id: clientId,
        name: c.camp_name,
        status: c.status,
        lead_count: c.lead_count ?? 0,
        sent_count: c.sent_count ?? 0,
        replied_count: c.replied_count ?? 0,
        positive_reply_count: c.positive_reply_count ?? 0,
        bounced_count: c.bounced_count ?? 0,
        unsubscribed_count: c.unsubscribed_count ?? 0,
        completed_lead_count: c.completed_lead_count ?? 0,
        lead_contacted_count: c.lead_contacted_count ?? 0,
        plusvibe_created_at: c.start_date ?? null,
        synced_at: new Date().toISOString(),
      }))

      await supabase
        .from('campaigns')
        .upsert(upserts, { onConflict: 'plusvibe_id', ignoreDuplicates: false })
      totalCampaigns += upserts.length
    } catch (e: unknown) {
      console.error(`Campaigns sync failed for workspace ${ws.id}:`, (e as Error).message)
    }
  }
  results.campaigns = { synced: totalCampaigns }

  // 3. Sync email accounts per workspace
  // /account/list returns { accounts: [...] }
  let totalAccounts = 0
  for (const ws of workspaces) {
    const clientId = clientMap[ws.id]
    if (!clientId) continue

    try {
      const accounts = await plusvibe.listEmailAccounts(ws.id)
      if (!accounts?.length) continue

      const upserts = accounts.map((a: any) => ({
        plusvibe_id: a.id,
        client_id: clientId,
        email: a.email,
        first_name: a.payload?.name?.first_name ?? null,
        last_name: a.payload?.name?.last_name ?? null,
        status: a.status ?? null,
        warmup_status: a.warmup_status ?? null,
        provider: a.provider ?? null,
        daily_limit: a.payload?.daily_limit ?? null,
        sending_gap_minutes: a.payload?.sending_gap ?? null,
        custom_domain: a.payload?.custom_domain ?? null,
        health_7d: a.payload?.analytics?.health_scores?.['7d_overall_warmup_health'] ?? null,
        bounce_rate_3d: a.payload?.analytics?.health_scores?.['3d_bounce_rate'] ?? null,
        reply_rate_7d: a.payload?.analytics?.reply_rates?.['7d_replyrate'] ?? null,
        emails_sent_today: a.payload?.analytics?.daily_counters?.email_sent_today ?? 0,
        warmup_sent_today: a.payload?.analytics?.daily_counters?.warmup_email_sent_today ?? 0,
        synced_at: new Date().toISOString(),
      }))

      await supabase
        .from('email_accounts')
        .upsert(upserts, { onConflict: 'plusvibe_id', ignoreDuplicates: false })
      totalAccounts += upserts.length
    } catch (e: unknown) {
      console.error(`Email accounts sync failed for workspace ${ws.id}:`, (e as Error).message)
    }
  }
  results.email_accounts = { synced: totalAccounts }

  // 4. Compute client_stats: 7d, 30d, and all-time windows per workspace
  const today = new Date().toISOString().split('T')[0]
  const d7 = getDateRange(7)
  const d30 = getDateRange(30)
  const dAll = getDateRange(3650)

  let totalStatRows = 0

  for (const ws of workspaces) {
    const clientId = clientMap[ws.id]
    if (!clientId) continue

    try {
      // Run 3 date-range calls in parallel
      const [stats7d, stats30d, statsAll] = await Promise.all([
        plusvibe.getCampaignStats(ws.id, d7.startDate, d7.endDate),
        plusvibe.getCampaignStats(ws.id, d30.startDate, d30.endDate),
        plusvibe.getCampaignStats(ws.id, dAll.startDate, dAll.endDate),
      ])

      const sum = (arr: typeof stats7d, key: keyof typeof stats7d[0]) =>
        arr.reduce((s, c) => s + ((c[key] as number) ?? 0), 0)

      // All-time totals (also in campaigns table but let's keep consistent)
      const totalLeads = sum(statsAll, 'lead_count')
      const contactedAll = sum(statsAll, 'lead_contacted_count')

      await supabase.from('client_stats').upsert({
        client_id: clientId,
        total_leads: totalLeads,
        leads_remaining: Math.max(0, totalLeads - contactedAll),
        contacted_7d: sum(stats7d, 'new_lead_contacted_count'),
        contacted_30d: sum(stats30d, 'new_lead_contacted_count'),
        contacted_all: contactedAll,
        replied_7d: sum(stats7d, 'replied_count'),
        replied_30d: sum(stats30d, 'replied_count'),
        replied_all: sum(statsAll, 'replied_count'),
        positive_7d: sum(stats7d, 'positive_reply_count'),
        positive_30d: sum(stats30d, 'positive_reply_count'),
        positive_all: sum(statsAll, 'positive_reply_count'),
        sent_7d: sum(stats7d, 'sent_count'),
        sent_30d: sum(stats30d, 'sent_count'),
        sent_all: sum(statsAll, 'sent_count'),
        synced_at: new Date().toISOString(),
      }, { onConflict: 'client_id', ignoreDuplicates: false })

      totalStatRows++
    } catch (e: unknown) {
      console.error(`client_stats failed for workspace ${ws.id}:`, (e as Error).message)
    }
  }
  results.client_stats = { synced: totalStatRows }

  // 5. campaign_stats_daily snapshot (today's 30d window per campaign)
  const { data: activeCampaigns } = await supabase
    .from('campaigns')
    .select('id, plusvibe_id, client_id')
    .in('status', ['ACTIVE', 'PAUSED'])
    .limit(300)

  // Build workspace → campaigns map for targeted calls
  const wsCampaigns: Record<string, typeof activeCampaigns> = {}
  for (const c of activeCampaigns ?? []) {
    const ws = workspaces.find(w => clientMap[w.id] === c.client_id)
    if (ws) {
      wsCampaigns[ws.id] = wsCampaigns[ws.id] ?? []
      wsCampaigns[ws.id]!.push(c)
    }
  }

  let dailyRows = 0
  for (const ws of workspaces) {
    const clientId = clientMap[ws.id]
    if (!clientId) continue
    try {
      const stats = await plusvibe.getCampaignStats(ws.id, d30.startDate, d30.endDate)
      const pvMap = Object.fromEntries(
        (wsCampaigns[ws.id] ?? []).map(c => [c.plusvibe_id, c.id])
      )
      const upserts = stats
        .filter(s => pvMap[s._id])
        .map(s => ({
          campaign_id: pvMap[s._id],
          client_id: clientId,
          date: today,
          sent_count: s.sent_count ?? 0,
          replied_count: s.replied_count ?? 0,
          positive_reply_count: s.positive_reply_count ?? 0,
          bounced_count: s.bounced_count ?? 0,
          open_count: s.unique_opened_count ?? 0,
          new_lead_sent: s.new_lead_contacted_count ?? 0,
          synced_at: new Date().toISOString(),
        }))
      if (upserts.length) {
        await supabase.from('campaign_stats_daily')
          .upsert(upserts, { onConflict: 'campaign_id,date', ignoreDuplicates: false })
        dailyRows += upserts.length
      }
    } catch { /* skip */ }
  }
  results.campaign_stats_daily = { synced: dailyRows }

  return NextResponse.json({ ok: true, results })
}
