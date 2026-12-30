import type { ConceptReference, Lesson, TrackId } from '../types/learning';

export interface SearchResult {
  id: string;
  kind: 'lesson' | 'concept';
  title: string;
  subtitle: string;
  track: TrackId;
  lessonId?: string;
  score: number;
}

export function searchKnowledge(
  query: string,
  lessons: Lesson[],
  concepts: ConceptReference[],
  trackFilter: TrackId | 'all' = 'all'
): SearchResult[] {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const results: SearchResult[] = [];

  for (const lesson of lessons) {
    if (trackFilter !== 'all' && lesson.track !== trackFilter) continue;
    const titleLower = lesson.title.toLowerCase();
    const unitLower = lesson.unitTitle.toLowerCase();
    const summaryLower = lesson.summary.toLowerCase();
    const conceptText = lesson.concepts.join(' ').toLowerCase();
    const bodyText = lesson.sections.map((s) => s.heading + ' ' + s.body).join(' ').toLowerCase();

    if (tokens.length === 0) {
      results.push({
        id: `lesson:${lesson.id}`,
        kind: 'lesson',
        title: lesson.title,
        subtitle: `${lesson.unitTitle} · ${lesson.estimatedMinutes} min`,
        track: lesson.track,
        lessonId: lesson.id,
        score: lesson.order === 1 ? 10 : 5,
      });
      continue;
    }

    let score = 0;
    let allMatched = true;
    for (const token of tokens) {
      let matched = false;
      if (titleLower.includes(token)) {
        score += 12;
        if (titleLower.startsWith(token)) score += 6;
        matched = true;
      }
      if (conceptText.includes(token)) {
        score += 7;
        matched = true;
      }
      if (unitLower.includes(token)) {
        score += 5;
        matched = true;
      }
      if (summaryLower.includes(token)) {
        score += 4;
        matched = true;
      }
      if (bodyText.includes(token)) {
        score += 2;
        matched = true;
      }
      if (!matched) {
        allMatched = false;
        break;
      }
    }

    if (allMatched && score > 0) {
      results.push({
        id: `lesson:${lesson.id}`,
        kind: 'lesson',
        title: lesson.title,
        subtitle: `${lesson.unitTitle} · ${lesson.estimatedMinutes} min`,
        track: lesson.track,
        lessonId: lesson.id,
        score,
      });
    }
  }

  if (tokens.length > 0) {
    for (const c of concepts) {
      if (trackFilter !== 'all' && c.track !== trackFilter) continue;
      const termLower = c.term.toLowerCase();
      const catLower = c.category.toLowerCase();
      const sumLower = c.summary.toLowerCase();
      let score = 0;
      let allMatched = true;
      for (const token of tokens) {
        let matched = false;
        if (termLower.includes(token)) {
          score += 10;
          matched = true;
        }
        if (catLower.includes(token)) {
          score += 4;
          matched = true;
        }
        if (sumLower.includes(token)) {
          score += 3;
          matched = true;
        }
        if (!matched) {
          allMatched = false;
          break;
        }
      }
      if (allMatched && score > 0) {
        results.push({
          id: `concept:${c.id}`,
          kind: 'concept',
          title: c.term,
          subtitle: `${c.category} · ${c.summary}`,
          track: c.track,
          lessonId: c.relatedLessonId,
          score,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 18);
}
