import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`)
      .then(({ suggestions: records }) => { if (active) setSuggestions(records); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
    {loading ? <p role="status">Loading workout suggestions...</p>
      : error ? <p role="alert">Unable to load workout suggestions. Please try again.</p>
        : suggestions.length === 0 ? <p>No workout suggestions yet.</p>
          : <ul className="list-group list-group-flush" aria-label="Workout suggestions">
            {suggestions.map((workout, index) => <li className="list-group-item px-0" key={workout._id ?? `${workout.title}-${index}`}>
              <h3 className="h5 mb-1">{workout.title}</h3>
              <p className="mb-1 text-body-secondary">{[workout.focus, workout.minutes ? `${workout.minutes} minutes` : undefined, workout.difficulty].filter(Boolean).join(' · ')}</p>
              {workout.reason && <p className="mb-0">{workout.reason}</p>}
            </li>)}
          </ul>}
  </CapabilityCard>;
}
