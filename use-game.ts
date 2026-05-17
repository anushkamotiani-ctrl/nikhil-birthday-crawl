"use client";

import { useEffect, useMemo, useState } from "react";
import { gameStore } from "./realtime";
import { Team, totalScore } from "./game-data";

export function useTeams() {
  const [teams, setTeams] = useState<Team[]>([]);

  useEffect(() => gameStore.subscribe(setTeams), []);

  const leaderboard = useMemo(
    () => [...teams].sort((a, b) => totalScore(b) - totalScore(a)),
    [teams]
  );

  return { teams, leaderboard, store: gameStore };
}
