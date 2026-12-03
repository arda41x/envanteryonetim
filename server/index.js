const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {
  db,
  logActivity,
  calcDepreciation,
  hashPassword,
  verifyPassword,
  defaultImageForCategory
} = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'varlikpro', node: process.version });
});

function getSessionUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.company_name, u.title
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
}

function requireAdmin(req, res, next) {
  const user = getSessionUser(req);
  if (user && user.role !== 'admin') {
    return res.status(403).json({ error: 'Bu işlem için Yönetici (Admin) yetkisi gereklidir.' });
  }
  req.user = user;
  next();
}

function getActor(req) {
  const user = req.user || getSessionUser(req);
  return user?.full_name || 'Arda Kaya';
}

function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

function getMaintenanceCostMap() {
  const rows = db
    .prepare('SELECT asset_id, COALESCE(SUM(cost), 0) AS total FROM maintenance_records GROUP BY asset_id')
    .all();
  return new Map(rows.map((r) => [r.asset_id, r.total]));
}

// ---- AUTHENTICATION ----
app.post('/api/auth/register', (req, res) => {
  try {
    const { full_name, email, password, company_name, role, title } = req.body;
    if (!full_name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Ad soyad, geçerli e-posta ve en az 6 karakterli şifre zorunludur.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const userRole = role === 'staff' ? 'staff' : 'admin';
    const company = (company_name || 'Kuzey Teknoloji A.Ş.').trim();
    const info = db
      .prepare('INSERT INTO users (full_name, email, password_hash, role, company_name, title) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        full_name.trim(),
        cleanEmail,
        hashPassword(password),
        userRole,
        company,
        (title || (userRole === 'admin' ? 'BT & Varlık Yöneticisi' : 'Personel')).trim()
      );

    if (userRole === 'admin' && company_name) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('company_name', company);
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('admin_name', full_name.trim());
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, info.lastInsertRowid);
    const user = db.prepare('SELECT id, full_name, email, role, company_name, title FROM users WHERE id = ?').get(info.lastInsertRowid);
    logActivity('auth', full_name.trim(), `${full_name.trim()} (${userRole === 'admin' ? 'Yönetici' : 'Personel'}) yeni hesap oluşturdu`, full_name.trim());
    res.status(201).json({ token, user });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Bu e-posta adresi ile zaten bir hesap kayıtlı.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, row.id);
  const { password_hash: _, ...user } = row;
  res.json({ token, user });
});

app.get('/api/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Oturum bulunamadı.' });
  res.json({ user });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.json({ ok: true });
});

// ---- PUBLIC WEBSITE CONTACT / DEMO REQUEST ----
app.post('/api/contact', (req, res) => {
  const { full_name, company, email, message } = req.body;
  if (!full_name || !email) return res.status(400).json({ error: 'Ad soyad ve e-posta zorunludur.' });
  db.prepare('INSERT INTO contact_requests (full_name, company, email, message) VALUES (?, ?, ?, ?)').run(
    full_name.trim(),
    (company || '-').trim(),
    email.trim(),
    (message || '').trim()
  );
  res.status(201).json({ ok: true });
});

// ---- PHOTO UPLOAD (Base64 -> Local File) ----
app.post('/api/upload', requireAdmin, (req, res) => {
  const { dataUrl } = req.body;
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: 'Geçerli bir PNG, JPG veya WebP görseli yükleyiniz.' });
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ error: 'Görsel boyutu en fazla 5 MB olabilir.' });
  }
  const filename = `asset-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

// ---- SETTINGS ----
app.get('/api/settings', (req, res) => {
  res.json(getSettingsMap());
});

app.put('/api/settings', requireAdmin, (req, res) => {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(req.body || {})) {
    stmt.run(k, String(v ?? ''));
  }
  logActivity('settings_update', 'Sistem', 'Kurum ayarları ve belge bilgileri güncellendi', getActor(req));
  res.json(getSettingsMap());
});

// ---- NOTIFICATIONS ----
app.get('/api/notifications', (req, res) => {
  const assets = db
    .prepare("SELECT id, code, name, warranty_end, branch FROM assets WHERE warranty_end != '' AND status != 'retired'")
    .all();
  const now = new Date();
  const notifications = [];

  for (const a of assets) {
    const end = new Date(a.warranty_end);
    if (isNaN(end.getTime())) continue;
    const days = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (days <= 90) {
      notifications.push({
        id: `war-${a.id}`,
        type: days < 0 ? 'danger' : 'warning',
        category: 'Garanti',
        title: days < 0 ? `${a.code} garantisi sona erdi` : `${a.code} garantisi ${days} gün içinde bitiyor`,
        detail: `${a.name} (${a.branch}) · Bitiş: ${a.warranty_end}`,
        targetTab: 'assets',
        targetId: a.id
      });
    }
  }

  const lowStock = db
    .prepare('SELECT id, sku, name, quantity, min_quantity, unit, branch FROM inventory_items WHERE quantity <= min_quantity')
    .all();
  for (const s of lowStock) {
    notifications.push({
      id: `stk-${s.id}`,
      type: 'danger',
      category: 'Kritik Stok',
      title: `${s.name} kritik seviyede`,
      detail: `Mevcut: ${s.quantity} ${s.unit} (Min: ${s.min_quantity}) · ${s.branch}`,
      targetTab: 'inventory',
      targetId: s.id
    });
  }

  const openMaint = db
    .prepare(
      `SELECT m.id, m.asset_id, m.priority, m.vendor, a.code, a.name
       FROM maintenance_records m JOIN assets a ON a.id = m.asset_id
       WHERE m.status != 'completed'`
    )
    .all();
  for (const m of openMaint) {
    notifications.push({
      id: `mnt-${m.id}`,
      type: m.priority === 'high' ? 'warning' : 'info',
      category: 'Servis',
      title: `${m.code} serviste bekliyor`,
      detail: `${m.name} · ${m.vendor}`,
      targetTab: 'maintenance',
      targetId: m.id
    });
  }

  res.json(notifications);
});

// ---- GLOBAL SEARCH ----
app.get('/api/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ assets: [], employees: [], inventory: [] });
  const like = `%${q}%`;

  const assets = db
    .prepare(
      `SELECT id, code, name, brand, serial_number, status, branch
       FROM assets
       WHERE code LIKE ? OR name LIKE ? OR brand LIKE ? OR serial_number LIKE ? OR invoice_no LIKE ?
       LIMIT 6`
    )
    .all(like, like, like, like, like);

  const employees = db
    .prepare(
      `SELECT id, employee_no, full_name, department, branch, title
       FROM employees
       WHERE full_name LIKE ? OR employee_no LIKE ? OR department LIKE ? OR email LIKE ?
       LIMIT 5`
    )
    .all(like, like, like, like);

  const inventory = db
    .prepare(
      `SELECT id, sku, name, quantity, unit, min_quantity, branch
       FROM inventory_items
       WHERE sku LIKE ? OR name LIKE ? OR category LIKE ?
       LIMIT 5`
    )
    .all(like, like, like);

  res.json({ assets, employees, inventory });
});

// ---- DASHBOARD ----
app.get('/api/dashboard', (req, res) => {
  const branch = req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : null;
  const branchWhere = branch ? 'WHERE branch = ?' : '';
  const branchParams = branch ? [branch] : [];

  const assets = db.prepare(`SELECT * FROM assets ${branchWhere}`).all(...branchParams);
  const maintCostMap = getMaintenanceCostMap();

  let totalPurchaseValue = 0;
  let totalBookValue = 0;
  let totalMaintenanceCost = 0;
  let assignedCount = 0;
  let availableCount = 0;
  let maintenanceCount = 0;
  let retiredCount = 0;

  const catMap = new Map();
  const branchMap = new Map();
  const expiringWarranties = [];

  for (const a of assets) {
    const mCost = maintCostMap.get(a.id) || 0;
    const dep = calcDepreciation(a, mCost);
    totalPurchaseValue += Number(a.purchase_price) || 0;
    totalBookValue += dep.bookValue;
    totalMaintenanceCost += mCost;

    if (a.status === 'assigned') assignedCount++;
    else if (a.status === 'available') availableCount++;
    else if (a.status === 'maintenance') maintenanceCount++;
    else if (a.status === 'retired') retiredCount++;

    const c = catMap.get(a.category) || { category: a.category, count: 0, value: 0, bookValue: 0 };
    c.count++;
    c.value += Number(a.purchase_price) || 0;
    c.bookValue += dep.bookValue;
    catMap.set(a.category, c);

    const b = branchMap.get(a.branch) || { branch: a.branch, count: 0, value: 0 };
    b.count++;
    b.value += Number(a.purchase_price) || 0;
    branchMap.set(a.branch, b);

    if (dep.warrantyDaysLeft !== null && dep.warrantyDaysLeft <= 90 && a.status !== 'retired') {
      expiringWarranties.push({
        id: a.id,
        code: a.code,
        name: a.name,
        warranty_end: a.warranty_end,
        daysLeft: dep.warrantyDaysLeft,
        branch: a.branch
      });
    }
  }

  const activePool = assignedCount + availableCount;
  const utilizationRate = activePool > 0 ? Math.round((assignedCount / activePool) * 100) : 0;

  const byDepartment = db
    .prepare(
      `SELECT e.department, COUNT(a.id) AS count, COALESCE(SUM(a.purchase_price), 0) AS value
       FROM assets a JOIN employees e ON e.id = a.assigned_employee_id
       WHERE a.status = 'assigned' ${branch ? 'AND a.branch = ?' : ''}
       GROUP BY e.department ORDER BY value DESC`
    )
    .all(...branchParams);

  const inventoryStats = db
    .prepare(
      `SELECT COUNT(*) AS totalItems, COALESCE(SUM(quantity), 0) AS totalUnits,
              COALESCE(SUM(quantity * unit_price), 0) AS inventoryValue,
              SUM(CASE WHEN quantity <= min_quantity THEN 1 ELSE 0 END) AS lowStockCount
       FROM inventory_items ${branchWhere}`
    )
    .get(...branchParams);

  const lowStockItems = db
    .prepare(
      `SELECT * FROM inventory_items
       WHERE quantity <= min_quantity ${branch ? 'AND branch = ?' : ''}
       ORDER BY (quantity - min_quantity) ASC`
    )
    .all(...branchParams);

  const activeMaintenance = db
    .prepare(
      `SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.branch AS asset_branch
       FROM maintenance_records m JOIN assets a ON a.id = m.asset_id
       WHERE m.status != 'completed' ${branch ? 'AND a.branch = ?' : ''}
       ORDER BY CASE WHEN m.priority = 'high' THEN 0 ELSE 1 END, m.id DESC`
    )
    .all(...branchParams);

  const recentLogs = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8').all();

  const monthlySpend = [
    { month: 'May 25', demirbas: 42000, bakim: 3200 },
    { month: 'Haz 25', demirbas: 139000, bakim: 4800 },
    { month: 'Tem 25', demirbas: 44200, bakim: 2100 },
    { month: 'Ağu 25', demirbas: 28900, bakim: 2450 },
    { month: 'Eyl 25', demirbas: 84900, bakim: 5100 },
    { month: 'Eki 25', demirbas: 31500, bakim: 18600 },
    { month: 'Kas 25', demirbas: 69400, bakim: 6200 },
    { month: 'Oca 26', demirbas: 71900, bakim: 4100 },
    { month: 'Şub 26', demirbas: 58500, bakim: 13250 }
  ];

  const branches = db.prepare('SELECT DISTINCT branch FROM assets ORDER BY branch ASC').all().map((r) => r.branch);

  res.json({
    totals: {
      totalAssets: assets.length,
      totalPurchaseValue: Math.round(totalPurchaseValue),
      totalBookValue: Math.round(totalBookValue),
      totalDepreciation: Math.round(totalPurchaseValue - totalBookValue),
      totalMaintenanceCost: Math.round(totalMaintenanceCost),
      assignedCount,
      availableCount,
      maintenanceCount,
      retiredCount,
      utilizationRate
    },
    inventoryStats,
    branches,
    byCategory: Array.from(catMap.values()).sort((a, b) => b.value - a.value),
    byBranch: Array.from(branchMap.values()).sort((a, b) => b.value - a.value),
    byDepartment,
    monthlySpend,
    expiringWarranties: expiringWarranties.sort((a, b) => a.daysLeft - b.daysLeft),
    lowStockItems,
    activeMaintenance,
    recentLogs
  });
});

// ---- EMPLOYEES ----
app.get('/api/employees', (req, res) => {
  const rows = db
    .prepare(
      `SELECT e.*, COUNT(a.id) AS asset_count, COALESCE(SUM(a.purchase_price), 0) AS assigned_value
       FROM employees e
       LEFT JOIN assets a ON a.assigned_employee_id = e.id AND a.status = 'assigned'
       GROUP BY e.id ORDER BY e.full_name ASC`
    )
    .all();
  res.json(rows);
});

app.post('/api/employees', requireAdmin, (req, res) => {
  try {
    const { employee_no, full_name, department, branch, title, email, phone } = req.body;
    if (!full_name || !department || !title || !email) {
      return res.status(400).json({ error: 'Ad soyad, departman, unvan ve e-posta zorunludur.' });
    }
    const nextNum = db.prepare('SELECT COALESCE(MAX(id), 0) + 101 AS n FROM employees').get().n;
    const empNo = (employee_no || '').trim() || `PRS-${nextNum}`;

    const info = db
      .prepare('INSERT INTO employees (employee_no, full_name, department, branch, title, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(empNo, full_name.trim(), department.trim(), (branch || 'İstanbul Merkez').trim(), title.trim(), email.trim(), (phone || '').trim());

    logActivity('employee_create', empNo, `${full_name.trim()} (${department.trim()}) personel olarak eklendi`, getActor(req));
    res.status(201).json(db.prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid));
  } catch {
    res.status(409).json({ error: 'Sicil numarası zaten kullanımda.' });
  }
});

// ---- ASSETS ----
app.get('/api/assets', (req, res) => {
  const { search, category, status, branch } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(a.code LIKE ? OR a.name LIKE ? OR a.brand LIKE ? OR a.model LIKE ? OR a.serial_number LIKE ? OR a.invoice_no LIKE ? OR e.full_name LIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q, q, q, q, q);
  }
  if (category && category !== 'all') {
    conditions.push('a.category = ?');
    params.push(category);
  }
  if (status && status !== 'all') {
    conditions.push('a.status = ?');
    params.push(status);
  }
  if (branch && branch !== 'all') {
    conditions.push('a.branch = ?');
    params.push(branch);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT a.*, e.full_name AS assigned_employee_name, e.department AS assigned_employee_department, e.employee_no AS assigned_employee_no
       FROM assets a LEFT JOIN employees e ON e.id = a.assigned_employee_id
       ${where} ORDER BY a.id DESC`
    )
    .all(...params);

  const maintCostMap = getMaintenanceCostMap();
  res.json(rows.map((r) => ({ ...r, depreciation: calcDepreciation(r, maintCostMap.get(r.id) || 0) })));
});

app.get('/api/assets/by-code/:code', (req, res) => {
  const raw = String(req.params.code || '').trim();
  const asset = db.prepare('SELECT id, code, name FROM assets WHERE code = ? OR serial_number = ?').get(raw, raw);
  if (!asset) return res.status(404).json({ error: `"${raw}" kodlu demirbaş bulunamadı.` });
  res.json(asset);
});

app.get('/api/assets/:id', (req, res) => {
  const id = Number(req.params.id);
  const asset = db
    .prepare(
      `SELECT a.*, e.full_name AS assigned_employee_name, e.department AS assigned_employee_department, e.title AS assigned_employee_title, e.email AS assigned_employee_email
       FROM assets a LEFT JOIN employees e ON e.id = a.assigned_employee_id WHERE a.id = ?`
    )
    .get(id);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const assignments = db
    .prepare(
      `SELECT z.*, e.full_name AS employee_name, e.department AS employee_department
       FROM assignments z JOIN employees e ON e.id = z.employee_id WHERE z.asset_id = ? ORDER BY z.id DESC`
    )
    .all(id);
  const maintenance = db.prepare('SELECT * FROM maintenance_records WHERE asset_id = ? ORDER BY id DESC').all(id);
  const logs = db.prepare('SELECT * FROM activity_logs WHERE asset_id = ? OR entity_name = ? ORDER BY id DESC LIMIT 20').all(id, asset.code);

  const totalMaint = maintenance.reduce((acc, m) => acc + (Number(m.cost) || 0), 0);
  res.json({ ...asset, depreciation: calcDepreciation(asset, totalMaint), assignments, maintenance, logs });
});

app.post('/api/assets', requireAdmin, (req, res) => {
  try {
    const {
      code, name, category, brand, model, serial_number, image_url,
      purchase_date, purchase_price, useful_life_years, warranty_end,
      supplier, invoice_no, branch, location, notes
    } = req.body;

    if (!name || !category || !brand || !serial_number || !location) {
      return res.status(400).json({ error: 'Ürün adı, kategori, marka, seri no ve lokasyon zorunludur.' });
    }

    const settings = getSettingsMap();
    const prefix = settings.asset_prefix || 'DMB-2026';
    let finalCode = (code || '').trim();
    if (!finalCode) {
      const nextNum = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM assets').get().n;
      finalCode = `${prefix}-${String(nextNum).padStart(3, '0')}`;
    }

    const today = new Date().toISOString().slice(0, 10);
    const img = (image_url || '').trim() || defaultImageForCategory(category, name);

    const info = db
      .prepare(
        `INSERT INTO assets (
          code, name, category, brand, model, serial_number, image_url,
          purchase_date, purchase_price, useful_life_years, warranty_end,
          supplier, invoice_no, branch, location, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)`
      )
      .run(
        finalCode, name.trim(), category.trim(), brand.trim(), (model || '-').trim(),
        serial_number.trim(), img, purchase_date || today, Number(purchase_price) || 0,
        Number(useful_life_years) || 4, warranty_end || '', (supplier || '').trim(),
        (invoice_no || '').trim(), (branch || 'İstanbul Merkez').trim(), location.trim(), (notes || '').trim()
      );

    const newId = Number(info.lastInsertRowid);
    logActivity('asset_create', finalCode, `${name.trim()} (${brand.trim()}) envantere kaydedildi`, getActor(req), newId);
    res.status(201).json(db.prepare('SELECT * FROM assets WHERE id = ?').get(newId));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Bu demirbaş kodu veya seri numarası zaten kayıtlı.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/assets/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

    const f = req.body;
    db.prepare(
      `UPDATE assets SET
        name = ?, category = ?, brand = ?, model = ?, serial_number = ?, image_url = ?,
        purchase_date = ?, purchase_price = ?, useful_life_years = ?, warranty_end = ?,
        supplier = ?, invoice_no = ?, branch = ?, location = ?, status = ?, notes = ?
       WHERE id = ?`
    ).run(
      f.name ?? existing.name, f.category ?? existing.category, f.brand ?? existing.brand,
      f.model ?? existing.model, f.serial_number ?? existing.serial_number, f.image_url ?? existing.image_url,
      f.purchase_date ?? existing.purchase_date,
      f.purchase_price !== undefined ? Number(f.purchase_price) : existing.purchase_price,
      f.useful_life_years !== undefined ? Number(f.useful_life_years) : existing.useful_life_years,
      f.warranty_end ?? existing.warranty_end, f.supplier ?? existing.supplier,
      f.invoice_no ?? existing.invoice_no, f.branch ?? existing.branch,
      f.location ?? existing.location, f.status ?? existing.status, f.notes ?? existing.notes, id
    );

    logActivity('asset_update', existing.code, `${f.name ?? existing.name} varlık kartı güncellendi`, getActor(req), id);
    res.json(db.prepare('SELECT * FROM assets WHERE id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/assets/bulk', requireAdmin, (req, res) => {
  const { ids, action } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'Kayıt seçilmedi.' });
  const numIds = ids.map(Number).filter(Boolean);
  if (action === 'retire') {
    const stmt = db.prepare("UPDATE assets SET status = 'retired', assigned_employee_id = NULL WHERE id = ?");
    const closeZ = db.prepare("UPDATE assignments SET status = 'returned', returned_date = date('now', 'localtime'), condition_on_return = 'Hurdaya Ayrıldı' WHERE asset_id = ? AND status = 'active'");
    numIds.forEach((id) => { closeZ.run(id); stmt.run(id); });
    logActivity('asset_update', `${numIds.length} Demirbaş`, `${numIds.length} adet demirbaş hurda durumuna alındı`, getActor(req));
  } else if (action === 'delete') {
    const stmt = db.prepare('DELETE FROM assets WHERE id = ?');
    numIds.forEach((id) => stmt.run(id));
    logActivity('asset_update', `${numIds.length} Demirbaş`, `${numIds.length} adet demirbaş toplu olarak silindi`, getActor(req));
  }
  res.json({ ok: true, count: numIds.length });
});

app.delete('/api/assets/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });
  db.prepare('DELETE FROM assets WHERE id = ?').run(id);
  logActivity('asset_update', existing.code, `${existing.name} envanterden kalıcı olarak silindi`, getActor(req));
  res.json({ ok: true });
});

// ---- ASSIGNMENTS ----
app.get('/api/assignments', (req, res) => {
  const rows = db
    .prepare(
      `SELECT z.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.model AS asset_model,
              a.serial_number AS asset_serial, a.category AS asset_category, a.purchase_price AS asset_price,
              a.branch AS asset_branch, a.image_url AS asset_image,
              e.employee_no AS employee_no, e.full_name AS employee_name, e.department AS employee_department,
              e.title AS employee_title, e.email AS employee_email
       FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id
       ORDER BY CASE WHEN z.status = 'active' THEN 0 ELSE 1 END, z.id DESC`
    )
    .all();
  res.json(rows);
});

app.post('/api/assignments', requireAdmin, (req, res) => {
  const { asset_id, employee_id, assigned_date, condition_on_assign, notes } = req.body;
  if (!asset_id || !employee_id) return res.status(400).json({ error: 'Demirbaş ve personel seçimi zorunludur.' });

  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(employee_id);
  if (!asset || !employee) return res.status(404).json({ error: 'Demirbaş veya personel bulunamadı.' });
  if (asset.status !== 'available') return res.status(400).json({ error: 'Sadece depoda (müsait) durumdaki demirbaşlar zimmetlenebilir.' });

  const date = assigned_date || new Date().toISOString().slice(0, 10);
  const info = db
    .prepare("INSERT INTO assignments (asset_id, employee_id, assigned_date, status, condition_on_assign, notes) VALUES (?, ?, ?, 'active', ?, ?)")
    .run(asset_id, employee_id, date, condition_on_assign || 'Sorunsuz / Çalışır Durumda', notes || '');

  db.prepare("UPDATE assets SET status = 'assigned', assigned_employee_id = ? WHERE id = ?").run(employee_id, asset_id);
  logActivity('assign', asset.code, `${asset.name} -> ${employee.full_name} (${employee.department}) adına zimmetlendi`, getActor(req), asset.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/assignments/:id/return', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { condition_on_return, notes } = req.body;
  const assignment = db
    .prepare(
      `SELECT z.*, a.code AS asset_code, a.name AS asset_name, e.full_name AS employee_name
       FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id WHERE z.id = ?`
    )
    .get(id);

  if (!assignment) return res.status(404).json({ error: 'Zimmet kaydı bulunamadı.' });
  if (assignment.status !== 'active') return res.status(400).json({ error: 'Bu zimmet zaten iade alınmış.' });

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(
    `UPDATE assignments SET status = 'returned', returned_date = ?, condition_on_return = ?,
     notes = CASE WHEN ? != '' THEN ? ELSE notes END WHERE id = ?`
  ).run(today, condition_on_return || 'Sorunsuz / Eksiksiz Teslim Alındı', notes || '', notes || '', id);

  db.prepare("UPDATE assets SET status = 'available', assigned_employee_id = NULL WHERE id = ?").run(assignment.asset_id);
  logActivity('return', assignment.asset_code, `${assignment.asset_name} (${assignment.employee_name}) depoya iade alındı`, getActor(req), assignment.asset_id);
  res.json({ ok: true });
});

// ---- INVENTORY ----
app.get('/api/inventory', (req, res) => {
  const branch = req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : null;
  const rows = branch
    ? db.prepare('SELECT * FROM inventory_items WHERE branch = ? ORDER BY (quantity <= min_quantity) DESC, id DESC').all(branch)
    : db.prepare('SELECT * FROM inventory_items ORDER BY (quantity <= min_quantity) DESC, id DESC').all();
  res.json(rows);
});

app.get('/api/inventory/:id/movements', (req, res) => {
  res.json(db.prepare('SELECT * FROM stock_movements WHERE item_id = ? ORDER BY id DESC LIMIT 30').all(Number(req.params.id)));
});

app.post('/api/inventory', requireAdmin, (req, res) => {
  try {
    const { sku, name, category, quantity, min_quantity, unit, unit_price, supplier, branch, location } = req.body;
    if (!name || !category || !location) return res.status(400).json({ error: 'Malzeme adı, kategori ve depo konumu zorunludur.' });

    let finalSku = (sku || '').trim();
    if (!finalSku) {
      const nextNum = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM inventory_items').get().n;
      finalSku = `SRF-${String(nextNum).padStart(3, '0')}`;
    }

    const qty = Number(quantity) || 0;
    const info = db
      .prepare(
        `INSERT INTO inventory_items (sku, name, category, quantity, min_quantity, unit, unit_price, supplier, branch, location)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(finalSku, name.trim(), category.trim(), qty, Number(min_quantity) || 5, (unit || 'Adet').trim(), Number(unit_price) || 0, (supplier || '').trim(), (branch || 'İstanbul Merkez').trim(), location.trim());

    const itemId = Number(info.lastInsertRowid);
    if (qty > 0) {
      db.prepare("INSERT INTO stock_movements (item_id, type, amount, previous_qty, new_qty, department, reason, actor) VALUES (?, 'in', ?, 0, ?, 'Depo', 'Açılış stoğu', ?)").run(itemId, qty, qty, getActor(req));
    }
    logActivity('stock_in', finalSku, `${name.trim()} (${qty} ${unit || 'Adet'}) yeni stok kartı açıldı`, getActor(req));
    res.status(201).json(db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(itemId));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'Bu stok kodu (SKU) zaten mevcut.' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/:id/adjust', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { type, amount, department, reason } = req.body;
  const qty = Math.abs(parseInt(amount, 10));
  if (!qty || qty <= 0) return res.status(400).json({ error: 'Geçerli bir miktar giriniz.' });

  const item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  if (!item) return res.status(404).json({ error: 'Stok kalemi bulunamadı.' });
  if (type === 'out' && item.quantity < qty) return res.status(400).json({ error: `Yetersiz stok! Mevcut: ${item.quantity} ${item.unit}` });

  const newQty = type === 'in' ? item.quantity + qty : item.quantity - qty;
  db.prepare("UPDATE inventory_items SET quantity = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(newQty, id);
  db.prepare('INSERT INTO stock_movements (item_id, type, amount, previous_qty, new_qty, department, reason, actor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, type, qty, item.quantity, newQty, (department || '').trim(), (reason || '').trim(), getActor(req)
  );

  const verb = type === 'in' ? 'girişi' : 'çıkışı';
  logActivity(type === 'in' ? 'stock_in' : 'stock_out', item.sku, `${item.name}: ${qty} ${item.unit} stok ${verb} (Yeni stok: ${newQty})`, getActor(req));
  res.json(db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id));
});

// ---- MAINTENANCE (Staff can also open an issue!) ----
app.get('/api/maintenance', (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.branch AS asset_branch, a.location AS asset_location
       FROM maintenance_records m JOIN assets a ON a.id = m.asset_id
       ORDER BY CASE WHEN m.status != 'completed' THEN 0 ELSE 1 END, m.id DESC`
    )
    .all();
  res.json(rows);
});

app.post('/api/maintenance', (req, res) => {
  const { asset_id, issue, priority, vendor, cost, notes } = req.body;
  if (!asset_id || !issue || !vendor) return res.status(400).json({ error: 'Demirbaş, arıza açıklaması ve servis firması zorunludur.' });
  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const today = new Date().toISOString().slice(0, 10);
  const info = db
    .prepare("INSERT INTO maintenance_records (asset_id, issue, priority, vendor, cost, status, opened_date, notes) VALUES (?, ?, ?, ?, ?, 'in_progress', ?, ?)")
    .run(asset_id, issue.trim(), priority || 'normal', vendor.trim(), Number(cost) || 0, today, (notes || '').trim());

  db.prepare("UPDATE assets SET status = 'maintenance' WHERE id = ?").run(asset_id);
  logActivity('maintenance_open', asset.code, `${asset.name} bakıma alındı (${vendor.trim()}): ${issue.trim()}`, getActor(req), asset.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/maintenance/:id/complete', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { cost, notes } = req.body;
  const record = db
    .prepare('SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.assigned_employee_id FROM maintenance_records m JOIN assets a ON a.id = m.asset_id WHERE m.id = ?')
    .get(id);
  if (!record) return res.status(404).json({ error: 'Bakım kaydı bulunamadı.' });

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(
    `UPDATE maintenance_records SET status = 'completed', completed_date = ?, cost = ?,
     notes = CASE WHEN ? != '' THEN ? ELSE notes END WHERE id = ?`
  ).run(today, cost !== undefined ? Number(cost) : record.cost, notes || '', notes || '', id);

  const nextStatus = record.assigned_employee_id ? 'assigned' : 'available';
  db.prepare('UPDATE assets SET status = ? WHERE id = ?').run(nextStatus, record.asset_id);
  logActivity('maintenance_done', record.asset_code, `${record.asset_name} bakımı tamamlandı`, getActor(req), record.asset_id);
  res.json({ ok: true });
});

// ---- REPORTS & EXPORTS ----
app.get('/api/reports/depreciation', (req, res) => {
  const assets = db.prepare('SELECT * FROM assets ORDER BY purchase_date ASC').all();
  const maintCostMap = getMaintenanceCostMap();
  res.json(
    assets.map((a) => ({
      id: a.id, code: a.code, name: a.name, category: a.category, branch: a.branch,
      purchase_date: a.purchase_date, purchase_price: a.purchase_price,
      useful_life_years: a.useful_life_years, status: a.status,
      ...calcDepreciation(a, maintCostMap.get(a.id) || 0)
    }))
  );
});

app.get('/api/logs', (req, res) => {
  res.json(db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 120').all());
});

app.get('/api/export/assets.csv', (req, res) => {
  const rows = db
    .prepare(
      `SELECT a.code, a.name, a.category, a.brand, a.model, a.serial_number, a.invoice_no, a.supplier,
              a.purchase_date, a.purchase_price, a.useful_life_years, a.warranty_end, a.branch, a.location, a.status,
              COALESCE(e.full_name, '-') AS assigned_to
       FROM assets a LEFT JOIN employees e ON e.id = a.assigned_employee_id ORDER BY a.id ASC`
    )
    .all();

  const header = 'Kod,Demirbaş Adı,Kategori,Marka,Model,Seri No,Fatura No,Tedarikçi,Alım Tarihi,Alım Tutarı (TL),Net Defter Değeri (TL),Garanti Bitiş,Şube,Konum,Durum,Zimmetli Kişi';
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) => {
    const dep = calcDepreciation(r);
    return [r.code, r.name, r.category, r.brand, r.model, r.serial_number, r.invoice_no, r.supplier, r.purchase_date, r.purchase_price, dep.bookValue, r.warranty_end, r.branch, r.location, r.status, r.assigned_to].map(esc).join(',');
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="varlikpro-demirbas-listesi.csv"');
  res.send('\uFEFF' + [header, ...lines].join('\n'));
});

app.get('/api/export/depreciation.csv', (req, res) => {
  const assets = db.prepare('SELECT * FROM assets ORDER BY purchase_date ASC').all();
  const header = 'Kod,Demirbaş Adı,Kategori,Şube,Alım Tarihi,Faydalı Ömür (Yıl),Alım Tutarı (TL),Yıllık Amortisman (TL),Birikmiş Amortisman (TL),Net Defter Değeri (TL),Yıpranma (%)';
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = assets.map((a) => {
    const d = calcDepreciation(a);
    return [a.code, a.name, a.category, a.branch, a.purchase_date, a.useful_life_years, a.purchase_price, d.annualDepreciation, d.accumulatedDepreciation, d.bookValue, `%${d.depreciationPercent}`].map(esc).join(',');
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="varlikpro-amortisman-cetveli.csv"');
  res.send('\uFEFF' + [header, ...lines].join('\n'));
});

const distPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`VarlıkPro v3 çalışıyor: http://localhost:${PORT}`);
});
