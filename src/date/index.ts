function isSameDay(date: Date, current: Date): boolean {
  return (
    date.getFullYear() === current.getFullYear() &&
    date.getMonth() === current.getMonth() &&
    date.getDate() === current.getDate()
  );
}

function startOfWeek(date: Date): number {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - start.getDay());
  return start.getTime();
}

export function formatRelativeDate(
  timestamp: number,
  now = Date.now(),
): string {
  const date = new Date(timestamp);
  const current = new Date(now);
  const seconds = Math.floor(Math.abs(now - timestamp) / 1000);
  if (seconds < 60) return "now";

  if (isSameDay(date, current)) {
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    return `${Math.floor(seconds / 3600)}h`;
  }

  const yesterday = new Date(current);
  yesterday.setDate(current.getDate() - 1);
  if (isSameDay(date, yesterday)) return "1d";

  if (startOfWeek(date) === startOfWeek(current)) {
    const weekday = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
    }).format(date);
    const day = new Intl.DateTimeFormat("en-US", {
      day: "numeric",
    }).format(date);
    return `${weekday} ${day}`;
  }

  if (date.getFullYear() === current.getFullYear() || seconds < 7_776_000) {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", { year: "numeric" }).format(date);
}
