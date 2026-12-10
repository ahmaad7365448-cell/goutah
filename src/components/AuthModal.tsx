import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AuthUser } from '../types';
import { supabaseClient } from '../lib/supabaseClient';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthModal({
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { error: oauthError } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (oauthError) {
        setError('تعذّر بدء تسجيل الدخول عبر Google، تأكد من تفعيله في إعدادات Supabase.');
        setGoogleLoading(false);
      }
    } catch {
      setError('تعذّر الاتصال بخدمة Google، يرجى المحاولة مجدداً.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };

      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'تعذّر إتمام العملية، يرجى التحقق من البيانات.');
        return;
      }

      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('تعذّر الاتصال بالخادم، يرجى المحاولة مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-xl bg-[#131316]/95 backdrop-blur-md border border-white/10 p-6 sm:p-8 relative shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute left-4 top-4 w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#F4F4F6] hover:bg-white/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs text-[#C5A47E] mb-1.5">حسابات الموثّقين</p>
        <h2 id="auth-modal-title" className="font-editorial text-2xl font-bold text-[#F4F4F6]">
          {mode === 'login' ? 'تسجيل الدخول إلى السجل' : 'إنشاء حساب موثّق جديد'}
        </h2>
        <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
          يتيح لك الحساب الموثّق نشر سِيَر الشهداء وصورهم وحفظها في أقسام المدن.
        </p>

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading || loading}
          className="mt-5 w-full py-2.5 px-4 rounded-lg bg-[#0A0A0C] hover:bg-white/[0.04] border border-white/15 hover:border-[#C5A47E]/60 text-[#F4F4F6] font-semibold text-sm inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-60"
        >
          <GoogleIcon />
          <span>{googleLoading ? 'جارٍ التحويل إلى Google...' : 'المتابعة باستخدام Google'}</span>
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] text-[#71717A]">أو عبر البريد الإلكتروني</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 rounded-lg border border-white/10 bg-[#0A0A0C] p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-md text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-[#F4F4F6] text-[#0A0A0C]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-md text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-[#F4F4F6] text-[#0A0A0C]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            إنشاء حساب جديد
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs text-[#A1A1AA] mb-1.5">
                الاسم الكامل *
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد محمد الشامي"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs text-[#A1A1AA] mb-1.5">
              البريد الإلكتروني *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-lg text-left bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs text-[#A1A1AA] mb-1.5">
              كلمة المرور *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 أحرف على الأقل"
              className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
          >
            {loading
              ? 'يرجى الانتظار...'
              : mode === 'login'
                ? 'دخول'
                : 'إنشاء الحساب والدخول'}
          </button>
        </form>
      </div>
    </div>
  );
}