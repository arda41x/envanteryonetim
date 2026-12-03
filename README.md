# VarlıkPro — Kurumsal Demirbaş ve Envanter Yönetimi Sistemi

**Canlı Demo:** https://varlikpro-envanteryonetim.onrender.com/

Çok şubeli şirket ve kurumlar için geliştirilmiş tam kapsamlı **Demirbaş, Zimmet, Amortisman, Bakım ve Sarf Malzeme Stok Yönetimi** platformu.

## Öne Çıkan Özellikler

- **Yönetici Özet Paneli (Dashboard):** Net Defter Değeri, Brüt Aktif Maliyet, Zimmet Kullanım Oranı, Recharts interaktif Aylık Yatırım/Bakım grafiği, Durum Donut grafiği, Departman Zimmet Dağılımı, 90 günlük Garanti Takibi ve Kritik Stok uyarıları.
- **Çok Şubeli Çalışma:** İstanbul Merkez, Ankara Şube ve İzmir Depo bazlı canlı filtreleme.
- **Demirbaş Yönetimi & Detay Çekmecesi:** Sıralanabilir ve çoklu seçimli (toplu hurda/silme) tablo; herhangi bir satıra tıklandığında açılan çekmecede **gerçek taranabilir QR etiket**, doğrusal amortisman ve Toplam Sahip Olma Maliyeti (TCO) hesabı, tedarikçi/fatura bilgisi, garanti kalan gün sayacı, satır içi düzenleme ve tam yaşam döngüsü geçmişi.
- **Zimmet & Resmi Tutanak:** Personele zimmet teslimi, özel iade formu ve kurum ayarlarıyla dinamik oluşan yazdırılabilir **Zimmet Teslim Tutanağı (PDF)**.
- **Sarf Malzeme & Stok Hareket Tarihçesi:** Depo giriş (`+`) / çıkış (`-`), kritik stok uyarıları ve her stok kalemine ait ayrı hareket geçmişi çekmecesi.
- **Bakım & Servis Yönetimi:** Öncelik seviyeli arıza kayıtları, servis maliyeti takibi ve bakım kapanış süreci.
- **Fiziksel Envanter Sayımı:** Şube bazlı sayım dönemleri, QR/kod ile anında doğrulama, canlı ilerleme yüzdesi ve yazdırılabilir sayım raporu.
- **Personel Talep & Onay Sistemi:** Çalışanların donanım/sarf/lisans talepleri ve yönetici onay/red akışı.
- **Yazılım Lisans & Abonelik Takibi:** Koltuk doluluğu, yıllık yazılım maliyeti ve 60 günlük yenileme uyarıları.
- **Tedarikçi Rehberi:** Firma iletişim bilgileri ve demirbaş alım hacmi toplamları.
- **Toplu CSV İçe Aktar & JSON Yedekleme:** Hazır CSV şablonu ile toplu demirbaş aktarımı, tek tıkla JSON sistem yedeği alma/geri yükleme ve canlı sistem sağlığı paneli.
- **Amortisman Cetveli & CSV Raporlama:** Muhasebe uyumlu amortisman tablosu, brüt/net değerleme ve Excel/CSV dışa aktarımı.
- **Kurumsal UX:** `Ctrl+K` Global Hızlı Arama Paleti, canlı Bildirim Merkezi, Aydınlık / Karanlık Tema, Toast bildirimleri, Kurum Ayarları ve Oturum Kilit/Giriş ekranı.

## Teknoloji Yığını

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, QRCode, Lucide Icons
- **Backend:** Node.js, Express 5, yerleşik SQLite (`node:sqlite`)

## Kurulum ve Çalıştırma

```bash
npm run install:all
npm run build
npm start
```

Uygulama `http://localhost:3001` adresinde açılır. Geliştirme modu için `npm run dev` kullanabilirsiniz.
