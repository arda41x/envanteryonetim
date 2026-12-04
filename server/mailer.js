const nodemailer = require('nodemailer');

function getMailMode() {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp';
  if (process.env.RESEND_API_KEY) return 'resend';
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
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE) === 'true'
      : port === 465;
    const cleanPass = String(process.env.SMTP_PASS).replace(/\s+/g, '');
    const from = process.env.MAIL_FROM || `VarlıkPro Güvenlik <${process.env.SMTP_USER}>`;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: cleanPass
      }
    });

    await transporter.sendMail({
      from,
      to,
      subject,
      text: `VarlıkPro doğrulama kodunuz: ${code} (5 dakika geçerlidir).`,
      html
    });
    return { delivered: true, mode: 'smtp' };
  }

  if (mode === 'resend') {
    const from = process.env.MAIL_FROM || 'VarlıkPro <onboarding@resend.dev>';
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

module.exports = { sendOtpEmail, getMailMode };
