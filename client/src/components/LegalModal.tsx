import { ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';
import { useLang } from '../i18n';

export type LegalDocType = 'kvkk' | 'privacy' | 'terms' | null;

const DOCS: Record<Exclude<LegalDocType, null>, { title: string; subtitle: string; sections: Array<{ h: string; p: string }> }> = {
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    subtitle: '6698 Sayılı Kişisel Verilerin Korunması Kanunu kapsamında bilgilendirme',
    sections: [
      {
        h: '1. Veri Sorumlusu',
        p: 'VarlıkPro platformu üzerinden işlenen personel adı, kurumsal e-posta adresi, departman, unvan ve zimmet kayıtları yalnızca kurumsal varlık ve envanter takibi amacıyla veri sorumlusu kurum tarafından işlenir.'
      },
      {
        h: '2. İşleme Amaçları',
        p: 'Demirbaş zimmet teslim tutanaklarının oluşturulması, bilgi güvenliği erişim kontrolleri (2FA e-posta doğrulama), dönemsel fiziksel envanter sayımı, bakım süreçleri ve yasal denetim kayıtlarının tutulması amacıyla sınırlı olarak işlenir.'
      },
      {
        h: '3. Veri Güvenliği ve Haklarınız',
        p: 'Şifreler tek yönlü PBKDF2 algoritması ile özetlenerek saklanır. KVKK Madde 11 kapsamında kişisel verilerinizin işlenip işlenmediğini öğrenme, düzeltme ve silinmesini talep etme haklarına sahipsiniz.'
      }
    ]
  },
  privacy: {
    title: 'Gizlilik Politikası',
    subtitle: 'Hesap güvenliği, oturum verileri ve belge gizliliği ilkeleri',
    sections: [
      {
        h: '1. Toplanan Bilgiler',
        p: 'Yalnızca hesap oluşturma ve yetkilendirme için gerekli ad soyad, şirket/departman, e-posta adresi ve kurumsal demirbaş/sarf kayıtları saklanır.'
      },
      {
        h: '2. İki Aşamalı Doğrulama (OTP)',
        p: 'Her hesap açılışı, giriş ve şifre sıfırlama işleminde 5 dakika geçerli 6 haneli tek kullanımlık doğrulama kodu üretilir ve SHA-256 özetlenmiş olarak geçici süre saklanır.'
      },
      {
        h: '3. Yedekleme ve Silme',
        p: 'Kurum yöneticileri diledikleri zaman tüm verileri JSON formatında dışa aktarabilir veya sistemden kalıcı olarak kaldırabilir.'
      }
    ]
  },
  terms: {
    title: 'Kullanım Koşulları',
    subtitle: 'VarlıkPro platformu erişim ve sorumluluk esasları',
    sections: [
      {
        h: '1. Hesap ve Yetki Sorumluluğu',
        p: 'Yeni açılan tüm kullanıcı hesapları varsayılan olarak Personel yetkisiyle tanımlanır. Yönetici (Admin) yetkisi yalnızca mevcut yetkili sistem yöneticisi tarafından atanabilir.'
      },
      {
        h: '2. Denetim Kaydı',
        p: 'Platform üzerinde gerçekleştirilen zimmet, stok hareketi, bakım, yetki değişikliği ve sayım işlemleri zaman damgalı olarak denetim kaydına (Audit Log) işlenir.'
      },
      {
        h: '3. Hizmet Sürekliliği',
        p: 'Kurum yöneticilerinin düzenli aralıklarla Ayarlar bölümünden sistem yedeği (.json) alması önerilir.'
      }
    ]
  }
};

export function LegalModal({ doc, onClose, forceLight = false }: { doc: LegalDocType; onClose: () => void; forceLight?: boolean }) {
  const { lang } = useLang();
  const data = doc ? DOCS[doc] : null;
  const isTr = lang === 'tr' || lang === 'az';
  return (
    <Modal
      open={!!data}
      onClose={onClose}
      title={data ? (isTr ? data.title : doc === 'kvkk' ? 'Privacy & Data Protection Notice' : doc === 'privacy' ? 'Privacy Policy' : 'Terms of Use') : ''}
      subtitle={data ? (isTr ? data.subtitle : 'VarlıkPro Enterprise Asset & Inventory Platform') : undefined}
      size="lg"
    >
      {data && (
        <div className={`space-y-5 ${forceLight ? 'text-zinc-900' : ''}`} role="dialog" aria-modal="true">
          <div className="flex items-center gap-2 text-[11px] text-blue-500 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            {isTr ? 'Son güncelleme: Aralık 2026 · VarlıkPro Kurumsal Platform' : 'Last updated: December 2026 · VarlıkPro Enterprise Platform'}
          </div>
          <div className="space-y-4">
            {data.sections.map((s) => (
              <div
                key={s.h}
                className={
                  forceLight
                    ? 'p-4 rounded-xl bg-zinc-50 border border-zinc-200/80'
                    : 'p-4 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.07]'
                }
              >
                <h4 className={forceLight ? 'text-xs font-bold text-zinc-950' : 'text-xs font-bold text-zinc-950 dark:text-white'}>{s.h}</h4>
                <p className={forceLight ? 'text-xs text-zinc-600 mt-1.5 leading-relaxed' : 'text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed'}>
                  {s.p}
                </p>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#059669] text-white cursor-pointer"
            >
              {isTr ? 'Anladım, Kapat' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
