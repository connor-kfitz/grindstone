export interface PrFileChange {
  path: string;
  changedLines: number;
}

export interface PrScopeReport {
  changedLines: number;
  features: string[];
  problems: string[];
}

export interface ProofEntry {
  feature: string;
  subFeature: string;
  screenshot: string | null;
  ariaSnapshot: string | null;
}
