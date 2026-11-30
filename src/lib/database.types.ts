export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appearances: {
        Row: {
          created_at: string
          episode_id: string
          id: string
          note: string | null
          user_id: string
          variant_id: string
        }
        Insert: {
          created_at?: string
          episode_id: string
          id?: string
          note?: string | null
          user_id?: string
          variant_id: string
        }
        Update: {
          created_at?: string
          episode_id?: string
          id?: string
          note?: string | null
          user_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appearances_episode_id_fkey"
            columns: ["episode_id"]
            isOneToOne: false
            referencedRelation: "episodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appearances_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      bakugans: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          name: string
          notes: string | null
          status: Database["public"]["Enums"]["bakugan_status"]
          type: Database["public"]["Enums"]["bakugan_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          name: string
          notes?: string | null
          status?: Database["public"]["Enums"]["bakugan_status"]
          type?: Database["public"]["Enums"]["bakugan_type"]
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          name?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["bakugan_status"]
          type?: Database["public"]["Enums"]["bakugan_type"]
          user_id?: string
        }
        Relationships: []
      }
      episodes: {
        Row: {
          created_at: string
          id: string
          number: number
          series_id: string
          title: string | null
          user_id: string
          watched: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          number: number
          series_id: string
          title?: string | null
          user_id?: string
          watched?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          number?: number
          series_id?: string
          title?: string | null
          user_id?: string
          watched?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "episodes_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      owned_items: {
        Row: {
          created_at: string
          finish: Database["public"]["Enums"]["finish"]
          g_power: number | null
          id: string
          image_path: string | null
          notes: string | null
          price: number | null
          user_id: string
          variant_id: string
        }
        Insert: {
          created_at?: string
          finish?: Database["public"]["Enums"]["finish"]
          g_power?: number | null
          id?: string
          image_path?: string | null
          notes?: string | null
          price?: number | null
          user_id?: string
          variant_id: string
        }
        Update: {
          created_at?: string
          finish?: Database["public"]["Enums"]["finish"]
          g_power?: number | null
          id?: string
          image_path?: string | null
          notes?: string | null
          price?: number | null
          user_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "owned_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "variants"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          created_at: string
          episode_count: number
          id: string
          image_path: string | null
          name: string
          sort_order: number
          user_id: string
        }
        Insert: {
          created_at?: string
          episode_count: number
          id?: string
          image_path?: string | null
          name: string
          sort_order?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          episode_count?: number
          id?: string
          image_path?: string | null
          name?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: []
      }
      variants: {
        Row: {
          attribute: Database["public"]["Enums"]["attribute"]
          bakugan_id: string
          created_at: string
          id: string
          image_path: string | null
          is_favorite: boolean
          notes: string | null
          status: Database["public"]["Enums"]["variant_status"]
          user_id: string
        }
        Insert: {
          attribute: Database["public"]["Enums"]["attribute"]
          bakugan_id: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_favorite?: boolean
          notes?: string | null
          status?: Database["public"]["Enums"]["variant_status"]
          user_id?: string
        }
        Update: {
          attribute?: Database["public"]["Enums"]["attribute"]
          bakugan_id?: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_favorite?: boolean
          notes?: string | null
          status?: Database["public"]["Enums"]["variant_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "variants_bakugan_id_fkey"
            columns: ["bakugan_id"]
            isOneToOne: false
            referencedRelation: "bakugans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      attribute: "pyrus" | "aquos" | "subterra" | "haos" | "darkus" | "ventus"
      bakugan_status: "active" | "not_released" | "curiosity"
      bakugan_type: "bakugan" | "battle_gear" | "trap"
      finish: "standard" | "translucent"
      variant_status: "to_collect" | "not_released" | "curiosity"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      attribute: ["pyrus", "aquos", "subterra", "haos", "darkus", "ventus"],
      bakugan_status: ["active", "not_released", "curiosity"],
      bakugan_type: ["bakugan", "battle_gear", "trap"],
      finish: ["standard", "translucent"],
      variant_status: ["to_collect", "not_released", "curiosity"],
    },
  },
} as const
