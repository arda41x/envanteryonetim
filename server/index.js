const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const { db, logActivity } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ---- DASHBOARD SUMMARY ----
app.get('/api/dashboard', (req, res) => {
  const totals = db.prepare(`
    SELECT
      COUNT(*) AS totalAssets,
      COALESCE(SUM(purchase_price), 0) AS totalValue,
      SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) AS assignedCount,
      SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS availableCount,
      SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) AS maintenanceCount,
      SUM(CASE WHEN status = 'retired' THEN 1 ELSE 0 END) AS retiredCount
    FROM assets
  `).get();

  const inventoryStats = db.prepare(`
    SELECT
      COUNT(*) AS totalItems,
      COALESCE(SUM(quantity), 0) AS totalUnits,
      COALESCE(SUM(quantity * unit_price), 0) AS inventoryValue,
      SUM(CASE WHEN quantity <= min_quantity THEN 1 ELSE 0 END) AS lowStockCount
    FROM inventory_items
  `).get();

  const employeeCount = db.prepare('SELECT COUNT(*) AS count FROM employees').get().count;

  const byCategory = db.prepare(`
    SELECT category, COUNT(*) AS count, COALESCE(SUM(purchase_price), 0) AS value
    FROM assets
    GROUP BY category
    ORDER BY count DESC
  `).all();

  const lowStockItems = db.prepare(`
    SELECT * FROM inventory_items
    WHERE quantity <= min_quantity
    ORDER BY (quantity - min_quantity) ASC
  `).all();

  const recentLogs = db.prepare(`
    SELECT * FROM activity_logs
    ORDER BY id DESC
    LIMIT 8
  `).all();

  const activeMaintenance = db.prepare(`
    SELECT m.*, a.code AS asset_code, a.name AS asset_name
    FROM maintenance_records m
    JOIN assets a ON a.id = m.asset_id
    WHERE m.status != 'completed'
    ORDER BY m.id DESC
  `).all();

  res.json({
    totals,
    inventoryStats,
    employeeCount,
    byCategory,
    lowStockItems,
    recentLogs,
    activeMaintenance
  });
});

// ---- EMPLOYEES ----
app.get('/api/employees', (req, res) => {
  const rows = db.prepare(`
    SELECT
      e.*,
      COUNT(a.id) AS asset_count,
      COALESCE(SUM(a.purchase_price), 0) AS assigned_value
    FROM employees e
    LEFT JOIN assets a ON a.assigned_employee_id = e.id AND a.status = 'assigned'
    GROUP BY e.id
    ORDER BY e.full_name ASC
  `).all();
  res.json(rows);
});

app.post('/api/employees', (req, res) => {
  const { full_name, department, title, email, phone } = req.body;
  if (!full_name || !department || !title || !email) {
    return res.status(400).json({ error: 'Ad soyad, departman, unvan ve e-posta zorunludur.' });
  }
  const info = db.prepare(
    'INSERT INTO employees (full_name, department, title, email, phone) VALUES (?, ?, ?, ?, ?)'
  ).run(full_name.trim(), department.trim(), title.trim(), email.trim(), (phone || '').trim());

  logActivity('employee_create', full_name.trim(), `${full_name.trim()} (${department.trim()}) personel olarak eklendi`);
  const created = db.prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

// ---- ASSETS (DEMİRBAŞLAR) ----
app.get('/api/assets', (req, res) => {
  const { search, category, status } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(a.code LIKE ? OR a.name LIKE ? OR a.brand LIKE ? OR a.model LIKE ? OR a.serial_number LIKE ? OR e.full_name LIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q, q, q, q);
  }
  if (category && category !== 'all') {
    conditions.push('a.category = ?');
    params.push(category);
  }
  if (status && status !== 'all') {
    conditions.push('a.status = ?');
    params.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      a.*,
      e.full_name AS assigned_employee_name,
      e.department AS assigned_employee_department
    FROM assets a
    LEFT JOIN employees e ON e.id = a.assigned_employee_id
    ${where}
    ORDER BY a.id DESC
  `).all(...params);
  res.json(rows);
});

app.post('/api/assets', (req, res) => {
  try {
    const {
      code, name, category, brand, model, serial_number,
      purchase_date, purchase_price, warranty_end, location, notes
    } = req.body;

    if (!name || !category || !brand || !serial_number || !location) {
      return res.status(400).json({ error: 'Ürün adı, kategori, marka, seri no ve lokasyon zorunludur.' });
    }

    let finalCode = (code || '').trim();
    if (!finalCode) {
      const nextNum = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM assets').get().n;
      finalCode = `DMB-2026-${String(nextNum).padStart(3, '0')}`;
    }

    const today = new Date().toISOString().slice(0, 10);
    const info = db.prepare(`
      INSERT INTO assets (
        code, name, category, brand, model, serial_number,
        purchase_date, purchase_price, warranty_end, location, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)
    `).run(
      finalCode,
      name.trim(),
      category.trim(),
      brand.trim(),
      (model || '-').trim(),
      serial_number.trim(),
      purchase_date || today,
      Number(purchase_price) || 0,
      warranty_end || '',
      location.trim(),
      (notes || '').trim()
    );

    logActivity('asset_create', finalCode, `${name.trim()} (${brand.trim()}) demirbaş envanterine eklendi`);
    const created = db.prepare('SELECT * FROM assets WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Bu demirbaş kodu veya seri numarası zaten kayıtlı.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/assets/:id', (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

    const {
      name, category, brand, model, serial_number,
      purchase_date, purchase_price, warranty_end, location, status, notes
    } = req.body;

    db.prepare(`
      UPDATE assets SET
        name = ?, category = ?, brand = ?, model = ?, serial_number = ?,
        purchase_date = ?, purchase_price = ?, warranty_end = ?, location = ?, status = ?, notes = ?
      WHERE id = ?
    `).run(
      name ?? existing.name,
      category ?? existing.category,
      brand ?? existing.brand,
      model ?? existing.model,
      serial_number ?? existing.serial_number,
      purchase_date ?? existing.purchase_date,
      purchase_price !== undefined ? Number(purchase_price) : existing.purchase_price,
      warranty_end ?? existing.warranty_end,
      location ?? existing.location,
      status ?? existing.status,
      notes ?? existing.notes,
      id
    );

    logActivity('asset_update', existing.code, `${name ?? existing.name} bilgileri güncellendi`);
    const updated = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/assets/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  db.prepare('DELETE FROM assets WHERE id = ?').run(id);
  logActivity('asset_update', existing.code, `${existing.name} kaydı sistemden silindi`);
  res.json({ ok: true });
});

// ---- ASSIGNMENTS (ZİMMET YÖNETİMİ) ----
app.get('/api/assignments', (req, res) => {
  const rows = db.prepare(`
    SELECT
      z.*,
      a.code AS asset_code,
      a.name AS asset_name,
      a.brand AS asset_brand,
      a.model AS asset_model,
      a.serial_number AS asset_serial,
      a.category AS asset_category,
      a.purchase_price AS asset_price,
      e.full_name AS employee_name,
      e.department AS employee_department,
      e.title AS employee_title,
      e.email AS employee_email
    FROM assignments z
    JOIN assets a ON a.id = z.asset_id
    JOIN employees e ON e.id = z.employee_id
    ORDER BY CASE WHEN z.status = 'active' THEN 0 ELSE 1 END, z.id DESC
  `).all();
  res.json(rows);
});

app.post('/api/assignments', (req, res) => {
  const { asset_id, employee_id, assigned_date, condition_on_assign, notes } = req.body;
  if (!asset_id || !employee_id) {
    return res.status(400).json({ error: 'Demirbaş ve personel seçimi zorunludur.' });
  }

  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(employee_id);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });
  if (!employee) return res.status(404).json({ error: 'Personel bulunamadı.' });
  if (asset.status !== 'available') {
    return res.status(400).json({ error: 'Sadece depoda (müsait) durumdaki demirbaşlar zimmetlenebilir.' });
  }

  const date = assigned_date || new Date().toISOString().slice(0, 10);
  const info = db.prepare(`
    INSERT INTO assignments (asset_id, employee_id, assigned_date, status, condition_on_assign, notes)
    VALUES (?, ?, ?, 'active', ?, ?)
  `).run(asset_id, employee_id, date, condition_on_assign || 'Sorunsuz / Çalışır Durumda', notes || '');

  db.prepare(`
    UPDATE assets SET status = 'assigned', assigned_employee_id = ? WHERE id = ?
  `).run(employee_id, asset_id);

  logActivity('assign', asset.code, `${asset.name} -> ${employee.full_name} (${employee.department}) adına zimmetlendi`);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/assignments/:id/return', (req, res) => {
  const { id } = req.params;
  const { condition_on_return, notes } = req.body;
  const assignment = db.prepare(`
    SELECT z.*, a.code AS asset_code, a.name AS asset_name, e.full_name AS employee_name
    FROM assignments z
    JOIN assets a ON a.id = z.asset_id
    JOIN employees e ON e.id = z.employee_id
    WHERE z.id = ?
  `).get(id);

  if (!assignment) return res.status(404).json({ error: 'Zimmet kaydı bulunamadı.' });
  if (assignment.status !== 'active') {
    return res.status(400).json({ error: 'Bu zimmet zaten iade alınmış.' });
  }

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    UPDATE assignments
    SET status = 'returned', returned_date = ?, condition_on_return = ?, notes = CASE WHEN ? != '' THEN ? ELSE notes END
    WHERE id = ?
  `).run(today, condition_on_return || 'Sorunsuz Teslim Alındı', notes || '', notes || '', id);

  db.prepare(`
    UPDATE assets SET status = 'available', assigned_employee_id = NULL WHERE id = ?
  `).run(assignment.asset_id);

  logActivity('return', assignment.asset_code, `${assignment.asset_name} (${assignment.employee_name}) zimmetten iade alındı`);
  res.json({ ok: true });
});

// ---- INVENTORY (SARF MALZEME & STOK) ----
app.get('/api/inventory', (req, res) => {
  const rows = db.prepare('SELECT * FROM inventory_items ORDER BY (quantity <= min_quantity) DESC, id DESC').all();
  res.json(rows);
});

app.post('/api/inventory', (req, res) => {
  try {
    const { sku, name, category, quantity, min_quantity, unit, unit_price, location } = req.body;
    if (!name || !category || !location) {
      return res.status(400).json({ error: 'Malzeme adı, kategori ve depo konumu zorunludur.' });
    }
    let finalSku = (sku || '').trim();
    if (!finalSku) {
      const nextNum = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM inventory_items').get().n;
      finalSku = `SRF-${String(nextNum).padStart(3, '0')}`;
    }

    const info = db.prepare(`
      INSERT INTO inventory_items (sku, name, category, quantity, min_quantity, unit, unit_price, location)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      finalSku,
      name.trim(),
      category.trim(),
      Number(quantity) || 0,
      Number(min_quantity) || 5,
      (unit || 'Adet').trim(),
      Number(unit_price) || 0,
      location.trim()
    );

    logActivity('stock_in', finalSku, `${name.trim()} (${Number(quantity) || 0} ${unit || 'Adet'}) stok kartı açıldı`);
    const created = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Bu stok kodu (SKU) zaten mevcut.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/:id/adjust', (req, res) => {
  const { id } = req.params;
  const { type, amount, reason } = req.body; // type: 'in' | 'out'
  const qty = Math.abs(parseInt(amount, 10));
  if (!qty || qty <= 0) {
    return res.status(400).json({ error: 'Geçerli bir miktar giriniz.' });
  }

  const item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  if (!item) return res.status(404).json({ error: 'Stok kalemi bulunamadı.' });

  if (type === 'out' && item.quantity < qty) {
    return res.status(400).json({ error: `Yetersiz stok! Mevcut: ${item.quantity} ${item.unit}` });
  }

  const newQty = type === 'in' ? item.quantity + qty : item.quantity - qty;
  db.prepare(`
    UPDATE inventory_items SET quantity = ?, updated_at = datetime('now', 'localtime') WHERE id = ?
  `).run(newQty, id);

  const noteText = reason ? ` — ${reason}` : '';
  const verb = type === 'in' ? 'giriş' : 'çıkış';
  logActivity(
    type === 'in' ? 'stock_in' : 'stock_out',
    item.sku,
    `${item.name}: ${qty} ${item.unit} stok ${verb} yapıldı (Yeni stok: ${newQty})${noteText}`
  );

  const updated = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  res.json(updated);
});

// ---- MAINTENANCE (BAKIM & ARIZA) ----
app.get('/api/maintenance', (req, res) => {
  const rows = db.prepare(`
    SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.location AS asset_location
    FROM maintenance_records m
    JOIN assets a ON a.id = m.asset_id
    ORDER BY CASE WHEN m.status != 'completed' THEN 0 ELSE 1 END, m.id DESC
  `).all();
  res.json(rows);
});

app.post('/api/maintenance', (req, res) => {
  const { asset_id, issue, vendor, cost, notes } = req.body;
  if (!asset_id || !issue || !vendor) {
    return res.status(400).json({ error: 'Demirbaş, arıza açıklaması ve servis firması zorunludur.' });
  }
  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const today = new Date().toISOString().slice(0, 10);
  const info = db.prepare(`
    INSERT INTO maintenance_records (asset_id, issue, vendor, cost, status, opened_date, notes)
    VALUES (?, ?, ?, ?, 'in_progress', ?, ?)
  `).run(asset_id, issue.trim(), vendor.trim(), Number(cost) || 0, today, (notes || '').trim());

  db.prepare(`UPDATE assets SET status = 'maintenance' WHERE id = ?`).run(asset_id);
  logActivity('maintenance_open', asset.code, `${asset.name} bakıma alındı (${vendor.trim()}): ${issue.trim()}`);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/maintenance/:id/complete', (req, res) => {
  const { id } = req.params;
  const { cost, notes } = req.body;
  const record = db.prepare(`
    SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.assigned_employee_id
    FROM maintenance_records m
    JOIN assets a ON a.id = m.asset_id
    WHERE m.id = ?
  `).get(id);

  if (!record) return res.status(404).json({ error: 'Bakım kaydı bulunamadı.' });
  const today = new Date().toISOString().slice(0, 10);

  db.prepare(`
    UPDATE maintenance_records
    SET status = 'completed', completed_date = ?, cost = ?, notes = CASE WHEN ? != '' THEN ? ELSE notes END
    WHERE id = ?
  `).run(today, cost !== undefined ? Number(cost) : record.cost, notes || '', notes || '', id);

  const nextStatus = record.assigned_employee_id ? 'assigned' : 'available';
  db.prepare('UPDATE assets SET status = ? WHERE id = ?').run(nextStatus, record.asset_id);

  logActivity('maintenance_done', record.asset_code, `${record.asset_name} bakımı tamamlandı ve tekrar kullanıma alındı`);
  res.json({ ok: true });
});

// ---- ACTIVITY LOGS & CSV EXPORT ----
app.get('/api/logs', (req, res) => {
  const rows = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 100').all();
  res.json(rows);
});

app.get('/api/export/assets.csv', (req, res) => {
  const rows = db.prepare(`
    SELECT a.code, a.name, a.category, a.brand, a.model, a.serial_number,
           a.purchase_date, a.purchase_price, a.location, a.status,
           COALESCE(e.full_name, '-') AS assigned_to
    FROM assets a
    LEFT JOIN employees e ON e.id = a.assigned_employee_id
    ORDER BY a.id ASC
  `).all();

  const header = 'Kod,Demirbaş Adı,Kategori,Marka,Model,Seri No,Alım Tarihi,Alım Fiyatı (TL),Konum,Durum,Zimmetli Kişi';
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [r.code, r.name, r.category, r.brand, r.model, r.serial_number, r.purchase_date, r.purchase_price, r.location, r.status, r.assigned_to]
      .map(escape)
      .join(',')
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="demirbas-envanter.csv"');
  res.send('\uFEFF' + [header, ...lines].join('\n'));
});

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Envanter Yönetim API çalışıyor: http://localhost:${PORT}`);
});
