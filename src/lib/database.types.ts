export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      budget_blocks: {
        Row: {
          amount_minor: number;
          category: string;
          created_at: string;
          id: string;
          name: string;
          position: number;
          trip_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          category: string;
          created_at?: string;
          id?: string;
          name: string;
          position?: number;
          trip_id: string;
          updated_at?: string;
        };
        Update: {
          amount_minor?: number;
          category?: string;
          created_at?: string;
          id?: string;
          name?: string;
          position?: number;
          trip_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'budget_blocks_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
        ];
      };
      expense_shares: {
        Row: {
          expense_id: string;
          share_minor: number;
          user_id: string;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          expense_id: string;
          share_minor: number;
          user_id: string;
          weight: number;
        };
        Update: {
          expense_id?: string;
          share_minor?: number;
          user_id?: string;
          weight?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'expense_shares_expense_id_fkey';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expense_shares_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      expenses: {
        Row: {
          amount_minor: number;
          block_id: string | null;
          created_at: string;
          created_by: string;
          currency: string;
          description: string;
          id: string;
          kind: string;
          paid_by: string;
          rate: number;
          spent_on: string;
          split_mode: string;
          trip_amount_minor: number;
          trip_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          block_id?: string | null;
          created_at?: string;
          created_by?: string;
          currency: string;
          description: string;
          id?: string;
          kind?: string;
          paid_by: string;
          rate?: number;
          spent_on?: string;
          split_mode: string;
          trip_amount_minor: number;
          trip_id: string;
          updated_at?: string;
        };
        Update: {
          amount_minor?: number;
          block_id?: string | null;
          created_at?: string;
          created_by?: string;
          currency?: string;
          description?: string;
          id?: string;
          kind?: string;
          paid_by?: string;
          rate?: number;
          spent_on?: string;
          split_mode?: string;
          trip_amount_minor?: number;
          trip_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_block_id_fkey';
            columns: ['block_id'];
            isOneToOne: false;
            referencedRelation: 'budget_blocks';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_paid_by_fkey';
            columns: ['paid_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
        ];
      };
      itinerary_items: {
        Row: {
          created_at: string;
          created_by: string | null;
          day: string;
          id: string;
          note: string | null;
          starts_at: string | null;
          title: string;
          trip_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          day: string;
          id?: string;
          note?: string | null;
          starts_at?: string | null;
          title: string;
          trip_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          day?: string;
          id?: string;
          note?: string | null;
          starts_at?: string | null;
          title?: string;
          trip_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'itinerary_items_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'itinerary_items_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
        ];
      };
      message_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          emoji: string;
          message_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'message_reactions_message_id_fkey';
            columns: ['message_id'];
            isOneToOne: false;
            referencedRelation: 'trip_messages';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'message_reactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          guest_trip_id: string | null;
          id: string;
          passport_public: boolean;
          paypal_username: string | null;
          preferred_currency: string;
          preferred_language: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name: string;
          guest_trip_id?: string | null;
          id: string;
          passport_public?: boolean;
          paypal_username?: string | null;
          preferred_currency?: string;
          preferred_language?: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          guest_trip_id?: string | null;
          id?: string;
          passport_public?: boolean;
          paypal_username?: string | null;
          preferred_currency?: string;
          preferred_language?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_guest_trip_id_fkey';
            columns: ['guest_trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
        ];
      };
      receipt_scans: {
        Row: {
          created_at: string;
          id: number;
          trip_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          trip_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          trip_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'receipt_scans_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'receipt_scans_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      trip_chat_settings: {
        Row: {
          theme: string;
          trip_id: string;
          updated_at: string;
          updated_by: string;
        };
        ComputedFields: never;
        Insert: {
          theme?: string;
          trip_id: string;
          updated_at?: string;
          updated_by?: string;
        };
        Update: {
          theme?: string;
          trip_id?: string;
          updated_at?: string;
          updated_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trip_chat_settings_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: true;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trip_chat_settings_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      trip_members: {
        Row: {
          joined_at: string;
          role: string;
          trip_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          joined_at?: string;
          role?: string;
          trip_id: string;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          role?: string;
          trip_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trip_members_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trip_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      trip_messages: {
        Row: {
          body: string;
          created_at: string;
          edited_at: string | null;
          id: string;
          reply_to: string | null;
          trip_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          reply_to?: string | null;
          trip_id: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          reply_to?: string | null;
          trip_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trip_messages_reply_to_fkey';
            columns: ['reply_to'];
            isOneToOne: false;
            referencedRelation: 'trip_messages';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trip_messages_trip_id_fkey';
            columns: ['trip_id'];
            isOneToOne: false;
            referencedRelation: 'trips';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trip_messages_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      trips: {
        Row: {
          completed_at: string | null;
          country_code: string;
          cover: string;
          cover_photo_path: string | null;
          created_at: string;
          created_by: string;
          currency: string;
          destination_name: string;
          end_date: string;
          id: string;
          invite_code: string;
          lat: number;
          lng: number;
          name: string;
          start_date: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          country_code: string;
          cover?: string;
          cover_photo_path?: string | null;
          created_at?: string;
          created_by?: string;
          currency: string;
          destination_name: string;
          end_date: string;
          id?: string;
          invite_code?: string;
          lat: number;
          lng: number;
          name: string;
          start_date: string;
          updated_at?: string;
        };
        Update: {
          completed_at?: string | null;
          country_code?: string;
          cover?: string;
          cover_photo_path?: string | null;
          created_at?: string;
          created_by?: string;
          currency?: string;
          destination_name?: string;
          end_date?: string;
          id?: string;
          invite_code?: string;
          lat?: number;
          lng?: number;
          name?: string;
          start_date?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trips_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_guest: {
        Args: { p_name: string; p_trip_id: string };
        Returns: string;
      };
      claim_guest: { Args: { p_guest_id: string }; Returns: undefined };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      join_trip: { Args: { code: string }; Returns: string };
      passport_leaderboard: {
        Args: Record<PropertyKey, never>;
        Returns: {
          countries: number;
          display_name: string;
          is_me: boolean;
          trips: number;
          user_id: string;
        }[];
      };
      regenerate_invite_code: { Args: { p_trip_id: string }; Returns: string };
      rename_guest: {
        Args: { p_guest_id: string; p_name: string };
        Returns: undefined;
      };
      save_expense: {
        Args: {
          p_amount_minor: number;
          p_block_id: string;
          p_currency: string;
          p_description: string;
          p_id: string;
          p_paid_by: string;
          p_rate: number;
          p_shares: Json;
          p_spent_on: string;
          p_split_mode: string;
          p_trip_amount_minor: number;
          p_trip_id: string;
        };
        Returns: string;
      };
      settle_debt: {
        Args: {
          p_amount_minor: number;
          p_from: string;
          p_to: string;
          p_trip_id: string;
        };
        Returns: string;
      };
      transfer_trip_ownership: {
        Args: { p_new_owner: string; p_trip_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
