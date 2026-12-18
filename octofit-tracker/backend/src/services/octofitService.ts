import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type ServiceError = Error & { status: number };

function serviceError(message: string, status: number): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw serviceError('Activity details are required', 400);

  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw serviceError('Valid userId and teamId are required', 400);
  }
  if (typeof type !== 'string' || !type.trim()) {
    throw serviceError('Activity type is required', 400);
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw serviceError('Minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) throw serviceError('User or team was not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw serviceError('Team details are required', 400);

  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || !name.trim()) {
    throw serviceError('Team name is required', 400);
  }
  if (typeof mascot !== 'string' || !mascot.trim()) {
    throw serviceError('Team mascot is required', 400);
  }
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw serviceError('Team members must be valid user IDs', 400);
  }

  const uniqueMembers = [...new Set(members)];
  const existingMembers = await User.find({ _id: { $in: uniqueMembers } }).select('_id').lean();
  if (existingMembers.length !== uniqueMembers.length) {
    throw serviceError('One or more team members were not found', 404);
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: uniqueMembers });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function focusForActivity(type: string): string {
  const normalized = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'swim', 'swimming', 'cardio'].includes(normalized)) return 'endurance';
  if (['strength', 'weights', 'weightlifting', 'resistance'].includes(normalized)) return 'strength';
  if (['walk', 'walking', 'yoga', 'stretch', 'stretching', 'mobility'].includes(normalized)) return 'mobility';
  return normalized;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw serviceError('User was not found', 404);

  const workouts = await Workout.find().lean();
  const goal = user.fitnessGoal.trim().toLowerCase();
  const goalMatches = workouts.filter((workout) => workout.focus.toLowerCase() === goal);
  let selected = goalMatches;
  let reason = `Recommended for your ${user.fitnessGoal} fitness goal.`;

  if (!selected.length) {
    const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
    if (recentActivity) {
      const activityFocus = focusForActivity(recentActivity.type);
      selected = workouts.filter((workout) => workout.focus.toLowerCase() === activityFocus);
      if (selected.length) reason = `Recommended based on your recent ${recentActivity.type} activity.`;
    }
  }

  if (!selected.length) {
    selected = workouts;
    reason = `Suggested from available workouts for your ${user.fitnessGoal} goal.`;
  }

  return selected.map((workout) => ({ ...workout, reason }));
}

export { User };
