// One merged view of a reference: the registry entry, where it is used, and
// any manual check. Shared by the /references page and the published
// /references.json (which the native app reads instead of hunting for the
// same sources again).
import { DESK_CHECK, REFERENCES, type ReferenceEntry } from './registry.js';
import { API_CHECK, API_CHECKED } from './apiCheck.js';
import { REF_PAGES, type RefPlace } from './pages.js';
import usageJson from './usage.generated.json';

/** The public web repository: reference checks are opened as issues here. */
const REPO_URL = 'https://github.com/isttiiak/bustandeen-web-app';

/** A new GitHub issue for one reference, with the form's fields filled in
 * (GitHub issue forms take a field's id as a query parameter). */
export function githubCheckUrl(r: Pick<ReferenceEntry, 'id' | 'citation' | 'url'>): string {
  const q = new URLSearchParams({
    template: 'reference-check.yml',
    title: `Reference check: ${r.citation}`,
    'ref-id': r.id,
    citation: r.citation,
  });
  if (r.url) q.set('link', r.url);
  return `${REPO_URL}/issues/new?${q.toString()}`;
}

/** The site's feedback form, about one reference (no account needed). */
export function feedbackCheckPath(id: string): string {
  return `/feedback?topic=reference&about=${encodeURIComponent(id)}`;
}

export type ManualStatus = 'source-verified' | 'scholar-confirmed' | 'needs-correction';

export interface ManualCheck {
  status: ManualStatus;
  /** Who checked: your name, or the scholar's. */
  by: string;
  /** YYYY-MM-DD */
  date: string;
  note?: string;
}

/** Graded weak by every scholar cited, or by some of them. `desk` alone misses the
 * weak ones whose number or grade the audit also corrected. */
export function gradedWeak(r: Pick<ReferenceEntry, 'desk' | 'grade'>): boolean {
  return r.desk === 'weak' || /ḍaʿīf|weak/i.test(r.grade ?? '');
}

export interface MappedReference extends ReferenceEntry {
  /** Where people see it: screen, section and item, with a link. */
  places: RefPlace[];
  /** Code comments citing it, when no screen shows it (a rule in the code). */
  codeNotes: number;
  /** Source files that cite it (for the admin checklist and the native app). */
  files: string[];
  /** Date of the sunnah.com API check, when it covered this reference. */
  apiCheck?: string;
  manual?: ManualCheck;
}

type Usage = Record<string, { places: RefPlace[]; files: string[]; codeNotes?: number }>;
const USAGE = usageJson as Usage;

/** The registry with its places, and the manual checks when given (they come
 * from the server: GET /api/references/checks). */
export function mappedReferences(
  manual: Record<string, ManualCheck> = {},
  usage: Usage = USAGE
): MappedReference[] {
  return REFERENCES.map((r) => {
    const u = usage[r.id];
    const m = manual[r.id];
    return {
      ...r,
      places: (u?.places ?? []).filter((p) => p.page in REF_PAGES),
      codeNotes: u?.codeNotes ?? 0,
      files: u?.files ?? [],
      ...(API_CHECKED.has(r.id) ? { apiCheck: API_CHECK.date } : {}),
      ...(m ? { manual: m } : {}),
    };
  });
}

/** How anyone can help check a reference (also in the README). */
export const CONTRIBUTE = {
  githubIssueForm: `${REPO_URL}/issues/new?template=reference-check.yml`,
  feedbackForm: 'https://bustandeen.com/feedback?topic=reference',
  credit:
    'An accepted check is marked "Checked at the source" with the GitHub username of the person who checked it, if they agreed to be named.',
} as const;

/** The /references.json document: the registry and where each reference is
 * used. Manual checks change without a deploy, so they are not in this file:
 * read them from GET /api/references/checks. Stable key order so diffs stay
 * readable. */
export function referencesDocument(usage: Usage = USAGE) {
  return {
    about:
      'Bustandeen reference map: every Quran, hadith, scholarly, fiqh and data source the app cites, what it is used for, where it appears, and how it was desk-checked (hadith: also against the sunnah.com API, see apiCheck). Desk checks are not a scholar’s review. Manual checks (a person at the source, or a scholar) are live at manualChecksUrl.',
    deskCheck: DESK_CHECK,
    apiCheck: API_CHECK,
    contribute: CONTRIBUTE,
    manualChecksUrl: 'https://bustandeen.com/api/references/checks',
    pages: REF_PAGES,
    references: mappedReferences({}, usage).map(({ manual: _manual, ...r }) => r),
  };
}
