const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'envanter.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    department TEXT NOT NULL,
    title TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    serial_number TEXT UNIQUE NOT NULL,
    purchase_date TEXT NOT NULL,
    purchase_price REAL NOT NULL DEFAULT 0,
    warranty_end TEXT DEFAULT '',
    location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    assigned_employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    assigned_date TEXT NOT NULL,
    returned_date TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    condition_on_assign TEXT DEFAULT 'Sorunsuz / Çalışır Durumda',
    condition_on_return TEXT,
    notes TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    min_quantity INTEGER NOT NULL DEFAULT 5,
    unit TEXT NOT NULL DEFAULT 'Adet',
    unit_price REAL NOT NULL DEFAULT 0,
    location TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    issue TEXT NOT NULL,
    vendor TEXT NOT NULL,
    cost REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'in_progress',
    opened_date TEXT NOT NULL,
    completed_date TEXT,
    notes TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action_type TEXT NOT NULL,
    entity_name TEXT NOT NULL,
    description TEXT NOT NULL,
    actor TEXT DEFAULT 'Yönetici',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
`);

function logActivity(actionType, entityName, description, actor = 'Yönetici') {
  const stmt = db.prepare(
    'INSERT INTO activity_logs (action_type, entity_name, description, actor) VALUES (?, ?, ?, ?)'
  );
  stmt.run(actionType, entityName, description, actor);
}

function seedIfEmpty() {
  const empCount = db.prepare('SELECT COUNT(*) as count FROM employees').get().count;
  if (empCount > 0) return;

  const insertEmp = db.prepare(
    'INSERT INTO employees (full_name, department, title, email, phone) VALUES (?, ?, ?, ?, ?)'
  );
  const employees = [
    ['Ahmet Yılmaz', 'Yazılım Geliştirme', 'Kıdemli Yazılım Mühendisi', 'ahmet.yilmaz@sirket.com', '0532 101 20 30'],
    ['Zeynep Kaya', 'İnsan Kaynakları', 'İK Uzmanı', 'zeynep.kaya@sirket.com', '0533 202 30 40'],
    ['Mehmet Demir', 'Finans & Muhasebe', 'Mali İşler Müdürü', 'mehmet.demir@sirket.com', '0534 303 40 50'],
    ['Elif Şahin', 'Tasarım & Ürün', 'UI/UX Tasarımcı', 'elif.sahin@sirket.com', '0535 404 50 60'],
    ['Can Öztürk', 'Bilgi İşlem (IT)', 'Sistem Yöneticisi', 'can.ozturk@sirket.com', '0536 505 60 70'],
    ['Selin Arslan', 'Operasyon', 'Operasyon Sorumlusu', 'selin.arslan@sirket.com', '0537 606 70 80']
  ];
  employees.forEach((e) => insertEmp.run(...e));

  const insertAsset = db.prepare(`
    INSERT INTO assets (
      code, name, category, brand, model, serial_number,
      purchase_date, purchase_price, warranty_end, location,
      status, assigned_employee_id, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const assets = [
    ['DMB-2026-001', 'MacBook Pro 14" M3 Pro', 'Bilgisayar & IT', 'Apple', 'MRX33TU/A', 'C02YM4K9MD6R', '2025-02-14', 89500, '2027-02-14', 'Merkez Ofis - 3. Kat', 'assigned', 1, '18GB RAM, 512GB SSD, Türkçe Q Klavye'],
    ['DMB-2026-002', 'Dell UltraSharp 27" 4K Monitör', 'Bilgisayar & IT', 'Dell', 'U2723QE', 'DL-U27-884120', '2025-02-14', 24900, '2028-02-14', 'Merkez Ofis - 3. Kat', 'assigned', 1, 'USB-C Hub dahili'],
    ['DMB-2026-003', 'ThinkPad X1 Carbon Gen 11', 'Bilgisayar & IT', 'Lenovo', '21HM002FTX', 'PF4L9X21', '2024-11-05', 68000, '2026-11-05', 'Merkez Ofis - 2. Kat', 'assigned', 2, 'Windows 11 Pro lisanslı'],
    ['DMB-2026-004', 'MacBook Air 15" M3', 'Bilgisayar & IT', 'Apple', 'MRYU3TU/A', 'C02ZN1L7Q82P', '2025-05-20', 62400, '2027-05-20', 'Merkez Ofis - 3. Kat', 'assigned', 4, 'Tasarım yazılımları kurulu'],
    ['DMB-2026-005', 'iPhone 15 Pro 256GB (Şirket Hattı)', 'Mobil Cihaz', 'Apple', 'A3102', 'F2L99281K0P4', '2025-01-10', 74500, '2027-01-10', 'Merkez Ofis - 2. Kat', 'assigned', 3, 'Şirket GSM hattı ile teslim edildi'],
    ['DMB-2026-006', 'HP LaserJet Pro MFP 4103fdw', 'Elektronik', 'HP', '2Z629A', 'VNC3M44109', '2024-08-18', 21800, '2026-08-18', 'Ortak Alan - 2. Kat', 'available', null, 'Ortak ağ yazıcısı, duplex tarama'],
    ['DMB-2026-007', 'Ergonomik Fileli Yönetici Koltuğu', 'Ofis Mobilyası', 'Nurus', 'Me Too Pro', 'NRS-MT-90412', '2024-06-12', 18500, '2029-06-12', 'Merkez Ofis - 2. Kat', 'assigned', 3, 'Bel destekli, siyah kumaş'],
    ['DMB-2026-008', 'Epson EB-FH52 Full HD Projeksiyon', 'Elektronik', 'Epson', 'V11H978040', 'EPS-9921044', '2024-04-22', 36200, '2026-04-22', 'Büyük Toplantı Odası', 'maintenance', null, 'Lamba ömrü uyarısı ve fan sesi nedeniyle serviste'],
    ['DMB-2026-009', 'Dell Latitude 5540 Dizüstü', 'Bilgisayar & IT', 'Dell', 'LAT-5540-i7', 'DL5540-77123', '2025-09-01', 49500, '2028-09-01', 'Ana IT Deposu', 'available', null, 'Yeni personel için hazır yedek cihaz'],
    ['DMB-2026-010', 'LG 34" UltraWide Kavisli Monitör', 'Bilgisayar & IT', 'LG', '34WN750-B', 'LG34-550912', '2025-03-15', 19750, '2027-03-15', 'Merkez Ofis - 3. Kat', 'assigned', 4, 'Tasarım masasında kurulu'],
    ['DMB-2026-011', 'Renault Clio 1.0 TCe (34 ENM 412)', 'Araç & Ekipman', 'Renault', 'Clio Equilibre', 'VF1RJA00869421', '2024-03-10', 1120000, '2027-03-10', 'Şirket Otoparkı - B1', 'assigned', 6, 'Saha operasyonları için şirket aracı'],
    ['DMB-2026-012', 'APC Smart-UPS 1500VA Güç Kaynağı', 'Elektronik', 'APC', 'SMT1500I', 'AS241800921', '2024-09-10', 28400, '2026-09-10', 'Sistem Odası', 'available', null, 'Sunucu kabini yedek güç kaynağı']
  ];
  assets.forEach((a) => insertAsset.run(...a));

  const insertAssignment = db.prepare(`
    INSERT INTO assignments (asset_id, employee_id, assigned_date, returned_date, status, condition_on_assign, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const assignments = [
    [1, 1, '2025-02-15', null, 'active', 'Sıfır / Kutulu', 'Şarj adaptörü ve taşıma çantası ile teslim edildi'],
    [2, 1, '2025-02-15', null, 'active', 'Sıfır / Kutulu', 'USB-C ve DisplayPort kabloları dahil'],
    [3, 2, '2024-11-06', null, 'active', 'Sorunsuz / Çalışır Durumda', 'İK süreçleri için tahsis edildi'],
    [4, 4, '2025-05-22', null, 'active', 'Sıfır / Kutulu', 'Figma & Adobe CC kurulu teslim'],
    [5, 3, '2025-01-12', null, 'active', 'Sıfır / Kutulu', 'Kılıf ve şarj başlığı dahil'],
    [7, 3, '2024-06-15', null, 'active', 'Sorunsuz', 'Yönetici odasına kuruldu'],
    [10, 4, '2025-03-16', null, 'active', 'Sıfır / Kutulu', 'Tasarım masası kurulumu'],
    [11, 6, '2024-03-12', null, 'active', 'Sıfır / Hasarsız', 'Ruhsat, yedek anahtar ve HGS etiketi ile teslim edildi']
  ];
  assignments.forEach((z) => insertAssignment.run(...z));

  const insertInv = db.prepare(`
    INSERT INTO inventory_items (sku, name, category, quantity, min_quantity, unit, unit_price, location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const invItems = [
    ['SRF-001', 'A4 Fotokopi Kağıdı (80 gr, 500 Yaprak)', 'Kırtasiye', 42, 15, 'Paket', 165, 'Ana Depo - Raf A1'],
    ['SRF-002', 'HP 151A Siyah Orijinal Toner Kartuşu', 'Yazıcı & Toner', 2, 4, 'Adet', 3850, 'IT Dolabı - Raf B2'],
    ['SRF-003', 'Logitech M185 Kablosuz Mouse', 'IT Aksesuar', 14, 5, 'Adet', 540, 'IT Dolabı - Raf B1'],
    ['SRF-004', 'CAT6 Ethernet Patch Kablosu (3 Metre)', 'Kablo & Bağlantı', 28, 10, 'Adet', 120, 'IT Dolabı - Raf C1'],
    ['SRF-005', 'USB-C to HDMI 4K Dönüştürücü Adaptör', 'IT Aksesuar', 3, 5, 'Adet', 790, 'IT Dolabı - Raf B1'],
    ['SRF-006', 'Beyaz Tahta Kalemi Seti (4 Renk)', 'Kırtasiye', 19, 8, 'Kutu', 145, 'Ana Depo - Raf A2'],
    ['SRF-007', 'Ekran & Klavye Temizleme Kiti (250 ml)', 'Temizlik & Ofis', 4, 6, 'Adet', 210, 'Ana Depo - Raf D1'],
    ['SRF-008', 'Demirbaş Barkod Etiketi (Termal Rulo - 1000 Adet)', 'Kırtasiye', 7, 3, 'Rulo', 420, 'IT Dolabı - Raf C2']
  ];
  invItems.forEach((i) => insertInv.run(...i));

  const insertMaint = db.prepare(`
    INSERT INTO maintenance_records (asset_id, issue, vendor, cost, status, opened_date, completed_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertMaint.run(
    8,
    'Projeksiyon lambası 3500 saati geçti, fan gürültülü çalışıyor',
    'Epson Yetkili Teknik Servis',
    4850,
    'in_progress',
    '2026-11-28',
    null,
    'Yedek lamba siparişi verildi, tahmini teslim 5 iş günü'
  );
  insertMaint.run(
    11,
    '30.000 km periyodik araç bakımı ve kış lastiği değişimi',
    'Renault Mais Yetkili Servis',
    12400,
    'completed',
    '2026-10-14',
    '2026-10-16',
    'Yağ, filtreler ve 4 adet kış lastiği yenilendi'
  );

  logActivity('asset_create', 'DMB-2026-001', 'MacBook Pro 14" M3 Pro demirbaş olarak kaydedildi');
  logActivity('assign', 'DMB-2026-001', 'MacBook Pro 14" M3 Pro -> Ahmet Yılmaz adına zimmetlendi');
  logActivity('stock_out', 'HP 151A Toner', '2 adet toner 2. Kat yazıcısı için çıkış yapıldı (Kritik stok!)');
  logActivity('maintenance_open', 'DMB-2026-008', 'Epson Projeksiyon fan ve lamba arızası için servise gönderildi');
  logActivity('maintenance_done', 'DMB-2026-011', 'Renault Clio 30.000 km bakımı tamamlandı');
}

seedIfEmpty();

module.exports = { db, logActivity };
