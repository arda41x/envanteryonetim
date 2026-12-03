export type AssetStatus = 'assigned' | 'available' | 'maintenance' | 'retired';

export interface Employee {
  id: number;
  full_name: string;
  department: string;
  title: string;
  email: string;
  phone: string;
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
  purchase_date: string;
  purchase_price: number;
  warranty_end: string;
  location: string;
  status: AssetStatus;
  assigned_employee_id: number | null;
  assigned_employee_name?: string | null;
  assigned_employee_department?: string | null;
  notes: string;
  created_at: string;
}

export interface Assignment {
  id: number;
  asset_id: number;
  employee_id: number;
  assigned_date: string;
  returned_date: string | null;
  status: 'active' | 'returned';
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
  location: string;
  updated_at: string;
}

export interface MaintenanceRecord {
  id: number;
  asset_id: number;
  issue: string;
  vendor: string;
  cost: number;
  status: 'open' | 'in_progress' | 'completed';
  opened_date: string;
  completed_date: string | null;
  notes: string;
  asset_code: string;
  asset_name: string;
  asset_brand: string;
  asset_location: string;
}

export interface ActivityLog {
  id: number;
  action_type: string;
  entity_name: string;
  description: string;
  actor: string;
  created_at: string;
}

export interface DashboardData {
  totals: {
    totalAssets: number;
    totalValue: number;
    assignedCount: number;
    availableCount: number;
    maintenanceCount: number;
    retiredCount: number;
  };
  inventoryStats: {
    totalItems: number;
    totalUnits: number;
    inventoryValue: number;
    lowStockCount: number;
  };
  employeeCount: number;
  byCategory: Array<{ category: string; count: number; value: number }>;
  lowStockItems: InventoryItem[];
  recentLogs: ActivityLog[];
  activeMaintenance: MaintenanceRecord[];
}
