import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bike,
  Check,
  CheckCircle2,
  CircleDot,
  LockKeyhole,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserRound,
} from "lucide-react";

const ROLES = [
  {
    id: "customer",
    name: "Customer",
    icon: ShoppingCart,
    policy: "using (user_id = auth.uid())",
    timelineStep: 0,
    activeNodes: ["cart"],
    activeEdges: ["cart-shop-a", "cart-shop-b", "cart-shop-c"],
    permissions: {
      browseProducts: true,
      placeOrder: true,
      manageOwnProducts: false,
      deliverOrders: false,
      manageVendors: false,
    },
    feed: [
      "Order #1042 placed by customer",
      "Cart contains items from 3 shops",
      "Checkout confirmed · payment secured",
      "Order #1042 split into 3 shop orders",
      "Customer notified with order updates",
    ],
  },
  {
    id: "shop-admin",
    name: "Shop Admin",
    icon: Store,
    policy: "using (shop_id = auth.uid())",
    timelineStep: 1,
    activeNodes: ["shop-b"],
    activeEdges: [],
    permissions: {
      browseProducts: true,
      placeOrder: false,
      manageOwnProducts: true,
      deliverOrders: false,
      manageVendors: false,
    },
    feed: [
      "Shop B accepted order #1042-B",
      "Shop B updated product inventory",
      "Shop B order is being prepared",
      "Shop B marked order ready for pickup",
      "Other shop data remains restricted",
    ],
  },
  {
    id: "rider",
    name: "Rider",
    icon: Bike,
    policy: "using (rider_id = auth.uid())",
    timelineStep: 2,
    activeNodes: ["shop-b", "rider", "customer"],
    activeEdges: ["shop-b-rider", "rider-customer"],
    permissions: {
      browseProducts: false,
      placeOrder: false,
      manageOwnProducts: false,
      deliverOrders: true,
      manageVendors: false,
    },
    feed: [
      "Rider assigned to order #1042-B",
      "Rider picked up the shop order",
      "Delivery route shared with customer",
      "Rider is approaching customer address",
      "Order #1042-B delivered successfully",
    ],
  },
  {
    id: "super-admin",
    name: "Admin",
    icon: ShieldCheck,
    policy: "using (has_role(auth.uid(), 'super_admin'))",
    timelineStep: 3,
    activeNodes: ["cart", "shop-a", "shop-b", "shop-c", "admin", "rider", "customer"],
    activeEdges: [
      "cart-shop-a",
      "cart-shop-b",
      "cart-shop-c",
      "shop-a-rider",
      "shop-b-rider",
      "shop-c-rider",
      "rider-customer",
      "admin-shop-a",
      "admin-shop-b",
      "admin-shop-c",
    ],
    permissions: {
      browseProducts: true,
      placeOrder: false,
      manageOwnProducts: false,
      deliverOrders: false,
      manageVendors: true,
    },
    feed: [
      "Marketplace overview refreshed",
      "3 vendor orders are being monitored",
      "All shops are visible to admins",
      "Vendor payout batch is ready for review",
      "RLS policy audit completed successfully",
    ],
  },
];

const PERMISSIONS = [
  { id: "browseProducts", label: "Browse products" },
  { id: "placeOrder", label: "Place order" },
  { id: "manageOwnProducts", label: "Manage own products" },
  { id: "deliverOrders", label: "Deliver orders" },
  { id: "manageVendors", label: "Manage vendors" },
];

const ORDER_STEPS = [
  "Placed",
  "Split per shop",
  "Picked up by rider",
  "Delivered",
];

const GRAPH_NODES = {
  cart: {
    id: "cart",
    label: "Customer Cart",
    detail: "One customer checkout starts the marketplace order.",
    x: 72,
    y: 180,
    width: 116,
    height: 68,
    icon: ShoppingCart,
  },
  shopA: {
    id: "shop-a",
    label: "Shop A",
    detail: "Shop A receives its own part of the checkout.",
    x: 230,
    y: 76,
    width: 112,
    height: 64,
    icon: Store,
  },
  shopB: {
    id: "shop-b",
    label: "Shop B",
    detail: "Shop B manages only its products and orders.",
    x: 230,
    y: 180,
    width: 112,
    height: 64,
    icon: Store,
  },
  shopC: {
    id: "shop-c",
    label: "Shop C",
    detail: "Shop C receives its own part of the checkout.",
    x: 230,
    y: 284,
    width: 112,
    height: 64,
    icon: Store,
  },
  admin: {
    id: "admin",
    label: "Admin",
    detail: "Marketplace administrators oversee every vendor.",
    x: 410,
    y: 62,
    width: 104,
    height: 60,
    icon: ShieldCheck,
  },
  rider: {
    id: "rider",
    label: "Rider",
    detail: "A rider picks up and delivers the shop order.",
    x: 410,
    y: 180,
    width: 104,
    height: 64,
    icon: Bike,
  },
  customer: {
    id: "customer",
    label: "Customer",
    detail: "The rider completes delivery to the customer.",
    x: 540,
    y: 180,
    width: 112,
    height: 68,
    icon: UserRound,
  },
};

const GRAPH_EDGES = [
  { id: "cart-shop-a", from: "cart", to: "shopA" },
  { id: "cart-shop-b", from: "cart", to: "shopB" },
  { id: "cart-shop-c", from: "cart", to: "shopC" },
  { id: "shop-a-rider", from: "shopA", to: "rider" },
  { id: "shop-b-rider", from: "shopB", to: "rider" },
  { id: "shop-c-rider", from: "shopC", to: "rider" },
  { id: "rider-customer", from: "rider", to: "customer" },
  { id: "admin-shop-a", from: "admin", to: "shopA", admin: true },
  { id: "admin-shop-b", from: "admin", to: "shopB", admin: true },
  { id: "admin-shop-c", from: "admin", to: "shopC", admin: true },
];

const SPRING = { type: "spring", stiffness: 300, damping: 30 };

function getEdgePath(edge) {
  const from = GRAPH_NODES[edge.from];
  const to = GRAPH_NODES[edge.to];
  const direction = to.x >= from.x ? 1 : -1;
  const startX = from.x + direction * from.width / 2;
  const endX = to.x - direction * to.width / 2;
  const controlDistance = Math.max(22, Math.abs(endX - startX) * 0.42);

  return `M ${startX} ${from.y} C ${startX + direction * controlDistance} ${from.y}, ${endX - direction * controlDistance} ${to.y}, ${endX} ${to.y}`;
}

function OrderTimeline({ activeStep, reducedMotion }) {
  const progress = (activeStep / (ORDER_STEPS.length - 1)) * 100;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-(--text-secondary)">
          Order status timeline
        </h4>
        <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">
          {String(activeStep + 1).padStart(2, "0")} / 04
        </span>
      </div>
      <div className="relative pl-5">
        <div
          aria-hidden="true"
          className="absolute bottom-2 left-[5px] top-2 w-px"
          style={{ backgroundColor: "var(--glass-border)" }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute left-[5px] top-2 w-px origin-top"
          animate={{ height: `${progress}%` }}
          transition={reducedMotion ? { duration: 0 } : SPRING}
          style={{ backgroundColor: "var(--theme-primary)" }}
        />
        <motion.span
          aria-hidden="true"
          className="absolute left-[1px] top-2 z-10 h-[9px] w-[9px] rounded-full border-2"
          animate={{ top: `calc(8px + (100% - 16px) * ${activeStep / (ORDER_STEPS.length - 1)})` }}
          transition={reducedMotion ? { duration: 0 } : SPRING}
          style={{
            borderColor: "var(--theme-primary-light)",
            backgroundColor: "var(--theme-bg-darkest)",
            boxShadow: "0 0 10px color-mix(in srgb, var(--theme-primary) 60%, transparent)",
          }}
        />
        <ol className="flex flex-col gap-2">
          {ORDER_STEPS.map((step, index) => {
            const completed = index < activeStep;
            const active = index === activeStep;
            return (
              <li
                key={step}
                className="flex min-h-[18px] items-center gap-2 font-mono text-[9px]"
                style={{
                  color: active ? "var(--theme-primary-light)" : completed ? "var(--text-secondary)" : "var(--text-muted)",
                }}
              >
                {completed ? (
                  <CheckCircle2 size={12} className="shrink-0" aria-hidden="true" />
                ) : (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: active ? "var(--theme-primary)" : "var(--glass-border)" }}
                    aria-hidden="true"
                  />
                )}
                {step}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function FlowDiagram({ role, reducedMotion }) {
  const [tooltip, setTooltip] = useState(null);
  const activeNodes = new Set(role.activeNodes);
  const riderMode = role.id === "rider";
  const adminMode = role.id === "super-admin";
  const customerEdges = role.id === "customer"
    ? new Set(["cart-shop-a", "cart-shop-b", "cart-shop-c"])
    : new Set(role.activeEdges);

  return (
    <div className="relative h-full min-h-0 w-full">
      <svg
        viewBox="0 0 600 360"
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`${role.name} marketplace order graph`}
        className="absolute inset-0 block h-full w-full overflow-visible"
      >
        {GRAPH_EDGES.map((edge) => {
          const path = getEdgePath(edge);
          const active = customerEdges.has(edge.id);
          const dashed = edge.admin && !adminMode;
          const isDotRoute = active && !adminMode && (!edge.admin);

          return (
            <g key={edge.id}>
              <motion.path
                d={path}
                fill="none"
                stroke={active ? "var(--theme-primary)" : "var(--glass-border)"}
                strokeWidth={edge.admin ? (active ? "1.5" : "1") : "2"}
                strokeDasharray={dashed ? "5 6" : undefined}
                strokeLinecap="round"
                initial={{ pathLength: reducedMotion ? 1 : 0, opacity: 0 }}
                animate={{
                  pathLength: 1,
                  opacity: active ? 0.9 : edge.admin ? 0.34 : 0.2,
                }}
                transition={reducedMotion ? { duration: 0 } : SPRING}
                style={{
                  filter: active
                    ? "drop-shadow(0 0 5px color-mix(in srgb, var(--theme-primary) 55%, transparent))"
                    : "none",
                }}
              />
              {isDotRoute && !reducedMotion && (
                <circle r="4" fill="var(--theme-primary-light)">
                  <animateMotion
                    dur={role.id === "customer" ? "2.6s" : "2.1s"}
                    repeatCount="indefinite"
                    path={path}
                  />
                </circle>
              )}
            </g>
          );
        })}

        {Object.values(GRAPH_NODES).map((node) => {
          const Icon = node.icon;
          const active = activeNodes.has(node.id);
          const locked = role.id === "shop-admin" && (node.id === "shop-a" || node.id === "shop-c");
          const focused = tooltip?.id === node.id;
          const x = node.x - node.width / 2;
          const y = node.y - node.height / 2;

          return (
            <motion.g
              key={node.id}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: active ? 1 : locked ? 0.34 : 0.58, scale: active ? 1 : 0.98 }}
              transition={reducedMotion ? { duration: 0 } : SPRING}
              tabIndex="0"
              role="img"
              aria-label={`${node.label}: ${node.detail}`}
              onMouseEnter={() => setTooltip(node)}
              onMouseLeave={() => setTooltip(null)}
              onFocus={() => setTooltip(node)}
              onBlur={() => setTooltip(null)}
              className="outline-none"
            >
              <title>{node.detail}</title>
              <motion.rect
                x={x}
                y={y}
                width={node.width}
                height={node.height}
                rx="14"
                fill="var(--theme-bg-darkest)"
                stroke={active || focused ? "var(--theme-primary)" : "var(--glass-border)"}
                strokeWidth={active || focused ? "2" : "1"}
                animate={{
                  filter: active
                    ? [
                        "drop-shadow(0 0 4px color-mix(in srgb, var(--theme-primary) 28%, transparent))",
                        "drop-shadow(0 0 11px color-mix(in srgb, var(--theme-primary) 48%, transparent))",
                      ]
                    : "drop-shadow(0 0 0 transparent)",
                }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : active
                      ? { duration: 1.8, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }
                      : { duration: 0.2 }
                }
              />
              <foreignObject x={x + 8} y={y + 4} width={node.width - 16} height={node.height - 8}>
                <div className="flex h-full items-center justify-center gap-2 overflow-hidden font-mono text-[11px] font-semibold text-(--text-primary)">
                  <Icon
                    size={16}
                    className="shrink-0"
                    style={{ color: active ? "var(--theme-primary-light)" : "var(--text-muted)" }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{node.label}</span>
                  {locked && <LockKeyhole size={13} className="shrink-0 text-(--text-muted)" aria-hidden="true" />}
                </div>
              </foreignObject>
            </motion.g>
          );
        })}

        {riderMode && [
          { label: "Assigned", x: 230 },
          { label: "Picked up", x: 410 },
          { label: "Delivered", x: 540 },
        ].map((status) => (
          <g key={status.label}>
            <rect
              x={status.x - 42}
              y="230"
              width="84"
              height="24"
              rx="12"
              fill="var(--theme-bg-darkest)"
              stroke="color-mix(in srgb, var(--theme-primary) 45%, var(--glass-border))"
            />
            <text
              x={status.x}
              y="246"
              textAnchor="middle"
              fill="var(--theme-primary-light)"
              fontFamily="var(--font-mono)"
              fontSize="10"
            >
              {status.label}
            </text>
          </g>
        ))}
      </svg>

      <AnimatePresence>
        {tooltip && (
          <motion.div
            key={tooltip.id}
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            role="status"
            className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border px-2 py-1 font-mono text-[9px] text-(--text-secondary)"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}
          >
            {tooltip.detail}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function MarketplaceCard() {
  const [activeRoleId, setActiveRoleId] = useState(ROLES[0].id);
  const [hasClickedRole, setHasClickedRole] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [feedIndex, setFeedIndex] = useState(0);
  const [typedPolicy, setTypedPolicy] = useState("");
  const roleButtons = useRef([]);
  const reducedMotion = useReducedMotion() ?? false;
  const activeRole = ROLES.find((role) => role.id === activeRoleId) ?? ROLES[0];
  const paused = hovered || focused || hasClickedRole || reducedMotion;

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setTimeout(() => {
      setActiveRoleId((current) => {
        const index = ROLES.findIndex((role) => role.id === current);
        return ROLES[(index + 1) % ROLES.length].id;
      });
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [activeRoleId, paused]);

  useEffect(() => {
    setFeedIndex(0);
    if (reducedMotion) return undefined;
    const timer = window.setInterval(() => setFeedIndex((index) => index + 1), 2500);
    return () => window.clearInterval(timer);
  }, [activeRoleId, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      setTypedPolicy(activeRole.policy);
      return undefined;
    }

    setTypedPolicy("");
    let character = 0;
    const timer = window.setInterval(() => {
      character += 1;
      setTypedPolicy(activeRole.policy.slice(0, character));
      if (character >= activeRole.policy.length) window.clearInterval(timer);
    }, 18);
    return () => window.clearInterval(timer);
  }, [activeRole.policy, reducedMotion]);

  const selectRole = (roleId) => {
    setHasClickedRole(true);
    setActiveRoleId(roleId);
  };

  const handleRoleKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % ROLES.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + ROLES.length) % ROLES.length;
    } else {
      return;
    }

    event.preventDefault();
    const nextRole = ROLES[nextIndex];
    setActiveRoleId(nextRole.id);
    roleButtons.current[nextIndex]?.focus();
  };

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  const feedRows = Array.from({ length: 3 }, (_, index) => (
    activeRole.feed[(feedIndex + index) % activeRole.feed.length]
  ));

  return (
    <article
      className="relative grid min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:h-full lg:min-h-0 lg:grid-cols-[2fr_3fr] lg:gap-6 lg:p-4"
      style={{
        borderColor: "color-mix(in srgb, var(--theme-primary) 22%, var(--glass-border))",
        background: "linear-gradient(145deg, color-mix(in srgb, var(--theme-bg-darker) 92%, var(--theme-primary) 8%), var(--theme-bg-darkest))",
        boxShadow: "inset 0 1px 0 color-mix(in srgb, var(--theme-primary) 12%, transparent)",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={handleBlur}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 14%, transparent) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          maskImage: "linear-gradient(120deg, var(--text-white), transparent 60%)",
        }}
      />

      <section className="relative z-10 flex min-w-0 flex-col justify-start gap-6 py-1 lg:h-full lg:gap-4 lg:py-2">
        <div>
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-(--theme-primary-light) sm:text-[10px]">
            <span className="h-1.5 w-1.5 rounded-full bg-(--theme-primary)" aria-hidden="true" />
            Next.js commerce build
          </p>
          <h3 className="font-display mt-3 text-2xl font-bold leading-tight tracking-tight text-(--text-white) sm:text-3xl">
            BabulShops
          </h3>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-(--text-secondary) sm:text-sm">
            One customer checkout becomes coordinated shop orders, with separate vendor, rider and admin workflows.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Technology stack">
            {["Next.js", "React", "Supabase", "PostgreSQL", "RLS", "Supabase Auth", "Role-based access"].map((item) => (
              <span
                key={item}
                className="rounded-full border px-2 py-1 font-mono text-[8px] leading-none text-(--text-secondary) sm:text-[9px]"
                style={{
                  borderColor: "color-mix(in srgb, var(--theme-primary) 25%, var(--glass-border))",
                  backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)",
                }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2" aria-label="Marketplace facts">
            {[
              { value: "4", label: "Roles" },
              { value: "RLS", label: "Enforced" },
              { value: "1 -> N", label: "Checkout" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border px-2 py-2.5"
                style={{
                  borderColor: "var(--glass-border)",
                  backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)",
                }}
              >
                <strong className="block font-display text-sm font-bold text-(--text-primary) sm:text-base">
                  {stat.value}
                </strong>
                <span className="mt-0.5 block font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
          <OrderTimeline activeStep={activeRole.timelineStep} reducedMotion={reducedMotion} />
        </div>

      </section>

      <section
        className="relative z-10 mt-5 flex min-w-0 flex-col rounded-xl border p-3 sm:p-4 lg:mt-0 lg:h-full lg:min-h-0 lg:p-3"
        style={{
          borderColor: "var(--glass-border)",
          backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 82%, transparent)",
          boxShadow: "inset 0 0 28px color-mix(in srgb, var(--theme-primary) 5%, transparent)",
        }}
        aria-label="Live Flow"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-(--text-secondary) sm:text-[10px]">
            One order, four roles
          </span>
          <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">Live flow</span>
        </div>

        <div
          className="hide-scrollbar relative z-20 -mx-1 flex shrink-0 snap-x gap-1 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="Select marketplace role"
        >
          {ROLES.map((role, index) => {
            const Icon = role.icon;
            const selected = role.id === activeRole.id;
            return (
              <button
                key={role.id}
                ref={(element) => { roleButtons.current[index] = element; }}
                type="button"
                aria-pressed={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectRole(role.id)}
                onKeyDown={(event) => handleRoleKeyDown(event, index)}
                className="relative flex min-h-9 shrink-0 snap-start items-center gap-1.5 rounded-md px-2 font-mono text-[9px] font-semibold text-(--text-tertiary) transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) sm:px-2.5 sm:text-[10px]"
              >
                {selected && (
                  <motion.span
                    layoutId="marketplace-role-pill"
                    className="absolute inset-0 rounded-md"
                    animate={
                      reducedMotion
                        ? { backgroundPosition: "0% 50%" }
                        : { backgroundPosition: ["0% 50%", "100% 50%"] }
                    }
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 2.8, repeat: Infinity, ease: "linear" }
                    }
                    style={{
                      border: "1px solid transparent",
                      backgroundImage: "linear-gradient(var(--theme-bg-darkest), var(--theme-bg-darkest)), linear-gradient(110deg, var(--theme-primary), var(--theme-secondary), var(--theme-primary))",
                      backgroundOrigin: "border-box",
                      backgroundClip: "padding-box, border-box",
                      backgroundSize: "100% 100%, 220% 100%",
                      boxShadow: "0 0 12px color-mix(in srgb, var(--theme-primary) 20%, transparent)",
                    }}
                  />
                )}
                <Icon
                  size={13}
                  className="relative z-10 shrink-0"
                  style={{ color: selected ? "var(--theme-primary-light)" : "var(--text-muted)" }}
                  aria-hidden="true"
                />
                <span className={`relative z-10 whitespace-nowrap ${selected ? "text-(--text-primary)" : ""}`}>
                  {role.name}
                </span>
              </button>
            );
          })}
        </div>
        <div
          className="relative z-20 mb-1 h-px shrink-0 overflow-hidden rounded-full"
          style={{ backgroundColor: "var(--glass-border)" }}
          aria-hidden="true"
        >
          {!paused && (
            <motion.span
              key={activeRole.id}
              className="block h-full origin-left"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 4, ease: "linear" }}
              style={{ backgroundColor: "var(--theme-primary)" }}
            />
          )}
        </div>

        <div
          className="relative isolate flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-lg border lg:min-h-[200px]"
          style={{
            borderColor: "var(--glass-border)",
            backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 65%, transparent)",
            backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 12%, transparent) 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        >
          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-1/2 left-0 z-0 w-1/3"
              animate={{ x: ["-120%", "420%"] }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              style={{
                background: "linear-gradient(110deg, transparent, color-mix(in srgb, var(--theme-primary) 8%, transparent), transparent)",
              }}
            />
          )}
          <div className="relative z-10 min-h-0 flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeRole.id}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.22 }}
                className="absolute inset-0"
              >
                <FlowDiagram role={activeRole} reducedMotion={reducedMotion} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="relative z-10 flex min-h-8 items-center justify-center border-t px-3 font-mono text-[9px] text-(--text-secondary)"
            style={{ borderColor: "var(--glass-border)" }}
          >
            {{
              customer: "One cart -> 3 shop orders",
              "shop-admin": "Sees only its own orders and products",
              rider: "Shop → Rider → Customer",
              "super-admin": "Oversight across all vendors",
            }[activeRole.id]}
          </div>
        </div>

        <div className="mt-1">
          <div className="mb-1.5 flex items-center justify-between">
            <h4 className="font-mono text-[8px] font-semibold uppercase tracking-[0.15em] text-(--text-muted)">
              Live order feed
            </h4>
            <span className="inline-flex items-center gap-1 font-mono text-[8px] text-(--theme-primary-light)">
              <CircleDot size={9} aria-hidden="true" /> Updating
            </span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.ol
              key={`${activeRole.id}-${feedIndex}`}
              initial={reducedMotion ? false : { opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
              className="grid gap-1"
            >
              {feedRows.map((entry, index) => (
                <li key={`${feedIndex}-${entry}`} className="flex min-w-0 items-center gap-2 font-mono text-[8px] text-(--text-secondary) sm:text-[9px]">
                  <span
                    className="h-1 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: index === 0 ? "var(--theme-primary)" : "var(--text-muted)" }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{entry}</span>
                </li>
              ))}
            </motion.ol>
          </AnimatePresence>
        </div>

        <div
          className="mt-1 rounded-lg border px-2.5 py-2"
          style={{
            borderColor: "var(--glass-border)",
            backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 70%, transparent)",
          }}
        >
          <div className="mb-1 font-mono text-[8px] uppercase tracking-[0.14em] text-(--text-muted)">
            Active RLS policy
          </div>
          <pre className="m-0 overflow-hidden whitespace-pre-wrap break-words font-mono text-[9px] leading-relaxed text-(--theme-primary-light)" aria-live="polite">
            <code>{typedPolicy}<span className="animate-blink text-(--theme-primary-light)" aria-hidden="true">▍</span></code>
          </pre>
        </div>

        <div         className="mt-1 flex flex-wrap gap-1" aria-label={`${activeRole.name} permissions`}>
          {PERMISSIONS.map((permission, index) => {
            const allowed = activeRole.permissions[permission.id];
            const PermissionIcon = allowed ? Check : LockKeyhole;
            return (
              <motion.span
                key={`${activeRole.id}-${permission.id}`}
                initial={reducedMotion ? false : { opacity: 0, y: 3 }}
                animate={{ opacity: allowed ? 1 : 0.52, y: 0 }}
                transition={reducedMotion ? { duration: 0 } : { ...SPRING, delay: index * 0.02 }}
                className="inline-flex items-center gap-1 rounded-full border px-1.5 py-1 font-mono text-[8px] leading-none"
                style={{
                  borderColor: allowed ? "color-mix(in srgb, var(--theme-primary) 35%, var(--glass-border))" : "var(--glass-border)",
                  color: allowed ? "var(--theme-primary-light)" : "var(--text-muted)",
                  backgroundColor: allowed ? "color-mix(in srgb, var(--theme-primary) 7%, transparent)" : "transparent",
                }}
                aria-label={`${permission.label}: ${allowed ? "allowed" : "not allowed"}`}
              >
                <PermissionIcon size={9} aria-hidden="true" />
                {permission.label}
              </motion.span>
            );
          })}
        </div>

        <div
          className="mt-1 flex min-h-6 items-center gap-1.5 border-t pt-2 font-mono text-[8px] text-(--text-muted) sm:text-[9px]"
          style={{ borderColor: "var(--glass-border)" }}
          aria-live="polite"
        >
          <ShieldCheck size={12} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Row Level Security: enforced at database level</span>
          <span className="shrink-0 text-(--theme-primary-light)">RLS ACTIVE</span>
        </div>
      </section>
    </article>
  );
}
