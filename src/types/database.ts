export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      access_events: {
        Row: {
          changed_at: string
          changed_by: string
          id: number
          new_enabled: boolean
          new_role: string
          old_enabled: boolean | null
          old_role: string | null
          user_id: string
        }
        Insert: {
          changed_at?: string
          changed_by: string
          id?: never
          new_enabled: boolean
          new_role: string
          old_enabled?: boolean | null
          old_role?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string
          id?: never
          new_enabled?: boolean
          new_role?: string
          old_enabled?: boolean | null
          old_role?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admissions: {
        Row: {
          administrative_notes: string | null
          admitted_at: string
          created_at: string
          currency: string
          discharge_reason: string | null
          discharged_at: string | null
          due_day: number
          id: string
          monthly_fee: number
          resident_id: string
          room: string | null
          updated_at: string
        }
        Insert: {
          administrative_notes?: string | null
          admitted_at: string
          created_at?: string
          currency?: string
          discharge_reason?: string | null
          discharged_at?: string | null
          due_day: number
          id?: string
          monthly_fee: number
          resident_id: string
          room?: string | null
          updated_at?: string
        }
        Update: {
          administrative_notes?: string | null
          admitted_at?: string
          created_at?: string
          currency?: string
          discharge_reason?: string | null
          discharged_at?: string | null
          due_day?: number
          id?: string
          monthly_fee?: number
          resident_id?: string
          room?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admissions_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          actor_label: string | null
          changed_fields: string[]
          id: number
          new_values: Json | null
          occurred_at: string
          old_values: Json | null
          origin: string
          record_id: string
          record_label: string | null
          source_key: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_label?: string | null
          changed_fields: string[]
          id?: never
          new_values?: Json | null
          occurred_at?: string
          old_values?: Json | null
          origin?: string
          record_id: string
          record_label?: string | null
          source_key?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_label?: string | null
          changed_fields?: string[]
          id?: never
          new_values?: Json | null
          occurred_at?: string
          old_values?: Json | null
          origin?: string
          record_id?: string
          record_label?: string | null
          source_key?: string | null
          table_name?: string
        }
        Relationships: []
      }
      consulta: {
        Row: {
          actualizado_en: string
          creado_en: string
          estado: string
          id: string
          mensaje: string | null
          momento_llamado: string
          nombre: string
          notas_internas: string | null
          origen: string
          telefono: string
          visita_fecha: string | null
          visita_franja: string | null
        }
        Insert: {
          actualizado_en?: string
          creado_en?: string
          estado?: string
          id?: string
          mensaje?: string | null
          momento_llamado?: string
          nombre: string
          notas_internas?: string | null
          origen?: string
          telefono: string
          visita_fecha?: string | null
          visita_franja?: string | null
        }
        Update: {
          actualizado_en?: string
          creado_en?: string
          estado?: string
          id?: string
          mensaje?: string | null
          momento_llamado?: string
          nombre?: string
          notas_internas?: string | null
          origen?: string
          telefono?: string
          visita_fecha?: string | null
          visita_franja?: string | null
        }
        Relationships: []
      }
      consultation_admissions: {
        Row: {
          admission_id: string
          consultation_id: string
          converted_at: string
          converted_by: string
        }
        Insert: {
          admission_id: string
          consultation_id: string
          converted_at?: string
          converted_by: string
        }
        Update: {
          admission_id?: string
          consultation_id?: string
          converted_at?: string
          converted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_admissions_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: true
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultation_admissions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: true
            referencedRelation: "consulta"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_requests: {
        Row: {
          actor_id: string
          created_at: string
          fingerprint: string
          request_id: string
          resource_id: string
          scope: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          fingerprint: string
          request_id: string
          resource_id: string
          scope: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          fingerprint?: string
          request_id?: string
          resource_id?: string
          scope?: string
        }
        Relationships: []
      }
      employee_account_events: {
        Row: {
          changed_at: string
          changed_by: string
          employee_id: string | null
          id: number
          previous_employee_id: string | null
          user_id: string
        }
        Insert: {
          changed_at?: string
          changed_by: string
          employee_id?: string | null
          id?: never
          previous_employee_id?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string
          employee_id?: string | null
          id?: never
          previous_employee_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_account_events_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_account_events_previous_employee_id_fkey"
            columns: ["previous_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          birth_date: string | null
          created_at: string
          created_by: string
          dni: string
          email: string | null
          first_name: string
          hired_at: string
          id: string
          job_title: string
          last_name: string
          notes: string | null
          phone: string | null
          terminated_at: string | null
          termination_reason: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          birth_date?: string | null
          created_at?: string
          created_by: string
          dni: string
          email?: string | null
          first_name: string
          hired_at: string
          id?: string
          job_title: string
          last_name: string
          notes?: string | null
          phone?: string | null
          terminated_at?: string | null
          termination_reason?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          created_by?: string
          dni?: string
          email?: string | null
          first_name?: string
          hired_at?: string
          id?: string
          job_title?: string
          last_name?: string
          notes?: string | null
          phone?: string | null
          terminated_at?: string | null
          termination_reason?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      family_contacts: {
        Row: {
          created_at: string
          first_name: string
          id: string
          is_emergency_contact: boolean
          is_payment_responsible: boolean
          last_name: string
          notes: string | null
          phone: string
          relationship: string
          resident_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          first_name: string
          id?: string
          is_emergency_contact?: boolean
          is_payment_responsible?: boolean
          last_name: string
          notes?: string | null
          phone: string
          relationship: string
          resident_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          is_emergency_contact?: boolean
          is_payment_responsible?: boolean
          last_name?: string
          notes?: string | null
          phone?: string
          relationship?: string
          resident_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_contacts_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          candidate_birth_date: string | null
          candidate_dni: string | null
          candidate_name: string
          cognitive_assessment: string | null
          companion_name: string | null
          companion_phone: string | null
          companion_relationship: string | null
          conclusion: string
          consultation_id: string | null
          created_at: string
          created_by: string
          id: string
          interview_date: string
          interviewer_employee_id: string | null
          medical_notes: string | null
          mobility_assessment: string | null
          rejection_reason: string | null
          social_notes: string | null
          status: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          candidate_birth_date?: string | null
          candidate_dni?: string | null
          candidate_name: string
          cognitive_assessment?: string | null
          companion_name?: string | null
          companion_phone?: string | null
          companion_relationship?: string | null
          conclusion?: string
          consultation_id?: string | null
          created_at?: string
          created_by: string
          id?: string
          interview_date: string
          interviewer_employee_id?: string | null
          medical_notes?: string | null
          mobility_assessment?: string | null
          rejection_reason?: string | null
          social_notes?: string | null
          status?: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          candidate_birth_date?: string | null
          candidate_dni?: string | null
          candidate_name?: string
          cognitive_assessment?: string | null
          companion_name?: string | null
          companion_phone?: string | null
          companion_relationship?: string | null
          conclusion?: string
          consultation_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          interview_date?: string
          interviewer_employee_id?: string | null
          medical_notes?: string | null
          mobility_assessment?: string | null
          rejection_reason?: string | null
          social_notes?: string | null
          status?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consulta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interviews_interviewer_employee_id_fkey"
            columns: ["interviewer_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          admission_id: string
          archived_at: string | null
          archived_reason: string | null
          created_at: string
          created_by: string
          description: string
          id: string
          notes: string | null
          quantity: number
          received_on: string
          resident_id: string
          returned_on: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          admission_id: string
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by: string
          description: string
          id: string
          notes?: string | null
          quantity: number
          received_on: string
          resident_id: string
          returned_on?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          admission_id?: string
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          notes?: string | null
          quantity?: number
          received_on?: string
          resident_id?: string
          returned_on?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_indications: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          created_at: string
          created_by: string
          ends_on: string | null
          id: string
          instructions: string
          professional: string
          resident_id: string
          starts_on: string
          title: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by: string
          ends_on?: string | null
          id: string
          instructions: string
          professional: string
          resident_id: string
          starts_on: string
          title: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by?: string
          ends_on?: string | null
          id?: string
          instructions?: string
          professional?: string
          resident_id?: string
          starts_on?: string
          title?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_indications_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      medications: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          created_at: string
          created_by: string
          dose: string
          ends_on: string | null
          frequency: string
          id: string
          name: string
          notes: string | null
          professional: string
          resident_id: string
          schedule: string
          starts_on: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by: string
          dose: string
          ends_on?: string | null
          frequency: string
          id: string
          name: string
          notes?: string | null
          professional: string
          resident_id: string
          schedule: string
          starts_on: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by?: string
          dose?: string
          ends_on?: string | null
          frequency?: string
          id?: string
          name?: string
          notes?: string | null
          professional?: string
          resident_id?: string
          schedule?: string
          starts_on?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_charges: {
        Row: {
          admission_id: string
          amount_due: number
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_reason: string | null
          created_at: string
          created_by: string
          currency: string
          due_date: string
          id: string
          notes: string | null
          period: string
        }
        Insert: {
          admission_id: string
          amount_due: number
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_reason?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          due_date: string
          id?: string
          notes?: string | null
          period: string
        }
        Update: {
          admission_id?: string
          amount_due?: number
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_reason?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          due_date?: string
          id?: string
          notes?: string | null
          period?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_charges_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          id: string
          monthly_charge_id: string
          notes: string | null
          paid_on: string
          payment_method: string
          receipt_path: string | null
          reference: string | null
          voided_at: string | null
          voided_by: string | null
          voided_reason: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string
          id?: string
          monthly_charge_id: string
          notes?: string | null
          paid_on: string
          payment_method: string
          receipt_path?: string | null
          reference?: string | null
          voided_at?: string | null
          voided_by?: string | null
          voided_reason?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          id?: string
          monthly_charge_id?: string
          notes?: string | null
          paid_on?: string
          payment_method?: string
          receipt_path?: string | null
          reference?: string | null
          voided_at?: string | null
          voided_by?: string | null
          voided_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_monthly_charge_id_fkey"
            columns: ["monthly_charge_id"]
            isOneToOne: false
            referencedRelation: "monthly_charge_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_monthly_charge_id_fkey"
            columns: ["monthly_charge_id"]
            isOneToOne: false
            referencedRelation: "monthly_charges"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_documents: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          created_at: string
          created_by: string
          document_type: string
          file_path: string | null
          id: string
          issued_on: string | null
          notes: string | null
          resident_id: string
          title: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by: string
          document_type: string
          file_path?: string | null
          id: string
          issued_on?: string | null
          notes?: string | null
          resident_id: string
          title: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          created_by?: string
          document_type?: string
          file_path?: string | null
          id?: string
          issued_on?: string | null
          notes?: string | null
          resident_id?: string
          title?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_documents_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      residents: {
        Row: {
          address: string | null
          birth_date: string
          created_at: string
          dni: string
          first_name: string
          id: string
          last_name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          birth_date: string
          created_at?: string
          dni: string
          first_name: string
          id?: string
          last_name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          birth_date?: string
          created_at?: string
          dni?: string
          first_name?: string
          id?: string
          last_name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shift_reservations: {
        Row: {
          employee_id: string
          occupied: unknown
          shift_id: string
        }
        Insert: {
          employee_id: string
          occupied: unknown
          shift_id: string
        }
        Update: {
          employee_id?: string
          occupied?: unknown
          shift_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_reservations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_reservations_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          absence_reason: string | null
          covered_by_employee_id: string | null
          created_at: string
          created_by: string
          employee_id: string
          guard_start: string | null
          id: string
          notes: string | null
          shift_date: string
          shift_type: string
          status: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          absence_reason?: string | null
          covered_by_employee_id?: string | null
          created_at?: string
          created_by: string
          employee_id: string
          guard_start?: string | null
          id?: string
          notes?: string | null
          shift_date: string
          shift_type: string
          status?: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          absence_reason?: string | null
          covered_by_employee_id?: string | null
          created_at?: string
          created_by?: string
          employee_id?: string
          guard_start?: string | null
          id?: string
          notes?: string | null
          shift_date?: string
          shift_type?: string
          status?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_covered_by_employee_id_fkey"
            columns: ["covered_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      special_needs: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          category: string
          created_at: string
          created_by: string
          details: string
          id: string
          resident_id: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          category: string
          created_at?: string
          created_by: string
          details: string
          id: string
          resident_id: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          category?: string
          created_at?: string
          created_by?: string
          details?: string
          id?: string
          resident_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "special_needs_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_access: {
        Row: {
          employee_id: string | null
          enabled: boolean
          role: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        Insert: {
          employee_id?: string | null
          enabled?: boolean
          role: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          employee_id?: string | null
          enabled?: boolean
          role?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_events: {
        Row: {
          action: string
          actor_id: string
          consultation_id: string
          id: string
          new_date: string | null
          new_slot: string | null
          new_state: string
          occurred_at: string
          previous_date: string | null
          previous_slot: string | null
          previous_state: string
        }
        Insert: {
          action: string
          actor_id: string
          consultation_id: string
          id?: string
          new_date?: string | null
          new_slot?: string | null
          new_state: string
          occurred_at?: string
          previous_date?: string | null
          previous_slot?: string | null
          previous_state: string
        }
        Update: {
          action?: string
          actor_id?: string
          consultation_id?: string
          id?: string
          new_date?: string | null
          new_slot?: string | null
          new_state?: string
          occurred_at?: string
          previous_date?: string | null
          previous_slot?: string | null
          previous_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_events_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consulta"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      monthly_charge_balances: {
        Row: {
          admission_id: string | null
          amount_due: number | null
          balance: number | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_reason: string | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          due_date: string | null
          id: string | null
          is_overdue: boolean | null
          notes: string | null
          paid_amount: number | null
          payment_status: string | null
          period: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monthly_charges_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      begin_creation_request: {
        Args: { p_fingerprint: string; p_request_id: string; p_scope: string }
        Returns: {
          already_exists: boolean
          resource_id: string
        }[]
      }
      cancel_monthly_charge: {
        Args: { p_monthly_charge_id: string; p_reason: string }
        Returns: string
      }
      cancel_shift: {
        Args: { p_expected_updated_at?: string; p_shift_id: string }
        Returns: undefined
      }
      convert_consultation_admission: {
        Args: {
          p_administrative_notes?: string
          p_admitted_at: string
          p_consultation_id: string
          p_contact_first_name?: string
          p_contact_is_emergency_contact?: boolean
          p_contact_is_payment_responsible?: boolean
          p_contact_last_name?: string
          p_contact_notes?: string
          p_contact_phone?: string
          p_contact_relationship?: string
          p_due_day: number
          p_expected_updated_at: string
          p_monthly_fee: number
          p_resident_address?: string
          p_resident_birth_date?: string
          p_resident_dni?: string
          p_resident_first_name?: string
          p_resident_id?: string
          p_resident_last_name?: string
          p_resident_notes?: string
          p_resident_phone?: string
          p_room?: string
        }
        Returns: string
      }
      cover_shift: {
        Args: {
          p_absence_reason: string
          p_covered_by_employee_id: string
          p_expected_updated_at?: string
          p_notes?: string
          p_shift_id: string
        }
        Returns: undefined
      }
      create_initial_admission: {
        Args: {
          p_administrative_notes?: string
          p_admitted_at: string
          p_contact_first_name: string
          p_contact_is_emergency_contact: boolean
          p_contact_is_payment_responsible: boolean
          p_contact_last_name: string
          p_contact_notes?: string
          p_contact_phone: string
          p_contact_relationship: string
          p_due_day: number
          p_monthly_fee: number
          p_resident_address?: string
          p_resident_birth_date: string
          p_resident_dni: string
          p_resident_first_name: string
          p_resident_last_name: string
          p_resident_notes?: string
          p_resident_phone?: string
          p_room?: string
        }
        Returns: string
      }
      create_manual_consultation: {
        Args: {
          p_allow_duplicate?: boolean
          p_call_window: string
          p_message: string
          p_name: string
          p_phone: string
          p_source: string
        }
        Returns: Json
      }
      create_monthly_charge: {
        Args: {
          p_admission_id: string
          p_amount_due: number
          p_due_date: string
          p_notes?: string
          p_period: string
        }
        Returns: string
      }
      current_app_role: { Args: never; Returns: string }
      delete_consulta: {
        Args: { p_expected_updated_at: string; p_id: string }
        Returns: string
      }
      delete_employee: {
        Args: { p_expected_updated_at: string; p_id: string }
        Returns: string
      }
      delete_user_account: {
        Args: { p_expected_updated_at: string; p_user_id: string }
        Returns: string
      }
      generate_due_monthly_charges: { Args: never; Returns: number }
      has_permission: { Args: { p_permission: string }; Returns: boolean }
      list_user_access: {
        Args: never
        Returns: {
          email: string
          employee_id: string
          employee_name: string
          employee_terminated_at: string
          enabled: boolean
          role: string
          updated_at: string
          user_id: string
        }[]
      }
      normalize_resident_dni: { Args: { p_dni: string }; Returns: string }
      record_payment: {
        Args: {
          p_amount: number
          p_monthly_charge_id: string
          p_notes?: string
          p_paid_on: string
          p_payment_method: string
          p_receipt_path?: string
          p_reference?: string
        }
        Returns: string
      }
      require_permission: { Args: { p_permission: string }; Returns: undefined }
      resident_record_fields: { Args: { p_section: string }; Returns: string[] }
      save_employee: {
        Args: {
          p_birth_date?: string
          p_dni?: string
          p_email?: string
          p_expected_updated_at?: string
          p_first_name?: string
          p_hired_at?: string
          p_id?: string
          p_job_title?: string
          p_last_name?: string
          p_notes?: string
          p_phone?: string
        }
        Returns: string
      }
      save_family_contact: {
        Args: {
          p_expected_updated_at?: string
          p_first_name?: string
          p_id: string
          p_is_emergency_contact?: boolean
          p_is_payment_responsible?: boolean
          p_last_name?: string
          p_notes?: string
          p_phone?: string
          p_relationship?: string
          p_resident_id: string
        }
        Returns: string
      }
      save_interview: {
        Args: {
          p_candidate_birth_date?: string
          p_candidate_dni?: string
          p_candidate_name?: string
          p_cognitive_assessment?: string
          p_companion_name?: string
          p_companion_phone?: string
          p_companion_relationship?: string
          p_conclusion?: string
          p_consultation_id?: string
          p_expected_updated_at?: string
          p_id?: string
          p_interview_date?: string
          p_interviewer_employee_id?: string
          p_medical_notes?: string
          p_mobility_assessment?: string
          p_rejection_reason?: string
          p_request_id?: string
          p_social_notes?: string
          p_status?: string
        }
        Returns: string
      }
      save_resident_record: {
        Args: {
          p_archive_reason?: string
          p_expected_updated_at?: string
          p_id: string
          p_resident_id: string
          p_section: string
          p_values?: Json
        }
        Returns: string
      }
      save_shift: {
        Args: {
          p_employee_id?: string
          p_expected_updated_at?: string
          p_guard_start?: string
          p_id?: string
          p_notes?: string
          p_request_id?: string
          p_shift_date?: string
          p_shift_type?: string
        }
        Returns: string
      }
      set_employee_account: {
        Args: {
          p_employee_id?: string
          p_expected_updated_at: string
          p_user_id: string
        }
        Returns: undefined
      }
      set_user_access: {
        Args: {
          p_enabled: boolean
          p_expected_updated_at?: string
          p_role: string
          p_user_id: string
        }
        Returns: undefined
      }
      shift_period: {
        Args: { p_date: string; p_guard_start: string; p_type: string }
        Returns: unknown
      }
      terminate_employee: {
        Args: {
          p_expected_updated_at: string
          p_id: string
          p_reason: string
          p_terminated_at: string
        }
        Returns: string
      }
      transition_interview: {
        Args: { p_expected_updated_at: string; p_id: string; p_status: string }
        Returns: undefined
      }
      update_active_admission: {
        Args: {
          p_administrative_notes?: string
          p_admission_id: string
          p_admitted_at: string
          p_contact_first_name: string
          p_contact_id: string
          p_contact_is_emergency_contact: boolean
          p_contact_is_payment_responsible: boolean
          p_contact_last_name: string
          p_contact_notes?: string
          p_contact_phone: string
          p_contact_relationship: string
          p_due_day: number
          p_expected_contact_updated_at?: string
          p_monthly_fee: number
          p_resident_address?: string
          p_resident_birth_date: string
          p_resident_dni: string
          p_resident_first_name: string
          p_resident_id: string
          p_resident_last_name: string
          p_resident_notes?: string
          p_resident_phone?: string
          p_room?: string
        }
        Returns: string
      }
      update_consulta: {
        Args: {
          p_action: string
          p_expected_state: string
          p_expected_updated_at: string
          p_id: string
          p_notes?: string
          p_state?: string
          p_visit_date?: string
          p_visit_slot?: string
        }
        Returns: string
      }
      void_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: string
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
    Enums: {},
  },
} as const

