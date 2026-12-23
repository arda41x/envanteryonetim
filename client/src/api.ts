import type {
  ActivityLog,
  Asset,
  AssetDetail,
  AssetRequest,
  Assignment,
  AuditDetail,
  AuditSession,
  AuthUser,
  CompanySettings,
  ContactInquiry,
  DashboardData,
  DepreciationRow,
  Employee,
  GlobalSearchResult,
  InventoryItem,
  MaintenanceRecord,
  NotificationItem,
  OtpChallengeResponse,
  PublicConfig,
  Shipment,
  SoftwareLicense,
  StockMovement,
  Supplier,
  SystemStatus,
  UserAccount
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
  getPublicConfig: () => request<PublicConfig>('/api/public-config'),

  register: (body: {
    full_name: string;
    email: string;
    password: string;
    company_name: string;
    phone?: string;
    title?: string;
    role?: 'admin' | 'staff';
    invite_code?: string;
    plan?: 'starter' | 'pro' | 'enterprise';
  }) => request<OtpChallengeResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; phone?: string; password: string }) =>
    request<OtpChallengeResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  verifyOtp: (body: { challengeId: string; code: string }) =>
    request<{ token?: string; user?: AuthUser; pendingApproval?: boolean; message?: string }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  resendOtp: (challengeId: string) =>
    request<{
      ok: boolean;
      expiresInSeconds: number;
      mailMode: 'resend' | 'smtp' | 'unconfigured';
    }>('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ challengeId })
    }),

  demoLogin: (role: 'admin' | 'staff') =>
    request<{ token: string; user: AuthUser }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role })
    }),

  forgotPassword: (email: string) =>
    request<OtpChallengeResponse>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    }),

  resetPassword: (body: { challengeId: string; code: string; new_password: string }) =>
    request<{ ok: boolean }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  updateProfile: (body: { full_name: string; title: string; company_name: string }) =>
    request<{ user: AuthUser }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body)
    }),

  updatePlan: (plan: 'starter' | 'pro' | 'enterprise') =>
    request<{ user: AuthUser }>('/api/auth/plan', {
      method: 'PUT',
      body: JSON.stringify({ plan })
    }),

  changePassword: (body: { current_password: string; new_password: string }) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  getUsers: () => request<UserAccount[]>('/api/users'),
  createUser: (body: {
    full_name: string;
    email: string;
    password: string;
    role: 'admin' | 'staff';
    title?: string;
    company_name?: string;
  }) => request<UserAccount>('/api/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUserRole: (id: number, role: 'admin' | 'staff') =>
    request<UserAccount>(`/api/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role })
    }),
  approveUser: (id: number) =>
    request<UserAccount>(`/api/users/${id}/approve`, { method: 'POST' }),
  rejectUser: (id: number) =>
    request<UserAccount>(`/api/users/${id}/reject`, { method: 'POST' }),
  deleteUser: (id: number) =>
    request<{ ok: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),

  getContactInquiries: () => request<ContactInquiry[]>('/api/contact'),
  updateContactInquiry: (id: number, status: 'new' | 'reviewed' | 'replied') =>
    request<ContactInquiry>(`/api/contact/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    }),
  deleteContactInquiry: (id: number) =>
    request<{ ok: boolean }>(`/api/contact/${id}`, { method: 'DELETE' }),

  uploadDocument: (dataUrl: string, fileName: string) =>
    request<{ url: string; name: string }>('/api/upload-document', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, fileName })
    }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  submitContact: (body: { full_name: string; company: string; email: string; message: string }) =>
    request<{ ok: boolean }>('/api/contact', { method: 'POST', body: JSON.stringify(body) }),

  uploadImage: (dataUrl: string) =>
    request<{ url: string }>('/api/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) }),

  getSettings: () => request<CompanySettings>('/api/settings'),
  regenerateInviteCode: () =>
    request<{ staff_invite_code: string }>('/api/settings/regenerate-invite-code', { method: 'POST' }),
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
  transferAsset: (id: number, body: { branch: string; location: string; note?: string }) =>
    request<Asset>(`/api/assets/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),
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
  updateEmployee: (id: number, body: Partial<Employee>) =>
    request<Employee>(`/api/employees/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEmployee: (id: number) =>
    request<{ ok: boolean }>(`/api/employees/${id}`, { method: 'DELETE' }),
  offboardEmployee: (id: number, notes?: string) =>
    request<{ ok: boolean; returnedCount: number }>(`/api/employees/${id}/offboard`, {
      method: 'POST',
      body: JSON.stringify({ notes })
    }),

  getShipments: () => request<Shipment[]>('/api/shipments'),
  createShipment: (body: {
    asset_id: number;
    carrier: string;
    tracking_no?: string;
    recipient_name: string;
    destination_branch: string;
    destination_address?: string;
    notes?: string;
  }) => request<Shipment>('/api/shipments', { method: 'POST', body: JSON.stringify(body) }),
  deliverShipment: (id: number) =>
    request<{ ok: boolean }>(`/api/shipments/${id}/deliver`, { method: 'POST' }),
  deleteShipment: (id: number) =>
    request<{ ok: boolean }>(`/api/shipments/${id}`, { method: 'DELETE' }),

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
  confirmAssignment: (id: number, signatureData?: string) =>
    request<{ ok: boolean }>(`/api/assignments/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ signature_data: signatureData || '' })
    }),

  getInventory: (branch = 'all') =>
    request<InventoryItem[]>(`/api/inventory?branch=${encodeURIComponent(branch)}`),
  getStockMovements: (id: number) => request<StockMovement[]>(`/api/inventory/${id}/movements`),
  createInventoryItem: (body: Partial<InventoryItem>) =>
    request<InventoryItem>('/api/inventory', { method: 'POST', body: JSON.stringify(body) }),
  updateInventoryItem: (id: number, body: Partial<InventoryItem>) =>
    request<InventoryItem>(`/api/inventory/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteInventoryItem: (id: number) =>
    request<{ ok: boolean }>(`/api/inventory/${id}`, { method: 'DELETE' }),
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
  getLogs: () => request<ActivityLog[]>('/api/logs'),

  // Bulk CSV Import
  importAssets: (rows: Array<Record<string, unknown>>) =>
    request<{ imported: number; skipped: number; errors: string[] }>('/api/assets/import', {
      method: 'POST',
      body: JSON.stringify({ rows })
    }),

  // Physical Audits
  getAudits: () => request<AuditSession[]>('/api/audits'),
  getAuditDetail: (id: number) => request<AuditDetail>(`/api/audits/${id}`),
  createAudit: (body: { title: string; branch: string; notes?: string }) =>
    request<{ id: number }>('/api/audits', { method: 'POST', body: JSON.stringify(body) }),
  checkAuditItem: (
    sessionId: number,
    body: { asset_id?: number; code?: string; status: 'verified' | 'missing' | 'pending'; note?: string }
  ) =>
    request<{ ok: boolean; asset_id: number; status: string }>(`/api/audits/${sessionId}/check`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  completeAudit: (id: number) =>
    request<{ ok: boolean }>(`/api/audits/${id}/complete`, { method: 'POST' }),

  // Requests
  getRequests: () => request<AssetRequest[]>('/api/requests'),
  createRequest: (body: {
    requester_name?: string;
    department: string;
    type: 'asset' | 'consumable' | 'license' | 'maintenance';
    title: string;
    quantity?: number;
    urgency?: 'low' | 'normal' | 'high';
    reason?: string;
    asset_id?: number | null;
  }) => request<AssetRequest>('/api/requests', { method: 'POST', body: JSON.stringify(body) }),
  decideRequest: (id: number, body: { status: 'approved' | 'rejected'; manager_note?: string }) =>
    request<AssetRequest>(`/api/requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  // Software Licenses
  getLicenses: () => request<SoftwareLicense[]>('/api/licenses'),
  createLicense: (body: Partial<SoftwareLicense>) =>
    request<SoftwareLicense>('/api/licenses', { method: 'POST', body: JSON.stringify(body) }),
  updateLicense: (id: number, body: Partial<SoftwareLicense>) =>
    request<SoftwareLicense>(`/api/licenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteLicense: (id: number) =>
    request<{ ok: boolean }>(`/api/licenses/${id}`, { method: 'DELETE' }),

  // Suppliers
  getSuppliers: () => request<Supplier[]>('/api/suppliers'),
  createSupplier: (body: Partial<Supplier>) =>
    request<Supplier>('/api/suppliers', { method: 'POST', body: JSON.stringify(body) }),
  updateSupplier: (id: number, body: Partial<Supplier>) =>
    request<Supplier>(`/api/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteSupplier: (id: number) =>
    request<{ ok: boolean }>(`/api/suppliers/${id}`, { method: 'DELETE' }),

  // System Health & Backup/Restore & Production Cutover
  getSystemStatus: () => request<SystemStatus>('/api/system/status'),
  clearDemoData: () =>
    request<{ ok: boolean; demoEnabled: boolean }>('/api/system/clear-demo', {
      method: 'POST'
    }),
  restoreBackup: (payload: unknown) =>
    request<{ ok: boolean; restoredAssets: number }>('/api/restore', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

export const DEFAULT_BRANCHES = ['İstanbul Merkez', 'Ankara Şube', 'İzmir Depo'];
export const DEFAULT_DEPARTMENTS = [
  'Yazılım Mühendisliği',
  'Ürün & Tasarım',
  'Bilgi Teknolojileri',
  'İnsan Kaynakları',
  'Finans & Muhasebe',
  'Satış & Pazarlama',
  'Operasyon'
];
export const DEFAULT_CATEGORIES = [
  'Bilgisayar & IT',
  'Elektronik',
  'Mobil Cihaz',
  'Ofis Mobilyası',
  'Araç & Ekipman',
  'Diğer'
];
export const DEFAULT_INV_CATEGORIES = [
  'Kırtasiye',
  'Yazıcı & Toner',
  'IT Aksesuar',
  'Kablo & Bağlantı',
  'Temizlik & Ofis'
];

export function parseSettingsList(raw: string | undefined, fallback: string[]): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const clean = parsed.map((s) => String(s).trim()).filter(Boolean);
      return clean.length > 0 ? clean : fallback;
    }
  } catch {
    // fallback
  }
  return fallback;
}

export function getOrgLists(settings: CompanySettings | null) {
  return {
    branches: parseSettingsList(settings?.branches_json, DEFAULT_BRANCHES),
    departments: parseSettingsList(settings?.departments_json, DEFAULT_DEPARTMENTS),
    categories: parseSettingsList(settings?.categories_json, DEFAULT_CATEGORIES),
    invCategories: parseSettingsList(settings?.inv_categories_json, DEFAULT_INV_CATEGORIES)
  };
}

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
