import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  AtSign,
  Camera,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  Phone,
  PlusCircle,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AuthUser, MartyrRecord } from '../types';

interface ProfileViewProps {
  user: AuthUser;
  token: string | null;
  pendingCount: number;
  onBackHome: () => void;
  onOpenAdd: () => void;
  onGoMyPosts: () => void;
  onGoReview: () => void;
  onUserUpdated: (updatedUser: AuthUser) => void;
  onLogout: () => void;
}

async function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذّر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileView({
  user,
  token,
  pendingCount,
  onBackHome,
  onOpenAdd,
  onGoMyPosts,
  onGoReview,
  onUserUpdated,
  onLogout,
}: ProfileViewProps) {
  const [myMartyrs, setMyMartyrs] = useState<MartyrRecord[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  const [nameInput, setNameInput] = useState(user.name);
  const [usernameInput, setUsernameInput] = useState(user.username || '');
  const [phoneInput, setPhoneInput] = useState(user.phone || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl || null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(user.name);
    setUsernameInput(user.username || '');
    setPhoneInput(user.phone || '');
    setAvatarUrl(user.avatarUrl || null);
  }, [user]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoadingStats(true);

    fetch('/api/my-martyrs', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { martyrs: MartyrRecord[] };
        if (!cancelled) {
          setMyMartyrs(data.martyrs || []);
        }
      })
      .catch(() => {
        // Ignore transient stats error
      })
      .finally(() => {
        if (!cancelled) setLoadingStats(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const approvedCount = myMartyrs.filter((m) => m.status === 'approved').length;
  const userPendingCount = myMartyrs.filter((m) => m.status === 'pending').length;
  const totalFatiha = myMartyrs.reduce((sum, m) => sum + (m.fatihaCount || 0), 0);

  const initialLetter = (nameInput.trim() || user.name.trim()).charAt(0) || 'م';
  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('ar-SY', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;

    if (!file.type.startsWith('image/')) {
      setSaveError('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WEBP).');
      return;
    }

    setUploadingAvatar(true);
    setSaveError('');
    setSaveMessage('');

    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      const uploadRes = await fetch('/api/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });

      const uploadData = (await uploadRes.json()) as { photoUrl?: string; error?: string };
      if (!uploadRes.ok || !uploadData.photoUrl) {
        setSaveError(uploadData.error || 'تعذّر رفع الصورة الشخصية.');
        return;
      }

      const profileRes = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: nameInput.trim() || user.name,
          username: usernameInput.trim(),
          phone: phoneInput.trim(),
          avatarUrl: uploadData.photoUrl,
        }),
      });

      const profileData = (await profileRes.json()) as { user?: AuthUser; error?: string };
      if (!profileRes.ok || !profileData.user) {
        setSaveError(profileData.error || 'تعذّر حفظ الصورة في الملف الشخصي.');
        return;
      }

      setAvatarUrl(uploadData.photoUrl);
      onUserUpdated(profileData.user);
      setSaveMessage('تم تحديث صورتك الشخصية بنجاح.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'حدث خطأ أثناء رفع الصورة.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!token || !avatarUrl) return;
    setUploadingAvatar(true);
    setSaveError('');
    setSaveMessage('');

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: nameInput.trim() || user.name,
          username: usernameInput.trim(),
          phone: phoneInput.trim(),
          avatarUrl: null,
        }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setSaveError(data.error || 'تعذّر إزالة الصورة.');
        return;
      }
      setAvatarUrl(null);
      onUserUpdated(data.user);
      setSaveMessage('تمت إزالة الصورة الشخصية.');
    } catch {
      setSaveError('تعذّر الاتصال بالخادم.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const trimmedName = nameInput.trim();
    if (trimmedName.length < 2) {
      setSaveError('يرجى إدخال الاسم الظاهر (حرفين على الأقل).');
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveMessage('');

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: trimmedName,
          username: usernameInput.trim(),
          phone: phoneInput.trim(),
          avatarUrl,
        }),
      });

      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setSaveError(data.error || 'تعذّر حفظ بيانات الملف الشخصي.');
        return;
      }

      onUserUpdated(data.user);
      setSaveMessage('تم حفظ تعديلات ملفك الشخصي بنجاح.');
    } catch {
      setSaveError('تعذّر الاتصال بالخادم.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setPasswordError('');
    setPasswordMessage('');

    if (newPassword.length < 6) {
      setPasswordError('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('كلمتا المرور الجديدتان غير متطابقتين.');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPasswordError(data.error || 'تعذّر تغيير كلمة المرور.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage('تم تحديث كلمة المرور بنجاح.');
    } catch {
      setPasswordError('تعذّر الاتصال بالخادم.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 text-xs text-[#A1A1AA] hover:text-[#C5A47E] transition-colors mb-6"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى الرئيسية</span>
      </button>

      {/* Profile Header & Avatar Card */}
      <div className="rounded-2xl bg-[#131316] border border-white/10 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-7 border-b border-white/10">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#C5A47E]/15 border border-[#C5A47E]/40 overflow-hidden flex items-center justify-center text-3xl font-editorial font-bold text-[#C5A47E]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initialLetter}</span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
              />

              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title="تغيير الصورة الشخصية"
                className="absolute -bottom-2 -left-2 w-9 h-9 rounded-xl bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] shadow-lg flex items-center justify-center transition-colors disabled:opacity-60"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
                  {user.name}
                </h1>
                {user.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C5A47E]/15 text-[#C5A47E] border border-[#C5A47E]/30">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    مُراجع ومشرف السجل
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                    <UserCheck className="w-3.5 h-3.5" />
                    حساب موثّق
                  </span>
                )}
              </div>

              {user.username && (
                <p dir="ltr" className="text-xs font-mono text-[#C5A47E] mt-1 text-right">
                  @{user.username}
                </p>
              )}

              <p dir="ltr" className="text-xs text-[#A1A1AA] mt-1 text-right">
                {user.email}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-2.5">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-[#C5A47E] hover:underline disabled:opacity-60"
                >
                  {uploadingAvatar ? 'جارٍ رفع الصورة...' : 'تغيير الصورة الشخصية'}
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 disabled:opacity-60"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>حذف الصورة</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="self-start sm:self-center px-3.5 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-semibold text-rose-300 inline-flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>

        {/* Public Visibility Notice */}
        <div className="mt-6 rounded-xl bg-[#0A0A0C] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#F4F4F6]">
            <Eye className="w-4 h-4 text-[#C5A47E] shrink-0" />
            <span>
              ما يراه زوار الموقع عند مساهماتك: <strong>صورتك الشخصية واسمك فقط</strong>.
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#A1A1AA]">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>رقم هاتفك وبريدك محفوظان بخصوصية تامة</span>
          </div>
        </div>

        {/* Edit Account Details Form */}
        <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="flex items-center justify-between text-xs text-[#A1A1AA] mb-1.5"
              >
                <span>الاسم الظاهر للناس *</span>
                <span className="text-[11px] text-[#C5A47E]">عام</span>
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="اكتب اسمك كما يظهر في السجل"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="flex items-center justify-between text-xs text-[#A1A1AA] mb-1.5"
              >
                <span>اسم المستخدم (Username)</span>
                <span className="text-[11px] text-[#71717A]">اختياري</span>
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-username"
                  type="text"
                  dir="ltr"
                  maxLength={30}
                  value={usernameInput}
                  onChange={(e) =>
                    setUsernameInput(e.target.value.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase())
                  }
                  placeholder="ahmad_ghouta"
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] pl-9 pr-3.5 py-2.5 text-sm text-left"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profile-phone"
                className="flex items-center justify-between text-xs text-[#A1A1AA] mb-1.5"
              >
                <span>رقم الهاتف (اختياري)</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                  <EyeOff className="w-3 h-3" />
                  مخفي تماماً عن الزوار
                </span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-phone"
                  type="tel"
                  dir="ltr"
                  maxLength={25}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+90 5XX XXX XX XX"
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] pl-9 pr-3.5 py-2.5 text-sm text-left"
                />
              </div>
            </div>
          </div>

          {saveMessage && (
            <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2.5">
              {saveMessage}
            </p>
          )}
          {saveError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3.5 py-2.5">
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-xs text-[#71717A]">
              {joinedDate ? `تاريخ الانضمام: ${joinedDate}` : ''}
            </span>

            <button
              type="submit"
              disabled={saving || uploadingAvatar}
              className="px-6 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'جارٍ حفظ التعديلات...' : 'حفظ بيانات الملف الشخصي'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Password Change Section */}
      <div className="mt-6 rounded-2xl bg-[#131316] border border-white/10 p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <KeyRound className="w-4 h-4 text-[#C5A47E]" />
          <h2 className="font-editorial text-xl font-bold text-[#F4F4F6]">
            تغيير كلمة المرور
          </h2>
        </div>
        <p className="text-xs text-[#A1A1AA] mb-5">
          لتعزيز أمان حسابك يمكنك تحديث كلمة المرور في أي وقت (6 أحرف على الأقل).
        </p>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pw-current" className="block text-xs text-[#A1A1AA] mb-1.5">
                كلمة المرور الحالية *
              </label>
              <input
                id="pw-current"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pw-new" className="block text-xs text-[#A1A1AA] mb-1.5">
                كلمة المرور الجديدة *
              </label>
              <input
                id="pw-new"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pw-confirm" className="block text-xs text-[#A1A1AA] mb-1.5">
                تأكيد كلمة المرور الجديدة *
              </label>
              <input
                id="pw-confirm"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="أعد كتابة الجديدة"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {passwordMessage && (
            <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2.5">
              {passwordMessage}
            </p>
          )}
          {passwordError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3.5 py-2.5">
              {passwordError}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={changingPassword}
              className="px-5 py-2.5 rounded-lg bg-[#1C1C21] hover:bg-white/10 border border-white/15 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5 text-[#C5A47E]" />
              <span>{changingPassword ? 'جارٍ التحديث...' : 'تحديث كلمة المرور'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Contribution Stats */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-[#131316] border border-white/10 p-5">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="text-xs">السِّير المعتمدة في السجل</span>
            <FileText className="w-4 h-4 text-[#C5A47E]" />
          </div>
          <p className="font-editorial text-3xl font-bold text-[#F4F4F6]">
            {loadingStats ? '—' : approvedCount}
          </p>
        </div>

        <div className="rounded-xl bg-[#131316] border border-white/10 p-5">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="text-xs">بانتظار المراجعة</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="font-editorial text-3xl font-bold text-[#F4F4F6]">
            {loadingStats ? '—' : userPendingCount}
          </p>
        </div>

        <div className="rounded-xl bg-[#131316] border border-white/10 p-5">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="text-xs">قراءات الفاتحة على ما وثّقت</span>
            <Heart className="w-4 h-4 text-rose-400" />
          </div>
          <p className="font-editorial text-3xl font-bold text-[#F4F4F6]">
            {loadingStats ? '—' : totalFatiha}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onOpenAdd}
          className="rounded-xl bg-[#131316] hover:bg-white/[0.03] border border-white/10 hover:border-[#C5A47E]/50 p-5 text-right transition-colors flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-[#C5A47E]/15 text-[#C5A47E] flex items-center justify-center shrink-0">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F4F4F6]">إضافة سيرة شهيد جديدة</h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              توثيق سيرة وصورة شهيد وحفظها في قسم مدينته.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoMyPosts}
          className="rounded-xl bg-[#131316] hover:bg-white/[0.03] border border-white/10 hover:border-[#C5A47E]/50 p-5 text-right transition-colors flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-white/5 text-[#F4F4F6] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F4F4F6]">
              إدارة مشاركاتي ({myMartyrs.length})
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              عرض جميع السِّير التي أضفتها وتعديل بياناتها أو صورها.
            </p>
          </div>
        </button>

        {user.role === 'admin' && (
          <button
            type="button"
            onClick={onGoReview}
            className="sm:col-span-2 rounded-xl bg-[#C5A47E]/10 hover:bg-[#C5A47E]/15 border border-[#C5A47E]/35 p-5 text-right transition-colors flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#C5A47E]/20 text-[#C5A47E] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#F4F4F6]">لوحة مراجعة واعتماد السِّير</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  مراجعة المشاركات الجديدة واعتمادها للنشر في السجل العام.
                </p>
              </div>
            </div>
            {pendingCount > 0 && (
              <span className="px-3 py-1 rounded-full bg-[#C5A47E] text-[#0A0A0C] text-xs font-bold">
                {pendingCount} بانتظار المراجعة
              </span>
            )}
          </button>
        )}
      </div>
    </section>
  );
}