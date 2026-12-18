import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then(({ leaderboard }) => { if (active) setEntries(leaderboard); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <CapabilityCard title="Leaderboard" description="Compare team point totals.">
    {loading ? <p role="status">Loading leaderboard...</p>
      : error ? <p role="alert">Unable to load leaderboard. Please try again.</p>
        : entries.length === 0 ? <p>No leaderboard rankings yet.</p>
          : <ol className="list-group list-group-flush" aria-label="Team rankings">
            {entries.map((entry) => <li className="list-group-item px-0 d-flex justify-content-between align-items-center" key={`${entry.rank}-${entry.teamName}`}>
              <span><span className="badge text-bg-primary me-2">{entry.rank}</span>{entry.teamName}</span>
              <strong>{entry.totalPoints} points</strong>
            </li>)}
          </ol>}
  </CapabilityCard>;
}
