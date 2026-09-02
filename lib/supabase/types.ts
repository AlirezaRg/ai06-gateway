/**
 * Hand-written TypeScript types mirroring the Supabase Postgres schema
 * defined in /supabase/migrations. Kept in sync manually; regenerate
 * with `supabase gen types typescript` once a live project exists.
 */

export type UnitType = "apartment" | "villa" | "townhouse";
export type Bedrooms = "studio" | "1" | "2" | "3" | "4" | "5";

export type EjariTaskStatus =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "completed";

export type ChequePlanType = 1 | 2 | 4;
export type ChequeStatus = "upcoming" | "due_soon" | "paid" | "overdue" | "bounced";

export type MaintenanceCategory =
  | "plumbing"
  | "electrical"
  | "ac"
  | "appliance"
  | "structural"
  | "pest"
  | "other";
export type MaintenancePriority = "low" | "medium" | "high" | "urgent";
export type MaintenanceStatus = "open" | "in_progress" | "done";

export type ContractReviewRiskLevel = "low" | "medium" | "high";
export type ContractReviewStatus = "pending" | "processing" | "completed" | "failed";

export type ProfileRole = "tenant" | "landlord";

export type NotificationType =
  | "cheque_due_soon"
  | "cheque_overdue"
  | "maintenance_at_risk"
  | "maintenance_breached";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          preferred_locale: string;
          role: ProfileRole;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          id: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      properties: {
        Row: {
          id: string;
          owner_id: string;
          address: string;
          area: string;
          unit_type: UnitType;
          bedrooms: Bedrooms;
          size_sqft: number | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["properties"]["Row"]> & {
          owner_id: string;
          address: string;
          area: string;
          unit_type: UnitType;
          bedrooms: Bedrooms;
        };
        Update: Partial<Database["public"]["Tables"]["properties"]["Row"]>;
        Relationships: [];
      };
      tenancies: {
        Row: {
          id: string;
          tenant_id: string;
          property_id: string | null;
          landlord_name: string | null;
          annual_rent: number;
          start_date: string;
          end_date: string;
          ejari_number: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["tenancies"]["Row"]> & {
          tenant_id: string;
          annual_rent: number;
          start_date: string;
          end_date: string;
        };
        Update: Partial<Database["public"]["Tables"]["tenancies"]["Row"]>;
        Relationships: [];
      };
      cheques: {
        Row: {
          id: string;
          tenancy_id: string;
          tenant_id: string;
          cheque_number: number;
          amount: number;
          due_date: string;
          bank_name: string | null;
          status: ChequeStatus;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cheques"]["Row"]> & {
          tenancy_id: string;
          tenant_id: string;
          cheque_number: number;
          amount: number;
          due_date: string;
        };
        Update: Partial<Database["public"]["Tables"]["cheques"]["Row"]>;
        Relationships: [];
      };
      maintenance_requests: {
        Row: {
          id: string;
          tenant_id: string;
          tenancy_id: string | null;
          title: string;
          description: string | null;
          category: MaintenanceCategory;
          priority: MaintenancePriority;
          status: MaintenanceStatus;
          photo_urls: string[];
          sla_due_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<
          Database["public"]["Tables"]["maintenance_requests"]["Row"]
        > & {
          tenant_id: string;
          title: string;
          category: MaintenanceCategory;
          priority: MaintenancePriority;
        };
        Update: Partial<
          Database["public"]["Tables"]["maintenance_requests"]["Row"]
        >;
        Relationships: [];
      };
      ejari_tasks: {
        Row: {
          id: string;
          tenant_id: string;
          tenancy_id: string | null;
          status: EjariTaskStatus;
          property_address: string | null;
          landlord_name: string | null;
          tenant_name: string | null;
          rent_amount: number | null;
          start_date: string | null;
          end_date: string | null;
          documents: Record<string, string>;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["ejari_tasks"]["Row"]> & {
          tenant_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["ejari_tasks"]["Row"]>;
        Relationships: [];
      };
      contract_reviews: {
        Row: {
          id: string;
          tenant_id: string;
          file_url: string;
          status: ContractReviewStatus;
          overall_risk: ContractReviewRiskLevel | null;
          clauses: unknown;
          risks: unknown;
          recommendations: unknown;
          created_at: string;
        };
        Insert: Partial<
          Database["public"]["Tables"]["contract_reviews"]["Row"]
        > & {
          tenant_id: string;
          file_url: string;
        };
        Update: Partial<Database["public"]["Tables"]["contract_reviews"]["Row"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          body: string | null;
          read: boolean;
          related_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["notifications"]["Row"]> & {
          user_id: string;
          type: NotificationType;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
        Relationships: [];
      };
      area_prices: {
        Row: {
          id: string;
          area: string;
          unit_type: UnitType;
          bedrooms: Bedrooms;
          average_annual_rent: number;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["area_prices"]["Row"]> & {
          area: string;
          unit_type: UnitType;
          bedrooms: Bedrooms;
          average_annual_rent: number;
        };
        Update: Partial<Database["public"]["Tables"]["area_prices"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      refresh_notifications_for_user: {
        Args: { p_user_id: string };
        Returns: void;
      };
    };
  };
}
