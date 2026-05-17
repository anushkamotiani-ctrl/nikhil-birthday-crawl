"use client";

import { initialTeams, Team } from "./game-data";

const STORAGE_KEY = "koki-chai-crawl-state-v1";
type Listener = (teams: Team[]) => void;
type SupabaseChannelLike = {
  on: (
    event: "postgres_changes",
    filter: Record<string, string>,
    callback: (payload: { new: { teams: Team[] } }) => void
  ) => SupabaseChannelLike;
  subscribe: () => unknown;
};
type SupabaseClientLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{ data: { teams: Team[] } | null; error: unknown }>;
      };
    };
    upsert: (value: { id: string; teams: Team[]; updated_at: string }) => Promise<{ error: unknown }>;
  };
  channel: (name: string) => SupabaseChannelLike;
  removeChannel: (channel: unknown) => void;
};

function cloneTeams(teams: Team[]) {
  return JSON.parse(JSON.stringify(teams)) as Team[];
}

function normalizeTeams(teams: Team[]) {
  return teams.map((team) => {
    const starter = initialTeams.find((item) => item.id === team.id);
    return starter ? { ...team, route: starter.route } : team;
  });
}

function readLocalTeams() {
  if (typeof window === "undefined") return cloneTeams(initialTeams);
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    const fresh = cloneTeams(initialTeams);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
  const teams = normalizeTeams(JSON.parse(saved) as Team[]);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
  return teams;
}

function writeLocalTeams(teams: Team[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
  window.dispatchEvent(new CustomEvent("koki-state", { detail: teams }));
}

function canUseSupabase() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

async function getSupabase() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ) as SupabaseClientLike;
}

async function readSupabaseTeams() {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("app_state")
    .select("teams")
    .eq("id", "main")
    .maybeSingle();
  if (data?.teams?.length) return normalizeTeams(data.teams);
  const fresh = cloneTeams(initialTeams);
  await supabase.from("app_state").upsert({
    id: "main",
    teams: fresh,
    updated_at: new Date().toISOString()
  });
  return fresh;
}

export class GameStore {
  private listeners = new Set<Listener>();

  subscribe(listener: Listener) {
    if (canUseSupabase()) {
      let channel: unknown;
      let cancelled = false;
      void (async () => {
        const supabase = await getSupabase();
        const teams = await readSupabaseTeams();
        if (cancelled) return;
        listener(teams);
        channel = supabase
          .channel("app-state")
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "app_state", filter: "id=eq.main" },
            (payload) => listener(payload.new.teams)
          )
          .subscribe();
      })();
      return () => {
        cancelled = true;
        if (channel) void getSupabase().then((supabase) => supabase.removeChannel(channel));
      };
    }

    listener(readLocalTeams());
    this.listeners.add(listener);
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<Team[]>).detail;
      listener(detail ?? readLocalTeams());
    };
    window.addEventListener("storage", handler);
    window.addEventListener("koki-state", handler);
    return () => {
      this.listeners.delete(listener);
      window.removeEventListener("storage", handler);
      window.removeEventListener("koki-state", handler);
    };
  }

  update(mutator: (teams: Team[]) => Team[]) {
    if (canUseSupabase()) {
      void (async () => {
        const supabase = await getSupabase();
        const next = mutator(await readSupabaseTeams());
        await supabase.from("app_state").upsert({
          id: "main",
          teams: next,
          updated_at: new Date().toISOString()
        });
      })();
      return;
    }

    const next = mutator(readLocalTeams());
    writeLocalTeams(next);
    this.listeners.forEach((listener) => listener(next));
  }

  reset() {
    if (canUseSupabase()) {
      void getSupabase().then((supabase) =>
        supabase.from("app_state").upsert({
          id: "main",
          teams: cloneTeams(initialTeams),
          updated_at: new Date().toISOString()
        })
      );
      return;
    }

    writeLocalTeams(cloneTeams(initialTeams));
  }
}

export const gameStore = new GameStore();

export async function configureRealtimeProvider() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return "local";
  return "supabase-ready";
}
