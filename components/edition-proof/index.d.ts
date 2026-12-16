export interface EditionField { id: string; label: string; value: string; }
export type EditionStatus = 'added' | 'removed' | 'changed' | 'unchanged';
export interface EditionRow { id: string; label: string; before: string | null; after: string | null; status: EditionStatus; }
export interface EditionProofValue { before: EditionField[]; after: EditionField[]; rows: EditionRow[]; changesOnly: boolean; }
export interface EditionProofFilterDetail {
  readonly before: readonly Readonly<EditionField>[];
  readonly after: readonly Readonly<EditionField>[];
  readonly rows: readonly Readonly<EditionRow>[];
  readonly changesOnly: boolean;
  readonly visibleCount: number;
}
export function normalizeEditionFields(fields: unknown): EditionField[];
export function compareEditionFields(before: unknown, after: unknown): EditionRow[];
export class EditionProof extends HTMLElement {
  beforeFields: EditionField[];
  afterFields: EditionField[];
  changesOnly: boolean;
  readonly value: EditionProofValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-edition-proof': EditionProof; }
  interface HTMLElementEventMap { editionprooffilter: CustomEvent<EditionProofFilterDetail>; }
}
