export interface ShelfRecord { id: string; title: string; date: string }
export interface ShelfRange { start: string; end: string }
export interface ShelfDateSpanValue { records: ShelfRecord[]; range: ShelfRange; results: ShelfRecord[] }
export interface ShelfDateSpanChange {
  readonly records: readonly Readonly<ShelfRecord>[];
  readonly range: Readonly<ShelfRange>;
  readonly results: readonly Readonly<ShelfRecord>[];
  readonly action: 'apply' | 'reset';
  readonly source: 'keyboard' | 'button' | 'touch';
}
export function normalizeCivilDate(value: unknown): string;
export function civilDateToDay(value: unknown): number | null;
export function civilDayToDate(value: unknown): string;
export function normalizeShelfRecords(value: unknown): ShelfRecord[];
export function normalizeShelfRange(value: unknown): ShelfRange | null;
export function filterShelfRecords(value: unknown, range: unknown): ShelfRecord[];
export class ShelfDateSpan extends HTMLElement {
  get records(): ShelfRecord[];
  set records(value: readonly ShelfRecord[]);
  range: ShelfRange;
  readonly draftRange: ShelfRange;
  readonly value: ShelfDateSpanValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-shelf-date-span': ShelfDateSpan }
  interface HTMLElementEventMap { shelfdatespanchange: CustomEvent<ShelfDateSpanChange> }
}
