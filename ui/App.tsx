import { DeveloperQuickCopy } from "./DeveloperQuickCopy";
import { DeveloperFilters } from "./DeveloperFilters";
import { developerValue, developerKind, expiryStatus } from "../core/developer";
import { VerifyDeveloper } from "./VerifyDeveloper";
import { SecurityTools } from "./SecurityTools";
import { FillButton } from "./FillButton";
import { Badge } from "./components/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from "./components/dropdown-menu";
import { AppSelect } from "./AppSelect";
import { useCallback, useEffect, useRef, useState } from "react";
import { browser } from "wxt/browser";
import {
  Search,
  Plus,
  LockKeyhole,
  ExternalLink,
  Home,
  Sparkles,
  ShieldCheck,
  Settings2,
  Star,
  Clock3,
  Archive,
  Trash2,
  ChevronDown,
  ArrowRight,
  Folder,
  Tag,
  SlidersHorizontal,
  X,
  Check,
  Globe,
  HardDrive,
  AlertTriangle,
  MoreHorizontal,
  Pencil,
  PanelRightOpen,
  QrCode,
} from "lucide-react";
import { Authenticator } from "./Authenticator";
import type { Snapshot } from "../core/vault-service";
import type { Item, ItemType } from "../core/schema";
import { auditItems, matchesOrigin } from "../core/security";
import { request, clearSession } from "./api";
import { categories, Modal, Shield } from "./shared";
import { Auth } from "./Auth";
import { Generator } from "./Generator";
import { Pagination, PAGE_SIZE, pageOffset } from "./Pagination";
import { Settings } from "./Settings";
import { DataManager, type DataMode } from "./DataManager";
import { ItemEditor, emptyItem } from "./ItemEditor";
import { ItemDetail } from "./ItemDetail";
const initial: Snapshot = {
  vaults: [],
  activeId: null,
  data: null,
  expiresAt: null,
  sessionToken: null,
  revision: null,
};
type Page = "vault" | "authenticator" | "generator" | "security" | "settings";
type Filter =
  | "all"
  | "site"
  | "favorites"
  | "recent"
  | "archived"
  | "trash"
  | ItemType
  | `folder:${string}`
  | `tag:${string}`;
type Pending = {
  origin: string;
  username: string;
  matches: { id: string; title: string }[];
};
export function App({ compact }: { compact: boolean }) {
  const [state, setState] = useState<Snapshot>(initial),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState<Page>("vault"),
    [filter, setFilter] = useState<Filter>("all"),
    [query, setQuery] = useState(""),
    [listPage, setListPage] = useState(0),
    [issuePage, setIssuePage] = useState(0),
    [selected, setSelected] = useState<string | null>(null),
    [checked, setChecked] = useState<string[]>([]),
    [editor, setEditor] = useState<Item | null>(null),
    [dataMode, setDataMode] = useState<DataMode | null>(null),
    [createVault, setCreateVault] = useState(false),
    [unlockId, setUnlockId] = useState<string | undefined>(undefined),
    [tab, setTab] = useState<{ id: number; origin: string } | null>(null),
    [siteEnabled, setSiteEnabled] = useState(false),
    [siteRevision, setSiteRevision] = useState(0),
    [pending, setPending] = useState<Pending | null>(null),
    [captureTitle, setCaptureTitle] = useState(""),
    [captureUpdate, setCaptureUpdate] = useState(""),
    [developerProject, setDeveloperProject] = useState(""),
    [developerEnvironment, setDeveloperEnvironment] = useState(""),
    [deletePassword, setDeletePassword] = useState(""),
    [confirmDelete, setConfirmDelete] = useState<string[] | null>(null),
    [move, setMove] = useState(false),
    [target, setTarget] = useState(""),
    [targetPassword, setTargetPassword] = useState(""),
    [filtersOpen, setFiltersOpen] = useState(false),
    [switching, setSwitching] = useState(false),
    [share, setShare] = useState<Item | null>(null),
    [windowId, setWindowId] = useState<number | undefined>(undefined);
  const isSidePanel =
    typeof document !== "undefined" &&
    document.body.classList.contains("sidepanel-body");
  useEffect(() => {
    if (!compact || isSidePanel) return;
    void browser.windows
      .getCurrent()
      .then((win) => setWindowId(win.id))
      .catch(() => {});
  }, [compact, isSidePanel]);
  useEffect(() => {
    setDeletePassword("");
  }, [confirmDelete]);
  const contentPane = useRef<HTMLDivElement>(null);
  const siteContext = useRef("");
  const search = useRef<HTMLInputElement>(null),
    touchAt = useRef(0),
    currentToken = useRef<string | null>(null),
    currentRevision = useRef<number | null>(null);
  const refresh = useCallback(async () => {
    const value = await request<Snapshot>({ action: "state" });
    setState(value);
    setLoading(false);
    if (!value.data || currentToken.current !== value.sessionToken) {
      setSelected(null);
      setEditor(null);
      setShare(null);
      setTargetPassword("");
      setMove(false);
      setDataMode((mode) => (mode === "restore" ? mode : null));
      setChecked([]);
      setPending(null);
    }
    if (value.data && currentToken.current !== value.sessionToken) {
      setPage(value.data.preferences.defaultView);
      setFilter(value.data.preferences.defaultCategory);
      setQuery("");
      setListPage(0);
      setIssuePage(0);
    }
    currentToken.current = value.sessionToken;
    currentRevision.current = value.revision;
  }, []);
  useEffect(() => {
    const port = browser.runtime.connect({ name: "aeglo-view" });
    const invalidate = () => {
      clearSession();
      setState((previous) => ({
        ...previous,
        data: null,
        activeId: null,
        sessionToken: null,
        revision: null,
        expiresAt: null,
      }));
      setEditor(null);
      setShare(null);
      setTargetPassword("");
      setMove(false);
      setPending(null);
      setDataMode(null);
      void refresh().catch(() => undefined);
    };
    port.onMessage.addListener(invalidate);
    port.onDisconnect.addListener(invalidate);
    return () => {
      port.onMessage.removeListener(invalidate);
      port.onDisconnect.removeListener(invalidate);
      port.disconnect();
    };
  }, [refresh]);
  useEffect(() => {
    void refresh().catch((e) => {
      setError((e as Error).message);
      setLoading(false);
    });
    const timer = setInterval(() => {
      void request<Pick<Snapshot, "sessionToken" | "revision">>({
        action: "status",
      })
        .then((header) => {
          if (
            header.sessionToken !== currentToken.current ||
            header.revision !== currentRevision.current
          )
            return refresh();
        })
        .catch(() => {
          clearSession();
          setState(initial);
          setEditor(null);
          setShare(null);
          setDataMode(null);
          setTargetPassword("");
          setError("Background unavailable. Reopen Aeglo.");
        });
    }, 3000);
    return () => clearInterval(timer);
  }, [refresh]);
  useEffect(() => {
    const theme = state.data?.preferences.theme ?? "system";
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [state.data?.preferences.theme]);
  useEffect(() => {
    document.body.classList.toggle("popup-body", compact);
  }, [compact]);
  useEffect(() => {
    if (!state.data) return;
    const touch = () => {
      if (Date.now() - touchAt.current > 15000) {
        touchAt.current = Date.now();
        void request({ action: "touch" }).catch(() => undefined);
      }
    };
    const key = (e: KeyboardEvent) => {
      touch();
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setPage("vault");
        search.current?.focus();
      }
    };
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", key);
    };
  }, [!!state.data]);
  useEffect(() => {
    if (!state.data) {
      siteContext.current = "";
      setTab(null);
      setSiteEnabled(false);
      return;
    }
    let alive = true,
      sequence = 0;
    async function syncSite() {
      const started = ++sequence;
      try {
        const next = await request<typeof tab>({ action: "current-tab" });
        const granted = next
          ? await browser.permissions.contains({
              origins: [next.origin + "/*"],
            })
          : false;
        const scripts =
          next && granted
            ? await browser.scripting.getRegisteredContentScripts()
            : [];
        if (!alive || started !== sequence) return;
        setTab(next);
        setSiteEnabled(
          !!next &&
            granted &&
            scripts.some((script) =>
              script.matches?.includes(next.origin + "/*"),
            ),
        );
        const key = next ? `${next.id}:${next.origin}` : "";
        if (siteContext.current !== key) {
          siteContext.current = key;
          if (compact) {
            setSelected(null);
            setShare(null);
          }
          if (compact && next && state.data?.preferences.autofill) {
            setPage("vault");
            setFilter("site");
            setQuery("");
            setListPage(0);
            contentPane.current?.scrollTo({ top: 0 });
          } else if (!next)
            setFilter((current) => (current === "site" ? "all" : current));
        }
      } catch {
        if (alive && started === sequence) {
          setTab(null);
          setSiteEnabled(false);
          setFilter((current) => (current === "site" ? "all" : current));
        }
      }
    }
    const sync = () => {
      void syncSite();
    };
    sync();
    const updated = (
      id: number,
      changes: { url?: string; status?: string },
    ) => {
      if (
        siteContext.current.startsWith(`${id}:`) &&
        (changes.url || changes.status === "loading")
      )
        setSiteRevision((value) => value + 1);
      sync();
    };
    browser.tabs.onActivated.addListener(sync);
    browser.tabs.onUpdated.addListener(updated);
    browser.permissions.onAdded.addListener(sync);
    browser.permissions.onRemoved.addListener(sync);
    void request<Pending | null>({ action: "pending" })
      .then((value) => {
        if (!alive) return;
        setPending(value);
        if (value) setCaptureTitle(new URL(value.origin).hostname);
      })
      .catch(() => {
        if (alive) setPending(null);
      });
    return () => {
      alive = false;
      sequence++;
      browser.tabs.onActivated.removeListener(sync);
      browser.tabs.onUpdated.removeListener(updated);
      browser.permissions.onAdded.removeListener(sync);
      browser.permissions.onRemoved.removeListener(sync);
    };
  }, [state.activeId, !!state.data, compact, state.data?.preferences.autofill]);
  async function fillItem(
    item: Item,
    kind: "login" | "otp" | "personal" = "login",
    confirmed = false,
  ) {
    if (!tab) throw new Error("Open the intended HTTPS website and retry.");
    await request({
      action: "fill",
      id: item.id,
      tabId: tab.id,
      origin: tab.origin,
      kind,
      confirmed,
    });
    await refresh();
  }
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const lock = () => {
    void run(async () => {
      await request({ action: "lock" });
      setPage("vault");
    });
  };
  const navigate = (next: Page) => {
    contentPane.current?.scrollTo({ top: 0 });
    setPage(next);
    setSelected(null);
    setChecked([]);
  };
  const chooseFilter = (next: Filter) => {
    contentPane.current?.scrollTo({ top: 0 });
    setListPage(0);
    setFilter(next);
    setPage("vault");
    setSelected(null);
    setChecked([]);
  };
  const bulk = (
    ids: string[],
    operation:
      "favorite" | "archive" | "trash" | "restore" | "delete" | "duplicate",
  ) => {
    if (operation === "delete") {
      setConfirmDelete(ids);
      return;
    }
    void run(async () => {
      await request({ action: "bulk", ids, operation });
      setChecked([]);
    });
  };
  const data = state.data,
    active =
      data?.items.filter(
        (i) => i.status === "active" && i.type !== "authenticator",
      ) ?? [],
    issues = data ? auditItems(data.items) : [];
  const displayed = (data?.items ?? [])
    .filter((i) => {
      if (filter === "trash" || filter === "archived") {
        if (i.status !== (filter === "trash" ? "trash" : "archived"))
          return false;
      } else if (i.status !== "active" || i.type === "authenticator")
        return false;
      if (
        filter === "site" &&
        (!tab ||
          i.type !== "login" ||
          !i.urls.some((url) => matchesOrigin(url, tab.origin)))
      )
        return false;
      if (
        filter === "developer" &&
        ((developerProject &&
          developerValue(i, "Project") !== developerProject) ||
          (developerEnvironment &&
            developerValue(i, "Environment") !== developerEnvironment))
      )
        return false;
      if (filter === "favorites" && !i.favorite) return false;
      if (categories.some((c) => c.type === filter) && i.type !== filter)
        return false;
      if (filter.startsWith("folder:") && i.folder !== filter.slice(7))
        return false;
      if (filter.startsWith("tag:") && !i.tags.includes(filter.slice(4)))
        return false;
      if (filter === "recent" && !i.lastUsedAt) return false;
      return `${i.title} ${i.username} ${i.urls.join(" ")} ${i.tags.join(" ")} ${i.folder}`
        .toLowerCase()
        .includes(query.toLowerCase());
    })
    .sort((a, b) =>
      filter === "recent"
        ? b.lastUsedAt - a.lastUsedAt
        : data?.preferences.sort === "title"
          ? a.title.localeCompare(b.title)
          : data?.preferences.sort === "created"
            ? b.createdAt - a.createdAt
            : b.updatedAt - a.updatedAt,
    );
  const detail = data?.items.find((i) => i.id === selected),
    title =
      filter === "site"
        ? "For this website"
        : filter === "all"
          ? "All items"
          : filter === "favorites"
            ? "Favorites"
            : filter === "recent"
              ? "Recently used"
              : filter === "archived"
                ? "Archive"
                : filter === "trash"
                  ? "Trash"
                  : filter.startsWith("folder:")
                    ? filter.slice(7)
                    : filter.startsWith("tag:")
                      ? filter.slice(4)
                      : (categories.find((c) => c.type === filter)?.label ??
                        "Vault");
  const folders = [...new Set(active.map((i) => i.folder).filter(Boolean))],
    tags = [...new Set(active.flatMap((i) => i.tags))];
  return (
    <main
      className={compact ? "app compact" : "app dashboard"}
      aria-busy={busy}
    >
      {loading ? (
        <div className="loading">
          <Shield />
          <p>Opening your local vault…</p>
        </div>
      ) : !data || createVault ? (
        <>
          <Auth
            key={`${createVault ? "new" : "auth"}:${state.vaults.map((v) => v.id).join(",")}:${unlockId ?? ""}`}
            state={state}
            forceCreate={createVault}
            preferredId={unlockId}
            onDone={async () => {
              setCreateVault(false);
              await refresh();
            }}
            onRestore={() => setDataMode("restore")}
            onCancel={createVault ? () => setCreateVault(false) : undefined}
          />
          {error && (
            <p role="alert" className="error global-error">
              {error}
            </p>
          )}
        </>
      ) : (
        <>
          {!compact && (
            <aside className="sidebar">
              <div className="brand">
                <Shield />
                <span>Aeglo</span>
              </div>
              <button
                className="vault-switch"
                onClick={() => setSwitching(true)}
              >
                <span className="vault-monogram">{data.name[0]}</span>
                <span>
                  <strong>{data.name}</strong>
                  <small>Local vault</small>
                </span>
                <ChevronDown size={16} />
              </button>
              <nav aria-label="Vault folders">
                <button
                  className={
                    page === "vault" && filter === "all" ? "active" : ""
                  }
                  onClick={() => chooseFilter("all")}
                >
                  <Home size={18} />
                  All items<span>{active.length}</span>
                </button>
                <button
                  className={
                    filter === "favorites" && page === "vault" ? "active" : ""
                  }
                  onClick={() => chooseFilter("favorites")}
                >
                  <Star size={18} />
                  Favorites
                  <span>{active.filter((i) => i.favorite).length}</span>
                </button>
                <button
                  className={
                    filter === "recent" && page === "vault" ? "active" : ""
                  }
                  onClick={() => chooseFilter("recent")}
                >
                  <Clock3 size={18} />
                  Recently used
                </button>
                <p className="nav-label">Categories</p>
                {categories.map(({ type, label, icon: Icon }) => (
                  <button
                    key={type}
                    className={
                      filter === type && page === "vault" ? "active" : ""
                    }
                    onClick={() => chooseFilter(type)}
                  >
                    <Icon size={18} />
                    {label}
                    <span>{active.filter((i) => i.type === type).length}</span>
                  </button>
                ))}
                {folders.length > 0 && <p className="nav-label">Folders</p>}
                {folders.map((folder) => (
                  <button
                    key={folder}
                    className={filter === `folder:${folder}` ? "active" : ""}
                    onClick={() => chooseFilter(`folder:${folder}`)}
                  >
                    <Folder size={17} />
                    {folder}
                  </button>
                ))}
                {tags.length > 0 && <p className="nav-label">Tags</p>}
                {tags.map((tag) => (
                  <button
                    key={tag}
                    className={filter === `tag:${tag}` ? "active" : ""}
                    onClick={() => chooseFilter(`tag:${tag}`)}
                  >
                    <Tag size={17} />
                    {tag}
                  </button>
                ))}
                <div className="nav-divider" />
                <button
                  className={
                    filter === "archived" && page === "vault" ? "active" : ""
                  }
                  onClick={() => chooseFilter("archived")}
                >
                  <Archive size={18} />
                  Archive
                </button>
                <button
                  className={
                    filter === "trash" && page === "vault" ? "active" : ""
                  }
                  onClick={() => chooseFilter("trash")}
                >
                  <Trash2 size={18} />
                  Trash
                </button>
              </nav>
              <div className="sidebar-bottom">
                <button
                  onClick={() => navigate("authenticator")}
                  className={page === "authenticator" ? "active" : ""}
                >
                  <QrCode size={18} />
                  Authenticator
                </button>
                <button
                  onClick={() => navigate("generator")}
                  className={page === "generator" ? "active" : ""}
                >
                  <Sparkles size={18} />
                  Generator
                </button>
                <button
                  onClick={() => navigate("security")}
                  className={page === "security" ? "active" : ""}
                >
                  <ShieldCheck size={18} />
                  Security
                  <span>
                    {issues.filter((i) => i.severity !== "info").length || ""}
                  </span>
                </button>
                <button
                  onClick={() => navigate("settings")}
                  className={page === "settings" ? "active" : ""}
                >
                  <Settings2 size={18} />
                  Settings
                </button>
                <div className="local-status">
                  <span />
                  Everything stays on this device
                </div>
              </div>
            </aside>
          )}
          <div className="workspace">
            <header className="topbar">
              {compact ? (
                <button
                  type="button"
                  className="brand header-vault-switch"
                  aria-label="Switch vault"
                  title="Switch vault"
                  onClick={() => setSwitching(true)}
                >
                  <Shield />
                  <span className="header-brand-copy">
                    <strong>Aeglo</strong>
                    <small>{data.name}</small>
                  </span>
                  <ChevronDown size={15} />
                </button>
              ) : (
                <div className="breadcrumb">
                  {data.name}
                  <span>/</span>
                  <strong>
                    {page === "vault"
                      ? title
                      : page.charAt(0).toUpperCase() + page.slice(1)}
                  </strong>
                </div>
              )}
              <div className="header-actions">
                <button
                  className="icon-button"
                  aria-label="Search vault"
                  title="Search vault"
                  onClick={() => {
                    navigate("vault");
                    search.current?.focus();
                  }}
                >
                  <Search size={19} />
                </button>
                <button
                  className={
                    "icon-button" + (page === "authenticator" ? " active" : "")
                  }
                  aria-label="Authenticator"
                  title="Authenticator"
                  onClick={() =>
                    navigate(
                      page === "authenticator" ? "vault" : "authenticator",
                    )
                  }
                >
                  <QrCode size={18} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Lock vault"
                  title="Lock vault"
                  onClick={lock}
                >
                  <LockKeyhole size={18} />
                </button>
                {compact && (
                  <button
                    className="icon-button"
                    aria-label="Open full vault"
                    title="Open full vault"
                    onClick={() => {
                      void browser.tabs.create({
                        url: browser.runtime.getURL("/vault.html"),
                      });
                    }}
                  >
                    <ExternalLink size={17} />
                  </button>
                )}
                {compact && !isSidePanel && (
                  <button
                    className="icon-button"
                    aria-label="Open browser side panel"
                    title="Open browser side panel"
                    disabled={windowId === undefined}
                    onClick={() => {
                      if (windowId !== undefined)
                        void browser.sidePanel
                          .open({ windowId })
                          .catch(() =>
                            setError(
                              "Could not open the side panel. Try again from the browser toolbar.",
                            ),
                          );
                    }}
                  >
                    <PanelRightOpen size={17} />
                  </button>
                )}
                {!compact && (
                  <button
                    className="primary small"
                    onClick={() => setEditor(emptyItem())}
                  >
                    <Plus size={17} />
                    New item
                  </button>
                )}
              </div>
            </header>
            <div ref={contentPane} className="workspace-content">
              {error && (
                <div className="error-banner" role="alert">
                  {error}
                  <button
                    className="icon-button"
                    aria-label="Dismiss error"
                    onClick={() => setError("")}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {page === "vault" ? (
                <div
                  className={
                    "vault-layout " +
                    (detail ? "has-detail " : "") +
                    (compact && filter === "site" ? "site-results" : "") +
                    (filter === "developer" ? " developer-results" : "")
                  }
                >
                  <section className="vault-main">
                    <div className="vault-banner">
                      <div className="banner-copy">
                        <div className="status-label">
                          <span />
                          Vault unlocked
                        </div>
                        <h1>
                          {compact
                            ? "Your secrets, safe."
                            : "A little peace of mind."}
                        </h1>
                        <p>
                          Auto-lock after {data.preferences.autoLockMinutes} min
                          of inactivity
                        </p>
                        {!compact && (
                          <span className="banner-note">
                            <HardDrive size={14} />
                            Stored locally. Encrypted always.
                          </span>
                        )}
                      </div>
                      <div className="banner-art" aria-hidden="true">
                        <div className="orbit" />
                        <Shield />
                        <div className="dune dune-one" />
                        <div className="dune dune-two" />
                      </div>
                    </div>
                    {pending && (
                      <div className="capture-box">
                        <strong>Save this submitted login?</strong>
                        <p>
                          {pending.origin} · {pending.username || "No username"}
                        </p>
                        <p className="footnote">
                          Aeglo detected a submission, not whether sign-in
                          succeeded.
                        </p>
                        <input
                          aria-label="Captured login title"
                          value={captureTitle}
                          onChange={(e) => setCaptureTitle(e.target.value)}
                        />
                        {pending.matches.length > 0 && (
                          <AppSelect
                            aria-label="Save or update login"
                            value={captureUpdate}
                            onValueChange={(value) => setCaptureUpdate(value)}
                          >
                            <option value="">Save as new login</option>
                            {pending.matches.map((i) => (
                              <option key={i.id} value={i.id}>
                                Update {i.title}
                              </option>
                            ))}
                          </AppSelect>
                        )}
                        <div className="button-row">
                          <button
                            className="primary small"
                            onClick={() => {
                              void run(async () => {
                                await request({
                                  action: "save-capture",
                                  title: captureTitle,
                                  updateId: captureUpdate || undefined,
                                });
                                setPending(null);
                              });
                            }}
                          >
                            {captureUpdate ? "Update password" : "Save login"}
                          </button>
                          <button
                            className="text-button"
                            onClick={() => {
                              void run(async () => {
                                await request({ action: "dismiss-capture" });
                                setPending(null);
                              });
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            className="text-button"
                            onClick={() => {
                              void run(async () => {
                                await request({
                                  action: "dismiss-capture",
                                  ignore: true,
                                });
                                setPending(null);
                              });
                            }}
                          >
                            Never for this site
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="search-wrap">
                      <Search size={19} />
                      <input
                        ref={search}
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setListPage(0);
                        }}
                        placeholder="Search your vault…"
                        aria-label="Search vault"
                        title="Search vault"
                      />
                      {query ? (
                        <button
                          className="icon-button"
                          aria-label="Clear search"
                          onClick={() => {
                            setQuery("");
                            setListPage(0);
                          }}
                        >
                          <X size={16} />
                        </button>
                      ) : (
                        !compact && <kbd>⌘ K</kbd>
                      )}
                      <button
                        className={"icon-button " + (filtersOpen ? "gold" : "")}
                        aria-label="Filter and sort items"
                        onClick={() => setFiltersOpen(!filtersOpen)}
                      >
                        <SlidersHorizontal size={18} />
                      </button>
                    </div>
                    {filtersOpen && (
                      <div className="filter-panel">
                        <label>
                          View
                          <AppSelect
                            aria-label="View"
                            value={filter}
                            onValueChange={(value) =>
                              chooseFilter(value as Filter)
                            }
                          >
                            <option value="all">All items</option>
                            {compact && tab && (
                              <option value="site">This website</option>
                            )}
                            <option value="favorites">Favorites</option>
                            <option value="recent">Recently used</option>
                            {categories.map((c) => (
                              <option key={c.type} value={c.type}>
                                {c.label}
                              </option>
                            ))}
                            <option value="archived">Archive</option>
                            <option value="trash">Trash</option>
                            {folders.map((f) => (
                              <option key={"f" + f} value={"folder:" + f}>
                                Folder: {f}
                              </option>
                            ))}
                            {tags.map((t) => (
                              <option key={"t" + t} value={"tag:" + t}>
                                Tag: {t}
                              </option>
                            ))}
                          </AppSelect>
                        </label>
                        <label>
                          Sort
                          <AppSelect
                            aria-label="Sort"
                            value={data.preferences.sort}
                            onValueChange={(value) => {
                              void run(() =>
                                request({
                                  action: "preferences",
                                  preferences: {
                                    ...data.preferences,
                                    sort: value as
                                      "title" | "updated" | "created",
                                  },
                                }),
                              );
                            }}
                          >
                            <option value="updated">Last updated</option>
                            <option value="created">Date created</option>
                            <option value="title">Title A–Z</option>
                          </AppSelect>
                        </label>
                      </div>
                    )}
                    <div className="category-grid category-grid-with-custom">
                      {categories
                        .slice(0, 4)
                        .map(({ type, label, icon: Icon }) => (
                          <button
                            key={type}
                            className={
                              filter === type ? "category active" : "category"
                            }
                            onClick={() =>
                              chooseFilter(filter === type ? "all" : type)
                            }
                          >
                            <Icon size={compact ? 23 : 25} />
                            <span>{type === "note" ? "Notes" : label}</span>
                            <b>
                              {active.filter((i) => i.type === type).length}
                            </b>
                          </button>
                        ))}
                      <button
                        type="button"
                        className="category category-custom"
                        aria-label="Create custom item"
                        title="Create a custom item"
                        onClick={() => setEditor(emptyItem("custom"))}
                      >
                        <Plus size={compact ? 25 : 27} aria-hidden="true" />
                        <span>Custom</span>
                      </button>
                    </div>
                    {filter === "developer" && (
                      <DeveloperFilters
                        onCreate={() => setEditor(emptyItem("developer"))}
                        items={active}
                        project={developerProject}
                        environment={developerEnvironment}
                        onProject={setDeveloperProject}
                        onEnvironment={setDeveloperEnvironment}
                      />
                    )}
                    {compact && tab && (
                      <div className="current-site">
                        <span className="site-autofill-icon">
                          <Globe size={18} />
                        </span>
                        <span>
                          <small>Autofill on this website</small>
                          <strong title={tab.origin}>
                            {new URL(tab.origin).host}
                          </strong>
                        </span>
                        <button
                          className="text-button"
                          aria-label={
                            siteEnabled
                              ? "Website enabled"
                              : "Enable Aeglo on this site"
                          }
                          disabled={busy || siteEnabled}
                          onClick={() => {
                            void run(async () => {
                              const granted = await browser.permissions.request(
                                {
                                  origins: [tab.origin + "/*"],
                                },
                              );
                              if (!granted)
                                throw new Error(
                                  "Website access was not granted.",
                                );
                              await request({
                                action: "enable-site",
                                origin: tab.origin,
                              });
                              if (
                                siteContext.current ===
                                `${tab.id}:${tab.origin}`
                              )
                                setSiteEnabled(true);
                            });
                          }}
                        >
                          {siteEnabled ? "Enabled" : "Enable site"}
                        </button>
                        <div className="site-autosave-status">
                          <span>
                            Autosave {data.preferences.autosave ? "on" : "off"}
                          </span>
                          <button
                            type="button"
                            className="text-button"
                            aria-label="Manage autosave"
                            onClick={() => navigate("settings")}
                          >
                            Manage
                          </button>
                        </div>
                      </div>
                    )}
                    {compact && (
                      <div
                        className="vault-shortcuts"
                        role="group"
                        aria-label="Item shortcuts"
                      >
                        <button
                          type="button"
                          aria-label="All items"
                          aria-pressed={filter === "all"}
                          onClick={() => chooseFilter("all")}
                        >
                          All items
                        </button>
                        {tab && data.preferences.autofill && (
                          <button
                            type="button"
                            aria-label="This website"
                            aria-pressed={filter === "site"}
                            onClick={() => chooseFilter("site")}
                          >
                            <Globe size={14} />
                            This website
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Favorites"
                          aria-pressed={filter === "favorites"}
                          onClick={() => chooseFilter("favorites")}
                        >
                          <Star
                            size={14}
                            fill={
                              filter === "favorites" ? "currentColor" : "none"
                            }
                          />
                          Favorites
                          <span>
                            {active.filter((item) => item.favorite).length}
                          </span>
                        </button>
                      </div>
                    )}
                    {filter === "trash" && (
                      <p className="trash-retention-note">
                        Items in Trash are encrypted and automatically removed
                        after 30 days while the vault is unlocked, or at the
                        next unlock. Older backups may still contain deleted
                        items.
                      </p>
                    )}
                    <div className="list-heading">
                      <h2>
                        {query ? "Search results" : title}
                        <Badge variant="secondary" className="item-count">
                          {displayed.length}
                        </Badge>
                      </h2>
                      {compact ? (
                        <button
                          className="text-button"
                          onClick={() => {
                            void browser.tabs.create({
                              url: browser.runtime.getURL("/vault.html"),
                            });
                          }}
                        >
                          Full vault
                          <ArrowRight size={15} />
                        </button>
                      ) : (
                        <button
                          className="text-button"
                          onClick={() => {
                            setChecked(
                              checked.length === displayed.length
                                ? []
                                : displayed.map((i) => i.id),
                            );
                          }}
                        >
                          Select{" "}
                          {checked.length === displayed.length &&
                          displayed.length
                            ? "none"
                            : "all"}
                        </button>
                      )}
                    </div>
                    {checked.length > 0 && (
                      <div className="bulk-bar">
                        <span>{checked.length} selected</span>
                        <button
                          className="icon-button"
                          aria-label="Favorite selected"
                          onClick={() => bulk(checked, "favorite")}
                        >
                          <Star size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Archive selected"
                          onClick={() => bulk(checked, "archive")}
                        >
                          <Archive size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Restore selected"
                          onClick={() => bulk(checked, "restore")}
                        >
                          <Clock3 size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={
                            filter === "trash"
                              ? "Delete selected forever"
                              : "Trash selected"
                          }
                          onClick={() =>
                            bulk(
                              checked,
                              filter === "trash" ? "delete" : "trash",
                            )
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                        {state.vaults.length > 1 && (
                          <button
                            className="text-button"
                            onClick={() => setMove(true)}
                          >
                            Move
                          </button>
                        )}
                        <button
                          className="text-button"
                          onClick={() => setDataMode("export")}
                        >
                          Export
                        </button>
                      </div>
                    )}
                    <div className="item-list">
                      {displayed.length ? (
                        displayed
                          .slice(
                            pageOffset(listPage, displayed.length),
                            pageOffset(listPage, displayed.length) + PAGE_SIZE,
                          )
                          .map((item) => {
                            const Icon = categories.find(
                              (c) => c.type === item.type,
                            )!.icon;
                            const match =
                              tab &&
                              item.type === "login" &&
                              item.urls.some((u) =>
                                matchesOrigin(u, tab.origin),
                              );
                            return (
                              <div
                                key={item.id}
                                className={
                                  "item-row " +
                                  (selected === item.id ? "selected" : "")
                                }
                              >
                                {!compact && (
                                  <input
                                    className="row-check"
                                    type="checkbox"
                                    aria-label={"Select " + item.title}
                                    checked={checked.includes(item.id)}
                                    onChange={(e) =>
                                      setChecked(
                                        e.target.checked
                                          ? [...checked, item.id]
                                          : checked.filter(
                                              (id) => id !== item.id,
                                            ),
                                      )
                                    }
                                  />
                                )}
                                <button
                                  className="item-select"
                                  onClick={() => setSelected(item.id)}
                                >
                                  <span className="item-icon">
                                    <Icon size={21} />
                                  </span>
                                  <span className="item-info">
                                    <strong>{item.title}</strong>
                                    {item.type === "developer" && (
                                      <small>
                                        {developerKind(item).label} ·{" "}
                                        {developerValue(item, "Environment") ||
                                          "Unspecified"}
                                        {expiryStatus(item) && (
                                          <b className="expiry-badge">
                                            {expiryStatus(item)}
                                          </b>
                                        )}
                                      </small>
                                    )}
                                    {item.type !== "developer" && (
                                      <small>
                                        {
                                          categories.find(
                                            (category) =>
                                              category.type === item.type,
                                          )!.singular
                                        }
                                      </small>
                                    )}
                                  </span>
                                </button>
                                {item.type === "developer" && (
                                  <DeveloperQuickCopy
                                    key={item.id}
                                    item={item}
                                  />
                                )}
                                {item.favorite && (
                                  <Star
                                    className="gold row-star"
                                    fill="currentColor"
                                    size={13}
                                  />
                                )}{" "}
                                {compact &&
                                match &&
                                data.preferences.autofill &&
                                item.status === "active" ? (
                                  <FillButton
                                    disabled={busy}
                                    resetKey={`${item.id}:${tab.id}:${tab.origin}:${siteRevision}`}
                                    onFill={() => fillItem(item)}
                                  />
                                ) : null}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      className="icon-button more"
                                      aria-label={"Actions for " + item.title}
                                      disabled={busy}
                                    >
                                      <MoreHorizontal size={18} />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuGroup>
                                      <DropdownMenuItem
                                        onSelect={() => setEditor(item)}
                                      >
                                        <Pencil />
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        variant="destructive"
                                        onSelect={() =>
                                          bulk(
                                            [item.id],
                                            item.status === "trash"
                                              ? "delete"
                                              : "trash",
                                          )
                                        }
                                      >
                                        <Trash2 />
                                        {item.status === "trash"
                                          ? "Delete forever"
                                          : "Delete"}
                                      </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            );
                          })
                      ) : (
                        <div className="empty-state">
                          <div className="empty-symbol">
                            <LockKeyhole size={28} />
                          </div>
                          <h3>
                            {query
                              ? "No matching secrets"
                              : filter === "site"
                                ? "No matching login"
                                : filter === "favorites"
                                  ? "No favorites yet"
                                  : filter === "trash"
                                    ? "Your trash is empty"
                                    : filter === "all"
                                      ? "Your vault starts here"
                                      : "Nothing here yet"}
                          </h3>
                          <p>
                            {query
                              ? "Try a title, username, website, folder, or tag."
                              : filter === "site"
                                ? "No saved login matches this HTTPS website. Choose All items to browse your vault."
                                : filter === "favorites"
                                  ? "Open an item and select the star to keep it here."
                                  : filter === "all"
                                    ? "Add your first password, note, or secret. Aeglo keeps it encrypted, right here."
                                    : "Items in this view will appear here."}
                          </p>
                          {!query && (
                            <button
                              className="primary"
                              onClick={() =>
                                setEditor(
                                  emptyItem(
                                    categories.some((c) => c.type === filter)
                                      ? (filter as ItemType)
                                      : "login",
                                  ),
                                )
                              }
                            >
                              <Plus size={17} />
                              Add an item
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <Pagination
                      page={listPage}
                      count={displayed.length}
                      onPage={setListPage}
                    />
                    {active.length > 0 && (
                      <div className="backup-reminder">
                        <ShieldCheck size={18} />
                        <p>
                          Keep a safe copy of your vault.
                          <small>Local data needs a backup you control.</small>
                        </p>
                        <button
                          className="text-button"
                          onClick={() => setDataMode("backup")}
                        >
                          Back up
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                    {!compact && (
                      <footer className="vault-footer">
                        <LockKeyhole size={12} />
                        Privacy is golden.
                        <span>{active.length} encrypted items</span>
                      </footer>
                    )}
                  </section>
                  {detail ? (
                    <div className="detail-panel">
                      <VerifyDeveloperGate key={detail.id} item={detail}>
                        <ItemDetail
                          key={detail.id}
                          item={detail}
                          onRestored={refresh}
                          siteOrigin={tab?.origin}
                          fillContext={siteRevision}
                          fillBusy={busy}
                          dateFormat={data.preferences.dateFormat}
                          onBack={() => setSelected(null)}
                          onEdit={() => setEditor(detail)}
                          onAction={(op) => bulk([detail.id], op)}
                          onFill={
                            compact && tab && data.preferences.autofill
                              ? async (kind) => {
                                  if (kind === "personal") setShare(detail);
                                  else await fillItem(detail, kind);
                                }
                              : undefined
                          }
                        />
                      </VerifyDeveloperGate>
                    </div>
                  ) : (
                    !compact && (
                      <div className="detail-placeholder">
                        <Shield />
                        <h3>A place for everything private.</h3>
                        <p>
                          Select an item to see the details.
                          <br />
                          Your secrets stay on your device.
                        </p>
                        <span>
                          <LockKeyhole size={13} />
                          Only you hold the key.
                        </span>
                      </div>
                    )
                  )}
                </div>
              ) : page === "authenticator" ? (
                <Authenticator
                  items={data.items}
                  siteOrigin={tab?.origin}
                  onSaveItems={async (newItems) => {
                    for (const item of newItems) {
                      await request({ action: "save", item });
                    }
                    await refresh();
                  }}
                  onDeleteTotp={async (item) => {
                    if (item.type === "authenticator") {
                      await request({
                        action: "bulk",
                        ids: [item.id],
                        operation: "trash",
                      });
                    } else {
                      await request({
                        action: "save",
                        item: { ...item, totp: "" },
                      });
                    }
                    await refresh();
                  }}
                  onOpenItem={(id) => {
                    navigate("vault");
                    setSelected(id);
                  }}
                />
              ) : page === "generator" ? (
                <Generator
                  onUse={(password) => setEditor(emptyItem("login", password))}
                  siteOrigin={tab?.origin}
                  fillContext={siteRevision}
                  onFill={
                    compact && tab && data.preferences.autofill
                      ? (password) =>
                          request({
                            action: "fill-generated",
                            password,
                            tabId: tab.id,
                            origin: tab.origin,
                          })
                      : undefined
                  }
                />
              ) : page === "settings" ? (
                <Settings
                  state={state}
                  refresh={refresh}
                  onData={setDataMode}
                  onCreate={() => setCreateVault(true)}
                  onLock={lock}
                />
              ) : (
                <section className="tool-page security-page">
                  <div className="page-heading">
                    <div>
                      <h1>Security overview</h1>
                      <p>A little attention goes a long way.</p>
                    </div>
                    <span className="tool-heading-icon">
                      <ShieldCheck size={24} />
                    </span>
                  </div>
                  <SecurityTools
                    dateFormat={data.preferences.dateFormat}
                    activity={data.activity ?? []}
                    refresh={refresh}
                  />
                  <div className="security-summary">
                    <ShieldCheck size={36} />
                    <div className="security-overview-copy">
                      <span className="security-eyebrow">On-device review</span>
                      <strong>
                        {active.length
                          ? new Set(
                              issues
                                .filter((i) => i.severity !== "info")
                                .map((i) => i.id),
                            ).size
                          : "—"}
                      </strong>
                      <p>
                        {active.length
                          ? "items to review"
                          : "Add items to run a checkup"}
                      </p>
                    </div>
                  </div>
                  <div className="security-metrics">
                    {(
                      [
                        { severity: "high", label: "High priority" },
                        { severity: "medium", label: "Needs attention" },
                        { severity: "info", label: "Suggestions" },
                      ] as const
                    ).map(({ severity, label }) => (
                      <div
                        className="security-metric"
                        data-severity={severity}
                        key={severity}
                      >
                        <strong>
                          {
                            issues.filter(
                              (issue) => issue.severity === severity,
                            ).length
                          }
                        </strong>
                        <span>{label}</span>
                        <small>findings</small>
                      </div>
                    ))}
                  </div>
                  <div className="security-list-heading">
                    <h2>Review your items</h2>
                    <Badge variant="secondary">{issues.length} findings</Badge>
                  </div>
                  <details className="security-method">
                    <summary>What we check</summary>
                    <p className="footnote">
                      Checks cover weak, reused and missing passwords,
                      duplicates, HTTP sites, and expiration dates. No breach
                      database is queried. This is not a security certification.
                    </p>
                  </details>
                  {issues.length ? (
                    issues
                      .slice(
                        pageOffset(issuePage, issues.length),
                        pageOffset(issuePage, issues.length) + PAGE_SIZE,
                      )
                      .map((issue, index) => (
                        <button
                          className="issue"
                          data-severity={issue.severity}
                          key={index}
                          onClick={() => {
                            navigate("vault");
                            setSelected(issue.id);
                          }}
                        >
                          <AlertTriangle
                            size={18}
                            className={
                              issue.severity === "info" ? "muted" : "gold"
                            }
                          />
                          <span>
                            <span className="issue-title">
                              <strong>{issue.title}</strong>
                              <span className="issue-severity">
                                {issue.severity === "high"
                                  ? "High"
                                  : issue.severity === "medium"
                                    ? "Review"
                                    : "Tip"}
                              </span>
                            </span>
                            <small>
                              {data.items.find((i) => i.id === issue.id)?.title}
                            </small>
                            <p>{issue.detail}</p>
                          </span>
                          <ArrowRight size={16} />
                        </button>
                      ))
                  ) : (
                    <div className="info-box">
                      <Check size={20} />
                      <p>
                        {active.length
                          ? "No issues found by these local checks. Keep using unique passwords and maintain backups."
                          : "Your checkup will use the items you add to this vault."}
                      </p>
                    </div>
                  )}
                  <Pagination
                    page={issuePage}
                    count={issues.length}
                    onPage={setIssuePage}
                    label="issues"
                  />
                </section>
              )}
            </div>
            {
              <nav className="bottom-nav" aria-label="Main navigation">
                <svg
                  className="footer-wave"
                  viewBox="0 0 400 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M0 42 C45 25 112 25 145 38 C166 48 180 76 200 76 C220 76 234 48 255 38 C288 25 355 25 400 42 L400 100 L0 100 Z" />
                </svg>
                <button
                  className={page === "vault" ? "active" : ""}
                  aria-current={page === "vault" ? "page" : undefined}
                  onClick={() => navigate("vault")}
                >
                  <Home size={21} />
                  <span>Vault</span>
                </button>
                <button
                  className={page === "generator" ? "active" : ""}
                  aria-current={page === "generator" ? "page" : undefined}
                  onClick={() => navigate("generator")}
                >
                  <Sparkles size={21} />
                  <span>Generator</span>
                </button>
                <button
                  className="add-button"
                  aria-label="Add new item"
                  onClick={() => setEditor(emptyItem())}
                >
                  <Plus size={28} />
                </button>
                <button
                  className={page === "security" ? "active" : ""}
                  aria-current={page === "security" ? "page" : undefined}
                  onClick={() => navigate("security")}
                >
                  <ShieldCheck size={21} />
                  <span>Security</span>
                </button>
                <button
                  className={page === "settings" ? "active" : ""}
                  aria-current={page === "settings" ? "page" : undefined}
                  onClick={() => navigate("settings")}
                >
                  <Settings2 size={21} />
                  <span>Settings</span>
                </button>
              </nav>
            }
          </div>
        </>
      )}
      {editor && data && (
        <VerifyDeveloperGate
          key={editor.id}
          item={editor}
          onClose={() => setEditor(null)}
          required={data.items.some((item) => item.id === editor.id)}
        >
          <ItemEditor
            item={editor}
            folders={folders}
            templates={data.templates ?? []}
            onClose={() => setEditor(null)}
            onSave={async (item) => {
              await request({ action: "save", item });
              await refresh();
              setSelected(item.id);
            }}
          />
        </VerifyDeveloperGate>
      )}
      {dataMode && (
        <DataManager
          mode={dataMode}
          unlocked={!!data}
          ids={checked.length ? checked : undefined}
          onClose={() => setDataMode(null)}
          onDone={refresh}
        />
      )}
      {confirmDelete && (
        <Modal
          title="Delete items permanently?"
          onClose={() => setConfirmDelete(null)}
        >
          <p>
            These {confirmDelete.length} items will be removed from this vault.
            Keep an encrypted backup if you may need them again.
          </p>
          <label>
            Confirm master password
            <input
              type="password"
              autoComplete="current-password"
              maxLength={1024}
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
            />
          </label>
          <div className="button-row">
            <button
              className="secondary"
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </button>
            <button
              className="destructive"
              disabled={busy}
              onClick={() => {
                void run(async () => {
                  await request({
                    action: "bulk",
                    ids: confirmDelete,
                    operation: "delete",
                    password: deletePassword,
                  });
                  setConfirmDelete(null);
                  setSelected(null);
                  setChecked([]);
                });
              }}
            >
              Delete forever
            </button>
          </div>
        </Modal>
      )}
      {move && (
        <Modal
          title="Move items to another vault"
          onClose={() => setMove(false)}
        >
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await request({
                  action: "move",
                  ids: checked,
                  targetId: target,
                  password: targetPassword,
                });
                setMove(false);
                setTargetPassword("");
                setChecked([]);
              });
            }}
          >
            <label>
              Destination
              <AppSelect
                aria-label="Destination"
                required
                value={target}
                onValueChange={(value) => setTarget(value)}
              >
                <option value="">Select vault</option>
                {state.vaults
                  .filter((v) => v.id !== state.activeId)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id.slice(0, 8)}
                    </option>
                  ))}
              </AppSelect>
            </label>
            <label>
              Destination master password
              <input
                required
                type="password"
                value={targetPassword}
                onChange={(e) => setTargetPassword(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy}>
              Move selected items
            </button>
          </form>
        </Modal>
      )}
      {share && tab && (
        <Modal title="Share with this website?" onClose={() => setShare(null)}>
          <p>
            You are about to fill <strong>{share.title}</strong> on{" "}
            <strong>{tab.origin}</strong>. Only continue if you trust this
            website.
          </p>
          <div className="button-row">
            <button className="secondary" onClick={() => setShare(null)}>
              Close
            </button>
            <FillButton
              label="Confirm autofill"
              className="primary"
              disabled={busy}
              resetKey={`${share.id}:${tab.id}:${tab.origin}:${siteRevision}`}
              onFill={() => fillItem(share, "personal", true)}
            />
          </div>
        </Modal>
      )}
      {switching && (
        <Modal title="Your vaults" onClose={() => setSwitching(false)}>
          <p className="muted">
            Each vault has a separate encryption key. Switching requires
            unlocking again.
          </p>
          {state.vaults.map((v, index) => (
            <button
              className="settings-link"
              key={v.id}
              onClick={() => {
                setSwitching(false);
                setUnlockId(v.id);
                lock();
              }}
            >
              <LockKeyhole size={17} />
              {v.id === state.activeId ? data?.name : `Vault ${index + 1}`}
              <small>{v.id.slice(0, 8)}</small>
              {v.id === state.activeId && <Check size={16} />}
            </button>
          ))}
          <button
            className="primary wide"
            onClick={() => {
              setSwitching(false);
              setCreateVault(true);
            }}
          >
            <Plus size={17} />
            Create another vault
          </button>
        </Modal>
      )}
    </main>
  );
}

function VerifyDeveloperGate({
  item,
  children,
  required = true,
  onClose,
}: {
  item: Item;
  children: React.ReactNode;
  required?: boolean;
  onClose?: () => void;
}) {
  return item.type === "developer" && required ? (
    <VerifyDeveloper id={item.id} onClose={onClose}>
      {children}
    </VerifyDeveloper>
  ) : (
    children
  );
}
