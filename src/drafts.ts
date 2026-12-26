// Unfinished notes stay in this browser on every keystroke, so a closed tab or a lost connection loses nothing.
// They are kept per account.
export type Draft = {
  id: string; // chosen here, not by the database, so saving again after a lost answer does not make a second note
  kind: string; source: string; page: string; pageTo: string; time: string; title: string; text: string;
  chapter: string; newChapterId: string; chName: string;
  newSourceId: string; sTitle: string; sAuthor: string; sUrl: string; color: string; cover: string;
};
type Drafts = Record<string, Draft>;

const memory: Record<string, Drafts> = {}; // used only where the browser refuses to store

function read(key: string): Drafts {
  if (memory[key]) return memory[key];
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}');
  } catch {
    return {};
  }
}

const keyOf = (userId: string) => `lociary-drafts-${userId}`;
export const getDraft = (userId: string, name: string): Draft | undefined => read(keyOf(userId))[name];

export function setDraft(userId: string, name: string, draft?: Draft) {
  const key = keyOf(userId), all = read(key);
  if (draft) all[name] = draft;
  else delete all[name];
  try {
    localStorage.setItem(key, JSON.stringify(all));
    delete memory[key];
  } catch {
    memory[key] = all;
  }
}
