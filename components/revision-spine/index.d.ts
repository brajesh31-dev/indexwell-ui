export interface RevisionInput {
  id: string; label: string; date?: string; summary?: string; changes?: readonly string[];
}
export interface SpineRevision {
  id: string; label: string; date: string; summary: string; changes: string[];
}
export interface RevisionSpineValue { revisions: SpineRevision[]; selectedId: string | null; index: number }
export interface RevisionSpineChange extends RevisionSpineValue {
  source: 'pointer' | 'touch' | 'keyboard' | 'form' | 'button';
}
export function normalizeRevisionList(value: unknown): SpineRevision[];
export function projectRevisionIndex(x: number, left: number, width: number, count: number): number;
export class RevisionSpine extends HTMLElement {
  get revisions(): SpineRevision[];
  set revisions(value: readonly RevisionInput[]);
  selectedId: string | null;
  readonly value: RevisionSpineValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-revision-spine': RevisionSpine }
  interface HTMLElementEventMap { revisionspinechange: CustomEvent<RevisionSpineChange> }
}
