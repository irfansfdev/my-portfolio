import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  Clapperboard,
  Film,
  LockKeyhole,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type KeyboardEvent as ReactKeyboardEvent } from "react";

const CINEBOOK_CONFIG = {
  content: {
    tag: "LARAVEL BOOKING BUILD",
    title: "CineBook",
    description:
      "A movie ticket booking platform built with Laravel, where customers book seats, staff run the cinema counter, and admins manage movies, showtimes and revenue.",
    hint: "Try it: switch roles and book a seat as a customer, then see it appear for staff and admin.",
    chips: ["Laravel", "PHP", "MySQL", "Blade", "Role-based access"],
    note: "Preview only: demo data, no real payments or bookings.",
    roles: ["Customer", "Staff", "Admin"] as const,
    steps: ["Movie", "Showtime", "Seats", "Ticket"] as const,
    permissions: [
      { label: "Browse movies", roles: ["Customer"] },
      { label: "Book seats", roles: ["Customer"] },
      { label: "View own tickets", roles: ["Customer"] },
      { label: "Validate tickets", roles: ["Staff"] },
      { label: "Walk-in booking", roles: ["Staff"] },
      { label: "View today's shows", roles: ["Staff"] },
      { label: "Manage movies and showtimes", roles: ["Admin"] },
      { label: "View revenue", roles: ["Admin"] },
      { label: "Manage staff", roles: ["Admin"] },
    ],
    lockedExamples: {
      Customer: ["Validate tickets", "Manage movies and showtimes"],
      Staff: ["Book seats", "Manage movies and showtimes"],
      Admin: ["Book seats", "Validate tickets"],
    },
    movies: [
      { id: "orbit", title: "Orbit of Glass", genre: "Sci-Fi", duration: "1h 52m", rating: "PG-13", tone: "primary" },
      { id: "blue-hour", title: "The Blue Hour", genre: "Drama", duration: "1h 44m", rating: "PG", tone: "secondary" },
      { id: "last-signal", title: "Last Signal", genre: "Action", duration: "2h 06m", rating: "PG-13", tone: "mixed" },
      { id: "maple-street", title: "Maple Street", genre: "Comedy", duration: "1h 38m", rating: "PG", tone: "soft" },
      { id: "quiet-engine", title: "The Quiet Engine", genre: "Sci-Fi", duration: "2h 01m", rating: "PG-13", tone: "deep" },
      { id: "north-window", title: "North Window", genre: "Drama", duration: "1h 49m", rating: "PG", tone: "warm" },
    ],
    genres: ["All", "Action", "Drama", "Comedy", "Sci-Fi"],
    showtimes: [
      { id: "standard-1", hall: "Standard", time: "12:30 PM", price: 8, availability: "Available" },
      { id: "standard-2", hall: "Standard", time: "03:45 PM", price: 8, availability: "Almost full" },
      { id: "standard-3", hall: "Standard", time: "07:15 PM", price: 8, availability: "Available" },
      { id: "premium-1", hall: "Premium", time: "02:00 PM", price: 13, availability: "Available" },
      { id: "premium-2", hall: "Premium", time: "06:00 PM", price: 13, availability: "Sold out" },
      { id: "premium-3", hall: "Premium", time: "09:10 PM", price: 13, availability: "Available" },
    ],
    premiumRows: 2,
    maxSeats: 6,
    baseBookingId: 4301,
    address: {
      Customer: ["/book", "/showtimes", "/seats", "/ticket"],
      Staff: ["/staff/desk"],
      Admin: ["/admin/dashboard"],
    },
    routeLines: [
      { role: "Customer", text: "Route::post('/bookings')" },
      { role: "Customer", text: "Route::get('/movies/{id}/showtimes')" },
      { role: "Staff", text: "Route::middleware(['auth', 'role:staff'])->prefix('staff')" },
      { role: "Admin", text: "Route::middleware(['auth', 'role:admin'])->prefix('admin')" },
    ],
    tables: [
      { name: "users", relation: "has many bookings" },
      { name: "movies", relation: "has many showtimes" },
      { name: "showtimes", relation: "has many seats" },
      { name: "seats", relation: "belongs to showtime" },
      { name: "bookings", relation: "belongs to user + showtime" },
    ],
  },
  defaults: {
    role: "Customer" as const,
    step: 0,
    movieId: "orbit",
    genre: "All",
    dateOffset: 0,
    showtimeId: "standard-1",
  },
} as const;

type Role = (typeof CINEBOOK_CONFIG.content.roles)[number];
type Step = 0 | 1 | 2 | 3;
type Booking = {
  id: string;
  movieId: string;
  showtimeId: string;
  date: string;
  seats: string[];
  total: number;
  status: "valid" | "used";
};
type CineBookState = {
  role: Role;
  step: Step;
  movieId: string;
  genre: string;
  dateOffset: number;
  showtimeId: string;
  selectedSeats: string[];
  movies: Array<(typeof CINEBOOK_CONFIG.content.movies)[number] & { showing: boolean }>;
  showtimes: Array<(typeof CINEBOOK_CONFIG.content.showtimes)[number]>;
  bookings: Booking[];
  revenue: number;
  walkIns: number;
  validationId: string;
  validation: "valid" | "used" | "invalid" | null;
  sheetOpen: boolean;
  sheetTab: "Routes" | "Tables";
};

type Action =
  | { type: "role"; role: Role }
  | { type: "step"; step: Step }
  | { type: "movie"; id: string }
  | { type: "genre"; genre: string }
  | { type: "date"; offset: number }
  | { type: "showtime"; id: string }
  | { type: "seat"; label: string }
  | { type: "reset" }
  | { type: "book" }
  | { type: "validate-input"; value: string }
  | { type: "validate" }
  | { type: "use-booking"; id: string }
  | { type: "walk-in" }
  | { type: "toggle-movie"; id: string }
  | { type: "sheet"; open: boolean }
  | { type: "sheet-tab"; tab: "Routes" | "Tables" };

function initialState(): CineBookState {
  return {
    ...CINEBOOK_CONFIG.defaults,
    role: CINEBOOK_CONFIG.defaults.role,
    step: CINEBOOK_CONFIG.defaults.step as Step,
    movies: CINEBOOK_CONFIG.content.movies.map((movie) => ({ ...movie, showing: true })),
    showtimes: CINEBOOK_CONFIG.content.showtimes.map((showtime) => ({ ...showtime })),
    selectedSeats: [],
    bookings: [],
    revenue: 0,
    walkIns: 0,
    validationId: "",
    validation: null,
    sheetOpen: false,
    sheetTab: "Routes",
  };
}

function bookingReducer(state: CineBookState, action: Action): CineBookState {
  switch (action.type) {
    case "role":
      return { ...state, role: action.role, validation: null };
    case "step":
      return { ...state, step: action.step };
    case "movie":
      return { ...state, movieId: action.id, step: 1, selectedSeats: [] };
    case "genre":
      return { ...state, genre: action.genre };
    case "date":
      return { ...state, dateOffset: action.offset, selectedSeats: [] };
    case "showtime":
      return { ...state, showtimeId: action.id, step: 2, selectedSeats: [] };
    case "seat": {
      const selected = state.selectedSeats.includes(action.label);
      if (!selected && state.selectedSeats.length >= CINEBOOK_CONFIG.content.maxSeats) return state;
      return {
        ...state,
        selectedSeats: selected
          ? state.selectedSeats.filter((seat) => seat !== action.label)
          : [...state.selectedSeats, action.label],
      };
    }
    case "reset":
      return { ...state, step: 0, selectedSeats: [], genre: "All", dateOffset: 0, validation: null };
    case "book": {
      const movie = state.movies.find((item) => item.id === state.movieId);
      const showtime = state.showtimes.find((item) => item.id === state.showtimeId);
      if (!movie || !showtime || !state.selectedSeats.length) return state;
      const booking: Booking = {
        id: `CB-${CINEBOOK_CONFIG.content.baseBookingId + state.bookings.length}`,
        movieId: movie.id,
        showtimeId: showtime.id,
        date: dateForOffset(state.dateOffset).toISOString(),
        seats: state.selectedSeats,
        total: seatTotal(state.selectedSeats, showtime.price),
        status: "valid",
      };
      return { ...state, bookings: [...state.bookings, booking], revenue: state.revenue + booking.total, step: 3 };
    }
    case "validate-input":
      return { ...state, validationId: action.value.toUpperCase(), validation: null };
    case "validate": {
      const booking = state.bookings.find((item) => item.id === state.validationId);
      return { ...state, validation: !booking ? "invalid" : booking.status === "used" ? "used" : "valid" };
    }
    case "use-booking":
      return {
        ...state,
        bookings: state.bookings.map((item) => item.id === action.id ? { ...item, status: "used" } : item),
      };
    case "walk-in":
      return { ...state, revenue: state.revenue + 8, walkIns: state.walkIns + 1 };
    case "toggle-movie":
      return {
        ...state,
        movies: state.movies.map((movie) => movie.id === action.id ? { ...movie, showing: !movie.showing } : movie),
      };
    case "sheet":
      return { ...state, sheetOpen: action.open };
    case "sheet-tab":
      return { ...state, sheetTab: action.tab };
    default:
      return state;
  }
}

function dateForOffset(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function seatTotal(seats: string[], standardPrice: number) {
  return seats.reduce((total, label) => {
    const row = label.charCodeAt(0) - 65;
    return total + standardPrice + (row < CINEBOOK_CONFIG.content.premiumRows ? 5 : 0);
  }, 0);
}

function seatIsBooked(row: number, column: number) {
  return (row * 7 + column * 11 + row * column) % 13 === 2 || (row === 5 && column === 8);
}

function money(value: number) {
  return `$${value.toFixed(2)}`;
}

function PosterMotif({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 100 76" className="h-full w-full" aria-hidden="true">
      <path d="M50 4 91 29 76 70H24L9 29 50 4Z" fill="none" stroke="var(--theme-primary-light)" strokeOpacity=".62" strokeWidth="1.2" />
      <circle cx="50" cy="36" r="16" fill="var(--theme-primary)" fillOpacity={tone === "deep" ? ".42" : ".26"} />
      <path d="M20 61 48 28l31 35M40 68l18-23 17 20" fill="none" stroke="var(--theme-secondary-light)" strokeOpacity=".78" strokeWidth="1.4" />
      <circle cx="50" cy="36" r="5" fill="var(--text-primary)" fillOpacity=".86" />
    </svg>
  );
}

function SeatMap({
  state,
  dispatch,
  price,
  reducedMotion,
}: {
  state: CineBookState;
  dispatch: Dispatch<Action>;
  price: number;
  reducedMotion: boolean;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");

  const handleSeatKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    const buttons = [...(mapRef.current?.querySelectorAll<HTMLButtonElement>("[data-seat]") ?? [])]
      .filter((button) => !button.disabled);
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex < 0) return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" ? -12 : 12;
    buttons[(currentIndex + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div className="min-w-0" style={{ containerType: "inline-size" }} onKeyDown={handleSeatKey}>
      <div className="mx-auto mb-3 w-[72%] rounded-t-[50%] border-t-2 px-4 pt-1.5 text-center font-mono text-[8px] tracking-[0.3em] text-(--text-muted)" style={{ borderColor: "var(--theme-primary)", boxShadow: "0 -7px 20px color-mix(in srgb, var(--theme-primary) 12%, transparent)" }}>
        SCREEN
      </div>
      <div ref={mapRef} role="group" aria-label="Seat selection" className="mx-auto grid w-fit gap-y-1" style={{ gridTemplateColumns: "repeat(5, clamp(14px, 2.3cqi, 25px)) .7rem repeat(7, clamp(14px, 2.3cqi, 25px))" }}>
        {Array.from({ length: 8 }, (_, row) => Array.from({ length: 12 }, (_, column) => {
          const label = `${String.fromCharCode(65 + row)}${column + 1}`;
          const booked = seatIsBooked(row, column) || state.bookings.some((booking) => booking.showtimeId === state.showtimeId && booking.seats.includes(label));
          const selected = state.selectedSeats.includes(label);
          const priceForSeat = price + (row < CINEBOOK_CONFIG.content.premiumRows ? 5 : 0);
          return (
            <button
              key={label}
              type="button"
              data-seat
              disabled={booked}
              aria-label={`${label}, ${booked ? "booked" : `${money(priceForSeat)} per seat`}`}
              aria-pressed={selected}
              title={`${label} · ${booked ? "Booked" : money(priceForSeat)}`}
              onClick={() => {
                if (!selected && state.selectedSeats.length >= CINEBOOK_CONFIG.content.maxSeats) {
                  setNotice(`Choose up to ${CINEBOOK_CONFIG.content.maxSeats} seats.`);
                  return;
                }
                setNotice("");
                dispatch({ type: "seat", label });
              }}
              className="grid aspect-square min-h-0 min-w-0 place-items-center rounded-t-md border text-[7px] leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light) disabled:cursor-not-allowed disabled:opacity-30"
              style={{
                gridColumn: column >= 5 ? column + 2 : column + 1,
                borderColor: selected ? "var(--theme-primary-light)" : booked ? "var(--glass-border)" : "color-mix(in srgb, var(--theme-primary) 32%, var(--glass-border))",
                color: selected ? "var(--text-white)" : "var(--text-secondary)",
                backgroundColor: selected ? "var(--theme-primary)" : booked ? "color-mix(in srgb, var(--theme-bg-darkest) 70%, var(--glass-border))" : row < CINEBOOK_CONFIG.content.premiumRows ? "color-mix(in srgb, var(--theme-primary) 18%, var(--theme-bg-darkest))" : "color-mix(in srgb, var(--theme-bg-darker) 84%, transparent)",
              }}
            >
              {column + 1}
            </button>
          );
        }))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[8px] text-(--text-muted)">
        <div className="flex flex-wrap gap-3">
          {[["Available", "var(--theme-bg-darker)"], ["Selected", "var(--theme-primary)"], ["Booked", "var(--glass-border)"]].map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm border" style={{ backgroundColor: color, borderColor: "var(--glass-border)" }} />
              {label}
            </span>
          ))}
        </div>
        <span>Rows A–B premium +$5</span>
      </div>
      <p className="mt-2 min-h-4 font-mono text-[9px] text-(--theme-primary-light)" aria-live="polite">
        {notice || `${state.selectedSeats.length}/${CINEBOOK_CONFIG.content.maxSeats} seats selected`}
      </p>
      <motion.p key={state.selectedSeats.join(",")} initial={reducedMotion ? false : { opacity: 0.65, y: 2 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.2 }} className="font-mono text-xs font-semibold text-(--text-primary)">
        Total {money(seatTotal(state.selectedSeats, price))}
      </motion.p>
    </div>
  );
}

function Barcode() {
  const bars = [2, 1, 3, 1, 1, 4, 2, 1, 3, 2, 1, 1, 4, 1, 2, 3, 1, 2, 4, 1, 1, 3, 2, 1];
  return (
    <svg viewBox="0 0 160 30" className="h-7 w-40 max-w-full" role="img" aria-label="Decorative barcode, not scannable">
      {bars.map((width, index) => <rect key={index} x={index * 6 + 2} y="2" width={width} height={index % 4 === 0 ? 26 : 20} fill="var(--text-primary)" />)}
    </svg>
  );
}

function RevenueChart({ revenue, reducedMotion }: { revenue: number; reducedMotion: boolean }) {
  const values = [revenue * 0.25, revenue * 0.42, revenue * 0.31, revenue * 0.7, revenue * 0.56, revenue * 0.82, revenue || 18];
  const max = Math.max(20, ...values);
  return (
    <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 60%, transparent)" }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">Revenue · 7 days</p>
        <span className="font-mono text-[9px] text-(--theme-primary-light)">{money(revenue)}</span>
      </div>
      <svg viewBox="0 0 280 84" className="h-20 w-full" role="img" aria-label="Illustrative seven-day revenue chart">
        <path d="M8 74H272" stroke="var(--glass-border)" strokeWidth="1" />
        {values.map((value, index) => {
          const height = Math.max(4, value / max * 58);
          return <motion.rect key={index} x={14 + index * 38} y={74 - height} width="20" height={height} rx="3" fill="var(--theme-primary)" initial={reducedMotion ? false : { height: 0, y: 74 }} animate={{ height, y: 74 - height }} transition={{ duration: reducedMotion ? 0 : 0.32, delay: reducedMotion ? 0 : index * 0.025 }} />;
        })}
      </svg>
    </div>
  );
}

function CountUpMetric({ value, prefix = "", suffix = "", decimals = 0, reducedMotion }: { value: number; prefix?: string; suffix?: string; decimals?: number; reducedMotion: boolean }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return undefined;
    }

    setDisplayValue(0);
    const controls = animate(0, value, {
      duration: 0.32,
      ease: "easeOut",
      onUpdate: setDisplayValue,
    });
    return () => controls.stop();
  }, [reducedMotion, value]);

  return <>{prefix}{displayValue.toFixed(decimals)}{suffix}</>;
}

function TicketView({ state, movieTitle, showtime, dispatch }: { state: CineBookState; movieTitle: string; showtime: (typeof CINEBOOK_CONFIG.content.showtimes)[number]; dispatch: Dispatch<Action> }) {
  const booking = state.bookings[state.bookings.length - 1];
  const date = booking ? new Date(booking.date) : dateForOffset(state.dateOffset);
  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-dashed p-4 sm:p-5" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 45%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, var(--theme-bg-darkest))", boxShadow: "inset 0 0 26px color-mix(in srgb, var(--theme-primary) 6%, transparent)" }}>
      <div className="flex items-start justify-between gap-3 border-b border-dashed pb-3" style={{ borderColor: "var(--glass-border)" }}>
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-(--theme-primary-light)">CineBook · demo ticket</p>
          <h4 className="mt-1 font-display text-lg font-bold text-(--text-primary)">{movieTitle}</h4>
        </div>
        <Ticket className="shrink-0 text-(--theme-primary-light)" size={20} aria-hidden="true" />
      </div>
      <div className="grid grid-cols-2 gap-3 py-3 font-mono text-[9px]">
        <div><p className="text-(--text-muted)">DATE</p><p className="mt-1 text-(--text-primary)">{date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p></div>
        <div><p className="text-(--text-muted)">TIME / HALL</p><p className="mt-1 text-(--text-primary)">{showtime.time} · {showtime.hall}</p></div>
        <div><p className="text-(--text-muted)">SEATS</p><p className="mt-1 text-(--text-primary)">{booking?.seats.join(", ") || state.selectedSeats.join(", ") || "Not selected"}</p></div>
        <div><p className="text-(--text-muted)">TOTAL</p><p className="mt-1 text-(--theme-primary-light)">{money(booking?.total ?? seatTotal(state.selectedSeats, showtime.price))}</p></div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-dashed pt-3" style={{ borderColor: "var(--glass-border)" }}>
        <span className="font-mono text-[9px] text-(--text-muted)">{booking?.id ?? "CB-DEMO"}</span><Barcode />
      </div>
      <p className="mt-2 text-center font-mono text-[8px] text-(--text-muted)">Illustrative only · not a real booking or scannable ticket</p>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <button type="button" onClick={() => dispatch({ type: "step", step: 2 })} className="min-h-10 rounded-lg border px-3 font-mono text-[9px] text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>Back to seats</button>
        <button type="button" onClick={() => dispatch({ type: "reset" })} className="min-h-10 rounded-lg border px-3 font-mono text-[9px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--theme-primary)" }}>Book another</button>
      </div>
    </div>
  );
}

export default function CineBookProject() {
  const reducedMotion = useReducedMotion() ?? false;
  const [state, dispatch] = useReducer(bookingReducer, undefined, initialState);
  const [autoDemo, setAutoDemo] = useState(true);
  const [roleDescription, setRoleDescription] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const movie = state.movies.find((item) => item.id === state.movieId) ?? state.movies[0];
  const showtime = state.showtimes.find((item) => item.id === state.showtimeId) ?? state.showtimes[0];
  const visibleMovies = state.movies.filter((item) => item.showing && (state.genre === "All" || item.genre === state.genre));
  const latestBooking = state.bookings[state.bookings.length - 1];
  const totalSeats = state.bookings.reduce((total, item) => total + item.seats.length, 0);
  const soldSeats = totalSeats + state.walkIns;
  const currentAddress = state.role === "Customer"
    ? CINEBOOK_CONFIG.content.address.Customer[state.step]
    : CINEBOOK_CONFIG.content.address[state.role][0];
  const dates = useMemo(() => Array.from({ length: 5 }, (_, index) => dateForOffset(index)), []);
  const allowedPermissions = CINEBOOK_CONFIG.content.permissions.filter((permission) => permission.roles.some((role) => role === state.role));
  const lockedPermissions = CINEBOOK_CONFIG.content.lockedExamples[state.role]
    .map((label) => CINEBOOK_CONFIG.content.permissions.find((permission) => permission.label === label))
    .filter((permission): permission is (typeof CINEBOOK_CONFIG.content.permissions)[number] => permission !== undefined);
  const visiblePermissions = [...allowedPermissions, ...lockedPermissions];

  useEffect(() => {
    if (!autoDemo) return;
    let interval: number | undefined;
    const timeout = window.setTimeout(() => {
      let roleIndex = 0;
      interval = window.setInterval(() => {
        roleIndex = (roleIndex + 1) % CINEBOOK_CONFIG.content.roles.length;
        dispatch({ type: "role", role: CINEBOOK_CONFIG.content.roles[roleIndex] });
      }, 2800);
    }, 6000);
    return () => {
      window.clearTimeout(timeout);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [autoDemo]);

  useEffect(() => {
    if (!state.sheetOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        dispatch({ type: "sheet", open: false });
        sheetTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.sheetOpen]);

  const stopDemo = () => setAutoDemo(false);
  const sheetTriggerRef = useRef<HTMLButtonElement>(null);
  const handleNext = () => {
    if (state.step === 0 && movie) dispatch({ type: "step", step: 1 });
    else if (state.step === 1) dispatch({ type: "step", step: 2 });
    else if (state.step === 2 && state.selectedSeats.length) dispatch({ type: "book" });
  };

  const roleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const index = CINEBOOK_CONFIG.content.roles.indexOf(state.role);
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + CINEBOOK_CONFIG.content.roles.length) % CINEBOOK_CONFIG.content.roles.length;
    dispatch({ type: "role", role: CINEBOOK_CONFIG.content.roles[next] });
  };

  const sheetTabKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const nextTab = state.sheetTab === "Routes" ? "Tables" : "Routes";
    dispatch({ type: "sheet-tab", tab: nextTab });
    event.currentTarget.querySelector<HTMLButtonElement>(`[role="tab"]${nextTab === "Tables" ? ":last-child" : ":first-child"}`)?.focus();
  };

  return (
    <div
      className="relative grid h-auto min-h-0 grid-cols-1 gap-4 overflow-visible rounded-xl border p-3 sm:p-4 [@media(min-width:1024px)]:h-full [@media(min-width:1024px)]:grid-cols-[minmax(0,36fr)_minmax(0,64fr)] [@media(min-width:1024px)]:gap-5 [@media(min-width:1024px)]:overflow-hidden [@media(min-width:1024px)]:p-5"
      style={{
        borderColor: "var(--glass-border)",
        backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 92%, var(--theme-primary) 8%)",
        boxShadow: "inset 0 0 32px color-mix(in srgb, var(--theme-primary) 7%, transparent)",
      }}
      onClickCapture={stopDemo}
    >
      <aside
        className="relative flex min-h-0 min-w-0 flex-col gap-4 [@media(max-height:699px)]:gap-2 [@media(min-width:1024px)]:h-full"
        style={{ containerType: "inline-size", backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 11%, transparent) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
      >
        <div className="relative z-10 min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-(--theme-primary-light)">{CINEBOOK_CONFIG.content.tag}</p>
          <h3 className="font-display mt-1 max-w-full font-bold leading-[1.05] text-(--text-white)" style={{ containerType: "inline-size", fontSize: "clamp(1.5rem, 8cqi, 2.75rem)", overflowWrap: "anywhere" }}>{CINEBOOK_CONFIG.content.title}</h3>
          <p className="mt-2 max-w-full text-[10px] leading-relaxed text-(--text-secondary) sm:text-xs">{CINEBOOK_CONFIG.content.description}</p>
          <p className="mt-3 flex items-start gap-2 font-mono text-[9px] leading-relaxed text-(--theme-primary-light)">
            <motion.span aria-hidden="true" animate={reducedMotion ? { opacity: 1 } : { opacity: [1, 0.35, 1] }} transition={reducedMotion ? { duration: 0 } : { duration: 0.36, repeat: Infinity }} className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-(--theme-primary-light)" />
            {CINEBOOK_CONFIG.content.hint}
          </p>
        </div>

        <section className="relative z-10 min-w-0 rounded-xl border p-3 [@media(min-width:1024px)]:min-h-0 [@media(min-width:1024px)]:flex-1 [@media(min-width:1024px)]:overflow-y-auto" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 66%, transparent)" }} aria-label="Role permissions">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-mono text-[9px] uppercase tracking-[0.18em] text-(--text-secondary)">Role permissions</h4>
            <button type="button" onClick={() => setRoleDescription((value) => !value)} aria-expanded={roleDescription} className="min-h-9 rounded-md border px-2 font-mono text-[8px] text-(--text-muted) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}><CircleHelp size={13} aria-hidden="true" /></button>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state.role} initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }} transition={{ duration: reducedMotion ? 0 : 0.22 }} className="space-y-1.5">
              {visiblePermissions.map((permission, index) => {
                const allowed = permission.roles.some((role) => role === state.role);
                return (
                  <motion.div key={permission.label} initial={reducedMotion ? false : { opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18, delay: reducedMotion ? 0 : index * 0.018 }} className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5" style={{ backgroundColor: allowed ? "color-mix(in srgb, var(--theme-primary) 7%, transparent)" : "transparent" }}>
                    {allowed ? <Check size={12} className="shrink-0 text-(--theme-success)" aria-hidden="true" /> : <LockKeyhole size={12} className="shrink-0 text-(--text-muted)" aria-hidden="true" />}
                    <span className={`min-w-0 flex-1 whitespace-normal break-words font-mono text-[8px] leading-tight sm:text-[9px] ${allowed ? "text-(--text-secondary)" : "text-(--text-muted)"}`}>{permission.label}</span>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
          {roleDescription && <p className="mt-2 text-[9px] leading-relaxed text-(--text-muted)">Permissions shown are an illustrative role-based demo; no real authentication is connected.</p>}
        </section>

        <div className="relative z-10 flex min-w-0 flex-col gap-2 [@media(min-width:1024px)]:mt-auto">
          <div className="flex flex-wrap gap-1.5" aria-label="Technology stack">
            {CINEBOOK_CONFIG.content.chips.map((chip) => <span key={chip} className="rounded-full border px-2 py-1 font-mono text-[8px] text-(--text-secondary)" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 32%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 6%, transparent)" }}>{chip}</span>)}
          </div>
          <p className="flex items-start gap-1.5 font-mono text-[8px] leading-relaxed text-(--text-muted)">
            <ShieldCheck size={12} className="mt-0.5 shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
            {CINEBOOK_CONFIG.content.note}
          </p>
        </div>
      </aside>

      <section ref={workspaceRef} className="relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border" style={{ containerType: "inline-size", borderColor: "color-mix(in srgb, var(--theme-primary) 26%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 86%, transparent)", boxShadow: "inset 0 0 24px color-mix(in srgb, var(--theme-primary) 4%, transparent)" }} aria-label="CineBook workspace">
        <style>{`.cinebook-content-scroll{scrollbar-width:thin;scrollbar-color:var(--theme-primary) transparent}.cinebook-content-scroll::-webkit-scrollbar{width:5px}.cinebook-content-scroll::-webkit-scrollbar-button{display:none;width:0;height:0}.cinebook-content-scroll::-webkit-scrollbar-track{background:transparent}.cinebook-content-scroll::-webkit-scrollbar-thumb{background:var(--theme-primary);border-radius:999px}`}</style>
        <div className="shrink-0 border-b px-3 py-2.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 72%, transparent)" }}>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex shrink-0 gap-1.5" aria-hidden="true">
              {["var(--theme-error)", "var(--theme-primary)", "var(--theme-success)"].map((color) => <span key={color} className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />)}
            </div>
            <span className="min-w-0 flex-1 truncate rounded-md border px-2 py-1 font-mono text-[8px] text-(--text-muted)" style={{ borderColor: "var(--glass-border)" }}>cinebook.test{currentAddress}</span>
            <button ref={sheetTriggerRef} type="button" data-cursor-action="open" onClick={() => dispatch({ type: "sheet", open: true })} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border px-2 font-mono text-[8px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 38%, var(--glass-border))" }}><Clapperboard size={12} aria-hidden="true" /><span className="hidden sm:inline">Laravel</span></button>
          </div>
          <div className="mt-2 flex min-w-0 items-center justify-between gap-2">
            <div role="group" aria-label="Choose a role" onKeyDown={roleKeys} className="grid min-w-0 flex-1 grid-cols-3 rounded-lg border p-0.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 72%, transparent)" }}>
              {CINEBOOK_CONFIG.content.roles.map((role) => (
                <button key={role} type="button" aria-pressed={state.role === role} onClick={() => dispatch({ type: "role", role })} className="relative z-0 min-h-10 min-w-0 whitespace-nowrap rounded-md px-1 text-center font-mono text-[8px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) sm:text-[9px]" style={{ color: state.role === role ? "var(--text-white)" : "var(--text-muted)" }}>
                  {state.role === role && <motion.span layoutId="cinebook-role-pill" className="absolute inset-0 -z-10 rounded-md" transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }} style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 22%, var(--theme-bg-darkest))", border: "1px solid color-mix(in srgb, var(--theme-primary) 45%, var(--glass-border))" }} />}
                  {role}
                </button>
              ))}
            </div>
            <span className="shrink-0 rounded-full border px-2 py-1 font-mono text-[8px] text-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>{state.selectedSeats.length || latestBooking?.seats.length || 0} seats · {money(state.selectedSeats.length ? seatTotal(state.selectedSeats, showtime.price) : latestBooking?.total ?? 0)}</span>
          </div>
        </div>

        <div className="cinebook-content-scroll min-h-0 min-w-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {state.role === "Customer" ? (
            <div className="flex min-h-full min-w-0 flex-col">
              <div className="mb-3 flex min-w-0 items-center gap-1" aria-label="Booking steps">
                {CINEBOOK_CONFIG.content.steps.map((step, index) => (
                  <div key={step} className="flex min-w-0 flex-1 items-center gap-1">
                    <button type="button" disabled={index > state.step} onClick={() => dispatch({ type: "step", step: index as Step })} aria-current={state.step === index ? "step" : undefined} className="inline-flex min-h-9 min-w-0 items-center gap-1 rounded-md px-1.5 font-mono text-[8px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) disabled:cursor-not-allowed" style={{ color: state.step >= index ? "var(--theme-primary-light)" : "var(--text-muted)" }}>
                      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[7px]" style={{ borderColor: state.step >= index ? "var(--theme-primary)" : "var(--glass-border)", backgroundColor: state.step === index ? "color-mix(in srgb, var(--theme-primary) 15%, transparent)" : "transparent" }}>{state.step > index ? <Check size={9} /> : index + 1}</span>
                      <span className="truncate">{step}</span>
                    </button>
                    {index < 3 && <span className="h-px min-w-1 flex-1 bg-(--glass-border)" />}
                  </div>
                ))}
              </div>

              {state.step === 0 && (
                <div className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center gap-1.5" aria-label="Movie genre">
                    {CINEBOOK_CONFIG.content.genres.map((genre) => <button key={genre} type="button" aria-pressed={state.genre === genre} onClick={() => dispatch({ type: "genre", genre })} className="min-h-9 rounded-full border px-2.5 font-mono text-[8px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: state.genre === genre ? "var(--theme-primary)" : "var(--glass-border)", color: state.genre === genre ? "var(--theme-primary-light)" : "var(--text-muted)", backgroundColor: state.genre === genre ? "color-mix(in srgb, var(--theme-primary) 10%, transparent)" : "transparent" }}>{genre}</button>)}
                  </div>
                  <motion.div layout className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
                    <AnimatePresence initial={false}>
                      {visibleMovies.map((item) => (
                        <motion.button key={item.id} layout initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }} transition={{ duration: reducedMotion ? 0 : 0.2 }} onClick={() => dispatch({ type: "movie", id: item.id })} className="group min-w-0 rounded-lg border p-1.5 text-left focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: state.movieId === item.id ? "var(--theme-primary)" : "var(--glass-border)", backgroundColor: state.movieId === item.id ? "color-mix(in srgb, var(--theme-primary) 8%, transparent)" : "color-mix(in srgb, var(--theme-bg-darker) 60%, transparent)" }}>
                          <span className="relative block aspect-[1.7/1] overflow-hidden rounded-md" style={{ background: item.tone === "secondary" ? "linear-gradient(135deg, color-mix(in srgb, var(--theme-secondary) 50%, var(--theme-bg-darkest)), var(--theme-bg-darker))" : item.tone === "mixed" ? "linear-gradient(135deg, var(--theme-primary-dark), var(--theme-secondary-dark))" : item.tone === "soft" ? "linear-gradient(135deg, color-mix(in srgb, var(--theme-primary-light) 30%, var(--theme-bg-darkest)), var(--theme-bg-darker))" : item.tone === "deep" ? "linear-gradient(135deg, var(--theme-bg-dark), var(--theme-primary-dark))" : item.tone === "warm" ? "linear-gradient(135deg, var(--theme-secondary-dark), var(--theme-bg-darker))" : "linear-gradient(135deg, var(--theme-primary-dark), var(--theme-bg-darkest))" }}>
                            <span className="absolute inset-1/4"><PosterMotif tone={item.tone} /></span>
                            <span className="absolute right-1 top-1 rounded border px-1 py-0.5 font-mono text-[7px] text-(--text-primary)" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 75%, transparent)" }}>{item.rating}</span>
                          </span>
                          <span className="mt-1.5 block truncate font-display text-[10px] font-semibold text-(--text-primary)">{item.title}</span>
                          <span className="mt-0.5 flex justify-between gap-1 font-mono text-[7px] text-(--text-muted)"><span>{item.genre}</span><span>{item.duration}</span></span>
                        </motion.button>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </div>
              )}

              {state.step === 1 && (
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {dates.map((date, index) => <button key={date.toDateString()} type="button" onClick={() => dispatch({ type: "date", offset: index })} aria-pressed={state.dateOffset === index} className="min-h-10 rounded-lg border px-2.5 font-mono text-[8px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: state.dateOffset === index ? "var(--theme-primary)" : "var(--glass-border)", color: state.dateOffset === index ? "var(--theme-primary-light)" : "var(--text-secondary)" }}><CalendarDays size={11} className="mr-1 inline" aria-hidden="true" />{date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</button>)}
                  </div>
                  {(["Standard", "Premium"] as const).map((hall) => (
                    <div key={hall} className="mb-4">
                      <h4 className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">{hall} hall</h4>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {state.showtimes.filter((item) => item.hall === hall).map((item) => {
                          const disabled = item.availability === "Sold out";
                          return <button key={item.id} type="button" disabled={disabled} onClick={() => dispatch({ type: "showtime", id: item.id })} className="min-h-14 min-w-0 rounded-lg border p-2 text-left focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) disabled:cursor-not-allowed disabled:opacity-45" style={{ borderColor: state.showtimeId === item.id ? "var(--theme-primary)" : "var(--glass-border)", backgroundColor: state.showtimeId === item.id ? "color-mix(in srgb, var(--theme-primary) 8%, transparent)" : "transparent" }}><span className="block font-mono text-[10px] text-(--text-primary)">{item.time}</span><span className="mt-1 flex justify-between gap-1 font-mono text-[8px] text-(--text-muted)"><span>{money(item.price)}</span><span>{item.availability}</span></span></button>;
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {state.step === 2 && <SeatMap state={state} dispatch={dispatch} price={showtime.price} reducedMotion={reducedMotion} />}
              {state.step === 3 && <TicketView state={state} movieTitle={movie.title} showtime={showtime} dispatch={dispatch} />}

              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <button type="button" disabled={state.step === 0} onClick={() => dispatch({ type: "step", step: Math.max(0, state.step - 1) as Step })} className="inline-flex min-h-10 items-center gap-1 rounded-lg border px-3 font-mono text-[9px] text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) disabled:opacity-35" style={{ borderColor: "var(--glass-border)" }}><ArrowLeft size={12} aria-hidden="true" /> Back</button>
                {state.step < 3 && <button type="button" disabled={state.step === 2 && state.selectedSeats.length === 0} onClick={handleNext} className="inline-flex min-h-10 items-center gap-1 rounded-lg border px-3 font-mono text-[9px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) disabled:cursor-not-allowed disabled:opacity-40" style={{ borderColor: "var(--theme-primary)" }}>{state.step === 2 ? "Confirm demo booking" : "Next"}<ArrowRight size={12} aria-hidden="true" /></button>}
              </div>
            </div>
          ) : state.role === "Staff" ? (
            <div className="min-w-0 space-y-3">
              <div className="flex items-center gap-2"><Users size={15} className="text-(--theme-primary-light)" aria-hidden="true" /><h3 className="font-display text-base font-semibold text-(--text-primary)">Counter desk</h3></div>
              <section className="rounded-lg border p-3" style={{ borderColor: "var(--glass-border)" }}>
                <h4 className="font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">Today's shows</h4>
                {state.showtimes.slice(0, 4).map((item, index) => {
                  const showSeats = state.bookings.filter((booking) => booking.showtimeId === item.id).reduce((sum, booking) => sum + booking.seats.length, 0) + (index === 0 ? state.walkIns : 0);
                  const occupancy = Math.min(96, 38 + showSeats * 4 + index * 8);
                  return <div key={item.id} className="mt-3"><div className="flex justify-between gap-2 font-mono text-[8px] text-(--text-secondary)"><span>{item.time} · {item.hall}</span><span>{occupancy}% full</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-(--theme-bg-dark)" role="progressbar" aria-valuenow={occupancy} aria-valuemin={0} aria-valuemax={100}><motion.div className="h-full rounded-full bg-(--theme-primary)" animate={{ width: `${occupancy}%` }} transition={{ duration: reducedMotion ? 0 : 0.25 }} /></div></div>;
                })}
              </section>
              <section className="rounded-lg border p-3" style={{ borderColor: "var(--glass-border)" }}>
                <h4 className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">Validate ticket</h4>
                <div className="flex gap-2"><input value={state.validationId} onChange={(event) => dispatch({ type: "validate-input", value: event.target.value })} placeholder="CB-4301" aria-label="Booking ID" className="min-h-10 min-w-0 flex-1 rounded-md border bg-transparent px-2 font-mono text-[10px] text-(--text-primary) outline-none placeholder:text-(--text-muted) focus-visible:ring-2 focus-visible:ring-(--theme-primary)" style={{ borderColor: "var(--glass-border)" }} /><button type="button" onClick={() => dispatch({ type: "validate" })} className="min-h-10 rounded-md border px-3 font-mono text-[9px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--theme-primary)" }}>Check</button></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{state.bookings.length ? state.bookings.map((booking) => <button key={booking.id} type="button" onClick={() => dispatch({ type: "validate-input", value: booking.id })} className="min-h-9 rounded-full border px-2 font-mono text-[8px] text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>{booking.id}</button>) : <span className="font-mono text-[8px] text-(--text-muted)">Make a customer demo booking to see its ID here.</span>}</div>
                <AnimatePresence>
                  {state.validation && <motion.div initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-start gap-2 rounded-md border p-2 font-mono text-[9px]" style={{ borderColor: state.validation === "valid" ? "var(--theme-success)" : state.validation === "used" ? "var(--theme-primary)" : "var(--theme-error)" }}>
                    {state.validation === "valid" ? <Check size={13} className="text-(--theme-success)" /> : state.validation === "used" ? <CircleHelp size={13} className="text-(--theme-primary-light)" /> : <X size={13} className="text-(--theme-error)" />}
                    <span className="min-w-0 flex-1 text-(--text-secondary)">{state.validation === "valid" ? `Valid · ${state.bookings.find((item) => item.id === state.validationId)?.seats.join(", ")}` : state.validation === "used" ? "Already used" : "Invalid booking ID"}</span>
                    {state.validation === "valid" && <button type="button" onClick={() => dispatch({ type: "use-booking", id: state.validationId })} className="min-h-9 rounded border px-2 text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>Mark used</button>}
                  </motion.div>}
                </AnimatePresence>
              </section>
              <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3" style={{ borderColor: "var(--glass-border)" }}><div><h4 className="font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">Walk-in sale</h4><p className="mt-1 font-mono text-[8px] text-(--text-secondary)">Sell one seat · Standard · {money(8)}</p></div><button type="button" onClick={() => dispatch({ type: "walk-in" })} className="min-h-10 rounded-md border px-3 font-mono text-[9px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--theme-primary)" }}>Sell 1 seat</button></section>
            </div>
          ) : (
            <div className="min-w-0 space-y-3">
              <div className="flex items-center gap-2"><Film size={15} className="text-(--theme-primary-light)" aria-hidden="true" /><h3 className="font-display text-base font-semibold text-(--text-primary)">Admin dashboard</h3></div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Revenue today", value: state.revenue, prefix: "$", decimals: 2 },
                  { label: "Tickets sold", value: soldSeats },
                  { label: "Occupancy", value: Math.min(100, 38 + soldSeats * 4), suffix: "%" },
                  { label: "Active movies", value: state.movies.filter((item) => item.showing).length },
                ].map((metric) => <div key={metric.label} className="min-w-0 rounded-lg border p-2.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 58%, transparent)" }}><p className="truncate font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">{metric.label}</p><p className="mt-1 font-display text-lg font-bold text-(--theme-primary-light)"><CountUpMetric value={metric.value} prefix={"prefix" in metric ? metric.prefix : ""} suffix={"suffix" in metric ? metric.suffix : ""} decimals={"decimals" in metric ? metric.decimals : 0} reducedMotion={reducedMotion} /></p><svg viewBox="0 0 80 20" className="mt-1 h-4 w-full" aria-hidden="true"><path d="M2 16 15 13 27 15 39 7 52 11 64 4 78 7" fill="none" stroke="var(--theme-primary)" strokeWidth="1.5" /></svg></div>)}
              </div>
              <RevenueChart revenue={state.revenue} reducedMotion={reducedMotion} />
              <section className="rounded-lg border p-3" style={{ borderColor: "var(--glass-border)" }}>
                <h4 className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">Movies · now showing</h4>
                <div className="max-h-32 space-y-1 overflow-y-auto">
                  {state.movies.map((item) => <label key={item.id} className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2 font-mono text-[8px] text-(--text-secondary) hover:bg-(--glass-bg)"><span className="min-w-0 truncate">{item.title}</span><input type="checkbox" checked={item.showing} onChange={() => dispatch({ type: "toggle-movie", id: item.id })} aria-label={`${item.showing ? "Hide" : "Show"} ${item.title}`} className="h-4 w-4 accent-(--theme-primary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" /></label>)}
                </div>
              </section>
              <div className="flex items-center justify-between gap-2 rounded-lg border p-3" style={{ borderColor: "var(--glass-border)" }}><span className="font-mono text-[9px] text-(--text-muted)">Staff on duty</span><span className="inline-flex items-center gap-1.5 font-mono text-[8px] text-(--text-secondary)"><Users size={12} aria-hidden="true" /> Staff · Counter</span></div>
            </div>
          )}
        </div>

        <AnimatePresence>
          {state.sheetOpen && <motion.div className="z-30 flex min-h-0 shrink-0 flex-col rounded-t-xl border-t p-3" initial={reducedMotion ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reducedMotion ? { opacity: 0 } : { y: 24, opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.22 }} style={{ maxHeight: "min(45%, 45svh)", borderColor: "var(--theme-primary)", backgroundColor: "var(--theme-bg-darker)", boxShadow: "0 -12px 35px color-mix(in srgb, var(--theme-bg-darkest) 70%, transparent)" }} role="dialog" aria-modal="true" aria-label="Illustrative Laravel structure">
            <div className="mb-2 flex items-center justify-between gap-2"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-(--theme-primary-light)">Illustrative structure</p><p className="font-mono text-[8px] text-(--text-muted)">Laravel routes and tables · demo only</p></div><button type="button" onClick={() => dispatch({ type: "sheet", open: false })} className="grid h-9 w-9 shrink-0 place-items-center rounded-md border text-(--text-secondary) focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }} aria-label="Close Laravel details"><X size={14} /></button></div>
            <div role="tablist" aria-label="Laravel details" onKeyDown={sheetTabKeys} className="mb-2 flex gap-1 border-b" style={{ borderColor: "var(--glass-border)" }}>{(["Routes", "Tables"] as const).map((tab) => <button key={tab} type="button" role="tab" aria-selected={state.sheetTab === tab} onClick={() => dispatch({ type: "sheet-tab", tab })} className="min-h-9 px-3 font-mono text-[9px] focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)" style={{ borderBottom: state.sheetTab === tab ? "2px solid var(--theme-primary)" : "2px solid transparent", color: state.sheetTab === tab ? "var(--theme-primary-light)" : "var(--text-muted)" }}>{tab}</button>)}</div>
            <div className="min-h-0 overflow-y-auto">
              {state.sheetTab === "Routes" ? <ul className="space-y-1 font-mono text-[8px] sm:text-[9px]">{CINEBOOK_CONFIG.content.routeLines.map((route) => <li key={route.text} className="break-all rounded px-2 py-1.5" style={{ color: route.role === state.role ? "var(--theme-primary-light)" : "var(--text-muted)", backgroundColor: route.role === state.role ? "color-mix(in srgb, var(--theme-primary) 8%, transparent)" : "transparent" }}>{route.text}</li>)}</ul> : <div className="flex flex-wrap items-center gap-1.5">{CINEBOOK_CONFIG.content.tables.map((table, index) => <div key={table.name} className="min-w-0 rounded-md border px-2 py-1.5 font-mono text-[8px]" style={{ borderColor: "var(--glass-border)" }}><strong className="text-(--theme-primary-light)">{table.name}</strong><span className="block mt-0.5 text-(--text-muted)">{table.relation}</span>{index < CINEBOOK_CONFIG.content.tables.length - 1 && <span className="sr-only">relationship to {CINEBOOK_CONFIG.content.tables[index + 1].name}</span>}</div>)}</div>}
            </div>
          </motion.div>}
        </AnimatePresence>
      </section>
    </div>
  );
}
