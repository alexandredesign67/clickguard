
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number,"studio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never,"studio_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never,"studio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "city": string,"created_at": string,"created_by": string | null,"description": string,"event_date": string | null,"id": string,"name": string,"photographer_name": string,"studio_id": string,"updated_at": string,"venue": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string,"event_date"?: string | null,"id"?: string,"name": string,"photographer_name"?: string,"studio_id": string,"updated_at"?: string,"venue"?: string
                  }
                  Update: {
                    "city"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string,"event_date"?: string | null,"id"?: string,"name"?: string,"photographer_name"?: string,"studio_id"?: string,"updated_at"?: string,"venue"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"evidence": {
                  Row: {
                    "collected_at": string,"created_at": string,"created_by": string | null,"file_name": string | null,"id": string,"incident_id": string,"kind": Database["public"]['Enums']["evidence_kind"],"mime_type": string | null,"notes": string,"sha256": string | null,"size_bytes": number | null,"storage_path": string | null,"studio_id": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "collected_at"?: string,"created_at"?: string,"created_by"?: string | null,"file_name"?: string | null,"id"?: string,"incident_id": string,"kind": Database["public"]['Enums']["evidence_kind"],"mime_type"?: string | null,"notes"?: string,"sha256"?: string | null,"size_bytes"?: number | null,"storage_path"?: string | null,"studio_id": string,"url"?: string | null
                  }
                  Update: {
                    "collected_at"?: string,"created_at"?: string,"created_by"?: string | null,"file_name"?: string | null,"id"?: string,"incident_id"?: string,"kind"?: Database["public"]['Enums']["evidence_kind"],"mime_type"?: string | null,"notes"?: string,"sha256"?: string | null,"size_bytes"?: number | null,"storage_path"?: string | null,"studio_id"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidence_incident_id_fkey"
      columns: ["incident_id"]
isOneToOne: false
      referencedRelation: "incidents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"incident_status_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"from_status": Database["public"]['Enums']["incident_status"] | null,"id": string,"incident_id": string,"note": string,"studio_id": string,"to_status": Database["public"]['Enums']["incident_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"from_status"?: Database["public"]['Enums']["incident_status"] | null,"id"?: string,"incident_id": string,"note"?: string,"studio_id": string,"to_status": Database["public"]['Enums']["incident_status"]
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"from_status"?: Database["public"]['Enums']["incident_status"] | null,"id"?: string,"incident_id"?: string,"note"?: string,"studio_id"?: string,"to_status"?: Database["public"]['Enums']["incident_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "incident_status_history_incident_id_fkey"
      columns: ["incident_id"]
isOneToOne: false
      referencedRelation: "incidents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incident_status_history_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"incidents": {
                  Row: {
                    "analyst_id": string | null,"closed_reason": Database["public"]['Enums']["closed_reason"] | null,"code": number,"confirmed_at": string | null,"confirmed_by": string | null,"created_at": string,"created_by": string | null,"description": string,"event_id": string | null,"id": string,"identified_at": string,"person_id": string | null,"photo_id": string | null,"platform": Database["public"]['Enums']["post_platform"],"post_url": string | null,"published_at": string | null,"purchase_status": Database["public"]['Enums']["purchase_status"],"status": Database["public"]['Enums']["incident_status"],"studio_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "analyst_id"?: string | null,"closed_reason"?: Database["public"]['Enums']["closed_reason"] | null,"code"?: never,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"event_id"?: string | null,"id"?: string,"identified_at"?: string,"person_id"?: string | null,"photo_id"?: string | null,"platform"?: Database["public"]['Enums']["post_platform"],"post_url"?: string | null,"published_at"?: string | null,"purchase_status"?: Database["public"]['Enums']["purchase_status"],"status"?: Database["public"]['Enums']["incident_status"],"studio_id": string,"updated_at"?: string
                  }
                  Update: {
                    "analyst_id"?: string | null,"closed_reason"?: Database["public"]['Enums']["closed_reason"] | null,"code"?: never,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"event_id"?: string | null,"id"?: string,"identified_at"?: string,"person_id"?: string | null,"photo_id"?: string | null,"platform"?: Database["public"]['Enums']["post_platform"],"post_url"?: string | null,"published_at"?: string | null,"purchase_status"?: Database["public"]['Enums']["purchase_status"],"status"?: Database["public"]['Enums']["incident_status"],"studio_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "incidents_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person_stats"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "incidents_photo_id_fkey"
      columns: ["photo_id"]
isOneToOne: false
      referencedRelation: "photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "approved_at": string | null,"approved_by": string | null,"body": string,"created_at": string,"created_by": string | null,"delivered_at": string | null,"error": string | null,"id": string,"incident_id": string,"person_id": string,"provider": string | null,"provider_message_id": string | null,"sent_at": string | null,"status": Database["public"]['Enums']["notification_status"],"studio_id": string,"subject": string,"template_id": string | null,"to_email": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"body": string,"created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"error"?: string | null,"id"?: string,"incident_id": string,"person_id": string,"provider"?: string | null,"provider_message_id"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notification_status"],"studio_id": string,"subject": string,"template_id"?: string | null,"to_email": string,"updated_at"?: string
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"body"?: string,"created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"error"?: string | null,"id"?: string,"incident_id"?: string,"person_id"?: string,"provider"?: string | null,"provider_message_id"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notification_status"],"studio_id"?: string,"subject"?: string,"template_id"?: string | null,"to_email"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_incident_id_fkey"
      columns: ["incident_id"]
isOneToOne: false
      referencedRelation: "incidents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person_stats"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "notifications_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["id"]
    }
                  ]
                },"people": {
                  Row: {
                    "created_at": string,"created_by": string | null,"email": string | null,"full_name": string,"id": string,"instagram_handle": string | null,"notes": string,"status": Database["public"]['Enums']["person_status"],"studio_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"email"?: string | null,"full_name": string,"id"?: string,"instagram_handle"?: string | null,"notes"?: string,"status"?: Database["public"]['Enums']["person_status"],"studio_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"email"?: string | null,"full_name"?: string,"id"?: string,"instagram_handle"?: string | null,"notes"?: string,"status"?: Database["public"]['Enums']["person_status"],"studio_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "people_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"photos": {
                  Row: {
                    "captured_at": string | null,"created_at": string,"created_by": string | null,"embedding_model": string | null,"event_id": string | null,"file_name": string,"foco_radical_ref": string,"height": number | null,"id": string,"mime_type": string,"phash": string | null,"sha256": string,"size_bytes": number,"storage_path": string,"studio_id": string,"updated_at": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "captured_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"embedding_model"?: string | null,"event_id"?: string | null,"file_name": string,"foco_radical_ref"?: string,"height"?: number | null,"id"?: string,"mime_type": string,"phash"?: string | null,"sha256": string,"size_bytes": number,"storage_path": string,"studio_id": string,"updated_at"?: string,"width"?: number | null
                  }
                  Update: {
                    "captured_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"embedding_model"?: string | null,"event_id"?: string | null,"file_name"?: string,"foco_radical_ref"?: string,"height"?: number | null,"id"?: string,"mime_type"?: string,"phash"?: string | null,"sha256"?: string,"size_bytes"?: number,"storage_path"?: string,"studio_id"?: string,"updated_at"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "photos_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "photos_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"studio_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["member_role"],"studio_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"studio_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["member_role"],"studio_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "studio_members_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                },"studios": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"purchase_url": string | null,"reply_to_email": string | null,"retention_days": number,"signature": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"purchase_url"?: string | null,"reply_to_email"?: string | null,"retention_days"?: number,"signature"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"purchase_url"?: string | null,"reply_to_email"?: string | null,"retention_days"?: number,"signature"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"templates": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["template_kind"],"name": string,"studio_id": string,"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["template_kind"],"name": string,"studio_id": string,"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["template_kind"],"name"?: string,"studio_id"?: string,"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "templates_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "person_stats": {
                  Row: {
                    "confirmed_incidents": number | null,"last_identified_at": string | null,"person_id": string,"regularized_incidents": number | null,"studio_id": string,"total_incidents": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "people_studio_id_fkey"
      columns: ["studio_id"]
isOneToOne: false
      referencedRelation: "studios"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "change_incident_status":
{ Args: { "p_closed_reason"?: Database["public"]['Enums']["closed_reason"],"p_incident_id": string,"p_note"?: string,"p_to": Database["public"]['Enums']["incident_status"] }; Returns: {
              "analyst_id": string | null,
"closed_reason": Database["public"]['Enums']["closed_reason"] | null,
"code": number,
"confirmed_at": string | null,
"confirmed_by": string | null,
"created_at": string,
"created_by": string | null,
"description": string,
"event_id": string | null,
"id": string,
"identified_at": string,
"person_id": string | null,
"photo_id": string | null,
"platform": Database["public"]['Enums']["post_platform"],
"post_url": string | null,
"published_at": string | null,
"purchase_status": Database["public"]['Enums']["purchase_status"],
"status": Database["public"]['Enums']["incident_status"],
"studio_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "incidents"
        isOneToOne: true
        isSetofReturn: false
      } },
"dearmor":
{ Args: { "": string }; Returns: string
                           },
"gen_random_uuid":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"gen_salt":
{ Args: { "": string }; Returns: string
                           },
"incident_transition_allowed":
{ Args: { "p_from": Database["public"]['Enums']["incident_status"],"p_to": Database["public"]['Enums']["incident_status"] }; Returns: boolean
                           },
"is_studio_admin":
{ Args: { "p_studio_id": string }; Returns: boolean
                           },
"is_studio_member":
{ Args: { "p_studio_id": string }; Returns: boolean
                           },
"pgp_armor_headers":
{ Args: { "": string }; Returns: Record<string, unknown>[]
                           },
"seed_default_templates":
{ Args: { "p_studio_id": string }; Returns: undefined
                           },
"storage_studio_id":
{ Args: { "p_name": string }; Returns: string
                           }
          }
          Enums: {
            "closed_reason": "regularizada"|"improcedente"|"sem_resposta"|"outro","evidence_kind": "captura_tela"|"url_publicacao"|"foto_original"|"foto_publicada"|"observacao","incident_status": "nova"|"em_verificacao"|"confirmada"|"comunicacao_pendente"|"notificacao_enviada"|"regularizada"|"contestada"|"encerrada","member_role": "owner"|"admin"|"analyst","notification_status": "rascunho"|"aprovada"|"enviada"|"entregue"|"falhou"|"respondida"|"cancelada","person_status": "ativo"|"em_contestacao"|"regularizado"|"arquivado","post_platform": "instagram"|"facebook"|"tiktok"|"whatsapp"|"outro","purchase_status": "nao_verificada"|"nao_localizada"|"localizada"|"divergencia_cadastro","template_kind": "primeira_ocorrencia"|"reincidencia"|"regularizacao"|"personalizado"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "closed_reason": ["regularizada", "improcedente", "sem_resposta", "outro"],"evidence_kind": ["captura_tela", "url_publicacao", "foto_original", "foto_publicada", "observacao"],"incident_status": ["nova", "em_verificacao", "confirmada", "comunicacao_pendente", "notificacao_enviada", "regularizada", "contestada", "encerrada"],"member_role": ["owner", "admin", "analyst"],"notification_status": ["rascunho", "aprovada", "enviada", "entregue", "falhou", "respondida", "cancelada"],"person_status": ["ativo", "em_contestacao", "regularizado", "arquivado"],"post_platform": ["instagram", "facebook", "tiktok", "whatsapp", "outro"],"purchase_status": ["nao_verificada", "nao_localizada", "localizada", "divergencia_cadastro"],"template_kind": ["primeira_ocorrencia", "reincidencia", "regularizacao", "personalizado"]
          }
        }
} as const
