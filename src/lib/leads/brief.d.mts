type Brief = Record<
  "name" | "email" | "company" | "service" | "budget" | "message",
  string
>;
export function cleanBrief(input: unknown): Brief | null;
export function validId(id: unknown): boolean;
export function notification(
  brief: Brief,
  to: string
): { from: string; to: string; subject: string; text: string };
