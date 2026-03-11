export interface JDStrength {
  point: string;
  evidence: string;
}

export interface JDPartialMatch {
  point: string;
  context: string;
}

export interface JDGap {
  point: string;
  mitigation: string;
}

export type ExcitementLevel = 'dream_role' | 'very_interested' | 'interested' | 'open_to_it' | 'not_ideal' | 'hard_pass' | 'lol';
export type CompanyMatch = 'dream_company' | 'top_industry' | 'good_fit' | 'neutral' | 'mismatch' | 'troll';

export interface JDAnalysis {
  fitScore: number;
  summary: string;
  personalTake: string;
  roleTitle?: string;
  company?: string;
  excitementLevel?: ExcitementLevel;
  companyMatch?: CompanyMatch;
  strengths: JDStrength[];
  partialMatches: JDPartialMatch[];
  gaps: JDGap[];
  recommendations: string[];
  relevantExperience: string[];
  topMatchedProjects?: string[];
}
