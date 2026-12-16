export interface ArchiveRecordInput { id: string; title: string; subtitle?: string }
export interface ArchiveRecord { id: string; title: string; subtitle: string }
export interface ArchiveBasketValue {
  records: ArchiveRecord[]; selectedIds: string[]; selectedRecords: ArchiveRecord[];
  capacity: number; canUndo: boolean;
}
export interface ArchiveBasketSnapshot {
  readonly records: readonly Readonly<ArchiveRecord>[];
  readonly selectedIds: readonly string[];
  readonly selectedRecords: readonly Readonly<ArchiveRecord>[];
  readonly capacity: number;
  readonly canUndo: boolean;
}
export interface ArchiveBasketChange extends ArchiveBasketSnapshot {
  readonly action: 'add' | 'remove' | 'clear' | 'undo';
  readonly id: string | null;
  readonly source: 'form' | 'button' | 'keyboard' | 'touch';
}
export interface ArchiveBasketHandoff extends ArchiveBasketSnapshot { readonly source: 'button' | 'keyboard' | 'touch' }
export function normalizeArchiveRecords(value: unknown): ArchiveRecord[];
export function normalizeBasketCapacity(value?: unknown): number;
export function normalizeBasketSelection(value: unknown, records: unknown, capacity?: unknown): string[];
export class ArchiveSelectionBasket extends HTMLElement {
  get records(): ArchiveRecord[];
  set records(value: readonly ArchiveRecordInput[]);
  get selectedIds(): string[];
  set selectedIds(value: readonly string[]);
  capacity: number;
  readonly value: ArchiveBasketValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-archive-selection-basket': ArchiveSelectionBasket }
  interface HTMLElementEventMap {
    archiveselectionchange: CustomEvent<ArchiveBasketChange>;
    archiveselectionhandoff: CustomEvent<ArchiveBasketHandoff>;
  }
}
