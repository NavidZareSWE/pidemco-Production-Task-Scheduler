type TimelineBarProps = {
  startHour: number;
  endHour: number;
  totalHours: number;
  color: string;
};

export default function TimelineBar({
  startHour,
  endHour,
  totalHours,
  color,
}: TimelineBarProps) {
  const duration = Math.max(endHour - startHour, 0);
  const startPercent = totalHours ? (startHour / totalHours) * 100 : 0;
  const widthPercent = totalHours ? (duration / totalHours) * 100 : 0;
  const clampedWidth = Math.min(Math.max(widthPercent, 3), 100 - startPercent);

  return (
    <div className="flex w-full min-w-24 flex-col gap-1.5">
      <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-slate-800">
        {startHour}h – {endHour}h
      </span>
      <div
        className="relative h-1.75 w-full overflow-hidden rounded-full bg-slate-200/80"
        aria-hidden="true"
      >
        <div
          className="absolute inset-y-0 rounded-full"
          style={{
            left: `${startPercent}%`,
            width: `${clampedWidth}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}
