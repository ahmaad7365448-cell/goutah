import { useCallback, useEffect, useRef, useState } from 'react';
import { AddMartyrView } from './components/AddMartyrView';
import { AuthModal } from './components/AuthModal';
import { CitiesIndexView } from './components/CitiesIndexView';
import { CityView } from './components/CityView';
import { ContactView } from './components/ContactView';
import { Header, type NavDestination } from './components/Header';
import { HomeView } from './components/HomeView';
import { LatestMartyrsView } from './components/LatestMartyrsView';
import { MartyrProfileView } from './components/MartyrProfileView';
import { MyPostsView } from './components/MyPostsView';
import { ProfileView } from './components/ProfileView';
import { ReviewPanelView } from './components/ReviewPanelView';
import { StoriesView } from './components/StoriesView';
import { VideosView } from './components/VideosView';
import { supabaseClient } from './lib/supabaseClient';
import type { ArchiveStats, AuthUser, CityInfo, MartyrRecord, StoryRecord, Tribute } from './types';

const SESSION_STORAGE_KEY = 'ghouta_session_token';

function parseHashDestination(): NavDestination {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('martyr=')) {
    const id = decodeURIComponent(hash.slice('martyr='.length));
    if (id) return { view: 'martyr', martyrId: id };
  }
  if (hash.startsWith('city=')) {
    const id = decodeURIComponent(hash.slice('city='.length));
    if (id) return { view: 'city', cityId: id };
  }
  if (hash.startsWith('story=')) {
    const id = decodeURIComponent(hash.slice('story='.length));
    if (id) return { view: 'stories', storyId: id };
  }
  if (hash === 'stories') return { view: 'stories' };
  if (hash === 'videos') return { view: 'videos' };
  if (hash === 'cities') return { view: 'cities' };
  if (hash === 'latest') return { view: 'latest' };
  if (hash === 'add') return { view: 'add' };
  if (hash === 'my-posts') return { view: 'my-posts' };
  if (hash === 'review') return { view: 'review' };
  if (hash === 'profile') return { view: 'profile' };
  if (hash === 'contact') return { view: 'contact' };
  return { view: 'home' };
}

export default function App() {
  const [nav, setNav] = useState<NavDestination>(() => parseHashDestination());
  const [cities, setCities] = useState<CityInfo[]>([]);
  const [martyrs, setMartyrs] = useState<MartyrRecord[]>([]);
  const [stories, setStories] = useState<StoryRecord[]>([]);
  const [stats, setStats] = useState<ArchiveStats>({
    totalMartyrs: 0,
    totalCities: 16,
    activeCities: 0,
    totalFatiha: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [pendingCount, setPendingCount] = useState(0);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [openStoryComposeAfterAuth, setOpenStoryComposeAfterAuth] = useState(false);
  const [preferredAddCity, setPreferredAddCity] = useState<string>('arbin');
  const exchangingGoogleRef = useRef(false);

  const persistToken = useCallback((nextToken: string | null) => {
    setToken(nextToken);
    try {
      if (nextToken) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, nextToken);
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleConsumeComposeRequest = useCallback(() => {
    setOpenStoryComposeAfterAuth(false);
  }, []);

  const navigate = useCallback((dest: NavDestination) => {
    setNav(dest);
    if (dest.view !== 'stories') {
      setOpenStoryComposeAfterAuth(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (dest.view === 'home') {
      window.history.replaceState(null, '', '#');
    } else if (dest.view === 'stories') {
      window.history.replaceState(
        null,
        '',
        dest.storyId ? `#story=${encodeURIComponent(dest.storyId)}` : '#stories'
      );
    } else if (dest.view === 'videos') {
      window.history.replaceState(null, '', '#videos');
    } else if (dest.view === 'cities') {
      window.history.replaceState(null, '', '#cities');
    } else if (dest.view === 'latest') {
      window.history.replaceState(null, '', '#latest');
    } else if (dest.view === 'city') {
      window.history.replaceState(null, '', `#city=${encodeURIComponent(dest.cityId)}`);
    } else if (dest.view === 'martyr') {
      window.history.replaceState(null, '', `#martyr=${encodeURIComponent(dest.martyrId)}`);
    } else if (dest.view === 'add') {
      window.history.replaceState(null, '', '#add');
    } else if (dest.view === 'my-posts') {
      window.history.replaceState(null, '', '#my-posts');
    } else if (dest.view === 'review') {
      window.history.replaceState(null, '', '#review');
    } else if (dest.view === 'profile') {
      window.history.replaceState(null, '', '#profile');
    } else if (dest.view === 'contact') {
      window.history.replaceState(null, '', '#contact');
    }
  }, []);

  const refreshPendingCount = useCallback(async (authToken: string | null, authUser: AuthUser | null) => {
    if (!authToken || authUser?.role !== 'admin') {
      setPendingCount(0);
      return;
    }
    try {
      const res = await fetch('/api/review/martyrs', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { martyrs: MartyrRecord[] };
      setPendingCount(data.martyrs.filter((m) => m.status === 'pending').length);
    } catch {
      // Ignore transient count fetch errors
    }
  }, []);

  const fetchStoriesWithAuth = useCallback(async (authToken: string | null) => {
    try {
      const res = await fetch('/api/stories', {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { stories: StoryRecord[] };
      setStories(data.stories);
    } catch {
      // Ignore transient story fetch error
    }
  }, []);

  const fetchArchive = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [citiesRes, martyrsRes, storiesRes] = await Promise.all([
        fetch('/api/cities'),
        fetch('/api/martyrs'),
        fetch('/api/stories', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }),
      ]);
      if (!citiesRes.ok || !martyrsRes.ok || !storiesRes.ok) {
        throw new Error('تعذّر تحميل بيانات السجل');
      }
      const citiesData = (await citiesRes.json()) as {
        cities: CityInfo[];
        stats: ArchiveStats;
      };
      const martyrsData = (await martyrsRes.json()) as {
        martyrs: MartyrRecord[];
        stats: ArchiveStats;
      };
      const storiesData = (await storiesRes.json()) as {
        stories: StoryRecord[];
      };
      setCities(citiesData.cities);
      setMartyrs(martyrsData.martyrs);
      setStories(storiesData.stories);
      setStats(martyrsData.stats);
    } catch {
      setLoadError('تعذّر الاتصال بخادم السجل. يرجى تحديث الصفحة.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchArchive();
  }, [fetchArchive]);

  useEffect(() => {
    void fetchStoriesWithAuth(token);
  }, [token, user?.id, fetchStoriesWithAuth]);

  // Restore saved session token on initial load
  useEffect(() => {
    if (!token || user) return;
    let cancelled = false;

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          if (!cancelled) {
            persistToken(null);
            setUser(null);
          }
          return;
        }
        const data = (await res.json()) as { user?: AuthUser };
        if (!cancelled && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Ignore transient network error
      });

    return () => {
      cancelled = true;
    };
  }, [token, user, persistToken]);

  // Handle Google OAuth callback session from Supabase
  useEffect(() => {
    const exchangeGoogleSession = async (accessToken: string) => {
      if (exchangingGoogleRef.current) return;
      exchangingGoogleRef.current = true;
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken }),
        });
        const data = (await res.json()) as { token?: string; user?: AuthUser; error?: string };
        if (res.ok && data.token && data.user) {
          persistToken(data.token);
          setUser(data.user);
          setAuthModalMode(null);
        }
      } catch {
        // Ignore transient OAuth exchange errors
      } finally {
        await supabaseClient.auth.signOut();
        if (window.location.hash.includes('access_token=')) {
          window.history.replaceState(null, '', '#');
        }
        exchangingGoogleRef.current = false;
      }
    };

    void supabaseClient.auth.getSession().then(({ data }) => {
      if (data.session?.access_token) {
        void exchangeGoogleSession(data.session.access_token);
      }
    });

    const {
      data: { subscription },
    } = supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.access_token) {
        void exchangeGoogleSession(session.access_token);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [persistToken]);

  useEffect(() => {
    void refreshPendingCount(token, user);
  }, [token, user, refreshPendingCount]);

  useEffect(() => {
    const onHashChange = () => {
      setNav(parseHashDestination());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleOpenAdd = (cityId = 'arbin') => {
    setPreferredAddCity(cityId);
    navigate({ view: 'add' });
  };

  const handleAuthenticated = (newToken: string, authedUser: AuthUser) => {
    persistToken(newToken);
    setUser(authedUser);
  };

  const handleLogout = () => {
    void supabaseClient.auth.signOut();
    persistToken(null);
    setUser(null);
    setPendingCount(0);
    if (nav.view === 'my-posts' || nav.view === 'review' || nav.view === 'profile') {
      navigate({ view: 'home' });
    }
  };

  const handleReadFatiha = async (martyrId: string) => {
    const res = await fetch(`/api/martyrs/${encodeURIComponent(martyrId)}/fatiha`, {
      method: 'POST',
    });
    if (!res.ok) return;
    const data = (await res.json()) as { fatihaCount: number; stats: ArchiveStats };
    setMartyrs((prev) =>
      prev.map((m) => (m.id === martyrId ? { ...m, fatihaCount: data.fatihaCount } : m))
    );
    setStats(data.stats);
  };

  const handleAddTribute = async (
    martyrId: string,
    payload: { authorName: string; relation: string; message: string }
  ): Promise<Tribute> => {
    const res = await fetch(`/api/martyrs/${encodeURIComponent(martyrId)}/tributes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { tribute?: Tribute; error?: string };
    if (!res.ok || !data.tribute) {
      throw new Error(data.error || 'تعذّر إرسال المشاركة.');
    }
    const createdTribute = data.tribute;
    setMartyrs((prev) =>
      prev.map((m) =>
        m.id === martyrId ? { ...m, tributes: [createdTribute, ...m.tributes] } : m
      )
    );
    return createdTribute;
  };

  const handlePublished = (result: { martyr: MartyrRecord; cities: CityInfo[] }) => {
    setCities(result.cities);
    if (result.martyr.status === 'approved') {
      setMartyrs((prev) => [result.martyr, ...prev]);
      setStats((prev) => ({
        ...prev,
        totalMartyrs: prev.totalMartyrs + 1,
      }));
    } else {
      setPendingCount((prev) => prev + 1);
    }
  };

  const handleArchiveChanged = async () => {
    await Promise.all([fetchArchive(), refreshPendingCount(token, user)]);
  };

  const activeCity =
    nav.view === 'city'
      ? cities.find((c) => c.id === nav.cityId) ?? cities[0]
      : undefined;

  const activeMartyr =
    nav.view === 'martyr' ? martyrs.find((m) => m.id === nav.martyrId) : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0C] text-[#F4F4F6]">
      <Header
        currentView={nav}
        user={user}
        pendingCount={pendingCount}
        onNavigate={(dest) => {
          if (dest.view === 'add') {
            handleOpenAdd('arbin');
          } else {
            navigate(dest);
          }
        }}
        onOpenAuth={() => {
          setOpenStoryComposeAfterAuth(false);
          setAuthModalMode('login');
        }}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center text-[#A1A1AA]">
            جاري تحميل سِجلّ الغوطة الشرقية...
          </div>
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center">
            <p className="text-rose-400 mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchArchive()}
              className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : nav.view === 'contact' ? (
          <ContactView user={user} onBackHome={() => navigate({ view: 'home' })} />
        ) : nav.view === 'profile' ? (
          user ? (
            <ProfileView
              user={user}
              token={token}
              pendingCount={pendingCount}
              onBackHome={() => navigate({ view: 'home' })}
              onOpenAdd={() => handleOpenAdd('arbin')}
              onGoMyPosts={() => navigate({ view: 'my-posts' })}
              onGoReview={() => navigate({ view: 'review' })}
              onUserUpdated={(updatedUser) => setUser(updatedUser)}
              onLogout={handleLogout}
            />
          ) : token ? (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center text-[#A1A1AA]">
              جاري تحميل ملفك الشخصي...
            </div>
          ) : (
            <div className="max-w-xl mx-auto px-4 py-20 text-center">
              <p className="text-[#A1A1AA] mb-4">يرجى تسجيل الدخول لعرض ملفك الشخصي.</p>
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
              >
                تسجيل الدخول
              </button>
            </div>
          )
        ) : nav.view === 'home' ? (
          <HomeView
            cities={cities}
            martyrs={martyrs}
            stats={stats}
            onSelectCity={(cityId) => navigate({ view: 'city', cityId })}
            onSelectMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onOpenCities={() => navigate({ view: 'cities' })}
            onOpenLatest={() => navigate({ view: 'latest' })}
            onOpenAdd={() => handleOpenAdd('arbin')}
            onOpenStories={() => navigate({ view: 'stories' })}
            onOpenVideos={() => navigate({ view: 'videos' })}
          />
        ) : nav.view === 'stories' ? (
          <StoriesView
            stories={stories}
            cities={cities}
            user={user}
            token={token}
            selectedStoryId={nav.storyId ?? null}
            openComposeRequested={openStoryComposeAfterAuth}
            onConsumeComposeRequest={handleConsumeComposeRequest}
            onSelectStory={(storyId) =>
              navigate(storyId ? { view: 'stories', storyId } : { view: 'stories' })
            }
            onRequireAuthForStory={() => {
              setOpenStoryComposeAfterAuth(true);
              setAuthModalMode('login');
            }}
            onStoryCreated={(newStory) => setStories((prev) => [newStory, ...prev])}
            onStoryUpdated={(updatedStory) =>
              setStories((prev) =>
                prev.map((s) => (s.id === updatedStory.id ? updatedStory : s))
              )
            }
            onStoryDeleted={(deletedId) =>
              setStories((prev) => prev.filter((s) => s.id !== deletedId))
            }
            onStoryRead={(storyId, readCount) =>
              setStories((prev) =>
                prev.map((s) => (s.id === storyId ? { ...s, readCount } : s))
              )
            }
            onBackHome={() => navigate({ view: 'home' })}
          />
        ) : nav.view === 'videos' ? (
          <VideosView
            cities={cities}
            user={user}
            token={token}
            onRequireAuth={() => setAuthModalMode('login')}
            onBackHome={() => navigate({ view: 'home' })}
          />
        ) : nav.view === 'cities' ? (
          <CitiesIndexView
            cities={cities}
            onSelectCity={(cityId) => navigate({ view: 'city', cityId })}
          />
        ) : nav.view === 'latest' ? (
          <LatestMartyrsView
            martyrs={martyrs}
            onBackHome={() => navigate({ view: 'home' })}
            onSelectMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onOpenAdd={() => handleOpenAdd('arbin')}
          />
        ) : nav.view === 'city' && activeCity ? (
          <CityView
            key={activeCity.id}
            city={activeCity}
            allCities={cities}
            cityMartyrs={martyrs.filter((m) => m.cityId === activeCity.id)}
            onBackHome={() => navigate({ view: 'home' })}
            onSelectCity={(cityId) => navigate({ view: 'city', cityId })}
            onSelectMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onOpenAdd={(cid) => handleOpenAdd(cid)}
          />
        ) : nav.view === 'martyr' && activeMartyr ? (
          <MartyrProfileView
            key={activeMartyr.id}
            martyr={activeMartyr}
            onBackCity={(cityId) => navigate({ view: 'city', cityId })}
            onReadFatiha={handleReadFatiha}
            onAddTribute={handleAddTribute}
          />
        ) : nav.view === 'add' ? (
          <AddMartyrView
            cities={cities}
            existingMartyrs={martyrs}
            defaultCityId={preferredAddCity}
            user={user}
            token={token}
            onBack={() => navigate({ view: 'home' })}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onSelectExistingMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onGoMyPosts={() => navigate({ view: 'my-posts' })}
            onGoReview={() => navigate({ view: 'review' })}
            onPublished={handlePublished}
          />
        ) : nav.view === 'my-posts' ? (
          <MyPostsView
            cities={cities}
            user={user}
            token={token}
            onBackHome={() => navigate({ view: 'home' })}
            onOpenAdd={() => handleOpenAdd('arbin')}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onSelectMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onUpdated={handleArchiveChanged}
          />
        ) : nav.view === 'review' ? (
          <ReviewPanelView
            user={user}
            token={token}
            onBackHome={() => navigate({ view: 'home' })}
            onSelectMartyr={(martyrId) => navigate({ view: 'martyr', martyrId })}
            onArchiveChanged={handleArchiveChanged}
          />
        ) : (
          <div className="max-w-xl mx-auto px-4 py-20 text-center">
            <p className="text-[#A1A1AA] mb-4">السيرة أو الصفحة المطلوبة غير متوفرة.</p>
            <button
              type="button"
              onClick={() => navigate({ view: 'home' })}
              className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
            >
              العودة إلى الرئيسية
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#131316]/80 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-3">
            <span className="font-editorial text-base text-[#F4F4F6]">
              سِجلّ الغوطة الشرقية
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>منصة إنسانية وتاريخية لحفظ ذاكرة الشهداء</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => navigate({ view: 'city', cityId: 'arbin' })}
              className="hover:text-[#C5A47E] transition-colors"
            >
              قسم عربين
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'stories' })}
              className="hover:text-[#C5A47E] transition-colors"
            >
              قصص وشهادات
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'videos' })}
              className="hover:text-[#C5A47E] transition-colors"
            >
              فيديوهات وثائقية
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'cities' })}
              className="hover:text-[#C5A47E] transition-colors"
            >
              مدن الغوطة
            </button>
            <button
              type="button"
              onClick={() => handleOpenAdd('arbin')}
              className="hover:text-[#C5A47E] transition-colors"
            >
              إضافة سيرة
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'contact' })}
              className="text-[#C5A47E] hover:underline underline-offset-4 transition-colors"
            >
              تواصل معنا / إبلاغ
            </button>
          </div>
        </div>
      </footer>

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={handleAuthenticated}
        />
      )}
    </div>
  );
}