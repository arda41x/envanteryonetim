import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Boxes,
  Building2,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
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
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Truck,
  UserCog,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { api, getAuthToken, getOrgLists, setAuthToken } from './api';
import { AccentPicker } from './components/AccentPicker';
import { getAuthCopy, useLang } from './i18n';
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
import { ModuleDetailPage } from './pages/ModuleDetailPage';
import { PublicAssetPage } from './pages/PublicAssetPage';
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
import { CalendarPage } from './pages/CalendarPage';
import { LogsPage } from './pages/LogsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { CommandPalette } from './components/CommandPalette';
import { AssetDetailDrawer } from './components/AssetDetailDrawer';
import { QrScannerModal } from './components/QrScannerModal';
import { ProfileModal } from './components/ProfileModal';
import { SmartAssistantModal } from './components/SmartAssistantModal';
import { OnboardingTourModal } from './components/OnboardingTourModal';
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
  calendar: '/panel/takvim',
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
  | { surface: 'module'; slug: string }
  | { surface: 'public_asset'; code: string }
  | { surface: 'auth'; mode: 'login' | 'register' | 'forgot' }
  | { surface: 'app'; tab: string }
  | { surface: '404'; path: string };

function parseLocation(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { surface: 'landing' };
  if (clean.startsWith('/moduller/')) {
    return { surface: 'module', slug: clean.slice('/moduller/'.length) };
  }
  if (clean.startsWith('/varlik/')) {
    return { surface: 'public_asset', code: decodeURIComponent(clean.slice('/varlik/'.length)) };
  }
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
      { id: 'inventory', label: 'Sarf & Stok', icon: Boxes, adminOnly: true },
      { id: 'licenses', label: 'Yazılım Lisansları', icon: KeyRound, adminOnly: true }
    ]
  },
  {
    id: 'operations',
    label: 'Operasyon',
    icon: Truck,
    items: [
      { id: 'audits', label: 'Fiziksel Sayım', icon: ClipboardList },
      { id: 'shipments', label: 'Dağıtım & Kargo', icon: Truck, adminOnly: true },
      { id: 'requests', label: 'Talepler & Onay', icon: Inbox },
      { id: 'maintenance', label: 'Bakım & Servis', icon: Wrench },
      { id: 'calendar', label: 'Operasyon Takvimi', icon: Calendar }
    ]
  },
  {
    id: 'organization',
    label: 'Organizasyon',
    icon: Users,
    items: [
      { id: 'employees', label: 'Personel', icon: Users, adminOnly: true },
      { id: 'suppliers', label: 'Tedarikçiler', icon: Store, adminOnly: true },
      { id: 'reports', label: 'Amortisman & Rapor', icon: Calculator, adminOnly: true }
    ]
  },
  {
    id: 'system',
    label: 'Yönetim',
    icon: Settings,
    items: [
      { id: 'logs', label: 'Denetim Kaydı', icon: History, adminOnly: true },
      { id: 'users', label: 'Kullanıcılar', icon: UserCog, adminOnly: true },
      { id: 'settings', label: 'Ayarlar', icon: Settings, adminOnly: true }
    ]
  }
];

export default function App() {
  const { notify } = useToast();
  const { lang } = useLang();
  const panelNav = getAuthCopy(lang).navGroups;

  const TAB_I18N: Partial<Record<string, Partial<Record<string, string>>>> = {
    en: {
      dashboard: 'Overview',
      assets: 'Fixed Assets',
      assignments: 'Custody',
      inventory: 'Stock & Supplies',
      licenses: 'Licenses',
      audits: 'Physical Audit',
      shipments: 'Shipments',
      requests: 'Requests',
      maintenance: 'Maintenance',
      calendar: 'Calendar',
      employees: 'Employees',
      suppliers: 'Suppliers',
      reports: 'Depreciation',
      logs: 'Audit Logs',
      users: 'Users',
      settings: 'Settings',
    },
    de: {
      dashboard: 'Übersicht',
      assets: 'Anlagen',
      assignments: 'Übergaben',
      inventory: 'Lager',
      licenses: 'Lizenzen',
      audits: 'Inventur',
      shipments: 'Sendungen',
      requests: 'Anfragen',
      maintenance: 'Wartung',
      calendar: 'Kalender',
      employees: 'Mitarbeiter',
      suppliers: 'Lieferanten',
      reports: 'Abschreibung',
      logs: 'Protokolle',
      users: 'Benutzer',
      settings: 'Einstellungen',
    },
    ar: {
      dashboard: 'نظرة عامة',
      assets: 'الأصول الثابتة',
      assignments: 'العُهد',
      inventory: 'المخزون',
      licenses: 'التراخيص',
      audits: 'الجرد الفعلي',
      shipments: 'الشحنات',
      requests: 'الطلبات',
      maintenance: 'الصيانة',
      calendar: 'التقويم',
      employees: 'الموظفون',
      suppliers: 'الموردون',
      reports: 'الإهلاك',
      logs: 'سجل التدقيق',
      users: 'المستخدمون',
      settings: 'الإعدادات',
    },
  };

  function tabLabel(id: string, fallback: string) {
    if (lang === 'tr' || lang === 'az') return fallback;
    return TAB_I18N[lang]?.[id] || TAB_I18N.en?.[id] || fallback;
  }
  const [route, setRoute] = useState<RouteState>(() => parseLocation(window.location.pathname));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [viewAsStaff, setViewAsStaff] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('vp_view_mode') === 'staff';
    } catch {
      return false;
    }
  });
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

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vp_theme') !== 'light';
    } catch {
      return true;
    }
  });
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const onSidebarKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onSidebarKey);
    return () => window.removeEventListener('keydown', onSidebarKey);
  }, []);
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
    try {
      localStorage.setItem('vp_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const onThemeSync = (e: Event) => {
      const next = Boolean((e as CustomEvent<boolean>).detail);
      setDarkMode(next);
    };
    window.addEventListener('vp-theme-change', onThemeSync);
    return () => window.removeEventListener('vp-theme-change', onThemeSync);
  }, []);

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

  // Guard /panel/* routes when not logged in after session check,
  // and redirect already-logged-in users away from /giris / /kayit back to /panel
  useEffect(() => {
    if (!authChecked) return;
    if (route.surface === 'app' && !user) {
      navigatePath('/giris', true);
    } else if (route.surface === 'auth' && user) {
      navigatePath('/panel', true);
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
    const canReadAdminData = user?.role === 'admin';
    try {
      const [set, dash, ast, asg, inv, mnt, emp, reqs, lics, sups, ships, lg, notifs] =
        await Promise.all([
          api.getSettings(),
          api.getDashboard(selectedBranch),
          api.getAssets(),
          api.getAssignments(),
          canReadAdminData ? api.getInventory() : Promise.resolve([]),
          api.getMaintenance(),
          api.getEmployees(),
          api.getRequests(),
          canReadAdminData ? api.getLicenses() : Promise.resolve([]),
          canReadAdminData ? api.getSuppliers() : Promise.resolve([]),
          canReadAdminData ? api.getShipments() : Promise.resolve([]),
          canReadAdminData ? api.getLogs() : Promise.resolve([]),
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
  }, [selectedBranch, user?.role]);

  useEffect(() => {
    if (route.surface === 'app' && user) {
      refreshAll();
    }
  }, [route.surface, user, refreshAll]);

  useEffect(() => {
    if (route.surface !== 'app' || !user) return;
    try {
      const key = `vp_tour_v2_${user.email}`;
      if (localStorage.getItem(key) !== '1') {
        const t = setTimeout(() => setTourOpen(true), 280);
        return () => clearTimeout(t);
      }
    } catch {
      // ignore
    }
  }, [route.surface, user]);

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
        loggedInUser={user}
        onGoPanel={() => navigatePath('/panel')}
        onGoAuth={(mode) => navigatePath(mode === 'register' ? '/kayit' : '/giris')}
        onEnterDemo={enterLiveDemo}
        onOpenModule={(slug) => {
          navigatePath(`/moduller/${slug}`);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  if (route.surface === 'module') {
    return (
      <ModuleDetailPage
        slug={route.slug}
        demoEnabled={publicConfig.demoEnabled}
        onSelectModule={(slug) => {
          navigatePath(`/moduller/${slug}`);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoHome={() => {
          navigatePath('/');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoAuth={(mode) => navigatePath(mode === 'register' ? '/kayit' : '/giris')}
        onEnterDemo={enterLiveDemo}
      />
    );
  }

  if (route.surface === 'public_asset') {
    return (
      <PublicAssetPage
        code={route.code}
        demoEnabled={publicConfig.demoEnabled}
        onGoHome={() => {
          navigatePath('/');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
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
          setViewAsStaff(u.role === 'admin' && sessionStorage.getItem('vp_view_mode') === 'staff');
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
  const isRealAdmin = user.role === 'admin';
  const isAdmin = isRealAdmin && !viewAsStaff;
  const lowStockCount = dashboard?.inventoryStats.lowStockCount ?? 0;
  const activeMaintCount = dashboard?.totals.maintenanceCount ?? 0;
  const pendingReqCount = requests.filter((r) => r.status === 'pending').length;
  const orgBranches = getOrgLists(settings).branches;

  const visiblePillars = NAV_PILLARS.map((p) => ({
    ...p,
    items: p.items.filter((i) => (i.adminOnly ? isAdmin : true))
  })).filter((p) => p.items.length > 0);

  const isRestrictedTab = !isAdmin && NAV_PILLARS.some((p) => p.items.some((i) => i.id === activeTab && i.adminOnly));
  const effectiveTab = isRestrictedTab ? 'dashboard' : activeTab;

  const activePillar =
    visiblePillars.find((p) => p.items.some((i) => i.id === activeTab)) ?? visiblePillars[0];

  const treeGroups = visiblePillars;

  function getItemBadge(itemId: string): { count: number; tone: string } | null {
    if (itemId === 'inventory' && lowStockCount > 0) {
      return { count: lowStockCount, tone: 'bg-rose-500/15 text-rose-500 dark:text-rose-400' };
    }
    if (itemId === 'maintenance' && activeMaintCount > 0) {
      return { count: activeMaintCount, tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
    }
    if (itemId === 'requests' && pendingReqCount > 0) {
      return { count: pendingReqCount, tone: 'bg-blue-500/15 text-[#059669] dark:text-[#34D399]' };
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

  const renderMobileDrawer = () => (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
      <div className="h-14 border-b border-slate-800 px-4 flex items-center justify-between shrink-0">
        <button
          onClick={() => {
            navigatePath('/');
            setMobileMenu(false);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-white text-zinc-950 border border-zinc-200 font-display font-extrabold text-sm flex items-center justify-center shadow-xs">
            V
          </span>
          <div>
            <div className="font-display font-bold text-sm text-white leading-none">varlıkpro</div>
            <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[150px]">
              {user.company_name || settings?.company_name || 'VarlıkPro Kurumsal A.Ş.'}
            </div>
          </div>
        </button>
      </div>

      {/* Mobile Drawer Quick Tools: Branch Switcher, Tour, Search */}
      <div className="px-3 pt-3 pb-2 border-b border-slate-800 space-y-2">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          aria-label="Şube Seçimi"
          className="w-full px-2.5 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-xs font-medium text-white outline-none"
        >
          <option value="all">Tüm Şubeler ({orgBranches.length})</option>
          {orgBranches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMobileMenu(false);
              setCmdOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800/70 border border-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Hızlı Ara
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenu(false);
              setTourOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800/70 border border-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#34D399]" />
            Kılavuz
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {visiblePillars.map((pillar) => (
          <div key={pillar.id} className="space-y-1">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {pillar.id === 'overview'
                ? panelNav.overview
                : pillar.id === 'inventory_hub'
                  ? panelNav.inventory
                  : pillar.id === 'operations'
                    ? panelNav.operations
                    : pillar.id === 'organization'
                      ? panelNav.organization
                      : panelNav.system}
            </div>
            {pillar.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badge = getItemBadge(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigateTab(item.id);
                    setMobileMenu(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition cursor-pointer ${
                    isActive
                      ? 'bg-[#059669] text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tabLabel(item.id, item.label)}</span>
                  </span>
                  {badge && (
                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${badge.tone}`}>
                      {badge.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F9] dark:bg-[#0F1419] flex">
      {/* Left Glassy Sidebar v20 (Collapsible with Ctrl+B) */}
      <aside
        className={`hidden lg:flex shrink-0 sticky top-3 h-[calc(100vh-1.5rem)] my-3 ml-3 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-[#0A0E12]/75 border border-zinc-200/80 dark:border-white/15 shadow-2xl flex-col justify-between py-3 no-print z-40 transition-all duration-300 relative overflow-hidden ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {/* Top Specular Glass Sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-white/30 to-transparent" />

        <div className={`flex flex-col w-full min-h-0 flex-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
          {/* macOS Traffic Dots + Collapse Toggle */}
          <div className="flex items-center justify-between gap-2 mb-2 px-1">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              title={sidebarCollapsed ? 'Menüyü Genişlet (Ctrl+B)' : 'Menüyü Daralt (Ctrl+B)'}
              className="ml-auto p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/10 transition cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Top Brand */}
          <div className={`flex items-center gap-2 shrink-0 mb-2 h-10 ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
            <button
              type="button"
              data-tour="home-logo"
              onClick={() => navigatePath('/')}
              title="Ana Sayfaya Dön"
              className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 group"
            >
              <span className="w-9 h-9 rounded-lg bg-white hover:bg-zinc-100 text-zinc-950 border border-zinc-200 font-display font-extrabold text-sm flex items-center justify-center shadow-xs shrink-0 transition">
                V
              </span>
              {!sidebarCollapsed && (
                <div className="min-w-0 whitespace-nowrap">
                  <div className="font-display font-bold text-sm text-zinc-950 dark:text-white leading-none group-hover:text-[#059669] dark:group-hover:text-[#34D399] transition">
                    varlıkpro
                  </div>
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 truncate max-w-[130px]">
                    {user.company_name || settings?.company_name || 'Kurumsal Portal'}
                  </div>
                </div>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                data-tour="home-logo"
                onClick={() => navigatePath('/')}
                title="Ana Sayfaya Dön"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-[#059669] dark:hover:text-[#34D399] hover:bg-zinc-100 dark:hover:bg-white/[0.06] shrink-0 cursor-pointer transition"
              >
                <Globe className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col justify-evenly gap-1 py-0.5 pr-0.5">
            {visiblePillars.map((pillar, pIdx) => (
              <div key={pillar.id} className="w-full flex flex-col gap-0.5">
                {pIdx > 0 && <div className="w-full border-t border-zinc-200/70 dark:border-white/10 my-1" />}
                {!sidebarCollapsed && (
                  <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 select-none text-left px-2.5 whitespace-nowrap">
                    {pillar.id === 'overview'
                      ? panelNav.overview
                      : pillar.id === 'inventory_hub'
                        ? panelNav.inventory
                        : pillar.id === 'operations'
                          ? panelNav.operations
                          : pillar.id === 'organization'
                            ? panelNav.organization
                            : panelNav.system}
                  </span>
                )}
                {pillar.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const badge = getItemBadge(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-tour={`nav-${item.id}`}
                      title={tabLabel(item.id, item.label)}
                      onClick={() => navigateTab(item.id)}
                      className={`group relative w-full h-9 rounded-xl flex items-center border transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        sidebarCollapsed ? 'justify-center px-0' : 'justify-between px-2.5 gap-2.5'
                      } ${
                        isActive
                          ? 'bg-[#ECFDF5] dark:bg-[#059669]/25 text-[#059669] dark:text-[#34D399] border-emerald-200 dark:border-[#059669]/40 font-semibold shadow-xs'
                          : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] hover:scale-[1.03]'
                      }`}
                    >
                      {isActive && (
                        <span
                          className="pointer-events-none absolute inset-x-3 top-0 h-[2px] rounded-full"
                          style={{ backgroundColor: 'var(--vp-accent)' }}
                        />
                      )}
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
                        {!sidebarCollapsed && (
                          <span className="text-xs truncate">{tabLabel(item.id, item.label)}</span>
                        )}
                      </span>
                      {!sidebarCollapsed && badge && (
                        <span className={`inline-flex px-1.5 py-0.2 rounded text-[10px] font-mono shrink-0 ${badge.tone}`}>
                          {badge.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className={`shrink-0 pt-2.5 border-t border-zinc-200/70 dark:border-white/10 flex items-center gap-2 ${sidebarCollapsed ? 'px-2 justify-center' : 'px-3 justify-between'}`}>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <span className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-white/10 group-hover:bg-zinc-200 dark:group-hover:bg-white/20 text-zinc-700 dark:text-zinc-200 text-xs font-bold flex items-center justify-center shrink-0 transition">
              {userInitials}
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0 whitespace-nowrap">
                <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate max-w-[125px] group-hover:text-[#059669] dark:group-hover:text-[#34D399] transition">
                  {user.full_name}
                </div>
                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                  {isAdmin ? 'Yönetici' : 'Personel'}
                </div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title="Çıkış Yap"
            aria-label="Çıkış Yap"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#0F1419] border-r border-white/10 relative">
            <button
              onClick={() => setMobileMenu(false)}
              className="absolute top-3.5 right-3 p-1.5 rounded-lg text-zinc-400 hover:bg-white/10 z-10"
            >
              <X className="w-4 h-4" />
            </button>
            {renderMobileDrawer()}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TIER 1: Unified Kolekto Top Bar (Light + Dark) */}
        <header className="bg-white/95 dark:bg-[#0F1419] text-zinc-900 dark:text-white border-b border-zinc-200 dark:border-white/10 sticky top-0 z-30 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setMobileMenu(true)}
                className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Menü"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 min-w-0">
                {activePillar.items.length > 1 && (
                  <>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                      {activePillar.label}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-600 hidden sm:inline">/</span>
                  </>
                )}
                <span className="font-display font-bold text-sm sm:text-base text-zinc-950 dark:text-white truncate">
                  {tabLabel(activeTab, activePillar.items.find((i) => i.id === activeTab)?.label || activePillar.label)}
                </span>
                <span className="hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#059669] dark:text-emerald-300 font-semibold shrink-0">
                  Canlı
                </span>
              </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Sleek Branch Switcher Pill */}
            <div className="relative hidden md:block" ref={branchRef} data-tour="branch-switcher">
              <button
                type="button"
                onClick={() => setBranchMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 hover:bg-zinc-100 dark:hover:bg-slate-800 text-zinc-700 dark:text-slate-200 whitespace-nowrap transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-zinc-500 dark:text-slate-400 shrink-0" />
                <span className="text-xs font-medium">
                  {selectedBranch === 'all' ? `Tüm Şubeler (${orgBranches.length})` : selectedBranch}
                </span>
                <ChevronsUpDown className="w-3 h-3 text-zinc-400 dark:text-slate-400 shrink-0" />
              </button>

              {branchMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 z-50 rounded-xl bg-white dark:bg-[#141722] text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-white/[0.1] shadow-2xl p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBranch('all');
                      setBranchMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                      selectedBranch === 'all'
                        ? 'bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold'
                        : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span>Tüm Şubeler ({orgBranches.length})</span>
                    {selectedBranch === 'all' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />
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
                          ? 'bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="truncate">{branchName}</span>
                      {selectedBranch === branchName && (
                        <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      )}
                    </button>
                  ))}
                  {isAdmin && (
                    <>
                      <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />
                      <button
                        type="button"
                        onClick={() => {
                          setBranchMenuOpen(false);
                          navigateTab('settings');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#059669] dark:text-[#34D399] hover:bg-blue-50 dark:hover:bg-blue-500/10 transition cursor-pointer"
                      >
                        + Şubeleri Yönet
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" data-tour="topbar-tools">
              {isRealAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !viewAsStaff;
                    setViewAsStaff(next);
                    try {
                      if (next) sessionStorage.setItem('vp_view_mode', 'staff');
                      else sessionStorage.removeItem('vp_view_mode');
                    } catch {
                      // ignore
                    }
                    if (next) {
                      navigateTab('dashboard');
                      notify('info', 'Personel Görünümü Aktif', 'Şu an personelin görebildiği ekranları önizliyorsunuz.');
                    } else {
                      notify('success', 'Yönetici Modu Aktif', 'Tüm modül ve yetkilere geri dönüldü.');
                    }
                  }}
                  title={viewAsStaff ? 'Yönetici Moduna Dön' : 'Personel Gözüyle Gör'}
                  className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    viewAsStaff
                      ? 'border-blue-500/40 bg-blue-500/15 text-blue-500 dark:text-blue-300 hover:bg-blue-500/25'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 hover:border-blue-500/50 text-zinc-700 dark:text-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">{viewAsStaff ? 'Yönetici Moduna Dön' : 'Personel Görünümü'}</span>
                </button>
              )}
              <button
                onClick={() => setTourOpen(true)}
              title="Panel Kullanım Kılavuzu"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 hover:border-[#059669]/60 text-xs font-medium text-zinc-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
              <span className="hidden xl:inline">Kılavuz</span>
            </button>

            <button
              onClick={() => setAssistantOpen(true)}
              title="Akıllı Envanter Asistanı"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-[#059669]/40 bg-[#ECFDF5] dark:bg-[#059669]/15 hover:bg-[#D1FAE5] dark:hover:bg-[#059669]/25 text-xs font-semibold text-[#059669] dark:text-[#34D399] whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Asistan</span>
            </button>

            <button
              onClick={() => setQrOpen(true)}
              title="QR Kod Tara"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 hover:border-[#059669]/60 text-xs font-medium text-zinc-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
              <span className="hidden xl:inline">QR Tara</span>
            </button>

            <button
              onClick={() => setCmdOpen(true)}
              title="Hızlı Ara (Ctrl K)"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 text-xs text-zinc-600 dark:text-slate-300 hover:border-zinc-300 dark:hover:border-slate-500 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <kbd className="text-[10px] font-mono text-zinc-400 dark:text-slate-400">Ctrl K</kbd>
            </button>
            </div>

            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Bildirimler"
                className="relative p-2 rounded-lg text-zinc-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0F172A]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-96 bg-white dark:bg-[#12151E] text-slate-900 dark:text-zinc-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[0.07] flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-950 dark:text-white">
                      Sistem Uyarıları
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300">
                      {notifications.length} aktif
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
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
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition cursor-pointer"
                        >
                          <div
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              n.type === 'danger' ? 'text-rose-500' : 'text-amber-500'
                            }`}
                          >
                            {n.category}
                          </div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 mt-0.5">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{n.detail}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <AccentPicker compact />

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800/80 hover:bg-zinc-100 dark:hover:bg-slate-800 transition cursor-pointer"
                title="Hesap Menüsü"
              >
                <span className="w-6 h-6 rounded-md bg-[#059669] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {userInitials}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 rounded-xl bg-white dark:bg-[#141722] text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-white/[0.1] shadow-2xl p-1.5 z-50">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-white/[0.07]">
                    <div className="text-xs font-semibold text-slate-950 dark:text-white truncate">
                      {user.full_name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        setProfileOpen(true);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                    >
                      <UserCog className="w-3.5 h-3.5 text-slate-400" />
                      Profil & Şifre Ayarları
                    </button>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigatePath('/');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-slate-400" />
                      Ana Sayfaya Dön
                    </button>
                  </div>
                  <div className="pt-1 border-t border-slate-100 dark:border-white/[0.07]">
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
        </div>
      </header>

      {/* Mobile-only Horizontal Sub-Navigation (Desktop uses Always-Open Left Sidebar) */}
      {activePillar.items.length > 1 && (
        <div className="lg:hidden bg-white dark:bg-[#131820] border-b border-slate-200/90 dark:border-white/[0.07] no-print">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {activePillar.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badge = getItemBadge(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`relative px-3.5 py-3 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition cursor-pointer ${
                    isActive
                      ? 'border-[#059669] text-[#059669] dark:text-[#34D399]'
                      : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {badge && (
                    <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${badge.tone}`}>
                      {badge.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Full-Width Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-3 sm:p-6 pb-24 lg:pb-6 max-w-[1440px] w-full mx-auto">
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium">
              {error}
            </div>
          )}

          {!isAdmin && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 dark:text-blue-300 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{isRealAdmin && viewAsStaff ? 'Personel Görünümü (Önizleme):' : 'Personel Yetkisi:'}</strong>{' '}
                Yalnızca zimmet, demirbaş görüntüleme, fiziksel sayım, talep ve arıza ekranlarına erişebilirsiniz.
                Finansal raporlar ve yönetim ayarları gizlenmiştir.
              </span>
              {isRealAdmin && viewAsStaff && (
                <button
                  type="button"
                  onClick={() => {
                    setViewAsStaff(false);
                    try {
                      sessionStorage.removeItem('vp_view_mode');
                    } catch {
                      // ignore
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] transition cursor-pointer shrink-0"
                >
                  Yönetici Moduna Dön
                </button>
              )}
            </div>
          )}

          <div key={effectiveTab} className="animate-page-in">
            {effectiveTab === 'dashboard' && (
              <Dashboard
                data={dashboard}
                selectedBranch={selectedBranch}
                employeeCount={employees.length}
                assets={assets}
                assignments={assignments}
                requests={requests}
                shipments={shipments}
                licenses={licenses}
                isAdmin={isAdmin}
                onNavigate={navigateTab}
                onOpenAsset={setDetailAssetId}
                onOpenQr={() => setQrOpen(true)}
                onOpenCmd={() => setCmdOpen(true)}
              />
            )}
            {effectiveTab === 'assets' && (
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
            {effectiveTab === 'assignments' && (
              <AssignmentsPage
                assignments={assignments}
                assets={assets}
                employees={employees}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {effectiveTab === 'inventory' && isAdmin && (
              <InventoryPage
                items={inventory}
                selectedBranch={selectedBranch}
                isAdmin={isAdmin}
                settings={settings}
                suppliers={suppliers}
                onRefresh={refreshAll}
              />
            )}
            {effectiveTab === 'maintenance' && (
              <MaintenancePage
                records={maintenance}
                assets={assets}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {effectiveTab === 'calendar' && (
              <CalendarPage
                assets={assets}
                licenses={licenses}
                maintenance={maintenance}
                assignments={assignments}
                selectedBranch={selectedBranch}
                onOpenAsset={setDetailAssetId}
                onNavigate={navigateTab}
              />
            )}
            {effectiveTab === 'employees' && isAdmin && (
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
            {effectiveTab === 'audits' && (
              <AuditsPage
                isAdmin={isAdmin}
                settings={settings}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {effectiveTab === 'shipments' && isAdmin && (
              <ShipmentsPage
                shipments={shipments}
                assets={assets}
                isAdmin={isAdmin}
                settings={settings}
                onRefresh={refreshAll}
                onOpenAsset={setDetailAssetId}
              />
            )}
            {effectiveTab === 'requests' && (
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
            {effectiveTab === 'licenses' && isAdmin && (
              <LicensesPage licenses={licenses} isAdmin={isAdmin} onRefresh={refreshAll} />
            )}
            {effectiveTab === 'suppliers' && isAdmin && (
              <SuppliersPage suppliers={suppliers} isAdmin={isAdmin} onRefresh={refreshAll} />
            )}
            {effectiveTab === 'reports' && isAdmin && <ReportsPage onOpenAsset={setDetailAssetId} />}
            {effectiveTab === 'logs' && isAdmin && <LogsPage logs={logs} />}
            {effectiveTab === 'users' && isAdmin && <UsersPage currentUser={user} />}
            {effectiveTab === 'settings' && isAdmin && (
              <SettingsPage
                settings={settings}
                isAdmin={isAdmin}
                darkMode={darkMode}
                currentPlan={user.plan}
                onPlanUpdated={(updatedUser) => setUser(updatedUser)}
                onToggleTheme={() => setDarkMode((d) => !d)}
                onOpenProfile={() => setProfileOpen(true)}
                onLogout={handleLogout}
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
        <footer className="border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0F1419] text-zinc-500 dark:text-zinc-300 px-4 sm:px-6 py-3 text-[11px] no-print">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              varlıkpro · {assets.length} Demirbaş · {employees.length} Personel · {shipments.filter((s) => s.status === 'in_transit').length} Yoldaki Kargo
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigatePath('/')}
                className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium cursor-pointer"
              >
                Ana Sayfa
              </button>
              <button
                type="button"
                onClick={() => navigatePath('/moduller/envanter-yonetimi')}
                className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium cursor-pointer"
              >
                Modül Rehberi
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigateTab('settings')}
                  className="text-[#059669] dark:text-[#34D399] hover:underline font-semibold cursor-pointer"
                >
                  Sistem Ayarları & JSON Yedek
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 dark:bg-[#0A0E12]/95 backdrop-blur-md border-t border-zinc-200 dark:border-white/10 px-1 py-1.5 flex items-center justify-around no-print">
        {([
          { id: 'dashboard', label: 'Özet', icon: LayoutDashboard },
          { id: 'assets', label: 'Demirbaş', icon: Package },
          { id: 'assignments', label: 'Zimmet', icon: ClipboardCheck },
        ] as const).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold text-[#059669] dark:text-[#34D399] cursor-pointer"
        >
          <QrCode className="w-5 h-5" />
          <span>QR Tara</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenu(true)}
          className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span>Menü</span>
        </button>
      </nav>

      {/* Overlays */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={navigateTab}
        onOpenAsset={setDetailAssetId}
      />

      <SmartAssistantModal
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        assets={assets}
        inventory={inventory}
        maintenance={maintenance}
        licenses={licenses}
        onOpenAsset={setDetailAssetId}
        onNavigate={navigateTab}
      />

      <OnboardingTourModal
        open={tourOpen}
        isAdmin={isAdmin}
        onClose={(dontShowAgain) => {
          setTourOpen(false);
          if (dontShowAgain && user) {
            try {
              localStorage.setItem(`vp_tour_v2_${user.email}`, '1');
            } catch {
              // ignore
            }
          }
        }}
        onNavigate={navigateTab}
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
