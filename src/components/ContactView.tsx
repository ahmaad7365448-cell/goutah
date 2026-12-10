import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  FileEdit,
  MessageSquare,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type { AuthUser } from '../types';

export type ContactCategory = 'correction' | 'duplicate' | 'privacy' | 'bug' | 'general';

interface ContactViewProps {
  user: AuthUser | null;
  onBackHome: () => void;
}

const CATEGORIES: Array<{
  id: ContactCategory;
  label: string;
  description: string;
  needsRecordRef: boolean;
  icon: typeof FileEdit;
}> = [
  {
    id: 'correction',
    label: 'تصحيح بيانات شهيد',
    description: 'تعديل اسم، تاريخ استشهاد، مدينة، أو صورة في سيرة منشورة.',
    needsRecordRef: true,
    icon: FileEdit,
  },
  {
    id: 'duplicate',
    label: 'إبلاغ عن تكرار أو مخالفة',
    description: 'التنبيه إلى وجود سيرة مكررة أو تعليق غير لائق.',
    needsRecordRef: true,
    icon: AlertTriangle,
  },
  {
    id: 'privacy',
    label: 'طلب خصوصية أو تعديل عائلي',
    description: 'طلب من ذوي الشهيد بخصوص نشر الصورة أو البيانات.',
    needsRecordRef: true,
    icon: ShieldAlert,
  },
  {
    id: 'bug',
    label: 'إبلاغ عن مشكلة تقنية',
    description: 'عطل في التصفح، مشكلة في رفع الصور، أو خطأ في العرض.',
    needsRecordRef: false,
    icon: Bug,
  },
  {
    id: 'general',
    label: 'تواصل واقتراحات عامة',
    description: 'مراسلة إدارة السجل أو تقديم اقتراح لتطوير المنصة.',
    needsRecordRef: false,
    icon: MessageSquare,
  },
];

export function ContactView({ user, onBackHome }: ContactViewProps) {
  const [category, setCategory] = useState<ContactCategory>('correction');
  const [senderName, setSenderName] = useState(user?.name || '');
  const [contactInfo, setContactInfo] = useState(user?.email || user?.phone || '');
  const [recordReference, setRecordReference] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.name);
      setContactInfo((prev) => prev || user.email || user.phone || '');
    }
  }, [user]);

  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (senderName.trim().length < 2) {
      setError('يرجى إدخال اسمك الكريم.');
      return;
    }
    if (message.trim().length < 10) {
      setError('يرجى كتابة تفاصيل الرسالة أو البلاغ (10 أحرف على الأقل).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          senderName: senderName.trim(),
          contactInfo: contactInfo.trim(),
          recordReference: recordReference.trim(),
          message: message.trim(),
          accountEmail: user?.email || '',
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'تعذّر إرسال الرسالة حالياً، يرجى المحاولة مجدداً.');
        return;
      }

      setSubmitted(true);
      setRecordReference('');
      setMessage('');
    } catch {
      setError('تعذّر الاتصال بالخادم، يرجى التحقق من الإنترنت والمحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Return Navigation */}
      <div className="pb-6 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <span className="text-xs text-[#C5A47E]">مراسلة إدارة السجل</span>
      </div>

      {/* Header */}
      <header className="py-8 border-b border-white/10">
        <p className="text-xs text-[#C5A47E] mb-2">الدعم والتوثيق والتواصل المباشر</p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#F4F4F6] leading-tight">
          تواصل معنا أو أبلغ عن مشكلة
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] max-w-2xl leading-relaxed">
          تصل رسالتك مباشرةً إلى فريق إدارة وتوثيق سِجلّ الغوطة الشرقية لمراجعة التصحيحات
          التاريخية، معالجة البلاغات، أو الرد على استفساراتكم.
        </p>
      </header>

      {submitted ? (
        <div className="my-12 p-8 sm:p-10 rounded-2xl bg-[#131316] border border-[#C5A47E]/40 text-center max-w-2xl mx-auto space-y-5">
          <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
            تم إرسال رسالتك إلى الإدارة بنجاح
          </h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            شكراً لتعاونك في حفظ دقة وأمانة سِجلّ الغوطة الشرقية. سنقوم بمراجعة رسالتك والتعامل معها
            في أقرب وقت.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="px-5 py-2.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors"
            >
              إرسال رسالة أخرى
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-bold transition-colors"
            >
              العودة إلى الرئيسية
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="py-8 space-y-8">
          {/* Category Selection */}
          <section className="space-y-3">
            <label className="block text-xs font-semibold text-[#C5A47E]">
              1. اختر موضوع الرسالة أو البلاغ *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CATEGORIES.map((item) => {
                const Icon = item.icon;
                const selected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`p-4 rounded-xl text-right border transition-all ${
                      selected
                        ? 'bg-[#1C1C21] border-[#C5A47E] shadow-lg'
                        : 'bg-[#131316] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          selected ? 'text-[#C5A47E]' : 'text-[#A1A1AA]'
                        }`}
                      />
                      <span className="text-sm font-bold text-[#F4F4F6]">{item.label}</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">{item.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Form Details */}
          <section className="p-6 sm:p-8 rounded-2xl bg-[#131316] border border-white/10 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="contact-name" className="block text-xs text-[#A1A1AA] mb-1.5">
                  الاسم الكريم *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="أدخل اسمك"
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="contact-way" className="block text-xs text-[#A1A1AA] mb-1.5">
                  وسيلة للتواصل معك (بريد، واتساب، أو معرّف تيليغرام @)
                </label>
                <input
                  id="contact-way"
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="مثال: @username أو name@email.com (اختياري)"
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            {activeCategory.needsRecordRef && (
              <div>
                <label htmlFor="contact-ref" className="block text-xs text-[#A1A1AA] mb-1.5">
                  اسم الشهيد أو عنوان القصة / رقم السجل المعني
                </label>
                <input
                  id="contact-ref"
                  type="text"
                  value={recordReference}
                  onChange={(e) => setRecordReference(e.target.value)}
                  placeholder="مثال: الشهيد محمد... من عربين، أو رقم السجل m-arbin-..."
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="contact-message" className="block text-xs text-[#A1A1AA] mb-1.5">
                تفاصيل الرسالة أو البلاغ *
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب التفاصيل بوضوح ليتمكن فريق الإدارة من مساعدتك بأسرع وقت..."
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-3 text-sm leading-relaxed"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-400">
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#71717A]">
                تُحفظ بيانات التواصل بسرية تامة ولا تُنشر للعامة.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'جاري الإرسال...' : 'إرسال الرسالة إلى الإدارة'}</span>
              </button>
            </div>
          </section>
        </form>
      )}
    </div>
  );
}