import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams: records }) => { if (active) setTeams(records); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {loading ? <p role="status">Loading teams...</p>
      : error ? <p role="alert">Unable to load teams. Please try again.</p>
        : teams.length === 0 ? <p>No teams yet.</p>
          : <ul className="list-group list-group-flush" aria-label="Teams">
            {teams.map((team, index) => <li className="list-group-item px-0" key={team._id ?? `${team.name}-${index}`}>
              <h3 className="h5 mb-1">{team.name}</h3>
              {team.mascot && <p className="mb-1">Mascot: {team.mascot}</p>}
              <p className="mb-0 text-body-secondary">{team.members.length} {team.members.length === 1 ? 'member' : 'members'}</p>
            </li>)}
          </ul>}
  </CapabilityCard>;
}
