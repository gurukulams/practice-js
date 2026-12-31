// The loader builds repository IDs as "<folder>-q<index>", and each folder is a
// chapter. Other questions (user-created, supplied as an array) share one group.
const chapterOf = (question) =>
  /^(.*)-q\d+$/.exec(question.id)?.[1] ?? "";

/**
 * Picks `max` questions, giving every chapter an equal share. A chapter that
 * runs out of questions leaves its share to the others.
 *
 * `seenIds` is updated so that each chapter shows its unseen questions before
 * repeating any. `shuffle` must shuffle an array in place and return it.
 */
export default function pickQuestions(pool, max, seenIds, shuffle) {
  const byChapter = new Map();
  pool.forEach((question) => {
    const name = chapterOf(question);
    if (!byChapter.has(name)) byChapter.set(name, []);
    byChapter.get(name).push(question);
  });

  const chapters = shuffle([...byChapter.values()]).map((questions) => {
    const unseen = shuffle(questions.filter((q) => !seenIds.has(q.id)));
    const seen = shuffle(questions.filter((q) => seenIds.has(q.id)));
    return { questions, unseenCount: unseen.length, queue: [...unseen, ...seen], taken: 0 };
  });

  const picked = [];
  const limit = Math.min(max, pool.length);

  while (picked.length < limit) {
    for (const chapter of chapters) {
      if (picked.length === limit) break;
      if (chapter.taken < chapter.queue.length) {
        picked.push(chapter.queue[chapter.taken++]);
      }
    }
  }

  chapters.forEach(({ questions, unseenCount, queue, taken }) => {
    // Every question of this chapter has been used: start a new round for it.
    if (unseenCount < taken) questions.forEach((q) => seenIds.delete(q.id));
    queue.slice(0, taken).forEach((q) => seenIds.add(q.id));
  });

  return shuffle(picked);
}
