export interface Command {
  command: string;
  outputs: string[];
  html?: boolean;
  cancelled?: boolean;
}
