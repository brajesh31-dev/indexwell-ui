export interface PressLabelInput { id: string; title: string; description?: string }
export interface PressLabel { id: string; title: string; description: string }
export interface PressRecordInput { id: string; title: string; subtitle?: string }
export interface PressRecord { id: string; title: string; subtitle: string }
export interface LabelPressValue { record: PressRecord | null; labels: PressLabel[]; activeLabelIds: string[]; canUndo: boolean }
export interface LabelPressChange extends LabelPressValue {
  action: 'apply' | 'remove' | 'undo'; id: string; source: 'button' | 'keyboard' | 'touch'; active: boolean;
}
export function normalizePressLabels(value: unknown): PressLabel[];
export function normalizePressRecord(value: unknown): PressRecord | null;
export function normalizeActiveLabelIds(value: unknown, labels: unknown): string[];
export class LabelPress extends HTMLElement {
  get record(): PressRecord | null;
  set record(value: PressRecordInput | null);
  get labels(): PressLabel[];
  set labels(value: readonly PressLabelInput[]);
  get activeLabelIds(): string[];
  set activeLabelIds(value: readonly string[]);
  readonly value: LabelPressValue;
  toggleLabel(id: string): boolean;
  undo(): boolean;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-label-press': LabelPress }
  interface HTMLElementEventMap { labelpresschange: CustomEvent<LabelPressChange> }
}
