require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {
  db,
  dbPath,
  initDb,
  logActivity,
  calcDepreciation,
  hashPassword,
  verifyPassword,
  defaultImageForCategory
} = require('./db');
const { sendOtpEmail, sendNotificationEmail, getMailMode } = require('./mailer');

const app = express();
const PORT = process.env.PORT || 3001;

const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', async (req, res) => {
  res.json({ ok: true, service: 'varlikpro', node: process.version });
});

const PLAN_LIMITS = {
  starter: { name: 'Başlangıç', price: 490, maxAssets: 25, maxUsers: 2 },
  pro: { name: 'Profesyonel', price: 1490, maxAssets: 250, maxUsers: 15 },
  enterprise: { name: 'Kurumsal', price: 3990, maxAssets: null, maxUsers: null },
};

function normalizePlan(p) {
  return p === 'starter' || p === 'pro' || p === 'enterprise' ? p : 'pro';
}

async function getActivePlan(user) {
  if (user?.plan && PLAN_LIMITS[user.plan]) return user.plan;
  const settings = await getSettingsMap();
  return normalizePlan(settings.org_plan);
}

function getCompanyId(req) {
  return req.user?.company_id || 'default';
}

async function notifyCompanyAdmins(companyId, { subject, heading, bodyLines = [] }) {
  try {
    const admins = await db
      .prepare("SELECT email, full_name FROM users WHERE role = 'admin' AND COALESCE(company_id, 'default') = ?")
      .all(companyId || 'default');
    for (const adm of admins) {
      sendNotificationEmail({
        to: adm.email,
        fullName: adm.full_name,
        subject,
        heading,
        bodyLines
      }).catch(() => {});
    }
  } catch {
    // ignore email failure
  }
}

async function getSessionUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return await db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.company_name, COALESCE(u.company_id, 'default') AS company_id, u.title, COALESCE(u.plan, 'pro') AS plan, COALESCE(u.phone, '') AS phone
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
}

async function requireAdmin(req, res, next) {
  const user = req.user || await getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Oturum açmanız gerekiyor.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Bu işlem için Yönetici (Admin) yetkisi gereklidir.' });
  }
  req.user = user;
  next();
}

const PUBLIC_API_EXACT = new Set([
  '/health',
  '/public-config',
  '/auth/register',
  '/auth/login',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/demo',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/logout',
]);

app.use('/api', async (req, res, next) => {
  if (
    PUBLIC_API_EXACT.has(req.path) ||
    req.path.startsWith('/public/asset/') ||
    (req.path === '/contact' && req.method === 'POST')
  ) {
    return next();
  }
  const user = await getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Oturum açmanız gerekiyor.' });
  }
  req.user = user;
  next();
});

async function getActor(req) {
  const user = req.user || await getSessionUser(req);
  return user?.full_name || 'Arda Kaya';
}

async function getSettingsMap() {
  const rows = await db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

async function getMaintenanceCostMap() {
  const rows = await db
    .prepare('SELECT asset_id, COALESCE(SUM(cost), 0) AS total FROM maintenance_records GROUP BY asset_id')
    .all();
  return new Map(rows.map((r) => [r.asset_id, r.total]));
}

function hashOtpCode(challengeId, code) {
  return crypto.createHash('sha256').update(`${challengeId}:${String(code).trim()}`).digest('hex');
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function generateInviteCode() {
  return `VP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function ensureInviteCode(companyId = 'default') {
  const cid = companyId || 'default';
  const row = await db.prepare('SELECT id, invite_code FROM companies WHERE id = ?').get(cid);
  if (row?.invite_code && String(row.invite_code).trim()) {
    return String(row.invite_code).trim().toUpperCase();
  }
  const code = generateInviteCode();
  if (row) {
    await db.prepare('UPDATE companies SET invite_code = ? WHERE id = ?').run(code, cid);
  } else {
    const s = await getSettingsMap();
    await db
      .prepare('INSERT OR IGNORE INTO companies (id, name, invite_code, plan) VALUES (?, ?, ?, ?)')
      .run(cid, s.company_name || 'VarlıkPro Kurumsal A.Ş.', code, s.org_plan || 'pro');
  }
  return code;
}

// ---- AUTHENTICATION (WITH 6-DIGIT EMAIL OTP) ----
app.post('/api/auth/register', async (req, res) => {
  try {
    const { full_name, email, password, company_name, title, plan, phone, role, invite_code } = req.body;
    if (!full_name || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Ad soyad, geçerli e-posta ve en az 6 karakterli şifre zorunludur.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'Bu e-posta adresi ile zaten bir hesap kayıtlı.' });
    }

    const chosenRole = role === 'staff' ? 'staff' : 'admin';
    const settingsMap = await getSettingsMap();
    let targetCompanyId = '';
    let company = (company_name || settingsMap.company_name || 'VarlıkPro Kurumsal A.Ş.').trim();

    if (chosenRole === 'staff') {
      const providedCode = String(invite_code || '').trim().toUpperCase();
      if (!providedCode) {
        return res.status(403).json({
          error: 'Personel kaydı için Şirket Davet Kodu zorunludur.'
        });
      }
      await ensureInviteCode('default');
      const matchedCompany = await db
        .prepare('SELECT id, name FROM companies WHERE UPPER(invite_code) = ?')
        .get(providedCode);
      if (!matchedCompany) {
        return res.status(403).json({
          error: 'Geçersiz Şirket Davet Kodu. Lütfen şirket yöneticinizden güncel davet kodunu alın.'
        });
      }
      targetCompanyId = matchedCompany.id;
      company = matchedCompany.name;
    } else {
      targetCompanyId = `cmp_${crypto.randomBytes(6).toString('hex')}`;
    }

    const challengeId = crypto.randomBytes(24).toString('hex');
    const code = generateOtpCode();
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000;
    const chosenPlan = normalizePlan(plan);

    const payload = {
      full_name: full_name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password_hash: hashPassword(password),
      role: chosenRole,
      company_id: targetCompanyId,
      company_name: company,
      title: (title || (chosenRole === 'admin' ? 'Yönetici' : 'Personel')).trim(),
      plan: chosenPlan
    };

    await db.prepare(
      `INSERT INTO otp_codes (challenge_id, purpose, email, code_hash, payload_json, attempts, expires_at, last_sent_at, used)
       VALUES (?, 'register', ?, ?, ?, 0, ?, ?, 0)`
    ).run(challengeId, cleanEmail, hashOtpCode(challengeId, code), JSON.stringify(payload), expiresAt, now);

    const mailResult = await sendOtpEmail({
      to: cleanEmail,
      code,
      purpose: 'register',
      fullName: payload.full_name
    });

    res.status(200).json({
      otpRequired: true,
      purpose: 'register',
      challengeId,
      email: cleanEmail,
      expiresInSeconds: 300,
      mailMode: mailResult.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    const identifier = String(email || phone || '').trim();
    if (!identifier || !password) return res.status(400).json({ error: 'E-posta/telefon ve şifre gereklidir.' });

    const normDigits = (v) => String(v || '').replace(/[\s\-()+]/g, '');
    const cleanEmail = identifier.toLowerCase();
    const cleanDigits = normDigits(phone || identifier);

    let row = await db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(cleanEmail);
    if (!row && cleanDigits.length >= 7) {
      const allUsers = await db.prepare('SELECT * FROM users').all();
      row = allUsers.find((u) => normDigits(u.phone) && normDigits(u.phone).endsWith(cleanDigits.slice(-10))) || null;
    }
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'E-posta/telefon veya şifre hatalı.' });
    }
    if (row.approval_status === 'pending') {
      return res.status(403).json({
        error: 'Personel hesabınız henüz şirket yöneticisi tarafından onaylanmadı. Onay sonrası giriş yapabilirsiniz.'
      });
    }
    if (row.approval_status === 'rejected') {
      return res.status(403).json({
        error: 'Personel kayıt başvurunuz şirket yöneticisi tarafından reddedildi.'
      });
    }
    if (phone && !row.phone) {
      await db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(String(phone).trim(), row.id);
    }

    const challengeId = crypto.randomBytes(24).toString('hex');
    const code = generateOtpCode();
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000;

    await db.prepare(
      `INSERT INTO otp_codes (challenge_id, purpose, email, code_hash, payload_json, attempts, expires_at, last_sent_at, used)
       VALUES (?, 'login', ?, ?, ?, 0, ?, ?, 0)`
    ).run(challengeId, row.email, hashOtpCode(challengeId, code), JSON.stringify({ user_id: row.id }), expiresAt, now);

    const mailResult = await sendOtpEmail({
      to: row.email,
      code,
      purpose: 'login',
      fullName: row.full_name
    });

    res.status(200).json({
      otpRequired: true,
      purpose: 'login',
      challengeId,
      email: row.email,
      expiresInSeconds: 300,
      mailMode: mailResult.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const { challengeId, code } = req.body;
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!challengeId || !/^\d{6}$/.test(cleanCode)) {
    return res.status(400).json({ error: 'Lütfen 6 haneli sayısal doğrulama kodunu eksiksiz girin.' });
  }

  const record = await db.prepare('SELECT * FROM otp_codes WHERE challenge_id = ?').get(challengeId);
  if (!record || record.used) {
    return res.status(400).json({ error: 'Doğrulama oturumu geçersiz veya daha önce kullanılmış.' });
  }
  if (Date.now() > record.expires_at) {
    return res.status(400).json({ error: 'Doğrulama kodunun süresi doldu. Lütfen yeni kod isteyin.' });
  }
  if (record.attempts >= 5) {
    return res.status(429).json({ error: 'Çok fazla hatalı deneme yapıldı. Lütfen yeniden giriş/kayıt başlatın.' });
  }

  const expected = Buffer.from(record.code_hash, 'hex');
  const actual = Buffer.from(hashOtpCode(challengeId, cleanCode), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    const nextAttempts = record.attempts + 1;
    await db.prepare('UPDATE otp_codes SET attempts = ? WHERE id = ?').run(nextAttempts, record.id);
    const remaining = Math.max(0, 5 - nextAttempts);
    return res.status(401).json({
      error: remaining > 0
        ? `Doğrulama kodu hatalı. Kalan deneme hakkı: ${remaining}`
        : 'Çok fazla hatalı deneme yapıldı. Lütfen yeni kod isteyin.'
    });
  }

  const payload = JSON.parse(record.payload_json);
  let userId;

  if (record.purpose === 'register') {
    const dup = await db.prepare('SELECT id FROM users WHERE email = ?').get(payload.email);
    if (dup) {
      await db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);
      return res.status(409).json({ error: 'Bu e-posta adresi ile zaten bir hesap kayıtlı.' });
    }
    const existingUsersCount = (await db.prepare('SELECT COUNT(*) AS c FROM users').get()).c;
    const assignedRole = payload.role === 'staff' ? 'staff' : 'admin';
    const approvalStatus = assignedRole === 'staff' ? 'pending' : 'approved';
    const userPlan = normalizePlan(payload.plan);
    const targetCompanyId = payload.company_id || (existingUsersCount === 0 ? 'default' : `cmp_${crypto.randomBytes(6).toString('hex')}`);

    if (assignedRole === 'admin') {
      await db
        .prepare('INSERT OR IGNORE INTO companies (id, name, invite_code, plan) VALUES (?, ?, ?, ?)')
        .run(targetCompanyId, payload.company_name, generateInviteCode(), userPlan);
    }

    const info = await db
      .prepare('INSERT INTO users (full_name, email, password_hash, role, approval_status, company_id, company_name, title, plan, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(payload.full_name, payload.email, payload.password_hash, assignedRole, approvalStatus, targetCompanyId, payload.company_name, payload.title, userPlan, payload.phone || '');
    userId = Number(info.lastInsertRowid);
    if (existingUsersCount === 0) {
      if (payload.company_name) {
        await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('company_name', ?)").run(payload.company_name);
      }
      await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_name', ?)").run(payload.full_name);
      await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('org_plan', ?)").run(userPlan);
    }
    await ensureInviteCode(targetCompanyId);
    await logActivity(
      'auth',
      payload.full_name,
      assignedRole === 'staff'
        ? `${payload.full_name} (${payload.email}) personel hesabı için yönetici onayı bekliyor`
        : `${payload.full_name} e-posta doğrulamasıyla Kurucu Yönetici hesabı oluşturdu (${PLAN_LIMITS[userPlan].name} Paketi)`,
      payload.full_name
    );

    if (approvalStatus === 'pending') {
      await db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);
      notifyCompanyAdmins(targetCompanyId, {
        subject: `VarlıkPro · Yeni Personel Başvurusu: ${payload.full_name}`,
        heading: `${payload.full_name} personel hesabı için onayınızı bekliyor`,
        bodyLines: [
          `E-posta: ${payload.email}`,
          `Şirket: ${payload.company_name}`,
          'Yönetim > Kullanıcılar sayfasından başvuruyu onaylayabilir veya reddedebilirsiniz.'
        ]
      });
      return res.json({
        pendingApproval: true,
        message: 'E-postanız doğrulandı! Personel hesabınız şirket yöneticinizin onayına gönderildi. Onaylandıktan sonra giriş yapabilirsiniz.'
      });
    }
  } else {
    userId = Number(payload.user_id);
  }

  await db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);
  const token = crypto.randomBytes(32).toString('hex');
  await db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  const user = await db.prepare("SELECT id, full_name, email, role, company_name, title, COALESCE(plan, 'pro') AS plan, COALESCE(phone, '') AS phone FROM users WHERE id = ?").get(userId);
  res.json({ token, user });
});

app.post('/api/auth/resend-otp', async (req, res) => {
  try {
    const { challengeId } = req.body;
    const record = await db.prepare('SELECT * FROM otp_codes WHERE challenge_id = ?').get(challengeId);
    if (!record || record.used) {
      return res.status(400).json({ error: 'Geçersiz doğrulama oturumu.' });
    }
    const now = Date.now();
    const waitSec = Math.ceil((record.last_sent_at + 30_000 - now) / 1000);
    if (waitSec > 0) {
      return res.status(429).json({ error: `Yeni kod istemek için ${waitSec} saniye bekleyin.` });
    }

    const code = generateOtpCode();
    const expiresAt = now + 5 * 60 * 1000;
    await db.prepare('UPDATE otp_codes SET code_hash = ?, attempts = 0, expires_at = ?, last_sent_at = ? WHERE id = ?').run(
      hashOtpCode(challengeId, code),
      expiresAt,
      now,
      record.id
    );

    const payload = JSON.parse(record.payload_json);
    let fullName = payload.full_name;
    if (!fullName && payload.user_id) {
      const u = await db.prepare('SELECT full_name FROM users WHERE id = ?').get(payload.user_id);
      fullName = u?.full_name;
    }

    const mailResult = await sendOtpEmail({
      to: record.email,
      code,
      purpose: record.purpose,
      fullName
    });

    res.json({
      ok: true,
      expiresInSeconds: 300,
      mailMode: mailResult.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function isDemoEnabled() {
  return false;
}

app.get('/api/public-config', async (req, res) => {
  const s = await getSettingsMap();
  const userCount = (await db.prepare('SELECT COUNT(*) AS c FROM users').get()).c;
  res.json({
    demoEnabled: await isDemoEnabled(),
    companyName: s.company_name || 'VarlıkPro',
    companyLogoUrl: s.company_logo_url || '',
    hasUsers: userCount > 0
  });
});

// Public QR asset lookup (safe non-sensitive fields only)
app.get('/api/public/asset/:code', async (req, res) => {
  const code = decodeURIComponent(String(req.params.code || '')).trim();
  if (!code) return res.status(400).json({ error: 'Geçersiz demirbaş kodu.' });
  const row = await db
    .prepare(
      `SELECT a.code, a.name, a.category, a.brand, a.model, a.serial_number, a.tag_code,
              a.branch, a.location, a.status, a.warranty_end, e.full_name AS assigned_employee_name
       FROM assets a
       LEFT JOIN employees e ON e.id = a.assigned_employee_id
       WHERE UPPER(a.code) = UPPER(?) OR UPPER(a.tag_code) = UPPER(?)
       LIMIT 1`
    )
    .get(code, code);
  if (!row) return res.status(404).json({ error: 'Bu QR koduna ait bir demirbaş bulunamadı.' });
  const s = await getSettingsMap();
  res.json({
    ...row,
    company_name: s.company_name || 'VarlıkPro Kurumsal A.Ş.',
    company_logo_url: s.company_logo_url || ''
  });
});

// Dedicated instant demo login ONLY when demo mode is enabled
app.post('/api/auth/demo', async (req, res) => {
  if (!await isDemoEnabled()) {
    return res.status(403).json({ error: 'Demo modu yönetici tarafından kapatılmıştır. Lütfen e-posta ve şifrenizle giriş yapın.' });
  }
  const role = req.body?.role === 'staff' ? 'staff' : 'admin';
  const row = await db
    .prepare("SELECT id, full_name, email, role, company_name, title, COALESCE(plan, 'enterprise') AS plan FROM users WHERE role = ? ORDER BY id ASC LIMIT 1")
    .get(role);
  if (!row) return res.status(404).json({ error: 'Demo hesabı bulunamadı.' });
  const token = crypto.randomBytes(32).toString('hex');
  await db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, row.id);
  res.json({ token, user: row });
});

// ---- FORGOT PASSWORD & RESET (VIA 6-DIGIT GMAIL OTP) ----
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!cleanEmail) return res.status(400).json({ error: 'Lütfen kayıtlı e-posta adresinizi girin.' });

    const user = await db.prepare('SELECT id, full_name, email FROM users WHERE email = ?').get(cleanEmail);
    if (!user) {
      return res.status(404).json({ error: 'Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.' });
    }

    const challengeId = crypto.randomBytes(24).toString('hex');
    const code = generateOtpCode();
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000;

    await db.prepare(
      `INSERT INTO otp_codes (challenge_id, purpose, email, code_hash, payload_json, attempts, expires_at, last_sent_at, used)
       VALUES (?, 'reset', ?, ?, ?, 0, ?, ?, 0)`
    ).run(challengeId, user.email, hashOtpCode(challengeId, code), JSON.stringify({ user_id: user.id }), expiresAt, now);

    const mailResult = await sendOtpEmail({
      to: user.email,
      code,
      purpose: 'reset',
      fullName: user.full_name
    });

    res.json({
      otpRequired: true,
      purpose: 'reset',
      challengeId,
      email: user.email,
      expiresInSeconds: 300,
      mailMode: mailResult.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { challengeId, code, new_password } = req.body;
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!challengeId || !/^\d{6}$/.test(cleanCode)) {
    return res.status(400).json({ error: 'Lütfen 6 haneli doğrulama kodunu eksiksiz girin.' });
  }
  if (!new_password || String(new_password).length < 6) {
    return res.status(400).json({ error: 'Yeni şifreniz en az 6 karakter olmalıdır.' });
  }

  const record = await db.prepare("SELECT * FROM otp_codes WHERE challenge_id = ? AND purpose = 'reset'").get(challengeId);
  if (!record || record.used) return res.status(400).json({ error: 'Geçersiz veya kullanılmış sıfırlama kodu.' });
  if (Date.now() > record.expires_at) return res.status(400).json({ error: 'Kodun süresi doldu. Yeni kod isteyin.' });
  if (record.attempts >= 5) return res.status(429).json({ error: 'Çok fazla hatalı deneme yapıldı.' });

  const expected = Buffer.from(record.code_hash, 'hex');
  const actual = Buffer.from(hashOtpCode(challengeId, cleanCode), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    const nextAttempts = record.attempts + 1;
    await db.prepare('UPDATE otp_codes SET attempts = ? WHERE id = ?').run(nextAttempts, record.id);
    return res.status(401).json({ error: `Doğrulama kodu hatalı. Kalan deneme hakkı: ${Math.max(0, 5 - nextAttempts)}` });
  }

  const { user_id } = JSON.parse(record.payload_json);
  await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(new_password)), user_id);
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user_id);
  await db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(record.id);

  const user = await db.prepare('SELECT full_name FROM users WHERE id = ?').get(user_id);
  await logActivity('auth', user?.full_name || 'Kullanıcı', 'Şifre e-posta doğrulamasıyla sıfırlandı', user?.full_name || 'Kullanıcı');
  res.json({ ok: true });
});

// ---- PROFILE & CHANGE PASSWORD ----
app.put('/api/auth/profile', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Oturum gerekli.' });
  const { full_name, title, company_name } = req.body;
  if (!full_name || !full_name.trim()) return res.status(400).json({ error: 'Ad soyad boş bırakılamaz.' });

  await db.prepare('UPDATE users SET full_name = ?, title = ?, company_name = ? WHERE id = ?').run(
    full_name.trim(),
    (title || user.title || '').trim(),
    (company_name || user.company_name || '').trim(),
    user.id
  );
  const updated = await db.prepare('SELECT id, full_name, email, role, company_name, title FROM users WHERE id = ?').get(user.id);
  res.json({ user: updated });
});

app.post('/api/auth/change-password', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Oturum gerekli.' });
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password || String(new_password).length < 6) {
    return res.status(400).json({ error: 'Mevcut şifre ve en az 6 karakterli yeni şifre zorunludur.' });
  }
  const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
  if (!row || !verifyPassword(String(current_password), row.password_hash)) {
    return res.status(401).json({ error: 'Mevcut şifreniz hatalı.' });
  }
  await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(new_password)), user.id);
  await logActivity('auth', user.full_name, 'Hesap şifresi güncellendi', user.full_name);
  res.json({ ok: true });
});

// ---- ADMIN USER MANAGEMENT (KULLANICILAR & YETKİLER) ----
app.get('/api/users', requireAdmin, async (req, res) => {
  const cid = getCompanyId(req);
  const rows = await db
    .prepare("SELECT id, full_name, email, role, COALESCE(approval_status, 'approved') AS approval_status, company_name, title, created_at FROM users WHERE COALESCE(company_id, 'default') = ? ORDER BY CASE WHEN COALESCE(approval_status, 'approved') = 'pending' THEN 0 WHEN role = 'admin' THEN 1 ELSE 2 END, id DESC")
    .all(cid);
  res.json(rows);
});

app.post('/api/users/:id/approve', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const cid = getCompanyId(req);
  const target = await db.prepare("SELECT * FROM users WHERE id = ? AND COALESCE(company_id, 'default') = ?").get(id, cid);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  await db.prepare("UPDATE users SET approval_status = 'approved' WHERE id = ?").run(id);
  await logActivity('auth', target.full_name, `${target.full_name} (${target.email}) personel başvurusu onaylandı`, await getActor(req));
  sendNotificationEmail({
    to: target.email,
    fullName: target.full_name,
    subject: 'VarlıkPro · Hesabınız Onaylandı',
    heading: 'Personel hesabınız onaylandı!',
    bodyLines: [
      `${target.company_name} yöneticiniz hesabınızı onayladı.`,
      'Artık e-posta ve şifrenizle sisteme giriş yapabilirsiniz.'
    ]
  }).catch(() => {});
  res.json(await db.prepare("SELECT id, full_name, email, role, COALESCE(approval_status, 'approved') AS approval_status, company_name, title, created_at FROM users WHERE id = ?").get(id));
});

app.post('/api/users/:id/reject', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const cid = getCompanyId(req);
  const target = await db.prepare("SELECT * FROM users WHERE id = ? AND COALESCE(company_id, 'default') = ?").get(id, cid);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (target.role === 'admin') {
    return res.status(400).json({ error: 'Yönetici hesabı reddedilemez.' });
  }
  await db.prepare("UPDATE users SET approval_status = 'rejected' WHERE id = ?").run(id);
  await logActivity('auth', target.full_name, `${target.full_name} (${target.email}) personel başvurusu reddedildi`, await getActor(req));
  sendNotificationEmail({
    to: target.email,
    fullName: target.full_name,
    subject: 'VarlıkPro · Personel Başvurusu Sonucu',
    heading: 'Personel başvurunuz onaylanmadı',
    bodyLines: [
      `${target.company_name} yöneticiniz başvurunuzu reddetti.`,
      'Bir hata olduğunu düşünüyorsanız şirket yöneticinizle iletişime geçebilirsiniz.'
    ]
  }).catch(() => {});
  res.json(await db.prepare("SELECT id, full_name, email, role, COALESCE(approval_status, 'approved') AS approval_status, company_name, title, created_at FROM users WHERE id = ?").get(id));
});

app.post('/api/users', requireAdmin, async (req, res) => {
  const activePlan = await getActivePlan(req.user);
  const limits = PLAN_LIMITS[activePlan];
  if (limits.maxUsers !== null) {
    const userCount = (await db.prepare('SELECT COUNT(*) AS c FROM users').get()).c;
    if (userCount >= limits.maxUsers) {
      return res.status(403).json({
        error: `${limits.name} paketiniz en fazla ${limits.maxUsers} kullanıcı destekler. Ayarlar > Paket & Abonelik bölümünden paketinizi yükseltebilirsiniz.`
      });
    }
  }
  const { full_name, email, password, role, title, company_name } = req.body;
  if (!full_name || !email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Ad soyad, e-posta ve en az 6 karakterli şifre zorunludur.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const exists = await db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (exists) {
    return res.status(409).json({ error: 'Bu e-posta adresi ile zaten bir kullanıcı mevcut.' });
  }
  const safeRole = role === 'admin' ? 'admin' : 'staff';
  const cid = getCompanyId(req);
  const company = (company_name || req.user?.company_name || (await getSettingsMap()).company_name || 'VarlıkPro Kurumsal A.Ş.').trim();
  const info = await db
    .prepare('INSERT INTO users (full_name, email, password_hash, role, company_id, company_name, title) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(full_name.trim(), cleanEmail, hashPassword(String(password)), safeRole, cid, company, (title || (safeRole === 'admin' ? 'Yönetici' : 'Personel')).trim());
  await logActivity('auth', full_name.trim(), `${full_name.trim()} (${cleanEmail}) yönetici tarafından ${safeRole === 'admin' ? 'Yönetici' : 'Personel'} olarak eklendi`, await getActor(req));
  res.status(201).json(await db.prepare('SELECT id, full_name, email, role, company_name, title, created_at FROM users WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/users/:id/role', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { role } = req.body;
  if (!['admin', 'staff'].includes(role)) return res.status(400).json({ error: 'Geçersiz rol.' });

  const target = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (target.role === 'admin' && role === 'staff') {
    const adminCount = (await db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get()).c;
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Sistemde en az bir Yönetici (Admin) bulunmalıdır.' });
    }
  }
  await db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  await logActivity('auth', target.full_name, `${target.full_name} yetkisi ${role === 'admin' ? 'Yönetici' : 'Personel'} olarak değiştirildi`, await getActor(req));
  res.json(await db.prepare('SELECT id, full_name, email, role, company_name, title, created_at FROM users WHERE id = ?').get(id));
});

app.delete('/api/users/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const current = await getSessionUser(req);
  if (current && current.id === id) {
    return res.status(400).json({ error: 'Kendi aktif hesabınızı silemezsiniz.' });
  }
  const target = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (target.role === 'admin') {
    const adminCount = (await db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get()).c;
    if (adminCount <= 1) return res.status(400).json({ error: 'Son yönetici hesabı silinemez.' });
  }
  await db.prepare('DELETE FROM users WHERE id = ?').run(id);
  await logActivity('auth', target.full_name, `${target.full_name} (${target.email}) hesabı silindi`, await getActor(req));
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Oturum bulunamadı.' });
  res.json({ user });
});

app.put('/api/auth/plan', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Oturum bulunamadı.' });
  const nextPlan = normalizePlan(req.body?.plan);
  await db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(nextPlan, user.id);
  if (user.role === 'admin') {
    await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('org_plan', ?)").run(nextPlan);
  }
  await logActivity('auth', user.full_name, `${user.full_name} abonelik paketini ${PLAN_LIMITS[nextPlan].name} (₺${PLAN_LIMITS[nextPlan].price}/ay) olarak güncelledi`, user.full_name);
  const updated = await db.prepare("SELECT id, full_name, email, role, company_name, title, COALESCE(plan, 'pro') AS plan FROM users WHERE id = ?").get(user.id);
  res.json({ user: updated });
});

app.post('/api/auth/logout', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) await db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.json({ ok: true });
});

// ---- PUBLIC WEBSITE CONTACT / DEMO REQUEST ----
app.post('/api/contact', async (req, res) => {
  const { full_name, company, email, message } = req.body;
  if (!full_name || !email) return res.status(400).json({ error: 'Ad soyad ve e-posta zorunludur.' });
  await db.prepare("INSERT INTO contact_requests (full_name, company, email, message, status) VALUES (?, ?, ?, ?, 'new')").run(
    full_name.trim(),
    (company || '-').trim(),
    email.trim(),
    (message || '').trim()
  );
  res.status(201).json({ ok: true });
});

app.get('/api/contact', requireAdmin, async (req, res) => {
  const rows = await db.prepare('SELECT * FROM contact_requests ORDER BY id DESC').all();
  res.json(rows);
});

app.put('/api/contact/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!['new', 'reviewed', 'replied'].includes(status)) {
    return res.status(400).json({ error: 'Geçersiz durum.' });
  }
  await db.prepare('UPDATE contact_requests SET status = ? WHERE id = ?').run(status, id);
  res.json(await db.prepare('SELECT * FROM contact_requests WHERE id = ?').get(id));
});

app.delete('/api/contact/:id', requireAdmin, async (req, res) => {
  await db.prepare('DELETE FROM contact_requests WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ---- PHOTO UPLOAD (Base64 -> Local File) ----
app.post('/api/upload', requireAdmin, async (req, res) => {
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
  // Persist smaller images directly as data URLs so they survive ephemeral cloud restarts
  const persistentUrl = String(dataUrl).length <= 550000 ? String(dataUrl) : `/uploads/${filename}`;
  res.status(201).json({ url: persistentUrl });
});

// ---- DOCUMENT / INVOICE UPLOAD (PDF / Image) ----
app.post('/api/upload-document', requireAdmin, async (req, res) => {
  const { dataUrl, fileName } = req.body;
  const match = String(dataUrl || '').match(/^data:(application\/pdf|image\/png|image\/jpeg|image\/jpg|image\/webp);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: 'Sadece PDF, PNG, JPG veya WebP belgeleri yüklenebilir.' });
  }
  const mime = match[1].toLowerCase();
  const ext = mime === 'application/pdf' ? 'pdf' : mime.split('/')[1].replace('jpeg', 'jpg');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 7 * 1024 * 1024) {
    return res.status(400).json({ error: 'Belge boyutu en fazla 7 MB olabilir.' });
  }
  const safeName = String(fileName || `belge.${ext}`).replace(/[^a-zA-Z0-9._-ğüşöçıİĞÜŞÖÇ ]/g, '').slice(0, 80);
  const stored = `doc-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, stored), buffer);
  res.status(201).json({ url: `/uploads/${stored}`, name: safeName || stored });
});

// ---- SETTINGS ----
app.get('/api/settings', async (req, res) => {
  const s = await getSettingsMap();
  const sessionUser = await getSessionUser(req);
  if (sessionUser?.role === 'admin') {
    s.staff_invite_code = await ensureInviteCode(sessionUser.company_id || 'default');
  } else {
    delete s.staff_invite_code;
  }
  res.json(s);
});

app.post('/api/settings/regenerate-invite-code', requireAdmin, async (req, res) => {
  const cid = getCompanyId(req);
  const nextCode = generateInviteCode();
  const exists = await db.prepare('SELECT id FROM companies WHERE id = ?').get(cid);
  if (exists) {
    await db.prepare('UPDATE companies SET invite_code = ? WHERE id = ?').run(nextCode, cid);
  } else {
    await db
      .prepare('INSERT OR IGNORE INTO companies (id, name, invite_code, plan) VALUES (?, ?, ?, ?)')
      .run(cid, req.user?.company_name || 'VarlıkPro Kurumsal A.Ş.', nextCode, req.user?.plan || 'pro');
  }
  await logActivity('settings_update', 'Davet Kodu', 'Şirket personel davet kodu yenilendi', await getActor(req));
  res.json({ staff_invite_code: nextCode });
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(req.body || {})) {
    await stmt.run(k, String(v ?? ''));
  }
  await logActivity('settings_update', 'Sistem', 'Kurum ayarları ve belge bilgileri güncellendi', await getActor(req));
  res.json(await getSettingsMap());
});

// ---- NOTIFICATIONS ----
app.get('/api/notifications', async (req, res) => {
  const assets = await db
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

  const lowStock = await db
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

  const openMaint = await db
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

  const licenses = await db.prepare('SELECT id, name, vendor, renewal_date, seats_used, seats_total FROM software_licenses').all();
  for (const l of licenses) {
    const end = new Date(l.renewal_date);
    if (isNaN(end.getTime())) continue;
    const days = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (days <= 60) {
      notifications.push({
        id: `lic-${l.id}`,
        type: days < 0 ? 'danger' : 'warning',
        category: 'Lisans',
        title: days < 0 ? `${l.name} süresi doldu` : `${l.name} yenilemesine ${days} gün`,
        detail: `${l.vendor} · ${l.seats_used}/${l.seats_total} koltuk · ${l.renewal_date}`,
        targetTab: 'licenses',
        targetId: l.id
      });
    }
  }

  const pendingReqs = await db.prepare("SELECT id, requester_name, title, urgency FROM requests WHERE status = 'pending'").all();
  for (const r of pendingReqs) {
    notifications.push({
      id: `req-${r.id}`,
      type: r.urgency === 'high' ? 'danger' : 'info',
      category: 'Talep',
      title: `Onay bekleyen talep: ${r.title}`,
      detail: `${r.requester_name} tarafından oluşturuldu`,
      targetTab: 'requests',
      targetId: r.id
    });
  }

  const newInquiries = await db.prepare("SELECT id, full_name, company FROM contact_requests WHERE status = 'new'").all();
  for (const q of newInquiries) {
    notifications.push({
      id: `ct-${q.id}`,
      type: 'info',
      category: 'Web İletişim',
      title: `Yeni iletişim talebi: ${q.full_name}`,
      detail: q.company && q.company !== '-' ? `${q.company} · Web sitesinden gönderildi` : 'Web sitesi iletişim formundan gönderildi',
      targetTab: 'users',
      targetId: q.id
    });
  }

  res.json(notifications);
});

// ---- GLOBAL SEARCH ----
app.get('/api/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ assets: [], employees: [], inventory: [] });
  const like = `%${q}%`;

  const assets = await db
    .prepare(
      `SELECT id, code, name, brand, serial_number, status, branch
       FROM assets
       WHERE code LIKE ? OR name LIKE ? OR brand LIKE ? OR serial_number LIKE ? OR invoice_no LIKE ?
       LIMIT 6`
    )
    .all(like, like, like, like, like);

  const employees = await db
    .prepare(
      `SELECT id, employee_no, full_name, department, branch, title
       FROM employees
       WHERE full_name LIKE ? OR employee_no LIKE ? OR department LIKE ? OR email LIKE ?
       LIMIT 5`
    )
    .all(like, like, like, like);

  const inventory = await db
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
app.get('/api/dashboard', async (req, res) => {
  const branch = req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : null;
  const branchWhere = branch ? 'WHERE branch = ?' : '';
  const branchParams = branch ? [branch] : [];

  const assets = await db.prepare(`SELECT * FROM assets ${branchWhere}`).all(...branchParams);
  const maintCostMap = await getMaintenanceCostMap();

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

  const byDepartment = await db
    .prepare(
      `SELECT e.department, COUNT(a.id) AS count, COALESCE(SUM(a.purchase_price), 0) AS value
       FROM assets a JOIN employees e ON e.id = a.assigned_employee_id
       WHERE a.status = 'assigned' ${branch ? 'AND a.branch = ?' : ''}
       GROUP BY e.department ORDER BY value DESC`
    )
    .all(...branchParams);

  const inventoryStats = await db
    .prepare(
      `SELECT COUNT(*) AS totalItems, COALESCE(SUM(quantity), 0) AS totalUnits,
              COALESCE(SUM(quantity * unit_price), 0) AS inventoryValue,
              COALESCE(SUM(CASE WHEN quantity <= min_quantity THEN 1 ELSE 0 END), 0) AS lowStockCount
       FROM inventory_items ${branchWhere}`
    )
    .get(...branchParams);

  const lowStockItems = await db
    .prepare(
      `SELECT * FROM inventory_items
       WHERE quantity <= min_quantity ${branch ? 'AND branch = ?' : ''}
       ORDER BY (quantity - min_quantity) ASC`
    )
    .all(...branchParams);

  const activeMaintenance = await db
    .prepare(
      `SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.branch AS asset_branch
       FROM maintenance_records m JOIN assets a ON a.id = m.asset_id
       WHERE m.status != 'completed' ${branch ? 'AND a.branch = ?' : ''}
       ORDER BY CASE WHEN m.priority = 'high' THEN 0 ELSE 1 END, m.id DESC`
    )
    .all(...branchParams);

  const recentLogs = await db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8').all();

  const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const monthBuckets = [];
  const nowDate = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthBuckets.push({
      key,
      month: `${TR_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      demirbas: 0,
      bakim: 0
    });
  }
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
  for (const a of assets) {
    const k = String(a.purchase_date || '').slice(0, 7);
    const b = bucketMap.get(k);
    if (b) b.demirbas += Number(a.purchase_price) || 0;
  }
  for (const m of activeMaintenance) {
    const k = String(m.opened_date || '').slice(0, 7);
    const b = bucketMap.get(k);
    if (b) b.bakim += Number(m.cost) || 0;
  }
  const monthlySpend = monthBuckets.map(({ month, demirbas, bakim }) => ({
    month,
    demirbas: Math.round(demirbas),
    bakim: Math.round(bakim)
  }));

  const branches = (await db.prepare('SELECT DISTINCT branch FROM assets ORDER BY branch ASC').all()).map((r) => r.branch);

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
app.get('/api/employees', async (req, res) => {
  const cid = getCompanyId(req);
  const rows = await db
    .prepare(
      `SELECT e.*, COUNT(a.id) AS asset_count, COALESCE(SUM(a.purchase_price), 0) AS assigned_value
       FROM employees e
       LEFT JOIN assets a ON a.assigned_employee_id = e.id AND a.status = 'assigned'
       WHERE COALESCE(e.company_id, 'default') = ?
       GROUP BY e.id ORDER BY e.full_name ASC`
    )
    .all(cid);
  res.json(rows);
});

app.post('/api/employees', requireAdmin, async (req, res) => {
  try {
    const cid = getCompanyId(req);
    const { employee_no, full_name, department, branch, title, email, phone } = req.body;
    if (!full_name || !department || !title || !email) {
      return res.status(400).json({ error: 'Ad soyad, departman, unvan ve e-posta zorunludur.' });
    }
    const nextNum = (await db.prepare('SELECT COALESCE(MAX(id), 0) + 101 AS n FROM employees').get()).n;
    const empNo = (employee_no || '').trim() || `PRS-${nextNum}`;

    const info = await db
      .prepare('INSERT INTO employees (employee_no, full_name, department, branch, title, email, phone, company_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(empNo, full_name.trim(), department.trim(), (branch || 'İstanbul Merkez').trim(), title.trim(), email.trim(), (phone || '').trim(), cid);

    await logActivity('employee_create', empNo, `${full_name.trim()} (${department.trim()}) personel olarak eklendi`, await getActor(req));
    res.status(201).json(await db.prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid));
  } catch {
    res.status(409).json({ error: 'Sicil numarası zaten kullanımda.' });
  }
});

app.put('/api/employees/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Personel bulunamadı.' });
    const { employee_no, full_name, department, branch, title, email, phone } = req.body;
    if (!full_name || !department || !title || !email) {
      return res.status(400).json({ error: 'Ad soyad, departman, unvan ve e-posta zorunludur.' });
    }
    await db.prepare(
      'UPDATE employees SET employee_no = ?, full_name = ?, department = ?, branch = ?, title = ?, email = ?, phone = ? WHERE id = ?'
    ).run(
      (employee_no || existing.employee_no).trim(),
      full_name.trim(),
      department.trim(),
      (branch || existing.branch).trim(),
      title.trim(),
      email.trim(),
      (phone ?? existing.phone).trim(),
      id
    );
    await logActivity('employee_update', existing.employee_no, `${full_name.trim()} personel bilgileri güncellendi`, await getActor(req));
    res.json(await db.prepare('SELECT * FROM employees WHERE id = ?').get(id));
  } catch {
    res.status(409).json({ error: 'Sicil numarası başka bir personelde kayıtlı.' });
  }
});

app.delete('/api/employees/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Personel bulunamadı.' });
  const activeAssets = (await db.prepare("SELECT COUNT(*) AS c FROM assets WHERE assigned_employee_id = ? AND status = 'assigned'").get(id)).c;
  if (activeAssets > 0) {
    return res.status(400).json({ error: `Bu personelin üzerinde ${activeAssets} adet aktif zimmetli demirbaş bulunuyor. Önce zimmetleri iade alın.` });
  }
  await db.prepare('DELETE FROM employees WHERE id = ?').run(id);
  await logActivity('employee_delete', existing.employee_no, `${existing.full_name} personel listesinden silindi`, await getActor(req));
  res.json({ ok: true });
});

app.post('/api/employees/:id/offboard', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Personel bulunamadı.' });

  const activeRows = await db
    .prepare(
      `SELECT z.id, z.asset_id, a.code AS asset_code, a.name AS asset_name
       FROM assignments z JOIN assets a ON a.id = z.asset_id
       WHERE z.employee_id = ? AND z.status = 'active'`
    )
    .all(id);

  const today = new Date().toISOString().slice(0, 10);
  const note = String(req.body?.notes || 'İşten çıkış kontrol listesiyle toplu iade alındı').trim();

  for (const row of activeRows) {
    await db.prepare(
      "UPDATE assignments SET status = 'returned', returned_date = ?, condition_on_return = 'İşten Çıkış İadesi', notes = CASE WHEN ? != '' THEN ? ELSE notes END WHERE id = ?"
    ).run(today, note, note, row.id);
    await db.prepare("UPDATE assets SET status = 'available', assigned_employee_id = NULL WHERE id = ?").run(row.asset_id);
  }

  await logActivity(
    'return',
    existing.employee_no,
    `${existing.full_name} işten çıkış iadesi tamamlandı (${activeRows.length} demirbaş depoya alındı)`,
    await getActor(req)
  );
  res.json({ ok: true, returnedCount: activeRows.length });
});

// ---- ASSETS ----
app.get('/api/assets', async (req, res) => {
  const cid = getCompanyId(req);
  const { search, category, status, branch } = req.query;
  const conditions = ["COALESCE(a.company_id, 'default') = ?"];
  const params = [cid];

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
  const rows = await db
    .prepare(
      `SELECT a.*, e.full_name AS assigned_employee_name, e.department AS assigned_employee_department, e.employee_no AS assigned_employee_no
       FROM assets a LEFT JOIN employees e ON e.id = a.assigned_employee_id
       ${where} ORDER BY a.id DESC`
    )
    .all(...params);

  const maintCostMap = await getMaintenanceCostMap();
  res.json(rows.map((r) => ({ ...r, depreciation: calcDepreciation(r, maintCostMap.get(r.id) || 0) })));
});

app.get('/api/assets/by-code/:code', async (req, res) => {
  const raw = String(req.params.code || '').trim();
  const asset = await db.prepare('SELECT id, code, name FROM assets WHERE code = ? OR serial_number = ?').get(raw, raw);
  if (!asset) return res.status(404).json({ error: `"${raw}" kodlu demirbaş bulunamadı.` });
  res.json(asset);
});

app.get('/api/assets/:id', async (req, res) => {
  const id = Number(req.params.id);
  const cid = getCompanyId(req);
  const asset = await db
    .prepare(
      `SELECT a.*, e.full_name AS assigned_employee_name, e.department AS assigned_employee_department, e.title AS assigned_employee_title, e.email AS assigned_employee_email
       FROM assets a LEFT JOIN employees e ON e.id = a.assigned_employee_id WHERE a.id = ? AND COALESCE(a.company_id, 'default') = ?`
    )
    .get(id, cid);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const assignments = await db
    .prepare(
      `SELECT z.*, e.full_name AS employee_name, e.department AS employee_department
       FROM assignments z JOIN employees e ON e.id = z.employee_id WHERE z.asset_id = ? ORDER BY z.id DESC`
    )
    .all(id);
  const maintenance = await db.prepare('SELECT * FROM maintenance_records WHERE asset_id = ? ORDER BY id DESC').all(id);
  const logs = await db.prepare('SELECT * FROM activity_logs WHERE asset_id = ? OR entity_name = ? ORDER BY id DESC LIMIT 20').all(id, asset.code);

  const totalMaint = maintenance.reduce((acc, m) => acc + (Number(m.cost) || 0), 0);
  res.json({ ...asset, depreciation: calcDepreciation(asset, totalMaint), assignments, maintenance, logs });
});

app.post('/api/assets', requireAdmin, async (req, res) => {
  try {
    const activePlan = await getActivePlan(req.user);
    const limits = PLAN_LIMITS[activePlan];
    if (limits.maxAssets !== null) {
      const assetCount = (await db.prepare('SELECT COUNT(*) AS c FROM assets').get()).c;
      if (assetCount >= limits.maxAssets) {
        return res.status(403).json({
          error: `${limits.name} paketiniz en fazla ${limits.maxAssets} demirbaş destekler. Ayarlar > Paket & Abonelik bölümünden paketinizi yükseltebilirsiniz.`
        });
      }
    }
    const {
      code, name, category, brand, model, serial_number, image_url,
      purchase_date, purchase_price, useful_life_years, warranty_end,
      supplier, invoice_no, branch, location, tag_code, sim_or_plate, notes
    } = req.body;

    if (!name || !category || !brand || !serial_number || !location) {
      return res.status(400).json({ error: 'Ürün adı, kategori, marka, seri no ve lokasyon zorunludur.' });
    }

    const settings = await getSettingsMap();
    const prefix = settings.asset_prefix || 'DMB-2026';
    let finalCode = (code || '').trim();
    if (!finalCode) {
      const nextNum = (await db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM assets').get()).n;
      finalCode = `${prefix}-${String(nextNum).padStart(3, '0')}`;
    }

    const today = new Date().toISOString().slice(0, 10);
    const img = (image_url || '').trim() || defaultImageForCategory(category, name);

    const cid = getCompanyId(req);
    const info = await db
      .prepare(
        `INSERT INTO assets (
          code, name, category, brand, model, serial_number, image_url,
          purchase_date, purchase_price, useful_life_years, warranty_end,
          supplier, invoice_no, branch, location, tag_code, sim_or_plate, status, notes, company_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?)`
      )
      .run(
        finalCode, name.trim(), category.trim(), brand.trim(), (model || '-').trim(),
        serial_number.trim(), img, purchase_date || today, Number(purchase_price) || 0,
        Number(useful_life_years) || 4, warranty_end || '', (supplier || '').trim(),
        (invoice_no || '').trim(), (branch || 'İstanbul Merkez').trim(), location.trim(),
        (tag_code || '').trim(), (sim_or_plate || '').trim(), (notes || '').trim(), cid
      );

    const newId = Number(info.lastInsertRowid);
    await logActivity('asset_create', finalCode, `${name.trim()} (${brand.trim()}) envantere kaydedildi`, await getActor(req), newId);
    res.status(201).json(await db.prepare('SELECT * FROM assets WHERE id = ?').get(newId));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Bu demirbaş kodu veya seri numarası zaten kayıtlı.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/assets/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

    const f = req.body;
    await db.prepare(
      `UPDATE assets SET
        name = ?, category = ?, brand = ?, model = ?, serial_number = ?, image_url = ?,
        purchase_date = ?, purchase_price = ?, useful_life_years = ?, warranty_end = ?,
        supplier = ?, invoice_no = ?, branch = ?, location = ?, status = ?,
        tag_code = ?, sim_or_plate = ?, document_url = ?, document_name = ?, notes = ?
       WHERE id = ?`
    ).run(
      f.name ?? existing.name, f.category ?? existing.category, f.brand ?? existing.brand,
      f.model ?? existing.model, f.serial_number ?? existing.serial_number, f.image_url ?? existing.image_url,
      f.purchase_date ?? existing.purchase_date,
      f.purchase_price !== undefined ? Number(f.purchase_price) : existing.purchase_price,
      f.useful_life_years !== undefined ? Number(f.useful_life_years) : existing.useful_life_years,
      f.warranty_end ?? existing.warranty_end, f.supplier ?? existing.supplier,
      f.invoice_no ?? existing.invoice_no, f.branch ?? existing.branch,
      f.location ?? existing.location, f.status ?? existing.status,
      f.tag_code ?? existing.tag_code ?? '',
      f.sim_or_plate ?? existing.sim_or_plate ?? '',
      f.document_url ?? existing.document_url ?? '',
      f.document_name ?? existing.document_name ?? '',
      f.notes ?? existing.notes, id
    );

    await logActivity('asset_update', existing.code, `${f.name ?? existing.name} varlık kartı güncellendi`, await getActor(req), id);
    res.json(await db.prepare('SELECT * FROM assets WHERE id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/assets/:id/transfer', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { branch, location, note } = req.body;
  if (!branch || !location) {
    return res.status(400).json({ error: 'Hedef şube ve lokasyon zorunludur.' });
  }
  const existing = await db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const fromLabel = `${existing.branch} (${existing.location})`;
  const toLabel = `${String(branch).trim()} (${String(location).trim()})`;
  await db.prepare('UPDATE assets SET branch = ?, location = ? WHERE id = ?').run(
    String(branch).trim(),
    String(location).trim(),
    id
  );
  await logActivity(
    'transfer',
    existing.code,
    `${existing.name} transfer edildi: ${fromLabel} → ${toLabel}${note ? ` · ${String(note).trim()}` : ''}`,
    await getActor(req),
    id
  );
  res.json(await db.prepare('SELECT * FROM assets WHERE id = ?').get(id));
});

app.post('/api/assets/bulk', requireAdmin, async (req, res) => {
  const { ids, action } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'Kayıt seçilmedi.' });
  const numIds = ids.map(Number).filter(Boolean);
  if (action === 'retire') {
    const stmt = db.prepare("UPDATE assets SET status = 'retired', assigned_employee_id = NULL WHERE id = ?");
    const closeZ = db.prepare("UPDATE assignments SET status = 'returned', returned_date = date('now', 'localtime'), condition_on_return = 'Hurdaya Ayrıldı' WHERE asset_id = ? AND status = 'active'");
    for (const id of numIds) {
      await closeZ.run(id);
      await stmt.run(id);
    }
    await logActivity('asset_update', `${numIds.length} Demirbaş`, `${numIds.length} adet demirbaş hurda durumuna alındı`, await getActor(req));
  } else if (action === 'delete') {
    const stmt = db.prepare('DELETE FROM assets WHERE id = ?');
    for (const id of numIds) {
      await stmt.run(id);
    }
    await logActivity('asset_update', `${numIds.length} Demirbaş`, `${numIds.length} adet demirbaş toplu olarak silindi`, await getActor(req));
  }
  res.json({ ok: true, count: numIds.length });
});

app.delete('/api/assets/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });
  await db.prepare('DELETE FROM assets WHERE id = ?').run(id);
  await logActivity('asset_update', existing.code, `${existing.name} envanterden kalıcı olarak silindi`, await getActor(req));
  res.json({ ok: true });
});

// ---- ASSIGNMENTS ----
app.get('/api/assignments', async (req, res) => {
  const cid = getCompanyId(req);
  const isStaff = req.user?.role === 'staff';
  const rows = isStaff
    ? await db
        .prepare(
          `SELECT z.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.model AS asset_model,
                  a.serial_number AS asset_serial, a.category AS asset_category, a.purchase_price AS asset_price,
                  a.branch AS asset_branch, a.image_url AS asset_image,
                  e.employee_no AS employee_no, e.full_name AS employee_name, e.department AS employee_department,
                  e.title AS employee_title, e.email AS employee_email
           FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id
           WHERE COALESCE(a.company_id, 'default') = ?
             AND (LOWER(COALESCE(e.email, '')) = LOWER(?) OR LOWER(COALESCE(e.full_name, '')) = LOWER(?))
           ORDER BY CASE WHEN z.status = 'active' THEN 0 ELSE 1 END, z.id DESC`
        )
        .all(cid, req.user.email || '', req.user.full_name || '')
    : await db
        .prepare(
          `SELECT z.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.model AS asset_model,
                  a.serial_number AS asset_serial, a.category AS asset_category, a.purchase_price AS asset_price,
                  a.branch AS asset_branch, a.image_url AS asset_image,
                  e.employee_no AS employee_no, e.full_name AS employee_name, e.department AS employee_department,
                  e.title AS employee_title, e.email AS employee_email
           FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id
           WHERE COALESCE(a.company_id, 'default') = ?
           ORDER BY CASE WHEN z.status = 'active' THEN 0 ELSE 1 END, z.id DESC`
        )
        .all(cid);
  res.json(rows);
});

app.post('/api/assignments', requireAdmin, async (req, res) => {
  const { asset_id, employee_id, assigned_date, condition_on_assign, notes } = req.body;
  if (!asset_id || !employee_id) return res.status(400).json({ error: 'Demirbaş ve personel seçimi zorunludur.' });

  const asset = await db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  const employee = await db.prepare('SELECT * FROM employees WHERE id = ?').get(employee_id);
  if (!asset || !employee) return res.status(404).json({ error: 'Demirbaş veya personel bulunamadı.' });
  if (asset.status !== 'available') return res.status(400).json({ error: 'Sadece depoda (müsait) durumdaki demirbaşlar zimmetlenebilir.' });

  const date = assigned_date || new Date().toISOString().slice(0, 10);
  const info = await db
    .prepare("INSERT INTO assignments (asset_id, employee_id, assigned_date, status, condition_on_assign, notes) VALUES (?, ?, ?, 'active', ?, ?)")
    .run(asset_id, employee_id, date, condition_on_assign || 'Sorunsuz / Çalışır Durumda', notes || '');

  await db.prepare("UPDATE assets SET status = 'assigned', assigned_employee_id = ? WHERE id = ?").run(employee_id, asset_id);
  await logActivity('assign', asset.code, `${asset.name} -> ${employee.full_name} (${employee.department}) adına zimmetlendi`, await getActor(req), asset.id);
  sendNotificationEmail({
    to: employee.email,
    fullName: employee.full_name,
    subject: `VarlıkPro · Yeni Zimmet Bildirimi (${asset.code})`,
    heading: `Size yeni bir demirbaş zimmetlendi: ${asset.name}`,
    bodyLines: [
      `Demirbaş Kodu: ${asset.code} · Seri No: ${asset.serial_number}`,
      `Şube / Departman: ${asset.branch} · ${employee.department}`,
      `Teslim Tarihi: ${date}`
    ]
  });
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/assignments/:id/return', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { condition_on_return, notes } = req.body;
  const assignment = await db
    .prepare(
      `SELECT z.*, a.code AS asset_code, a.name AS asset_name, e.full_name AS employee_name
       FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id WHERE z.id = ?`
    )
    .get(id);

  if (!assignment) return res.status(404).json({ error: 'Zimmet kaydı bulunamadı.' });
  if (assignment.status !== 'active') return res.status(400).json({ error: 'Bu zimmet zaten iade alınmış.' });

  const today = new Date().toISOString().slice(0, 10);
  await db.prepare(
    `UPDATE assignments SET status = 'returned', returned_date = ?, condition_on_return = ?,
     notes = CASE WHEN ? != '' THEN ? ELSE notes END WHERE id = ?`
  ).run(today, condition_on_return || 'Sorunsuz / Eksiksiz Teslim Alındı', notes || '', notes || '', id);

  await db.prepare("UPDATE assets SET status = 'available', assigned_employee_id = NULL WHERE id = ?").run(assignment.asset_id);
  await logActivity('return', assignment.asset_code, `${assignment.asset_name} (${assignment.employee_name}) depoya iade alındı`, await getActor(req), assignment.asset_id);
  res.json({ ok: true });
});

app.post('/api/assignments/:id/confirm', async (req, res) => {
  const id = Number(req.params.id);
  const assignment = await db
    .prepare(
      `SELECT z.*, a.code AS asset_code, a.name AS asset_name, e.full_name AS employee_name
       FROM assignments z JOIN assets a ON a.id = z.asset_id JOIN employees e ON e.id = z.employee_id WHERE z.id = ?`
    )
    .get(id);
  if (!assignment) return res.status(404).json({ error: 'Zimmet kaydı bulunamadı.' });
  if (assignment.status !== 'active') return res.status(400).json({ error: 'Sadece aktif zimmetler onaylanabilir.' });

  const actor = await getActor(req);
  const rawSig = typeof req.body?.signature_data === 'string' ? req.body.signature_data.trim() : '';
  const signatureData =
    rawSig.startsWith('data:image/png;base64,') && rawSig.length <= 250000 ? rawSig : '';
  await db.prepare(
    "UPDATE assignments SET confirmation_status = 'confirmed', confirmed_at = datetime('now', 'localtime'), confirmed_by = ?, signature_data = COALESCE(NULLIF(?, ''), signature_data) WHERE id = ?"
  ).run(actor, signatureData, id);
  await logActivity('assign', assignment.asset_code, `${assignment.asset_name} zimmet teslimi ${actor} tarafından${signatureData ? ' dijital imzayla' : ''} onaylandı`, actor, assignment.asset_id);
  res.json({ ok: true });
});

// ---- INVENTORY ----
app.get('/api/inventory', requireAdmin, async (req, res) => {
  const branch = req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : null;
  const rows = branch
    ? await db.prepare('SELECT * FROM inventory_items WHERE branch = ? ORDER BY (quantity <= min_quantity) DESC, id DESC').all(branch)
    : await db.prepare('SELECT * FROM inventory_items ORDER BY (quantity <= min_quantity) DESC, id DESC').all();
  res.json(rows);
});

app.get('/api/inventory/:id/movements', requireAdmin, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM stock_movements WHERE item_id = ? ORDER BY id DESC LIMIT 30').all(Number(req.params.id)));
});

app.post('/api/inventory', requireAdmin, async (req, res) => {
  try {
    const { sku, name, category, quantity, min_quantity, unit, unit_price, supplier, branch, location } = req.body;
    if (!name || !category || !location) return res.status(400).json({ error: 'Malzeme adı, kategori ve depo konumu zorunludur.' });

    let finalSku = (sku || '').trim();
    if (!finalSku) {
      const nextNum = (await db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM inventory_items').get()).n;
      finalSku = `SRF-${String(nextNum).padStart(3, '0')}`;
    }

    const qty = Number(quantity) || 0;
    const info = await db
      .prepare(
        `INSERT INTO inventory_items (sku, name, category, quantity, min_quantity, unit, unit_price, supplier, branch, location)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(finalSku, name.trim(), category.trim(), qty, Number(min_quantity) || 5, (unit || 'Adet').trim(), Number(unit_price) || 0, (supplier || '').trim(), (branch || 'İstanbul Merkez').trim(), location.trim());

    const itemId = Number(info.lastInsertRowid);
    if (qty > 0) {
      await db.prepare("INSERT INTO stock_movements (item_id, type, amount, previous_qty, new_qty, department, reason, actor) VALUES (?, 'in', ?, 0, ?, 'Depo', 'Açılış stoğu', ?)").run(itemId, qty, qty, await getActor(req));
    }
    await logActivity('stock_in', finalSku, `${name.trim()} (${qty} ${unit || 'Adet'}) yeni stok kartı açıldı`, await getActor(req));
    res.status(201).json(await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(itemId));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'Bu stok kodu (SKU) zaten mevcut.' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory/:id/adjust', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { type, amount, department, reason } = req.body;
  const qty = Math.abs(parseInt(amount, 10));
  if (!qty || qty <= 0) return res.status(400).json({ error: 'Geçerli bir miktar giriniz.' });

  const item = await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  if (!item) return res.status(404).json({ error: 'Stok kalemi bulunamadı.' });
  if (type === 'out' && item.quantity < qty) return res.status(400).json({ error: `Yetersiz stok! Mevcut: ${item.quantity} ${item.unit}` });

  const newQty = type === 'in' ? item.quantity + qty : item.quantity - qty;
  await db.prepare("UPDATE inventory_items SET quantity = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(newQty, id);
  await db.prepare('INSERT INTO stock_movements (item_id, type, amount, previous_qty, new_qty, department, reason, actor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, type, qty, item.quantity, newQty, (department || '').trim(), (reason || '').trim(), await getActor(req)
  );

  const verb = type === 'in' ? 'girişi' : 'çıkışı';
  await logActivity(type === 'in' ? 'stock_in' : 'stock_out', item.sku, `${item.name}: ${qty} ${item.unit} stok ${verb} (Yeni stok: ${newQty})`, await getActor(req));
  res.json(await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id));
});

app.put('/api/inventory/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Stok kartı bulunamadı.' });
    const { sku, name, category, min_quantity, unit, unit_price, supplier, branch, location } = req.body;
    if (!name || !category || !location) return res.status(400).json({ error: 'Malzeme adı, kategori ve depo konumu zorunludur.' });
    await db.prepare(
      `UPDATE inventory_items
       SET sku = ?, name = ?, category = ?, min_quantity = ?, unit = ?, unit_price = ?, supplier = ?, branch = ?, location = ?, updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      (sku || existing.sku).trim(),
      name.trim(),
      category.trim(),
      Number(min_quantity ?? existing.min_quantity),
      (unit || existing.unit).trim(),
      Number(unit_price ?? existing.unit_price),
      (supplier ?? existing.supplier).trim(),
      (branch || existing.branch).trim(),
      location.trim(),
      id
    );
    await logActivity('stock_update', existing.sku, `${name.trim()} stok kartı güncellendi`, await getActor(req));
    res.json(await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id));
  } catch {
    res.status(409).json({ error: 'Bu stok kodu (SKU) başka bir üründe kayıtlı.' });
  }
});

app.delete('/api/inventory/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Stok kartı bulunamadı.' });
  await db.prepare('DELETE FROM inventory_items WHERE id = ?').run(id);
  await logActivity('stock_delete', existing.sku, `${existing.name} stok kartı silindi`, await getActor(req));
  res.json({ ok: true });
});

// ---- MAINTENANCE (Staff can also open an issue!) ----
app.get('/api/maintenance', async (req, res) => {
  const rows = await db
    .prepare(
      `SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand, a.branch AS asset_branch, a.location AS asset_location
       FROM maintenance_records m JOIN assets a ON a.id = m.asset_id
       ORDER BY CASE WHEN m.status != 'completed' THEN 0 ELSE 1 END, m.id DESC`
    )
    .all();
  res.json(rows);
});

app.post('/api/maintenance', async (req, res) => {
  const { asset_id, issue, priority, vendor, cost, notes } = req.body;
  if (!asset_id || !issue || !vendor) return res.status(400).json({ error: 'Demirbaş, arıza açıklaması ve servis firması zorunludur.' });
  const asset = await db.prepare('SELECT * FROM assets WHERE id = ?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const today = new Date().toISOString().slice(0, 10);
  const info = await db
    .prepare("INSERT INTO maintenance_records (asset_id, issue, priority, vendor, cost, status, opened_date, notes) VALUES (?, ?, ?, ?, ?, 'in_progress', ?, ?)")
    .run(asset_id, issue.trim(), priority || 'normal', vendor.trim(), Number(cost) || 0, today, (notes || '').trim());

  await db.prepare("UPDATE assets SET status = 'maintenance' WHERE id = ?").run(asset_id);
  await logActivity('maintenance_open', asset.code, `${asset.name} bakıma alındı (${vendor.trim()}): ${issue.trim()}`, await getActor(req), asset.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.post('/api/maintenance/:id/complete', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { cost, notes } = req.body;
  const record = await db
    .prepare('SELECT m.*, a.code AS asset_code, a.name AS asset_name, a.assigned_employee_id FROM maintenance_records m JOIN assets a ON a.id = m.asset_id WHERE m.id = ?')
    .get(id);
  if (!record) return res.status(404).json({ error: 'Bakım kaydı bulunamadı.' });

  const today = new Date().toISOString().slice(0, 10);
  await db.prepare(
    `UPDATE maintenance_records SET status = 'completed', completed_date = ?, cost = ?,
     notes = CASE WHEN ? != '' THEN ? ELSE notes END WHERE id = ?`
  ).run(today, cost !== undefined ? Number(cost) : record.cost, notes || '', notes || '', id);

  const nextStatus = record.assigned_employee_id ? 'assigned' : 'available';
  await db.prepare('UPDATE assets SET status = ? WHERE id = ?').run(nextStatus, record.asset_id);
  await logActivity('maintenance_done', record.asset_code, `${record.asset_name} bakımı tamamlandı`, await getActor(req), record.asset_id);
  res.json({ ok: true });
});

// ---- BULK CSV ASSET IMPORT ----
app.get('/api/export/assets-template.csv', async (req, res) => {
  const header = 'code,name,category,brand,model,serial_number,purchase_date,purchase_price,useful_life_years,warranty_end,supplier,invoice_no,branch,location,notes';
  const sample1 = '"","Dell XPS 15 9530","Bilgisayar & IT","Dell","XPS-9530","DL-XPS-99201","2026-03-01",84500,4,"2029-03-01","Arena Bilgisayar A.Ş.","FTR-2026-01920","İstanbul Merkez","3. Kat - Yazılım","32GB RAM, 1TB SSD"';
  const sample2 = '"","LG 27UP850 4K Monitör","Bilgisayar & IT","LG","27UP850-W","LG-27U-44102","2026-03-01",19200,5,"2028-03-01","Teknosa Kurumsal","FTR-2026-01921","Ankara Şube","Ankara - Yazılım Odası","USB-C 96W"';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="varlikpro-import-sablon.csv"');
  res.send('\uFEFF' + [header, sample1, sample2].join('\n'));
});

app.post('/api/assets/import', requireAdmin, async (req, res) => {
  const { rows } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'İçe aktarılacak geçerli satır bulunamadı.' });
  }
  const activePlan = await getActivePlan(req.user);
  const limits = PLAN_LIMITS[activePlan];
  if (limits.maxAssets !== null) {
    const assetCount = (await db.prepare('SELECT COUNT(*) AS c FROM assets').get()).c;
    if (assetCount + rows.length > limits.maxAssets) {
      return res.status(403).json({
        error: `${limits.name} paketiniz en fazla ${limits.maxAssets} demirbaş destekler (mevcut: ${assetCount}, eklenmek istenen: ${rows.length}). Ayarlar > Paket & Abonelik bölümünden paketinizi yükseltebilirsiniz.`
      });
    }
  }
  const settings = await getSettingsMap();
  const prefix = settings.asset_prefix || 'DMB-2026';
  const today = new Date().toISOString().slice(0, 10);
  const insert = db.prepare(`
    INSERT INTO assets (
      code, name, category, brand, model, serial_number, image_url,
      purchase_date, purchase_price, useful_life_years, warranty_end,
      supplier, invoice_no, branch, location, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)
  `);

  let imported = 0;
  let skipped = 0;
  const errors = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    const name = String(r.name || '').trim();
    const brand = String(r.brand || '').trim();
    const serial = String(r.serial_number || '').trim();
    if (!name || !brand || !serial) {
      skipped++;
      errors.push(`Satır ${i + 1}: Ürün adı, marka ve seri no zorunludur.`);
      continue;
    }
    try {
      const nextNum = (await db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM assets').get()).n;
      const code = String(r.code || '').trim() || `${prefix}-${String(nextNum).padStart(3, '0')}`;
      const category = String(r.category || 'Bilgisayar & IT').trim();
      await insert.run(
        code,
        name,
        category,
        brand,
        String(r.model || '-').trim(),
        serial,
        defaultImageForCategory(category, name),
        String(r.purchase_date || today).trim(),
        Number(r.purchase_price) || 0,
        Number(r.useful_life_years) || 4,
        String(r.warranty_end || '').trim(),
        String(r.supplier || '').trim(),
        String(r.invoice_no || '').trim(),
        String(r.branch || 'İstanbul Merkez').trim(),
        String(r.location || 'Ana Depo').trim(),
        String(r.notes || '').trim()
      );
      imported++;
    } catch (err) {
      skipped++;
      errors.push(`Satır ${i + 1} (${serial}): ${String(err.message).includes('UNIQUE') ? 'Kod veya seri no zaten mevcut' : err.message}`);
    }
  }

  if (imported > 0) {
    await logActivity('asset_create', `CSV (${imported})`, `Toplu CSV aktarımı ile ${imported} yeni demirbaş eklendi`, await getActor(req));
  }
  res.json({ imported, skipped, errors });
});

// ---- PHYSICAL INVENTORY AUDITS (FİZİKSEL SAYIM) ----
app.get('/api/audits', async (req, res) => {
  const sessions = await db.prepare(`
    SELECT s.*,
      COUNT(i.id) AS total_items,
      SUM(CASE WHEN i.status = 'verified' THEN 1 ELSE 0 END) AS verified_count,
      SUM(CASE WHEN i.status = 'missing' THEN 1 ELSE 0 END) AS missing_count,
      SUM(CASE WHEN i.status = 'pending' THEN 1 ELSE 0 END) AS pending_count
    FROM audit_sessions s
    LEFT JOIN audit_items i ON i.session_id = s.id
    GROUP BY s.id
    ORDER BY CASE WHEN s.status = 'active' THEN 0 ELSE 1 END, s.id DESC
  `).all();
  res.json(sessions);
});

app.get('/api/audits/:id', async (req, res) => {
  const id = Number(req.params.id);
  const session = await db.prepare('SELECT * FROM audit_sessions WHERE id = ?').get(id);
  if (!session) return res.status(404).json({ error: 'Sayım dönemi bulunamadı.' });
  const items = await db.prepare(`
    SELECT i.*, a.code AS asset_code, a.name AS asset_name, a.brand AS asset_brand,
           a.serial_number AS asset_serial, a.location AS asset_location, a.branch AS asset_branch,
           a.image_url AS asset_image, e.full_name AS assigned_employee_name
    FROM audit_items i
    JOIN assets a ON a.id = i.asset_id
    LEFT JOIN employees e ON e.id = a.assigned_employee_id
    WHERE i.session_id = ?
    ORDER BY CASE WHEN i.status = 'pending' THEN 0 WHEN i.status = 'missing' THEN 1 ELSE 2 END, a.code ASC
  `).all(id);
  res.json({ ...session, items });
});

app.post('/api/audits', requireAdmin, async (req, res) => {
  const { title, branch, notes } = req.body;
  if (!title) return res.status(400).json({ error: 'Sayım dönemi başlığı zorunludur.' });
  const targetBranch = branch || 'all';
  const assets = targetBranch === 'all'
    ? await db.prepare("SELECT id FROM assets WHERE status != 'retired'").all()
    : await db.prepare("SELECT id FROM assets WHERE branch = ? AND status != 'retired'").all(targetBranch);

  if (assets.length === 0) {
    return res.status(400).json({ error: 'Seçilen şubede sayılacak aktif demirbaş bulunamadı.' });
  }

  const info = await db.prepare(
    'INSERT INTO audit_sessions (title, branch, status, started_by, notes) VALUES (?, ?, \'active\', ?, ?)'
  ).run(title.trim(), targetBranch === 'all' ? 'Tüm Şubeler' : targetBranch, await getActor(req), (notes || '').trim());

  const sessionId = Number(info.lastInsertRowid);
  const insItem = db.prepare('INSERT INTO audit_items (session_id, asset_id, status) VALUES (?, ?, \'pending\')');
  for (const a of assets) {
    await insItem.run(sessionId, a.id);
  }

  await logActivity('audit', `SAYIM-${sessionId}`, `${title.trim()} başlatıldı (${assets.length} demirbaş)`, await getActor(req));
  res.status(201).json({ id: sessionId });
});

app.post('/api/audits/:id/check', async (req, res) => {
  const sessionId = Number(req.params.id);
  const { asset_id, code, status, note } = req.body;
  if (!['verified', 'missing', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Geçersiz sayım durumu.' });
  }

  let targetAssetId = asset_id ? Number(asset_id) : null;
  if (!targetAssetId && code) {
    let clean = String(code).trim();
    try {
      const parsed = JSON.parse(clean);
      if (parsed?.code) clean = String(parsed.code);
    } catch {
      // plain code
    }
    const found = await db.prepare('SELECT id FROM assets WHERE code = ? OR serial_number = ?').get(clean, clean);
    if (!found) return res.status(404).json({ error: `"${clean}" kodlu demirbaş bulunamadı.` });
    targetAssetId = found.id;
  }

  const item = await db.prepare('SELECT * FROM audit_items WHERE session_id = ? AND asset_id = ?').get(sessionId, targetAssetId);
  if (!item) return res.status(404).json({ error: 'Bu demirbaş seçili sayım listesinde yer almıyor.' });

  await db.prepare(`
    UPDATE audit_items
    SET status = ?, checked_by = ?, checked_at = datetime('now', 'localtime'), note = COALESCE(?, note)
    WHERE id = ?
  `).run(status, await getActor(req), note !== undefined ? note : null, item.id);

  res.json({ ok: true, asset_id: targetAssetId, status });
});

app.post('/api/audits/:id/complete', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const session = await db.prepare('SELECT * FROM audit_sessions WHERE id = ?').get(id);
  if (!session) return res.status(404).json({ error: 'Sayım dönemi bulunamadı.' });
  await db.prepare("UPDATE audit_sessions SET status = 'completed', completed_at = datetime('now', 'localtime') WHERE id = ?").run(id);
  await logActivity('audit', `SAYIM-${id}`, `${session.title} tamamlanarak kapatıldı`, await getActor(req));
  res.json({ ok: true });
});

// ---- SHIPMENTS / CARGO DISTRIBUTION (DAĞITIM & KARGO) ----
app.get('/api/shipments', requireAdmin, async (req, res) => {
  const rows = await db
    .prepare(
      `SELECT s.*, a.code AS asset_code, a.name AS asset_name, a.branch AS current_branch
       FROM shipments s JOIN assets a ON a.id = s.asset_id
       ORDER BY CASE WHEN s.status = 'in_transit' THEN 0 WHEN s.status = 'preparing' THEN 1 ELSE 2 END, s.id DESC`
    )
    .all();
  res.json(rows);
});

app.post('/api/shipments', requireAdmin, async (req, res) => {
  const { asset_id, carrier, tracking_no, recipient_name, destination_branch, destination_address, notes } = req.body;
  if (!asset_id || !carrier || !recipient_name || !destination_branch) {
    return res.status(400).json({ error: 'Demirbaş, kargo firması, alıcı adı ve hedef şube zorunludur.' });
  }
  const asset = await db.prepare('SELECT * FROM assets WHERE id = ?').get(Number(asset_id));
  if (!asset) return res.status(404).json({ error: 'Demirbaş bulunamadı.' });

  const info = await db
    .prepare(
      `INSERT INTO shipments (asset_id, carrier, tracking_no, recipient_name, destination_branch, destination_address, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, 'in_transit', ?)`
    )
    .run(
      asset.id,
      String(carrier).trim(),
      String(tracking_no || '').trim(),
      String(recipient_name).trim(),
      String(destination_branch).trim(),
      String(destination_address || '').trim(),
      String(notes || '').trim()
    );
  await logActivity(
    'shipment',
    asset.code,
    `${asset.name} -> ${recipient_name} (${destination_branch}) adına ${carrier} ile kargolandı`,
    await getActor(req),
    asset.id
  );
  res.status(201).json(await db.prepare('SELECT * FROM shipments WHERE id = ?').get(info.lastInsertRowid));
});

app.post('/api/shipments/:id/deliver', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const ship = await db
    .prepare(
      `SELECT s.*, a.code AS asset_code, a.name AS asset_name
       FROM shipments s JOIN assets a ON a.id = s.asset_id WHERE s.id = ?`
    )
    .get(id);
  if (!ship) return res.status(404).json({ error: 'Kargo kaydı bulunamadı.' });
  const today = new Date().toISOString().slice(0, 10);
  await db.prepare("UPDATE shipments SET status = 'delivered', delivered_at = ? WHERE id = ?").run(today, id);
  await db.prepare('UPDATE assets SET branch = ? WHERE id = ?').run(ship.destination_branch, ship.asset_id);
  await logActivity(
    'shipment',
    ship.asset_code,
    `${ship.asset_name} (${ship.carrier}) ${ship.recipient_name} tarafından teslim alındı (${ship.destination_branch})`,
    await getActor(req),
    ship.asset_id
  );
  res.json({ ok: true });
});

app.delete('/api/shipments/:id', requireAdmin, async (req, res) => {
  await db.prepare('DELETE FROM shipments WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ---- EMPLOYEE REQUESTS & APPROVALS (TALEPLER) ----
app.get('/api/requests', async (req, res) => {
  const cid = getCompanyId(req);
  const isStaff = req.user?.role === 'staff';
  const rows = isStaff
    ? await db
        .prepare(`
          SELECT r.*, a.code AS asset_code, a.name AS asset_name
          FROM requests r
          LEFT JOIN assets a ON a.id = r.asset_id
          WHERE COALESCE(r.company_id, 'default') = ?
            AND (LOWER(COALESCE(r.requester_email, '')) = LOWER(?) OR LOWER(COALESCE(r.requester_name, '')) = LOWER(?))
          ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
        `)
        .all(cid, req.user.email || '', req.user.full_name || '')
    : await db
        .prepare(`
          SELECT r.*, a.code AS asset_code, a.name AS asset_name
          FROM requests r
          LEFT JOIN assets a ON a.id = r.asset_id
          WHERE COALESCE(r.company_id, 'default') = ?
          ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
        `)
        .all(cid);
  res.json(rows);
});

app.post('/api/requests', async (req, res) => {
  const user = await getSessionUser(req);
  const cid = getCompanyId(req);
  const { requester_name, department, type, title, quantity, urgency, reason, asset_id } = req.body;
  if (!title || !department) return res.status(400).json({ error: 'Talep başlığı ve departman zorunludur.' });

  const name = (requester_name || user?.full_name || 'Personel').trim();
  const email = user?.email || '';
  const linkedAssetId = asset_id ? Number(asset_id) : null;
  const info = await db.prepare(`
    INSERT INTO requests (requester_name, requester_email, department, type, title, quantity, urgency, status, reason, asset_id, company_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
  `).run(name, email, department.trim(), type || 'asset', title.trim(), Math.max(1, Number(quantity) || 1), urgency || 'normal', (reason || '').trim(), linkedAssetId, cid);

  await logActivity('request', `TLP-${info.lastInsertRowid}`, `${name} yeni talep açtı: ${title.trim()}`, name, linkedAssetId);
  notifyCompanyAdmins(cid, {
    subject: `VarlıkPro · Yeni Talep: ${title.trim()} (TLP-${info.lastInsertRowid})`,
    heading: `${name} yeni bir talep oluşturdu`,
    bodyLines: [
      `Başlık: ${title.trim()}`,
      `Departman: ${department.trim()} · Miktar: ${Math.max(1, Number(quantity) || 1)}`,
      reason ? `Açıklama: ${reason.trim()}` : 'Talepler & Onay sayfasından inceleyip onaylayabilirsiniz.'
    ]
  });
  res.status(201).json(await db.prepare('SELECT * FROM requests WHERE id = ?').get(info.lastInsertRowid));
});

app.post('/api/requests/:id/decide', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { status, manager_note } = req.body;
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Geçersiz karar.' });
  const existing = await db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Talep bulunamadı.' });

  await db.prepare(`
    UPDATE requests
    SET status = ?, manager_note = ?, decided_by = ?, decided_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(status, (manager_note || '').trim(), await getActor(req), id);

  // Auto-open maintenance & mark asset as maintenance when a linked fault/maintenance request is approved (Kolekto workflow)
  if (status === 'approved' && existing.type === 'maintenance' && existing.asset_id) {
    const asset = await db.prepare('SELECT * FROM assets WHERE id = ?').get(existing.asset_id);
    if (asset && asset.status !== 'maintenance') {
      await db.prepare("UPDATE assets SET status = 'maintenance' WHERE id = ?").run(asset.id);
      await db.prepare(
        "INSERT INTO maintenance_records (asset_id, issue, priority, vendor, cost, status, notes) VALUES (?, ?, ?, 'Dahili BT / Yetkili Servis', 0, 'in_progress', ?)"
      ).run(asset.id, existing.title, existing.urgency || 'normal', `Talep #${id} üzerinden otomatik açıldı: ${existing.reason || ''}`);
      await logActivity('maintenance_open', asset.code, `Talep #${id} onayıyla ${asset.name} otomatik servise alındı`, await getActor(req), asset.id);
    }
  }

  const verb = status === 'approved' ? 'onaylandı' : 'reddedildi';
  await logActivity('request', `TLP-${id}`, `${existing.title} (${existing.requester_name}) talebi ${verb}`, await getActor(req), existing.asset_id || null);
  sendNotificationEmail({
    to: existing.requester_email,
    fullName: existing.requester_name,
    subject: `VarlıkPro · Talebiniz ${status === 'approved' ? 'Onaylandı' : 'Reddedildi'} (TLP-${id})`,
    heading: `"${existing.title}" talebiniz ${verb}`,
    bodyLines: [
      `Departman: ${existing.department} · Miktar: ${existing.quantity}`,
      manager_note ? `Yönetici Notu: ${manager_note}` : 'Panelden talep detaylarını inceleyebilirsiniz.'
    ]
  });
  res.json(await db.prepare('SELECT * FROM requests WHERE id = ?').get(id));
});

// ---- SOFTWARE LICENSES (YAZILIM LİSANSLARI) ----
app.get('/api/licenses', requireAdmin, async (req, res) => {
  const rows = await db.prepare('SELECT * FROM software_licenses ORDER BY renewal_date ASC').all();
  const now = new Date();
  res.json(rows.map((l) => {
    const end = new Date(l.renewal_date);
    const daysLeft = isNaN(end.getTime()) ? null : Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { ...l, daysLeft };
  }));
});

app.post('/api/licenses', requireAdmin, async (req, res) => {
  const { name, vendor, category, seats_total, seats_used, annual_cost, billing_cycle, renewal_date, license_key, owner_department, notes } = req.body;
  if (!name || !vendor || !renewal_date) return res.status(400).json({ error: 'Yazılım adı, sağlayıcı ve yenileme tarihi zorunludur.' });

  const info = await db.prepare(`
    INSERT INTO software_licenses (name, vendor, category, seats_total, seats_used, annual_cost, billing_cycle, renewal_date, license_key, owner_department, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name.trim(), vendor.trim(), (category || 'Verimlilik').trim(),
    Math.max(1, Number(seats_total) || 1), Math.max(0, Number(seats_used) || 0),
    Number(annual_cost) || 0, billing_cycle || 'Yıllık', renewal_date,
    (license_key || '').trim(), (owner_department || 'Bilgi Teknolojileri').trim(), (notes || '').trim()
  );
  await logActivity('license', name.trim(), `${name.trim()} (${seats_total || 1} koltuk) yazılım lisansı eklendi`, await getActor(req));
  res.status(201).json(await db.prepare('SELECT * FROM software_licenses WHERE id = ?').get(info.lastInsertRowid));
});

app.put('/api/licenses/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM software_licenses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Lisans bulunamadı.' });
  const f = req.body;
  await db.prepare(`
    UPDATE software_licenses SET seats_used = ?, seats_total = ?, renewal_date = ?, annual_cost = ?, notes = ? WHERE id = ?
  `).run(
    f.seats_used !== undefined ? Math.max(0, Number(f.seats_used)) : existing.seats_used,
    f.seats_total !== undefined ? Math.max(1, Number(f.seats_total)) : existing.seats_total,
    f.renewal_date ?? existing.renewal_date,
    f.annual_cost !== undefined ? Number(f.annual_cost) : existing.annual_cost,
    f.notes ?? existing.notes,
    id
  );
  res.json(await db.prepare('SELECT * FROM software_licenses WHERE id = ?').get(id));
});

app.delete('/api/licenses/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM software_licenses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Lisans bulunamadı.' });
  await db.prepare('DELETE FROM software_licenses WHERE id = ?').run(id);
  await logActivity('license', existing.name, `${existing.name} yazılım lisansı silindi`, await getActor(req));
  res.json({ ok: true });
});

// ---- SUPPLIERS (TEDARİKÇİLER) ----
app.get('/api/suppliers', requireAdmin, async (req, res) => {
  const vendors = await db.prepare('SELECT * FROM suppliers ORDER BY name ASC').all();
  const assetStats = await db.prepare(`
    SELECT supplier, COUNT(*) AS asset_count, COALESCE(SUM(purchase_price), 0) AS total_spend
    FROM assets WHERE supplier != '' GROUP BY supplier
  `).all();
  const stockStats = await db.prepare(`
    SELECT supplier, COUNT(*) AS stock_count
    FROM inventory_items WHERE supplier != '' GROUP BY supplier
  `).all();

  const aMap = new Map(assetStats.map((r) => [r.supplier.toLowerCase(), r]));
  const sMap = new Map(stockStats.map((r) => [r.supplier.toLowerCase(), r]));

  res.json(vendors.map((v) => {
    const a = aMap.get(v.name.toLowerCase());
    const s = sMap.get(v.name.toLowerCase());
    return {
      ...v,
      asset_count: a?.asset_count || 0,
      total_spend: Math.round(a?.total_spend || 0),
      stock_count: s?.stock_count || 0
    };
  }));
});

app.post('/api/suppliers', requireAdmin, async (req, res) => {
  try {
    const { name, category, contact_name, email, phone, tax_no, city, website, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Tedarikçi firma adı zorunludur.' });
    const info = await db.prepare(`
      INSERT INTO suppliers (name, category, contact_name, email, phone, tax_no, city, website, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name.trim(), (category || 'IT & Donanım').trim(), (contact_name || '').trim(), (email || '').trim(), (phone || '').trim(), (tax_no || '').trim(), (city || 'İstanbul').trim(), (website || '').trim(), (notes || '').trim());
    await logActivity('supplier', name.trim(), `${name.trim()} tedarikçi rehberine eklendi`, await getActor(req));
    res.status(201).json(await db.prepare('SELECT * FROM suppliers WHERE id = ?').get(info.lastInsertRowid));
  } catch {
    res.status(409).json({ error: 'Bu tedarikçi firma zaten kayıtlı.' });
  }
});

app.put('/api/suppliers/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Tedarikçi bulunamadı.' });
    const { name, category, contact_name, email, phone, tax_no, city, website, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Tedarikçi firma adı zorunludur.' });
    await db.prepare(
      `UPDATE suppliers SET name = ?, category = ?, contact_name = ?, email = ?, phone = ?, tax_no = ?, city = ?, website = ?, notes = ? WHERE id = ?`
    ).run(
      name.trim(),
      (category || existing.category).trim(),
      (contact_name ?? existing.contact_name).trim(),
      (email ?? existing.email).trim(),
      (phone ?? existing.phone).trim(),
      (tax_no ?? existing.tax_no).trim(),
      (city ?? existing.city).trim(),
      (website ?? existing.website).trim(),
      (notes ?? existing.notes).trim(),
      id
    );
    await logActivity('supplier', name.trim(), `${name.trim()} tedarikçi bilgileri güncellendi`, await getActor(req));
    res.json(await db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id));
  } catch {
    res.status(409).json({ error: 'Bu tedarikçi firma adı zaten kayıtlı.' });
  }
});

app.delete('/api/suppliers/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Tedarikçi bulunamadı.' });
  await db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  await logActivity('supplier', existing.name, `${existing.name} tedarikçi rehberinden silindi`, await getActor(req));
  res.json({ ok: true });
});

// ---- ONE-CLICK CLEAR DEMO DATA -> REAL PRODUCTION MODE ----
app.post('/api/system/clear-demo', requireAdmin, async (req, res) => {
  const currentUser = await getSessionUser(req);
  if (!currentUser) return res.status(401).json({ error: 'Oturum bulunamadı.' });
  try {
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
    `);
    // Remove seeded demo accounts EXCEPT the currently logged-in admin
    await db.prepare(
      "DELETE FROM users WHERE id != ? AND (email LIKE '%@varlikpro.com.tr' OR email LIKE '%@kuzeytek.com.tr')"
    ).run(currentUser.id);
    await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('demo_enabled', 'false')").run();
    await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('demo_cleared', 'true')").run();
    await logActivity('system', 'Üretim Modu', 'Tüm demo verileri temizlendi ve sistem gerçek kullanıma geçirildi', currentUser.full_name);
    res.json({ ok: true, demoEnabled: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- SYSTEM HEALTH & JSON BACKUP / RESTORE ----
app.get('/api/system/status', async (req, res) => {
  let dbSizeKb = 0;
  if (!db.isCloud) {
    try {
      dbSizeKb = Math.round(fs.statSync(dbPath).size / 1024);
    } catch {
      dbSizeKb = 0;
    }
  }
  const counts = {
    assets: (await db.prepare('SELECT COUNT(*) AS c FROM assets').get()).c,
    employees: (await db.prepare('SELECT COUNT(*) AS c FROM employees').get()).c,
    assignments: (await db.prepare('SELECT COUNT(*) AS c FROM assignments').get()).c,
    inventory: (await db.prepare('SELECT COUNT(*) AS c FROM inventory_items').get()).c,
    licenses: (await db.prepare('SELECT COUNT(*) AS c FROM software_licenses').get()).c,
    suppliers: (await db.prepare('SELECT COUNT(*) AS c FROM suppliers').get()).c,
    requests: (await db.prepare('SELECT COUNT(*) AS c FROM requests').get()).c,
    audits: (await db.prepare('SELECT COUNT(*) AS c FROM audit_sessions').get()).c,
    users: (await db.prepare('SELECT COUNT(*) AS c FROM users').get()).c
  };
  res.json({
    status: 'healthy',
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    dbSizeKb,
    mailMode: getMailMode(),
    counts
  });
});

app.get('/api/backup', requireAdmin, async (req, res) => {
  const payload = {
    version: '4.0',
    exportedAt: new Date().toISOString(),
    data: {
      settings: await db.prepare('SELECT * FROM settings').all(),
      employees: await db.prepare('SELECT * FROM employees').all(),
      assets: await db.prepare('SELECT * FROM assets').all(),
      assignments: await db.prepare('SELECT * FROM assignments').all(),
      inventory_items: await db.prepare('SELECT * FROM inventory_items').all(),
      stock_movements: await db.prepare('SELECT * FROM stock_movements').all(),
      maintenance_records: await db.prepare('SELECT * FROM maintenance_records').all(),
      suppliers: await db.prepare('SELECT * FROM suppliers').all(),
      software_licenses: await db.prepare('SELECT * FROM software_licenses').all(),
      requests: await db.prepare('SELECT * FROM requests').all(),
      audit_sessions: await db.prepare('SELECT * FROM audit_sessions').all(),
      audit_items: await db.prepare('SELECT * FROM audit_items').all(),
      activity_logs: await db.prepare('SELECT * FROM activity_logs').all()
    }
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="varlikpro-yedek-${dateTag}.json"`);
  res.send(JSON.stringify(payload, null, 2));
});

app.post('/api/restore', requireAdmin, async (req, res) => {
  const backup = req.body;
  if (!backup || !backup.data || !Array.isArray(backup.data.assets)) {
    return res.status(400).json({ error: 'Geçerli bir VarlıkPro JSON yedek dosyası değil.' });
  }
  const tx = await db.client.transaction('write');
  try {
    await tx.execute('PRAGMA foreign_keys = OFF');
    const tables = [
      'audit_items', 'audit_sessions', 'requests', 'software_licenses', 'suppliers',
      'maintenance_records', 'stock_movements', 'inventory_items', 'assignments',
      'assets', 'employees', 'settings', 'activity_logs'
    ];
    for (const t of tables) {
      await tx.execute(`DELETE FROM ${t}`);
    }

    const insertOrder = [
      'settings', 'employees', 'assets', 'assignments', 'inventory_items',
      'stock_movements', 'maintenance_records', 'suppliers', 'software_licenses',
      'requests', 'audit_sessions', 'audit_items', 'activity_logs'
    ];
    for (const table of insertOrder) {
      const rows = backup.data[table];
      if (!Array.isArray(rows) || rows.length === 0) continue;
      const cols = Object.keys(rows[0]);
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
      for (const row of rows) {
        await tx.execute({ sql, args: cols.map((c) => row[c] ?? null) });
      }
    }
    await tx.execute('PRAGMA foreign_keys = ON');
    await tx.commit();
    await logActivity('settings_update', 'Yedekleme', 'Sistem veritabanı JSON yedeğinden başarıyla geri yüklendi', await getActor(req));
    res.json({ ok: true, restoredAssets: backup.data.assets.length });
  } catch (err) {
    try { await tx.rollback(); } catch {}
    res.status(500).json({ error: `Geri yükleme başarısız: ${err.message}` });
  }
});

// ---- REPORTS & EXPORTS ----
app.get('/api/reports/depreciation', requireAdmin, async (req, res) => {
  const assets = await db.prepare('SELECT * FROM assets ORDER BY purchase_date ASC').all();
  const maintCostMap = await getMaintenanceCostMap();
  res.json(
    assets.map((a) => ({
      id: a.id, code: a.code, name: a.name, category: a.category, branch: a.branch,
      purchase_date: a.purchase_date, purchase_price: a.purchase_price,
      useful_life_years: a.useful_life_years, status: a.status,
      ...calcDepreciation(a, maintCostMap.get(a.id) || 0)
    }))
  );
});

app.get('/api/logs', requireAdmin, async (req, res) => {
  res.json(await db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 120').all());
});

app.get('/api/export/assets.csv', async (req, res) => {
  const rows = await db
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

app.get('/api/export/depreciation.csv', async (req, res) => {
  const assets = await db.prepare('SELECT * FROM assets ORDER BY purchase_date ASC').all();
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
  app.get(/^\/(?!api|uploads).*/, async (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`VarlıkPro v3 çalışıyor: http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Veritabanı başlatılamadı:', err);
    process.exit(1);
  });
