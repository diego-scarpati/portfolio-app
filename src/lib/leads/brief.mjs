// Copy only the public form fields. The notification recipient is server configuration.
export function cleanBrief(input) {
  if (!input || typeof input !== "object") return null;
  const brief = {};
  for (const [field, max] of Object.entries({
    name: 100,
    email: 254,
    company: 200,
    service: 100,
    budget: 100,
    message: 5000,
  })) {
    const value = input[field] ?? "";
    if (typeof value !== "string" || value.length > max) return null;
    if (field !== "message" && /[\r\n\u0000-\u001f\u007f]/u.test(value))
      return null;
    brief[field] = value.trim();
  }
  if (
    brief.name.length < 2 ||
    brief.message.length < 10 ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/u.test(brief.email)
  )
    return null;
  return brief;
}

export const validId = (id) =>
  typeof id === "string" &&
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id);

export function notification(brief, to) {
  return {
    from: "Portfolio Contact <onboarding@resend.dev>",
    to,
    subject: `New project brief from ${brief.name}${brief.company ? ` (${brief.company})` : ""}`,
    text: `Name: ${brief.name}\nEmail: ${brief.email}\nCompany: ${brief.company || "Not specified"}\nService: ${brief.service}\nBudget: ${brief.budget}\n\nProject Description:\n${brief.message}`,
  };
}
