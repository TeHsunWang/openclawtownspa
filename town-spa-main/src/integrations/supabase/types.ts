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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_locations: {
        Row: {
          created_at: string
          id: string
          location_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          location_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_profiles: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_date: string
          completed_at: string | null
          confirmation_number: string
          created_at: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          end_time: string
          id: string
          is_member: boolean
          location_id: string | null
          service_id: string
          source: string
          special_requests: string
          start_time: string
          status: Database["public"]["Enums"]["booking_status"]
          therapist_id: string | null
          tips_cents: number
          updated_at: string
        }
        Insert: {
          appointment_date: string
          completed_at?: string | null
          confirmation_number: string
          created_at?: string
          customer_email: string
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          end_time: string
          id?: string
          is_member?: boolean
          location_id?: string | null
          service_id: string
          source?: string
          special_requests?: string
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          therapist_id?: string | null
          tips_cents?: number
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          completed_at?: string | null
          confirmation_number?: string
          created_at?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          end_time?: string
          id?: string
          is_member?: boolean
          location_id?: string | null
          service_id?: string
          source?: string
          special_requests?: string
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          therapist_id?: string | null
          tips_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_times: {
        Row: {
          blocked_date: string
          created_at: string
          end_time: string | null
          id: string
          location_id: string | null
          reason: string
          start_time: string | null
          therapist_id: string | null
        }
        Insert: {
          blocked_date: string
          created_at?: string
          end_time?: string | null
          id?: string
          location_id?: string | null
          reason?: string
          start_time?: string | null
          therapist_id?: string | null
        }
        Update: {
          blocked_date?: string
          created_at?: string
          end_time?: string | null
          id?: string
          location_id?: string | null
          reason?: string
          start_time?: string | null
          therapist_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blocked_times_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_times_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          close_time: string
          day_of_week: Database["public"]["Enums"]["day_of_week"]
          id: string
          is_open: boolean
          open_time: string
        }
        Insert: {
          close_time: string
          day_of_week: Database["public"]["Enums"]["day_of_week"]
          id?: string
          is_open?: boolean
          open_time: string
        }
        Update: {
          close_time?: string
          day_of_week?: Database["public"]["Enums"]["day_of_week"]
          id?: string
          is_open?: boolean
          open_time?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          created_at: string
          email: string
          id: string
          is_member: boolean
          membership_end_date: string | null
          membership_plan: string
          membership_start_date: string | null
          name: string
          notes: string
          phone: string
          preferred_service_id: string | null
          total_spending_cents: number
          total_visits: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string
          id?: string
          is_member?: boolean
          membership_end_date?: string | null
          membership_plan?: string
          membership_start_date?: string | null
          name: string
          notes?: string
          phone?: string
          preferred_service_id?: string | null
          total_spending_cents?: number
          total_visits?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_member?: boolean
          membership_end_date?: string | null
          membership_plan?: string
          membership_start_date?: string | null
          name?: string
          notes?: string
          phone?: string
          preferred_service_id?: string | null
          total_spending_cents?: number
          total_visits?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_preferred_service_id_fkey"
            columns: ["preferred_service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      location_business_hours: {
        Row: {
          close_time: string
          day_of_week: Database["public"]["Enums"]["day_of_week"]
          id: string
          is_open: boolean
          location_id: string
          open_time: string
        }
        Insert: {
          close_time: string
          day_of_week: Database["public"]["Enums"]["day_of_week"]
          id?: string
          is_open?: boolean
          location_id: string
          open_time: string
        }
        Update: {
          close_time?: string
          day_of_week?: Database["public"]["Enums"]["day_of_week"]
          id?: string
          is_open?: boolean
          location_id?: string
          open_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_business_hours_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string
          created_at: string
          email: string
          id: string
          is_active: boolean
          name: string
          phone: string
          updated_at: string
        }
        Insert: {
          address?: string
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          name: string
          phone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_locations: {
        Row: {
          created_at: string
          description: string | null
          display_name: string | null
          duration_minutes: number | null
          id: string
          image_url: string | null
          is_active: boolean
          location_id: string
          price_cents: number | null
          service_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_name?: string | null
          duration_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          location_id: string
          price_cents?: number | null
          service_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_name?: string | null
          duration_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          location_id?: string
          price_cents?: number | null
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_locations_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description: string
          duration_minutes: number
          id: string
          is_active: boolean
          location_id: string | null
          name: string
          price_cents: number
          sort_order: number
        }
        Insert: {
          created_at?: string
          description?: string
          duration_minutes: number
          id?: string
          is_active?: boolean
          location_id?: string | null
          name: string
          price_cents?: number
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          location_id?: string | null
          name?: string
          price_cents?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_hours: {
        Row: {
          break_end: string | null
          break_start: string | null
          created_at: string
          day_of_week: string
          end_time: string
          id: string
          is_working: boolean
          start_time: string
          therapist_id: string
        }
        Insert: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          day_of_week: string
          end_time?: string
          id?: string
          is_working?: boolean
          start_time?: string
          therapist_id: string
        }
        Update: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          day_of_week?: string
          end_time?: string
          id?: string
          is_working?: boolean
          start_time?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_hours_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_services: {
        Row: {
          commission_type: string
          commission_value: number
          created_at: string
          id: string
          service_id: string
          therapist_id: string
        }
        Insert: {
          commission_type?: string
          commission_value?: number
          created_at?: string
          id?: string
          service_id: string
          therapist_id: string
        }
        Update: {
          commission_type?: string
          commission_value?: number
          created_at?: string
          id?: string
          service_id?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapist_services_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_special_hours: {
        Row: {
          created_at: string
          end_time: string
          id: string
          note: string
          special_date: string
          start_time: string
          therapist_id: string
        }
        Insert: {
          created_at?: string
          end_time: string
          id?: string
          note?: string
          special_date: string
          start_time: string
          therapist_id: string
        }
        Update: {
          created_at?: string
          end_time?: string
          id?: string
          note?: string
          special_date?: string
          start_time?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_special_hours_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_time_offs: {
        Row: {
          created_at: string
          end_date: string
          id: string
          reason: string
          start_date: string
          status: string
          therapist_id: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          reason?: string
          start_date: string
          status?: string
          therapist_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          reason?: string
          start_date?: string
          status?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_time_offs_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      therapists: {
        Row: {
          bio: string
          created_at: string
          display_name: string
          email: string
          id: string
          is_active: boolean
          is_archived: boolean
          location_id: string | null
          name: string
          phone: string
          role_title: string
          specialties: string[]
        }
        Insert: {
          bio?: string
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          is_active?: boolean
          is_archived?: boolean
          location_id?: string | null
          name: string
          phone?: string
          role_title?: string
          specialties?: string[]
        }
        Update: {
          bio?: string
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          is_active?: boolean
          is_archived?: boolean
          location_id?: string | null
          name?: string
          phone?: string
          role_title?: string
          specialties?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "therapists_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_appointment_slots: {
        Args: { p_date: string; p_location_id?: string }
        Returns: {
          appointment_date: string
          end_time: string
          location_id: string
          start_time: string
          status: string
          therapist_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lookup_booking: {
        Args: { p_confirmation: string; p_contact?: string }
        Returns: {
          appointment_date: string
          completed_at: string | null
          confirmation_number: string
          created_at: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string
          end_time: string
          id: string
          is_member: boolean
          location_id: string | null
          service_id: string
          source: string
          special_requests: string
          start_time: string
          status: Database["public"]["Enums"]["booking_status"]
          therapist_id: string | null
          tips_cents: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin" | "store_admin" | "front_desk"
      booking_status:
        | "pending"
        | "confirmed"
        | "cancelled"
        | "completed"
        | "no_show"
      day_of_week:
        | "monday"
        | "tuesday"
        | "wednesday"
        | "thursday"
        | "friday"
        | "saturday"
        | "sunday"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "super_admin", "store_admin", "front_desk"],
      booking_status: [
        "pending",
        "confirmed",
        "cancelled",
        "completed",
        "no_show",
      ],
      day_of_week: [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ],
    },
  },
} as const
