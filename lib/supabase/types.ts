export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
    Tables: {
      clients: {
        Row: { id: string; plusvibe_workspace_id: string; name: string; slug: string; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; plusvibe_workspace_id: string; name: string; slug: string; status?: string }
        Update: { id?: string; plusvibe_workspace_id?: string; name?: string; slug?: string; status?: string }
      }
      campaigns: {
        Row: { id: string; plusvibe_id: string; client_id: string | null; name: string; status: string | null; campaign_type: string | null; parent_campaign_id: string | null; lead_count: number; sent_count: number; replied_count: number; positive_reply_count: number; bounced_count: number; unsubscribed_count: number; completed_lead_count: number; lead_contacted_count: number; plusvibe_created_at: string | null; synced_at: string; created_at: string }
        Insert: { id?: string; plusvibe_id: string; client_id?: string | null; name: string; status?: string | null; campaign_type?: string | null; parent_campaign_id?: string | null; lead_count?: number; sent_count?: number; replied_count?: number; positive_reply_count?: number; bounced_count?: number; unsubscribed_count?: number; completed_lead_count?: number; lead_contacted_count?: number; plusvibe_created_at?: string | null; synced_at?: string }
        Update: { id?: string; plusvibe_id?: string; client_id?: string | null; name?: string; status?: string | null; campaign_type?: string | null; parent_campaign_id?: string | null; lead_count?: number; sent_count?: number; replied_count?: number; positive_reply_count?: number; bounced_count?: number; unsubscribed_count?: number; completed_lead_count?: number; lead_contacted_count?: number; plusvibe_created_at?: string | null; synced_at?: string }
      }
      email_accounts: {
        Row: { id: string; plusvibe_id: string; client_id: string | null; email: string; first_name: string | null; last_name: string | null; status: string | null; warmup_status: string | null; provider: string | null; daily_limit: number | null; sending_gap_minutes: number | null; custom_domain: string | null; health_7d: number | null; bounce_rate_3d: number | null; reply_rate_7d: number | null; emails_sent_today: number; warmup_sent_today: number; synced_at: string; created_at: string }
        Insert: { id?: string; plusvibe_id: string; client_id?: string | null; email: string; first_name?: string | null; last_name?: string | null; status?: string | null; warmup_status?: string | null; provider?: string | null; daily_limit?: number | null; sending_gap_minutes?: number | null; custom_domain?: string | null; health_7d?: number | null; bounce_rate_3d?: number | null; reply_rate_7d?: number | null; emails_sent_today?: number; warmup_sent_today?: number; synced_at?: string }
        Update: { id?: string; plusvibe_id?: string; client_id?: string | null; email?: string; first_name?: string | null; last_name?: string | null; status?: string | null; warmup_status?: string | null; provider?: string | null; daily_limit?: number | null; sending_gap_minutes?: number | null; custom_domain?: string | null; health_7d?: number | null; bounce_rate_3d?: number | null; reply_rate_7d?: number | null; emails_sent_today?: number; warmup_sent_today?: number; synced_at?: string }
      }
      leads: {
        Row: { id: string; plusvibe_id: string | null; client_id: string | null; email: string; first_name: string | null; last_name: string | null; company: string | null; domain: string | null; mobile: string | null; plusvibe_status: string | null; plusvibe_label: string | null; times_contacted: number; first_contacted_at: string | null; last_contacted_at: string | null; notes: string | null; custom_fields: Json; is_public: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; plusvibe_id?: string | null; client_id?: string | null; email: string; first_name?: string | null; last_name?: string | null; company?: string | null; domain?: string | null; mobile?: string | null; plusvibe_status?: string | null; plusvibe_label?: string | null; times_contacted?: number; first_contacted_at?: string | null; last_contacted_at?: string | null; notes?: string | null; custom_fields?: Json; is_public?: boolean }
        Update: { id?: string; plusvibe_id?: string | null; client_id?: string | null; email?: string; first_name?: string | null; last_name?: string | null; company?: string | null; domain?: string | null; mobile?: string | null; plusvibe_status?: string | null; plusvibe_label?: string | null; times_contacted?: number; first_contacted_at?: string | null; last_contacted_at?: string | null; notes?: string | null; custom_fields?: Json; is_public?: boolean }
      }
      lead_campaign_history: {
        Row: { id: string; lead_id: string | null; campaign_id: string | null; client_id: string | null; first_contacted_at: string | null; last_event_at: string | null; emails_received: number }
        Insert: { id?: string; lead_id?: string | null; campaign_id?: string | null; client_id?: string | null; first_contacted_at?: string | null; last_event_at?: string | null; emails_received?: number }
        Update: { id?: string; lead_id?: string | null; campaign_id?: string | null; client_id?: string | null; first_contacted_at?: string | null; last_event_at?: string | null; emails_received?: number }
      }
      email_events: {
        Row: { id: string; client_id: string | null; campaign_id: string | null; lead_id: string | null; email_account_id: string | null; event_type: string; plusvibe_lead_id: string | null; lead_email: string | null; subject: string | null; sequence_step: number | null; reply_label: string | null; is_recycled_lead: boolean | null; occurred_at: string | null; received_at: string }
        Insert: { id?: string; client_id?: string | null; campaign_id?: string | null; lead_id?: string | null; email_account_id?: string | null; event_type: string; plusvibe_lead_id?: string | null; lead_email?: string | null; subject?: string | null; sequence_step?: number | null; reply_label?: string | null; is_recycled_lead?: boolean | null; occurred_at?: string | null }
        Update: { id?: string; client_id?: string | null; campaign_id?: string | null; lead_id?: string | null; email_account_id?: string | null; event_type?: string; plusvibe_lead_id?: string | null; lead_email?: string | null; subject?: string | null; sequence_step?: number | null; reply_label?: string | null; is_recycled_lead?: boolean | null; occurred_at?: string | null }
      }
      campaign_stats_daily: {
        Row: { id: string; campaign_id: string | null; client_id: string | null; date: string; sent_count: number; replied_count: number; positive_reply_count: number; bounced_count: number; open_count: number; new_lead_sent: number; recycled_lead_sent: number; synced_at: string }
        Insert: { id?: string; campaign_id?: string | null; client_id?: string | null; date: string; sent_count?: number; replied_count?: number; positive_reply_count?: number; bounced_count?: number; open_count?: number; new_lead_sent?: number; recycled_lead_sent?: number; synced_at?: string }
        Update: { id?: string; campaign_id?: string | null; client_id?: string | null; date?: string; sent_count?: number; replied_count?: number; positive_reply_count?: number; bounced_count?: number; open_count?: number; new_lead_sent?: number; recycled_lead_sent?: number; synced_at?: string }
      }
      mailbox_stats_daily: {
        Row: { id: string; email_account_id: string | null; client_id: string | null; date: string; sent_count: number; warmup_sent_count: number; reply_count: number; bounce_count: number; synced_at: string }
        Insert: { id?: string; email_account_id?: string | null; client_id?: string | null; date: string; sent_count?: number; warmup_sent_count?: number; reply_count?: number; bounce_count?: number; synced_at?: string }
        Update: { id?: string; email_account_id?: string | null; client_id?: string | null; date?: string; sent_count?: number; warmup_sent_count?: number; reply_count?: number; bounce_count?: number; synced_at?: string }
      }
      webhook_events_raw: {
        Row: { id: string; event_type: string | null; plusvibe_workspace_id: string | null; plusvibe_campaign_id: string | null; payload: Json; processed: boolean; received_at: string }
        Insert: { id?: string; event_type?: string | null; plusvibe_workspace_id?: string | null; plusvibe_campaign_id?: string | null; payload: Json; processed?: boolean }
        Update: { id?: string; event_type?: string | null; plusvibe_workspace_id?: string | null; plusvibe_campaign_id?: string | null; payload?: Json; processed?: boolean }
      }
      invoices: {
        Row: { id: string; client_id: string | null; invoice_number: string | null; status: string; amount_cents: number; currency: string; due_date: string | null; sent_at: string | null; paid_at: string | null; line_items: Json; notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; client_id?: string | null; invoice_number?: string | null; status?: string; amount_cents: number; currency?: string; due_date?: string | null; sent_at?: string | null; paid_at?: string | null; line_items?: Json; notes?: string | null }
        Update: { id?: string; client_id?: string | null; invoice_number?: string | null; status?: string; amount_cents?: number; currency?: string; due_date?: string | null; sent_at?: string | null; paid_at?: string | null; line_items?: Json; notes?: string | null }
      }
      prospects: {
        Row: { id: string; client_id: string | null; contact_name: string | null; company_name: string | null; domain: string | null; email: string | null; status: string; public_slug: string | null; notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; client_id?: string | null; contact_name?: string | null; company_name?: string | null; domain?: string | null; email?: string | null; status?: string; public_slug?: string | null; notes?: string | null }
        Update: { id?: string; client_id?: string | null; contact_name?: string | null; company_name?: string | null; domain?: string | null; email?: string | null; status?: string; public_slug?: string | null; notes?: string | null }
      }
      proposals: {
        Row: { id: string; prospect_id: string | null; ninety_day_plan: string | null; strategy_overview: string | null; pricing: Json; roi_params: Json; is_published: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; prospect_id?: string | null; ninety_day_plan?: string | null; strategy_overview?: string | null; pricing?: Json; roi_params?: Json; is_published?: boolean }
        Update: { id?: string; prospect_id?: string | null; ninety_day_plan?: string | null; strategy_overview?: string | null; pricing?: Json; roi_params?: Json; is_published?: boolean }
      }
    }
  }
}
