/**
 * Database types for the Supabase client, written by hand to match
 * `supabase/migrations`. Once the project is linked, regenerate them with:
 *   npx supabase gen types typescript --linked > src/lib/database.types.ts
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          preferred_language: string;
          preferred_currency: string;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: {
          display_name?: string;
          avatar_url?: string | null;
          preferred_language?: string;
          preferred_currency?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
