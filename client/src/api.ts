import type {
  ActivityLog,
  Asset,
  AssetDetail,
  Assignment,
  AuthUser,
  CompanySettings,
  DashboardData,
  DepreciationRow,
  Employee,
  GlobalSearchResult,
  InventoryItem,
  MaintenanceRecord,
  NotificationItem,
  StockMovement
} from './types';

const TOKEN_KEY = 'varlikpro_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined)
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'İşlem sırasında beklenmeyen bir hata oluştu.');
  }
  return data as T;
}

export const api = {
  register: (body: {
    full_name: string;
    email: string;
    password: string;
    company_name: string;
    role: 'admin' | 'staff';
    title?: string;
  }) => request<{ token: string; user: AuthUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  submitContact: (body: { full_name: string; company: string; email: string; message: string }) =>
    request<{ ok: boolean }>('/api/contact', { method: 'POST', body: JSON.stringify(body) }),

  uploadImage: (dataUrl: string) =>
    request<{ url: string }>('/api/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) }),

  getSettings: () => request<CompanySettings>('/api/settings'),
  updateSettings: (body: Partial<CompanySettings>) =>
    request<CompanySettings>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),

  getNotifications: () => request<NotificationItem[]>('/api/notifications'),
  search: (q: string) => request<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(q)}`),

  getDashboard: (branch = 'all') =>
    request<DashboardData>(`/api/dashboard?branch=${encodeURIComponent(branch)}`),

  getAssets: (params?: { search?: string; category?: string; status?: string; branch?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.branch && params.branch !== 'all') qs.set('branch', params.branch);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<Asset[]>(`/api/assets${query}`);
  },
  lookupAssetByCode: (code: string) =>
    request<{ id: number; code: string; name: string }>(`/api/assets/by-code/${encodeURIComponent(code)}`),
  getAssetDetail: (id: number) => request<AssetDetail>(`/api/assets/${id}`),
  createAsset: (body: Partial<Asset>) =>
    request<Asset>('/api/assets', { method: 'POST', body: JSON.stringify(body) }),
  updateAsset: (id: number, body: Partial<Asset>) =>
    request<Asset>(`/api/assets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  bulkAssets: (ids: number[], action: 'retire' | 'delete') =>
    request<{ ok: boolean; count: number }>('/api/assets/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, action })
    }),
  deleteAsset: (id: number) =>
    request<{ ok: boolean }>(`/api/assets/${id}`, { method: 'DELETE' }),

  getEmployees: () => request<Employee[]>('/api/employees'),
  createEmployee: (body: Partial<Employee>) =>
    request<Employee>('/api/employees', { method: 'POST', body: JSON.stringify(body) }),

  getAssignments: () => request<Assignment[]>('/api/assignments'),
  createAssignment: (body: {
    asset_id: number;
    employee_id: number;
    assigned_date?: string;
    condition_on_assign?: string;
    notes?: string;
  }) => request<{ id: number }>('/api/assignments', { method: 'POST', body: JSON.stringify(body) }),
  returnAssignment: (id: number, body: { condition_on_return?: string; notes?: string }) =>
    request<{ ok: boolean }>(`/api/assignments/${id}/return`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  getInventory: (branch = 'all') =>
    request<InventoryItem[]>(`/api/inventory?branch=${encodeURIComponent(branch)}`),
  getStockMovements: (id: number) => request<StockMovement[]>(`/api/inventory/${id}/movements`),
  createInventoryItem: (body: Partial<InventoryItem>) =>
    request<InventoryItem>('/api/inventory', { method: 'POST', body: JSON.stringify(body) }),
  adjustInventory: (
    id: number,
    body: { type: 'in' | 'out'; amount: number; department?: string; reason?: string }
  ) =>
    request<InventoryItem>(`/api/inventory/${id}/adjust`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  getMaintenance: () => request<MaintenanceRecord[]>('/api/maintenance'),
  createMaintenance: (body: {
    asset_id: number;
    issue: string;
    priority: 'low' | 'normal' | 'high';
    vendor: string;
    cost?: number;
    notes?: string;
  }) => request<{ id: number }>('/api/maintenance', { method: 'POST', body: JSON.stringify(body) }),
  completeMaintenance: (id: number, body: { cost?: number; notes?: string }) =>
    request<{ ok: boolean }>(`/api/maintenance/${id}/complete`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  getDepreciationReport: () => request<DepreciationRow[]>('/api/reports/depreciation'),
  getLogs: () => request<ActivityLog[]>('/api/logs')
};

export function formatTRY(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0
  }).format(amount || 0);
}

export function formatCompactTRY(amount: number): string {
  if (amount >= 1_000_000) {
    return `₺${(amount / 1_000_000).toFixed(2).replace('.', ',')} Mn`;
  }
  if (amount >= 1_000) {
    return `₺${Math.round(amount / 1_000).toLocaleString('tr-TR')} B`;
  }
  return formatTRY(amount);
}
