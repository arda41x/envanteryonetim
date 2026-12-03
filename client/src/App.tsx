import { useCallback, useEffect, useState } from 'react';
import {
  Boxes,
  ClipboardCheck,
  History,
  LayoutDashboard,
  Menu,
  Package,
  RefreshCw,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { api } from './api';
import type {
  ActivityLog,
  Asset,
  Assignment,
  DashboardData,
  Employee,
  InventoryItem,
  MaintenanceRecord
} from './types';
import { Dashboard } from './pages/Dashboard';
import { AssetsPage } from './pages/AssetsPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { InventoryPage } from './pages/InventoryPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { EmployeesPage } from './pages/EmployeesPage';
import { LogsPage } from './pages/LogsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Özet Paneli', icon: LayoutDashboard },
  { id: 'assets', label: 'Demirbaşlar', icon: Package },
  { id: 'assignments', label: 'Zimmet Yönetimi', icon: ClipboardCheck },
  { id: 'inventory', label: 'Envanter & Stok', icon: Boxes },
  { id: 'maintenance', label: 'Bakım & Arıza', icon: Wrench },
  { id: 'employees', label: 'Personel', icon: Users },
  { id: 'logs', label: 'Hareket Geçmişi', icon: History }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, ast, asg, inv, mnt, emp, lg] = await Promise.all([
        api.getDashboard(),
        api.getAssets(),
        api.getAssignments(),
        api.getInventory(),
        api.getMaintenance(),
        api.getEmployees(),
        api.getLogs()
      ]);
      setDashboard(dash);
      setAssets(ast);
      setAssignments(asg);
      setInventory(inv);
      setMaintenance(mnt);
      setEmployees(emp);
      setLogs(lg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const lowStockCount = dashboard?.inventoryStats.lowStockCount ?? 0;
  const activeMaintCount = dashboard?.totals.maintenanceCount ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-slate-900 text-slate-100 shrink-0 no-print">
        <div className="px-6 py-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center font-extrabold text-white shadow-sm">
              EY
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white">EnvanterYönetim</div>
              <div className="text-[11px] text-slate-400">Demirbaş & Stok Sistemi</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'inventory' && lowStockCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                    {lowStockCount}
                  </span>
                )}
                {item.id === 'maintenance' && activeMaintCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                    {activeMaintCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300">
          <div className="font-semibold text-white">SQLite Canlı Veritabanı</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Yaptığın tüm ekleme, zimmet ve stok değişiklikleri kalıcı olarak kaydedilir.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-slate-900 text-white flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="font-bold">EnvanterYönetim</span>
              <button onClick={() => setMobileMenu(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      activeTab === item.id ? 'bg-indigo-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Kurumsal Demirbaş, Zimmet ve Stok Kontrol Merkezi
              </p>
            </div>
          </div>

          <button
            onClick={refreshAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <Dashboard data={dashboard} onNavigate={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'assets' && <AssetsPage assets={assets} onRefresh={refreshAll} />}
          {activeTab === 'assignments' && (
            <AssignmentsPage
              assignments={assignments}
              assets={assets}
              employees={employees}
              onRefresh={refreshAll}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryPage items={inventory} onRefresh={refreshAll} />
          )}
          {activeTab === 'maintenance' && (
            <MaintenancePage records={maintenance} assets={assets} onRefresh={refreshAll} />
          )}
          {activeTab === 'employees' && (
            <EmployeesPage employees={employees} onRefresh={refreshAll} />
          )}
          {activeTab === 'logs' && <LogsPage logs={logs} />}
        </main>
      </div>
    </div>
  );
}
