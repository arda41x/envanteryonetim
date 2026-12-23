const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createClient } = require('@libsql/client');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'envanter_v3.db');
const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
const tursoToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
const isCloudDb = Boolean(tursoUrl);

const client = isCloudDb
  ? createClient({ url: tursoUrl, authToken: tursoToken || undefined })
  : createClient({ url: `file:${dbPath.replace(/\\/g, '/')}` });

function normalizeArgs(args) {
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  return args;
}

const db = {
  isCloud: isCloudDb,
  client,
  async exec(sql) {
    await client.executeMultiple(sql);
  },
  prepare(sql) {
    return {
      async get(...args) {
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return res.rows[0];
      },
      async all(...args) {
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return res.rows;
      },
      async run(...args) {
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return {
          changes: res.rowsAffected,
          lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : 0
        };
      }
    };
  }
};

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, original] = String(stored || '').split(':');
  if (!salt || !original) return false;
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(original, 'hex'));
}

async function initSchema() {
  await db.exec('PRAGMA foreign_keys = ON;');
  await db.exec(`
  CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    plan TEXT NOT NULL DEFAULT 'pro',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    approval_status TEXT NOT NULL DEFAULT 'approved',
    company_name TEXT NOT NULL DEFAULT 'VarlıkPro Kurumsal A.Ş.',
    title TEXT DEFAULT 'Varlık Yöneticisi',
    plan TEXT NOT NULL DEFAULT 'pro',
    phone TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id TEXT UNIQUE NOT NULL,
    purpose TEXT NOT NULL,
    email TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    last_sent_at INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS contact_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    company TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_no TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    department TEXT NOT NULL,
    branch TEXT NOT NULL DEFAULT 'İstanbul Merkez',
    title TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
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
    image_url TEXT DEFAULT '/products/laptop.jpg',
    purchase_date TEXT NOT NULL,
    purchase_price REAL NOT NULL DEFAULT 0,
    useful_life_years INTEGER NOT NULL DEFAULT 4,
    warranty_end TEXT DEFAULT '',
    supplier TEXT DEFAULT '',
    invoice_no TEXT DEFAULT '',
    branch TEXT NOT NULL DEFAULT 'İstanbul Merkez',
    location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    assigned_employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
    document_url TEXT DEFAULT '',
    document_name TEXT DEFAULT '',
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
    supplier TEXT DEFAULT '',
    branch TEXT NOT NULL DEFAULT 'İstanbul Merkez',
    location TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    amount INTEGER NOT NULL,
    previous_qty INTEGER NOT NULL,
    new_qty INTEGER NOT NULL,
    department TEXT DEFAULT '',
    reason TEXT DEFAULT '',
    actor TEXT DEFAULT 'Arda Kaya',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    issue TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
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
    asset_id INTEGER,
    description TEXT NOT NULL,
    actor TEXT DEFAULT 'Arda Kaya',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL DEFAULT 'IT & Donanım',
    contact_name TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    tax_no TEXT DEFAULT '',
    city TEXT DEFAULT 'İstanbul',
    website TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS software_licenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    vendor TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Verimlilik',
    seats_total INTEGER NOT NULL DEFAULT 10,
    seats_used INTEGER NOT NULL DEFAULT 0,
    annual_cost REAL NOT NULL DEFAULT 0,
    billing_cycle TEXT NOT NULL DEFAULT 'Yıllık',
    renewal_date TEXT NOT NULL,
    license_key TEXT DEFAULT '',
    owner_department TEXT DEFAULT 'Bilgi Teknolojileri',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requester_name TEXT NOT NULL,
    requester_email TEXT DEFAULT '',
    department TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'asset',
    title TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    urgency TEXT NOT NULL DEFAULT 'normal',
    status TEXT NOT NULL DEFAULT 'pending',
    reason TEXT DEFAULT '',
    manager_note TEXT DEFAULT '',
    decided_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    decided_at TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    branch TEXT NOT NULL DEFAULT 'İstanbul Merkez',
    status TEXT NOT NULL DEFAULT 'active',
    started_by TEXT DEFAULT 'Arda Kaya',
    started_at TEXT DEFAULT (datetime('now', 'localtime')),
    completed_at TEXT,
    notes TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS audit_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES audit_sessions(id) ON DELETE CASCADE,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    checked_by TEXT DEFAULT '',
    checked_at TEXT,
    note TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS shipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    carrier TEXT NOT NULL,
    tracking_no TEXT DEFAULT '',
    recipient_name TEXT NOT NULL,
    destination_branch TEXT NOT NULL,
    destination_address TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'in_transit',
    shipped_at TEXT DEFAULT (date('now', 'localtime')),
    delivered_at TEXT,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
`);
}

async function logActivity(actionType, entityName, description, actor = 'Arda Kaya', assetId = null) {
  await db.prepare(
    'INSERT INTO activity_logs (action_type, entity_name, asset_id, description, actor) VALUES (?, ?, ?, ?, ?)'
  ).run(actionType, entityName, assetId, description, actor);
}

function calcDepreciation(asset, maintenanceCost = 0) {
  const price = Number(asset.purchase_price) || 0;
  const lifeYears = Math.max(1, Number(asset.useful_life_years) || 4);
  const purchase = new Date(asset.purchase_date);
  const now = new Date();
  const msInYear = 1000 * 60 * 60 * 24 * 365.25;
  const elapsedYears = isNaN(purchase.getTime())
    ? 0
    : Math.max(0, (now.getTime() - purchase.getTime()) / msInYear);

  const annualDepreciation = price / lifeYears;
  const accumulatedDepreciation = Math.min(price, annualDepreciation * elapsedYears);
  const bookValue = Math.max(0, price - accumulatedDepreciation);
  const depreciationPercent = price > 0 ? Math.min(100, Math.round((accumulatedDepreciation / price) * 100)) : 0;
  const remainingMonths = Math.max(0, Math.round((lifeYears - elapsedYears) * 12));

  let warrantyDaysLeft = null;
  if (asset.warranty_end) {
    const wEnd = new Date(asset.warranty_end);
    if (!isNaN(wEnd.getTime())) {
      warrantyDaysLeft = Math.ceil((wEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    }
  }

  return {
    annualDepreciation: Math.round(annualDepreciation),
    accumulatedDepreciation: Math.round(accumulatedDepreciation),
    bookValue: Math.round(bookValue),
    depreciationPercent,
    remainingMonths,
    warrantyDaysLeft,
    totalMaintenanceCost: Math.round(maintenanceCost),
    totalCostOfOwnership: Math.round(price + maintenanceCost)
  };
}

function defaultImageForCategory(category, name = '') {
  const lower = `${category} ${name}`.toLowerCase();
  if (lower.includes('monitör') || lower.includes('monitor') || lower.includes('ekran')) return '/products/monitor.svg';
  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('mobil') || lower.includes('telefon')) return '/products/mobile.jpg';
  if (lower.includes('koltuk') || lower.includes('mobilya')) return '/products/chair.jpg';
  if (lower.includes('renault') || lower.includes('araç') || lower.includes('clio') || lower.includes('megane')) return '/products/car.svg';
  if (lower.includes('sunucu') || lower.includes('ups') || lower.includes('fortigate') || lower.includes('projeksiyon') || lower.includes('yazıcı') || lower.includes('elektronik')) return '/products/hardware.svg';
  return '/products/laptop.jpg';
}

async function seedIfEmpty() {
  const userCount = (await db.prepare('SELECT COUNT(*) as count FROM users').get()).count;
  if (userCount === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (full_name, email, password_hash, role, company_name, title) VALUES (?, ?, ?, ?, ?, ?)'
    );
    await insertUser.run('Arda Kaya', 'arda@varlikpro.com.tr', hashPassword('Varlik2026!'), 'admin', 'VarlıkPro Kurumsal A.Ş.', 'BT & Varlık Yöneticisi');
    await insertUser.run('Ahmet Yılmaz', 'ahmet@varlikpro.com.tr', hashPassword('Personel2026!'), 'staff', 'VarlıkPro Kurumsal A.Ş.', 'Baş Yazılım Mimarı');
  }

  const empCount = (await db.prepare('SELECT COUNT(*) as count FROM employees').get()).count;
  if (empCount > 0) return;

  const defaultSettings = [
    ['company_name', 'VarlıkPro Kurumsal A.Ş.'],
    ['tax_office', 'Büyük Mükellefler V.D.'],
    ['tax_no', '6080452198'],
    ['address', 'Maslak Mah. Büyükdere Cad. No:245 Sarıyer / İstanbul'],
    ['asset_prefix', 'DMB-2026'],
    ['admin_name', 'Arda Kaya'],
    ['admin_role', 'BT & Varlık Yöneticisi']
  ];
  const insertSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of defaultSettings) await insertSetting.run(k, v);

  const insertEmp = db.prepare(
    'INSERT INTO employees (employee_no, full_name, department, branch, title, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const employees = [
    ['PRS-101', 'Ahmet Yılmaz', 'Yazılım Mühendisliği', 'İstanbul Merkez', 'Baş Yazılım Mimarı', 'ahmet@varlikpro.com.tr', '0532 411 22 01'],
    ['PRS-102', 'Zeynep Karahan', 'İnsan Kaynakları', 'İstanbul Merkez', 'İK İş Ortağı', 'zeynep.karahan@varlikpro.com.tr', '0533 522 33 02'],
    ['PRS-103', 'Mehmet Demirtaş', 'Finans & Muhasebe', 'İstanbul Merkez', 'Mali İşler Direktörü', 'mehmet.demirtas@varlikpro.com.tr', '0532 633 44 03'],
    ['PRS-104', 'Elif Şahin', 'Ürün & Tasarım', 'İstanbul Merkez', 'Kıdemli Ürün Tasarımcısı', 'elif.sahin@varlikpro.com.tr', '0535 744 55 04'],
    ['PRS-105', 'Can Öztürk', 'Bilgi Teknolojileri', 'İstanbul Merkez', 'Altyapı & Güvenlik Uzmanı', 'can.ozturk@varlikpro.com.tr', '0536 855 66 05'],
    ['PRS-106', 'Selin Arslan', 'Saha Operasyonları', 'Ankara Şube', 'Bölge Operasyon Müdürü', 'selin.arslan@varlikpro.com.tr', '0537 966 77 06'],
    ['PRS-107', 'Burak Aydın', 'Yazılım Mühendisliği', 'Ankara Şube', 'Frontend Ekip Lideri', 'burak.aydin@varlikpro.com.tr', '0538 177 88 07'],
    ['PRS-108', 'Derya Koç', 'Satış & Kurumsal İlişkiler', 'İstanbul Merkez', 'Kurumsal Satış Yöneticisi', 'derya.koc@varlikpro.com.tr', '0539 288 99 08'],
    ['PRS-109', 'Emre Çelik', 'Lojistik & Depo', 'İzmir Depo', 'Depo & Envanter Sorumlusu', 'emre.celik@varlikpro.com.tr', '0530 399 10 09'],
    ['PRS-110', 'Nazlı Yıldırım', 'Finans & Muhasebe', 'Ankara Şube', 'Bütçe ve Raporlama Uzmanı', 'nazli.yildirim@varlikpro.com.tr', '0531 410 21 10']
  ];
  for (const e of employees) await insertEmp.run(...e);

  const insertAsset = db.prepare(`
    INSERT INTO assets (
      code, name, category, brand, model, serial_number, image_url,
      purchase_date, purchase_price, useful_life_years, warranty_end,
      supplier, invoice_no, branch, location, status, assigned_employee_id, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const assets = [
    ['DMB-2026-001', 'MacBook Pro 14" M3 Pro (36GB / 1TB)', 'Bilgisayar & IT', 'Apple', 'MRX43TU/A', 'C02YM4K9MD6R', '/products/laptop.jpg', '2025-02-14', 108500, 4, '2027-02-14', 'Troy Kurumsal Bilişim', 'FTR-2025-01842', 'İstanbul Merkez', '3. Kat - Yazılım', 'assigned', 1, 'Türkçe Q klavye, 96W adaptör, AppleCare+ dahil'],
    ['DMB-2026-002', 'Dell UltraSharp 27" 4K USB-C Hub', 'Bilgisayar & IT', 'Dell', 'U2723QE', 'DL-U27-884120', '/products/monitor.svg', '2025-02-14', 26900, 5, '2028-02-14', 'Arena Bilgisayar A.Ş.', 'FTR-2025-01843', 'İstanbul Merkez', '3. Kat - Yazılım', 'assigned', 1, 'Çift ekran kurulumu, DP + USB-C kablo'],
    ['DMB-2026-003', 'ThinkPad X1 Carbon Gen 12 i7', 'Bilgisayar & IT', 'Lenovo', '21KC003FTX', 'PF4L9X21', '/products/laptop.jpg', '2024-12-20', 74500, 4, '2026-12-28', 'İndeks Bilgisayar', 'FTR-2024-09412', 'İstanbul Merkez', '2. Kat - İK', 'assigned', 2, 'Windows 11 Pro OEM, 32GB RAM — garanti yakında bitiyor'],
    ['DMB-2026-004', 'MacBook Pro 16" M3 Max', 'Bilgisayar & IT', 'Apple', 'MRW13TU/A', 'C02ZN1L7Q82P', '/products/laptop.jpg', '2025-06-18', 139000, 4, '2027-06-18', 'Troy Kurumsal Bilişim', 'FTR-2025-04410', 'İstanbul Merkez', '3. Kat - Tasarım', 'assigned', 4, 'Figma / Adobe CC tasarım iş istasyonu'],
    ['DMB-2026-005', 'iPhone 16 Pro 256GB Titanyum', 'Mobil Cihaz', 'Apple', 'MYNH3TU/A', 'F2L99281K0P4', '/products/mobile.jpg', '2025-09-12', 84900, 3, '2027-09-12', 'Teknosa Kurumsal', 'FTR-2025-06820', 'İstanbul Merkez', '2. Kat - Yönetim', 'assigned', 3, 'Kurumsal hat + MDM profili aktif'],
    ['DMB-2026-006', 'HP LaserJet Enterprise MFP M430f', 'Elektronik', 'HP', '3PZ55A', 'VNC3M44109', '/products/hardware.svg', '2024-08-18', 32400, 5, '2027-01-15', 'Penta Teknoloji', 'FTR-2024-06104', 'İstanbul Merkez', '2. Kat - Ortak Alan', 'available', null, 'Departman ağ yazıcısı, kartlı baskı destekli'],
    ['DMB-2026-007', 'Nurus Me Too Pro Yönetici Koltuğu', 'Ofis Mobilyası', 'Nurus', 'MT-PRO-BLK', 'NRS-MT-90412', '/products/chair.jpg', '2024-06-12', 21500, 7, '2029-06-12', 'Nurus Kurumsal', 'FTR-2024-04218', 'İstanbul Merkez', '2. Kat - Finans', 'assigned', 3, 'Senkron mekanizma, 4D kolçak'],
    ['DMB-2026-008', 'Epson EB-FH52 4000 Lümen Projeksiyon', 'Elektronik', 'Epson', 'V11H978040', 'EPS-9921044', '/products/hardware.svg', '2024-04-22', 39800, 5, '2026-12-20', 'Penta Teknoloji', 'FTR-2024-03112', 'İstanbul Merkez', 'Yönetim Toplantı Odası', 'maintenance', null, 'Lamba ömrü uyarısı ve fan sesi nedeniyle yetkili serviste'],
    ['DMB-2026-009', 'Dell Latitude 5550 Core Ultra 7', 'Bilgisayar & IT', 'Dell', 'LAT-5550-U7', 'DL5550-77123', '/products/laptop.jpg', '2026-02-05', 58500, 4, '2029-02-05', 'Arena Bilgisayar A.Ş.', 'FTR-2026-00511', 'İstanbul Merkez', 'IT Ana Depo - Raf 1', 'available', null, 'Yeni işe alım için kurulu yedek cihaz'],
    ['DMB-2026-010', 'LG 38" UltraWide Curved Monitör', 'Bilgisayar & IT', 'LG', '38WR85QC-W', 'LG38-550912', '/products/monitor.svg', '2025-07-15', 44200, 5, '2027-07-15', 'Teknosa Kurumsal', 'FTR-2025-05190', 'İstanbul Merkez', '3. Kat - Tasarım', 'assigned', 4, '90W PD USB-C bağlantılı'],
    ['DMB-2026-011', 'Renault Megane 1.3 TCe (34 KZY 412)', 'Araç & Ekipman', 'Renault', 'Megane Touch EDC', 'VF1RFB00869421', '/products/car.svg', '2024-03-10', 1380000, 5, '2027-03-10', 'Renault Mais Filo', 'FTR-2024-01902', 'Ankara Şube', 'Ankara Şube Otoparkı', 'assigned', 6, 'Saha operasyon aracı, UTTS & HGS aktif'],
    ['DMB-2026-012', 'APC Smart-UPS 3000VA Rackmount', 'Elektronik', 'APC', 'SMT3000RMI2UC', 'AS241800921', '/products/hardware.svg', '2024-09-10', 64500, 6, '2027-09-10', 'İndeks Bilgisayar', 'FTR-2024-07190', 'İstanbul Merkez', 'Sistem Odası - Kabin A', 'available', null, 'Sunucu kabini kesintisiz güç kaynağı'],
    ['DMB-2026-013', 'MacBook Air 15" M3 (24GB / 512GB)', 'Bilgisayar & IT', 'Apple', 'MXD13TU/A', 'C02BK8P1W91A', '/products/laptop.jpg', '2026-01-19', 71900, 4, '2028-01-19', 'Troy Kurumsal Bilişim', 'FTR-2026-00214', 'Ankara Şube', 'Ankara - Yazılım Odası', 'assigned', 7, 'Ankara ekibi geliştirme cihazı'],
    ['DMB-2026-014', 'iPad Pro 13" M4 + Magic Keyboard', 'Mobil Cihaz', 'Apple', 'MVX23TU/A', 'DM9Q2104KL82', '/products/mobile.jpg', '2025-11-04', 69400, 3, '2027-11-04', 'Troy Kurumsal Bilişim', 'FTR-2025-08119', 'İstanbul Merkez', '1. Kat - Satış', 'assigned', 8, 'Müşteri sunumları için tahsisli'],
    ['DMB-2026-015', 'Zebra TC22 Kurumsal El Terminali', 'Araç & Ekipman', 'Zebra', 'TC220K-2B22', 'ZBR-2209814', '/products/mobile.jpg', '2025-08-22', 28900, 4, '2027-08-22', 'Barkod Sistemleri A.Ş.', 'FTR-2025-06233', 'İzmir Depo', 'İzmir - Mal Kabul', 'assigned', 9, '2D karekod okuyuculu depo sayım terminali'],
    ['DMB-2026-016', 'FortiGate 100F Güvenlik Duvarı', 'Bilgisayar & IT', 'Fortinet', 'FG-100F', 'FGT100FTK24091', '/products/hardware.svg', '2025-04-11', 96000, 5, '2028-04-11', 'Arena Bilgisayar A.Ş.', 'FTR-2025-03110', 'İstanbul Merkez', 'Sistem Odası - Kabin A', 'assigned', 5, '3 yıllık FortiGuard UTM lisanslı'],
    ['DMB-2026-017', 'Dell PowerEdge T350 Sunucu', 'Bilgisayar & IT', 'Dell', 'PET350-XEON', 'DL-SRV-44102', '/products/hardware.svg', '2023-09-14', 118000, 5, '2026-09-14', 'Arena Bilgisayar A.Ş.', 'FTR-2023-07401', 'İzmir Depo', 'İzmir - Sunucu Dolabı', 'maintenance', null, 'RAID kontrolcü pil uyarısı — servis bekliyor'],
    ['DMB-2026-018', 'HP EliteBook 840 G7 (Eski Seri)', 'Bilgisayar & IT', 'HP', '840-G7-i5', '5CG04129KL', '/products/laptop.jpg', '2021-05-10', 22500, 4, '2024-05-10', 'Penta Teknoloji', 'FTR-2021-03920', 'İzmir Depo', 'İzmir - Arşiv / Hurda', 'retired', null, 'Ekonomik ömrünü tamamladı, hurda ayrımında']
  ];
  for (const a of assets) await insertAsset.run(...a);

  const insertAssignment = db.prepare(`
    INSERT INTO assignments (asset_id, employee_id, assigned_date, returned_date, status, condition_on_assign, condition_on_return, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const assignments = [
    [1, 1, '2025-02-15', null, 'active', 'Sıfır / Kutulu', null, '96W adaptör, USB-C kablo ve taşıma çantası ile teslim edildi'],
    [2, 1, '2025-02-15', null, 'active', 'Sıfır / Kutulu', null, 'Çift ekran kolu ile masaya kuruldu'],
    [3, 2, '2024-12-22', null, 'active', 'Sıfır / Kutulu', null, 'BitLocker şifrelemesi aktif teslim'],
    [4, 4, '2025-06-20', null, 'active', 'Sıfır / Kutulu', null, 'Tasarım lisansları tanımlı'],
    [5, 3, '2025-09-14', null, 'active', 'Sıfır / Kutulu', null, 'Kurumsal SIM + koruyucu kılıf dahil'],
    [7, 3, '2024-06-15', null, 'active', 'Sorunsuz', null, 'Yönetici odasına kuruldu'],
    [10, 4, '2025-07-16', null, 'active', 'Sıfır / Kutulu', null, 'Tasarım masası ana monitörü'],
    [11, 6, '2024-03-12', null, 'active', 'Sıfır / Hasarsız', null, 'Ruhsat, yedek anahtar, trafik seti ve HGS ile teslim'],
    [13, 7, '2026-01-21', null, 'active', 'Sıfır / Kutulu', null, 'Ankara şubeye kargo ile güvenli teslim'],
    [14, 8, '2025-11-05', null, 'active', 'Sıfır / Kutulu', null, 'Apple Pencil Pro ve klavye kılıf dahil'],
    [15, 9, '2025-08-25', null, 'active', 'Sıfır / Kutulu', null, 'Şarj istasyonu ile mal kabul masasına teslim'],
    [16, 5, '2025-04-12', null, 'active', 'Sıfır / Kutulu', null, 'Sistem odası sorumluluğu kapsamında'],
    [9, 10, '2026-02-10', '2026-10-05', 'returned', 'Sıfır / Kutulu', 'Sorunsuz / Formatlandı', 'Geçici proje görevi tamamlandığı için IT deposuna iade alındı']
  ];
  for (const z of assignments) await insertAssignment.run(...z);

  const insertInv = db.prepare(`
    INSERT INTO inventory_items (sku, name, category, quantity, min_quantity, unit, unit_price, supplier, branch, location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const invItems = [
    ['SRF-001', 'A4 Fotokopi Kağıdı (80 gr, 500 Yaprak)', 'Kırtasiye', 54, 20, 'Paket', 175, 'Ofix Kurumsal', 'İstanbul Merkez', 'Ana Depo - Raf A1'],
    ['SRF-002', 'HP 59A (CF259A) Siyah Orijinal Toner', 'Yazıcı & Toner', 2, 5, 'Adet', 4650, 'Penta Teknoloji', 'İstanbul Merkez', 'IT Dolabı - Raf B2'],
    ['SRF-003', 'Logitech MX Master 3S Kablosuz Mouse', 'IT Aksesuar', 9, 4, 'Adet', 3690, 'Arena Bilgisayar A.Ş.', 'İstanbul Merkez', 'IT Dolabı - Raf B1'],
    ['SRF-004', 'CAT6A S/FTP Patch Kablosu (3 Metre)', 'Kablo & Bağlantı', 38, 15, 'Adet', 145, 'İndeks Bilgisayar', 'İstanbul Merkez', 'Sistem Odası - Raf C1'],
    ['SRF-005', 'Anker 7-in-1 USB-C Hub (4K HDMI + 100W PD)', 'IT Aksesuar', 3, 6, 'Adet', 1850, 'Teknosa Kurumsal', 'İstanbul Merkez', 'IT Dolabı - Raf B1'],
    ['SRF-006', 'Termal Demirbaş Barkod Etiketi (50x25mm, 2000\'li)', 'Kırtasiye', 8, 3, 'Rulo', 590, 'Barkod Sistemleri A.Ş.', 'İzmir Depo', 'İzmir - Raf D2'],
    ['SRF-007', 'Ekran & Optik Yüzey Temizleme Kiti (250 ml)', 'Temizlik & Ofis', 3, 8, 'Adet', 240, 'Ofix Kurumsal', 'İstanbul Merkez', 'Ana Depo - Raf D1'],
    ['SRF-008', 'DisplayPort 1.4 8K Kablo (2 Metre)', 'Kablo & Bağlantı', 14, 6, 'Adet', 380, 'Arena Bilgisayar A.Ş.', 'Ankara Şube', 'Ankara IT Dolabı'],
    ['SRF-009', 'Apple 96W USB-C Yedek Şarj Adaptörü', 'IT Aksesuar', 2, 4, 'Adet', 3250, 'Troy Kurumsal Bilişim', 'İstanbul Merkez', 'IT Dolabı - Raf B3'],
    ['SRF-010', 'Beyaz Tahta Kalemi Seti (4 Renk + Silgi)', 'Kırtasiye', 22, 8, 'Kutu', 195, 'Ofix Kurumsal', 'Ankara Şube', 'Ankara - Kırtasiye Dolabı']
  ];
  for (const i of invItems) await insertInv.run(...i);

  const insertMove = db.prepare(`
    INSERT INTO stock_movements (item_id, type, amount, previous_qty, new_qty, department, reason, actor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  await insertMove.run(2, 'out', 3, 5, 2, 'Finans & Muhasebe', '2. Kat ağ yazıcısı toner değişimi', 'Can Öztürk');
  await insertMove.run(5, 'out', 4, 7, 3, 'Yazılım Mühendisliği', 'Yeni başlayan geliştiricilere adaptör teslimi', 'Can Öztürk');
  await insertMove.run(1, 'in', 40, 14, 54, 'İdari İşler', 'Aylık ofis kırtasiye tedariki (#OFX-8821)', 'Arda Kaya');
  await insertMove.run(9, 'out', 2, 4, 2, 'Ürün & Tasarım', 'Arızalı adaptör değişimi', 'Can Öztürk');

  const insertMaint = db.prepare(`
    INSERT INTO maintenance_records (asset_id, issue, priority, vendor, cost, status, opened_date, completed_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  await insertMaint.run(8, 'Projeksiyon lambası 3600 saati aştı, fan rulman sesi mevcut', 'high', 'Epson Yetkili Teknik Servis', 5400, 'in_progress', '2026-11-26', null, 'Yedek lamba siparişi onaylandı, tahmini teslim 4 iş günü');
  await insertMaint.run(17, 'PERC RAID kontrolcü bataryası zayıf uyarısı veriyor', 'high', 'Dell ProSupport Türkiye', 7850, 'in_progress', '2026-11-30', null, 'Yerinde servis randevusu talep edildi');
  await insertMaint.run(11, '45.000 km periyodik araç bakımı ve 4 adet kış lastiği değişimi', 'normal', 'Renault Mais Yetkili Servis', 18600, 'completed', '2026-10-14', '2026-10-16', 'Yağ, filtreler, balata kontrolü ve lastik değişimi tamamlandı');
  await insertMaint.run(1, 'Klavye tuş temizliği ve termal macun bakımı', 'low', 'Troy Yetkili Servis', 2450, 'completed', '2026-08-03', '2026-08-05', 'Garanti kapsamında hızlı bakım yapıldı');

  await logActivity('asset_create', 'DMB-2026-013', 'MacBook Air 15" M3 Ankara Şube envanterine kaydedildi', 'Arda Kaya', 13);
  await logActivity('assign', 'DMB-2026-013', 'MacBook Air 15" M3 -> Burak Aydın (Ankara Şube) adına zimmetlendi', 'Arda Kaya', 13);
  await logActivity('return', 'DMB-2026-009', 'Dell Latitude 5550 -> Nazlı Yıldırım zimmetinden IT deposuna iade alındı', 'Can Öztürk', 9);
  await logActivity('stock_out', 'SRF-002', 'HP 59A Siyah Toner: 3 adet çıkış yapıldı (Kritik stok: 2)', 'Can Öztürk', null);
  await logActivity('maintenance_open', 'DMB-2026-008', 'Epson EB-FH52 Projeksiyon yüksek öncelikli servise gönderildi', 'Can Öztürk', 8);
  await logActivity('maintenance_open', 'DMB-2026-017', 'Dell PowerEdge T350 RAID pil arızası için Dell ProSupport kaydı açıldı', 'Can Öztürk', 17);
  await logActivity('maintenance_done', 'DMB-2026-011', 'Renault Megane 45.000 km bakımı tamamlandı (₺18.600)', 'Arda Kaya', 11);
}

async function isDemoSeedDisabled() {
  if (process.env.DISABLE_DEMO === 'true') return true;
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'demo_cleared'").get();
  return row?.value === 'true';
}

async function ensureDefaultSettings() {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  await ins.run('company_name', 'VarlıkPro Kurumsal A.Ş.');
  await ins.run('tax_office', 'Büyük Mükellefler V.D.');
  await ins.run('tax_no', '6120849301');
  await ins.run('address', 'Maslak Mah. Büyükdere Cad. No:245, Sarıyer / İstanbul');
  await ins.run('asset_prefix', 'DMB-2026');
  await ins.run('admin_name', 'Sistem Yöneticisi');
  await ins.run('admin_role', 'BT & Varlık Yönetimi Direktörü');
  await ins.run('company_logo_url', '');
  await ins.run('demo_enabled', 'false');
  await ins.run('branches_json', JSON.stringify(['İstanbul Merkez', 'Ankara Şube', 'İzmir Depo']));
  await ins.run(
    'departments_json',
    JSON.stringify([
      'Yazılım Mühendisliği',
      'Ürün & Tasarım',
      'Bilgi Teknolojileri',
      'İnsan Kaynakları',
      'Finans & Muhasebe',
      'Satış & Pazarlama',
      'Operasyon'
    ])
  );
  await ins.run(
    'categories_json',
    JSON.stringify([
      'Bilgisayar & IT',
      'Elektronik',
      'Mobil Cihaz',
      'Ofis Mobilyası',
      'Araç & Ekipman',
      'Diğer'
    ])
  );
  await ins.run(
    'inv_categories_json',
    JSON.stringify([
      'Kırtasiye',
      'Yazıcı & Toner',
      'IT Aksesuar',
      'Kablo & Bağlantı',
      'Temizlik & Ofis'
    ])
  );
}

// Safe schema migration for existing v3/v4/v5 SQLite databases
async function runMigrations() {
  try {
    const cols = (await db.prepare('PRAGMA table_info(assets)').all()).map((c) => c.name);
    if (!cols.includes('document_url')) {
      await db.exec("ALTER TABLE assets ADD COLUMN document_url TEXT DEFAULT ''");
    }
    if (!cols.includes('document_name')) {
      await db.exec("ALTER TABLE assets ADD COLUMN document_name TEXT DEFAULT ''");
    }
    if (!cols.includes('tag_code')) {
      await db.exec("ALTER TABLE assets ADD COLUMN tag_code TEXT DEFAULT ''");
    }
    if (!cols.includes('sim_or_plate')) {
      await db.exec("ALTER TABLE assets ADD COLUMN sim_or_plate TEXT DEFAULT ''");
    }
    const reqCols = (await db.prepare('PRAGMA table_info(requests)').all()).map((c) => c.name);
    if (!reqCols.includes('asset_id')) {
      await db.exec('ALTER TABLE requests ADD COLUMN asset_id INTEGER');
    }
    const contactCols = (await db.prepare('PRAGMA table_info(contact_requests)').all()).map((c) => c.name);
    if (!contactCols.includes('status')) {
      await db.exec("ALTER TABLE contact_requests ADD COLUMN status TEXT NOT NULL DEFAULT 'new'");
    }
    const assignCols = (await db.prepare('PRAGMA table_info(assignments)').all()).map((c) => c.name);
    if (!assignCols.includes('confirmation_status')) {
      await db.exec("ALTER TABLE assignments ADD COLUMN confirmation_status TEXT NOT NULL DEFAULT 'pending'");
      await db.exec('ALTER TABLE assignments ADD COLUMN confirmed_at TEXT');
      await db.exec("ALTER TABLE assignments ADD COLUMN confirmed_by TEXT DEFAULT ''");
      await db.exec("UPDATE assignments SET confirmation_status = 'confirmed', confirmed_at = assigned_date || ' 10:15:00', confirmed_by = 'Personel Onayı' WHERE status = 'returned' OR id <= (SELECT COALESCE(MAX(id), 0) - 2 FROM assignments)");
    }
    if (!assignCols.includes('signature_data')) {
      await db.exec("ALTER TABLE assignments ADD COLUMN signature_data TEXT DEFAULT ''");
    }
    const userCols = (await db.prepare('PRAGMA table_info(users)').all()).map((c) => c.name);
    if (!userCols.includes('plan')) {
      await db.exec("ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'pro'");
    }
    if (!userCols.includes('phone')) {
      await db.exec("ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''");
    }
    if (!userCols.includes('approval_status')) {
      await db.exec("ALTER TABLE users ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'");
    }
    const tenantTables = [
      'users',
      'employees',
      'assets',
      'assignments',
      'inventory_items',
      'maintenance_records',
      'activity_logs',
      'suppliers',
      'software_licenses',
      'requests',
      'audit_sessions',
      'shipments'
    ];
    for (const tbl of tenantTables) {
      const cols = (await db.prepare(`PRAGMA table_info(${tbl})`).all()).map((c) => c.name);
      if (!cols.includes('company_id')) {
        await db.exec(`ALTER TABLE ${tbl} ADD COLUMN company_id TEXT NOT NULL DEFAULT 'default'`);
      }
    }
    const defaultCompany = await db.prepare("SELECT id FROM companies WHERE id = 'default'").get();
    if (!defaultCompany) {
      const cnameRow = await db.prepare("SELECT value FROM settings WHERE key = 'company_name'").get();
      const invRow = await db.prepare("SELECT value FROM settings WHERE key = 'staff_invite_code'").get();
      const planRow = await db.prepare("SELECT value FROM settings WHERE key = 'org_plan'").get();
      const invCode = invRow?.value || `VP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      await db
        .prepare("INSERT OR IGNORE INTO companies (id, name, invite_code, plan) VALUES ('default', ?, ?, ?)")
        .run(cnameRow?.value || 'VarlıkPro Kurumsal A.Ş.', invCode, planRow?.value || 'pro');
    }
    await db.prepare("UPDATE settings SET value = 'VarlıkPro Kurumsal A.Ş.' WHERE key = 'company_name' AND value LIKE '%Kuzey Teknoloji%'").run();
    await db.prepare("UPDATE users SET company_name = 'VarlıkPro Kurumsal A.Ş.' WHERE company_name LIKE '%Kuzey Teknoloji%'").run();
    await db.prepare("UPDATE OR IGNORE users SET email = REPLACE(email, '@kuzeytek.com.tr', '@varlikpro.com.tr') WHERE email LIKE '%@kuzeytek.com.tr'").run();
    await db.prepare("UPDATE OR IGNORE employees SET email = REPLACE(email, '@kuzeytek.com.tr', '@varlikpro.com.tr') WHERE email LIKE '%@kuzeytek.com.tr'").run();
    await db.prepare("UPDATE requests SET requester_email = REPLACE(requester_email, '@kuzeytek.com.tr', '@varlikpro.com.tr') WHERE requester_email LIKE '%@kuzeytek.com.tr'").run();
  } catch {
    // ignore if already migrated
  }
}

async function seedV4Modules() {
  if ((await db.prepare('SELECT COUNT(*) as count FROM suppliers').get()).count === 0) {
    const ins = db.prepare(
      'INSERT INTO suppliers (name, category, contact_name, email, phone, tax_no, city, website, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const vendors = [
      ['Troy Kurumsal Bilişim', 'Apple & Mobil', 'Kerem Başaran', 'kurumsal@troyestore.com', '0212 319 40 10', '8610421902', 'İstanbul', 'troyestore.com', 'Yetkili Apple kurumsal iş ortağı, 24 saat yedek cihaz SLA'],
      ['Arena Bilgisayar A.Ş.', 'IT & Donanım', 'Seda Aksoy', 'b2b@arena.com.tr', '0212 364 64 64', '0730041289', 'İstanbul', 'arena.com.tr', 'Dell, Fortinet ve sunucu altyapı distribütörü'],
      ['İndeks Bilgisayar', 'IT & Donanım', 'Murat Koçak', 'satis@indeks.com.tr', '0212 331 21 21', '4780054192', 'İstanbul', 'index.com.tr', 'Lenovo, APC UPS ve ağ ürünleri ana tedarikçisi'],
      ['Penta Teknoloji', 'Yazıcı & Elektronik', 'Hakan Yıldız', 'kurumsal@penta.com.tr', '0216 528 00 00', '7280119044', 'İstanbul', 'penta.com.tr', 'HP yazıcı, toner ve Epson projeksiyon çözümleri'],
      ['Teknosa Kurumsal', 'Elektronik & Mobil', 'Duygu Erdem', 'kurumsal@teknosa.com', '0216 468 36 36', '8360144393', 'İstanbul', 'teknosa.com', 'Toplu mobil cihaz ve monitör tedariki'],
      ['Nurus Kurumsal', 'Ofis Mobilyası', 'Cemil Karataş', 'proje@nurus.com', '0312 847 52 00', '6320048821', 'Ankara', 'nurus.com', 'Ergonomik çalışma koltukları ve ofis mobilyası (5 yıl garanti)'],
      ['Renault Mais Filo', 'Araç & Filo', 'Okan Demir', 'filo@mais.com.tr', '0212 335 70 00', '6100028491', 'İstanbul', 'renault.com.tr', 'Şirket araçları ve periyodik yetkili servis anlaşması'],
      ['Ofix Kurumsal', 'Sarf & Kırtasiye', 'Gamze Şen', 'destek@ofix.com', '0850 532 63 49', '6350421980', 'İstanbul', 'ofix.com', 'Aylık düzenli ofis kırtasiye ve temizlik sarf tedariki']
    ];
    for (const v of vendors) await ins.run(...v);
  }

  if ((await db.prepare('SELECT COUNT(*) as count FROM software_licenses').get()).count === 0) {
    const ins = db.prepare(
      'INSERT INTO software_licenses (name, vendor, category, seats_total, seats_used, annual_cost, billing_cycle, renewal_date, license_key, owner_department, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const licenses = [
      ['Microsoft 365 Business Premium', 'Microsoft', 'Verimlilik', 30, 26, 216000, 'Yıllık', '2027-04-15', 'M365-ENT-8841-TR', 'Bilgi Teknolojileri', 'Exchange, Teams, Intune MDM ve Office uygulamaları'],
      ['Adobe Creative Cloud Teams', 'Adobe', 'Tasarım', 5, 4, 142500, 'Yıllık', '2027-02-28', 'ADBE-CC-4410-PRO', 'Ürün & Tasarım', 'Photoshop, Illustrator, Premiere Pro, After Effects'],
      ['Figma Organization', 'Figma', 'Tasarım', 6, 6, 98400, 'Yıllık', '2027-01-20', 'FIG-ORG-2026-TR', 'Ürün & Tasarım', 'Tüm koltuklar dolu — yeni tasarımcı için ek lisans gerekebilir'],
      ['JetBrains All Products Pack', 'JetBrains', 'Geliştirme', 10, 8, 128000, 'Yıllık', '2027-06-01', 'JB-ALL-9921-DEV', 'Yazılım Mühendisliği', 'IntelliJ IDEA, WebStorm, DataGrip ve Rider'],
      ['FortiGuard UTM Enterprise', 'Fortinet', 'Güvenlik', 1, 1, 64800, 'Yıllık', '2026-12-30', 'FGT-UTM-100F-26', 'Bilgi Teknolojileri', 'FortiGate 100F IPS/Antivirüs/Web Filter yenilemesi yaklaşıyor'],
      ['Slack Pro Workspace', 'Salesforce', 'Verimlilik', 35, 29, 109200, 'Yıllık', '2027-01-12', 'SLK-PRO-7741-TR', 'Tüm Şirket', 'Kurumsal iç iletişim ve otomasyon entegrasyonları']
    ];
    for (const l of licenses) await ins.run(...l);
  }

  if ((await db.prepare('SELECT COUNT(*) as count FROM requests').get()).count === 0) {
    const ins = db.prepare(
      'INSERT INTO requests (requester_name, requester_email, department, type, title, quantity, urgency, status, reason, manager_note, decided_by, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    await ins.run('Ahmet Yılmaz', 'ahmet@varlikpro.com.tr', 'Yazılım Mühendisliği', 'asset', 'İkinci 27" 4K Monitör Talebi', 1, 'normal', 'pending', 'Yeni mikroservis projesi geliştirme ortamı için ek monitör gerekiyor.', '', '', null);
    await ins.run('Zeynep Karahan', 'zeynep.karahan@varlikpro.com.tr', 'İnsan Kaynakları', 'consumable', 'HP 59A Siyah Toner Acil Tedarik', 3, 'high', 'pending', '2. kat ortak yazıcıda toner %5 seviyesine düştü, işe alım evrakları basılacak.', '', '', null);
    await ins.run('Elif Şahin', 'elif.sahin@varlikpro.com.tr', 'Ürün & Tasarım', 'license', 'Figma Organization Ek Koltuk', 1, 'normal', 'approved', 'Yeni başlayan UI tasarımcısı için Figma lisansı.', 'Onaylandı, BT tarafından koltuk tanımlandı.', 'Arda Kaya', '2026-11-29 14:20:00');
    await ins.run('Burak Aydın', 'burak.aydin@varlikpro.com.tr', 'Yazılım Mühendisliği', 'consumable', 'Anker USB-C Hub (4K HDMI)', 2, 'low', 'rejected', 'Ankara ofis toplantı odası için yedek dönüştürücü.', 'Ankara IT dolabında mevcut yedek DisplayPort kablolar kullanılacak.', 'Arda Kaya', '2026-11-25 10:15:00');
  }

  if ((await db.prepare('SELECT COUNT(*) as count FROM audit_sessions').get()).count === 0) {
    const info = await db.prepare(
      'INSERT INTO audit_sessions (title, branch, status, started_by, notes) VALUES (?, ?, ?, ?, ?)'
    ).run('2026 Q4 İstanbul Merkez Fiziksel Sayımı', 'İstanbul Merkez', 'active', 'Arda Kaya', 'Yıl sonu kapanışı öncesi 1., 2. ve 3. kat QR fiziksel envanter doğrulaması');
    const sessionId = Number(info.lastInsertRowid);
    const istAssets = await db.prepare("SELECT id FROM assets WHERE branch = 'İstanbul Merkez' AND status != 'retired' ORDER BY id ASC").all();
    const insItem = db.prepare(
      'INSERT INTO audit_items (session_id, asset_id, status, checked_by, checked_at, note) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (let idx = 0; idx < istAssets.length; idx++) {
      const a = istAssets[idx];
      if (idx < 8) {
        await insItem.run(sessionId, a.id, 'verified', 'Arda Kaya', '2026-12-02 11:30:00', 'QR etiketi okutuldu, yerinde doğrulandı');
      } else if (idx === 8) {
        await insItem.run(sessionId, a.id, 'missing', 'Can Öztürk', '2026-12-02 15:10:00', 'Belirtilen masada bulunamadı, personel izin dönüşü teyit edilecek');
      } else {
        await insItem.run(sessionId, a.id, 'pending', '', null, '');
      }
    }
  }

  if ((await db.prepare('SELECT COUNT(*) as count FROM shipments').get()).count === 0) {
    const firstAssets = await db.prepare('SELECT id FROM assets ORDER BY id ASC LIMIT 3').all();
    if (firstAssets.length >= 2) {
      const insShip = db.prepare(
        'INSERT INTO shipments (asset_id, carrier, tracking_no, recipient_name, destination_branch, destination_address, status, shipped_at, delivered_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      await insShip.run(
        firstAssets[0].id,
        'Yurtiçi Kargo',
        'YK-8492014512',
        'Burak Aydın',
        'Ankara Şube',
        'Çankaya Teknoloji Ofisi, Kat 4',
        'in_transit',
        '2026-12-03',
        null,
        'Yeni ekip kurulumu için güvenli köpük kutuda gönderildi'
      );
      await insShip.run(
        firstAssets[1].id,
        'MNG Kargo',
        'MNG-550192837',
        'İzmir Depo Sorumlusu',
        'İzmir Depo',
        'Bornova Lojistik Merkezi B Blok',
        'delivered',
        '2026-11-28',
        '2026-11-30',
        'Sağlam teslim alındı'
      );
    }
  }
}

let initPromise = null;
async function purgeAllDemoDataOnce() {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'demo_cleared'").get();
  if (row?.value === 'true') return;
  await db.exec(`
    DELETE FROM audit_items;
    DELETE FROM audit_sessions;
    DELETE FROM shipments;
    DELETE FROM assignments;
    DELETE FROM maintenance_records;
    DELETE FROM stock_movements;
    DELETE FROM inventory_items;
    DELETE FROM assets;
    DELETE FROM employees;
    DELETE FROM requests;
    DELETE FROM software_licenses;
    DELETE FROM suppliers;
    DELETE FROM activity_logs;
    DELETE FROM sessions WHERE user_id IN (
      SELECT id FROM users WHERE email LIKE '%@varlikpro.com.tr' OR email LIKE '%@kuzeytek.com.tr'
    );
    DELETE FROM users WHERE email LIKE '%@varlikpro.com.tr' OR email LIKE '%@kuzeytek.com.tr';
  `);
  await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('demo_enabled', 'false')").run();
  await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('demo_cleared', 'true')").run();
}

async function resetPrePhoneUsersOnce() {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'users_reset_phone_v1'").get();
  if (row?.value === 'true') return;
  await db.exec(`
    DELETE FROM sessions;
    DELETE FROM otp_codes;
    DELETE FROM users;
  `);
  await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('users_reset_phone_v1', 'true')").run();
}

async function cleanTestJunkOnce() {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'test_junk_cleaned_v1'").get();
  if (row?.value === 'true') return;
  await db.exec(`
    DELETE FROM assets WHERE code = 'thrth' AND name = 'eethet';
    DELETE FROM employees WHERE employee_no = '1' AND full_name = 'ab';
  `);
  await db.prepare("UPDATE settings SET value = 'VarlıkPro Kurumsal A.Ş.' WHERE key = 'company_name' AND value = 'testtest'").run();
  await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('test_junk_cleaned_v1', 'true')").run();
}

async function fixBrokenUploadUrlsOnce() {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'broken_uploads_fixed_v1'").get();
  if (row?.value === 'true') return;
  await db.prepare("UPDATE assets SET image_url = '' WHERE image_url = '/uploads/asset-1797426498383-e161d299.png'").run();
  await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('broken_uploads_fixed_v1', 'true')").run();
}

async function initDb() {
  if (!initPromise) {
    initPromise = (async () => {
      await initSchema();
      await runMigrations();
      await ensureDefaultSettings();
      await purgeAllDemoDataOnce();
      await resetPrePhoneUsersOnce();
      await cleanTestJunkOnce();
      await fixBrokenUploadUrlsOnce();
      console.log(`Veritabanı hazır (${isCloudDb ? 'Turso Cloud SQLite' : `Yerel SQLite: ${dbPath}`})`);
    })();
  }
  return initPromise;
}

module.exports = {
  db,
  dbPath,
  initDb,
  logActivity,
  calcDepreciation,
  hashPassword,
  verifyPassword,
  defaultImageForCategory
};
