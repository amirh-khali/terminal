export interface ResumeProfile {
  network: string;
  username?: string;
  url?: string;
}

export interface ResumeWork {
  name: string;
  position?: string;
  url?: string;
  description?: string;
  startDate: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
  keywords?: string[];
}

export interface ResumeEducation {
  institution: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
}

export interface ResumeAward {
  title: string;
  awarder?: string;
  date?: string;
  summary?: string;
}

export interface ResumeSkill {
  name: string;
  level?: string;
  keywords?: string[];
}

export interface Resume {
  basics: {
    name: string;
    label?: string;
    email?: string;
    url?: string;
    summary?: string;
    profiles?: ResumeProfile[];
  };
  work?: ResumeWork[];
  education?: ResumeEducation[];
  awards?: ResumeAward[];
  skills?: ResumeSkill[];
}
