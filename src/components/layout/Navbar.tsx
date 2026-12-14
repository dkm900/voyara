"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import {
  CalendarDays,
  Compass,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  Users,
  User,
  X,
  ChevronDown,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/client";
import type { SessionUser } from "@/types";
import { Button } from "@/components/ui/Button";
import { TravelImage } from "@/components/TravelImage";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/destinations", label: "Destinations" },
  { href: "/gallery", label: "Gallery" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

type Suggestion = {
  destinations: Array<{ name: string; slug: string; meta: string; image: string }>;
  packages: Array<{ name: string; slug: string; meta: string; image: string }>;
};

export function Navbar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);

  const overlay = pathname === "/" && !scrolled;

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));
  useEffect(() => {
    setMobileOpen(false);
    setUserMenu(false);
  }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      try {
        window.localStorage.removeItem("voyara_token");
      } catch {
        /* ignore */
      }
      setUserMenu(false);
      // Navigate home without the ?t= token and refresh server state; the
      // stored token was cleared above and the cookie was deleted by the API.
      router.push("/");
      router.refresh();
    }
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          overlay
            ? "bg-transparent"
            : "glass-light shadow-[0_10px_30px_-24px_rgb(6_9_17/0.5)]",
        )}
      >
        <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* brand */}
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-coral text-deep">
              <Compass className="h-4 w-4 transition-transform duration-500 group-hover:rotate-90" />
            </span>
            <span className="display text-base font-extrabold tracking-[0.22em] text-paper uppercase">
              Voyara
            </span>
          </Link>

          {/* desktop links */}
          <div className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative px-3.5 py-2 text-[0.68rem] font-bold tracking-[0.18em] uppercase transition-colors",
                  overlay
                    ? "text-paper/85 hover:text-paper"
                    : "text-paper-2 hover:text-paper",
                  pathname === l.href && "text-paper",
                )}
              >
                {l.label}
                {pathname === l.href && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-0.5 h-px bg-coral"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <NavSearch overlay={overlay} />

            <Link
              href="/dashboard/wishlist"
              aria-label="Wishlist"
              className={cn(
                "hidden rounded-full p-2.5 transition-colors sm:block",
                overlay
                  ? "text-paper/85 hover:bg-surface/12 hover:text-paper"
                  : "text-paper-2 hover:bg-surface/8",
              )}
            >
              <Heart className="h-4.5 w-4.5" />
            </Link>

            {user ? (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setUserMenu((v) => !v)}
                  className={cn(
                    "flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-sm font-medium transition-colors",
                    overlay
                      ? "bg-surface/12 text-paper hover:bg-surface/20"
                      : "bg-surface/6 text-paper hover:bg-surface/12",
                  )}
                >
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-coral text-xs font-bold text-paper">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-24 truncate">{user.name.split(" ")[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
                <AnimatePresence>
                  {userMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-line/10 bg-night shadow-luxe"
                    >
                      <div className="border-b border-line/8 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-paper">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                      <div className="p-1.5">
                        <UserMenuItem href="/dashboard" icon={<User className="h-4 w-4" />}>
                          My Dashboard
                        </UserMenuItem>
                        <UserMenuItem href="/dashboard/bookings" icon={<Package className="h-4 w-4" />}>
                          My Bookings
                        </UserMenuItem>
                        <UserMenuItem href="/dashboard/wishlist" icon={<Heart className="h-4 w-4" />}>
                          Wishlist
                        </UserMenuItem>
                        {user.role === "ADMIN" && (
                          <UserMenuItem href="/admin" icon={<LayoutDashboard className="h-4 w-4" />}>
                            Admin Panel
                          </UserMenuItem>
                        )}
                        <button
                          onClick={logout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger/8"
                        >
                          <LogOut className="h-4 w-4" /> Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    overlay
                      ? "text-paper hover:bg-surface/12"
                      : "text-paper hover:bg-surface/8",
                  )}
                >
                  Login
                </Link>
                <Button
                  size="sm"
                  onClick={() => router.push("/register")}
                  className="shadow-none"
                >
                  Sign up
                </Button>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className={cn(
                "rounded-full p-2.5 transition-colors lg:hidden",
                overlay
                  ? "text-paper hover:bg-surface/12"
                  : "text-paper hover:bg-surface/8",
              )}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </header>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 lg:hidden"
          >
            <div
              className="absolute inset-0 bg-deep/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col bg-surface text-paper shadow-luxe"
            >
              <div className="flex items-center justify-between px-5 py-4">
                <span className="display text-lg font-semibold">Menu</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-2 text-paper/70 hover:bg-surface/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-col gap-1 px-3">
                {LINKS.map((l, i) => (
                  <motion.div
                    key={l.href}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.06 * i + 0.1 }}
                  >
                    <Link
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "block rounded-2xl px-4 py-3.5 text-sm font-bold tracking-[0.16em] uppercase transition-colors",
                        pathname === l.href
                          ? "bg-surface/10 text-coral"
                          : "text-paper/85 hover:bg-surface/8",
                      )}
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                ))}
              </div>
              <div className="mt-auto space-y-2 border-t border-white/10 p-4">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-full bg-surface/10 px-4 py-3 text-center text-sm font-semibold"
                    >
                      My Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        logout();
                      }}
                      className="block w-full rounded-full bg-danger/90 px-4 py-3 text-center text-sm font-semibold text-white"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-full border border-paper/30 px-4 py-3 text-center text-sm font-semibold"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-full bg-coral px-4 py-3 text-center text-sm font-semibold text-paper"
                    >
                      Create account
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function UserMenuItem({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-paper-2 transition-colors hover:bg-surface/6"
    >
      {icon}
      {children}
    </Link>
  );
}

/* ------------------------- live search box --------------------------- */

function NavSearch({ overlay }: { overlay: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [date, setDate] = useState("");
  const [travellers, setTravellers] = useState(0);
  const [paxOpen, setPaxOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Suggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setPaxOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const onChange = (value: string) => {
    setQ(value);
    if (timer.current) clearTimeout(timer.current);
    if (value.trim().length < 2) {
      setResults(null);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.get<Suggestion>(
          `/api/search?q=${encodeURIComponent(value)}`,
        );
        setResults(data);
        setOpen(true);
      } catch {
        /* silent */
      } finally {
        setLoading(false);
      }
    }, 220);
  };

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (date) params.set("date", date);
    if (travellers > 0) params.set("travellers", String(travellers));
    if ([...params].length === 0) return;
    go(`/explore?${params.toString()}`);
  };

  const has = results && (results.destinations.length || results.packages.length);
  const dateLabel = date
    ? new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "Any date";

  return (
    <div ref={boxRef} className="relative hidden md:block">
      <form onSubmit={submit}>
        <div
          className={cn(
            "flex h-10 items-center gap-1 rounded-full border pr-1.5 pl-3.5 transition-all duration-300",
            overlay
              ? "border-white/25 bg-white/10 text-paper backdrop-blur-md focus-within:border-coral/70"
              : "border-line/70 bg-surface text-paper focus-within:border-coral focus-within:ring-4 focus-within:ring-coral/15",
          )}
        >
          <Search
            className={cn(
              "h-4 w-4 shrink-0",
              overlay ? "text-paper/70" : "text-muted",
            )}
          />
          <input
            value={q}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => results && setOpen(true)}
            placeholder="Search…"
            aria-label="Search destinations and packages"
            className={cn(
              "w-28 bg-transparent text-sm outline-none placeholder:transition-all focus:w-40",
              overlay
                ? "text-paper placeholder:text-paper/60"
                : "text-paper placeholder:text-muted",
            )}
          />

          <span className="mx-1 hidden h-5 w-px bg-white/15 xl:block" />

          {/* travel date */}
          <label
            htmlFor="nav-date"
            className="hidden cursor-pointer items-center gap-1.5 rounded-full px-2 py-1.5 text-paper/75 transition-colors hover:text-coral xl:flex"
            title="Travel date"
          >
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span className="text-[0.62rem] font-bold tracking-widest uppercase">
              {dateLabel}
            </span>
            <input
              id="nav-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Travel date"
            />
          </label>

          <span className="mx-1 hidden h-5 w-px bg-white/15 xl:block" />

          {/* travellers */}
          <div className="relative hidden xl:block">
            <button
              type="button"
              onClick={() => setPaxOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-paper/75 transition-colors hover:text-coral"
              aria-expanded={paxOpen}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span className="text-[0.62rem] font-bold tracking-widest uppercase">
                {travellers > 0 ? `${travellers} guests` : "Any guests"}
              </span>
            </button>
            {paxOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 w-52 rounded-2xl border border-line bg-surface p-4 shadow-luxe">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-paper">
                      Travellers
                    </p>
                    <p className="text-xs text-muted">Ages 12 and above</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Fewer travellers"
                      onClick={() => setTravellers((v) => Math.max(0, v - 1))}
                      className="grid h-8 w-8 place-items-center rounded-full border border-paper/30 text-paper transition hover:border-coral hover:text-coral"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-paper tabular-nums">
                      {travellers}
                    </span>
                    <button
                      type="button"
                      aria-label="More travellers"
                      onClick={() => setTravellers((v) => Math.min(20, v + 1))}
                      className="grid h-8 w-8 place-items-center rounded-full border border-paper/30 text-paper transition hover:border-coral hover:text-coral"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaxOpen(false)}
                  className="mt-4 w-full rounded-full bg-coral py-2 text-xs font-bold tracking-widest text-paper uppercase transition hover:bg-coral-light"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            aria-label="Search"
            className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-coral text-deep transition hover:bg-coral-light"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-line bg-surface shadow-luxe"
          >
            {loading && (
              <div className="space-y-2 p-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-12 rounded-xl" />
                ))}
              </div>
            )}
            {!loading && !has && (
              <p className="px-4 py-5 text-sm text-muted">
                No matches for “{q}”. Try another place or package.
              </p>
            )}
            {!loading && has && (
              <div className="max-h-80 overflow-y-auto p-2">
                {results!.destinations.length > 0 && (
                  <p className="eyebrow px-2.5 pt-2 pb-1 text-coral">
                    Destinations
                  </p>
                )}
                {results!.destinations.map((d) => (
                  <button
                    key={d.slug}
                    onClick={() => go(`/destinations/${d.slug}`)}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <TravelImage
                      src={d.image}
                      alt={d.name}
                      className="h-10 w-10 shrink-0 rounded-lg"
                      imgClassName="object-cover"
                      sizes="40px"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-paper">
                        {d.name}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {d.meta}
                      </span>
                    </span>
                    <MapPin className="ml-auto h-3.5 w-3.5 shrink-0 text-muted" />
                  </button>
                ))}
                {results!.packages.length > 0 && (
                  <p className="eyebrow px-2.5 pt-3 pb-1 text-coral">
                    Packages
                  </p>
                )}
                {results!.packages.map((p) => (
                  <button
                    key={p.slug}
                    onClick={() => go(`/packages/${p.slug}`)}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <TravelImage
                      src={p.image}
                      alt={p.name}
                      className="h-10 w-10 shrink-0 rounded-lg"
                      imgClassName="object-cover"
                      sizes="40px"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-paper">
                        {p.name}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {p.meta}
                      </span>
                    </span>
                    <Package className="ml-auto h-3.5 w-3.5 shrink-0 text-muted" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
