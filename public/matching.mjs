import { CAUSES, DAYS, SKILLS } from './profiles.mjs';

export const TAGS = { causes: CAUSES, skills: SKILLS };

export function pickTags(values, allowed) {
  return Array.isArray(values) ? [...new Set(values.filter(value => allowed.includes(value)))] : [];
}

export function pickWeights(values, allowed) {
  return Object.fromEntries(allowed.map(tag => [tag, values?.[tag]])
    .filter(([, weight]) => weight === 2 || weight === 3));
}

export function minute(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function validSlot(slot) {
  return slot && Number.isInteger(slot.day) && slot.day >= 0 && slot.day < 7
    && minute(slot.start) < minute(slot.end);
}

function overlap(left, right) {
  return left.filter(item => right.includes(item));
}

function covers(slots, turn) {
  let coveredUntil = turn.start;
  const daySlots = slots.filter(slot => slot.day === turn.day).sort((a, b) => a.start.localeCompare(b.start));
  for (const slot of daySlots) {
    if (slot.start > coveredUntil) break;
    if (slot.end > coveredUntil) coveredUntil = slot.end;
  }
  return coveredUntil >= turn.end;
}

function booking(role, profile) {
  if (profile.availability === 'none' || profile.hours <= 0) return null;
  if (role.seats === 0 || (role.licence && profile.licence === 'no')) return null;
  const budget = profile.hours * 60;
  const notes = [];
  const duration = slot => minute(slot.end) - minute(slot.start);
  const required = role.allSlots ? role.slots.reduce((sum, slot) => sum + duration(slot), 0) : 0;
  const weeklyMinimum = role.weeklyHours * 60;
  const total = Math.max(required, weeklyMinimum);
  const recurring = role.schedule === 'weekly' || weeklyMinimum > 0;
  const minOccurrences = profile.period === 'month' && recurring ? 4 : 1;
  if (total * minOccurrences > budget) return null;
  const slots = role.slots.filter(slot => duration(slot) * minOccurrences <= budget
    && (profile.availability === 'flexible' || covers(profile.slots, slot)));
  if (role.slots.length && (!slots.length || (role.allSlots && slots.length !== role.slots.length))) return null;
  if (!role.slots.length && role.schedule !== 'flexible') return null;
  if (profile.availability === 'flexible' || role.schedule === 'flexible') notes.push('Orario da concordare');
  if (profile.period === 'month' && ((recurring && (total * 5 > budget
      || (slots.length && slots.every(slot => duration(slot) * 5 > budget)))) || role.schedule === 'fixed')) {
    notes.push('Frequenza mensile da confermare');
  }
  if (!role.slots.length && !weeklyMinimum) notes.push('Impegno da confermare');
  const times = slots.map(slot => DAYS[slot.day] + ' ' + slot.start + '–' + slot.end);
  return { notes: [...new Set(notes)], times };
}

export function match(catalog, profile) {
  const associations = new Map(catalog.associations.map(association => [association.id, association]));
  const counts = new Map();
  const activities = [];
  function score(tags, group) {
    return overlap(tags, profile[group]).reduce((sum, tag) => sum + (profile.weights?.[group]?.[tag] ?? 1), 0);
  }
  for (const activity of catalog.activities) {
    if (!['open', 'demo'].includes(activity.status)) continue;
    const association = associations.get(activity.associationId);
    if (!association) continue;
    const causes = overlap(association.causes, profile.causes);
    const roles = activity.roles.flatMap(role => {
      const availability = booking(role, profile);
      if (!availability) return [];
      const skills = overlap(role.skills, profile.skills);
      return [{ ...role, ...availability, score: score(role.skills, 'skills') * 2, relevantSkills: skills }];
    }).sort((a, b) => a.notes.length - b.notes.length || b.score - a.score);
    if (!roles.length) continue;
    const confirmed = roles.some(role => role.notes.length === 0);
    if (confirmed && activity.status !== 'demo') {
      counts.set(association.id, (counts.get(association.id) || 0) + 1);
    }
    activities.push({ ...activity, association, roles, confirmed, causes,
      score: score(association.causes, 'causes') * 3 + roles[0].score });
  }
  activities.sort((a, b) => Number(a.status === 'demo') - Number(b.status === 'demo')
    || Number(b.confirmed) - Number(a.confirmed) || b.score - a.score || a.title.localeCompare(b.title, 'it'));
  const related = catalog.associations.map(association => {
    const causes = overlap(association.causes, profile.causes);
    const skills = overlap(catalog.activities.filter(item => item.associationId === association.id)
      .flatMap(item => item.roles.flatMap(role => role.skills)), profile.skills);
    return { ...association, count: counts.get(association.id) || 0, score: causes.length * 3 + skills.length };
  }).filter(association => association.score || association.count).sort((a, b) => b.score - a.score || b.count - a.count
    || a.name.localeCompare(b.name, 'it'));
  return { activities, associations: related };
}
