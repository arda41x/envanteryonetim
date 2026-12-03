# EnvanterYönetim — Demirbaş ve Envanter Yönetimi Sistemi

Şirket ve kurumların **demirbaşlarını** (bilgisayar, monitör, telefon, ofis mobilyası, araç vb.) ve **sarf malzeme stoklarını** (kağıt, toner, kablo, aksesuar vb.) tek merkezden yönetmesini sağlayan tam kapsamlı web uygulaması.

## Özellikler

- **Özet Paneli (Dashboard):** Toplam demirbaş sayısı & değeri, zimmet/depo dağılımı, kategori bazlı grafikler, kritik stok uyarıları ve son hareketler.
- **Demirbaş Yönetimi:** Seri numaralı varlık kaydı, otomatik demirbaş kodu (`DMB-2026-XXX`), arama/filtreleme, yazdırılabilir **Barkod / Demirbaş Etiketi** ve **Excel/CSV dışa aktarımı**.
- **Zimmet Yönetimi:** Müsait demirbaşları personele zimmetleme, iade alma ve yazdırılabilir resmi **Zimmet Teslim Tutanağı**.
- **Envanter & Sarf Malzeme Stokları:** Stok girişi (`+`) / çıkışı (`-`), minimum stok eşiği ve otomatik **Kritik Stok Uyarısı**.
- **Bakım & Arıza Takibi:** Arızalı demirbaşları servise gönderme, servis maliyeti takibi ve bakım tamamlandığında otomatik kullanıma alma.
- **Personel & Hareket Geçmişi:** Çalışan bazlı zimmet özeti ve tüm sistem hareketlerinin denetim kaydı (Audit Log).

## Teknoloji Yığını

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express 5, yerleşik SQLite (`node:sqlite`)

## Kurulum ve Çalıştırma

```bash
npm run install:all
npm run dev
```

- Web arayüzü: `http://localhost:5173`
- API sunucusu: `http://localhost:3001`

### Üretim (Production) Derlemesi

```bash
npm run build
npm start
```
