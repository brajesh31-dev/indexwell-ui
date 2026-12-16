export type TriageLane = 'inbox' | 'needs-work' | 'cleared';
export interface TriageRecordInput { id: string; title: string; subtitle?: string; lane?: TriageLane }
export interface TriageRecord { id: string; title: string; subtitle: string; lane: TriageLane }
export interface TriageValue { records: TriageRecord[]; canUndo: boolean }
export interface TriageChange extends TriageValue {
  action: 'move' | 'undo'; source: 'pointer' | 'touch' | 'form' | 'keyboard'; id: string;
  from: TriageLane; to: TriageLane;
}
export const TRIAGE_LANES: readonly TriageLane[];
export function normalizeTriageRecords(value: unknown): TriageRecord[];
export function moveTriageRecords(value: unknown, id: string, to: TriageLane): TriageRecord[];
export class ReviewTriageTray extends HTMLElement {
  get records(): TriageRecord[];
  set records(value: readonly TriageRecordInput[]);
  readonly value: TriageValue;
  move(id: string, lane: TriageLane): boolean;
  undo(): boolean;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-review-triage-tray': ReviewTriageTray }
  interface HTMLElementEventMap { reviewtriagechange: CustomEvent<TriageChange> }
}
