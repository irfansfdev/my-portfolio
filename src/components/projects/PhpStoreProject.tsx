import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Database,
  Laptop,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  ShoppingBag,
  Table2,
  Trash2,
  X,
} from "lucide-react";

const PHP_STORE_CONFIG = {
  categories: ["All", "Bags", "Accessories", "Home", "Stationery"],
  freeShippingThreshold: 100,
  shippingFee: 8,
  initialView: "catalog",
  sql: {
    catalog: "SELECT * FROM products WHERE stock > 0;",
    filter: "SELECT * FROM products WHERE category = '%CATEGORY%' AND stock > 0;",
    add: "UPDATE products SET stock = stock - 1 WHERE id = %ID%;",
    cart: "SELECT p.*, oi.quantity FROM cart_items oi JOIN products p ON p.id = oi.product_id;",
    checkout: "INSERT INTO orders (...) VALUES (...);",
  },
  products: [
    { id: 1, name: "Canvas Utility Tote", category: "Bags", price: 24, stock: 12, icon: "bag" },
    { id: 2, name: "Field Watch", category: "Accessories", price: 48, stock: 7, icon: "watch" },
    { id: 3, name: "Ceramic Coffee Set", category: "Home", price: 32, stock: 18, icon: "cup" },
    { id: 4, name: "Travel Notebook", category: "Stationery", price: 12, stock: 31, icon: "notebook" },
    { id: 5, name: "Weekender Bag", category: "Bags", price: 64, stock: 4, icon: "bag" },
    { id: 6, name: "Desk Accessory Tray", category: "Accessories", price: 29, stock: 9, icon: "tray" },
    { id: 7, name: "Stoneware Vase", category: "Home", price: 38, stock: 0, icon: "vase" },
    { id: 8, name: "Grid Journal Set", category: "Stationery", price: 18, stock: 6, icon: "notebook" },
  ],
};

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;

type View = "catalog" | "cart" | "checkout";
type Product = (typeof PHP_STORE_CONFIG.products)[number];
type ProductIcon = "bag" | "watch" | "cup" | "notebook" | "tray" | "vase";

function formatCurrency(value: number) {
  return `$${value.toFixed(0)}`;
}

function CountUp({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(display, value, {
      duration: 0.32,
      ease: "easeOut",
      onUpdate: setDisplay,
    });
    return () => controls.stop();
  }, [value, reducedMotion]);
  return <>{formatCurrency(display)}</>;
}

function CountUpNumber({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(display, value, {
      duration: 0.32,
      ease: "easeOut",
      onUpdate: setDisplay,
    });
    return () => controls.stop();
  }, [value, reducedMotion]);
  return <>{Math.round(display)}</>;
}

function ProductIcon({ type, size = 18 }: { type: ProductIcon; size?: number }) {
  if (type === "bag") return <ShoppingBag size={size} />;
  if (type === "watch") return <ShoppingCart size={size} />;
  if (type === "cup") return <Package size={size} />;
  if (type === "notebook") return <Table2 size={size} />;
  if (type === "tray") return <Database size={size} />;
  return <Laptop size={size} />;
}

export default function PhpStoreProject() {
  const reducedMotion = useReducedMotion() ?? false;
  const [view, setView] = useState<View>("catalog");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortByStock, setSortByStock] = useState(false);
  const [stock, setStock] = useState<Record<number, number>>(
    Object.fromEntries(PHP_STORE_CONFIG.products.map((product) => [product.id, product.stock]))
  );
  const [cart, setCart] = useState<Record<number, number>>({});
  const [hoodOpen, setHoodOpen] = useState(false);
  const [hoodTab, setHoodTab] = useState<"sql" | "tables">("sql");
  const [sqlText, setSqlText] = useState(PHP_STORE_CONFIG.sql.catalog);
  const [activeFlow, setActiveFlow] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [badgeBounce, setBadgeBounce] = useState(0);
  const typingTimer = useRef<number | null>(null);
  const autoTimer = useRef<number | null>(null);

  const markInteracted = () => setInteracted(true);

  const updateSql = (text: string) => {
    setActiveFlow((current) => (current + 1) % 4);
    setSqlText("");
    if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setSqlText(text), reducedMotion ? 0 : 60);
  };

  useEffect(() => {
    if (interacted) return;
    autoTimer.current = window.setTimeout(() => {
      if (interacted) return;
      setCategory("Bags");
      setStock((current) => ({ ...current, 1: Math.max(0, current[1] - 1) }));
      setCart((current) => ({ ...current, 1: (current[1] || 0) + 1 }));
      setBadgeBounce((value) => value + 1);
      updateSql(PHP_STORE_CONFIG.sql.filter.replace("%CATEGORY%", "Bags"));
    }, 6000);
    return () => {
      if (autoTimer.current !== null) window.clearTimeout(autoTimer.current);
    };
  }, [interacted]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && view === "cart") setView("catalog");
      if (event.key === "Escape" && hoodOpen) setHoodOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view, hoodOpen]);

  useEffect(() => () => {
    if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
  }, []);

  const visibleProducts = useMemo(() => {
    let items = PHP_STORE_CONFIG.products.filter((product) =>
      (category === "All" || product.category === category)
      && product.name.toLowerCase().includes(search.toLowerCase())
    );
    if (sortByStock) items = [...items].sort((a, b) => stock[b.id] - stock[a.id]);
    else items = [...items].sort((a, b) => a.price - b.price);
    return items;
  }, [category, search, sortByStock, stock]);

  const cartItems = PHP_STORE_CONFIG.products.filter((product) => (cart[product.id] || 0) > 0);
  const itemCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const subtotal = cartItems.reduce((total, product) => total + product.price * cart[product.id], 0);
  const shipping = subtotal >= PHP_STORE_CONFIG.freeShippingThreshold ? 0 : PHP_STORE_CONFIG.shippingFee;
  const total = subtotal + shipping;
  const address = view === "catalog" ? "catalog.php" : view === "cart" ? "cart.php" : "checkout.php";

  const selectCategory = (nextCategory: string) => {
    markInteracted();
    setCategory(nextCategory);
    updateSql(nextCategory === "All"
      ? PHP_STORE_CONFIG.sql.catalog
      : PHP_STORE_CONFIG.sql.filter.replace("%CATEGORY%", nextCategory));
  };

  const addToCart = (product: Product) => {
    markInteracted();
    if (stock[product.id] <= 0) return;
    setStock((current) => ({ ...current, [product.id]: current[product.id] - 1 }));
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
    setBadgeBounce((value) => value + 1);
    updateSql(PHP_STORE_CONFIG.sql.add.replace("%ID%", String(product.id)));
  };

  const changeQuantity = (product: Product, delta: number) => {
    markInteracted();
    if (delta > 0) {
      if (stock[product.id] <= 0) return;
      setStock((current) => ({ ...current, [product.id]: current[product.id] - 1 }));
      setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
      updateSql(PHP_STORE_CONFIG.sql.add.replace("%ID%", String(product.id)));
      return;
    }
    setCart((current) => {
      const quantity = current[product.id] || 0;
      if (quantity <= 1) {
        const next = { ...current };
        delete next[product.id];
        setStock((stockCurrent) => ({ ...stockCurrent, [product.id]: stockCurrent[product.id] + 1 }));
        return next;
      }
      setStock((stockCurrent) => ({ ...stockCurrent, [product.id]: stockCurrent[product.id] + 1 }));
      return { ...current, [product.id]: quantity - 1 };
    });
  };

  const removeItem = (product: Product) => {
    markInteracted();
    setStock((current) => ({ ...current, [product.id]: current[product.id] + (cart[product.id] || 0) }));
    setCart((current) => {
      const next = { ...current };
      delete next[product.id];
      return next;
    });
  };

  const checkout = () => {
    markInteracted();
    setView("checkout");
    updateSql(PHP_STORE_CONFIG.sql.checkout);
  };

  const backToStore = () => {
    markInteracted();
    setCart({});
    setStock(Object.fromEntries(PHP_STORE_CONFIG.products.map((product) => [product.id, product.stock])));
    setView("catalog");
    setSqlText(PHP_STORE_CONFIG.sql.catalog);
  };

  const stockLabel = (product: Product) => {
    const remaining = stock[product.id];
    if (remaining === 0) return "Sold out";
    if (remaining < 5) return "Low stock";
    return `${remaining} left`;
  };

  return (
    <>
    <style>{`
      .php-product-scroll {
        scrollbar-width: thin;
        scrollbar-color: color-mix(in srgb, var(--theme-primary) 55%, var(--glass-border)) transparent;
        scroll-padding: 8px;
      }
      .php-product-scroll::-webkit-scrollbar { width: 5px; }
      .php-product-scroll::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
      .php-product-scroll::-webkit-scrollbar-track { background: transparent; }
      .php-product-scroll::-webkit-scrollbar-thumb {
        border-radius: 999px;
        background: color-mix(in srgb, var(--theme-primary) 55%, var(--glass-border));
      }
    `}</style>
    <div className="relative grid h-auto min-h-0 grid-cols-1 gap-4 overflow-hidden rounded-xl border border-(--glass-border) p-3 sm:p-4 xl:h-full xl:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] xl:gap-5 xl:p-5"
      style={{
        backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 92%, var(--theme-primary) 8%)",
        boxShadow: "inset 0 0 32px color-mix(in srgb, var(--theme-primary) 7%, transparent)",
      }}
    >
      <aside
        className="relative z-10 flex h-auto min-h-0 min-w-0 flex-col gap-3 [@media(max-height:699px)]:gap-2 xl:h-full"
        style={{
          containerType: "inline-size",
          backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 12%, transparent) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      >
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-(--theme-primary-light)">PHP + SQL STORE BUILD</p>
          <h3
            className="font-display mt-1 max-w-full leading-[1.05] font-bold text-(--text-white)"
            style={{ fontSize: "clamp(1.5rem, 9cqi, 2.75rem)", overflowWrap: "anywhere" }}
          >
            <span className="block whitespace-nowrap">CartNest</span>
          </h3>
          <p className="mt-2 max-w-full text-[9px] leading-[1.32] text-(--text-secondary) [@media(max-height:699px)]:mt-1 [@media(max-height:699px)]:text-[8px] xl:text-[10px]">
            A database-driven store built on PHP logic and SQL persistence: product browsing, categories, stock visibility and a working cart.
          </p>
        </div>

        <div className="flex flex-col gap-3 [@media(max-height:699px)]:gap-2 xl:min-h-0 xl:flex-1 xl:justify-between">
          <p className="flex shrink-0 items-center gap-2 font-mono text-[8px] leading-relaxed text-(--theme-primary-light)">
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-(--theme-primary-light)" />
            <span>Try it: <span className="[@media(max-height:699px)]:hidden">filter the catalog, add products, open the cart.</span></span>
          </p>

        <div className="hidden shrink-0 rounded-xl border px-2 py-2 xl:block" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 22%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 82%, transparent)" }}>
          <p className="mb-1.5 font-mono text-[7px] uppercase tracking-[0.14em] text-(--text-muted)">Request flow</p>
          <div className="flex flex-col">
            {[
              { label: "Browser", Icon: Laptop },
              { label: "PHP page", Icon: Package },
              { label: "SQL query", Icon: Database },
              { label: "Rendered product list", Icon: Table2 },
            ].map(({ label, Icon }, index) => (
              <div key={label} className="relative flex h-8 min-w-0 items-center gap-2">
                {index < 3 && (
                  <span className="absolute left-[13px] top-[32px] h-[calc(100%-16px)] w-px" style={{ backgroundColor: "var(--glass-border)" }} />
                )}
                <span
                  className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition-colors"
                  style={{
                    color: activeFlow === index ? "var(--theme-bg-darkest)" : "var(--theme-primary-light)",
                    backgroundColor: activeFlow === index ? "var(--theme-primary)" : "color-mix(in srgb, var(--theme-primary) 9%, transparent)",
                    borderColor: activeFlow === index ? "var(--theme-primary)" : "var(--glass-border)",
                    boxShadow: activeFlow === index ? "0 0 12px color-mix(in srgb, var(--theme-primary) 35%, transparent)" : undefined,
                  }}
                >
                  <Icon size={11} />
                </span>
                <span className={`min-w-0 truncate font-mono text-[7px] ${activeFlow === index ? "text-(--theme-primary-light)" : "text-(--text-muted)"}`}>{label}</span>
              </div>
            ))}
          </div>
        </div>

          <div className="grid shrink-0 grid-cols-3 gap-1.5 [@media(max-height:699px)]:hidden" aria-label="Live store stats">
            {[
              { label: "Products", value: PHP_STORE_CONFIG.products.length, display: String(PHP_STORE_CONFIG.products.length) },
              { label: "In stock", value: Object.values(stock).reduce((total, remaining) => total + remaining, 0), display: String(Object.values(stock).reduce((total, remaining) => total + remaining, 0)) },
              { label: "Cart", value: itemCount, display: `${itemCount} · ${formatCurrency(subtotal)}` },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0 border-t px-1.5 pt-1.5"
                style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 30%, var(--glass-border))" }}>
                <p className="truncate font-mono text-[7px] uppercase tracking-[0.08em] text-(--text-muted)">{stat.label}</p>
                <p className="mt-0.5 truncate font-mono text-[9px] font-semibold text-(--theme-primary-light)">
                  {stat.label === "In stock" ? <CountUpNumber value={stat.value} reducedMotion={reducedMotion} /> : stat.display}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto shrink-0">
          <div className="flex max-h-10 flex-wrap gap-1 [@media(max-height:699px)]:gap-x-1 [@media(max-height:699px)]:gap-y-0.5">
            {["PHP", "SQL", "Product listing", "Cart flow", "Database-driven"].map((chip) => (
              <span key={chip} className="rounded-full border px-1.5 py-0.5 font-mono text-[7px] leading-none text-(--text-secondary)"
                style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 24%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 7%, transparent)" }}>
                {chip}
              </span>
            ))}
          </div>
          <div className="mt-1 flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[7px] leading-tight text-(--text-secondary)"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 78%, transparent)" }}>
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-(--theme-primary-light)" />
            Preview only: demo data, no live database connection in this portfolio build.
          </div>
        </div>
      </aside>

      <section className="relative flex h-[430px] min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-(--glass-border) bg-(--theme-bg-darkest) sm:h-[480px] xl:h-full"
        aria-label="CartNest store demo">
        <header className="flex h-11 shrink-0 items-center gap-2 border-b px-2.5 sm:px-3"
          style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 88%, transparent)" }}>
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-(--theme-secondary)" />
            <span className="h-2 w-2 rounded-full bg-(--theme-primary)" />
            <span className="h-2 w-2 rounded-full bg-(--theme-primary-light)" />
          </div>
          <div className="min-w-0 flex-1 truncate rounded-md border px-2 py-1 font-mono text-[8px] text-(--text-muted)"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}>
            {address}
          </div>
          <motion.button
            type="button"
            data-cursor-action="open"
            onClick={() => { markInteracted(); setHoodOpen(true); setHoodTab("sql"); }}
            className="grid h-8 shrink-0 place-items-center rounded-md border px-2 font-mono text-[8px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 8%, transparent)" }}
            aria-label="Open SQL sheet"
          >
            SQL
          </motion.button>
          <motion.button
            key={badgeBounce}
            type="button"
            onClick={() => { markInteracted(); setView("cart"); updateSql(PHP_STORE_CONFIG.sql.cart); }}
            animate={reducedMotion ? { scale: 1 } : { scale: [1, 1.18, 1] }}
            transition={SPRING}
            className="relative grid h-8 w-8 shrink-0 place-items-center rounded-md border text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 8%, transparent)" }}
            aria-label={`Open cart, ${itemCount} items`}
          >
            <ShoppingCart size={14} />
            {itemCount > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[8px] text-(--theme-bg-darkest)"
              style={{ backgroundColor: "var(--theme-primary)" }}>{itemCount}</span>}
          </motion.button>
        </header>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <AnimatePresence mode="wait" initial={false}>
            {view === "catalog" && (
              <motion.div key="catalog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }} className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 border-b p-2" style={{ borderColor: "var(--glass-border)" }}>
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-(--text-muted)" />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onFocus={() => markInteracted()}
                        placeholder="Search products"
                        className="h-8 w-full rounded-md border bg-transparent pl-7 pr-2 font-mono text-[8px] text-(--text-primary) placeholder:text-(--text-muted) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                        style={{ borderColor: "var(--glass-border)" }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => { markInteracted(); setSortByStock((value) => !value); updateSql(PHP_STORE_CONFIG.sql.catalog); }}
                      className="h-8 shrink-0 rounded-md border px-2 font-mono text-[8px] text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                      style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}
                    >
                      {sortByStock ? "Stock" : "Price: low"}
                    </button>
                  </div>
                  <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                    {PHP_STORE_CONFIG.categories.map((item) => (
                      <button key={item} type="button" onClick={() => selectCategory(item)}
                        aria-pressed={category === item}
                        className="shrink-0 rounded-full border px-2.5 py-1 font-mono text-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light)"
                        style={{
                          borderColor: category === item ? "var(--theme-primary)" : "var(--glass-border)",
                          backgroundColor: category === item ? "var(--theme-primary)" : "transparent",
                          color: category === item ? "var(--theme-bg-darkest)" : "var(--text-secondary)",
                        }}>
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative min-h-0 flex-1">
                  <div className="php-product-scroll h-full min-h-0 overflow-y-auto p-2 pb-10 [@media(max-height:699px)]:p-1 [@media(max-height:699px)]:pb-8">
                    {visibleProducts.length === 0 ? (
                      <div className="grid h-full min-h-32 place-items-center rounded-lg border border-dashed font-mono text-[9px] text-(--text-muted)"
                        style={{ borderColor: "var(--glass-border)" }}>No products found</div>
                    ) : (
                      <motion.div layout className="grid grid-cols-2 gap-1.5 [@media(max-height:699px)]:gap-1 md:grid-cols-3">
                        <AnimatePresence initial={false}>
                          {visibleProducts.map((product) => {
                            const remaining = stock[product.id];
                            const soldOut = remaining === 0;
                            const lowStock = remaining > 0 && remaining < 5;
                            return (
                              <motion.article layout key={product.id}
                                initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                                transition={SPRING}
                                className="min-w-0 rounded-lg border p-1.5 [@media(max-height:699px)]:p-1"
                                style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 82%, transparent)" }}>
                                <div className="flex h-11 items-end justify-between rounded-md px-1.5 pb-1.5 [@media(max-height:699px)]:h-8"
                                  style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 11%, var(--theme-bg-darker))", color: "var(--theme-primary-light)" }}>
                                  <ProductIcon type={product.icon as ProductIcon} size={17} />
                                  <span className="font-mono text-[7px] text-(--text-muted)">{product.category}</span>
                                </div>
                                <p className="mt-2 truncate text-[9px] font-semibold text-(--text-primary)">{product.name}</p>
                                <div className="mt-1 flex items-end justify-between gap-1">
                                  <div className="min-w-0">
                                    <p className="font-mono text-[10px] font-semibold text-(--theme-primary-light)">{formatCurrency(product.price)}</p>
                                    <p className={`mt-1 font-mono text-[7px] ${lowStock || soldOut ? "text-(--theme-secondary)" : "text-(--text-muted)"}`}>{stockLabel(product)}</p>
                                  </div>
                                  <motion.button type="button" onClick={() => addToCart(product)} disabled={soldOut}
                                    whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md border text-(--theme-primary-light) disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                                    style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 30%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 8%, transparent)" }}
                                    aria-label={`Add ${product.name} to cart`}><Plus size={12} /></motion.button>
                                </div>
                                <div className="mt-1 h-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--glass-border)" }}>
                                  <motion.div animate={{ width: `${Math.max(0, (remaining / product.stock) * 100)}%` }} transition={SPRING}
                                    className="h-full rounded-full" style={{ backgroundColor: lowStock || soldOut ? "var(--theme-secondary)" : "var(--theme-primary)" }} />
                                </div>
                              </motion.article>
                            );
                          })}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </div>
                  {hoodOpen && (
                    <div className="absolute inset-x-2 bottom-2 z-30 max-h-[45%] overflow-hidden rounded-lg border"
                      style={{ borderColor: "var(--theme-primary)", backgroundColor: "var(--theme-bg-darker)", boxShadow: "0 -12px 28px color-mix(in srgb, var(--theme-bg-darkest) 80%, transparent)" }}
                      role="dialog"
                      aria-label="Under the hood"
                    >
                      <div className="flex h-8 shrink-0 items-center gap-1 border-b px-2"
                        style={{ borderColor: "var(--glass-border)" }}>
                        {(["sql", "tables"] as const).map((tab) => (
                          <button key={tab} type="button" onClick={() => setHoodTab(tab)}
                            className="rounded-md border px-2 py-1 font-mono text-[7px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                            style={{
                              borderColor: hoodTab === tab ? "var(--theme-primary)" : "var(--glass-border)",
                              color: hoodTab === tab ? "var(--theme-primary-light)" : "var(--text-muted)",
                              backgroundColor: hoodTab === tab ? "color-mix(in srgb, var(--theme-primary) 8%, transparent)" : "transparent",
                            }}>{tab === "sql" ? "SQL" : "Tables"}</button>
                        ))}
                        <span className="ml-auto hidden font-mono text-[7px] text-(--text-muted) sm:inline">Illustrative queries</span>
                        <button type="button" onClick={() => setHoodOpen(false)} aria-label="Close SQL sheet"
                          className="grid h-6 w-6 shrink-0 place-items-center rounded-md border text-(--text-muted) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                          style={{ borderColor: "var(--glass-border)" }}><X size={11} /></button>
                      </div>
                      <div className="h-[calc(100%-32px)] overflow-hidden p-2">
                        {hoodTab === "sql" ? (
                          <pre className="php-product-scroll h-full overflow-auto whitespace-pre-wrap rounded-md border p-2 font-mono text-[7px] leading-relaxed text-(--theme-primary-light)"
                            style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}>{sqlText}</pre>
                        ) : (
                          <div className="relative grid h-full grid-cols-4 gap-1">
                            {["products", "categories", "orders", "order_items"].map((table) => (
                              <div key={table} className="relative grid place-items-center rounded-md border text-center font-mono text-[6px] text-(--text-secondary)"
                                style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}>{table}</div>
                            ))}
                            <span className="absolute left-[12.5%] right-[12.5%] top-1/2 h-px" style={{ backgroundColor: "var(--glass-border)" }} />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4"
                    style={{ background: "linear-gradient(to bottom, transparent, var(--theme-bg-darkest))" }}
                    aria-hidden="true" />
                </div>
              </motion.div>
            )}

            {view === "cart" && (
              <motion.div key="cart" initial={{ x: reducedMotion ? 0 : 24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: reducedMotion ? 0 : 24, opacity: 0 }}
                transition={SPRING} className="relative z-20 flex h-full min-h-0 flex-1 flex-col bg-(--theme-bg-darkest)">
                <div className="flex h-10 shrink-0 items-center border-b px-3" style={{ borderColor: "var(--glass-border)" }}>
                  <button type="button" onClick={() => setView("catalog")} className="flex items-center gap-1 font-mono text-[8px] text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)">
                    <ArrowLeft size={12} /> Back
                  </button>
                  <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">cart.php / {itemCount} items</span>
                  <button type="button" onClick={() => setView("catalog")} aria-label="Close cart"
                    className="ml-2 grid h-7 w-7 place-items-center rounded-md border text-(--text-muted) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                    style={{ borderColor: "var(--glass-border)" }}><X size={12} /></button>
                </div>
                {cartItems.length === 0 ? (
                  <div className="grid flex-1 place-items-center p-5 text-center">
                    <div>
                      <ShoppingBag size={24} className="mx-auto text-(--theme-primary-light)" />
                      <p className="mt-2 font-mono text-[10px] text-(--text-primary)">Your cart is empty</p>
                      <button type="button" onClick={() => setView("catalog")} className="mt-3 rounded-md border px-3 py-2 font-mono text-[8px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                        style={{ borderColor: "var(--glass-border)" }}>Back to catalog</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="php-product-scroll hide-scrollbar min-h-0 flex-1 overflow-y-auto p-2 [@media(max-height:699px)]:p-1">
                      {cartItems.map((product) => (
                        <div key={product.id} className="mb-2 grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2"
                          style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 78%, transparent)" }}>
                          <span className="grid h-7 w-7 place-items-center rounded-md text-(--theme-primary-light)"
                            style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 11%, transparent)" }}><ProductIcon type={product.icon as ProductIcon} size={13} /></span>
                          <div className="min-w-0">
                            <p className="truncate text-[8px] font-semibold text-(--text-primary)">{product.name}</p>
                            <div className="mt-1 flex items-center gap-1">
                              <button type="button" onClick={() => changeQuantity(product, -1)} aria-label={`Decrease ${product.name}`}
                                className="grid h-6 w-6 place-items-center rounded border text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                                style={{ borderColor: "var(--glass-border)" }}><Minus size={9} /></button>
                              <span className="min-w-5 text-center font-mono text-[8px] text-(--text-primary)">{cart[product.id]}</span>
                              <button type="button" onClick={() => changeQuantity(product, 1)} disabled={stock[product.id] <= 0}
                                aria-label={`Increase ${product.name}`}
                                className="grid h-6 w-6 place-items-center rounded border text-(--text-secondary) disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                                style={{ borderColor: "var(--glass-border)" }}><Plus size={9} /></button>
                            </div>
                          </div>
                          <div className="flex items-end gap-2">
                            <span className="font-mono text-[9px] font-semibold text-(--theme-primary-light)">{formatCurrency(product.price * cart[product.id])}</span>
                            <button type="button" onClick={() => removeItem(product)} aria-label={`Remove ${product.name}`}
                              className="text-(--text-muted) hover:text-(--theme-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"><Trash2 size={12} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="shrink-0 border-t p-2 [@media(max-height:699px)]:p-1.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}>
                      <div className="space-y-1 font-mono text-[8px] text-(--text-secondary)">
                        <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                        <div className="flex justify-between"><span>Shipping</span><span>{shipping === 0 ? "Free" : formatCurrency(shipping)}</span></div>
                      </div>
                      <div className="mt-2 h-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--glass-border)" }}>
                        <motion.div animate={{ width: `${Math.min(100, (subtotal / PHP_STORE_CONFIG.freeShippingThreshold) * 100)}%` }} transition={SPRING}
                          className="h-full rounded-full" style={{ backgroundColor: "var(--theme-primary)" }} />
                      </div>
                      <p className="mt-1 font-mono text-[7px] text-(--text-muted)">
                        {subtotal >= PHP_STORE_CONFIG.freeShippingThreshold ? "Free shipping unlocked" : `${formatCurrency(PHP_STORE_CONFIG.freeShippingThreshold - subtotal)} to free shipping`}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] text-(--text-primary)">Total <span className="ml-2 font-display text-lg font-bold text-(--theme-primary-light)"><CountUp value={total} reducedMotion={reducedMotion} /></span></span>
                        <button type="button" onClick={checkout}
                          className="inline-flex h-9 items-center gap-2 rounded-md px-3 font-mono text-[8px] font-semibold text-(--theme-bg-darkest) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
                          style={{ backgroundColor: "var(--theme-primary)" }}>Checkout <ArrowRight size={11} /></button>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {view === "checkout" && (
              <motion.div key="checkout" initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING}
                className="absolute inset-0 z-20 grid place-items-center bg-(--theme-bg-darkest) p-5 text-center">
                <div>
                  <motion.div initial={reducedMotion ? false : { scale: 0 }} animate={{ scale: 1 }} transition={SPRING}
                    className="mx-auto grid h-14 w-14 place-items-center rounded-full border"
                    style={{ borderColor: "var(--theme-primary)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 12%, transparent)", color: "var(--theme-primary-light)", boxShadow: "0 0 24px color-mix(in srgb, var(--theme-primary) 20%, transparent)" }}>
                    <Check size={24} />
                  </motion.div>
                  <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.16em] text-(--text-muted)">Order confirmed</p>
                  <h4 className="mt-1 font-display text-xl font-bold text-(--text-primary)">ORD-{String(2401 + itemCount).padStart(6, "0")}</h4>
                  <button type="button" onClick={backToStore}
                    className="mt-4 rounded-md border px-3 py-2 font-mono text-[8px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                    style={{ borderColor: "var(--glass-border)" }}>Back to store</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </section>
    </div>
    </>
  );
}
