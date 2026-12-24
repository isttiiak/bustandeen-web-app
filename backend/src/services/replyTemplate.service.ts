import ReplyTemplate, { type IReplyTemplate } from '../models/ReplyTemplate.js';
import { httpError } from '../utils/httpError.js';

export interface ReplyTemplateInput {
  title: string;
  en: string;
  bn: string;
}

const LIMIT = 200;
const MISSING = 'This saved reply no longer exists.';

export const listTemplates = async (): Promise<IReplyTemplate[]> =>
  ReplyTemplate.find().sort({ title: 1 }).limit(LIMIT);

export const createTemplate = async (
  input: ReplyTemplateInput,
  updatedBy: string
): Promise<IReplyTemplate> => {
  if ((await ReplyTemplate.countDocuments()) >= LIMIT)
    throw httpError(400, `There are already ${LIMIT} saved replies. Delete one first.`);
  return ReplyTemplate.create({ ...input, updatedBy });
};

export const updateTemplate = async (
  id: string,
  input: ReplyTemplateInput,
  updatedBy: string
): Promise<IReplyTemplate> => {
  const doc = await ReplyTemplate.findById(id);
  if (!doc) throw httpError(404, MISSING);
  doc.title = input.title;
  doc.en = input.en;
  doc.bn = input.bn;
  doc.updatedBy = updatedBy;
  await doc.save();
  return doc;
};

/** Returns what it was called, for the audit log. */
export const deleteTemplate = async (id: string): Promise<string> => {
  const doc = await ReplyTemplate.findByIdAndDelete(id);
  if (!doc) throw httpError(404, MISSING);
  return doc.title;
};
