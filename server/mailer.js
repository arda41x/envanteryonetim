const nodemailer = require('nodemailer');

function getMailMode() {
  if (process.env.BREVO_API_KEY) return 'brevo';
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp';
  return 'unconfigured';
}

function buildOtpHtml({ code, purpose, fullName }) {
  const heading =
    purpose === 'register'
      ? 'Hesap Oluşturma Doğrulama Kodu'
      : purpose === 'reset'
        ? 'Şifre Sıfırlama Doğrulama Kodu'
        : 'Güvenli Giriş Doğrulama Kodu';
  const subtitle =
    purpose === 'register'
      ? 'VarlıkPro personel hesabınızı tamamlamak için aşağıdaki 6 haneli kodu girin.'
      : purpose === 'reset'
        ? 'Hesap şifrenizi yenilemek için aşağıdaki 6 haneli güvenlik kodunu kullanın.'
        : 'VarlıkPro hesabınıza giriş işlemini onaylamak için aşağıdaki 6 haneli kodu girin.';

  return `
    <div style="background:#050507;color:#f4f4f5;font-family:Inter,-apple-system,Segoe UI,sans-serif;padding:36px 20px;">
      <div style="max-width:480px;margin:0 auto;background:#0b0c10;border:1px solid #27272a;border-radius:16px;padding:32px;">
        <div style="font-size:15px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;margin-bottom:20px;">
          VarlıkPro <span style="color:#3b82f6;">· Güvenlik</span>
        </div>
        <h2 style="margin:0 0 8px;font-size:20px;color:#ffffff;">${heading}</h2>
        <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#a1a1aa;">
          Merhaba ${fullName || 'Kullanıcı'}, ${subtitle}
        </p>
        <div style="background:#11131a;border:1px solid #2563eb;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
          <div style="font-family:monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#ffffff;">
            ${code}
          </div>
        </div>
        <p style="margin:0;font-size:12px;color:#71717a;">
          Bu kod <strong>5 dakika</strong> süreyle geçerlidir. Bu işlemi siz başlatmadıysanız bu e-postayı yok sayabilirsiniz.
        </p>
      </div>
    </div>
  `;
}

async function sendViaSmtp({ from, to, subject, text, html }) {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const primaryPort = Number(process.env.SMTP_PORT || 465);
  const primarySecure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE) === 'true'
      : primaryPort === 465;
  const cleanPass = String(process.env.SMTP_PASS).replace(/\s+/g, '');
  const auth = { user: process.env.SMTP_USER.trim(), pass: cleanPass };

  const attempts = [{ port: primaryPort, secure: primarySecure }];
  if (primaryPort === 465) {
    attempts.push({ port: 587, secure: false });
  }

  let lastErr = null;
  for (const cfg of attempts) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port: cfg.port,
        secure: cfg.secure,
        connectionTimeout: 7000,
        greetingTimeout: 7000,
        socketTimeout: 10000,
        auth
      });
      await transporter.sendMail({ from, to, subject, text, html });
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(
    `E-posta sunucusuna bağlanılamadı (${lastErr?.code || lastErr?.message || 'SMTP zaman aşımı'}).`
  );
}

async function sendOtpEmail({ to, code, purpose, fullName }) {
  const mode = getMailMode();
  const subject =
    purpose === 'register'
      ? `VarlıkPro Hesap Doğrulama Kodu: ${code}`
      : purpose === 'reset'
        ? `VarlıkPro Şifre Sıfırlama Kodu: ${code}`
        : `VarlıkPro Giriş Doğrulama Kodu: ${code}`;
  const html = buildOtpHtml({ code, purpose, fullName });

  if (mode === 'smtp') {
    const from = process.env.MAIL_FROM || `VarlıkPro Güvenlik <${process.env.SMTP_USER}>`;
    await sendViaSmtp({
      from,
      to,
      subject,
      text: `VarlıkPro doğrulama kodunuz: ${code} (5 dakika geçerlidir).`,
      html
    });
    return { delivered: true, mode: 'smtp' };
  }

  if (mode === 'brevo') {
    const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || '').trim();
    if (!senderEmail) {
      throw new Error('Brevo gönderici e-postası (BREVO_SENDER_EMAIL veya SMTP_USER) tanımlı değil.');
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY.trim(),
        'Content-Type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify({
        sender: { name: 'VarlıkPro Güvenlik', email: senderEmail },
        to: [{ email: to, name: fullName || to }],
        subject,
        htmlContent: html
      })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Brevo e-posta gönderilemedi: ${errText}`);
    }
    return { delivered: true, mode: 'brevo' };
  }

  if (mode === 'resend') {
    if (mode === 'brevo') {
      const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || '').trim();
      if (!senderEmail) return { delivered: false, skipped: true };
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY.trim(),
          'Content-Type': 'application/json',
          accept: 'application/json'
        },
        body: JSON.stringify({
          sender: { name: 'VarlıkPro Bildirim', email: senderEmail },
          to: [{ email: cleanTo, name: fullName || cleanTo }],
          subject,
          htmlContent: html
        })
      });
      return { delivered: true, mode: 'brevo' };
    }

    const configured = String(process.env.MAIL_FROM || '').trim();
    const from =
      !configured || /@(gmail|googlemail|hotmail|outlook|live|yahoo)\./i.test(configured)
        ? 'VarlıkPro <onboarding@resend.dev>'
        : configured;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [to], subject, html })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`E-posta gönderilemedi: ${errText}`);
    }
    return { delivered: true, mode: 'resend' };
  }

  throw new Error(
    'Gerçek e-posta gönderimi için .env dosyasına Gmail SMTP (SMTP_USER ve SMTP_PASS) bilgilerinizi girmeniz gerekiyor.'
  );
}

async function sendNotificationEmail({ to, subject, heading, bodyLines = [], fullName = '' }) {
  try {
    const cleanTo = String(to || '').trim();
    if (!cleanTo || !cleanTo.includes('@') || cleanTo.endsWith('@varlikpro.com.tr')) {
      return { delivered: false, skipped: true };
    }
    const mode = getMailMode();
    if (mode !== 'smtp' && mode !== 'resend') {
      return { delivered: false, skipped: true };
    }

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;background:#f4f4f5;padding:28px 16px;">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;border:1px solid #e4e4e7;overflow:hidden;">
          <div style="background:#0F1419;padding:18px 22px;color:#ffffff;">
            <div style="font-size:15px;font-weight:700;">VarlıkPro Kurumsal Bildirim</div>
          </div>
          <div style="padding:22px;color:#18181b;font-size:13px;line-height:1.6;">
            ${fullName ? `<p style="margin:0 0 10px;">Merhaba <strong>${escapeHtml(fullName)}</strong>,</p>` : ''}
            <div style="font-size:15px;font-weight:700;color:#059669;margin-bottom:10px;">${escapeHtml(heading)}</div>
            ${bodyLines.map((l) => `<p style="margin:0 0 8px;color:#3f3f46;">${escapeHtml(l)}</p>`).join('')}
            <hr style="border:none;border-top:1px solid #e4e4e7;margin:18px 0 12px;"/>
            <p style="margin:0;color:#71717a;font-size:11px;">Bu e-posta VarlıkPro otomatik bildirim sistemi tarafından gönderilmiştir.</p>
          </div>
        </div>
      </div>
    `;

    if (mode === 'smtp') {
      const from = process.env.MAIL_FROM || `VarlıkPro Bildirim <${process.env.SMTP_USER}>`;
      await sendViaSmtp({
        from,
        to: cleanTo,
        subject,
        text: `${heading}\n${bodyLines.join('\n')}`,
        html
      });
      return { delivered: true, mode: 'smtp' };
    }

    if (mode === 'brevo') {
      const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || '').trim();
      if (!senderEmail) return { delivered: false, skipped: true };
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY.trim(),
          'Content-Type': 'application/json',
          accept: 'application/json'
        },
        body: JSON.stringify({
          sender: { name: 'VarlıkPro Bildirim', email: senderEmail },
          to: [{ email: cleanTo, name: fullName || cleanTo }],
          subject,
          htmlContent: html
        })
      });
      return { delivered: true, mode: 'brevo' };
    }

    const configured = String(process.env.MAIL_FROM || '').trim();
    const from =
      !configured || /@(gmail|googlemail|hotmail|outlook|live|yahoo)\./i.test(configured)
        ? 'VarlıkPro <onboarding@resend.dev>'
        : configured;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [cleanTo], subject, html })
    });
    return { delivered: true, mode: 'resend' };
  } catch (err) {
    console.warn('Bildirim e-postası gönderilemedi:', err?.message || err);
    return { delivered: false, error: err?.message };
  }
}

module.exports = { sendOtpEmail, sendNotificationEmail, getMailMode };
