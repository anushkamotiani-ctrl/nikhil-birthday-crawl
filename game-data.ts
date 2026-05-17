export type PubId =
  | "totos"
  | "bonobo"
  | "road-house-bluez"
  | "eddies"
  | "quarter-pillar"
  | "khar-social";

export type Pub = {
  id: PubId;
  name: string;
  area: "Khar" | "Bandra West";
  answer: string[];
  clue: string;
  visualClue?: "eddies";
  par: number;
  drink: string;
  golfChallenge: string;
  golfNotes: string;
  qrCode: string;
};

export type Team = {
  id: string;
  name: string;
  code: string;
  nickname: string;
  color: string;
  route: PubId[];
  unlockedIndex: number;
  clueStartedAt: number;
  completedAt: Record<PubId, number | undefined>;
  cluePoints: number;
  taskPoints: number;
  creativityPoints: number;
  penaltyPoints: number;
  golfScores: Record<PubId, number | undefined>;
  submissions: Submission[];
};

export type Submission = {
  id: string;
  type: "pub" | "sideQuest";
  title: string;
  pubId?: PubId;
  proofKind: "whatsapp" | "text";
  proof: string;
  status: "pending" | "approved" | "rejected";
  points: number;
  createdAt: number;
};

export type SideQuest = {
  id: string;
  title: string;
  points: number;
  chaosTag: string;
};

export const pubs: Pub[] = [
  {
    id: "totos",
    name: "Totos Garage",
    area: "Bandra West",
    answer: ["totos garage", "toto's garage", "totos"],
    clue:
      "A palindrome of sorts - read it backwards and you've barely moved.\nA band who blessed the rains down in a continent.",
    par: 5,
    drink: "Beer 330ml or 30ml equivalent with mixer. Everyone drinks.",
    golfChallenge: "Flamingo Bar - stand on one leg while drinking.",
    golfNotes: "+1 if the standing leg folds, -1 for suspicious elegance.",
    qrCode: "KOKI-TOTOS-28"
  },
  {
    id: "bonobo",
    name: "Bonobo",
    area: "Bandra West",
    answer: ["bonobo"],
    clue:
      "Up in flames a place went, but this spot nearby stayed unfazed.\nNik's Sunday lunch somehow is a Saturday night regular there.",
    par: 3,
    drink: "Choose 2 players to drink. Drink of choice.",
    golfChallenge: "The selected two drink while the rest of the team performs supportive chaos.",
    golfNotes: "No penalty for dignity lost. Dignity was never on the route.",
    qrCode: "KOKI-BONOBO-28"
  },
  {
    id: "road-house-bluez",
    name: "Road House Bluez",
    area: "Bandra West",
    answer: ["road house bluez", "roadhouse bluez", "road house blues"],
    clue:
      "Two roads diverged after one too many,\nAnd Frost, poor man, couldn't spare a penny.\nHe took the one less travelled, what a choice,\nFound a house, a stage, and then a voice.",
    par: 9,
    drink: "Split between team. Drink of choice.",
    golfChallenge: "Mandatory rehydration bonus before the next clue unlocks.",
    golfNotes: "-2 if every player visibly drinks water. Hydrated legends only.",
    qrCode: "KOKI-RHB-28"
  },
  {
    id: "eddies",
    name: "Eddies",
    area: "Bandra West",
    answer: ["eddies", "eddie's", "eddie"],
    clue: "",
    visualClue: "eddies",
    par: 4,
    drink: "Choose 3 players to drink.",
    golfChallenge: "Bonus points for colorful drinks.",
    golfNotes: "-1 for each drink that looks like it belongs in a cartoon laboratory.",
    qrCode: "KOKI-EDDIES-28"
  },
  {
    id: "quarter-pillar",
    name: "Quarter Pillar",
    area: "Khar",
    answer: ["quarter pillar"],
    clue:
      "Schezwan chakli & drinks on the table.\nThe first word is a measure and the second a support.",
    par: 1,
    drink: "Hole in One. Everyone drinks.",
    golfChallenge: "Choose the shot Nik would respect you for.",
    golfNotes: "Admin may bless bravery or punish poor life choices.",
    qrCode: "KOKI-QP-28"
  },
  {
    id: "khar-social",
    name: "Khar Social",
    area: "Khar",
    answer: ["khar social", "social", "400052"],
    clue:
      "In Mumbai, six digits can tell you everything -\nthe trains you take,\nthe rent you complain about,\neven the kind of crowd you'll meet after 10 PM.\nTonight, your answer hides above the noise.\nLook up for the number that claims this neighbourhood as its own.",
    par: 6,
    drink: "1 litre LIIT of choice. Each person takes 2 sips.",
    golfChallenge: "Finish as a team without pretending the straw is an architectural feature.",
    golfNotes: "+2 if anyone says 'just one sip' and then negotiates with destiny.",
    qrCode: "KOKI-KHAR-SOCIAL-28"
  }
];

export const sideQuests: SideQuest[] = [
  ["anthem", "Create a 4-line anthem for the bar you are in", 12, "lyrical damage"],
  ["hook-step", "Ask a stranger/staff member to teach your team one hook step", 15, "public movement"],
  ["toast", "Each member adds one word to a toast; final toast must make sense", 10, "grammar roulette"],
  ["napkin", "Get a napkin/tissue with the bar name or staff signature", 8, "paperwork"],
  ["sales-pitch", "Give the worst sales pitch for your current drink", 12, "anti-marketing"],
  ["bollywood-order", "One member must order using a Bollywood dialogue", 14, "cinematic ordering"],
  ["different-tables", "Each member occupies a different table for one drink", 18, "social logistics"],
  ["retro-song", "Get the bar to play a Hindi song from the 1970s/1980s", 20, "vintage pressure"],
  ["bartender", "Ask bartender to allow one member to make/help make a drink", 25, "high-risk hospitality"],
  ["bar-item", "Collect one item from the bar as proof of visit", 10, "souvenir law"],
  ["haiku", "Write a haiku about your current drink on a napkin and leave it for the next customer", 14, "tiny poetry"],
  ["adjectives", "Describe your drink using only adjectives from a Bollywood song", 12, "lyrical tasting notes"],
  ["compliments", "Each member compliments a stranger in a different language", 18, "international charm"]
].map(([id, title, points, chaosTag]) => ({
  id: String(id),
  title: String(title),
  points: Number(points),
  chaosTag: String(chaosTag)
}));

export const initialTeams: Team[] = [
  {
    id: "blue",
    name: "Team 1",
    code: "BLUE28",
    nickname: "Name yourselves before the first bad decision",
    color: "#7fb3d5",
    route: ["totos", "bonobo", "road-house-bluez", "eddies", "quarter-pillar", "khar-social"],
    unlockedIndex: 0,
    clueStartedAt: Date.now(),
    completedAt: {},
    cluePoints: 0,
    taskPoints: 0,
    creativityPoints: 0,
    penaltyPoints: 0,
    golfScores: {},
    submissions: []
  },
  {
    id: "gold",
    name: "Team 2",
    code: "GOLD28",
    nickname: "Pending identity crisis",
    color: "#c9a86a",
    route: ["bonobo", "road-house-bluez", "eddies", "quarter-pillar", "totos", "khar-social"],
    unlockedIndex: 0,
    clueStartedAt: Date.now(),
    completedAt: {},
    cluePoints: 0,
    taskPoints: 0,
    creativityPoints: 0,
    penaltyPoints: 0,
    golfScores: {},
    submissions: []
  },
  {
    id: "pink",
    name: "Team 3",
    code: "PINK28",
    nickname: "Six people, one editable name",
    color: "#a78b9f",
    route: ["eddies", "quarter-pillar", "totos", "bonobo", "road-house-bluez", "khar-social"],
    unlockedIndex: 0,
    clueStartedAt: Date.now(),
    completedAt: {},
    cluePoints: 0,
    taskPoints: 0,
    creativityPoints: 0,
    penaltyPoints: 0,
    golfScores: {},
    submissions: []
  }
];

export const funnyLoadingMessages = [
  "Bribing the bouncer with vibes...",
  "Asking Koki Chai for legal clearance...",
  "Recounting points because someone got dramatic...",
  "Consulting the sacred napkin...",
  "Locating dignity. No signal."
];

export function getPub(id: PubId) {
  const pub = pubs.find((item) => item.id === id);
  if (!pub) throw new Error(`Unknown pub: ${id}`);
  return pub;
}

export function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
}

export function isCorrectAnswer(pub: Pub, value: string) {
  const normalized = normalizeAnswer(value);
  return pub.answer.some((answer) => normalizeAnswer(answer) === normalized);
}

export function calculateCluePoints(startedAt: number, solvedAt: number) {
  const minutes = Math.max(0, Math.floor((solvedAt - startedAt) / 60000));
  return Math.max(25, 120 - minutes * 8);
}

export function golfPointsForPub(pub: Pub, actualSips?: number) {
  if (actualSips === undefined || Number.isNaN(actualSips)) return 0;
  return 10 + (pub.par - actualSips);
}

export function totalGolf(team: Team) {
  return Object.entries(team.golfScores).reduce((sum, [pubId, actualSips]) => {
    return sum + golfPointsForPub(getPub(pubId as PubId), actualSips);
  }, 0);
}

export function totalScore(team: Team) {
  return team.cluePoints + team.taskPoints + team.creativityPoints + totalGolf(team) - team.penaltyPoints;
}

export function currentPub(team: Team) {
  return team.route[team.unlockedIndex] ? getPub(team.route[team.unlockedIndex]) : undefined;
}
