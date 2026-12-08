import { useEffect, useRef, useState } from "react";
import { StoreProvider, useStore, useRoute, go } from "./store";
import { Button, Icon, Link, Toasts, Empty } from "./ui";
import { BuyerScreen } from "./BuyerScreen";
import { Workplace } from "./Workspaces";
import { Profile } from "./screens/Profile";
import { Auth } from "./screens/Auth";
const NAV = {
  buyer: [
    ["products", "Shop", "home"],
    ["wishlist", "Wishlist", "heart"],
    ["cart", "Cart", "cart"],
    ["offers", "Offers", "tag"],
    ["orders", "Orders", "box"],
    ["reviews", "Reviews", "star"],
    ["cases", "Cases", "flag"],
  ],
  seller: [
    ["overview", "Overview", "home"],
    ["listings", "My listings", "tag"],
    ["offers", "Incoming offers", "tag"],
    ["orders", "Orders", "box"],
    ["delivery", "Delivery", "truck"],
    ["cases", "Cases", "flag"],
  ],
  admin: [
    ["overview", "Overview", "home"],
    ["users", "Users", "user"],
    ["listings", "Listings", "tag"],
    ["categories", "Categories", "box"],
    ["orders", "Orders & payments", "cart"],
    ["delivery", "Delivery", "truck"],
    ["cases", "Reports & disputes", "flag"],
    ["settings", "Settings", "shield"],
  ],
};
function AccountMenu() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    profileButton.current?.focus();
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return <div ref={container} className="relative" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label="Account options" aria-expanded={open}
      aria-controls="account-options" onClick={() => setOpen(!open)}
      className="grid size-11 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700">
      {s.account?.name[0] ?? <Icon n="user" />}
    </button>
    {open && <div id="account-options" className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
      <div className="flex items-center gap-3 px-3 py-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Icon n="user" className="size-6" /></span>
        <div className="min-w-0">
          <p className="break-words text-base font-semibold text-slate-900">{s.account?.name}</p>
          <p className="mt-1 break-all text-sm text-slate-500">{s.account?.email}</p>
        </div>
      </div>
      <hr className="border-slate-200" />
      <button ref={profileButton} type="button" onClick={() => { setOpen(false); go("/" + s.account!.role.toLowerCase() + "/profile"); }}
        className="flex min-h-11 w-full items-center gap-2 rounded-lg px-4 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50">
        <Icon n="user" />Profile
      </button>
      {s.account?.status === "ACTIVE" && (s.account.role === "SELLER" || (s.account.role === "BUYER" && s.account.sellerEnabled)) &&
        <button type="button" disabled={s.busy} onClick={() => { setOpen(false); void s.switchWorkspace(s.account!.role === "SELLER" ? "BUYER" : "SELLER"); }}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg px-4 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50">
          <Icon n="tag" />{s.account.role === "SELLER" ? "Switch to Buyer" : "Switch to Seller"}
        </button>}
      <hr className="border-slate-200" />
      <button type="button" onClick={s.logout}
        className="min-h-11 w-full rounded-lg px-4 text-left text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:bg-red-50">Sign out</button>
    </div>}
  </div>;
}

function Shell() {
  const s = useStore();
  const route = useRoute();
  const [mobile, setMobile] = useState(false);
  useEffect(() => { setMobile(false); }, [route]);
  const [, role, requestedPage] = route.split("/");
  const page = requestedPage || (role === "buyer" ? "products" : "overview");
  const signedIn = !!s.account;
  const home = s.account ? "/" + s.account.role.toLowerCase() : "/login";
  useEffect(() => {
    if (s.demoMode !== "normal") return;
    if (!signedIn && route !== "/login") go("/login", true);
    else if (signedIn && (route === "/login" || route === "/")) go(home, true);
  }, [signedIn, s.demoMode, route, home]);
  const valid = role === "buyer" || role === "seller" || role === "admin";
  const nav = valid ? NAV[role] : [];
  const allowed =
    valid &&
    s.account?.role.toLowerCase() === role &&
    (page === "profile" || page === "notification" || page === "notifications" || role === "buyer" || nav.some((n) => n[0] === page));
  const restricted = s.account && s.account.status !== "ACTIVE";
  return (
    <div className="min-h-screen bg-slate-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex min-h-18 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          {signedIn && <button
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden"
          >
            <Icon n="menu" />
          </button>}
          <Link
            to={home}
            className="flex shrink-0 items-center gap-2 text-base font-extrabold sm:text-xl tracking-tight text-emerald-800"
          >
            <span className="grid size-8 shrink-0 place-items-center sm:size-10 rounded-xl bg-emerald-700 text-white">
              <Icon n="leaf" />
            </span>
            SecondLife
          </Link>
          <span className="hidden border-l border-slate-200 pl-3 text-base md:block font-medium text-slate-600 sm:text-lg">
            {signedIn ? (s.account!.role === "BUYER" ? "Buyer Marketplace" : s.account!.role[0] + s.account!.role.slice(1).toLowerCase() + " workplace") : "Login page"}
          </span>
        </div>
        {signedIn && <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <span className="hidden max-w-48 truncate text-right text-base font-semibold text-slate-900 sm:block">
            {s.account?.name}
            <span className="block mt-0.5 text-xs font-medium text-emerald-700">{s.account?.role}</span>
          </span>
          <button
            aria-label="View notifications"
            onClick={() => go(home + "/notification")}
            className="relative grid size-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Icon n="bell" />
            {s.notices.some((n) => !n.read) && (
              <span className="absolute right-2 top-2 size-2 rounded-full bg-emerald-600" />
            )}
          </button>
          <AccountMenu />
        </div>}
      </header>
      <div className="mx-auto flex max-w-[1600px]">
        {signedIn && <aside
          className={
            (mobile ? "block " : "hidden ") +
            "fixed bottom-0 top-18 z-20 w-64 overflow-y-auto border-r border-slate-200 bg-white p-4 shadow-xl lg:sticky lg:top-18 lg:block lg:h-[calc(100vh-4.5rem)] lg:shrink-0 lg:shadow-none"
          }
        >
          <p className="px-3 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">
            MENU
          </p>
          <nav aria-label="Workplace navigation" className="space-y-1">
            {nav.map(([path, label, icon]) => (
              <a
                key={path}
                href={"/" + role + "/" + path}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    go("/" + role + "/" + path);
                    setMobile(false);
                  }
                }}
                aria-current={path === page ? "page" : undefined}
                className={
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold " +
                  (path === page
                    ? "bg-emerald-50 text-emerald-900"
                    : "text-slate-600 hover:bg-slate-50")
                }
              >
                <Icon n={icon} />
                {label}
                {path === "cart" && s.cart.length > 0 && (
                  <span className="ml-auto rounded-full bg-emerald-700 px-2 py-0.5 text-xs text-white">
                    {s.cart.length}
                  </span>
                )}
              </a>
            ))}
          </nav>
        </aside>}
        <main
          id="main"
          tabIndex={-1}
          className="@container min-w-0 flex-1 p-4 outline-none sm:p-6 xl:p-8"
        >
          {s.demoMode === "loading" ? <p role="status">Loading your account...</p> : s.demoMode === "error" ?
            <Empty title="Connection unavailable" text="Check that the backend is running, then retry." action={<Button onClick={() => void s.refresh()}>Retry</Button>} /> : !s.account ? (
            <Auth />
          ) : !valid ? (
            <Empty title="Page not found" text="Sign in to enter your workplace." />
          ) : restricted ? (
            <Empty
              title="Account restricted"
              text={
                "This account is " +
                s.account.status.toLowerCase() +
                ". An administrator must review it before it can trade."
              }
            />
          ) : !allowed ? (
            <Empty
              title="Access denied"
              text="This account cannot access the selected workplace."
              action={
                <Button onClick={() => s.switchActor(s.actor)}>Return to my workplace</Button>
              }
            />
          ) : page === "profile" ? (
            <Profile key={s.actor + s.account.role} />
          ) : role === "buyer" ? (
            <BuyerScreen key={s.actor} route={requestedPage ? "/" + route.split("/").slice(2).join("/") : "/products"} />
          ) : (
            <Workplace key={s.actor + page} page={page} />
          )}
        </main>
      </div>
      <Toasts />

    </div>
  );
}
export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
