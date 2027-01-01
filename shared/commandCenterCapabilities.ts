export const isCommandCenterCapabilitiesQuestion = (message: string) => {
  const normalized = message.trim().replace(/[?!.\s]+$/g, "");
  return /^(?:(?:hi|hello)[,! ]*)?what can (?:you|the ai|the assistant|this assistant) do(?: for me)?$/i.test(normalized) ||
    /^(?:what are your capabilities|what can you help me with|what help can you provide)$/i.test(normalized);
};

export const COMMAND_CENTER_CAPABILITIES_REPLY = [
  "I can help across the agency workspace:",
  "• Agency information: answer questions and calculate counts from the signed-in agency’s available maid profiles, applicants, employers, enquiries, requests, referrals, interviews, contracts, placements, operations, chats, campaigns, finance records, work-permit applications, and pricing plans. I can filter maid profiles by recorded nationality, origin, status, skills, and other supplied details.",
  "• Record research: find and summarize matching records, compare maid profiles with a request, and explain the evidence or missing data. Results may be limited to the records supplied for a question.",
  "• Supported updates: prepare changes to maid profiles and visibility, applicant stages, requests, employer requirements, referrals, placements, flights, deployment tasks, interviews, agency details, and approved knowledge items. I show the exact target and changes and wait for your confirmation.",
  "• Communications: draft emails and website-chat replies; prepare WhatsApp or Telegram messages and supported automatic replies. Sending, scheduling, or enabling an ongoing reply requires a supported connection and your approval; email sending is limited to verified records and approval.",
  "• Guidance: explain approved agency procedures, show how dashboard workflows work, and navigate to supported pages or verified records. I can answer general questions too, but I’ll distinguish general knowledge from live agency data.",
  "I can’t access every website feature or change arbitrary data. I use only connected, agency-scoped workflows, and I won’t claim an external message or real-world action succeeded without confirmation.",
].join("\n");
