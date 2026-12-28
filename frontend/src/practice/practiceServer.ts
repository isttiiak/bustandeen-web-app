import type { AdminFeedbackMessage } from '../hooks/useAdminFeedback.js';
import type { UpdateAudience } from '../hooks/useAdminUpdateEmails.js';
import type { Donation } from '../types/api.js';
import type { ManualStatus } from '../data/references/referenceExport.js';
import { ME, practiceData, practiceId } from './practiceData.js';
import type { PracticeArea } from './practiceMode.js';

/** One request, as the panel makes it. */
export interface PracticeRequest {
  method: string;
  path: string;
  params?: Record<string, unknown>;
  search?: string;
  body?: Record<string, unknown>;
}
export type PracticeAnswer = [status: number, body: object];

const NOT_HERE: PracticeAnswer = [
  409,
  { error: 'Practice mode cannot do this one. Nothing was changed.' },
];
const GONE: PracticeAnswer = [404, { error: 'It is no longer here.' }];
const TRAILER = 'Warm regards,\nBustandeen\nNourish Your Deen';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const has = (search: string, ...texts: (string | null | undefined)[]) =>
  texts.some((t) => t?.toLowerCase().includes(search.toLowerCase()));

/**
 * The server of practice mode: it lives in this page's memory and answers as
 * the real one does for an Ansar of one area. What it does not know, it
 * refuses; it never passes a request on.
 */
export function createPracticeServer(area: PracticeArea) {
  const db = practiceData();
  let made = 100;
  const newId = () => practiceId('9', ++made);
  const now = () => new Date().toISOString();
  const find = <T extends { _id: string }>(list: T[], id: string | undefined) =>
    list.find((x) => x._id === id);

  /** Filters shared by the lists: one entry by id, or a status. */
  const picked = <T extends { _id: string; status: string }>(
    list: T[],
    { params = {} }: PracticeRequest
  ) =>
    params.id
      ? list.filter((x) => x._id === params.id)
      : list.filter((x) => !params.status || x.status === params.status);
  const byAge = (a: { createdAt: string }, b: { createdAt: string }) =>
    a.createdAt.localeCompare(b.createdAt);
  const page = (total: number) => ({ total, page: 1, limit: 50 });

  const queue = () => {
    const open = [
      ...db.donations
        .filter((d) => d.status === 'pending')
        .map((d) => ({
          id: d._id,
          kind: 'sadaqah' as const,
          title: `Donation of ৳${d.amount.toLocaleString('en')}`,
          detail: `${d.paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} ${d.transactionId}`,
          createdAt: d.createdAt,
        })),
      ...db.requests
        .filter((r) => r.status === 'pending')
        .map((r) => ({
          id: r._id,
          kind: 'zikr' as const,
          title: `Zikr request: ${r.name}`,
          detail: r.source ?? 'No source given',
          createdAt: r.createdAt,
        })),
      ...db.messages
        .filter((m) => m.status === 'open')
        .map((m) => ({
          id: m._id,
          kind: 'feedback' as const,
          title: m.kind === 'contact' ? 'Contact message' : `Feedback: ${m.category.join(', ')}`,
          detail: m.message,
          createdAt: m.createdAt,
        })),
    ].filter((i) => (area === 'sadaqah') === (i.kind === 'sadaqah'));
    const count = (kind: string) => open.filter((i) => i.kind === kind).length;
    return {
      counts:
        area === 'sadaqah'
          ? { sadaqah: count('sadaqah') }
          : { zikr: count('zikr'), feedback: count('feedback') },
      items: open.sort(byAge),
    };
  };

  const search = (text: string) => [
    ...(area === 'sadaqah'
      ? db.donations
          .filter((d) => has(text, d.donorName, d.email, d.transactionId))
          .map((d) => ({
            kind: 'donation',
            id: d._id,
            title: d.donorName ?? 'Anonymous',
            detail: d.transactionId,
          }))
      : [
          ...db.requests
            .filter((r) => has(text, r.name, r.userEmail))
            .map((r) => ({ kind: 'zikr', id: r._id, title: r.name, detail: r.status })),
          ...db.messages
            .filter((m) => has(text, m.name, m.email, m.message))
            .map((m) => ({ kind: 'feedback', id: m._id, title: m.name, detail: m.message })),
        ]),
  ];

  /** The totals of the public Sadaqah page, which the panel shows too. */
  const totals = () => {
    const verified = db.donations.filter((d) => d.status === 'verified');
    return {
      totalVerifiedAmount: verified.reduce((sum, d) => sum + d.amount, 0),
      totalVerifiedCount: verified.length,
      totalContributors: new Set(verified.map((d) => d.email)).size,
      lastUpdated: now(),
      quarterlyBreakdown: [],
    };
  };

  const sadaqah = (r: PracticeRequest, [first, second]: string[]): PracticeAnswer => {
    const { method, params = {}, body = {} } = r;
    if (first === 'expenses' && !second) {
      if (method === 'post')
        db.expenses.unshift({
          _id: newId(),
          date: String(body.date),
          amount: Number(body.amount),
          description: String(body.description),
          createdBy: ME,
          createdAt: now(),
          updatedAt: now(),
        });
      return [200, { expenses: db.expenses }];
    }
    if (method === 'get' && first === 'pending')
      return [200, { donations: db.donations.filter((d) => d.status === 'pending').sort(byAge) }];
    if (method === 'get' && first === 'all') {
      const text = r.search ?? '';
      const donations = picked(db.donations, r).filter(
        (d) => !text || has(text, d.donorName, d.email, d.phone, d.transactionId)
      );
      return [200, { donations, ...page(donations.length), limit: 20 }];
    }
    const donation = find(db.donations, first);
    if (!donation) return NOT_HERE;
    const name = donation.donorName ?? 'there';
    if (method === 'get' && second === 'email-draft')
      return [
        200,
        {
          subject: 'Your donation',
          body:
            params.type === 'verified'
              ? `Assalamu alaikum ${name},\n\nWe received your donation of ${donation.amount} BDT (${donation.transactionId}). JazakAllahu khairan.\n\nBustandeen`
              : `Assalamu alaikum ${name},\n\nWe could not find the transaction ${donation.transactionId}. [Write the reason here.] Please check the ID and send it again.\n\nBustandeen`,
        },
      ];
    if (method === 'patch' && (second === 'verify' || second === 'reject')) {
      if (donation.status !== 'pending')
        return [409, { error: 'This donation was already handled.' }];
      const change: Partial<Donation> = {
        status: second === 'verify' ? 'verified' : 'rejected',
        verifiedAt: second === 'verify' ? now() : null,
        verifiedBy: ME,
      };
      return [200, { donation: Object.assign(donation, change), emailSent: true }];
    }
    return NOT_HERE;
  };

  const zikr = (r: PracticeRequest, [id, step]: string[]): PracticeAnswer => {
    const { method, params = {}, body = {} } = r;
    if (method === 'get' && !id) {
      const requests = picked(db.requests, r);
      return [200, { requests, ...page(requests.length) }];
    }
    const request = find(db.requests, id);
    if (!request) return NOT_HERE;
    if (method === 'get' && step === 'email-draft') {
      const twin = request.possibleDuplicateOf?.name;
      const text =
        params.type === 'approved'
          ? `"${request.name}" is now in the library. JazakAllahu khairan for suggesting it.`
          : twin
            ? `"${request.name}" is already in the library as "${twin}". JazakAllahu khairan.`
            : `We could not add "${request.name}" yet, because we found no reliable source for it.`;
      return [
        200,
        {
          subject: 'Your zikr request',
          body: `Assalamu alaikum,\n\n${text}\n\nBustandeen`,
          isDuplicate: !!twin,
        },
      ];
    }
    if (method === 'post' && (step === 'approve' || step === 'reject')) {
      if (request.status !== 'pending')
        return [409, { error: 'This request was already handled.' }];
      Object.assign(request, {
        status: step === 'approve' ? 'approved' : 'rejected',
        reviewedBy: ME,
        reviewedAt: now(),
        adminNote: body.adminNote,
        audioAdded: body.audioAdded,
      });
      return [200, { request, emailSent: true }];
    }
    return NOT_HERE;
  };

  const feedbackType = (m: AdminFeedbackMessage, type: unknown) =>
    !type || (m.kind === type && (type === 'feedback' || type === 'contact'));

  const othersOpen = (message: AdminFeedbackMessage) =>
    db.messages.filter(
      (m) => m !== message && m.status === 'open' && m.email && m.email === message.email
    );

  const feedback = (r: PracticeRequest, [id, step]: string[]): PracticeAnswer => {
    const { method, params = {}, body = {} } = r;
    if (method === 'get' && !id) {
      const text = r.search ?? '';
      const messages = picked(db.messages, r)
        .filter((m) => feedbackType(m, params.type))
        .filter((m) => !text || has(text, m.name, m.email, m.message, m.adminNote))
        .sort(byAge);
      if (params.sort !== 'oldest') messages.reverse();
      const moreOpen = Object.fromEntries(messages.map((m) => [m._id, othersOpen(m).length]));
      return [200, { messages, moreOpen, ...page(messages.length) }];
    }
    const message = find(db.messages, id);
    if (!message) return NOT_HERE;
    const answered = { status: 'replied' as const, repliedBy: ME, repliedAt: now() };
    const others = othersOpen(message);
    if (method === 'get' && step === 'same-sender')
      return [200, { messages: [...others].sort(byAge) }];
    if (method === 'post' && step === 'reply') {
      const also = Array.isArray(body.also) ? body.also : [];
      for (const m of [message, ...others.filter((o) => also.includes(o._id))])
        Object.assign(m, answered, {
          replies: [...(m.replies ?? []), { body: String(body.body), sentAt: now(), sentBy: ME }],
        });
    } else if (method === 'patch' && step === 'note') message.adminNote = String(body.note);
    else if (method === 'patch' && step === 'archive') message.status = 'archived';
    else if (method === 'patch' && step === 'mark-replied-external')
      Object.assign(message, answered);
    else return NOT_HERE;
    return [200, { message }];
  };

  const templates = ({ method, body = {} }: PracticeRequest, [id]: string[]): PracticeAnswer => {
    const text = { title: String(body.title), en: String(body.en), bn: String(body.bn) };
    if (method === 'post') db.templates.push({ _id: newId(), ...text });
    else if (method === 'put') {
      const template = find(db.templates, id);
      if (!template) return GONE;
      Object.assign(template, text);
    } else if (method !== 'get') return NOT_HERE;
    return [200, { templates: db.templates }];
  };

  const banners = (
    { method, body = {} }: PracticeRequest,
    [id, step]: string[]
  ): PracticeAnswer => {
    if (method === 'post') {
      // One banner for each audience, as on the site.
      for (const b of db.announcements)
        if ((b.country ?? null) === (body.country ?? null)) b.active = false;
      db.announcements.unshift({
        ...body,
        _id: newId(),
        title: String(body.title),
        body: String(body.body),
        active: true,
        createdBy: ME,
        createdAt: now(),
      });
    } else if (method === 'patch') {
      const banner = find(db.announcements, id);
      if (!banner) return GONE;
      Object.assign(banner, step === 'deactivate' ? { active: false } : body);
    } else if (method !== 'get') return NOT_HERE;
    return [200, { announcements: db.announcements }];
  };

  const updates = ({ method, body = {} }: PracticeRequest, [id, step]: string[]) => {
    if (method === 'get' && id === 'audience')
      return [
        200,
        {
          brothers: 40,
          sisters: 35,
          notSet: 1,
          notSetUsers: [{ uid: 'practice9', email: 'person9@practice.example', name: 'Person 9' }],
          notSetListTruncated: false,
          optedOut: 2,
          trailer: TRAILER,
          maxLength: 10_000,
          sender: 'ansar@practice.example',
        },
      ] satisfies PracticeAnswer;
    if (method === 'get' && !id) return [200, { campaigns: db.campaigns }] satisfies PracticeAnswer;
    if (method === 'post' && !id) {
      const custom = body.customEmails as string[] | undefined;
      const audience = (custom ? 'custom' : body.audience) as UpdateAudience;
      const people = { brother: 40, sister: 35, all: 75, custom: custom?.length ?? 0 }[audience];
      const chosen = (body.selectedUids as string[] | undefined)?.length ?? 0;
      const total = people + (body.notSetMode === 'include' ? 1 : chosen);
      const campaign = {
        _id: newId(),
        subject: String(body.subject),
        body: String(body.body),
        audience,
        createdBy: ME,
        createdAt: now(),
        total,
        sent: 0,
        failed: 0,
        pending: total,
        skipped: 0,
        state: 'prepared' as const,
        pausedReason: null,
        working: false,
      };
      db.campaigns.unshift(campaign);
      return [200, { campaign }] satisfies PracticeAnswer;
    }
    const campaign = find(db.campaigns, id);
    if (!campaign) return NOT_HERE;
    if (method === 'post' && step === 'cancel') {
      campaign.state = 'cancelled';
      return [200, { campaign }] satisfies PracticeAnswer;
    }
    if (method === 'get' && !step)
      return [
        200,
        { summary: campaign, body: campaign.body, recipients: [] },
      ] satisfies PracticeAnswer;
    return NOT_HERE;
  };

  const moon = ({ method, body = {} }: PracticeRequest, [id]: string[]): PracticeAnswer => {
    const rebuild = { ok: true, requested: false, detail: 'Practice: no page was changed.' };
    if (method === 'get') return [200, { records: db.moon }];
    if (method === 'post') {
      const record = {
        country: String(body.country),
        hijriYear: Number(body.hijriYear),
        hijriMonth: Number(body.hijriMonth),
        startDate: String(body.startDate),
        note: String(body.note),
        ...(body.sourceUrl ? { sourceUrl: String(body.sourceUrl) } : {}),
        _id: newId(),
        active: true,
        createdBy: ME,
        createdAt: now(),
      };
      const old = find(db.moon, String(body.replaces));
      if (old) Object.assign(old, { active: false, deactivatedBy: ME, deactivatedAt: now() });
      db.moon.unshift(record);
      return [200, { record, rebuild }];
    }
    const record = find(db.moon, id);
    if (!record) return GONE;
    Object.assign(record, { active: false, deactivatedBy: ME, deactivatedAt: now() });
    return [200, { record, rebuild }];
  };

  const references = ({ method, body = {} }: PracticeRequest, [, id]: string[]): PracticeAnswer => {
    const checks = new Map(Object.entries(db.checks));
    if (method === 'put')
      checks.set(String(body.refId), {
        status: body.status as ManualStatus,
        by: String(body.by),
        date: String(body.date),
        ...(body.note ? { note: String(body.note) } : {}),
        savedBy: ME,
      });
    else if (method === 'delete' && id) checks.delete(decodeURIComponent(id));
    db.checks = Object.fromEntries(checks);
    return [200, { checks: db.checks, check: checks.get(String(body.refId)) }];
  };

  const preview = ({ body = {} }: PracticeRequest, [step]: string[]): PracticeAnswer =>
    step === 'test'
      ? // Nothing is sent, so it must not say that it was.
        [409, { error: 'Practice mode sends no emails, so there is no test.' }]
      : [
          200,
          {
            from: 'ansar@practice.example',
            to: ME,
            html: `<p style="white-space:pre-wrap;font-family:sans-serif">${escapeHtml(String(body.body))}</p>`,
          },
        ];

  const AREAS = new Map<string, (r: PracticeRequest, rest: string[]) => PracticeAnswer>(
    area === 'sadaqah'
      ? [['sadaqah', sadaqah]]
      : [
          ['zikr-requests', zikr],
          ['feedback', feedback],
          ['reply-templates', templates],
          ['announcements', banners],
          ['update-emails', updates],
          ['moon-sighting', moon],
          ['references', references],
          ['email-preview', preview],
        ]
  );

  return (request: PracticeRequest): PracticeAnswer => {
    const [, name = '', ...rest] = /^\/api\/admin\/([^/]+)\/?(.*)$/.exec(request.path) ?? [];
    const parts = rest.join('').split('/').filter(Boolean);
    if (request.method === 'get' && name === 'stats' && parts[0] === 'queue') return [200, queue()];
    if (request.method === 'get' && name === 'search')
      return [200, { results: search(request.search ?? '') }];
    if (request.method === 'get' && request.path === '/api/sadaqah/stats') return [200, totals()];
    const answer = AREAS.get(name)?.(request, parts) ?? NOT_HERE;
    // A copy, as over a network: the screen must not hold the server's own data.
    return structuredClone(answer);
  };
}
