import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then(({ activities: records }) => { if (active) setActivities(records); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <CapabilityCard title="Activities" description="Track student activity minutes and points.">
    {loading ? <p role="status">Loading activities...</p>
      : error ? <p role="alert">Unable to load activities. Please try again.</p>
        : activities.length === 0 ? <p>No activities yet.</p>
          : <ul className="list-group list-group-flush" aria-label="Activity records">
            {activities.map((activity, index) => <li className="list-group-item px-0 d-flex justify-content-between align-items-center" key={activity._id ?? `${activity.type}-${activity.occurredAt ?? index}`}>
              <span><strong>{activity.type}</strong><span className="d-block text-body-secondary">{activity.minutes} minutes{activity.occurredAt ? ` · ${new Date(activity.occurredAt).toLocaleDateString()}` : ''}</span></span>
              <span className="badge text-bg-success">{activity.points} points</span>
            </li>)}
          </ul>}
  </CapabilityCard>;
}
