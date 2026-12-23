export type AssetStatus = 'assigned' | 'available' | 'maintenance' | 'retired' | 'lost';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: 'admin' | 'staff';
  approval_status?: 'pending' | 'approved' | 'rejected';
  company_name: string;
  title: string;
  plan?: 'starter' | 'pro' | 'enterprise';
  phone?: string;
}

export interface OtpChallengeResponse {
  otpRequired: true;
  purpose: 'login' | 'register' | 'reset';
  challengeId: string;
  email: string;
  expiresInSeconds: number;
  mailMode: 'brevo' | 'resend' | 'smtp' | 'unconfigured';
}

export interface PublicConfig {
  demoEnabled: boolean;
  companyName: string;
  companyLogoUrl: string;
  hasUsers: boolean;
}

export interface ContactInquiry {
  id: number;
  full_name: string;
  company: string;
  email: string;
  message: string;
  status: 'new' | 'reviewed' | 'replied';
  created_at: string;
}

export interface UserAccount {
  id: number;
  full_name: string;
  email: string;
  role: 'admin' | 'staff';
  approval_status?: 'pending' | 'approved' | 'rejected';
  company_name: string;
  title: string;
  plan?: 'starter' | 'pro' | 'enterprise';
  created_at: string;
}

export interface DepreciationInfo {
  annualDepreciation: number;
  accumulatedDepreciation: number;
  bookValue: number;
  depreciationPercent: number;
  remainingMonths: number;
  warrantyDaysLeft: number | null;
  totalMaintenanceCost: number;
  totalCostOfOwnership: number;
}

export interface CompanySettings {
  company_name: string;
  tax_office: string;
  tax_no: string;
  address: string;
  asset_prefix: string;
  admin_name: string;
  admin_role: string;
  company_logo_url?: string;
  demo_enabled?: string;
  demo_cleared?: string;
  branches_json?: string;
  departments_json?: string;
  categories_json?: string;
  inv_categories_json?: string;
  staff_invite_code?: string;
}

export interface Employee {
  id: number;
  employee_no: string;
  full_name: string;
  department: string;
  branch: string;
  title: string;
  email: string;
  phone: string;
  status: string;
  asset_count?: number;
  assigned_value?: number;
  created_at: string;
}

export interface Asset {
  id: number;
  code: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serial_number: string;
  image_url?: string;
  purchase_date: string;
  purchase_price: number;
  useful_life_years: number;
  warranty_end: string;
  supplier: string;
  invoice_no: string;
  branch: string;
  location: string;
  status: AssetStatus;
  assigned_employee_id: number | null;
  assigned_employee_name?: string | null;
  assigned_employee_department?: string | null;
  assigned_employee_no?: string | null;
  assigned_employee_title?: string | null;
  assigned_employee_email?: string | null;
  document_url?: string;
  document_name?: string;
  tag_code?: string;
  sim_or_plate?: string;
  notes: string;
  created_at: string;
  depreciation?: DepreciationInfo;
}

export interface AssetDetail extends Asset {
  depreciation: DepreciationInfo;
  assignments: Array<{
    id: number;
    employee_name: string;
    employee_department: string;
    assigned_date: string;
    returned_date: string | null;
    status: 'active' | 'returned';
    condition_on_assign: string;
    condition_on_return: string | null;
    notes: string;
  }>;
  maintenance: MaintenanceRecord[];
  logs: ActivityLog[];
}

export interface Assignment {
  id: number;
  asset_id: number;
  employee_id: number;
  assigned_date: string;
  returned_date: string | null;
  status: 'active' | 'returned';
  confirmation_status?: 'pending' | 'confirmed';
  confirmed_at?: string | null;
  confirmed_by?: string;
  signature_data?: string;
  condition_on_assign: string;
  condition_on_return: string | null;
  notes: string;
  asset_code: string;
  asset_name: string;
  asset_brand: string;
  asset_model: string;
  asset_serial: string;
  asset_category: string;
  asset_price: number;
  asset_branch: string;
  employee_no: string;
  employee_name: string;
  employee_department: string;
  employee_title: string;
  employee_email: string;
}

export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  min_quantity: number;
  unit: string;
  unit_price: number;
  supplier: string;
  branch: string;
  location: string;
  updated_at: string;
}

export interface StockMovement {
  id: number;
  item_id: number;
  type: 'in' | 'out';
  amount: number;
  previous_qty: number;
  new_qty: number;
  department: string;
  reason: string;
  actor: string;
  created_at: string;
}

export interface MaintenanceRecord {
  id: number;
  asset_id: number;
  issue: string;
  priority: 'low' | 'normal' | 'high';
  vendor: string;
  cost: number;
  status: 'open' | 'in_progress' | 'completed';
  opened_date: string;
  completed_date: string | null;
  notes: string;
  asset_code: string;
  asset_name: string;
  asset_brand: string;
  asset_branch: string;
  asset_location: string;
}

export interface ActivityLog {
  id: number;
  action_type: string;
  entity_name: string;
  asset_id?: number | null;
  description: string;
  actor: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  type: 'danger' | 'warning' | 'info';
  category: string;
  title: string;
  detail: string;
  targetTab: string;
  targetId: number;
}

export interface DepreciationRow extends DepreciationInfo {
  id: number;
  code: string;
  name: string;
  category: string;
  branch: string;
  purchase_date: string;
  purchase_price: number;
  useful_life_years: number;
  status: AssetStatus;
}

export interface DashboardData {
  totals: {
    totalAssets: number;
    totalPurchaseValue: number;
    totalBookValue: number;
    totalDepreciation: number;
    totalMaintenanceCost: number;
    assignedCount: number;
    availableCount: number;
    maintenanceCount: number;
    retiredCount: number;
    utilizationRate: number;
  };
  inventoryStats: {
    totalItems: number;
    totalUnits: number;
    inventoryValue: number;
    lowStockCount: number;
  };
  branches: string[];
  byCategory: Array<{ category: string; count: number; value: number; bookValue: number }>;
  byBranch: Array<{ branch: string; count: number; value: number }>;
  byDepartment: Array<{ department: string; count: number; value: number }>;
  monthlySpend: Array<{ month: string; demirbas: number; bakim: number }>;
  expiringWarranties: Array<{
    id: number;
    code: string;
    name: string;
    warranty_end: string;
    daysLeft: number;
    branch: string;
  }>;
  lowStockItems: InventoryItem[];
  activeMaintenance: MaintenanceRecord[];
  recentLogs: ActivityLog[];
}

export interface GlobalSearchResult {
  assets: Array<{ id: number; code: string; name: string; brand: string; serial_number: string; status: AssetStatus; branch: string }>;
  employees: Array<{ id: number; employee_no: string; full_name: string; department: string; branch: string; title: string }>;
  inventory: Array<{ id: number; sku: string; name: string; quantity: number; unit: string; min_quantity: number; branch: string }>;
}

export interface AuditSession {
  id: number;
  title: string;
  branch: string;
  status: 'active' | 'completed';
  started_by: string;
  started_at: string;
  completed_at: string | null;
  notes: string;
  total_items: number;
  verified_count: number;
  missing_count: number;
  pending_count: number;
}

export interface AuditItem {
  id: number;
  session_id: number;
  asset_id: number;
  status: 'pending' | 'verified' | 'missing';
  checked_by: string;
  checked_at: string | null;
  note: string;
  asset_code: string;
  asset_name: string;
  asset_brand: string;
  asset_serial: string;
  asset_location: string;
  asset_branch: string;
  asset_image: string;
  assigned_employee_name: string | null;
}

export interface AuditDetail extends Omit<AuditSession, 'total_items' | 'verified_count' | 'missing_count' | 'pending_count'> {
  items: AuditItem[];
}

export interface Shipment {
  id: number;
  asset_id: number;
  asset_code: string;
  asset_name: string;
  current_branch: string;
  carrier: string;
  tracking_no: string;
  recipient_name: string;
  destination_branch: string;
  destination_address: string;
  status: 'preparing' | 'in_transit' | 'delivered';
  shipped_at: string;
  delivered_at: string | null;
  notes: string;
  created_at: string;
}

export interface AssetRequest {
  id: number;
  requester_name: string;
  requester_email: string;
  department: string;
  type: 'asset' | 'consumable' | 'license' | 'maintenance';
  title: string;
  quantity: number;
  urgency: 'low' | 'normal' | 'high';
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  asset_id?: number | null;
  asset_code?: string | null;
  asset_name?: string | null;
  manager_note: string;
  decided_by: string;
  created_at: string;
  decided_at: string | null;
}

export interface SoftwareLicense {
  id: number;
  name: string;
  vendor: string;
  category: string;
  seats_total: number;
  seats_used: number;
  annual_cost: number;
  billing_cycle: string;
  renewal_date: string;
  license_key: string;
  owner_department: string;
  notes: string;
  daysLeft: number | null;
}

export interface Supplier {
  id: number;
  name: string;
  category: string;
  contact_name: string;
  email: string;
  phone: string;
  tax_no: string;
  city: string;
  website: string;
  notes: string;
  asset_count: number;
  total_spend: number;
  stock_count: number;
}

export interface SystemStatus {
  status: string;
  nodeVersion: string;
  uptimeSeconds: number;
  memoryMb: number;
  dbSizeKb: number;
  mailMode?: 'brevo' | 'resend' | 'smtp' | 'unconfigured';
  counts: Record<string, number>;
}
