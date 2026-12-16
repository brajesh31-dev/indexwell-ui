export interface ReferenceRecordInput { id: string; title: string; subtitle?: string }
export interface ReferenceRecord { id: string; title: string; subtitle: string }
export interface ReferenceLink { sourceId: string; targetId: string }
export interface ReferenceLedgerValue {
  sources: ReferenceRecord[]; targets: ReferenceRecord[]; links: ReferenceLink[];
  selectedSourceId: string | null; selectedTargetId: string | null; canUndo: boolean;
}
export interface ReferenceLedgerChange extends ReferenceLedgerValue {
  action: 'link' | 'unlink' | 'undo'; sourceId: string; targetId: string | null;
  previousTargetId: string | null; source: 'button' | 'keyboard' | 'touch';
}
export function normalizeReferenceRecords(value: unknown): ReferenceRecord[];
export function normalizeReferenceLinks(value: unknown, sources: unknown, targets: unknown): ReferenceLink[];
export class ReferenceLedger extends HTMLElement {
  get sources(): ReferenceRecord[];
  set sources(value: readonly ReferenceRecordInput[]);
  get targets(): ReferenceRecord[];
  set targets(value: readonly ReferenceRecordInput[]);
  get links(): ReferenceLink[];
  set links(value: readonly ReferenceLink[]);
  get selectedSourceId(): string | null;
  set selectedSourceId(value: string);
  selectedTargetId: string | null;
  readonly value: ReferenceLedgerValue;
  link(sourceId: string, targetId: string): boolean;
  unlink(sourceId: string): boolean;
  undo(): boolean;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-reference-ledger': ReferenceLedger }
  interface HTMLElementEventMap { referenceledgerchange: CustomEvent<ReferenceLedgerChange> }
}
