import { supabase } from './supabase';

export type PortfolioAnalyticsEventType = 'portfolio_view' | 'project_view' | 'skills_view';

export type PortfolioAnalyticsRow = {
  view_date: string;
  event_type: PortfolioAnalyticsEventType;
  project_id: string | null;
  view_count: number;
};

export async function recordPortfolioAnalyticsEvent(
  eventType: PortfolioAnalyticsEventType,
  projectId?: string,
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured, so analytics events cannot be recorded.');
  }

  const { error } = await supabase.rpc('record_portfolio_analytics_event', {
    p_event_type: eventType,
    p_project_id: projectId ?? null,
  });
  if (error) throw new Error(`Unable to record analytics event: ${error.message}`);
}

export async function fetchPortfolioAnalytics(since: string): Promise<PortfolioAnalyticsRow[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured, so analytics cannot be loaded.');
  }

  const { data, error } = await supabase.rpc('get_portfolio_analytics', { p_since: since });
  if (error) throw new Error(`Unable to load analytics: ${error.message}`);
  if (!data) throw new Error('Supabase returned no analytics data.');
  return data;
}
