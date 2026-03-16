import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createServiceClient()
  let payload: any

  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventType: string = payload.event_type ?? payload.type ?? 'UNKNOWN'
  const workspaceId: string = payload.workspace_id ?? payload.workspaceId ?? null
  const campaignId: string = payload.campaign_id ?? payload.campaignId ?? null

  // 1. Log raw event
  await supabase.from('webhook_events_raw').insert({
    event_type: eventType,
    plusvibe_workspace_id: workspaceId,
    plusvibe_campaign_id: campaignId,
    payload,
    processed: false,
  })

  // 2. Resolve client_id from workspace
  let clientId: string | null = null
  if (workspaceId) {
    const { data: client } = await supabase
      .from('clients')
      .select('id')
      .eq('plusvibe_workspace_id', workspaceId)
      .single()
    clientId = client?.id ?? null
  }

  // 3. Resolve campaign_id from plusvibe campaign id
  let dbCampaignId: string | null = null
  if (campaignId) {
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('id')
      .eq('plusvibe_id', campaignId)
      .single()
    dbCampaignId = campaign?.id ?? null
  }

  // 4. Extract lead info
  const leadEmail: string | null = payload.lead_email ?? payload.email ?? null
  const plusvibeLeadId: string | null = payload.lead_id ?? null
  const occurredAt: string | null = payload.timestamp ?? payload.created_at ?? new Date().toISOString()

  // 5. Upsert lead record
  let leadId: string | null = null
  if (leadEmail && clientId) {
    const leadData: any = {
      client_id: clientId,
      email: leadEmail,
      plusvibe_id: plusvibeLeadId,
      first_name: payload.first_name ?? null,
      last_name: payload.last_name ?? null,
      company: payload.company_name ?? null,
    }

    // Update status/label on relevant events
    if (eventType === 'EMAIL_SENT') {
      leadData.plusvibe_status = 'CONTACTED'
      leadData.last_contacted_at = occurredAt
    }
    if (eventType.startsWith('MARKED_AS_') || eventType.startsWith('LEAD_MARKED_AS_')) {
      const label = eventType.replace('MARKED_AS_', '').replace('LEAD_MARKED_AS_', '')
      leadData.plusvibe_label = label
      // Auto-publish to client's public page if marked interested
      if (label === 'INTERESTED') {
        leadData.is_public = true
      }
    }
    if (eventType === 'ALL_EMAIL_REPLIES' || eventType === 'FIRST_EMAIL_REPLIES') {
      leadData.plusvibe_status = 'REPLIED'
    }
    if (eventType === 'BOUNCED_EMAIL') {
      leadData.plusvibe_status = 'BOUNCED'
    }

    const { data: upsertedLead } = await supabase
      .from('leads')
      .upsert(leadData, { onConflict: 'client_id,email', ignoreDuplicates: false })
      .select('id, times_contacted, first_contacted_at')
      .single()

    leadId = upsertedLead?.id ?? null

    // Update times_contacted on EMAIL_SENT
    if (eventType === 'EMAIL_SENT' && upsertedLead) {
      await supabase
        .from('leads')
        .update({
          times_contacted: (upsertedLead.times_contacted ?? 0) + 1,
          first_contacted_at: upsertedLead.first_contacted_at ?? occurredAt,
          last_contacted_at: occurredAt,
        })
        .eq('id', upsertedLead.id)
    }
  }

  // 6. Determine if recycled lead (contacted before this campaign)
  let isRecycled: boolean | null = null
  if (leadId && dbCampaignId && eventType === 'EMAIL_SENT') {
    const { data: history } = await supabase
      .from('lead_campaign_history')
      .select('id')
      .eq('lead_id', leadId)
      .neq('campaign_id', dbCampaignId)
      .limit(1)
    isRecycled = (history?.length ?? 0) > 0

    // Upsert campaign history
    await supabase
      .from('lead_campaign_history')
      .upsert(
        {
          lead_id: leadId,
          campaign_id: dbCampaignId,
          client_id: clientId,
          first_contacted_at: occurredAt,
          last_event_at: occurredAt,
        },
        { onConflict: 'lead_id,campaign_id', ignoreDuplicates: false }
      )
  }

  // 7. Resolve email account
  let emailAccountId: string | null = null
  const fromEmail: string | null = payload.from_email ?? payload.email_account ?? null
  if (fromEmail) {
    const { data: account } = await supabase
      .from('email_accounts')
      .select('id')
      .eq('email', fromEmail)
      .single()
    emailAccountId = account?.id ?? null
  }

  // 8. Insert email event
  await supabase.from('email_events').insert({
    client_id: clientId,
    campaign_id: dbCampaignId,
    lead_id: leadId,
    email_account_id: emailAccountId,
    event_type: eventType,
    plusvibe_lead_id: plusvibeLeadId,
    lead_email: leadEmail,
    subject: payload.subject ?? null,
    sequence_step: payload.sequence_number ?? payload.step ?? null,
    reply_label: payload.reply_label ?? null,
    is_recycled_lead: isRecycled,
    occurred_at: occurredAt,
  })

  // 9. Mark raw event processed
  await supabase
    .from('webhook_events_raw')
    .update({ processed: true })
    .eq('plusvibe_workspace_id', workspaceId)
    .eq('plusvibe_campaign_id', campaignId)
    .eq('processed', false)
    .order('received_at', { ascending: false })
    .limit(1)

  return NextResponse.json({ ok: true })
}
