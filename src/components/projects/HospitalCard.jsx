import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  LockKeyhole,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  UsersRound,
} from "lucide-react";

const DEMO_DATA = {
  tag: "NEXT.JS CARE OPERATIONS",
  title: "MediFlow",
  description:
    "A role-aware management system concept for coordinating patients, doctors, appointments, and operational data through a focused Next.js dashboard.",
  hint: "Try it: switch tabs, click a patient, move an appointment through the queue.",
  technologies: ["Next.js", "App Router", "Supabase", "Authentication", "Role-based dashboards"],
  coverage: [
    { label: "Patient records", icon: UsersRound },
    { label: "Appointment queue", icon: CalendarDays },
    { label: "Doctor dashboards", icon: Stethoscope },
    { label: "Role-based access", icon: ShieldCheck },
  ],
  tabs: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "patients", label: "Patients", icon: UsersRound },
    { id: "appointments", label: "Appointments", icon: CalendarDays },
  ],
  roles: [
    { id: "Admin", label: "Admin", tabs: ["overview", "patients", "appointments"] },
    { id: "Doctor", label: "Doctor", tabs: ["patients", "appointments"] },
    { id: "Reception", label: "Reception", tabs: ["overview", "appointments"] },
  ],
  stats: [
    { label: "Patients", value: 128, icon: UsersRound, spark: [4, 6, 5, 9, 7, 12, 10, 14] },
    { label: "Today", value: 24, icon: CalendarDays, spark: [3, 5, 4, 8, 7, 9, 11, 13] },
    { label: "Doctors", value: 6, icon: Stethoscope, spark: [5, 6, 6, 7, 6, 7, 8, 8] },
    { label: "Beds free", value: 14, icon: HeartPulse, spark: [12, 11, 13, 10, 12, 9, 11, 14] },
  ],
  appointmentHours: [
    { hour: "8a", value: 36 },
    { hour: "9a", value: 54 },
    { hour: "10a", value: 43 },
    { hour: "11a", value: 70 },
    { hour: "12p", value: 57 },
    { hour: "1p", value: 47 },
    { hour: "2p", value: 82 },
    { hour: "3p", value: 66 },
    { hour: "4p", value: 52 },
    { hour: "5p", value: 74 },
    { hour: "6p", value: 43 },
    { hour: "7p", value: 28 },
  ],
  departments: [
    { name: "OPD", load: 76 },
    { name: "Emergency", load: 48 },
    { name: "Labs", load: 62 },
  ],
  patientFilters: ["All", "Admitted", "Outpatient"],
  patients: [
    { id: "p-01", name: "Mira Vale", age: 42, department: "Cardiology", status: "Admitted", initials: "MV", bp: "124/82", heartRate: 72, temp: "36.8", doctor: "Dr. Amara Vale", lastVisit: "03 Nov 2026" },
    { id: "p-02", name: "Niko Reed", age: 31, department: "General", status: "Outpatient", initials: "NR", bp: "118/76", heartRate: 68, temp: "36.6", doctor: "Dr. Ellis Rowan", lastVisit: "18 Oct 2026" },
    { id: "p-03", name: "Lena Wren", age: 57, department: "Emergency", status: "Admitted", initials: "LW", bp: "132/84", heartRate: 81, temp: "37.1", doctor: "Dr. Noa Quinn", lastVisit: "26 Nov 2026" },
    { id: "p-04", name: "Oren Bell", age: 26, department: "Orthopedics", status: "Outpatient", initials: "OB", bp: "116/74", heartRate: 65, temp: "36.7", doctor: "Dr. Remy Sol", lastVisit: "07 Sep 2026" },
    { id: "p-05", name: "Kira Moss", age: 63, department: "Neurology", status: "Discharged", initials: "KM", bp: "126/80", heartRate: 74, temp: "36.5", doctor: "Dr. Tali North", lastVisit: "21 Nov 2026" },
    { id: "p-06", name: "Dara Finch", age: 38, department: "Labs", status: "Outpatient", initials: "DF", bp: "120/78", heartRate: 70, temp: "36.9", doctor: "Dr. Jules Arden", lastVisit: "12 Nov 2026" },
  ],
  appointments: [
    { id: "a-01", time: "09:30", patient: "Mira Vale", doctor: "Dr. Amara Vale", department: "Cardiology", status: "Waiting" },
    { id: "a-02", time: "10:15", patient: "Niko Reed", doctor: "Dr. Ellis Rowan", department: "General", status: "Waiting" },
    { id: "a-03", time: "11:00", patient: "Lena Wren", doctor: "Dr. Noa Quinn", department: "Emergency", status: "In consultation" },
    { id: "a-04", time: "13:45", patient: "Oren Bell", doctor: "Dr. Remy Sol", department: "Orthopedics", status: "Waiting" },
    { id: "a-05", time: "14:30", patient: "Kira Moss", doctor: "Dr. Tali North", department: "Neurology", status: "Done" },
  ],
  appointmentStates: ["Waiting", "In consultation", "Done"],
  honestNote:
    "Showcase preview only: demo data, not connected to a deployed clinical database.",
};

const SPRING = { type: "spring", stiffness: 300, damping: 30 };

function pointsForSparkline(values) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const spread = max - min || 1;
  return values
    .map((value, index) => {
      const x = 2 + (index * 76) / (values.length - 1);
      const y = 24 - ((value - min) / spread) * 19;
      return `${x},${y}`;
    })
    .join(" ");
}

function CountUp({ value, reducedMotion }) {
  const [count, setCount] = useState(reducedMotion ? value : 0);

  useEffect(() => {
    if (reducedMotion) {
      setCount(value);
      return undefined;
    }

    setCount(0);
    const controls = animate(0, value, {
      duration: 0.35,
      onUpdate: (current) => setCount(Math.round(current)),
    });
    return () => controls.stop();
  }, [reducedMotion, value]);

  return <span>{String(count).padStart(2, "0")}</span>;
}

function StatTile({ stat, reducedMotion }) {
  const Icon = stat.icon;

  return (
    <div
      className="relative min-w-0 overflow-hidden rounded-lg border p-2.5"
      style={{
        borderColor: "var(--glass-border)",
        backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, var(--theme-bg-darkest))",
      }}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted) sm:text-[9px]">
          {stat.label}
        </span>
        <Icon size={13} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
      </div>
      <strong className="mt-1 block font-display text-lg font-bold leading-none text-(--text-primary) sm:text-xl">
        <CountUp value={stat.value} reducedMotion={reducedMotion} />
      </strong>
      <svg viewBox="0 0 80 28" aria-hidden="true" className="mt-1 h-5 w-full">
        <polyline
          points={pointsForSparkline(stat.spark)}
          fill="none"
          stroke="var(--theme-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
        />
      </svg>
    </div>
  );
}

function AppointmentChart({ reducedMotion }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const localHour = new Date().getHours();
  const currentHour = localHour >= 8 && localHour < 20 ? localHour - 8 : -1;
  const baseline = 126;
  const chartHeight = 88;
  const hovered = hoveredIndex === null ? null : DEMO_DATA.appointmentHours[hoveredIndex];

  return (
    <section
      className="relative flex min-h-0 flex-1 flex-col rounded-xl border p-3"
      style={{
        borderColor: "var(--glass-border)",
        backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 64%, transparent)",
      }}
      aria-label="Appointment load by hour"
    >
      <div className="mb-1 flex items-center justify-between">
        <h4 className="font-mono text-[9px] font-semibold text-(--text-secondary)">Appointment load</h4>
        <span className="font-mono text-[8px] text-(--text-muted)">8 AM — 8 PM</span>
      </div>
      <div className="relative min-h-0 flex-1">
        <svg
          viewBox="0 0 600 154"
          preserveAspectRatio="none"
          role="img"
          aria-label="12 hourly appointment counts from 8 AM to 8 PM"
          className="h-full min-h-[92px] w-full"
        >
          {[40, 82, 126].map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2="584"
              y2={y}
              stroke="var(--glass-border)"
              strokeWidth="1"
            />
          ))}
          {DEMO_DATA.appointmentHours.map((slot, index) => {
            const x = 28 + index * 46;
            const height = (slot.value / 100) * chartHeight;
            const highlighted = index === currentHour;
            return (
              <g
                key={slot.hour}
                tabIndex="0"
                role="img"
                aria-label={`${slot.hour}: ${slot.value} appointments`}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className="outline-none"
              >
                <title>{`${slot.hour}: ${slot.value} appointments`}</title>
                <motion.rect
                  x={x}
                  width="25"
                  rx="4"
                  fill={highlighted ? "var(--theme-secondary)" : "var(--theme-primary)"}
                  opacity={highlighted ? 1 : 0.62}
                  initial={reducedMotion ? false : { y: baseline, height: 0 }}
                  animate={{ y: baseline - height, height }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.27, delay: index * 0.009, ease: "easeOut" }
                  }
                  style={{
                    filter: highlighted
                      ? "drop-shadow(0 0 6px color-mix(in srgb, var(--theme-secondary) 55%, transparent))"
                      : "none",
                  }}
                />
                <text
                  x={x + 12.5}
                  y="148"
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontFamily="var(--font-mono)"
                  fontSize="9"
                >
                  {index % 2 === 0 || index === 11 ? slot.hour : ""}
                </text>
              </g>
            );
          })}
          <text x="584" y="148" textAnchor="end" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="9">
            8p
          </text>
        </svg>
        <AnimatePresence>
          {hovered && (
            <motion.div
              key={hovered.hour}
              initial={reducedMotion ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
              role="status"
              className="pointer-events-none absolute right-1 top-1 rounded-md border px-2 py-1 font-mono text-[8px] text-(--text-secondary)"
              style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}
            >
              {hovered.hour} · {hovered.value} appointments
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function OverviewTab({ reducedMotion }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      <div className="grid shrink-0 grid-cols-2 gap-2 xl:grid-cols-4">
        {DEMO_DATA.stats.map((stat) => (
          <StatTile key={stat.label} stat={stat} reducedMotion={reducedMotion} />
        ))}
      </div>
      <AppointmentChart reducedMotion={reducedMotion} />
      <div
        className="shrink-0 rounded-lg border px-3 py-2.5"
        style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 64%, transparent)" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <h4 className="font-mono text-[9px] font-semibold text-(--text-secondary)">Department load</h4>
          <span className="font-mono text-[8px] text-(--text-muted)">live capacity</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {DEMO_DATA.departments.map((department) => (
            <div key={department.name} className="min-w-0">
              <div className="mb-1 flex items-center justify-between gap-1 font-mono text-[8px] text-(--text-muted)">
                <span>{department.name}</span>
                <span>{department.load}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--glass-border)" }}>
                <motion.div
                  initial={reducedMotion ? false : { width: 0 }}
                  animate={{ width: `${department.load}%` }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.32 }}
                  className="h-full rounded-full bg-(--theme-primary)"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PatientDetail({ patient, onBack, reducedMotion }) {
  const vitals = [
    { label: "Blood pressure", value: patient.bp },
    { label: "Heart rate", value: `${patient.heartRate} bpm` },
    { label: "Temperature", value: `${patient.temp}°C` },
  ];

  return (
    <motion.section
      key={patient.id}
      initial={reducedMotion ? false : { opacity: 0, x: 28 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.28 }}
      className="absolute inset-0 z-10 flex min-h-0 flex-col overflow-hidden"
      style={{ backgroundColor: "var(--theme-bg-darkest)" }}
      aria-label={`${patient.name} patient details`}
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex w-fit items-center gap-1.5 font-mono text-[9px] text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
      >
        <ArrowLeft size={12} aria-hidden="true" /> Patient records
      </button>
      <div className="flex items-center gap-3 border-b pb-3" style={{ borderColor: "var(--glass-border)" }}>
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border font-display text-sm font-bold text-(--theme-primary-light)"
          style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 42%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 12%, transparent)" }}
        >
          {patient.initials}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-bold text-(--text-primary)">{patient.name}</h3>
          <p className="font-mono text-[9px] text-(--text-muted)">{patient.age} years · {patient.department}</p>
        </div>
        <StatusChip status={patient.status} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {vitals.map((vital) => (
          <div
            key={vital.label}
            className="rounded-lg border p-2"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}
          >
            <span className="block font-mono text-[7px] uppercase text-(--text-muted)">{vital.label}</span>
            <motion.strong
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.25 }}
              className="mt-1 block whitespace-nowrap font-display text-[11px] text-(--text-primary)"
            >
              {vital.value}
            </motion.strong>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { label: "Assigned doctor", value: patient.doctor },
          { label: "Last visit", value: patient.lastVisit },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border p-2.5" style={{ borderColor: "var(--glass-border)" }}>
            <span className="block font-mono text-[8px] uppercase text-(--text-muted)">{item.label}</span>
            <span className="mt-1 block truncate text-[10px] font-semibold text-(--text-secondary)">{item.value}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

function StatusChip({ status }) {
  const tone = status === "Admitted" || status === "In consultation"
    ? "var(--theme-primary-light)"
    : status === "Discharged" || status === "Done"
      ? "var(--theme-secondary-light)"
      : "var(--text-secondary)";

  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full border px-2 py-1 font-mono text-[8px] leading-none"
      style={{
        borderColor: "color-mix(in srgb, var(--theme-primary) 25%, var(--glass-border))",
        color: tone,
        backgroundColor: "color-mix(in srgb, var(--theme-primary) 6%, transparent)",
      }}
    >
      {status}
    </span>
  );
}

function PatientsTab({ filter, setFilter, selectedPatient, setSelectedPatient, reducedMotion, onInteract }) {
  const patients = DEMO_DATA.patients.filter((patient) => (
    filter === "All" || patient.status === filter
  ));

  return (
    <div className="relative h-full min-h-0">
      <AnimatePresence mode="wait" initial={false}>
        {selectedPatient ? (
          <PatientDetail
            key={selectedPatient.id}
            patient={selectedPatient}
            reducedMotion={reducedMotion}
            onBack={() => {
              onInteract();
              setSelectedPatient(null);
            }}
          />
        ) : (
          <motion.div
            key="patient-list"
            initial={reducedMotion ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.22 }}
            className="flex h-full min-h-0 flex-col"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-(--text-primary)">Patient records</h3>
              <div className="flex gap-1" role="group" aria-label="Filter patient records">
                {DEMO_DATA.patientFilters.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={filter === item}
                    onClick={() => {
                      onInteract();
                      setFilter(item);
                    }}
                    className="rounded-full border px-2 py-1 font-mono text-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
                    style={{
                      borderColor: filter === item ? "var(--theme-primary)" : "var(--glass-border)",
                      color: filter === item ? "var(--theme-primary-light)" : "var(--text-muted)",
                      backgroundColor: filter === item ? "color-mix(in srgb, var(--theme-primary) 10%, transparent)" : "transparent",
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden rounded-lg border" style={{ borderColor: "var(--glass-border)" }}>
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)" style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}>
                    <th scope="col" className="px-2 py-2 font-medium">Patient</th>
                    <th scope="col" className="w-10 px-1 py-2 font-medium">Age</th>
                    <th scope="col" className="w-[28%] px-1 py-2 font-medium">Department</th>
                    <th scope="col" className="w-[25%] px-1 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr
                      key={patient.id}
                      tabIndex="0"
                      aria-label={`Open ${patient.name}, ${patient.status}`}
                      onClick={() => {
                        onInteract();
                        setSelectedPatient(patient);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onInteract();
                          setSelectedPatient(patient);
                        }
                      }}
                      className="cursor-pointer border-t outline-none focus-visible:bg-(--theme-bg-dark)"
                      style={{ borderColor: "var(--glass-border)" }}
                    >
                      <td className="truncate px-2 py-2 text-[9px] font-semibold text-(--text-secondary)">{patient.name}</td>
                      <td className="px-1 py-2 font-mono text-[8px] text-(--text-muted)">{patient.age}</td>
                      <td className="truncate px-1 py-2 text-[8px] text-(--text-muted)">{patient.department}</td>
                      <td className="px-1 py-2"><StatusChip status={patient.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AppointmentsTab({ appointments, setAppointments, onInteract }) {
  const counts = {
    Waiting: appointments.filter((item) => item.status === "Waiting").length,
    "In consultation": appointments.filter((item) => item.status === "In consultation").length,
    Done: appointments.filter((item) => item.status === "Done").length,
  };

  const advance = (appointmentId) => {
    onInteract();
    setAppointments((current) => current.map((item) => {
      if (item.id !== appointmentId) return item;
      const index = DEMO_DATA.appointmentStates.indexOf(item.status);
      return { ...item, status: DEMO_DATA.appointmentStates[Math.min(index + 1, DEMO_DATA.appointmentStates.length - 1)] };
    }));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-(--text-primary)">Appointment queue</h3>
        <div className="flex flex-wrap gap-1">
          <span className="rounded-full border px-1.5 py-1 font-mono text-[7px] text-(--text-secondary)" style={{ borderColor: "var(--glass-border)" }}>
            Waiting {counts.Waiting}
          </span>
          <span className="rounded-full border px-1.5 py-1 font-mono text-[7px] text-(--theme-primary-light)" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 35%, var(--glass-border))" }}>
            In progress {counts["In consultation"]}
          </span>
          <span className="rounded-full border px-1.5 py-1 font-mono text-[7px] text-(--theme-secondary-light)" style={{ borderColor: "color-mix(in srgb, var(--theme-secondary) 35%, var(--glass-border))" }}>
            Done {counts.Done}
          </span>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 content-start gap-1.5 overflow-hidden">
        <AnimatePresence initial={false}>
          {appointments.map((appointment) => {
            const done = appointment.status === "Done";
            return (
              <motion.div
                layout
                key={appointment.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={SPRING}
                className="flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2"
                style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 60%, transparent)" }}
              >
                <span className="w-9 shrink-0 font-mono text-[8px] text-(--theme-primary-light)">{appointment.time}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[9px] font-semibold text-(--text-secondary)">{appointment.patient}</p>
                  <p className="truncate font-mono text-[7px] text-(--text-muted)">{appointment.doctor} · {appointment.department}</p>
                </div>
                <StatusChip status={appointment.status} />
                <button
                  type="button"
                  onClick={() => advance(appointment.id)}
                  disabled={done}
                  aria-label={done ? `${appointment.patient} appointment complete` : `Advance ${appointment.patient} appointment`}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 font-mono text-[8px] text-(--text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) disabled:cursor-default disabled:opacity-40"
                  style={{
                    borderColor: done ? "var(--glass-border)" : "color-mix(in srgb, var(--theme-primary) 42%, var(--glass-border))",
                    backgroundColor: done ? "transparent" : "color-mix(in srgb, var(--theme-primary) 8%, transparent)",
                  }}
                >
                  {done ? <Check size={11} aria-hidden="true" /> : <ChevronRight size={11} aria-hidden="true" />}
                  {done ? "Done" : appointment.status === "Waiting" ? "Start" : "Finish"}
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function CareBoard({ reducedMotion, onInteract, hasInteracted }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [activeRole, setActiveRole] = useState("Admin");
  const [filter, setFilter] = useState("All");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [appointments, setAppointments] = useState(DEMO_DATA.appointments);
  const tabButtons = useRef([]);
  const role = DEMO_DATA.roles.find((item) => item.id === activeRole) ?? DEMO_DATA.roles[0];
  const availableTabs = DEMO_DATA.tabs.filter((tab) => role.tabs.includes(tab.id));

  useEffect(() => {
    if (!role.tabs.includes(activeTab)) setActiveTab(role.tabs[0]);
    setSelectedPatient(null);
  }, [activeRole]);

  useEffect(() => {
    if (reducedMotion || hasInteracted) return undefined;
    const timer = window.setTimeout(() => {
      setActiveTab((current) => {
        const index = availableTabs.findIndex((tab) => tab.id === current);
        return availableTabs[(index + 1) % availableTabs.length].id;
      });
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [activeTab, activeRole, hasInteracted, reducedMotion]);

  const handleTabKeyDown = (event, index) => {
    const direction = event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0;
    if (!direction) return;
    event.preventDefault();
    const nextIndex = (index + direction + availableTabs.length) % availableTabs.length;
    setActiveTab(availableTabs[nextIndex].id);
    tabButtons.current[availableTabs[nextIndex].id]?.focus();
    onInteract();
  };

  return (
    <div
      className="mediflowDashboard relative flex h-full min-h-[520px] min-w-0 flex-col overflow-hidden rounded-2xl border xl:min-h-0"
      style={{
        borderColor: "color-mix(in srgb, var(--theme-primary) 24%, var(--glass-border))",
        background: "linear-gradient(145deg, color-mix(in srgb, var(--theme-bg-darker) 92%, var(--theme-primary) 8%), var(--theme-bg-darkest))",
        boxShadow: "inset 0 1px 0 color-mix(in srgb, var(--theme-primary) 12%, transparent), 0 12px 40px color-mix(in srgb, var(--theme-bg-darkest) 45%, transparent)",
      }}
    >
      <header className="flex h-11 shrink-0 items-center gap-3 border-b px-3 sm:px-4" style={{ borderColor: "var(--glass-border)" }}>
        <span className="relative grid h-2.5 w-2.5 shrink-0 place-items-center" aria-label="Workspace secure">
          <span className="absolute h-full w-full animate-ping rounded-full bg-(--theme-primary) opacity-30 motion-reduce:animate-none" />
          <span className="relative h-1.5 w-1.5 rounded-full bg-(--theme-primary-light)" />
        </span>
        <span className="min-w-0 truncate font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-secondary) sm:text-[9px]">
          careboard / secure workspace
        </span>
        <div
          aria-hidden="true"
          className="ml-auto hidden min-w-0 max-w-32 flex-1 items-center gap-1.5 rounded-md border px-2 py-1 sm:flex"
          style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 60%, transparent)" }}
        >
          <Search size={11} className="text-(--text-muted)" />
          <span className="truncate font-mono text-[8px] text-(--text-muted)">Search records</span>
        </div>
        <svg viewBox="0 0 76 24" aria-label="Heartbeat activity" className="h-6 w-[68px] shrink-0">
          <motion.path
            d="M1 13 H17 L23 13 L28 5 L34 20 L40 9 L45 13 H56 L60 11 L64 13 H75"
            fill="none"
            stroke="var(--theme-primary-light)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reducedMotion ? false : { pathLength: 0 }}
            animate={reducedMotion ? { pathLength: 1 } : { pathLength: [0, 1] }}
            transition={reducedMotion ? { duration: 0 } : { duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </svg>
      </header>

      <div className="relative grid min-h-0 flex-1 grid-cols-[3rem_minmax(0,1fr)]">
        <aside
          className="relative flex flex-col items-center gap-2 border-r px-1.5 py-3"
          style={{
            borderColor: "var(--glass-border)",
            backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 64%, transparent)",
          }}
        >
          <div className="mb-1 font-mono text-[7px] uppercase tracking-widest text-(--text-muted)">Menu</div>
          <div className="flex w-full flex-col gap-1" role="tablist" aria-label="CareBoard sections" aria-orientation="vertical">
            {DEMO_DATA.tabs.map((tab, index) => {
              const Icon = tab.icon;
              const enabled = role.tabs.includes(tab.id);
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(element) => { tabButtons.current[tab.id] = element; }}
                  type="button"
                  role="tab"
                  aria-label={`${tab.label}${enabled ? "" : " (locked for this role)"}`}
                  aria-selected={selected}
                  aria-disabled={!enabled}
                  disabled={!enabled}
                  tabIndex={selected ? 0 : -1}
                  title={enabled ? tab.label : `${tab.label} · restricted for ${role.label}`}
                  onClick={() => {
                    if (!enabled) return;
                    onInteract();
                    setActiveTab(tab.id);
                    setSelectedPatient(null);
                  }}
                  onKeyDown={(event) => handleTabKeyDown(event, availableTabs.findIndex((item) => item.id === tab.id))}
                  className="relative grid h-9 w-full place-items-center rounded-lg border text-(--text-muted) outline-none transition focus-visible:ring-2 focus-visible:ring-(--theme-primary-light) disabled:cursor-not-allowed"
                >
                  {selected && (
                    <motion.span
                      layoutId="careboard-active-tab"
                      className="absolute inset-0 rounded-lg border"
                      transition={reducedMotion ? { duration: 0 } : SPRING}
                      style={{
                        borderColor: "color-mix(in srgb, var(--theme-primary) 50%, var(--glass-border))",
                        backgroundColor: "color-mix(in srgb, var(--theme-primary) 12%, var(--theme-bg-darkest))",
                        boxShadow: "inset 0 0 14px color-mix(in srgb, var(--theme-primary) 8%, transparent)",
                      }}
                    />
                  )}
                  <Icon
                    size={15}
                    className="relative z-10"
                    style={{ color: selected ? "var(--theme-primary-light)" : enabled ? "var(--text-tertiary)" : "var(--text-muted)" }}
                    aria-hidden="true"
                  />
                  {!enabled && (
                    <LockKeyhole
                      size={8}
                      className="absolute bottom-1 right-1 text-(--text-muted)"
                      aria-hidden="true"
                    />
                  )}
                  <span className="sr-only">{tab.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-auto grid h-8 w-8 place-items-center rounded-lg border text-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>
            <ShieldCheck size={14} aria-hidden="true" />
          </div>
        </aside>

        <main
          className="relative min-h-0 min-w-0 overflow-hidden p-2.5 sm:p-3"
          style={{
            backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 10%, transparent) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-[7px] uppercase tracking-[0.15em] text-(--text-muted)">Care operations / demo</p>
              <h2 className="font-display truncate text-sm font-bold text-(--text-primary)">
                {DEMO_DATA.tabs.find((tab) => tab.id === activeTab)?.label}
              </h2>
            </div>
            <span className="shrink-0 rounded-full border px-2 py-1 font-mono text-[8px] text-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>
              {role.label} view
            </span>
          </div>
          <div className="relative h-[calc(100%-2.5rem)] min-h-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={reducedMotion ? false : { opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.26 }}
                className="absolute inset-0"
              >
                {activeTab === "overview" && <OverviewTab reducedMotion={reducedMotion} />}
                {activeTab === "patients" && (
                  <PatientsTab
                    filter={filter}
                    setFilter={setFilter}
                    selectedPatient={selectedPatient}
                    setSelectedPatient={setSelectedPatient}
                    reducedMotion={reducedMotion}
                    onInteract={onInteract}
                  />
                )}
                {activeTab === "appointments" && (
                  <AppointmentsTab
                    appointments={appointments}
                    setAppointments={setAppointments}
                    onInteract={onInteract}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <footer
        className="flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-1.5 sm:px-4"
        style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 72%, transparent)" }}
      >
        <span className="inline-flex items-center gap-1.5 font-mono text-[8px] text-(--text-muted)">
          <ShieldCheck size={11} className="text-(--theme-primary-light)" aria-hidden="true" />
          Role: <strong className="font-semibold text-(--text-secondary)">{role.label}</strong>
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Switch dashboard role">
          {DEMO_DATA.roles.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={activeRole === item.id}
              onClick={() => {
                onInteract();
                setActiveRole(item.id);
              }}
              className="rounded-md border px-2 py-1 font-mono text-[8px] outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary-light)"
              style={{
                borderColor: activeRole === item.id ? "color-mix(in srgb, var(--theme-primary) 45%, var(--glass-border))" : "transparent",
                color: activeRole === item.id ? "var(--theme-primary-light)" : "var(--text-muted)",
                backgroundColor: activeRole === item.id ? "color-mix(in srgb, var(--theme-primary) 8%, transparent)" : "transparent",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}

export default function HospitalCard() {
  const reducedMotion = useReducedMotion() ?? false;
  const [hasInteracted, setHasInteracted] = useState(false);

  const markInteracted = () => {
    if (hasInteracted) return;
    setHasInteracted(true);
  };

  return (
    <article
      className="relative grid min-w-0 overflow-hidden rounded-2xl border p-3 sm:p-4 xl:h-full xl:min-h-0 xl:grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] xl:gap-5"
      style={{
        borderColor: "color-mix(in srgb, var(--theme-primary) 24%, var(--glass-border))",
        background: "linear-gradient(145deg, color-mix(in srgb, var(--theme-bg-darker) 92%, var(--theme-primary) 8%), var(--theme-bg-darkest))",
        boxShadow: "inset 0 1px 0 color-mix(in srgb, var(--theme-primary) 12%, transparent)",
      }}
      onClick={markInteracted}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 12%, transparent) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          maskImage: "linear-gradient(120deg, var(--text-white), transparent 62%)",
        }}
      />

      <section className="relative z-10 flex min-w-0 flex-col justify-between gap-5 py-1 xl:h-full xl:min-h-0 xl:gap-3 xl:pb-0 xl:pt-2">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-(--theme-primary-light) sm:text-[10px]">
            {DEMO_DATA.tag}
          </p>
          <h3 className="font-display mt-3 text-xl font-bold leading-tight tracking-tight text-(--text-white) sm:text-2xl">
            {DEMO_DATA.title}
          </h3>
          <p className="mt-3 max-w-md text-[11px] leading-relaxed text-(--text-secondary) sm:text-xs">
            {DEMO_DATA.description}
          </p>
          <p className="mt-3 border-l-2 border-(--theme-primary) pl-2.5 font-mono text-[9px] leading-relaxed text-(--theme-primary-light) sm:text-[10px]">
            {DEMO_DATA.hint}
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5" aria-label="Technology stack">
            {DEMO_DATA.technologies.map((technology) => (
              <span
                key={technology}
                className="rounded-full border px-2 py-1 font-mono text-[8px] leading-none text-(--text-secondary) sm:text-[9px]"
                style={{
                  borderColor: "color-mix(in srgb, var(--theme-primary) 25%, var(--glass-border))",
                  backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)",
                }}
              >
                {technology}
              </span>
            ))}
          </div>
          <div>
            <h4 className="mb-2 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-(--text-secondary)">
              What this build covers
            </h4>
            <ul className="grid gap-2">
              {DEMO_DATA.coverage.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="flex items-center gap-2 font-mono text-[9px] text-(--text-secondary)">
                    <Icon size={13} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
                    {item.label}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 xl:gap-5">
          <div
            className="flex items-start gap-2.5 rounded-lg border px-2.5 py-2 font-mono text-[8px] leading-relaxed text-(--text-muted) sm:text-[9px]"
            style={{
              borderColor: "color-mix(in srgb, var(--theme-secondary) 28%, var(--glass-border))",
              backgroundColor: "color-mix(in srgb, var(--theme-secondary) 5%, transparent)",
            }}
          >
            <ShieldCheck size={13} className="mt-0.5 shrink-0 text-(--theme-secondary-light)" aria-hidden="true" />
            <span>{DEMO_DATA.honestNote}</span>
          </div>
        </div>
      </section>

      <CareBoard reducedMotion={reducedMotion} onInteract={markInteracted} hasInteracted={hasInteracted} />
    </article>
  );
}
