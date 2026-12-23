// Layout settings (try changing these later and see what happens!)
const SEAT_SPACING = 34; // distance between seats along an arc
const AISLE = 26;        // half the width of the middle aisle
const FIRST_ROW_RADIUS = 120;
const ROW_GAP = 40;
const CX = 280;          // center of the fan (x)
const CY = 50;           // center of the fan (y), where the screen is
const VIEW_W = 560;
const VIEW_H = 490;

// Colors for each seat state: [light top, dark bottom] for the cushion and the back
const PALETTE = {
  available: { top: "#7384b3", bottom: "#46537a", backTop: "#3d4868", backBottom: "#2c3550" },
  premium: { top: "#f3cd6a", bottom: "#c28f1d", backTop: "#9a7116", backBottom: "#745310" },
  selected: { top: "#ff7a7e", bottom: "#e5484d", backTop: "#b8303a", backBottom: "#8c2229" },
  booked: { top: "#2b3042", bottom: "#202533", backTop: "#1a1e2a", backBottom: "#141720" },
  held: { top: "#8a6a3a", bottom: "#5e4524", backTop: "#4a361c", backBottom: "#33250f" },
};

function seatState(seat, isSelected) {
  if (seat.booked) return "booked";
  if (isSelected) return "selected";
  if (seat.held_by_other) return "held";
  return seat.seat_type === "premium" ? "premium" : "available";
}

export default function SeatMap({ seats, selected, onToggle, seatLabel, seatPrice }) {
  // Group seats by row: { A: [...], B: [...] }
  const rows = {};
  for (const seat of seats) {
    if (!rows[seat.row_label]) rows[seat.row_label] = [];
    rows[seat.row_label].push(seat);
  }
  const rowEntries = Object.entries(rows).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="seat-map-wrap">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="seat-svg"
        role="group"
        aria-label="Seat map"
      >
        <defs>
          {Object.entries(PALETTE).map(([name, c]) => (
            <g key={name}>
              <linearGradient id={`cushion-${name}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.top} />
                <stop offset="100%" stopColor={c.bottom} />
              </linearGradient>
              <linearGradient id={`back-${name}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.backTop} />
                <stop offset="100%" stopColor={c.backBottom} />
              </linearGradient>
            </g>
          ))}
        </defs>

        {/* The cinema screen */}
        <path d="M 150 42 Q 280 6 410 42" className="screen-glow" />
        <path d="M 150 42 Q 280 6 410 42" className="screen-curve" />
        <text x={CX} y="66" className="screen-text">SCREEN</text>

        {/* The seats */}
        {rowEntries.map(([rowLabel, rowSeatsRaw], rowIndex) => {
          const rowSeats = [...rowSeatsRaw].sort((a, b) => a.seat_number - b.seat_number);
          const radius = FIRST_ROW_RADIUS + rowIndex * ROW_GAP;
          const half = Math.ceil(rowSeats.length / 2);

          return (
            <g key={rowLabel}>
              {/* Row letter in the middle aisle */}
              <text x={CX} y={CY + radius} className="row-letter">{rowLabel}</text>

              {rowSeats.map((seat, i) => {
                // Left half or right half? How far from the aisle?
                const onLeft = i < half;
                const stepsFromAisle = onLeft ? half - 1 - i : i - half;
                const angle =
                  ((onLeft ? -1 : 1) * (AISLE + stepsFromAisle * SEAT_SPACING)) / radius;

                const x = CX + radius * Math.sin(angle);
                const y = CY + radius * Math.cos(angle);
                const degrees = (angle * 180) / Math.PI;

                const isSelected = selected.includes(seat.id);
                const state = seatState(seat, isSelected);
                const label = seatLabel(seat);
                const unavailable = seat.booked || seat.held_by_other;
                const description = seat.booked
                  ? `${label} (booked)`
                  : seat.held_by_other
                  ? `${label} (held by someone else)`
                  : `${label} · Rs. ${seatPrice(seat)}`;

                return (
                  <g
                    key={seat.id}
                    transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-degrees).toFixed(1)})`}
                    className={`seat3d ${state}`}
                    role="button"
                    tabIndex={unavailable ? -1 : 0}
                    aria-label={description}
                    aria-pressed={isSelected}
                    aria-disabled={unavailable}
                    onClick={() => onToggle(seat)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggle(seat);
                      }
                    }}
                  >
                    <title>{description}</title>
                    <g className="seat-body" style={{ animationDelay: `${rowIndex * 70 + i * 14}ms` }}>
                      <ellipse cx="0" cy="13" rx="12" ry="3" fill="#000" opacity="0.35" />
                      <rect x="-14" y="-8" width="5" height="17" rx="2.5" fill={`url(#back-${state})`} />
                      <rect x="9" y="-8" width="5" height="17" rx="2.5" fill={`url(#back-${state})`} />
                      <rect x="-11" y="1" width="22" height="11" rx="5" fill={`url(#back-${state})`} />
                      <rect className="cushion" x="-9" y="-10" width="18" height="14" rx="4.5" fill={`url(#cushion-${state})`} />
                      <rect x="-6" y="-8" width="12" height="2" rx="1" fill="#fff" opacity="0.22" />
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}