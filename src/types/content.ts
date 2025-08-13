export type Emotion =
  | "happy"
  | "sad"
  | "angry"
  | "fear"
  | "surprise"
  | "love"
  | "calm"
  | "excited"
  | "grateful"
  | "confused"
  | "neutral";

export interface Story {
  id: string;
  emotion: Emotion;
  text: string;
  createdAt: string;
  likes: number;
  comments: { id: string; text: string; createdAt: string }[];
}
