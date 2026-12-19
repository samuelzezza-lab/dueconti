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
    PostgrestVersion: "17.2"
  }
  medora: {
    Tables: {
      ai_budget_alerts: {
        Row: {
          budget_usd_micros: number
          created_at: string
          id: string
          organization_id: string
          period_start: string
          spent_usd_micros: number
          threshold_percent: number
          usage_percent: number
        }
        ComputedFields: never
        Insert: {
          budget_usd_micros: number
          created_at?: string
          id?: string
          organization_id: string
          period_start: string
          spent_usd_micros: number
          threshold_percent: number
          usage_percent: number
        }
        Update: {
          budget_usd_micros?: number
          created_at?: string
          id?: string
          organization_id?: string
          period_start?: string
          spent_usd_micros?: number
          threshold_percent?: number
          usage_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_budget_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_events: {
        Row: {
          actor_subject: string
          created_at: string
          estimated_cost_usd_micros: number | null
          id: number
          input_tokens: number
          model: string
          organization_id: string
          output_tokens: number
          pricing_version: string | null
          provider: string
          reservation_id: string | null
          task: string
          total_tokens: number
        }
        ComputedFields: never
        Insert: {
          actor_subject: string
          created_at?: string
          estimated_cost_usd_micros?: number | null
          id?: never
          input_tokens: number
          model: string
          organization_id: string
          output_tokens: number
          pricing_version?: string | null
          provider: string
          reservation_id?: string | null
          task: string
          total_tokens: number
        }
        Update: {
          actor_subject?: string
          created_at?: string
          estimated_cost_usd_micros?: number | null
          id?: never
          input_tokens?: number
          model?: string
          organization_id?: string
          output_tokens?: number
          pricing_version?: string | null
          provider?: string
          reservation_id?: string | null
          task?: string
          total_tokens?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "ai_usage_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_reservations: {
        Row: {
          actual_cost_usd_micros: number | null
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          reserved_cost_usd_micros: number
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actual_cost_usd_micros?: number | null
          created_at?: string
          expires_at?: string
          id: string
          organization_id: string
          reserved_cost_usd_micros: number
          settled_at?: string | null
          status?: string
        }
        Update: {
          actual_cost_usd_micros?: number | null
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          reserved_cost_usd_micros?: number
          settled_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_reservations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_type: string
          assigned_to: string | null
          created_at: string
          created_by: string
          department_id: string | null
          ends_at: string
          external_calendar: string | null
          external_event_ref: string | null
          id: string
          organization_id: string
          patient_ref: string | null
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_type?: string
          assigned_to?: string | null
          created_at?: string
          created_by: string
          department_id?: string | null
          ends_at: string
          external_calendar?: string | null
          external_event_ref?: string | null
          id?: string
          organization_id: string
          patient_ref?: string | null
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_type?: string
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          department_id?: string | null
          ends_at?: string
          external_calendar?: string | null
          external_event_ref?: string | null
          id?: string
          organization_id?: string
          patient_ref?: string | null
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_department_fk"
            columns: ["organization_id", "department_id"]
            isOneToOne: false
            referencedRelation: "organization_units"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "appointments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_subject: string
          created_at: string
          department_id: string | null
          id: number
          metadata: NonNullable<Json>
          organization_id: string
          resource_id: string | null
          resource_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_subject: string
          created_at?: string
          department_id?: string | null
          id?: never
          metadata?: NonNullable<Json>
          organization_id: string
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_subject?: string
          created_at?: string
          department_id?: string | null
          id?: never
          metadata?: NonNullable<Json>
          organization_id?: string
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_department_fk"
            columns: ["organization_id", "department_id"]
            isOneToOne: false
            referencedRelation: "organization_units"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_busy_slots: {
        Row: {
          connection_id: string
          created_at: string
          ends_at: string
          external_event_hash: string
          id: string
          organization_id: string
          professional_subject: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          ends_at: string
          external_event_hash: string
          id?: string
          organization_id: string
          professional_subject: string
          starts_at: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          ends_at?: string
          external_event_hash?: string
          id?: string
          organization_id?: string
          professional_subject?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_busy_slots_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_busy_slots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_connections: {
        Row: {
          connected_by: string
          created_at: string
          credential_ciphertext: string
          external_account_label: string | null
          external_calendar_id: string | null
          id: string
          last_error_code: string | null
          last_synced_at: string | null
          organization_id: string
          professional_subject: string
          provider: string
          status: string
          sync_cursor_ciphertext: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connected_by: string
          created_at?: string
          credential_ciphertext: string
          external_account_label?: string | null
          external_calendar_id?: string | null
          id?: string
          last_error_code?: string | null
          last_synced_at?: string | null
          organization_id: string
          professional_subject: string
          provider: string
          status?: string
          sync_cursor_ciphertext?: string | null
          updated_at?: string
        }
        Update: {
          connected_by?: string
          created_at?: string
          credential_ciphertext?: string
          external_account_label?: string | null
          external_calendar_id?: string | null
          id?: string
          last_error_code?: string | null
          last_synced_at?: string | null
          organization_id?: string
          professional_subject?: string
          provider?: string
          status?: string
          sync_cursor_ciphertext?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_event_links: {
        Row: {
          appointment_id: string
          connection_id: string
          created_at: string
          external_etag: string | null
          external_event_id: string
          id: string
          organization_id: string
          synced_at: string
          synced_ends_at: string | null
          synced_starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          connection_id: string
          created_at?: string
          external_etag?: string | null
          external_event_id: string
          id?: string
          organization_id: string
          synced_at?: string
          synced_ends_at?: string | null
          synced_starts_at?: string | null
        }
        Update: {
          appointment_id?: string
          connection_id?: string
          created_at?: string
          external_etag?: string | null
          external_event_id?: string
          id?: string
          organization_id?: string
          synced_at?: string
          synced_ends_at?: string | null
          synced_starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_event_links_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_event_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_oauth_states: {
        Row: {
          auth_session_id: string | null
          consumed_at: string | null
          created_at: string
          expires_at: string
          initiated_by: string
          organization_id: string
          professional_subject: string
          provider: string
          state_hash: string
        }
        ComputedFields: never
        Insert: {
          auth_session_id?: string | null
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          initiated_by: string
          organization_id: string
          professional_subject: string
          provider: string
          state_hash: string
        }
        Update: {
          auth_session_id?: string | null
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          initiated_by?: string
          organization_id?: string
          professional_subject?: string
          provider?: string
          state_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_oauth_states_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          byte_size: number
          content_sha256: string
          created_at: string
          department_id: string | null
          detected_media_type: string
          id: string
          object_key: string
          organization_id: string
          scan_status: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          content_sha256: string
          created_at?: string
          department_id?: string | null
          detected_media_type: string
          id?: string
          object_key: string
          organization_id: string
          scan_status?: string
          uploaded_by: string
        }
        Update: {
          byte_size?: number
          content_sha256?: string
          created_at?: string
          department_id?: string | null
          detected_media_type?: string
          id?: string
          object_key?: string
          organization_id?: string
          scan_status?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_department_fk"
            columns: ["organization_id", "department_id"]
            isOneToOne: false
            referencedRelation: "organization_units"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_units: {
        Row: {
          created_at: string
          department_id: string
          organization_id: string
          user_subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id: string
          organization_id: string
          user_subject: string
        }
        Update: {
          created_at?: string
          department_id?: string
          organization_id?: string
          user_subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_units_organization_id_department_id_fkey"
            columns: ["organization_id", "department_id"]
            isOneToOne: false
            referencedRelation: "organization_units"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "membership_units_organization_id_user_subject_fkey"
            columns: ["organization_id", "user_subject"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_subject"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          organization_id: string
          role: string
          status: string
          user_subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          role: string
          status?: string
          user_subject: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          role?: string
          status?: string
          user_subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_ai_budgets: {
        Row: {
          billing_status: string
          monthly_budget_usd_micros: number
          organization_id: string
          plan_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_status?: string
          monthly_budget_usd_micros?: number
          organization_id: string
          plan_code?: string
          updated_at?: string
        }
        Update: {
          billing_status?: string
          monthly_budget_usd_micros?: number
          organization_id?: string
          plan_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_ai_budgets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_patient_notices: {
        Row: {
          contact: string
          controller_name: string
          notice_text: string
          organization_id: string
          updated_at: string
          updated_by: string
          version: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          controller_name: string
          notice_text: string
          organization_id: string
          updated_at?: string
          updated_by: string
          version: string
        }
        Update: {
          contact?: string
          controller_name?: string
          notice_text?: string
          organization_id?: string
          updated_at?: string
          updated_by?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_patient_notices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_units: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          organization_id: string
          unit_code: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          organization_id: string
          unit_code?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          unit_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_units_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          access_scope: string
          created_at: string
          display_name: string
          id: string
          mfa_required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_scope?: string
          created_at?: string
          display_name: string
          id?: string
          mfa_required?: boolean
          updated_at?: string
        }
        Update: {
          access_scope?: string
          created_at?: string
          display_name?: string
          id?: string
          mfa_required?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      patient_message_versions: {
        Row: {
          approved_at: string
          approved_by: string
          content_object_key: string
          content_sha256: string
          created_at: string
          document_id: string
          id: string
          language: string
          organization_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          approved_at: string
          approved_by: string
          content_object_key: string
          content_sha256: string
          created_at?: string
          document_id: string
          id?: string
          language: string
          organization_id: string
          version_number: number
        }
        Update: {
          approved_at?: string
          approved_by?: string
          content_object_key?: string
          content_sha256?: string
          created_at?: string
          document_id?: string
          id?: string
          language?: string
          organization_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "patient_message_versions_organization_id_document_id_fkey"
            columns: ["organization_id", "document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "patient_message_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_cases: {
        Row: {
          checked_items: NonNullable<Json>
          created_at: string
          created_by: string
          document_id: string | null
          id: string
          organization_id: string
          profession: string
          status: string
          task: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          checked_items?: NonNullable<Json>
          created_at?: string
          created_by: string
          document_id?: string | null
          id?: string
          organization_id: string
          profession: string
          status?: string
          task: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          checked_items?: NonNullable<Json>
          created_at?: string
          created_by?: string
          document_id?: string | null
          id?: string
          organization_id?: string
          profession?: string
          status?: string
          task?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_cases_document_same_organization_fk"
            columns: ["organization_id", "document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "practice_cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      request_rate_limits: {
        Row: {
          key_sha256: string
          request_count: number
          scope: string
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          key_sha256: string
          request_count: number
          scope: string
          updated_at: string
          window_started_at: string
        }
        Update: {
          key_sha256?: string
          request_count?: number
          scope?: string
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      team_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string
          email: string
          expires_at: string
          id: string
          organization_id: string
          revoked_at: string | null
          role: string
          token_sha256: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by: string
          email: string
          expires_at: string
          id?: string
          organization_id: string
          revoked_at?: string | null
          role: string
          token_sha256: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          organization_id?: string
          revoked_at?: string | null
          role?: string
          token_sha256?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_team_invitation: {
        Args: { p_token_sha256: string }
        Returns: {
          display_name: string
          organization_id: string
          role: string
        }[]
      }
      assign_organization_unit_member: {
        Args: {
          p_actor_subject: string
          p_department_id: string
          p_organization_id: string
          p_user_subject: string
        }
        Returns: boolean
      }
      bootstrap_my_studio: {
        Args: { p_display_name: string }
        Returns: {
          display_name: string
          organization_id: string
          role: string
        }[]
      }
      can_access_resource_department: {
        Args: {
          p_department_id: string
          p_organization_id: string
          p_user_subject: string
        }
        Returns: boolean
      }
      cancel_my_appointment: {
        Args: { p_appointment_id: string; p_organization_id: string }
        Returns: boolean
      }
      cleanup_expired_ephemeral_data: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_oauth_states: number
          deleted_rate_limits: number
        }[]
      }
      complete_document_deletion: {
        Args: {
          p_actor_subject: string
          p_document_id: string
          p_linked_versions: number
          p_organization_id: string
          p_private_objects: number
        }
        Returns: boolean
      }
      configure_organization_ai_budget: {
        Args: {
          p_billing_status: string
          p_custom_monthly_budget_usd_micros?: number
          p_organization_id: string
          p_plan_code: string
        }
        Returns: boolean
      }
      consume_request_rate_limit: {
        Args: {
          p_key_sha256: string
          p_limit: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      create_my_appointment: {
        Args: {
          p_appointment_type: string
          p_assigned_to?: string
          p_ends_at: string
          p_organization_id: string
          p_starts_at: string
        }
        Returns: {
          appointment_type: string
          assigned_to: string
          created_by: string
          ends_at: string
          id: string
          starts_at: string
          status: string
        }[]
      }
      create_organization_unit: {
        Args: {
          p_actor_subject: string
          p_name: string
          p_organization_id: string
          p_unit_code: string
        }
        Returns: string
      }
      create_patient_message_version: {
        Args: {
          p_approved_by: string
          p_content_object_key: string
          p_content_sha256: string
          p_document_id: string
          p_language: string
          p_organization_id: string
        }
        Returns: {
          approved_at: string
          id: string
          version_number: number
        }[]
      }
      create_team_invitation: {
        Args: {
          p_actor_subject: string
          p_email: string
          p_expires_at: string
          p_organization_id: string
          p_role: string
          p_token_sha256: string
        }
        Returns: {
          invitation_id: string
        }[]
      }
      current_session_is_valid: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      current_user_subject: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      delete_practice_case: {
        Args: {
          p_actor_subject: string
          p_case_id: string
          p_organization_id: string
        }
        Returns: boolean
      }
      disconnect_calendar_connection: {
        Args: {
          p_actor_subject: string
          p_connection_id: string
          p_organization_id: string
        }
        Returns: {
          disconnected: boolean
          professional_subject: string
          provider: string
        }[]
      }
      get_organization_ai_budget_alerts: {
        Args: { p_limit?: number; p_organization_id: string }
        Returns: Json
      }
      get_organization_ai_budget_summary: {
        Args: { p_organization_id: string }
        Returns: Json
      }
      has_org_role: {
        Args: { allowed_roles: string[]; target_org: string }
        Returns: boolean
      }
      has_resource_department_access: {
        Args: { target_department: string; target_organization: string }
        Returns: boolean
      }
      is_active_auth_session: {
        Args: { p_session_id: string; p_user_id: string }
        Returns: boolean
      }
      is_org_member: { Args: { target_org: string }; Returns: boolean }
      list_latest_patient_message_versions: {
        Args: { p_document_ids: string[]; p_organization_id: string }
        Returns: {
          approved_at: string
          document_id: string
          id: string
          language: string
          version_number: number
        }[]
      }
      list_my_appointments: {
        Args: { p_from: string; p_organization_id: string; p_to: string }
        Returns: {
          appointment_type: string
          assigned_to: string
          created_by: string
          ends_at: string
          id: string
          starts_at: string
          status: string
        }[]
      }
      list_my_studio_professionals: {
        Args: { p_organization_id: string }
        Returns: {
          email: string
          role: string
          user_subject: string
        }[]
      }
      list_my_studios: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          organization_id: string
          role: string
        }[]
      }
      release_organization_ai_budget: {
        Args: { p_reservation_id: string }
        Returns: boolean
      }
      reserve_organization_ai_budget: {
        Args: {
          p_organization_id: string
          p_reservation_id: string
          p_reserved_cost_usd_micros: number
        }
        Returns: boolean
      }
      revoke_organization_unit_member: {
        Args: {
          p_actor_subject: string
          p_department_id: string
          p_organization_id: string
          p_user_subject: string
        }
        Returns: boolean
      }
      revoke_team_invitation: {
        Args: {
          p_actor_subject: string
          p_invitation_id: string
          p_organization_id: string
        }
        Returns: {
          invitation_id: string
          role: string
        }[]
      }
      save_calendar_connection: {
        Args: {
          p_connected_by: string
          p_credential_ciphertext: string
          p_external_account_label: string
          p_external_calendar_id: string
          p_organization_id: string
          p_professional_subject: string
          p_provider: string
        }
        Returns: {
          connection_id: string
          was_created: boolean
        }[]
      }
      save_organization_patient_notice: {
        Args: {
          p_actor_subject: string
          p_contact: string
          p_controller_name: string
          p_notice_text: string
          p_organization_id: string
          p_version: string
        }
        Returns: {
          contact: string
          controller_name: string
          notice_text: string
          updated_at: string
          version: string
        }[]
      }
      save_practice_case: {
        Args: {
          p_actor_subject: string
          p_case_id: string
          p_checked_items: Json
          p_document_id?: string
          p_organization_id: string
          p_profession: string
          p_status: string
          p_task: string
        }
        Returns: {
          checked_items: Json
          created_at: string
          document_id: string
          id: string
          profession: string
          status: string
          task: string
          updated_at: string
        }[]
      }
      settle_organization_ai_budget: {
        Args: {
          p_actor_subject: string
          p_actual_cost_usd_micros: number
          p_input_tokens: number
          p_model: string
          p_output_tokens: number
          p_pricing_version: string
          p_provider: string
          p_reservation_id: string
          p_task: string
          p_total_tokens: number
        }
        Returns: boolean
      }
      update_my_appointment: {
        Args: {
          p_appointment_id: string
          p_appointment_type: string
          p_assigned_to?: string
          p_ends_at: string
          p_organization_id: string
          p_starts_at: string
        }
        Returns: {
          appointment_type: string
          assigned_to: string
          created_by: string
          ends_at: string
          id: string
          starts_at: string
          status: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  medora: {
    Enums: {},
  },
} as const
