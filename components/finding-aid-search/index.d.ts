export interface FindingAidRecord { id:string; title:string; type:string; summary?:string; reference?:string; }
export interface NormalizedFindingAidRecord extends FindingAidRecord { summary:string; reference:string; }
export interface FindingAidValue { records:NormalizedFindingAidRecord[]; query:string; facet:string; results:NormalizedFindingAidRecord[]; }
export interface FindingAidSelectDetail { readonly id:string; readonly record:Readonly<NormalizedFindingAidRecord>; readonly query:string; readonly facet:string; }
export function normalizeFindingAidRecords(records:unknown):NormalizedFindingAidRecord[];
export function searchFindingAid(records:unknown,query?:string,facet?:string):NormalizedFindingAidRecord[];
export class FindingAidSearch extends HTMLElement {
 get records():NormalizedFindingAidRecord[];
 set records(value:FindingAidRecord[]);
 query:string;
 facet:string;
 readonly value:FindingAidValue;
}
declare global {
 interface HTMLElementTagNameMap {'iw-finding-aid-search':FindingAidSearch;}
 interface HTMLElementEventMap {findingaidselect:CustomEvent<FindingAidSelectDetail>;}
}
