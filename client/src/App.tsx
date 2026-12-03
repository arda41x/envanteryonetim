import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Boxes,
  Building2,
  Calculator,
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
  Store,
  Sun,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { api, getAuthToken, setAuthToken } from './api';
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
  SoftwareLicense,
  Supplier
} from './types';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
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
import { LogsPage } from './pages/LogsPage';
import { SettingsPage } from './pages/SettingsPage';
import { CommandPalette } from './components/CommandPalette';
import { AssetDetailDrawer } from './components/AssetDetailDrawer';
import { QrScannerModal } from './components/QrScannerModal';
import { useToast } from './components/Toast';

const NAV_GROUPS = [
  {
    title: 'Genel',
    items: [
      { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
      { id: 'assets', label: 'Demirbaşlar', icon: Package },
      { id: 'assignments', label: 'Zimmetler', icon: ClipboardCheck },
      { id: 'inventory', label: 'Sarf & Stok', icon: Boxes },
      { id: 'licenses', label: 'Yazılım Lisansları', icon: KeyRound }
    ]
  },
  {
    title: 'Operasyon & Finans',
    items: [
      { id: 'audits', label: 'Fiziksel Sayım', icon: ClipboardList },
      { id: 'requests', label: 'Talepler & Onay', icon: Inbox },
      { id: 'maintenance', label: 'Bakım & Servis', icon: Wrench },
      { id: 'suppliers', label: 'Tedarikçiler', icon: Store },
      { id: 'employees', label: 'Personel', icon: Users },
      { id: 'reports', label: 'Amortisman & Rapor', icon: Calculator }
    ]
  },
  {
    title: 'Sistem',
    items: [
      { id: 'logs', label: 'Denetim Kaydı', icon: History },
      { id: 'settings', label: 'Kurum Ayarları', icon: Settings }
    ]
  }
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

export default function App() {
  const { notify } = useToast();
  const [surface, setSurface] = useState<'landing' | 'auth' | 'app'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<AuthUser | null>(null);

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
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
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Restore saved session silently if token exists
  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setAuthToken(null));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (surface !== 'app') return;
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
  }, [surface]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [notifOpen]);

  const refreshAll = useCallback(async () => {
    setError('');
    try {
      const [set, dash, ast, asg, inv, mnt, emp, reqs, lics, sups, lg, notifs] = await Promise.all([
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
      setLogs(lg);
      setNotifications(notifs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sunucuya bağlanılamadı.');
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (surface === 'app') {
      refreshAll();
    }
  }, [surface, refreshAll]);

  async function enterLiveDemo() {
    if (user) {
      setSurface('app');
      return;
    }
    try {
      const res = await api.login({ email: 'arda@kuzeytek.com.tr', password: 'Varlik2026!' });
      setAuthToken(res.token);
      setUser(res.user);
      setSurface('app');
      notify('success', 'Canlı kurumsal panel açıldı', `${res.user.full_name} · Yönetici (Admin)`);
    } catch {
      setSurface('auth');
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setAuthToken(null);
    setUser(null);
    setSurface('landing');
    notify('info', 'Oturum kapatıldı', 'Ana sayfaya yönlendirildiniz.');
  }

  if (surface === 'landing') {
    return (
      <LandingPage
        onGoAuth={(mode) => {
          setAuthMode(mode);
          setSurface('auth');
        }}
        onEnterDemo={enterLiveDemo}
      />
    );
  }

  if (surface === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onBack={() => setSurface('landing')}
        onSuccess={(u) => {
          setUser(u);
          setSurface('app');
        }}
      />
    );
  }

  const isAdmin = !user || user.role === 'admin';
  const lowStockCount = dashboard?.inventoryStats.lowStockCount ?? 0;
  const activeMaintCount = dashboard?.totals.maintenanceCount ?? 0;
  const pendingReqCount = requests.filter((r) => r.status === 'pending').length;
  const currentTitle = ALL_NAV.find((n) => n.id === activeTab)?.label ?? 'Genel Bakış';

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 h-14 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
        <button
          onClick={() => setSurface('landing')}
          title="Web Sitesine Dön"
          className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left group"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0">
            VP
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-zinc-950 dark:text-white leading-none group-hover:text-blue-400 transition">
              VarlıkPro
            </div>
            <div className="text-[10px] text-zinc-400 truncate mt-0.5">
              {user?.company_name || settings?.company_name || 'Kuzey Teknoloji A.Ş.'}
            </div>
          </div>
        </button>
      </div>

      {/* Branch Switcher */}
      <div className="px-3.5 pt-3.5 pb-1">
        <div className="relative">
          <Building2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            aria-label="Şube Filtresi"
            className="w-full pl-8 pr-3 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all" className="bg-zinc-900 text-white">
              Tüm Şubeler (3)
            </option>
            <option value="İstanbul Merkez" className="bg-zinc-900 text-white">
              İstanbul Merkez
            </option>
            <option value="Ankara Şube" className="bg-zinc-900 text-white">
              Ankara Şube
            </option>
            <option value="İzmir Depo" className="bg-zinc-900 text-white">
              İzmir Depo
            </option>
          </select>
        </div>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 px-3 py-3 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items
                .filter((i) => (i.id === 'settings' ? isAdmin : true))
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-zinc-950 text-white dark:bg-blue-600 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05] hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        {item.label}
                      </span>
                      {item.id === 'inventory' && lowStockCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          }`}
                        >
                          {lowStockCount}
                        </span>
                      )}
                      {item.id === 'maintenance' && activeMaintCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          }`}
                        >
                          {activeMaintCount}
                        </span>
                      )}
                      {item.id === 'requests' && pendingReqCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                          }`}
                        >
                          {pendingReqCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile Footer */}
      <div className="p-3 border-t border-zinc-200/80 dark:border-white/[0.07] space-y-2">
        <button
          onClick={() => setSurface('landing')}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          Tanıtım Web Sitesini Gör
        </button>

        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {(user?.full_name || 'AK')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {user?.full_name || 'Arda Kaya'}
              </div>
              <div className="text-[10px] text-blue-500 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {isAdmin ? 'Yönetici (Admin)' : 'Personel'}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Çıkış Yap"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#050507] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 bg-white dark:bg-[#0A0B0F] border-r border-zinc-200/90 dark:border-white/[0.07] shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-[#0A0B0F] border-r border-zinc-200 dark:border-white/[0.08] relative">
            <button
              onClick={() => setMobileMenu(false)}
              className="absolute top-3.5 right-3 p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
          <div className="flex-1 bg-zinc-950/60" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white/85 dark:bg-[#0A0B0F]/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-white/[0.07] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-500 truncate">
              <span className="hidden sm:inline">VarlıkPro</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-bold text-zinc-950 dark:text-white text-sm">
                {currentTitle}
              </span>
              {selectedBranch !== 'all' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                  {selectedBranch}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* QR Camera Scan Button */}
            <button
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] hover:border-blue-500/50 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden sm:inline">QR Tara</span>
            </button>

            {/* Command Palette Trigger */}
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] text-xs text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/20 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Hızlı ara...</span>
              <kbd className="ml-2 px-1.5 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-400">
                Ctrl K
              </kbd>
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Bildirimler"
                className="relative p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0A0B0F]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#0D0E12] rounded-2xl shadow-2xl border border-zinc-200 dark:border-white/10 overflow-hidden z-50">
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
                            else setActiveTab(n.targetTab);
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

            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Tema Değiştir"
              className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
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
                inceleyebilir, arıza/bakım kaydı açabilirsiniz. Ekleme/silme işlemleri Yönetici
                yetkisi gerektirir.
              </span>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <Dashboard
              data={dashboard}
              selectedBranch={selectedBranch}
              onNavigate={setActiveTab}
              onOpenAsset={setDetailAssetId}
            />
          )}
          {activeTab === 'assets' && (
            <AssetsPage
              assets={assets}
              selectedBranch={selectedBranch}
              isAdmin={isAdmin}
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
              selectedBranch={selectedBranch}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'audits' && (
            <AuditsPage isAdmin={isAdmin} onOpenAsset={setDetailAssetId} />
          )}
          {activeTab === 'requests' && (
            <RequestsPage
              requests={requests}
              user={user}
              isAdmin={isAdmin}
              onRefresh={refreshAll}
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
          {activeTab === 'settings' && isAdmin && (
            <SettingsPage
              settings={settings}
              onSaved={(s) => setSettings(s)}
              onRestored={refreshAll}
            />
          )}
        </main>
      </div>

      {/* Overlays */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={setActiveTab}
        onOpenAsset={setDetailAssetId}
      />

      <QrScannerModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        onFoundAsset={setDetailAssetId}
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
