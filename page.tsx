"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, Dispatch, ReactNode, SetStateAction } from "react";
import {
  Award,
  Check,
  ChevronRight,
  Crown,
  Eye,
  Flag,
  Gauge,
  Lock,
  Martini,
  Medal,
  PartyPopper,
  QrCode,
  Shield,
  Sparkles,
  Trophy,
  Zap
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  calculateCluePoints,
  currentPub,
  funnyLoadingMessages,
  getPub,
  golfPointsForPub,
  isCorrectAnswer,
  Pub,
  pubs,
  PubId,
  sideQuests,
  Submission,
  Team
} from "../lib/game-data";
import { useTeams } from "../lib/use-game";

type View = "login" | "team" | "admin" | "final";

const adminPin = process.env.NEXT_PUBLIC_ADMIN_PIN ?? "KOKI28";
const pubRulesKey = "koki-chai-pub-rules-v1";

function defaultPubRules() {
  return pubs.reduce(
    (rules, pub) => ({ ...rules, [pub.id]: pub }),
    {} as Record<PubId, Pub>
  );
}

function scoreTeam(team: Team, pubRules: Record<PubId, Pub>) {
  const golfPoints = Object.entries(team.golfScores).reduce((sum, [pubId, actualSips]) => {
    return sum + golfPointsForPub(pubRules[pubId as PubId], actualSips);
  }, 0);
  return team.cluePoints + team.taskPoints + team.creativityPoints + golfPoints - team.penaltyPoints;
}

function golfPointsTotal(team: Team, pubRules: Record<PubId, Pub>) {
  return Object.entries(team.golfScores).reduce((sum, [pubId, actualSips]) => {
    return sum + golfPointsForPub(pubRules[pubId as PubId], actualSips);
  }, 0);
}

export default function App() {
  const { teams, store } = useTeams();
  const [view, setView] = useState<View>("login");
  const [activeTeamId, setActiveTeamId] = useState("");
  const [code, setCode] = useState("");
  const [answer, setAnswer] = useState("");
  const [proof, setProof] = useState("");
  const [questProof, setQuestProof] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [pin, setPin] = useState("");
  const [gameEnded, setGameEnded] = useState(false);
  const [pubRules, setPubRules] = useState<Record<PubId, Pub>>(defaultPubRules);
  const [loadingMessage] = useState(
    funnyLoadingMessages[Math.floor(Math.random() * funnyLoadingMessages.length)]
  );

  const activeTeam = teams.find((team) => team.id === activeTeamId);
  const leaderboard = useMemo(
    () => [...teams].sort((a, b) => scoreTeam(b, pubRules) - scoreTeam(a, pubRules)),
    [teams, pubRules]
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(pubRulesKey);
    if (saved) {
      setPubRules({ ...defaultPubRules(), ...(JSON.parse(saved) as Record<PubId, Pub>) });
    }
  }, []);

  function updatePubRule(pubId: PubId, patch: Partial<Pub>) {
    setPubRules((current) => {
      const next = { ...current, [pubId]: { ...current[pubId], ...patch } };
      window.localStorage.setItem(pubRulesKey, JSON.stringify(next));
      return next;
    });
  }

  function login() {
    const matched = teams.find(
      (team) => team.code.toLowerCase() === code.trim().toLowerCase()
    );
    if (!matched) {
      setToast("That code did not survive security. Try BLUE28, GOLD28, or PINK28 for demo.");
      return;
    }
    setActiveTeamId(matched.id);
    setView("team");
    setToast(`Welcome. Choose a team name Nikhil will respect, or at least remember.`);
  }

  function enterAdmin() {
    if (pin !== adminPin) {
      setToast("Wrong admin code. Koki Chai is judging silently.");
      return;
    }
    setView("admin");
  }

  function solveClue(team: Team) {
    const target = currentPub(team);
    if (!target || !isCorrectAnswer(target, answer)) {
      setToast("Close, but the clue remains smug.");
      return;
    }
    const solvedAt = Date.now();
    const points = calculateCluePoints(team.clueStartedAt, solvedAt);
    store.update((current) =>
      current.map((item) =>
        item.id === team.id
          ? {
              ...item,
              cluePoints: item.cluePoints + points,
              completedAt: { ...item.completedAt, [target.id]: solvedAt }
            }
          : item
      )
    );
    setToast(`Correct. ${points} clue points. Confetti with consequences.`);
    setAnswer("");
  }

  function completePubChallenge(team: Team) {
    const target = currentPub(team);
    if (!target) {
      return;
    }
    const targetRule = pubRules[target.id];
    const submission: Submission = {
      id: crypto.randomUUID(),
      type: "pub",
      title: `${target.name} WhatsApp confirmation`,
      pubId: target.id,
      proofKind: "whatsapp",
      proof: proof === "whatsapp" ? "Sent on WhatsApp" : "Not sent on WhatsApp",
      status: proof === "whatsapp" ? "pending" : "approved",
      points: 20,
      createdAt: Date.now()
    };
    store.update((current) =>
      current.map((item) =>
        item.id === team.id
          ? {
              ...item,
              submissions: [submission, ...item.submissions],
              taskPoints: proof === "whatsapp" ? item.taskPoints : item.taskPoints + submission.points,
              golfScores: {
                ...item.golfScores,
                [target.id]: item.golfScores[target.id] ?? targetRule.par
              },
              unlockedIndex: Math.min(item.unlockedIndex + 1, item.route.length),
              clueStartedAt: Date.now()
            }
          : item
      )
    );
    setProof("");
    setToast(proof === "whatsapp" ? "WhatsApp proof logged for review. Next clue unlocked." : "Challenge complete. Next clue unlocked.");
  }

  function submitQuest(team: Team, questId: string) {
    const quest = sideQuests.find((item) => item.id === questId);
    const sentOnWhatsapp = questProof[questId] === "whatsapp";
    if (!quest) {
      return;
    }
    const submission: Submission = {
      id: crypto.randomUUID(),
      type: "sideQuest",
      title: quest.title,
      proofKind: sentOnWhatsapp ? "whatsapp" : "text",
      proof: sentOnWhatsapp ? "Sent on WhatsApp" : "Claimed without WhatsApp confirmation",
      status: "pending",
      points: quest.points,
      createdAt: Date.now()
    };
    store.update((current) =>
      current.map((item) =>
        item.id === team.id
          ? { ...item, submissions: [submission, ...item.submissions] }
          : item
      )
    );
    setQuestProof((current) => ({ ...current, [questId]: "" }));
    setToast("Side quest submitted for admin approval. Very official nonsense.");
  }

  function updateTeam(teamId: string, patch: Partial<Team>) {
    store.update((current) =>
      current.map((team) => (team.id === teamId ? { ...team, ...patch } : team))
    );
  }

  function approveSubmission(team: Team, submission: Submission, status: "approved" | "rejected") {
    store.update((current) =>
      current.map((item) => {
        if (item.id !== team.id) return item;
        const wasApproved = submission.status === "approved";
        const willApprove = status === "approved";
        const delta = willApprove && !wasApproved ? submission.points : !willApprove && wasApproved ? -submission.points : 0;
        return {
          ...item,
          taskPoints: item.taskPoints + delta,
          submissions: item.submissions.map((entry) =>
            entry.id === submission.id ? { ...entry, status } : entry
          )
        };
      })
    );
  }

  if (!teams.length) {
    return <Splash message={loadingMessage} />;
  }

  return (
    <main>
      <div className="aurora" />
      <div className="shell">
        <header className="topbar">
          <button className="brand" onClick={() => setView("login")} aria-label="Go home">
            <KokiBadge />
            <span>
              Nikhil's
              <strong>Birthday Crawl</strong>
            </span>
          </button>
          <div className="top-actions">
            <button className="icon-button" onClick={() => setView("final")} title="Awards">
              <Trophy size={18} />
            </button>
            <button className="icon-button" onClick={() => setView("admin")} title="Admin">
              <Shield size={18} />
            </button>
          </div>
        </header>

        {toast && (
          <button className="toast" onClick={() => setToast("")}>
            <Sparkles size={16} />
            {toast}
          </button>
        )}

        {view === "login" && (
          <Login
            code={code}
            pin={pin}
            setCode={setCode}
            setPin={setPin}
            login={login}
            enterAdmin={enterAdmin}
          />
        )}

        {view === "team" && activeTeam && (
          <TeamView
            team={activeTeam}
            answer={answer}
            proof={proof}
            pubRules={pubRules}
            questProof={questProof}
            setAnswer={setAnswer}
            setProof={setProof}
            setQuestProof={setQuestProof}
            solveClue={solveClue}
            completePubChallenge={completePubChallenge}
            submitQuest={submitQuest}
            updateTeam={updateTeam}
            scoreTeam={(team) => scoreTeam(team, pubRules)}
          />
        )}

        {view === "admin" && (
          <AdminView
            pin={pin}
            setPin={setPin}
            enterAdmin={enterAdmin}
            teams={teams}
            pubRules={pubRules}
            gameEnded={gameEnded}
            setGameEnded={setGameEnded}
            updateTeam={updateTeam}
            updatePubRule={updatePubRule}
            approveSubmission={approveSubmission}
            reset={() => {
              window.localStorage.removeItem(pubRulesKey);
              setPubRules(defaultPubRules());
              store.reset();
            }}
          />
        )}

        {view === "final" && (
          <FinalView teams={teams} leaderboard={leaderboard} pubRules={pubRules} gameEnded={gameEnded} />
        )}
      </div>
    </main>
  );
}

function Splash({ message }: { message: string }) {
  return (
    <main className="splash">
      <KokiBadge />
      <p>{message}</p>
    </main>
  );
}

function Login(props: {
  code: string;
  pin: string;
  setCode: (value: string) => void;
  setPin: (value: string) => void;
  login: () => void;
  enterAdmin: () => void;
}) {
  return (
    <section className="login-grid">
      <div className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Khar & Bandra West</p>
          <h1>Nikhil's birthday crawl has entered the group chat.</h1>
          <p>
            Six pubs, three teams, pub golf, side quests, and Koki Chai watching
            the entire operation with deeply personal concern.
          </p>
        </div>
        <div className="hero-orbit">
          <span>28</span>
          <PartyPopper />
        </div>
      </div>

      <div className="panel login-panel">
        <label>
          Team code
          <input
            value={props.code}
            onChange={(event) => props.setCode(event.target.value)}
            placeholder="BLUE28"
            autoCapitalize="characters"
          />
        </label>
        <button className="primary" onClick={props.login}>
          Enter the crawl <ChevronRight size={18} />
        </button>
        <div className="admin-login">
          <label>
            Organizer code
            <input
              value={props.pin}
              onChange={(event) => props.setPin(event.target.value)}
              placeholder="Hidden dashboard"
              type="password"
            />
          </label>
          <button className="ghost" onClick={props.enterAdmin}>
            Unlock admin
          </button>
        </div>
      </div>
    </section>
  );
}

function TeamView(props: {
  team: Team;
  answer: string;
  proof: string;
  pubRules: Record<PubId, Pub>;
  questProof: Record<string, string>;
  setAnswer: (value: string) => void;
  setProof: (value: string) => void;
  setQuestProof: Dispatch<SetStateAction<Record<string, string>>>;
  solveClue: (team: Team) => void;
  completePubChallenge: (team: Team) => void;
  submitQuest: (team: Team, questId: string) => void;
  updateTeam: (teamId: string, patch: Partial<Team>) => void;
  scoreTeam: (team: Team) => number;
}) {
  const routePub = currentPub(props.team);
  const pub = routePub ? props.pubRules[routePub.id] : undefined;
  const progress = Math.round((props.team.unlockedIndex / props.team.route.length) * 100);
  const solvedCurrent = pub ? Boolean(props.team.completedAt[pub.id]) : false;
  const [showFinaleNotice, setShowFinaleNotice] = useState(false);

  useEffect(() => {
    setShowFinaleNotice(pub?.id === "khar-social");
  }, [pub?.id]);

  return (
    <div className="team-layout">
      {pub?.id === "khar-social" && showFinaleNotice && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="finale-modal">
            <Crown size={28} />
            <h2>Final stop protocol</h2>
            <p>You're at Khar Social. Wait for the birthday boy before the finale begins.</p>
            <button className="primary full" onClick={() => setShowFinaleNotice(false)}>
              Got it
            </button>
          </div>
        </div>
      )}
      <section className="status-strip">
        <div>
          <p className="eyebrow">Your team</p>
          <label className="team-name-editor">
            Team name
            <input
              value={props.team.name}
              onChange={(event) => props.updateTeam(props.team.id, { name: event.target.value })}
              placeholder="Pick your own team name"
            />
          </label>
          <label className="team-name-editor subtle-editor">
            Team tagline
            <input
              value={props.team.nickname}
              onChange={(event) => props.updateTeam(props.team.id, { nickname: event.target.value })}
              placeholder="Optional nonsense"
            />
          </label>
        </div>
        <div className="score-pill">
          <Zap size={16} />
          {props.scoreTeam(props.team)}
        </div>
      </section>

      <section className="progress-card">
        <div className="progress-meta">
          <span>Hole {Math.min(props.team.unlockedIndex + 1, props.team.route.length)} / 6</span>
          <span>{progress}% complete</span>
        </div>
        <div className="progress-track">
          <div style={{ width: `${progress}%`, background: props.team.color }} />
        </div>
      </section>

      {pub ? (
        <section className={`clue-card ${solvedCurrent ? "solved" : ""}`}>
          {pub.id === "khar-social" && (
            <div className="wait-card" role="status">
              <Crown size={20} />
              <strong>Final stop protocol</strong>
              <span>Pause here and wait for the birthday boy before the Khar Social finale.</span>
            </div>
          )}
          <div className="section-title">
            <Flag size={18} />
            <span>{solvedCurrent ? "Pub unlocked" : "Current clue only"}</span>
          </div>
          {!solvedCurrent ? (
            <>
              {pub.visualClue === "eddies" ? <EddiesClue /> : <p className="clue-text">{pub.clue}</p>}
              <div className="answer-row">
                <input
                  value={props.answer}
                  onChange={(event) => props.setAnswer(event.target.value)}
                  placeholder="Enter pub answer"
                />
                <button className="primary" onClick={() => props.solveClue(props.team)}>
                  Solve
                </button>
              </div>
            </>
          ) : (
            <PubDetails
              team={props.team}
              pub={pub}
              proof={props.proof}
              setProof={props.setProof}
              updateTeam={props.updateTeam}
              submit={() => props.completePubChallenge(props.team)}
            />
          )}
        </section>
      ) : (
        <section className="panel victory-card">
          <Crown size={34} />
          <h2>Route complete</h2>
          <p>Report to the final chaos tribunal for awards.</p>
        </section>
      )}

      <SideQuestList {...props} />
      <LockedRoute team={props.team} />
    </div>
  );
}

function PubDetails({
  team,
  pub,
  proof,
  setProof,
  updateTeam,
  submit
}: {
  team: Team;
  pub: ReturnType<typeof getPub>;
  proof: string;
  setProof: (value: string) => void;
  updateTeam: (teamId: string, patch: Partial<Team>) => void;
  submit: () => void;
}) {
  const actualSips = team.golfScores[pub.id] ?? pub.par;
  const golfPoints = golfPointsForPub(pub, actualSips);

  return (
    <div className="pub-details">
      <div>
        <p className="eyebrow">{pub.area}</p>
        <h2>{pub.name}</h2>
      </div>
      <div className="rule-grid">
        <div>
          <Gauge size={18} />
          <strong>PAR {pub.par}</strong>
          <span>{pub.drink}</span>
        </div>
        <div>
          <Martini size={18} />
          <strong>Pub golf</strong>
          <span>{pub.golfChallenge}</span>
        </div>
        <div>
              <QrCode size={18} />
              <strong>QR</strong>
              <span>{pub.qrCode}</span>
              <QRCodeSVG value={pub.qrCode} size={84} bgColor="transparent" fgColor="#8bc7df" />
        </div>
      </div>
      <div className="golf-entry">
        <NumberField
          label="Actual sips / drinks taken"
          value={actualSips}
          onChange={(value) =>
            updateTeam(team.id, {
              golfScores: { ...team.golfScores, [pub.id]: value }
            })
          }
        />
        <div>
          <strong>{golfPoints} pub golf points</strong>
          <span>PAR = +10. Under PAR saves sips for +1 each. Over PAR is -1 each.</span>
        </div>
      </div>
      <p className="note">{pub.golfNotes}</p>
      <WhatsappCheck value={proof === "whatsapp"} onChange={(checked) => setProof(checked ? "whatsapp" : "")} />
      <button className="primary full" onClick={submit}>
        Complete and unlock next clue <ChevronRight size={18} />
      </button>
    </div>
  );
}

function SideQuestList(props: {
  team: Team;
  questProof: Record<string, string>;
  setQuestProof: Dispatch<SetStateAction<Record<string, string>>>;
  submitQuest: (team: Team, questId: string) => void;
}) {
  const approvedTitles = new Set(
    props.team.submissions
      .filter((submission) => submission.type === "sideQuest" && submission.status === "approved")
      .map((submission) => submission.title)
  );

  return (
    <section className="panel">
      <div className="section-title">
        <Check size={18} />
        <span>Master side quests</span>
      </div>
      <p className="note">Tick WhatsApp once your team has sent the proof to the group. Admin can approve, reject, or add bonus points later.</p>
      <div className="quest-list">
        {sideQuests.map((quest) => {
          const approved = approvedTitles.has(quest.title);
          return (
            <article className="quest" key={quest.id}>
              <label className="quest-check">
                <input type="checkbox" checked={approved} readOnly />
                <span>{quest.title}</span>
              </label>
              <div className="quest-meta">
                <span>{quest.points} pts</span>
                <span>{quest.chaosTag}</span>
              </div>
              {!approved && (
                <div className="quest-submit">
                  <WhatsappCheck
                    value={props.questProof[quest.id] === "whatsapp"}
                    onChange={(checked) =>
                      props.setQuestProof((current) => ({
                        ...current,
                        [quest.id]: checked ? "whatsapp" : ""
                      }))
                    }
                  />
                  <button className="ghost" onClick={() => props.submitQuest(props.team, quest.id)}>
                    Submit
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LockedRoute({ team }: { team: Team }) {
  return (
    <section className="panel">
      <div className="section-title">
        <Lock size={18} />
        <span>Route privacy mode</span>
      </div>
      <div className="route-list">
        {team.route.map((pubId, index) => {
          const unlocked = index < team.unlockedIndex;
          const current = index === team.unlockedIndex;
          return (
            <div className="route-item" key={pubId}>
              <span>{index + 1}</span>
              <strong>{unlocked ? getPub(pubId).name : current ? "Current mystery" : "Locked mystery"}</strong>
              <small>{unlocked ? "completed" : current ? "active" : "future location hidden"}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AdminView(props: {
  pin: string;
  setPin: (value: string) => void;
  enterAdmin: () => void;
  teams: Team[];
  pubRules: Record<PubId, Pub>;
  gameEnded: boolean;
  setGameEnded: (value: boolean) => void;
  updateTeam: (teamId: string, patch: Partial<Team>) => void;
  updatePubRule: (pubId: PubId, patch: Partial<Pub>) => void;
  approveSubmission: (team: Team, submission: Submission, status: "approved" | "rejected") => void;
  reset: () => void;
}) {
  if (props.pin !== adminPin) {
    return (
      <section className="panel login-panel">
        <label>
          Organizer code
          <input value={props.pin} onChange={(event) => props.setPin(event.target.value)} type="password" />
        </label>
        <button className="primary" onClick={props.enterAdmin}>Enter admin</button>
      </section>
    );
  }

  return (
    <section className="admin">
      <div className="admin-head">
        <div>
          <p className="eyebrow">Hidden organizer dashboard</p>
          <h1>Nikhil's control room</h1>
        </div>
        <div className="admin-actions">
          <button className="ghost" onClick={props.reset}>Reset demo</button>
          <button className="primary" onClick={() => props.setGameEnded(!props.gameEnded)}>
            {props.gameEnded ? "Reopen game" : "End game"}
          </button>
        </div>
      </div>

      <AdminSnapshot teams={props.teams} pubRules={props.pubRules} />
      <AdminDrinkingRules pubRules={props.pubRules} updatePubRule={props.updatePubRule} />

      {props.teams.map((team) => {
        const routePub = currentPub(team);
        const pub = routePub ? props.pubRules[routePub.id] : undefined;
        return (
          <article className="admin-team" key={team.id}>
            <div className="admin-team-head">
              <div>
                <h2>{team.name}</h2>
                <span>{pub ? `Live at: ${pub.name}` : "Finished route"}</span>
              </div>
              <div className="score-pill">{scoreTeam(team, props.pubRules)} pts</div>
            </div>

            <div className="admin-controls">
              <label>
                Team name
                <input value={team.name} onChange={(event) => props.updateTeam(team.id, { name: event.target.value })} />
              </label>
              <label>
                Tagline
                <input value={team.nickname} onChange={(event) => props.updateTeam(team.id, { nickname: event.target.value })} />
              </label>
              <NumberField label="Creativity" value={team.creativityPoints} onChange={(value) => props.updateTeam(team.id, { creativityPoints: value })} />
              <NumberField label="Penalties" value={team.penaltyPoints} onChange={(value) => props.updateTeam(team.id, { penaltyPoints: value })} />
              <NumberField label="Tasks" value={team.taskPoints} onChange={(value) => props.updateTeam(team.id, { taskPoints: value })} />
              <label>
                Skip to hole
                <select
                  value={team.unlockedIndex}
                  onChange={(event) =>
                    props.updateTeam(team.id, {
                      unlockedIndex: Number(event.target.value),
                      clueStartedAt: Date.now()
                    })
                  }
                >
                  {Array.from({ length: team.route.length + 1 }).map((_, index) => (
                    <option key={index} value={index}>
                      {index === team.route.length ? "Finished" : `Hole ${index + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="golf-admin">
              {team.route.map((pubId) => (
                <NumberField
                  key={pubId}
                  label={`${props.pubRules[pubId].name} actual sips/drinks`}
                  value={team.golfScores[pubId] ?? props.pubRules[pubId].par}
                  onChange={(value) =>
                    props.updateTeam(team.id, {
                      golfScores: { ...team.golfScores, [pubId]: value }
                    })
                  }
                />
              ))}
            </div>

            <div className="submission-list">
              {team.submissions.length === 0 && <p className="note">No submissions yet.</p>}
              {team.submissions.map((submission) => (
                <div className="submission" key={submission.id}>
                  <div>
                    <strong>{submission.title}</strong>
                    <span>{submission.status} · {submission.points} pts · {submission.proofKind}</span>
                    <small>{submission.proof.slice(0, 90)}</small>
                  </div>
                  <div>
                    <button className="ghost" onClick={() => props.approveSubmission(team, submission, "rejected")}>Reject</button>
                    <button className="primary" onClick={() => props.approveSubmission(team, submission, "approved")}>Approve</button>
                  </div>
                </div>
              ))}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function AdminSnapshot({ teams, pubRules }: { teams: Team[]; pubRules: Record<PubId, Pub> }) {
  const ranked = [...teams].sort((a, b) => scoreTeam(b, pubRules) - scoreTeam(a, pubRules));

  return (
    <section className="admin-snapshot">
      {ranked.map((team, index) => {
        const routePub = currentPub(team);
        const pub = routePub ? pubRules[routePub.id] : undefined;
        const progress = Math.round((team.unlockedIndex / team.route.length) * 100);
        return (
          <article className="snapshot-card" key={team.id} style={{ "--team": team.color } as CSSProperties}>
            <div>
              <span>Rank {index + 1}</span>
              <strong>{team.name}</strong>
              <small>{team.nickname}</small>
            </div>
            <div className="snapshot-location">
              <Eye size={16} />
              {pub ? pub.name : "Finished route"}
            </div>
            <div className="snapshot-stats">
              <span>{scoreTeam(team, pubRules)} pts</span>
              <span>{golfPointsTotal(team, pubRules)} golf pts</span>
              <span>{progress}%</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function AdminDrinkingRules({
  pubRules,
  updatePubRule
}: {
  pubRules: Record<PubId, Pub>;
  updatePubRule: (pubId: PubId, patch: Partial<Pub>) => void;
}) {
  return (
    <section className="panel drinking-rules-admin">
      <div className="section-title">
        <Martini size={18} />
        <span>Editable drinking rules</span>
      </div>
      <div className="drinking-rule-list">
        {pubs.map((pub) => {
          const rule = pubRules[pub.id];
          return (
            <article className="drinking-rule" key={pub.id}>
              <h3>{rule.name}</h3>
              <NumberField
                label="PAR value"
                value={rule.par}
                onChange={(value) => updatePubRule(pub.id, { par: value })}
              />
              <label>
                Drink rule
                <textarea
                  value={rule.drink}
                  onChange={(event) => updatePubRule(pub.id, { drink: event.target.value })}
                />
              </label>
              <label>
                Pub golf challenge
                <textarea
                  value={rule.golfChallenge}
                  onChange={(event) => updatePubRule(pub.id, { golfChallenge: event.target.value })}
                />
              </label>
              <label>
                Notes / bonuses
                <textarea
                  value={rule.golfNotes}
                  onChange={(event) => updatePubRule(pub.id, { golfNotes: event.target.value })}
                />
              </label>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function FinalView({
  teams,
  leaderboard,
  pubRules,
  gameEnded
}: {
  teams: Team[];
  leaderboard: Team[];
  pubRules: Record<PubId, Pub>;
  gameEnded: boolean;
}) {
  const fastest = useMemo(
    () =>
      [...teams].sort((a, b) => {
        const aTime = Math.max(...Object.values(a.completedAt).filter(Boolean).map(Number), 0);
        const bTime = Math.max(...Object.values(b.completedAt).filter(Boolean).map(Number), 0);
        if (!aTime) return 1;
        if (!bTime) return -1;
        return aTime - bTime;
      })[0],
    [teams]
  );
  const mostCreative = [...teams].sort((a, b) => b.creativityPoints - a.creativityPoints)[0];
  const golfChampion = [...teams].sort((a, b) => golfPointsTotal(b, pubRules) - golfPointsTotal(a, pubRules))[0];
  const mostUnhinged = [...teams].sort((a, b) => b.submissions.length - a.submissions.length)[0];

  return (
    <section className="final">
      <div className="winner-hero">
        <KokiBadge large />
        <p className="eyebrow">{gameEnded ? "Official final results" : "Live awards preview"}</p>
        <h1>{leaderboard[0]?.name ?? "Awaiting chaos"}</h1>
        <p>Best Team, unless admin finds evidence in the group chat.</p>
      </div>
      <div className="award-grid">
        <AwardCard icon={<Trophy />} label="Best Team" team={leaderboard[0]} />
        <AwardCard icon={<Zap />} label="Fastest Team" team={fastest} />
        <AwardCard icon={<Sparkles />} label="Most Creative" team={mostCreative} />
        <AwardCard icon={<PartyPopper />} label="Most Unhinged" team={mostUnhinged} />
        <AwardCard icon={<Medal />} label="Pub Golf Champion" team={golfChampion} />
      </div>
    </section>
  );
}

function AwardCard({ icon, label, team }: { icon: ReactNode; label: string; team?: Team }) {
  return (
    <article className="award-card">
      {icon}
      <span>{label}</span>
      <strong>{team?.name ?? "TBD"}</strong>
    </article>
  );
}

function WhatsappCheck({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="whatsapp-check">
      <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
      <span>Sent on WhatsApp</span>
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {label}
      <input type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function EddiesClue() {
  return (
    <div className="eddies-clue" aria-label="Stylized silhouette clue inspired by Ed Edd n Eddy">
      <Image
        src="/assets/eddies-reference.jpg"
        alt="Three colorful cartoon silhouettes as the Eddies clue"
        width={750}
        height={1000}
        priority
      />
      <p>Three suspicious silhouettes. One nostalgic answer.</p>
    </div>
  );
}

function KokiBadge({ large = false }: { large?: boolean }) {
  return (
    <div className={`koki ${large ? "large" : ""}`} aria-label="Koki Chai mascot">
      <div className="ear left" />
      <div className="ear right" />
      <div className="face">
        <span className="eye" />
        <span className="eye" />
        <span className="snout" />
      </div>
    </div>
  );
}
