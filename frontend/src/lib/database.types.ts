export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      contacts: {
        Row: {
          id: string;
          name: string;
          email: string;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          message?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      portfolio_content: {
        Row: {
          id: string;
          content: Json;
          updated_at: string;
        };
        Insert: {
          id?: string;
          content: Json;
          updated_at?: string;
        };
        Update: {
          id?: string;
          content?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_analytics_events: {
        Row: {
          id: number;
          event_type: string;
          project_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          event_type: string;
          project_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          event_type?: string;
          project_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_portfolio_analytics: {
        Args: { p_since: string };
        Returns: Array<{
          view_date: string;
          event_type: 'portfolio_view' | 'project_view' | 'skills_view';
          project_id: string | null;
          view_count: number;
        }>;
      };
      record_portfolio_analytics_event: {
        Args: { p_event_type: string; p_project_id?: string | null };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
  };
};
