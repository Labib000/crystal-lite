import { faCircleCheck, faUser, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { scoreTone } from "@/components/reviews/ScoreChips";
import { Icon } from "@/components/ui/Icon";
import { AREA_COLOURS } from "@/lib/colours";

// a made-up review, drawn in plain HTML - it's decoration, so screen readers skip it
const lines = {
  output_quality: [3, 3.5, 4, 4, 4, 4.5],
  attendance: [2, 2, 3, 3, 3.5, 4],
  teamwork: [3.5, 4, 4, 4, 4.5, 4.5],
};

function path(values: number[]) {
  return values.map((v, i) => `${i === 0 ? "M" : "L"}${(i * 400) / 5},${80 - ((v - 1) / 4) * 70}`).join(" ");
}

export function Preview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none">
      <div className="absolute -inset-4 rounded-[2rem] bg-white/5 blur-xl" />
      <div className="relative rounded-2xl bg-white p-5 text-left text-gray-900 shadow-2xl shadow-black/30">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-violet-500 to-indigo-600 text-sm text-white">
            <Icon icon={faUser} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Employee</p>
            <p className="truncate text-xs text-gray-500">Warehouse · Dec</p>
          </div>
          <span className="flex gap-1">
            {[
              ["Q", 4],
              ["A", 4],
              ["T", 5],
            ].map(([k, v]) => (
              <span key={k} className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${scoreTone(v as number)}`}>
                {k} {v}
              </span>
            ))}
          </span>
        </div>

        <svg viewBox="-6 2 412 82" className="mt-4 h-auto w-full overflow-visible">
          {[1, 2, 3, 4, 5].map((v) => (
            <line key={v} x1="0" x2="400" y1={80 - ((v - 1) / 4) * 70} y2={80 - ((v - 1) / 4) * 70} stroke="#eef0f4" />
          ))}
          {(Object.keys(lines) as (keyof typeof lines)[]).map((k) => (
            <g key={k}>
              <path d={path(lines[k])} fill="none" stroke={AREA_COLOURS[k]} strokeWidth="3" strokeLinejoin="round" />
              <circle cx="400" cy={80 - ((lines[k][5] - 1) / 4) * 70} r="5" fill={AREA_COLOURS[k]} stroke="#fff" strokeWidth="2" />
            </g>
          ))}
        </svg>

        <div className="mt-3 rounded-xl bg-sky-50 p-3 ring-1 ring-sky-100">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-navy-light uppercase">
            <Icon icon={faWandMagicSparkles} className="text-[10px]" />
            AI draft
          </p>
          <p className="mt-1 text-xs leading-relaxed text-gray-700">
            Attendance is up for the third month running, and you&apos;ve been a big help to the new pickers. Keep the early starts going.
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2.5">
          <span className="min-w-0 truncate text-xs text-gray-700">Goal: no late starts in December</span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-green-200 ring-inset">
            <Icon icon={faCircleCheck} className="text-[10px]" />
            Met
          </span>
        </div>
      </div>
    </div>
  );
}
