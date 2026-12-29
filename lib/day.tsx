import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { addDays, localDate } from '@/shared/health.ts';

type DayCtx = { date: string; today: string; setDate: (d: string) => void };
const Ctx = createContext<DayCtx | null>(null);

/** The day being viewed is shared by every tab. Rolls over when the app is reopened after midnight. */
export function DayProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(localDate);
  const [date, setDate] = useState(today);
  useEffect(() => {
    const check = () => {
      const now = localDate();
      if (now === today) return;
      setToday(now);
      setDate((d) => (d === today ? now : d));
    };
    const sub = AppState.addEventListener('change', check);
    const timer = setInterval(check, 60_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [today]);
  return <Ctx value={{ date, today, setDate }}>{children}</Ctx>;
}
export function useDay() {
  const v = use(Ctx);
  if (!v) throw new Error('useDay needs DayProvider');
  return v;
}

export function dayLabel(date: string, today: string) {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  return new Date(date + 'T12:00:00').toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });
}
