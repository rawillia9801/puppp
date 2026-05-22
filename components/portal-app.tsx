"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Download,
  FileText,
  Heart,
  HeartHandshake,
  Home,
  Lock,
  Mail,
  Menu,
  MapPin,
  MessageCircle,
  MoreVertical,
  Paperclip,
  PawPrint,
  Phone,
  Send,
  ShieldCheck,
  Upload,
  UserRound,
  X
} from "lucide-react";
import type { PortalCounts } from "@/lib/portal-bff";
import { supabase } from "@/lib/supabase";
import {
  brand,
  conversations,
  documents,
  images,
  milestones,
  navItems,
  payments,
  pupdates,
  resources,
  samplePuppy,
  sampleUser,
  summaryCards
} from "@/lib/portal-data";

type StatusTone = "teal" | "green" | "gold" | "pink" | "blue" | "muted";
type PortalUser = typeof sampleUser;
type AuthMode = "login" | "signup";

const authStorageKey = "swva-puppy-portal-session";
const authUsersStorageKey = "swva-puppy-portal-users";

const fallbackCounts: PortalCounts = {
  notifications: 5,
  pupdates: 3,
  messages: 2,
  documentsReady: 1,
  paymentsDue: 1
};

const routeTitles: Record<string, string> = {
  overview: "Overview",
  application: "Application",
  "my-puppy": "My Puppy",
  pupdates: "Pupdates",
  documents: "Documents",
  payments: "Payments",
  messages: "Messages",
  transportation: "Transportation",
  resources: "Resources",
  profile: "My Profile"
};

export function PortalApp({ slug }: { slug: string }) {
  const requestedAuthMode: AuthMode | null = slug === "login" || slug === "signup" ? slug : null;
  const active = routeTitles[slug] ? slug : "overview";
  const auth = usePortalAuth();
  const portalUser = auth.user ?? sampleUser;
  const isPreview = !auth.user;
  const showAuthScreen = !auth.user && requestedAuthMode !== null;
  const counts = usePortalCounts(portalUser, isPreview, !auth.loading && !showAuthScreen);
  const showBuyerSetupState = !isPreview && active !== "profile" && active !== "resources";

  if (auth.loading) {
    return <AuthLoading />;
  }

  if (showAuthScreen) {
    return (
      <AuthScreen
        initialMode={requestedAuthMode}
        onLogin={auth.login}
        onSignup={auth.signup}
        onUseMock={auth.useMockPortal}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--ivory)] text-[var(--text-primary)]">
      <PortalShell active={active} user={portalUser} onSignOut={auth.signOut} isPreview={isPreview} counts={counts}>
        {showBuyerSetupState ? (
          <BuyerDataPendingPage active={active} user={portalUser} />
        ) : (
          <>
            {active === "overview" && <OverviewPage user={portalUser} />}
            {active === "application" && <ApplicationPage user={portalUser} />}
            {active === "my-puppy" && <MyPuppyPage />}
            {active === "pupdates" && <PupdatesPage />}
            {active === "documents" && <DocumentsPage user={portalUser} />}
            {active === "payments" && <PaymentsPage user={portalUser} />}
            {active === "messages" && <MessagesPage user={portalUser} />}
            {active === "transportation" && <TransportationPage user={portalUser} />}
            {active === "resources" && <ResourcesPage />}
            {active === "profile" && <ProfilePage user={portalUser} />}
          </>
        )}
      </PortalShell>
    </div>
  );
}

function usePortalAuth() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function hydrateUser() {
      const stored = readStoredUser(authStorageKey);
      if (stored) {
        activatePortalUser(stored, setUser);
        setLoading(false);
        return;
      }

      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data } = await supabase.auth.getUser();
      if (!isMounted) return;

      if (data.user) {
        activatePortalUser(createPortalUserFromAuth(data.user), setUser);
      }
      setLoading(false);
    }

    hydrateUser();

    const authSubscription = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        activatePortalUser(createPortalUserFromAuth(session.user), setUser);
      } else {
        localStorage.removeItem(authStorageKey);
        setUser(null);
      }
    }).data.subscription;

    return () => {
      isMounted = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  async function login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error("Please enter your email address.");
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password
      });
      if (!error && data.user) {
        activatePortalUser(createPortalUserFromAuth(data.user), setUser);
        return;
      }
    }

    const storedUsers = readStoredUsers();
    const stored = storedUsers[normalizedEmail];
    if (!stored) {
      throw new Error("We could not find a mock portal account for that email. Create an account or use the sample portal.");
    }
    if (stored.password && stored.password !== password) {
      throw new Error("That password does not match this mock portal account.");
    }
    activatePortalUser(stored.user, setUser);
  }

  async function signup(input: SignupInput) {
    const nextUser = createPortalUser(input);

    if (supabase) {
      const { error } = await supabase.auth.signUp({
        email: nextUser.email,
        password: input.password,
        options: {
          data: {
            first_name: nextUser.firstName,
            last_name: nextUser.lastName,
            phone: nextUser.phone,
            mailing_address: nextUser.mailingAddress,
            city: nextUser.city,
            state: nextUser.state,
            postal_code: nextUser.postalCode
          }
        }
      });
      if (error) {
        throw new Error(error.message);
      }
    }

    const storedUsers = readStoredUsers();
    storedUsers[nextUser.email.toLowerCase()] = {
      password: input.password,
      user: nextUser
    };
    localStorage.setItem(authUsersStorageKey, JSON.stringify(storedUsers));
    activatePortalUser(nextUser, setUser);
  }

  function useMockPortal() {
    window.location.assign("/portal");
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(authStorageKey);
    setUser(null);
  }

  return { user, loading, login, signup, useMockPortal, signOut };
}

function usePortalCounts(user: PortalUser, isPreview: boolean, enabled: boolean) {
  const [counts, setCounts] = useState<PortalCounts>(fallbackCounts);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let isMounted = true;

    async function loadCounts() {
      try {
        const headers: Record<string, string> = {};
        if (!isPreview) {
          const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
          const token = data.session?.access_token;
          if (token) {
            headers.authorization = `Bearer ${token}`;
          } else {
            headers["x-portal-mock-email"] = user.email;
          }
        }

        const response = await fetch(`/api/portal/overview${isPreview ? "?preview=1" : ""}`, {
          headers,
          cache: "no-store"
        });
        if (!response.ok) return;

        const payload = (await response.json()) as { counts?: Partial<PortalCounts> };
        if (isMounted && payload.counts) {
          setCounts({ ...fallbackCounts, ...payload.counts });
        }
      } catch {
        if (isMounted) setCounts(fallbackCounts);
      }
    }

    loadCounts();

    return () => {
      isMounted = false;
    };
  }, [enabled, isPreview, user.email]);

  return counts;
}

type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  mailingAddress?: string;
  city?: string;
  state?: string;
  postalCode?: string;
};

function createPortalUser(input: Partial<SignupInput>): PortalUser {
  const firstName = input.firstName?.trim() || sampleUser.firstName;
  const lastName = input.lastName?.trim() || sampleUser.lastName;
  const email = input.email?.trim().toLowerCase() || sampleUser.email;
  const phone = input.phone?.trim() || sampleUser.phone;
  const displayName = `${firstName} ${lastName}`.trim();

  return {
    ...sampleUser,
    firstName,
    lastName,
    displayName,
    greetingName: firstName,
    email,
    phone,
    mailingAddress: input.mailingAddress?.trim() || sampleUser.mailingAddress,
    city: input.city?.trim() || sampleUser.city,
    state: input.state?.trim() || sampleUser.state,
    postalCode: input.postalCode?.trim() || sampleUser.postalCode,
    memberSince: new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    }).format(new Date())
  };
}

function createPortalUserFromAuth(authUser: { email?: string | null; user_metadata?: Record<string, unknown> | null }): PortalUser {
  const metadata = authUser.user_metadata ?? {};
  return createPortalUser({
    firstName: String(metadata.first_name ?? metadata.firstName ?? sampleUser.firstName),
    lastName: String(metadata.last_name ?? metadata.lastName ?? sampleUser.lastName),
    email: authUser.email ?? sampleUser.email,
    phone: String(metadata.phone ?? sampleUser.phone),
    mailingAddress: String(metadata.mailing_address ?? metadata.mailingAddress ?? sampleUser.mailingAddress),
    city: String(metadata.city ?? sampleUser.city),
    state: String(metadata.state ?? sampleUser.state),
    postalCode: String(metadata.postal_code ?? metadata.postalCode ?? sampleUser.postalCode)
  });
}

function activatePortalUser(user: PortalUser, setUser: (user: PortalUser) => void) {
  persistSession(user);
  setUser(user);

  if (window.location.pathname === "/portal/login" || window.location.pathname === "/portal/signup") {
    window.history.replaceState(null, "", "/portal");
  }
}

function persistSession(user: PortalUser) {
  localStorage.setItem(authStorageKey, JSON.stringify(user));
}

function readStoredUser(key: string): PortalUser | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...sampleUser, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

function readStoredUsers(): Record<string, { password?: string; user: PortalUser }> {
  try {
    const raw = localStorage.getItem(authUsersStorageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function AuthLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-[var(--ivory)]">
      <div className="soft-card rounded-[24px] p-8 text-center">
        <PawPrint className="mx-auto mb-4 text-[var(--gold)]" size={42} />
        <p className="font-serif-display text-3xl">Opening your puppy portal...</p>
      </div>
    </div>
  );
}

function AuthScreen({
  initialMode,
  onLogin,
  onSignup,
  onUseMock
}: {
  initialMode: AuthMode;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (input: SignupInput) => Promise<void>;
  onUseMock: () => void;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [form, setForm] = useState<SignupInput>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    mailingAddress: "",
    city: "",
    state: "VA",
    postalCode: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const title = mode === "login" ? "Welcome back" : "Create your portal";
  const buttonText = mode === "login" ? "Sign In" : "Create Account";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") {
        await onLogin(form.email, form.password);
      } else {
        await onSignup(form);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function update(field: keyof SignupInput, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="min-h-screen bg-[var(--ivory)] px-5 py-8 text-[var(--text-primary)]">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1fr_520px]">
        <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-warm)] bg-[var(--warm-white)] p-10 shadow-2xl">
          <div className="relative z-10 max-w-xl">
            <PawPrint className="mb-5 text-[var(--gold)]" size={54} strokeWidth={1.35} />
            <p className="script-accent mb-5 text-3xl">{brand.tagline}</p>
            <h1 className="font-serif-display text-6xl leading-none">Southwest Virginia Chihuahua</h1>
            <p className="mt-5 text-xl leading-8 text-[var(--text-secondary)]">
              Your private puppy journey portal for updates, documents, payments, messages, and milestones.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {["Secure access", "Personalized data", "Mock portal ready"].map((item) => (
                <div key={item} className="rounded-2xl border border-[var(--border-warm)] bg-white/80 p-4">
                  <ShieldCheck className="mb-3 text-[var(--deep-teal)]" />
                  <b>{item}</b>
                </div>
              ))}
            </div>
          </div>
          <div
            className="absolute inset-y-0 right-0 hidden w-1/2 bg-cover bg-center opacity-70 lg:block"
            style={{ backgroundImage: `linear-gradient(90deg, rgba(255,253,252,.9), rgba(255,253,252,.08)), url(${images.hero})` }}
          />
        </div>

        <div className="soft-card rounded-[26px] p-7 shadow-2xl">
          <div className="mb-6 flex rounded-full border border-[var(--border-warm)] bg-white p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`h-11 flex-1 rounded-full font-semibold ${mode === "login" ? "teal-button" : "text-[var(--deep-teal)]"}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`h-11 flex-1 rounded-full font-semibold ${mode === "signup" ? "teal-button" : "text-[var(--deep-teal)]"}`}
            >
              Sign Up
            </button>
          </div>

          <h2 className="font-serif-display text-5xl">{title}</h2>
          <p className="mt-2 text-[var(--text-secondary)]">
            {mode === "login"
              ? "Sign in to your saved portal, or preview the seeded Sarah/Luna Belle portal first."
              : "Your details will personalize the existing mock portal template."}
          </p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            {mode === "signup" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <AuthField label="First Name" value={form.firstName} onChange={(value) => update("firstName", value)} required />
                <AuthField label="Last Name" value={form.lastName} onChange={(value) => update("lastName", value)} required />
                <AuthField label="Phone" value={form.phone} onChange={(value) => update("phone", value)} required />
                <AuthField label="Mailing Address" value={form.mailingAddress ?? ""} onChange={(value) => update("mailingAddress", value)} />
                <AuthField label="City" value={form.city ?? ""} onChange={(value) => update("city", value)} />
                <AuthField label="State" value={form.state ?? ""} onChange={(value) => update("state", value)} />
                <AuthField label="ZIP" value={form.postalCode ?? ""} onChange={(value) => update("postalCode", value)} />
              </div>
            )}
            <AuthField label="Email" type="email" value={form.email} onChange={(value) => update("email", value)} required />
            <AuthField label="Password" type="password" value={form.password} onChange={(value) => update("password", value)} required />

            {error && <div className="rounded-2xl border border-[var(--danger)]/30 bg-[var(--blush-light)] p-3 text-sm text-[var(--danger)]">{error}</div>}

            <button type="submit" disabled={busy} className="teal-button h-12 w-full rounded-xl font-semibold disabled:opacity-60">
              {busy ? "Please wait..." : buttonText}
            </button>
          </form>

          <button type="button" onClick={onUseMock} className="mt-4 h-12 w-full rounded-xl border border-[var(--border-warm)] bg-white font-semibold text-[var(--deep-teal)]">
            Preview the Sarah / Luna demo portal
          </button>
        </div>
      </div>
    </div>
  );
}

function AuthField({
  label,
  value,
  onChange,
  type = "text",
  required = false
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[var(--text-secondary)]">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-[var(--border-warm)] bg-white px-4 outline-none focus:border-[var(--deep-teal)]"
      />
    </label>
  );
}

function PortalShell({
  active,
  children,
  user,
  onSignOut,
  isPreview,
  counts
}: {
  active: string;
  children: React.ReactNode;
  user: PortalUser;
  onSignOut: () => void;
  isPreview: boolean;
  counts: PortalCounts;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1672px]">
      <button
        type="button"
        onClick={() => setDrawerOpen((open) => !open)}
        className="fixed left-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-full border border-[var(--border-warm)] bg-white text-[var(--deep-teal)] shadow-lg lg:hidden"
        aria-label="Toggle portal navigation"
      >
        {drawerOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 bg-[rgba(14,49,56,.22)] backdrop-blur-sm lg:hidden" onClick={() => setDrawerOpen(false)}>
          <aside className="h-full w-[288px] border-r border-[var(--border-warm)] bg-[rgba(255,253,252,.98)] px-3 py-7 shadow-[18px_0_45px_rgba(14,49,56,.13)]" onClick={(event) => event.stopPropagation()}>
            <SidebarPanel active={active} user={user} counts={counts} isPreview={isPreview} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      ) : null}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[267px] border-r border-[var(--border-warm)] bg-[rgba(255,253,252,.95)] px-3 py-7 shadow-[18px_0_45px_rgba(14,49,56,.05)] backdrop-blur-xl lg:block">
        <SidebarPanel active={active} user={user} counts={counts} isPreview={isPreview} />
      </aside>
      <main className="min-w-0 flex-1 px-4 pb-5 pt-3 lg:ml-[267px] lg:px-5">
        <Topbar user={user} onSignOut={onSignOut} isPreview={isPreview} counts={counts} />
        <div className="mx-auto max-w-[1337px]">{children}</div>
      </main>
    </div>
  );
}

function SidebarPanel({ active, user, counts, isPreview, onNavigate }: { active: string; user: PortalUser; counts: PortalCounts; isPreview: boolean; onNavigate?: () => void }) {
  return (
    <div className="relative flex h-full flex-col">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full text-[var(--gold)]">
          <PawPrint size={43} strokeWidth={1.35} />
        </div>
        <div className="font-serif-display text-[29px] uppercase leading-[.9] tracking-[0.12em]">Southwest<br />Virginia</div>
        <div className="mt-2 text-[13px] font-semibold uppercase tracking-[0.47em]">Chihuahua</div>
        <div className="mt-4 font-serif-display text-[30px] text-[var(--gold)]">My Puppy Portal</div>
        <div className="mx-auto mt-2 flex w-36 items-center justify-center gap-2 text-[var(--gold)]"><span className="h-px flex-1 bg-[var(--gold)]/45" /><Heart size={13} /><span className="h-px flex-1 bg-[var(--gold)]/45" /></div>
      </div>
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const selected = item.key === active || (active === "overview" && item.key === "overview");
          const badge = item.key === "pupdates" ? counts.pupdates : item.key === "messages" ? counts.messages : 0;
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={onNavigate}
              className={`flex h-11 items-center gap-3 rounded-full px-6 text-[14px] font-semibold transition ${selected ? "bg-[var(--teal-soft)]/70 text-[var(--deep-teal)] shadow-sm" : "text-[var(--text-primary)] hover:bg-white"}`}
            >
              <Icon size={18} strokeWidth={1.65} />
              <span className="flex-1">{item.label}</span>
              {badge > 0 ? <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--coral)] text-[12px] font-bold text-white">{badge}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-4 pt-6">
        <Link href="/portal/profile" onClick={onNavigate} className="soft-card flex h-[82px] items-center gap-3 rounded-2xl p-4">
          <Avatar src={user.profilePhotoUrl} size="md" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Hello, {isPreview ? "Demo Family" : user.greetingName}</div>
            <div className="text-sm text-[var(--text-secondary)]">{isPreview ? "Preview Data" : "View Profile"}</div>
          </div>
          <ChevronDown size={18} className="text-[var(--deep-teal)]" />
        </Link>
        <div className="soft-card flex h-[91px] items-center gap-4 rounded-2xl p-5">
          <div className="grid h-12 w-12 place-items-center rounded-full border border-[var(--deep-teal)]/25 text-[var(--deep-teal)]"><MessageCircle size={25} /></div>
          <div><div className="font-semibold text-[var(--deep-teal)]">Need Help?</div><div className="text-sm text-[var(--deep-teal)]">We're here for you!</div></div>
        </div>
      </div>
    </div>
  );
}

function Topbar({ user, onSignOut, isPreview, counts }: { user: PortalUser; onSignOut: () => void; isPreview: boolean; counts: PortalCounts }) {
  return (
    <div className="fixed right-4 top-4 z-40 flex items-center justify-end gap-2 sm:right-10 sm:top-6 sm:gap-3">
      <button className="relative rounded-full p-2 text-[var(--text-primary)]"><Bell /><span className="absolute right-0 top-0 grid h-5 w-5 place-items-center rounded-full bg-[var(--coral)] text-[10px] font-bold text-white">{counts.notifications}</span></button>
      <Link href="/portal/profile" className="soft-card hidden h-11 min-w-[185px] items-center justify-center gap-3 rounded-full px-6 font-semibold sm:flex">{isPreview ? "Demo Portal" : `Welcome, ${user.greetingName}`} <ChevronDown size={16} className="text-[var(--gold)]" /></Link>
      {isPreview ? (
        <>
          <Link href="/portal/login" className="h-10 rounded-full border border-[var(--border-warm)] bg-white px-4 py-2 text-sm font-semibold text-[var(--deep-teal)] shadow-sm">Log In</Link>
          <Link href="/portal/signup" className="teal-button h-10 rounded-full px-5 py-2 text-sm font-semibold">Sign Up</Link>
        </>
      ) : (
        <button onClick={onSignOut} className="h-10 rounded-full border border-[var(--border-warm)] bg-white px-4 text-sm font-semibold text-[var(--deep-teal)] shadow-sm">Sign out</button>
      )}
    </div>
  );
}

function PageHeader({ title, description, script, badge = "Connected & Supported" }: { title: string; description: string; script: string; badge?: string }) {
  return (
    <div className="grid gap-7 py-4 xl:grid-cols-[460px_1fr]">
      <div>
        <p className="script-accent mb-8 text-2xl">{brand.tagline}</p>
        <h1 className="font-serif-display text-6xl leading-none tracking-normal md:text-7xl">{title}</h1>
        <p className="mt-5 max-w-md text-xl leading-8 text-[var(--text-secondary)]">{description}</p>
      </div>
      <HeroBanner script={script} badge={badge} />
    </div>
  );
}

function HeroBanner({ script, badge }: { script: string; badge: string }) {
  return (
    <div className="hero-image relative min-h-[288px] overflow-hidden rounded-[22px] border border-[var(--border-warm)] bg-[var(--blush-light)] shadow-lg" style={{ backgroundImage: `url(${images.hero})` }}>
      <div className="absolute left-10 top-10 max-w-[340px]">
        <Heart className="mb-2 text-[var(--gold)]" size={36} strokeWidth={1.35} />
        <div className="script-accent text-[32px] leading-[1.35] text-[var(--text-primary)]">{script}</div>
        <Badge className="mt-6" tone="teal">{badge}</Badge>
      </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`soft-card rounded-[16px] p-4 ${className}`}>{children}</section>;
}

function CardTitle({ icon, title, action }: { icon?: React.ReactNode; title: string; action?: string }) {
  return <div className="mb-3 flex items-start gap-3"><span className="mt-1 text-[var(--deep-teal)]">{icon}</span><h2 className="font-serif-display text-[25px] font-semibold leading-[1.02]">{title}</h2><span className="flex-1" />{action && <Link href="#" className="text-sm font-semibold text-[var(--deep-teal)]">{action} <ArrowRight className="inline" size={14} /></Link>}</div>;
}

function Badge({ children, tone = "green", className = "" }: { children: React.ReactNode; tone?: StatusTone; className?: string }) {
  const tones: Record<StatusTone, string> = {
    teal: "bg-[var(--deep-teal)] text-white",
    green: "bg-[var(--mint)] text-[var(--success)]",
    gold: "bg-[var(--gold-soft)] text-[#9a641e]",
    pink: "bg-[var(--blush-light)] text-[var(--coral)]",
    blue: "bg-[#e7f2fb] text-[#2d6f9f]",
    muted: "bg-[#efebe6] text-[var(--text-secondary)]"
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${tones[tone]} ${className}`}>{children}</span>;
}

function Avatar({ src, size = "sm" }: { src: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "h-10 w-10", md: "h-14 w-14", lg: "h-32 w-32" };
  return <Image src={src} alt="" width={160} height={160} className={`${sizes[size]} rounded-full object-cover`} />;
}

function Button({ children, variant = "primary", href = "#" }: { children: React.ReactNode; variant?: "primary" | "secondary"; href?: string }) {
  return <Link href={href} className={`inline-flex h-10 items-center justify-center gap-3 rounded-xl px-6 text-sm font-semibold ${variant === "primary" ? "teal-button" : "border border-[var(--deep-teal)]/35 bg-white text-[var(--deep-teal)]"}`}>{children}</Link>;
}

function MiniRow({ left, right, sub, icon }: { left: string; right?: string; sub?: string; icon?: React.ReactNode }) {
  return <div className="flex items-start gap-3 border-b border-[var(--border-warm)]/75 py-2 last:border-0"><span className="mt-0.5 shrink-0 text-[var(--deep-teal)]">{icon}</span><div className="min-w-0 flex-1"><div className="break-words text-[14px] font-semibold">{left}</div>{sub && <div className="whitespace-pre-line break-words text-[12.5px] text-[var(--text-secondary)]">{sub}</div>}</div>{right && <div className="max-w-[58%] whitespace-pre-line break-words text-right text-sm font-semibold text-[var(--deep-teal)]">{right}</div>}</div>;
}

function OverviewPage({ user }: { user: PortalUser }) {
  return (
    <>
      <div className="grid gap-10 pb-2 pt-5 xl:grid-cols-[452px_minmax(0,1fr)]">
        <div className="pl-12">
          <p className="script-accent mb-7 text-[20px]">{brand.tagline}</p>
          <h1 className="font-serif-display text-[50px] leading-[1.02] tracking-normal text-[var(--text-primary)]">
            Welcome to your
            <br />
            <span className="script-accent inline-block text-[48px] leading-[1.05]">puppy journey</span>
          </h1>
          <p className="mt-5 max-w-[410px] text-[17px] leading-8 text-[var(--text-secondary)]">
            Your one-stop place for everything about your puppy updates, documents, payments, and milestones — all in one beautiful place.
          </p>
          <div className="mt-5">
            <Button href="/portal/my-puppy"><Heart size={18} />View My Puppy<ChevronRight size={18} /></Button>
          </div>
        </div>
        <OverviewHero />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.25fr_.95fr_.95fr_1.02fr]">
        <MyPuppySummary />
        <Card className="min-h-[290px]"><CardTitle icon={<Calendar size={22} />} title="Upcoming Milestones" /><MiniRow left="6 Weeks Vet Check" sub="Completed on May 22" icon={<CheckCircle2 size={21} />} /><MiniRow left="First Vaccination" sub="Completed on May 24" icon={<CheckCircle2 size={21} />} /><MiniRow left="Second Vaccination" sub="Due Jun 14 (2 weeks)" icon={<Clock size={21} />} /><MiniRow left="Go Home Day" sub="Estimated Jun 12-18" icon={<span className="grid h-6 w-6 place-items-center rounded-full bg-[#b7b4b0] text-xs text-white">4</span>} /><Button variant="secondary" href="/portal/my-puppy">View Full Timeline</Button></Card>
        <Card className="min-h-[290px]"><CardTitle icon={<CameraIcon />} title="Recent Pupdates" action="View All" /><PupdatePreview image={images.puppy2} title="Playtime in the sun" time="May 28 at 9:15 AM" hearts="12" /><PupdatePreview image={images.puppy3} title="Luna's new adventure today!" time="May 25 at 4:40 PM" hearts="9" /><Button variant="secondary" href="/portal/pupdates">See all updates <ArrowRight size={15} /></Button></Card>
        <Card className="min-h-[290px]"><CardTitle icon={<FileText size={22} />} title="Documents" action="View All" /><MiniRow left="Puppy Sales Agreement" sub="Signed on Apr 28, 2025" icon={<CheckCircle2 size={23} />} /><MiniRow left="Health Guarantee" sub="Signed on Apr 28, 2025" icon={<CheckCircle2 size={23} />} /><MiniRow left="Vet Records (Final)" sub="Pending - Will upload soon" icon={<Clock size={23} className="text-[var(--warning)]" />} /><Button variant="secondary" href="/portal/documents">Go to Documents</Button></Card>
        <OverviewPayments />
        <Card><CardTitle icon={<MessageCircle size={22} />} title="Messages" action="View All" /><MiniRow left="Southwest Virginia Chihuahua" sub={`Hi ${user.greetingName}! Luna Belle did great at her vet check today.`} right="9:12 AM" icon={<span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--deep-teal)] text-[var(--gold-soft)]">SWC</span>} /><MiniRow left="Transportation Team" sub="Confirm your preferred delivery window." right="May 27" icon={<Avatar src={user.profilePhotoUrl} />} /><Button variant="secondary" href="/portal/messages">Go to Messages</Button></Card>
        <Card><CardTitle icon={<TruckIcon />} title="Transportation" action="View All" /><div className="text-sm text-[var(--text-secondary)]">Delivery Option</div><div className="mt-2 font-serif-display text-3xl">Personal Delivery <Badge tone="green">Planned</Badge></div><MiniRow left="Estimated Window" sub="Jun 12 - Jun 18, 2025" icon={<Calendar size={18} className="text-[var(--gold)]" />} /><Button variant="secondary" href="/portal/transportation">View Transportation Details</Button></Card>
        <Card><CardTitle icon={<BookOpen size={22} />} title="Resources" action="View All" />{["Puppy Care Guide", "Chihuahua 101", "Training Basics"].map((r) => <MiniRow key={r} left={r} sub={r === "Puppy Care Guide" ? "Everything you need to know" : r === "Chihuahua 101" ? "Breed info & fun facts" : "Tips for success"} icon={<BookOpen size={24} className="text-[var(--gold)]" />} />)}<Button variant="secondary" href="/portal/resources">Browse All Resources</Button></Card>
      </div>
    </>
  );
}

function MyPuppySummary() {
  return <Card className="min-h-[290px]"><CardTitle icon={<PawPrint size={22} />} title="My Puppy" /><div className="flex gap-6"><Image src={images.puppy} alt="" width={100} height={100} className="h-[96px] w-[96px] rounded-full object-cover" /><div className="pt-1"><div className="font-serif-display text-[30px] leading-none">Luna Belle</div><div className="mt-1 text-[15px]">Long Coat Fawn &<br />White</div><Badge tone="gold" className="mt-3">12 Weeks Old</Badge></div></div><div className="mt-5 grid grid-cols-4 divide-x divide-[var(--border-warm)] text-center"><Stat label="Weight" value="2.2 lbs" /><Stat label="Age" value="12 wks" /><Stat label="Healthy" value="100%" /><Stat label="Personality" value="Playful" /></div><MiniJourney /></Card>;
}

function OverviewHero() {
  return (
    <div
      className="relative mt-8 h-[288px] self-start overflow-hidden rounded-[22px] border border-[var(--border-warm)] bg-[var(--blush-light)] bg-[length:100%_100%] bg-center bg-no-repeat shadow-lg"
      style={{ backgroundImage: `url(${images.overviewHero})` }}
    />
  );
}

function MiniJourney() {
  const steps = [
    ["Reservation", "Confirmed", "done"],
    ["Born", "Apr 10", "done"],
    ["Growing &", "Thriving", "now"],
    ["Go Home", "Jun 12-18", "next"]
  ];
  return (
    <div className="mt-5 grid grid-cols-4 text-center text-xs">
      {steps.map((step, index) => (
        <div key={step.join()} className="relative">
          {index < 3 && <span className={`absolute left-1/2 top-[13px] h-[3px] w-full ${index < 2 ? "bg-[var(--deep-teal)]" : "bg-[#d8d3cc]"}`} />}
          <span className={`relative z-10 mx-auto grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${step[2] === "next" ? "bg-[#b9b6b1] text-white" : step[2] === "now" ? "border-2 border-[var(--warning)] bg-white text-[var(--warning)]" : "bg-[var(--deep-teal)] text-white"}`}>{step[2] === "done" ? <Check size={14} /> : index + 1}</span>
          <div className="mt-2 text-[var(--text-secondary)]">{step[0]}<br />{step[1]}</div>
        </div>
      ))}
    </div>
  );
}

function PupdatePreview({ image, title, time, hearts }: { image: string; title: string; time: string; hearts: string }) {
  return (
    <div className="mb-4 flex gap-3 border-b border-[var(--border-warm)]/75 pb-4 last:border-0">
      <Image src={image} alt="" width={72} height={72} className="h-[70px] w-[70px] rounded-xl object-cover" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        <div className="text-sm text-[var(--text-secondary)]">{time}</div>
        <div className="mt-1 text-sm text-[var(--coral)]">♡ {hearts}</div>
      </div>
    </div>
  );
}

function OverviewPayments() {
  return (
    <Card>
      <CardTitle icon={<CircleDollarSign size={22} />} title="Payments" action="View All" />
      <div className="grid grid-cols-2 gap-4 divide-x divide-[var(--border-warm)]">
        <div>
          <div className="text-sm text-[var(--text-secondary)]">Next Payment Due</div>
          <div className="mt-2 text-[26px]">$600.00</div>
          <div className="mt-1 text-[var(--text-secondary)]">Due on Jun 1, 2025</div>
        </div>
        <div className="pl-5">
          <div className="text-sm text-[var(--text-secondary)]">Amount Paid</div>
          <div className="mt-2 text-[26px]">$1,200.00</div>
          <div className="mt-1 text-[var(--text-secondary)]">of $1,800.00</div>
        </div>
      </div>
      <Progress value={67} />
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
        <Button href="/portal/payments">Make a Payment</Button>
        <Link href="/portal/payments" className="inline-flex items-center text-sm font-semibold text-[var(--deep-teal)]">Payment Plan Details <ArrowRight size={15} /></Link>
      </div>
    </Card>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return <div><div className="font-semibold">{value}</div><div className="text-xs text-[var(--text-secondary)]">{label}</div></div>;
}

function Progress({ value, label }: { value: number; label?: string }) {
  return <div className="mt-5"><div className="h-3 overflow-hidden rounded-full bg-[#e9e3dd]"><div className="h-full rounded-full bg-[var(--deep-teal)]" style={{ width: `${value}%` }} /></div><div className="mt-2 flex justify-between text-sm"><span className="text-[var(--success)]">{label}</span><span>{value}%</span></div></div>;
}

function BuyerDataPendingPage({ active, user }: { active: string; user: PortalUser }) {
  const title = routeTitles[active] ?? "Portal";
  return (
    <>
      <PageHeader
        title={title}
        description={`${user.greetingName}, this page will populate from your buyer-linked Zoho records once your portal account is matched to an adoption record.`}
        script="Your private portal is being prepared with care."
        badge="Secure Buyer View"
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardTitle icon={<ShieldCheck />} title="No Buyer Records Linked Yet" />
          <p className="max-w-3xl text-[var(--text-secondary)]">
            We found your portal profile, but no live buyer-linked records are available for this section yet. Demo puppy, payment, document,
            transportation, and message data is intentionally hidden after login so authenticated buyers never see placeholder records as if
            they were real.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Field k="Buyer" v={user.displayName} />
            <Field k="Email" v={user.email} />
            <Field k="Phone" v={user.phone} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="secondary" href="/portal/profile">Review My Profile</Button>
            <Button variant="secondary" href="/portal/messages">Message Breeder</Button>
          </div>
        </Card>
        <Card>
          <CardTitle icon={<FileText />} title="Expected Zoho Sources" />
          <MiniRow left="Buyer" right="Contacts" />
          <MiniRow left="Adoption" right="Deals" />
          <MiniRow left="Puppy" right="Puppies" />
          <MiniRow left="Payments" right="Payments / Finance_Payments" />
          <MiniRow left="Pickup or Delivery" right="Deals / Appointments__s" />
        </Card>
      </div>
    </>
  );
}

function ApplicationPage({ user }: { user: PortalUser }) {
  const fullAddress = `${user.mailingAddress}, ${user.city}, ${user.state} ${user.postalCode}`;
  return <><PageHeader title="Your Puppy Application" description="This is where your family's journey begins. We're so glad you're here! Please review your application details below." script="Tiny hearts, big love." badge="Under Review" /><Timeline labels={["Started\nMay 12", "Under Review\nMay 16", "References", "Approval", "Complete"]} current={1} /><div className="grid gap-6 xl:grid-cols-[1fr_380px]"><div className="space-y-5"><Card><CardTitle icon={<ClipboardIcon />} title="Application Status" /><div className="grid gap-5 md:grid-cols-[1fr_260px]"><div><div className="grid grid-cols-3 gap-6"><Field k="Submitted On" v="May 16, 2025" /><Field k="Puppy Preference" v="Long Coat • Female\nChocolates & Creams" /><Field k="Next Step" v="References Check\nWe'll be in touch soon!" /></div><div className="mt-5 rounded-2xl bg-[var(--soft-cream)] p-5">♡ Thank you! We're carefully reviewing your application and appreciate the thought and care you've put into it.</div></div><Image src={images.puppy} alt="" width={260} height={160} className="rounded-2xl object-cover" /></div></Card><div className="grid gap-5 md:grid-cols-3"><InfoCard title="Applicant Details" rows={[`Full Name|${user.displayName}`,`Email Address|${user.email}`,`Phone Number|${user.phone}`,`Address|${fullAddress}`,`Household Size|${user.householdSize}`,`Preferred Contact|${user.preferredContactMethod}`]} /><InfoCard title="Lifestyle & Home" rows={["Own or Rent|Own",`Fenced Yard|${user.fencedYard}`,`Children in Home|${user.childrenInHome}`,"Other Pets|1 Small Dog","Work Schedule|Hybrid","Experience w/ Chihuahuas|First-time owner"]} /><InfoCard title="Puppy Preferences" rows={["Gender Preference|Female","Coat Type|Long Coat","Color Preference|Chocolates & Creams","Puppy Goal|Companion","Ideal Timeline|June - July 2025"]} /></div><Card><CardTitle icon={<FileText />} title="References & Documents" action="View All" /><div className="grid gap-5 md:grid-cols-3"><div>{["Personal Reference - Emily Davis|Submitted","Veterinarian - Blue Ridge Vet Clinic|Submitted","Employer - Roanoke Health System|Pending"].map((r)=><MiniRow key={r} left={r.split("|")[0]} right={r.split("|")[1]} />)}</div><div>{["Puppy Application|Submitted","Photo ID|Submitted","Proof of Residence|Submitted","Vet Reference Form|Pending"].map((r)=><MiniRow key={r} left={r.split("|")[0]} right={r.split("|")[1]} />)}</div><div className="grid place-items-center rounded-2xl border border-dashed border-[var(--gold)] p-6 text-center"><Upload /><b>Upload Document</b><span className="text-sm text-[var(--text-secondary)]">PDF, JPG, or PNG • Max 10MB</span></div></div></Card><div className="grid gap-4 md:grid-cols-3"><Button>Update Application<ArrowRight /></Button><Button variant="secondary">Save Changes</Button><Button variant="secondary" href="/portal/messages">Message Breeder</Button></div></div><SideApplication /></div></>;
}

function SideApplication() { return <div className="space-y-5"><Card><CardTitle title="What Happens Next?" /><Timeline vertical labels={["Application Review\nWe're reviewing your details with care.","References Check\nWe'll reach out to your references.","Phone Interview\nA quick chat to get to know you better.","Final Decision\nWe'll contact you with our decision."]} current={1} /><div className="mt-4 rounded-2xl bg-[var(--blush-light)] p-5"><b>Our Promise to You</b><p className="mt-2 text-sm">Every puppy deserves the perfect home. Thank you for being part of our family.</p><p className="script-accent mt-3 text-xl">Southwest Virginia Chihuahua</p></div></Card><Card><CardTitle title="Need to Update Something?" /><p className="text-[var(--text-secondary)]">You can edit most sections of your application anytime before approval.</p><Button variant="secondary">Update Application</Button></Card></div>; }

function MyPuppyPage() {
  return <><PageHeader title="My Puppy" description="Follow Luna Belle's journey as she grows. From milestones and care updates to health and personality, we're so happy to share every step with you." script="Tiny heart, big personality." badge="Growing & Thriving" /><div className="grid gap-5 xl:grid-cols-[minmax(500px,.95fr)_minmax(0,1.35fr)]"><Card className="overflow-hidden"><div className="grid gap-6 md:grid-cols-[150px_1fr]"><Image src={images.puppy} alt="" width={160} height={160} className="h-36 w-36 rounded-full object-cover" /><div className="min-w-0"><h2 className="font-serif-display text-4xl">Luna Belle ♡</h2><p className="break-words">{samplePuppy.breed}</p><div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><Field k="12 Weeks Old" v="Born Apr 10, 2025" /><Field k="Est. Go-Home Window" v={samplePuppy.goHomeWindow} /><Field k="Current Weight" v={samplePuppy.weight} /><Field k="Microchip Status" v="Registered" /><Field k="Expected Adult Size" v="Toy (4-6 lbs)" /><Field k="Health Status" v="Excellent" /></div></div></div><div className="mt-5 flex flex-wrap gap-3">{samplePuppy.personality.map(p=><Badge key={p} tone="gold">{p}</Badge>)}</div></Card><Card><CardTitle icon={<PawPrint />} title="Growth Timeline" action="View Full Timeline" /><Timeline labels={milestones.slice(0,8).map(m=>`${m[0]}\n${m[1]}`)} current={6} /><div className="mt-5 rounded-2xl bg-[var(--teal-soft)]/45 p-4"><Badge>Current Stage: Growing & Thriving</Badge><p className="mt-2 text-sm">Luna is healthy, active, and full of personality! We're focusing on socialization, playtime, and building confidence each day.</p></div></Card><Card className="xl:col-span-2"><CardTitle title="At a Glance" /><div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-5"><MiniRow left="Current Stage" right="Growing & Thriving" /><MiniRow left="Next Milestone" sub="Jun 12 - 18, 2025" right="Go Home Day" /><MiniRow left="Feeding" right="3 Small Meals Daily" /><MiniRow left="Sleep" right="18 - 20 hrs / day" /><MiniRow left="Favorite Activity" right="Tug & Cuddle Time" /></div><p className="script-accent mt-4 text-xl">Luna Belle is bright, affectionate, and always ready to play!</p></Card></div><div className="mt-5 grid gap-5 xl:grid-cols-4"><InfoCard title="Care Overview" rows={["Feeding Schedule|3 small meals daily","Sleep|18-20 hours per day","Teething Stage|Baby teeth coming in","Developmental Note|Learning, exploring & bonding daily"]} /><InfoCard title="Health & Wellness" rows={["First Vet Visit|May 22, 2025 • Completed","DHPP Vaccination #1|May 24, 2025 • Completed","Deworming|May 22, 2025 • Completed","Wellness Check|Next on Jun 7, 2025 • Upcoming"]} /><InfoCard title="Weight Tracker" rows={["May 24, 2025|12 weeks • 2.2 lbs","May 17, 2025|11 weeks • 2.0 lbs","May 10, 2025|10 weeks • 1.7 lbs","May 3, 2025|9 weeks • 1.4 lbs","Trend|+0.8 lbs in 3 weeks"]} /><Card><CardTitle title="Latest Puppy Photos" action="View All" /><div className="grid grid-cols-3 gap-3">{[images.puppy, images.puppy2, images.puppy3].map((i,idx)=><Image key={i} src={i} alt="" width={180} height={150} className="h-32 rounded-xl object-cover" />)}</div></Card><InfoCard title="Temperament & Traits" rows={["Confidence|Bold & self-assured","Affection|Loves cuddles & attention","Curiosity|Explores with bright eyes","Playfulness|Loves toys & interactive fun"]} /><InfoCard title="Go-Home Readiness" rows={["Health & Vet Requirements|Completed","Vaccinations Up to Date|Completed","Socialization & Enrichment|Completed","Microchip Registered|Completed","Final Wellness Check|In Progress","Health Certificate|In Progress","Travel Prep & Packing|Remaining","Go-Home Orientation|Remaining"]} /><Card className="xl:col-span-2"><CardTitle title="Quick Actions" /><div className="grid gap-4 md:grid-cols-3"><Button variant="secondary" href="/portal/pupdates">View Pupdates</Button><Button variant="secondary">Download Care Guide</Button><Button variant="secondary" href="/portal/messages">Message Breeder</Button></div></Card></div></>;
}

function PupdatesPage() {
  return <><PageHeader title="Pupdates" description="Follow along with Luna Belle's newest moments, milestones, photos, and breeder notes. We can't wait to share her journey with you." script="Today's highlight: sunny play and lots of snuggles." badge="Latest Update" /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><div className="space-y-5"><Card><CardTitle title="Filter Pupdates" /><div className="flex flex-wrap gap-2">{["All", "Photos", "Milestones", "Health", "Outdoor", "Nap Time"].map((category) => <Badge key={category} tone={category === "All" ? "teal" : "gold"}>{category}</Badge>)}</div></Card>{pupdates.map((p)=><Card key={p.title}><div className="grid gap-5 md:grid-cols-[240px_1fr]"><Image src={p.image} alt="" width={360} height={240} className="h-56 w-full rounded-2xl object-cover" /><div><Badge tone="pink">{p.badge}</Badge><h2 className="mt-3 font-serif-display text-3xl">{p.title}</h2><p className="mt-2 text-[var(--text-secondary)]">{p.body}</p><div className="mt-4 rounded-2xl bg-[var(--soft-cream)] p-4"><b>Breeder note</b><p>{p.note}</p><p className="script-accent mt-2 text-xl">Southwest Virginia Chihuahua</p></div><div className="mt-4 flex gap-4 text-sm text-[var(--text-secondary)]"><span>{p.date}</span><span>♡ {p.reactions}</span><span>{p.comments} Comments</span><Badge>{samplePuppy.currentStage}</Badge></div></div></div></Card>)}</div><div className="space-y-5"><InfoCard title="Pupdates at a Glance" rows={["Photo Updates This Week|7","Last Update|Today, 9:15 AM","Current Stage|Growing & Thriving","Next Milestone|4-Week Checkup (May 27, 2025)"]} /><Card><CardTitle title="Shareable Moments" action="View All" /><div className="grid grid-cols-3 gap-2">{pupdates.concat(pupdates).slice(0,6).map((p,i)=><Image key={i} src={p.image} alt="" width={100} height={100} className="h-24 rounded-xl object-cover" />)}</div><p className="mt-4 text-sm text-[var(--text-secondary)]">Share these sweet moments with family & friends!</p></Card><InfoCard title="Quick Actions" rows={["View Full Gallery|","Download Photos|","Message Breeder|"]} /></div></div></>;
}

function DocumentsPage({ user }: { user: PortalUser }) {
  return <><PageHeader title="Documents" description="Everything for your puppy journey, beautifully organized in one secure place. Review, sign, download, and track important documents here." script="Every detail, lovingly documented." badge="Secure & Organized" /><Stats cards={[["Signed Documents","3"],["Pending Review","1"],["Ready to Sign","1"],["Filed Copies","4"]]} /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><div className="space-y-5"><Card><CardTitle icon={<PawPrint />} title="Your Document Package" /><Table headers={["Document Name","Status","Date","Action"]} rows={documents.map(d=>[d[0], d[1], d[2], d[3]])} /></Card><div className="grid gap-5 xl:grid-cols-3"><InfoCard title="Recent Activity" rows={[`Health Guarantee signed by ${user.greetingName}|May 2, 2025 • 9:12 AM`,"Deposit Agreement filed to portal|Apr 20, 2025 • 4:05 PM","Bill of Sale prepared by breeder|May 1, 2025 • 10:30 AM","Vet records requested|Apr 29, 2025 • 2:15 PM"]} /><Card><CardTitle title="Signature Progress" action="View All" /><Timeline labels={["Prepared","Sent","Viewed","Signed/Completed"]} current={3} /><Progress value={67} label="1 signature document ready and 1 registration in review" /><MiniRow left="Bill of Sale" right="In Progress" /><MiniRow left="Microchip Registration" right="In Review" /></Card><Card><CardTitle title="Filed Copies & Downloads" /><div className="grid grid-cols-2 gap-3">{["Signed Sales Agreement","Health Guarantee","Puppy Care Packet","Vaccination Record"].map(d=><div key={d} className="rounded-xl border border-[var(--border-warm)] p-3 text-center"><FileText className="mx-auto text-[var(--coral)]" /><b className="block">{d}</b><span className="text-xs">Apr 28, 2025</span><Download className="mx-auto mt-2 text-[var(--deep-teal)]" size={16} /></div>)}</div></Card></div><div className="grid gap-4 md:grid-cols-3"><Button variant="secondary">View All Documents</Button><Button>Download Document Packet<Heart /></Button><Button variant="secondary">Upload Requested File</Button></div></div><Aside title="Need Your Attention" rows={["Bill of Sale awaiting signature|Available now","Review microchip registration details|In review","Vet records will be uploaded soon|Expected"]} button="Open Pending Documents" /></div></>;
}

function PaymentsPage({ user }: { user: PortalUser }) {
  return <><PageHeader title="Payments" description="Manage your payment plan with ease. View balances, track your schedule, make payments, and review your payment history - all in one secure place." script="Easy, secure payments for your puppy journey." badge="Safe & Flexible" /><Stats cards={[["Amount Paid","$1,200.00"],["Remaining Balance","$600.00"],["Next Payment Due","$600.00","Jun 1, 2025"],["Plan Status","On Track"]]} /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><div className="space-y-5"><Card><CardTitle icon={<CircleDollarSign />} title="Payment Plan Overview" /><div className="grid gap-6 md:grid-cols-[1fr_280px]"><div><div className="grid grid-cols-3 gap-6"><Field k="Contract Total" v="$1,800.00" /><Field k="Amount Paid" v="$1,200.00" /><Field k="Remaining Balance" v="$600.00" /></div><Progress value={67} label="Your payment plan is active and in good standing." /></div><div className="grid gap-3"><Button>Make a Payment<ArrowRight /></Button><Button variant="secondary">View Payment Agreement</Button></div></div></Card><Card><CardTitle icon={<Calendar />} title="Installment Schedule" /><Table headers={["Installment","Due Date","Amount","Status","Method / Action"]} rows={payments.map(p=>[...p])} /></Card><div className="grid gap-5 xl:grid-cols-3"><InfoCard title="Recent Payment Activity" rows={["Payment received: Installment 1|May 15, 2025 • 10:32 AM",`Receipt emailed to ${user.email}|May 15, 2025 • 10:33 AM`,"Payment plan activated|Apr 28, 2025 • 9:18 AM"]} /><Card><CardTitle title="Payment Methods" action="Manage" /><div className="rounded-2xl border border-[var(--border-warm)] p-4"><b>Visa ending in 4242</b><p>Expires 06/28 <Badge>Default</Badge></p><p className="text-[var(--success)]">Up to date</p></div><Button variant="secondary">+ Add Payment Method</Button></Card><InfoCard title="Account Summary" rows={["Total Contract|$1,800.00","Amount Paid|$1,200.00","Remaining Balance|$600.00","Percent Complete|67%"]} /></div><div className="grid gap-4 md:grid-cols-3"><Button>Make a Payment</Button><Button variant="secondary">Download Payment History</Button><Button variant="secondary">Update Payment Method</Button></div></div><div className="space-y-5"><Aside title="Need Your Attention" rows={["Next payment due Jun 1, 2025|Due Soon","Receipt available for May installment|Available","Review financing agreement|In review"]} button="Pay Next Installment" /><Card><CardTitle title="Your Payments Are Secure" /><p>All transactions are encrypted and processed securely through our trusted payment partners.</p><div className="mt-5 flex gap-4 font-bold text-blue-700"><span>stripe</span><span>VISA</span><span>mastercard</span><span>AMEX</span></div><p className="mt-4 text-sm text-[var(--text-secondary)]">We never store your full card details.</p></Card></div></div></>;
}

function MessagesPage({ user }: { user: PortalUser }) {
  return <><PageHeader title="Messages" description="Communicate with Southwest Virginia Chihuahua about your puppy journey - ask questions, get updates, and stay connected every step of the way." script="Every update, every question, close at hand." badge="Connected & Supported" /><div className="grid gap-5 xl:grid-cols-[360px_1fr_380px]"><Card className="p-0"><div className="p-5"><CardTitle icon={<MessageCircle />} title="Inbox" /><input className="mb-3 h-12 w-full rounded-xl border border-[var(--border-warm)] px-4" placeholder="Search messages..." /><div className="mb-3 flex gap-3"><Button variant="secondary">All</Button><Button variant="secondary">Newest</Button></div></div>{conversations.map((c,i)=><div key={c[2]} className={`flex gap-3 border-t border-[var(--border-warm)] p-4 ${i===0?"bg-[var(--teal-soft)]/45":""}`}><div className="grid h-12 w-12 place-items-center rounded-full bg-[var(--deep-teal)] text-[var(--gold-soft)]">{c[0] === "SJ" ? user.firstName.slice(0, 2).toUpperCase() : c[0]}</div><div className="min-w-0 flex-1"><div className="font-semibold">{c[1] === "Sarah" ? user.greetingName : c[1]}</div><div>{c[2]}</div><div className="truncate text-sm text-[var(--text-secondary)]">{c[3]}</div></div><div className="text-xs">{c[4]}{c[5]&&<span className="ml-1 rounded-full bg-[var(--coral)] px-2 py-1 text-white">{c[5]}</span>}</div></div>)}<div className="p-5"><Button variant="secondary">View Archived Messages</Button></div></Card><Card><div className="mb-5 flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--deep-teal)] text-[var(--gold-soft)]">SWC</div><div><h2 className="font-serif-display text-3xl">Luna Belle's Health Certificate</h2><p>Southwest Virginia Chihuahua <Badge>Open</Badge></p></div><span className="flex-1" /><Heart className="text-[var(--gold)]" /><MoreVertical /></div><Chat from="Southwest Virginia Chihuahua" time="9:24 AM" body={`Hi ${user.greetingName}! Great news - Luna Belle's health certificate is ready and attached for your review. She had a perfect exam today and is thriving! Please let us know if you need anything else as you prepare for her go-home day.`} /><Chat mine from={user.greetingName} time="9:32 AM" body="Wonderful news! Thank you so much. Everything looks perfect. We're getting so excited to welcome Luna Belle home!" /><Chat from="Southwest Virginia Chihuahua" time="9:35 AM" body="We can't wait for you to meet her! I've also attached her current feeding notes and transition guidelines. Let us know if you have any questions!" /><div className="mt-5 rounded-2xl border border-[var(--border-warm)] p-4"><input className="h-12 w-full outline-none" placeholder="Type your message..." /><div className="flex items-center"><span className="flex items-center gap-2 text-[var(--deep-teal)]"><Paperclip size={18} /> Attach File</span><span className="flex-1" /><Button>Send Message<Send size={16} /></Button></div></div></Card><div className="space-y-5"><InfoCard title="Conversation Details" rows={["Subject|Luna Belle's Health Certificate","Status|Open","Started|May 28, 2025 at 9:24 AM","Last Updated|May 28, 2025 at 9:35 AM"]} /><InfoCard title="Attachments (2)" rows={["Luna Belle Health Certificate.pdf|PDF • 412 KB","Feeding & Transition Guide.pdf|PDF • 389 KB"]} /><InfoCard title="Quick Actions" rows={["Message Breeder|","Upload Document|","View Puppy Profile|","Mark as Unread|"]} /><Card><CardTitle title="Secure & Private Communication" /><p className="text-sm text-[var(--text-secondary)]">Your messages are encrypted and kept secure. We're here to support you every step of the way.</p></Card></div></div></>;
}

function TransportationPage({ user }: { user: PortalUser }) {
  const deliveryAddress = `${user.displayName}, ${user.mailingAddress}, ${user.city}, ${user.state} ${user.postalCode}`;
  return <><PageHeader title="Transportation" description="We're planning every detail of Luna Belle's journey home so it's safe, smooth, and stress-free for both of you." script="Every mile, handled with care." badge="Planned & Protected" /><Stats cards={[["Delivery Method","Personal Delivery"],["Status","Confirmed"],["Estimated Window","Jun 12 - Jun 18, 2025"],["Transport Fee","Paid / Included"]]} /><div className="grid gap-5 xl:grid-cols-[1.2fr_1fr_1fr]"><Card><CardTitle icon={<TruckIcon />} title="Transportation Plan" /><div className="grid gap-5 md:grid-cols-[140px_1fr]"><Image src={images.puppy} alt="" width={140} height={140} className="h-32 w-32 rounded-full object-cover" /><div><MiniRow left="Delivery Option" right="Personal Delivery" /><MiniRow left="Assigned By" right="Southwest Virginia Chihuahua Transportation Team" /><MiniRow left="Delivery Address" right={deliveryAddress} /><MiniRow left="Estimated Date Window" right="Jun 12 - Jun 18, 2025" /><MiniRow left="Status" right="Confirmed" /></div></div><div className="mt-4 flex gap-3"><Button>View Transportation Details</Button><Button variant="secondary" href="/portal/messages">Message Transportation Team</Button></div></Card><Card><CardTitle title="Journey Timeline" /><Timeline vertical labels={["Transportation Requested\nMay 10, 2025","Plan Reviewed\nMay 11, 2025","Delivery Window Confirmed\nMay 12, 2025","Travel Coordination\nIn Progress","Go-Home Day\nUpcoming"]} current={3} /></Card><Aside title="Need Your Attention" rows={["Confirm preferred meeting time|Let us know what works best for you.","Review transportation instructions|Important details for a smooth meeting.","Keep phone available on delivery day|We'll text updates along the way."]} button="Confirm Transportation Details" /><InfoCard title="Route & Meeting Details" rows={["Meeting Preference|Personal delivery handoff",`Meeting Region|${user.city}, ${user.state} area / Midpoint meeting`,"Estimated Arrival Window|Jun 12 - Jun 18, 2025"]} /><InfoCard title="Transportation Checklist" rows={["Final payment complete|Done","Carrier / travel kit prepared|Done","Go-home paperwork ready|Done","Feeding supplies packed|Done",`Contact number confirmed|${user.phone}`,"Health records included|Done"]} /><InfoCard title="Travel Comfort for Luna Belle" rows={["Last meal|3-4 hours before travel","Favorite comfort item|Blanket","Quiet ride home|Recommended"]} /></div></>;
}

function ResourcesPage() {
  return <><PageHeader title="Resources" description="Trusted guides, checklists, and helpful information for every step of your puppy journey with Luna Belle." script="Knowledge, care, and confidence for every tiny step." badge="Puppy Care Library" /><Stats cards={[["Guides","12","Helpful how-to guides"],["Downloads","8","Printables & checklists"],["Saved Resources","5","Saved for later"],["Videos & Tutorials","6","Watch & learn"]]} /><Card className="mb-5"><div className="grid gap-3 md:grid-cols-[1fr_auto]"><input className="h-11 rounded-xl border border-[var(--border-warm)] bg-white px-4" placeholder="Search resources..." /><div className="flex flex-wrap gap-2">{["All", "Getting Started", "Feeding", "Health", "Training", "Travel", "FAQ"].map((category) => <Badge key={category} tone={category === "All" ? "teal" : "gold"}>{category}</Badge>)}</div></div></Card><div className="grid gap-5 xl:grid-cols-[1.2fr_1fr_360px]"><Card><CardTitle icon={<BookOpen />} title="Featured Resource Library" action="View All" /><div className="grid gap-4 md:grid-cols-3">{["Puppy Care Guide","Feeding & Nutrition","Chihuahua 101","Potty Training Basics","Vaccination & Wellness","Go-Home Checklist"].map((r,i)=><div key={r} className="rounded-2xl border border-[var(--border-warm)] p-4"><div className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[var(--blush-light)] text-[var(--gold)]"><BookOpen /></div><b>{r}</b><p className="mt-2 text-sm text-[var(--text-secondary)]">{i===5?"Prepare for bring-home day with this step-by-step checklist.":"Helpful guidance curated for Luna Belle's stage."}</p><Button variant="secondary">{i===5?"Download":"View Guide"}</Button></div>)}</div></Card><Card><CardTitle title="Recommended for Luna Belle" action="View All" />{["12-Week Care Guide|Recommended","Teething Tips|Popular","Safe Socialization|Recommended","Microchip & Registration Info|New"].map(r=><MiniRow key={r} left={r.split("|")[0]} sub="Perfect for Luna Belle's current stage." right={r.split("|")[1]} icon={<Image src={images.puppy} alt="" width={42} height={42} className="h-11 w-11 rounded-lg object-cover" />} />)}</Card><Aside title="Need Your Attention" rows={["Download go-home care packet|Important for her first week home","Review feeding schedule|Ensure the best nutrition plan","Save emergency hypoglycemia guide|Essential for tiny breed puppies","Check vaccination reminders|Stay on track with her timeline"]} button="Open Important Resources" /><Card><CardTitle title="Videos & Tutorials" action="View All" /><div className="grid grid-cols-3 gap-3">{[images.puppy, images.travel, images.puppy2].map(i=><Image key={i} src={i} alt="" width={180} height={120} className="h-28 rounded-xl object-cover" />)}</div></Card><Card><CardTitle title="Downloads & Printables" action="View All" />{["Puppy Schedule Printable","Vet Visit Notes","Feeding Tracker","Medication / Care Log","Go-Home Day Checklist"].map(r=><MiniRow key={r} left={r} right="Download" icon={<Download size={18} />} />)}</Card><InfoCard title="Frequently Asked Questions" rows={["When can Luna Belle go home?|+","How often should I feed her?|+","What supplies do I need?|+","How do I help prevent hypoglycemia?|+","When should I contact the breeder?|+"]} /><Card><CardTitle title="Contact Us" /><p className="text-sm text-[var(--text-secondary)]">Need a resource tailored to your puppy journey? Send us a note and we will help.</p><Button variant="secondary" href="/portal/messages">Message Breeder</Button></Card></div></>;
}

function ProfilePage({ user }: { user: PortalUser }) {
  const cityLine = `${user.city}, ${user.state} ${user.postalCode}`;
  return (
    <>
      <PageHeader title="My Profile" description="Manage your portal family details, contact information, and account preferences all in one place." script="We're here to support you every step of your puppy journey." badge="Connected & Supported" />
      <div className="grid gap-5 xl:grid-cols-[1fr_1fr_420px]">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center gap-7">
              <Avatar src={user.profilePhotoUrl} size="lg" />
              <div>
                <h2 className="font-serif-display text-4xl">{user.displayName}</h2>
                <p className="text-[var(--gold)]">{user.role}</p>
                <MiniRow left={user.email} icon={<Mail size={16} />} />
                <MiniRow left={user.phone} icon={<Phone size={16} />} />
                <MiniRow left={`Portal Member Since ${user.memberSince}`} icon={<Calendar size={16} />} />
              </div>
              <Badge>{user.status}</Badge>
            </div>
          </Card>
          <InfoCard title="Personal Information" rows={[`Full Name|${user.displayName}`, `Email Address|${user.email}`, `Phone Number|${user.phone}`, `Mailing Address|${user.mailingAddress}`, `City, State, ZIP|${cityLine}`, `Preferred Contact Method|${user.preferredContactMethod}`]} />
          <Card>
            <CardTitle title="Account & Security" action="Edit" />
            <MiniRow left="Portal Login Email" right={user.email} />
            <MiniRow left="Password Status" right={`Created ${user.memberSince}`} />
            <MiniRow left="Two-Factor Authentication" right="Ready to enable" />
            <div className="mt-4 flex gap-3"><Button>Update Password</Button><Button variant="secondary">Manage Security</Button></div>
          </Card>
        </div>
        <div className="space-y-5">
          <InfoCard title="Household & Preferences" rows={[`Household Size|${user.householdSize} People`, `Children in Home|${user.childrenInHome}`, `Other Pets|${user.otherPets}`, `Fenced Yard|${user.fencedYard}`, `Preferred Puppy Updates|${user.preferredPuppyUpdates}`, `Adoption Preferences|${user.adoptionPreferences}`]} />
          <Card><CardTitle title="Communication Preferences" action="Edit" />{["Email Updates|Receive updates via email","Text Alerts|Receive text notifications","Breeder Messages|Allow breeder to message me","Payment Reminders|Receive payment reminders","Document Notifications|Get notified about new documents","Transportation Updates|Updates about travel & delivery"].map(r=><Toggle key={r} title={r.split("|")[0]} sub={r.split("|")[1]} />)}</Card>
        </div>
        <div className="space-y-5">
          <Card>{["Edit Profile|Update your personal information","Upload Profile Photo|Change your profile picture","Manage Notifications|Customize your alert preferences","View My Puppy|See your puppy profile & updates"].map(r=><MiniRow key={r} left={r.split("|")[0]} sub={r.split("|")[1]} right="›" />)}</Card>
          <Card><CardTitle title="Important Contacts" action="Edit" />{["Southwest Virginia Chihuahua|Breeder|(276) 555-0198|info@swvchihuahua.com","Happy Tails Transport|Transportation Partner|(865) 555-8877|hello@happytailstransport.com","Abingdon Animal Clinic|Veterinary Records|(276) 628-1234|records@abingdonvet.com"].map(c=>{const p=c.split("|"); return <MiniRow key={p[0]} left={p[0]} sub={`${p[1]}\n${p[2]}\n${p[3]}`} icon={<Avatar src={p[0].startsWith("South") ? images.puppy : user.profilePhotoUrl} />} />})}</Card>
        </div>
      </div>
      <Card className="mt-5"><div className="grid gap-5 md:grid-cols-[1fr_220px_220px_220px]"><div><h2 className="font-serif-display text-2xl">We're Here for You</h2><p>Have questions or need assistance? Our team is always happy to help you on your puppy journey.</p></div><Button variant="secondary">Discard Changes</Button><Button>Save Changes<Check /></Button><Button variant="secondary" href="/portal/messages">Message Breeder</Button></div></Card>
    </>
  );
}

function LegacyProfilePage() {
  return <><PageHeader title="My Profile" description="Manage your portal family details, contact information, and account preferences all in one place." script="We're here to support you every step of your puppy journey." badge="Connected & Supported" /><div className="grid gap-5 xl:grid-cols-[1fr_1fr_420px]"><div className="space-y-5"><Card><div className="flex items-center gap-7"><Avatar src={sampleUser.profilePhotoUrl} size="lg" /><div><h2 className="font-serif-display text-4xl">{sampleUser.displayName}</h2><p className="text-[var(--gold)]">Portal Family</p><MiniRow left={sampleUser.email} icon={<Mail size={16} />} /><MiniRow left={sampleUser.phone} icon={<Phone size={16} />} /><MiniRow left={`Portal Member Since ${sampleUser.memberSince}`} icon={<Calendar size={16} />} /></div><Badge>Active</Badge></div></Card><InfoCard title="Personal Information" rows={["Full Name|Sarah Johnson","Email Address|sarah.johnson@email.com","Phone Number|(540) 555-1234","Mailing Address|123 Puppy Lane","City, State, ZIP|Abingdon, VA 24210","Preferred Contact Method|Email"]} /><Card><CardTitle title="Account & Security" action="Edit" /><MiniRow left="Portal Login Email" right="sarah.johnson@email.com" /><MiniRow left="Password Status" right="Last changed May 12, 2025" /><MiniRow left="Two-Factor Authentication" right="Enabled" /><div className="mt-4 flex gap-3"><Button>Update Password</Button><Button variant="secondary">Manage Security</Button></div></Card></div><div className="space-y-5"><InfoCard title="Household & Preferences" rows={["Household Size|3 People","Children in Home|Yes (2)","Other Pets|One Dog (Golden Retriever)","Fenced Yard|Yes","Preferred Puppy Updates|Weekly","Adoption Preferences|Small Breed • Family Companion"]} /><Card><CardTitle title="Communication Preferences" action="Edit" />{["Email Updates|Receive updates via email","Text Alerts|Receive text notifications","Breeder Messages|Allow breeder to message me","Payment Reminders|Receive payment reminders","Document Notifications|Get notified about new documents","Transportation Updates|Updates about travel & delivery"].map(r=><Toggle key={r} title={r.split("|")[0]} sub={r.split("|")[1]} />)}</Card></div><div className="space-y-5"><Card>{["Edit Profile|Update your personal information","Upload Profile Photo|Change your profile picture","Manage Notifications|Customize your alert preferences","View My Puppy|See your puppy profile & updates"].map(r=><MiniRow key={r} left={r.split("|")[0]} sub={r.split("|")[1]} right="›" />)}</Card><Card><CardTitle title="Important Contacts" action="Edit" />{["Southwest Virginia Chihuahua|Breeder|(276) 555-0198|info@swvchihuahua.com","Happy Tails Transport|Transportation Partner|(865) 555-8877|hello@happytailstransport.com","Abingdon Animal Clinic|Veterinary Records|(276) 628-1234|records@abingdonvet.com"].map(c=>{const p=c.split("|"); return <MiniRow key={p[0]} left={p[0]} sub={`${p[1]}\n${p[2]}\n${p[3]}`} icon={<Avatar src={p[0].startsWith("South") ? images.puppy : sampleUser.profilePhotoUrl} />} />})}</Card></div></div><Card className="mt-5"><div className="grid gap-5 md:grid-cols-[1fr_220px_220px_220px]"><div><h2 className="font-serif-display text-2xl">We're Here for You</h2><p>Have questions or need assistance? Our team is always happy to help you on your puppy journey.</p></div><Button variant="secondary">Discard Changes</Button><Button>Save Changes<Check /></Button><Button variant="secondary" href="/portal/messages">Message Breeder</Button></div></Card></>;
}

function InfoCard({ title, rows }: { title: string; rows: string[] }) {
  return <Card><CardTitle title={title} action="Edit" />{rows.map((r)=>{const [k,v] = r.split("|"); return <MiniRow key={r} left={k} right={v} />})}</Card>;
}

function Field({ k, v }: { k: string; v: string }) {
  return <div><div className="text-xs font-semibold text-[var(--text-secondary)]">{k}</div>{v.split("\n").map(x=><div key={x} className="font-semibold">{x}</div>)}</div>;
}

function Stats({ cards }: { cards: string[][] }) {
  return <div className="mb-5 grid gap-4 md:grid-cols-4">{cards.map((c,i)=><Card key={c[0]}><div className="flex items-center gap-5"><div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--teal-soft)] text-[var(--deep-teal)]">{i%2?<Calendar />:<CheckCircle2 />}</div><div><div className="text-sm font-semibold">{c[0]}</div><div className="font-serif-display text-3xl">{c[1]}</div>{c[2]&&<div className="text-sm text-[var(--text-secondary)]">{c[2]}</div>}</div></div></Card>)}</div>;
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-[var(--border-warm)] text-xs uppercase text-[var(--text-secondary)]">{headers.map(h=><th key={h} className="py-3">{h}</th>)}<th /></tr></thead><tbody>{rows.map((r)=><tr key={r.join()} className="border-b border-[var(--border-warm)] last:border-0">{r.map((c,i)=><td key={i} className="py-3">{i===1?<Badge tone={c.includes("Paid")||c.includes("Signed")?"green":c.includes("Due")||c.includes("Pending")?"gold":c.includes("Ready")?"pink":"blue"}>{c}</Badge>:c}</td>)}<td><MoreVertical size={16} /></td></tr>)}</tbody></table></div>;
}

function Timeline({ labels, current, vertical = false }: { labels: string[]; current: number; vertical?: boolean }) {
  return <div className={`${vertical ? "space-y-4" : "flex items-start justify-between gap-2 overflow-x-auto"}`}>{labels.map((l,i)=><div key={l} className={`${vertical ? "flex gap-3" : "min-w-24 flex-1 text-center"}`}><div className={`${vertical ? "" : "mx-auto"} grid h-9 w-9 place-items-center rounded-full ${i<current?"bg-[var(--deep-teal)] text-white":i===current?"bg-[var(--gold)] text-white":"bg-white text-[var(--text-secondary)] border border-[var(--border-warm)]"}`}>{i<current?<Check size={17} />:i+1}</div><div className="mt-2 whitespace-pre-line text-sm font-semibold">{l}</div></div>)}</div>;
}

function Aside({ title, rows, button }: { title: string; rows: string[]; button: string }) {
  return <Card><CardTitle icon={<Bell />} title={title} /><div>{rows.map(r=><MiniRow key={r} left={r.split("|")[0]} sub={r.split("|")[1]} icon={<Heart size={16} />} />)}</div><Button href="#">{button}<ArrowRight /></Button></Card>;
}

function Toggle({ title, sub }: { title: string; sub: string }) {
  return <div className="flex items-center gap-3 border-b border-[var(--border-warm)] py-3 last:border-0"><Bell size={18} className="text-[var(--deep-teal)]" /><div className="flex-1"><b>{title}</b><div className="text-sm text-[var(--text-secondary)]">{sub}</div></div><span className="relative h-7 w-12 rounded-full bg-[var(--deep-teal)]"><span className="absolute right-1 top-1 h-5 w-5 rounded-full bg-white" /></span></div>;
}

function Chat({ from, time, body, mine = false }: { from: string; time: string; body: string; mine?: boolean }) {
  return <div className={`mb-4 flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[78%] rounded-2xl border border-[var(--border-warm)] p-5 ${mine ? "bg-[var(--blush-light)]" : "bg-white"}`}><div className="mb-2 flex justify-between gap-8 text-sm"><b>{from}</b><span>{time}</span></div><p>{body}</p><Badge tone="pink" className="mt-3">♡ 1</Badge></div></div>;
}

function CameraIcon() { return <CameraSvg />; }
function TruckIcon() { return <MapPin />; }
function ClipboardIcon() { return <FileText />; }
function CameraSvg() { return <PawPrint />; }
