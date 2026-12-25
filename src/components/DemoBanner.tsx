/**
 * Shown at the top of every page when DEMO_MODE=true.
 * It tells visitors plainly that this is a demo and that payments are simulated.
 */
export default function DemoBanner() {
  return (
    <div
      role="note"
      aria-label="Demo notice"
      className="relative z-[60] border-b border-amber-300/25 bg-amber-400/[0.12] px-3 py-2 text-center text-[11px] font-semibold leading-relaxed text-amber-50 sm:text-xs"
    >
      <strong className="font-extrabold uppercase tracking-wide text-amber-200">Live demo.</strong>{" "}
      This is a demo site. Shows, clips, sales and logins are sample data. Payments are simulated and no card is charged.
    </div>
  );
}
