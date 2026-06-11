export type Project = {
  id: string;
  name: string;
  artist: string;
  sampleImageUrls: string[];
  order?: number;
};

export type LabelRow = {
  project_id: string;
  tag: string;
  tagger: string;
};

export type ReviewRow = {
  project_id: string;
  tagger: string;
};

export type Mode = "suggestions" | "blind";
