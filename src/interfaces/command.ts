export interface Command {
  command: string;
  outputs: string[];
  html?: boolean;
  cancelled?: boolean;
  // Set when someone other than the guest typed the line (the homepage intro).
  user?: string;
}
