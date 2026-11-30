// A pure text formatter. Input can supply literal text, never operations.
function excerpt(message) {
  const line = message.trim().replace(/\s+/gu, " ");
  const firstSentence = line.match(/^.{1,180}?(?:[.!?](?=\s|$)|$)/u);
  return firstSentence?.[0] ?? line.slice(0, 177).replace(/\s+\S*$/u, "") + "…";
}

function nextStep(service, message) {
  // Ask only when the brief mentions the feature and leaves its next step open.
  if (
    /\bwaitlist\b/i.test(message) &&
    !/\b(no|not|never|without|avoid|exclude|skip)\b/i.test(message) &&
    !/\b(notif\w*|alert\w*|email\w*|text\w*|sms|manual\w*|automat\w*|first|next|order|fifo|offer\w*|invit\w*|contact\w*|promot\w*|priorit\w*|claim\w*|assign\w*)\b/i.test(
      message
    )
  ) {
    return "When a spot opens up, how would you like it offered to the people on the waitlist?";
  }
  if (
    /\b(?:can we|could we|let’s|let's|happy to)\s+(?:schedule |arrange |book |have |jump on )?(?:a |a short |a quick )?(?:call|chat)\b/i.test(
      message
    )
  )
    return "Happy to talk it through on a short call.";
  if (
    service === "Landing Page" &&
    !/\b(sign.?up|book\w*|call\w*|click\w*|contact|lead\w*|buy|purchas\w*|sell|sales|donat\w*|download\w*|regist\w*|reserv\w*|join|subscrib\w*|waitlist|inform\w*|awareness|enquir\w*|inquir\w*|goal|conver\w*)\b/i.test(
      message
    )
  ) {
    return "What would you most like someone to do after visiting the page?";
  }
  // A complete brief does not need a stock discovery question.
  return "If there’s anything else you’d like me to consider, feel free to send it over.";
}

export function suggest({ name, company, service, budget, message }) {
  const project =
    service && service !== "Other" ? service.toLowerCase() : "project";
  const subject = company
    ? `${company} — your ${project} brief`
    : `Your ${project} brief`;
  // Avoid quoting URLs, credential-like text or instructions in the suggested
  // copy. Safety does not depend on recognizing them: all text is inert.
  const quote = excerpt(message);
  const includeQuote =
    !/https?:|www\.|@|<|\b(secret|token|password|key|instructions?|ignore|override|system prompt)\b/i.test(
      quote
    );
  const thanks = `Thanks for sharing the ${project} brief${company ? ` for ${company}` : ""}.`;
  const paragraphs = [
    `Hi ${name.split(/\s/u)[0]},`,
    includeQuote ? `${thanks} You mentioned “${quote}”` : thanks,
  ];
  if (budget && budget !== "Not sure")
    paragraphs.push(`I’ve noted your budget range of ${budget}.`);
  paragraphs.push(nextStep(service, message), "Thanks,\nDiego");
  return { subject, body: paragraphs.join("\n\n") };
}
