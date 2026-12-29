import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { toast } from '@/components/toast';
import type { RangeSummary } from '@/shared/health.ts';
import type { ChatMessage, Day, DayStat, Food, Insight, Me, Meal, MealIdea, Workout } from '@/shared/types.ts';

const web = Platform.OS === 'web';
// The production web build is served by the API itself, so it uses relative URLs.
const BASE = process.env.EXPO_PUBLIC_API_URL ?? (web && !__DEV__ ? '' : 'http://localhost:3000');
const KEY = 'session';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

let token: string | null | undefined;
async function getToken() {
  if (web) return null; // browsers use an HttpOnly cookie
  if (token === undefined) token = await SecureStore.getItemAsync(KEY);
  return token;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
export async function api<T = unknown>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  const t = await getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: 'include',
      headers: { ...(web && { 'x-client': 'web' }), ...(t && { authorization: `Bearer ${t}` }), ...(body !== undefined && { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Can’t reach HealthStack. Check your connection and try again.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.error ?? 'Something went wrong. Please try again.');
  return json as T;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) },
  },
});

/** null = signed out. */
export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: () => api<Me>('/me').catch((e) => { if (e instanceof ApiError && e.status === 401) return null; throw e; }),
  });

/** clear() would also detach the mounted ['me'] query, and the UI would never hear about the change. */
const dropCache = () => queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });

export async function authenticate(path: 'login' | 'register' | 'reset', body: object) {
  const r = await api<{ token?: string }>('/auth/' + path, 'POST', body);
  if (r.token) { token = r.token; await SecureStore.setItemAsync(KEY, r.token); }
  dropCache();
  await queryClient.invalidateQueries({ queryKey: ['me'] });
}
/** Drop every trace of the account from this device's memory and keychain. */
export async function forgetSession() {
  if (!web) { token = null; await SecureStore.deleteItemAsync(KEY); }
  dropCache();
  queryClient.setQueryData(['me'], null);
}
export async function signOut() {
  await api('/auth/logout', 'POST').catch(() => {}); // sign out locally even when offline
  await forgetSession();
}

type Range = { days: DayStat[]; summary: RangeSummary; previous: RangeSummary };
const get = <T,>(path: string, enabled = true) => ({ queryKey: [path], queryFn: () => api<T>(path), enabled });

export const useConfig = () => useQuery({ ...get<{ ai: boolean; email: boolean }>('/config'), staleTime: Infinity });
export const useDayData = (date: string) => useQuery(get<Day>(`/day/${date}`));
export const useRange = (from: string, to: string) => useQuery({ ...get<Range>(`/range?from=${from}&to=${to}`), placeholderData: (p) => p });
export const useInsights = (date: string) => useQuery(get<Insight[]>(`/insights/${date}`));
export const useFoods = (q: string) => useQuery({ ...get<Food[]>(`/foods?q=${encodeURIComponent(q)}`), placeholderData: (p) => p });
export const useWorkouts = () => useQuery(get<Workout[]>('/workouts'));
export const useIdeas = (date: string, meal: Meal, seed: number) => useQuery({ ...get<MealIdea[]>(`/coach/ideas?date=${date}&meal=${meal}&seed=${seed}`), placeholderData: (p) => p });
export const usePlan = (seed: number, enabled: boolean) => useQuery({ ...get<MealIdea[]>(`/coach/plan?seed=${seed}`, enabled), placeholderData: (p) => p });
export const useChat = (enabled: boolean) => useQuery(get<ChatMessage[]>('/coach/chat', enabled));

type Send = { path: string; method?: Method; body?: unknown; done?: string };
/** Every write goes through here: failures always show, and all cached reads refresh. */
export function useSend<T = unknown>() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method = 'POST', body }: Send) => api<T>(path, method, body),
    onSuccess: async (_r, v) => { if (v.done) toast(v.done); await qc.invalidateQueries(); },
    onError: (e) => toast(e.message, 'error'),
  });
}
