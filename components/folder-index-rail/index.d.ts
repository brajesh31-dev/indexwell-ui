export type FolderFileKind = 'brief' | 'proof' | 'notes';
export interface FolderFileInput {
  id: string;
  title: string;
  subtitle?: string;
  format?: string;
  revision?: string;
  description?: string;
  checks?: readonly string[];
  kind?: FolderFileKind;
}
export interface FolderFile {
  id: string; title: string; subtitle: string; format: string; revision: string;
  description: string; checks: string[]; kind: FolderFileKind;
}
export interface FolderIndexValue { open: boolean; selectedId: string | null; files: FolderFile[] }
export interface FolderIndexChange extends FolderIndexValue {
  action: 'open' | 'close' | 'select';
  source: 'button' | 'keyboard' | 'touch';
}
export function normalizeFolderFiles(value: unknown): FolderFile[];
export class FolderIndexRail extends HTMLElement {
  open: boolean;
  get files(): FolderFile[];
  set files(value: readonly FolderFileInput[]);
  selectedId: string | null;
  readonly value: FolderIndexValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-folder-index-rail': FolderIndexRail }
  interface HTMLElementEventMap { folderindexchange: CustomEvent<FolderIndexChange> }
}
