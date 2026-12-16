export type CitationFormat = 'research-note' | 'catalog-label' | 'markdown-link';
export interface CitationRecordInput {
  id: string; title: string; author?: string; year?: string | number;
  collection?: string; referenceCode?: string; url?: string;
}
export interface CitationRecord {
  id: string; title: string; author: string; year: string;
  collection: string; referenceCode: string; url: string;
}
export interface CitationSlipValue { record: CitationRecord | null; format: CitationFormat; text: string }
export interface CitationSlipSnapshot { readonly record: Readonly<CitationRecord> | null; readonly format: CitationFormat; readonly text: string }
export interface CitationSlipFormatChange extends CitationSlipSnapshot { readonly source: 'form' }
export interface CitationSlipCopy extends CitationSlipSnapshot {
  readonly source: 'button' | 'keyboard' | 'touch'; readonly method: 'clipboard';
}
export const CITATION_FORMATS: readonly CitationFormat[];
export function normalizeCitationFormat(value: unknown): CitationFormat;
export function normalizeCitationUrl(value: unknown): string;
export function normalizeCitationRecord(value: unknown): CitationRecord | null;
export function formatCitation(record: unknown, format?: CitationFormat): string;
export class CitationSlip extends HTMLElement {
  get record(): CitationRecord | null;
  set record(value: CitationRecordInput | null);
  format: CitationFormat;
  readonly value: CitationSlipValue;
}
declare global {
  interface HTMLElementTagNameMap { 'iw-citation-slip': CitationSlip }
  interface HTMLElementEventMap {
    citationslipformatchange: CustomEvent<CitationSlipFormatChange>;
    citationslipcopy: CustomEvent<CitationSlipCopy>;
  }
}
