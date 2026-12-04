import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Boxes,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ClipboardCheck,
  ClipboardList,
  Globe,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Sun,
  Truck,
  UserCog,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { api, getAuthToken, getOrgLists, setAuthToken } from './api';
import type {
  ActivityLog,
  Asset,
  AssetRequest,
  Assignment,
  AuthUser,
  CompanySettings,
  DashboardData,
  Employee,
  InventoryItem,
  MaintenanceRecord,
  NotificationItem,
  PublicConfig,
  Shipment,
  SoftwareLicense,
  Supplier
} from './types';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { Dashboard } from './pages/Dashboard';
import { AssetsPage } from './pages/AssetsPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { InventoryPage } from './pages/InventoryPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AuditsPage } from './pages/AuditsPage';
import { RequestsPage } from './pages/RequestsPage';
import { LicensesPage } from './pages/LicensesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { ReportsPage } from './pages/ReportsPage';
import { ShipmentsPage } from './pages/ShipmentsPage';
import { LogsPage } from './pages/LogsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { CommandPalette } from './components/CommandPalette';
import { AssetDetailDrawer } from './components/AssetDetailDrawer';
import { QrScannerModal } from './components/QrScannerModal';
import { ProfileModal } from './components/ProfileModal';
import { useToast } from './components/Toast';

const TAB_TO_PATH: Record<string, string> = {
  dashboard: '/panel',
  assets: '/panel/demirbaslar',
  assignments: '/panel/zimmetler',
  inventory: '/panel/stok',
  licenses: '/panel/lisanslar',
  audits: '/panel/sayim',
  shipments: '/panel/kargo',
  requests: '/panel/talepler',
  maintenance: '/panel/bakim',
  suppliers: '/panel/tedarikciler',
  employees: '/panel/personel',
  reports: '/panel/raporlar',
  logs: '/panel/denetim',
  users: '/panel/kullanicilar',
  settings: '/panel/ayarlar'
};

const PATH_TO_TAB: Record<string, string> = Object.fromEntries(
  Object.entries(TAB_TO_PATH).map(([tab, path]) => [path, tab])
);

type RouteState =
  | { surface: 'landing' }
  | { surface: 'auth'; mode: 'login' | 'register' | 'forgot' }
  | { surface: 'app'; tab: string }
  | { surface: '404'; path: string };

function parseLocation(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { surface: 'landing' };
  if (clean === '/giris') return { surface: 'auth', mode: 'login' };
  if (clean === '/kayit') return { surface: 'auth', mode: 'register' };
  if (clean === '/sifremi-unuttum') return { surface: 'auth', mode: 'forgot' };
  if (PATH_TO_TAB[clean]) return { surface: 'app', tab: PATH_TO_TAB[clean] };
  return { surface: '404', path: clean };
}

type NavItem = {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
};

type NavPillar = {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  items: NavItem[];
};

const NAV_PILLARS: NavPillar[] = [
  {
    id: 'overview',
    label: 'Genel Bakış',
    icon: LayoutDashboard,
    items: [{ id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard }]
  },
  {
    id: 'inventory_hub',
    label: 'Envanter',
    icon: Package,
    items: [
      { id: 'assets', label: 'Demirbaşlar', icon: Package },
      { id: 'assignments', label: 'Zimmetler', icon: ClipboardCheck },
      { id: 'inventory', label: 'Sarf & Stok', icon: Boxes },
      { id: 'licenses', label: 'Yazılım Lisansları', icon: KeyRound }
    ]
  },
  {
    id: 'operations',
    label: 'Operasyon',
    icon: Truck,
    items: [
      { id: 'audits', label: 'Fiziksel Sayım', icon: ClipboardList },
      { id: 'shipments', label: 'Dağıtım & Kargo', icon: Truck },
      { id: 'requests', label: 'Talepler & Onay', icon: Inbox },
      { id: 'maintenance', label: 'Bakım & Servis', icon: Wrench }
    ]
  },
  {
    id: 'organization',
    label: 'Organizasyon',
    icon: Users,
    items: [
      { id: 'employees', label: 'Personel', icon: Users },
      { id: 'suppliers', label: 'Tedarikçiler', icon: Store },
      { id: 'reports', label: 'Amortisman & Rapor', icon: Calculator }
    ]
  },
  {
    id: 'system',
    label: 'Yönetim',
    icon: Settings,
    items: [
      { id: 'logs', label: 'Denetim Kaydı', icon: History },
      { id: 'users', label: 'Kullanıcılar', icon: UserCog, adminOnly: true },
      { id: 'settings', label: 'Kurum Ayarları', icon: Settings, adminOnly: true }
    ]
  }
];

export default function App() {
  const { notify } = useToast();
  const [route, setRoute] = useState<RouteState>(() => parseLocation(window.location.pathname));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>({
    demoEnabled: true,
    companyName: 'VarlıkPro',
    companyLogoUrl: '',
    hasUsers: true
  });

  const loadPublicConfig = useCallback(() => {
    api
      .getPublicConfig()
      .then((cfg) => setPublicConfig(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadPublicConfig();
  }, [loadPublicConfig]);

  const [darkMode, setDarkMode] = useState(true);
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    inventory_hub: true,
    operations: true,
    organization: false,
    system: false
  });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [detailAssetId, setDetailAssetId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [requests, setRequests] = useState<AssetRequest[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const notifRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const navigatePath = useCallback((path: string, replace = false) => {
    const clean = path.replace(/\/+$/, '') || '/';
    if (window.location.pathname !== clean) {
      if (replace) window.history.replaceState({}, '', clean);
      else window.history.pushState({}, '', clean);
    }
    setRoute(parseLocation(clean));
  }, []);

  const navigateTab = useCallback(
    (tab: string) => {
      navigatePath(TAB_TO_PATH[tab] || '/panel');
    },
    [navigatePath]
  );

  // Listen to browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => setRoute(parseLocation(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Restore saved session on load/refresh
  useEffect(() => {
    if (!getAuthToken()) {
      setAuthChecked(true);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setAuthToken(null))
      .finally(() => setAuthChecked(true));
  }, []);

  // Guard /panel/* routes when not logged in after session check
  useEffect(() => {
    if (!authChecked) return;
    if (route.surface === 'app' && !user) {
      navigatePath('/giris', true);
    }
  }, [authChecked, route.surface, user, navigatePath]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (route.surface !== 'app') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route.surface]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (branchRef.current && !branchRef.current.contains(e.target as Node)) {
        setBranchMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    if (notifOpen || branchMenuOpen || userMenuOpen) {
      document.addEventListener('mousedown', onClickOutside);
    }
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [notifOpen, branchMenuOpen, userMenuOpen]);

  const refreshAll = useCallback(async () => {
    setError('');
    try {
      const [set, dash, ast, asg, inv, mnt, emp, reqs, lics, sups, ships, lg, notifs] =
        await Promise.all([
          api.getSettings(),
          api.getDashboard(selectedBranch),
          api.getAssets(),
          api.getAssignments(),
          api.getInventory(),
          api.getMaintenance(),
          api.getEmployees(),
          api.getRequests(),
          api.getLicenses(),
          api.getSuppliers(),
          api.getShipments(),
          api.getLogs(),
          api.getNotifications()
        ]);
      setSettings(set);
      setDashboard(dash);
      setAssets(ast);
      setAssignments(asg);
      setInventory(inv);
      setMaintenance(mnt);
      setEmployees(emp);
      setRequests(reqs);
      setLicenses(lics);
      setSuppliers(sups);
      setShipments(ships);
      setLogs(lg);
      setNotifications(notifs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sunucuya bağlanılamadı.');
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (route.surface === 'app' && user) {
      refreshAll();
    }
  }, [route.surface, user, refreshAll]);

  async function enterLiveDemo() {
    if (user) {
      navigatePath('/panel');
      return;
    }
    try {
      const res = await api.demoLogin('admin');
      setAuthToken(res.token);
      setUser(res.user);
      navigatePath('/panel');
      notify('success', 'Canlı kurumsal panel açıldı', `${res.user.full_name} · Yönetici (Admin)`);
    } catch {
      navigatePath('/giris');
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setAuthToken(null);
    setUser(null);
    navigatePath('/');
    notify('info', 'Oturum kapatıldı', 'Ana sayfaya yönlendirildiniz.');
  }

  if (route.surface === '404') {
    return (
      <NotFoundPage
        path={route.path}
        onGoHome={() => navigatePath('/')}
        onGoPanel={() => (user ? navigatePath('/panel') : navigatePath('/giris'))}
      />
    );
  }

  if (route.surface === 'landing') {
    return (
      <LandingPage
        demoEnabled={publicConfig.demoEnabled}
        onGoAuth={(mode) => navigatePath(mode === 'register' ? '/kayit' : '/giris')}
        onEnterDemo={enterLiveDemo}
      />
    );
  }

  if (route.surface === 'auth') {
    return (
      <AuthPage
        initialMode={route.mode}
        demoEnabled={publicConfig.demoEnabled}
        hasUsers={publicConfig.hasUsers}
        onModeChange={(m) =>
          navigatePath(m === 'register' ? '/kayit' : m === 'forgot' ? '/sifremi-unuttum' : '/giris')
        }
        onBack={() => navigatePath('/')}
        onSuccess={(u) => {
          setUser(u);
          loadPublicConfig();
          navigatePath('/panel');
        }}
      />
    );
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center">
        <div className="w-7 h-7 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const activeTab = route.tab;
  const isAdmin = user.role === 'admin';
  const lowStockCount = dashboard?.inventoryStats.lowStockCount ?? 0;
  const activeMaintCount = dashboard?.totals.maintenanceCount ?? 0;
  const pendingReqCount = requests.filter((r) => r.status === 'pending').length;
  const orgBranches = getOrgLists(settings).branches;

  const visiblePillars = NAV_PILLARS.map((p) => ({
    ...p,
    items: p.items.filter((i) => (i.adminOnly ? isAdmin : true))
  })).filter((p) => p.items.length > 0);

  const activePillar =
    visiblePillars.find((p) => p.items.some((i) => i.id === activeTab)) ?? visiblePillars[0];

  const activeItemLabel =
    visiblePillars.flatMap((p) => p.items).find((i) => i.id === activeTab)?.label ?? 'Genel Bakış';

  const treeGroups = visiblePillars.filter((p) => p.id !== 'overview');

  function toggleGroup(groupId: string) {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  }

  function getItemBadge(itemId: string): { count: number; tone: string } | null {
    if (itemId === 'inventory' && lowStockCount > 0) {
      return { count: lowStockCount, tone: 'bg-rose-500/15 text-rose-500 dark:text-rose-400' };
    }
    if (itemId === 'maintenance' && activeMaintCount > 0) {
      return { count: activeMaintCount, tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
    }
    if (itemId === 'requests' && pendingReqCount > 0) {
      return { count: pendingReqCount, tone: 'bg-blue-500/15 text-blue-600 dark:text-blue-400' };
    }
    return null;
  }

  function getPillarAlertCount(pillarId: string): number {
    if (pillarId === 'inventory_hub') return lowStockCount;
    if (pillarId === 'operations') return activeMaintCount + pendingReqCount;
    return 0;
  }

  const userInitials = user.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebar = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Top Brand Row: Clicking VarlıkPro ALWAYS returns to / homepage */}
        <div
          className={`h-14 border-b border-zinc-200/80 dark:border-white/[0.06] flex items-center shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            onClick={() => {
              navigatePath('/');
              setMobileMenu(false);
            }}
            title="Ana Sayfaya Dön"
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left group"
          >
            <span className="w-8 h-8 rounded-xl bg-[#14151A] dark:bg-white text-white dark:text-[#0B0D12] font-bold text-sm flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              V
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-semibold text-sm text-zinc-950 dark:text-white leading-none group-hover:text-blue-500 dark:group-hover:text-blue-400 transition">
                  VarlıkPro
                </div>
                <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate mt-1">
                  {user.company_name || settings?.company_name || 'VarlıkPro Kurumsal A.Ş.'}
                </div>
              </div>
            )}
          </button>

          {!isMobile && !collapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              title="Menüyü Daralt"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Tree */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2">
          {/* Expand button when collapsed */}
          {collapsed && (
            <button
              onClick={() => setSidebarCollapsed(false)}
              title="Menüyü Genişlet"
              className="w-full h-9 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer mb-2"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          {/* Direct Dashboard Card Item */}
          <button
            onClick={() => {
              navigateTab('dashboard');
              setMobileMenu(false);
            }}
            title="Genel Bakış"
            className={`w-full flex items-center rounded-xl transition cursor-pointer border ${
              collapsed ? 'justify-center h-10 px-0' : 'gap-2.5 px-2.5 py-2'
            } ${
              activeTab === 'dashboard'
                ? 'bg-blue-50 dark:bg-blue-500/[0.12] text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-500/30 font-semibold'
                : 'border-transparent text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.05] font-medium'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'dashboard'
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
            </span>
            {!collapsed && <span className="text-[12.5px] truncate">Genel Bakış</span>}
          </button>

          <div className="my-1 border-t border-zinc-200/70 dark:border-white/[0.06]" />

          {/* Structured Accordion Tree Modules (Kolekto / Infoline Enterprise Style) */}
          <div className="space-y-1.5">
            {treeGroups.map((group) => {
              const GroupIcon = group.icon;
              const containsActive = group.items.some((i) => i.id === activeTab);
              const isExpanded = containsActive || !!openGroups[group.id];
              const groupAlerts = getPillarAlertCount(group.id);

              if (collapsed) {
                return (
                  <button
                    key={group.id}
                    onClick={() => {
                      setSidebarCollapsed(false);
                      setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
                      navigateTab(group.items[0].id);
                    }}
                    title={group.label}
                    className={`relative w-full h-10 rounded-xl flex items-center justify-center transition cursor-pointer border ${
                      containsActive
                        ? 'bg-blue-50 dark:bg-blue-500/[0.12] text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-500/30'
                        : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <GroupIcon className="w-4 h-4" />
                    {groupAlerts > 0 && (
                      <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-blue-500" />
                    )}
                  </button>
                );
              }

              return (
                <div
                  key={group.id}
                  className={`rounded-xl border transition ${
                    containsActive
                      ? 'bg-zinc-50/90 dark:bg-white/[0.025] border-zinc-200/80 dark:border-white/[0.07]'
                      : 'border-transparent'
                  }`}
                >
                  {/* Folder Header Button */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-zinc-100/80 dark:hover:bg-white/[0.04] transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                          containsActive
                            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <GroupIcon className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`text-[12.5px] font-semibold truncate ${
                          containsActive
                            ? 'text-zinc-950 dark:text-white'
                            : 'text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {group.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {!isExpanded && groupAlerts > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400">
                          {groupAlerts}
                        </span>
                      )}
                      <ChevronRight
                        className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                          isExpanded ? 'rotate-90 text-zinc-600 dark:text-zinc-300' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {/* Vertical Tree Guide Rail + Child Items */}
                  {isExpanded && (
                    <div className="ml-[21px] mr-2 mb-2 mt-0.5 pl-3 border-l border-zinc-200 dark:border-white/[0.1] space-y-0.5">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = activeTab === item.id;
                        const badge = getItemBadge(item.id);
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              navigateTab(item.id);
                              setMobileMenu(false);
                            }}
                            className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition cursor-pointer ${
                              isActive
                                ? 'bg-blue-50 dark:bg-blue-500/[0.14] text-blue-700 dark:text-blue-300 font-semibold border border-blue-200/80 dark:border-blue-500/25'
                                : 'text-zinc-600 dark:text-zinc-400 font-medium hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-white/[0.05] border border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ItemIcon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive
                                    ? 'text-blue-600 dark:text-blue-400'
                                    : 'text-zinc-400 dark:text-zinc-500'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {badge && (
                              <span
                                className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-semibold tabular-nums shrink-0 ${badge.tone}`}
                              >
                                {badge.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Bottom Profile Card */}
        <div className="p-2.5 border-t border-zinc-200/80 dark:border-white/[0.06] shrink-0">
          {collapsed ? (
            <button
              onClick={() => setProfileOpen(true)}
              title={`${user.full_name} · Profil Ayarları`}
              className="w-full h-9 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.12] text-zinc-900 dark:text-white text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              {userInitials}
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.07]">
              <button
                onClick={() => setProfileOpen(true)}
                title="Profil & Şifre Ayarları"
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition cursor-pointer flex-1"
              >
                <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-white/[0.12] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
                    {user.full_name}
                  </div>
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                    <span className="truncate">{isAdmin ? 'Yönetici' : 'Personel'}</span>
                  </div>
                </div>
              </button>
              <button
                onClick={handleLogout}
                title="Çıkış Yap"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] dark:bg-[#080A0F] flex">
      {/* Desktop Left Accordion Tree Sidebar (Collapsible to sleek Icon Rail!) */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen bg-white dark:bg-[#0D1017] border-r border-zinc-200/90 dark:border-white/[0.07] transition-[width] duration-200 no-print ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-white dark:bg-[#0D1017] border-r border-zinc-200 dark:border-white/[0.08] relative">
            <button
              onClick={() => setMobileMenu(false)}
              className="absolute top-3.5 right-3 p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] z-10"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebar(true)}
          </div>
          <div className="flex-1 bg-zinc-950/60" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal Workspace Header */}
        <header className="h-14 bg-white/90 dark:bg-[#0B0D13]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-white/[0.07] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
              aria-label="Menü"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-zinc-500 min-w-0">
              <span className="hidden sm:inline text-zinc-400">{activePillar.label}</span>
              <span className="hidden sm:inline text-zinc-600">/</span>
              <span className="font-semibold text-zinc-950 dark:text-white text-sm truncate">
                {activeItemLabel}
              </span>
            </div>

            {/* Sleek Branch Switcher Pill in Header */}
            <div className="relative hidden md:block" ref={branchRef}>
              <button
                type="button"
                onClick={() => setBranchMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200/90 dark:border-white/[0.09] bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-100">
                  {selectedBranch === 'all' ? `Tüm Şubeler (${orgBranches.length})` : selectedBranch}
                </span>
                <ChevronsUpDown className="w-3 h-3 text-zinc-400 shrink-0" />
              </button>

              {branchMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-56 z-50 rounded-xl bg-white dark:bg-[#141722] border border-zinc-200 dark:border-white/[0.1] shadow-2xl p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBranch('all');
                      setBranchMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                      selectedBranch === 'all'
                        ? 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-semibold'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span>Tüm Şubeler ({orgBranches.length})</span>
                    {selectedBranch === 'all' && <Check className="w-3.5 h-3.5 text-blue-500" />}
                  </button>
                  <div className="my-1 border-t border-zinc-100 dark:border-white/[0.06]" />
                  {orgBranches.map((branchName) => (
                    <button
                      key={branchName}
                      type="button"
                      onClick={() => {
                        setSelectedBranch(branchName);
                        setBranchMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                        selectedBranch === branchName
                          ? 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-semibold'
                          : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="truncate">{branchName}</span>
                      {selectedBranch === branchName && (
                        <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      )}
                    </button>
                  ))}
                  {isAdmin && (
                    <>
                      <div className="my-1 border-t border-zinc-100 dark:border-white/[0.06]" />
                      <button
                        type="button"
                        onClick={() => {
                          setBranchMenuOpen(false);
                          navigateTab('settings');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition cursor-pointer"
                      >
                        + Şubeleri Yönet
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-zinc-50 dark:bg-white/[0.04] hover:border-blue-500/40 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden sm:inline">QR Tara</span>
            </button>

            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-zinc-50 dark:bg-white/[0.04] text-xs text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/20 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Hızlı ara...</span>
              <kbd className="text-[10px] font-mono text-zinc-400">Ctrl K</kbd>
            </button>

            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Bildirimler"
                className="relative p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0B0D13]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#12151E] rounded-2xl shadow-2xl border border-zinc-200 dark:border-white/10 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/[0.07] flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-950 dark:text-white">
                      Sistem Uyarıları
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300">
                      {notifications.length} aktif
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/[0.06]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-zinc-400">
                        Bekleyen uyarı bulunmuyor.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false);
                            if (n.targetTab === 'assets') setDetailAssetId(n.targetId);
                            else navigateTab(n.targetTab);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-zinc-50 dark:hover:bg-white/[0.04] transition cursor-pointer"
                        >
                          <div
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              n.type === 'danger' ? 'text-rose-500' : 'text-amber-500'
                            }`}
                          >
                            {n.category}
                          </div>
                          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">{n.detail}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Tema Değiştir"
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
                title="Hesap Menüsü"
              >
                <span className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-white/[0.14] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {userInitials}
                </span>
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 rounded-xl bg-white dark:bg-[#141722] border border-zinc-200 dark:border-white/[0.1] shadow-2xl p-1.5 z-50">
                  <div className="px-2.5 py-2 border-b border-zinc-100 dark:border-white/[0.07]">
                    <div className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                      {user.full_name}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{user.email}</div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        setProfileOpen(true);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                    >
                      <UserCog className="w-3.5 h-3.5 text-zinc-400" />
                      Profil & Şifre Ayarları
                    </button>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigatePath('/');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-zinc-400" />
                      Ana Sayfaya Dön
                    </button>
                  </div>
                  <div className="pt-1 border-t border-zinc-100 dark:border-white/[0.07]">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Çıkış Yap
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium">
              {error}
            </div>
          )}

          {!isAdmin && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs flex items-center justify-between gap-2">
              <span>
                <strong>Personel Yetkisi:</strong> Tüm varlıkları ve QR etiketlerini
                inceleyebilir, talep ve arıza kaydı açabilirsiniz. Ekleme/silme işlemleri Yönetici
                yetkisi gerektirir.
              </span>
            </div>
          )}

          <div key={activeTab} className="animate-page-in">
            {activeTab === 'dashboard' && (
              <Dashboard
                data={dashboard}
                selectedBranch={selectedBranch}
                employeeCount={employees.length}
                isAdmin={isAdmin}
                onNavigate={navigateTab}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'assets' && (
              <AssetsPage
                assets={assets}
                employees={employees}
                selectedBranch={selectedBranch}
                isAdmin={isAdmin}
                settings={settings}
                suppliers={suppliers}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'assignments' && (
              <AssignmentsPage
                assignments={assignments}
                assets={assets}
                employees={employees}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryPage
                items={inventory}
                selectedBranch={selectedBranch}
                isAdmin={isAdmin}
                settings={settings}
                suppliers={suppliers}
                onRefresh={refreshAll}
              />
            )}
            {activeTab === 'maintenance' && (
              <MaintenancePage
                records={maintenance}
                assets={assets}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'employees' && (
              <EmployeesPage
                employees={employees}
                assets={assets}
                selectedBranch={selectedBranch}
                isAdmin={isAdmin}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'audits' && (
              <AuditsPage
                isAdmin={isAdmin}
                settings={settings}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'shipments' && (
              <ShipmentsPage
                shipments={shipments}
                assets={assets}
                isAdmin={isAdmin}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'requests' && (
              <RequestsPage
                requests={requests}
                assets={assets}
                user={user}
                isAdmin={isAdmin}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {activeTab === 'licenses' && (
              <LicensesPage licenses={licenses} isAdmin={isAdmin} onRefresh={refreshAll} />
            )}
            {activeTab === 'suppliers' && (
              <SuppliersPage suppliers={suppliers} isAdmin={isAdmin} onRefresh={refreshAll} />
            )}
            {activeTab === 'reports' && <ReportsPage onOpenAsset={setDetailAssetId} />}
            {activeTab === 'logs' && <LogsPage logs={logs} />}
            {activeTab === 'users' && isAdmin && <UsersPage currentUser={user} />}
            {activeTab === 'settings' && isAdmin && (
              <SettingsPage
                settings={settings}
                onSaved={(s) => {
                  setSettings(s);
                  loadPublicConfig();
                }}
                onRestored={async () => {
                  setSelectedBranch('all');
                  await refreshAll();
                  loadPublicConfig();
                }}
              />
            )}
          </div>
        </main>
      </div>

      {/* Overlays */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={navigateTab}
        onOpenAsset={setDetailAssetId}
      />

      <QrScannerModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        onFoundAsset={setDetailAssetId}
      />

      <ProfileModal
        open={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onUserUpdated={setUser}
      />

      <AssetDetailDrawer
        assetId={detailAssetId}
        settings={settings}
        isAdmin={isAdmin}
        onClose={() => setDetailAssetId(null)}
        onUpdated={refreshAll}
      />
    </div>
  );
}
