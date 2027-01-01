const agencyDataQueryPattern = /\b(?:agency data|all agency|whole website|entire website|all pages|all records|all modules|system health|website health|enquir(?:y|ies)|inquir(?:y|ies)|applicants?|employers?|maids?|helpers?|profiles?|referrals?|requests?|contracts?|messages?|chats?|customers?|clients?|broadcasts?|campaigns?|whatsapp|telegram|emails?|documents?|work permits?|mom applications?|invoices?|quotations?|quotes?|receipts?|payments?|fee categories|price plans?|finance|financial|records?|contacts?|audience|recipients?|dashboard|calendar|schedule|scheduled|automation|consent|opt.?in|policy|policies|procedure|fees?|pricing|salary|office hours|staff|count|how many|details?|reference code|ref code|age|experience|experienced|language skills?|nationalit(?:y|ies)|education|off days?|availability|available|skills?|work history|employment history|origin|birthplace|marital status|children|religion|height|weight|placement|arrival|flight|contractor|task|interview|marketing|knowledge|rag|retrieval[- ]augmented generation|scenario|setting|workflow|website|page|screen|incoming|submission|submissions|submitted|recent|newest|today|this week|show me|list|these|those|them|tell me about|what do we know about|troubleshoot|diagnos(?:e|is|tic)|problems?|issues?|errors?|failures?|failed|broken)\b/i;
const approvedKnowledgeQueryPattern = /\b(rag|retrieval[- ]augmented generation|approved knowledge|knowledge base|policy|policies|procedure|procedures|guideline|guidelines|handbook|eligibility|requirements?|fees?|pricing|salary|wages?|deductions?|levy|work permits?|permits?|medical|insurance|days? off|holidays?|fresh|transfer|ex.?singapore|employment|consent rules|opt.?in rules|data protection|placement costs?)\b|वेतन|कटौती|नियम|पॉलिसी|बीमा/iu;
const automationDiagnosticsPattern = /\b(automation|workflow|scenario|webhook|integration|run history|health|troubleshoot|diagnos(?:e|is|tic)|problems?|issues?|errors?|failures?|failed|broken)\b/i;

export const requiresAgencyDataContext = (query: string): boolean =>
  agencyDataQueryPattern.test(query);

export const requiresApprovedKnowledgeSearch = (query: string): boolean =>
  approvedKnowledgeQueryPattern.test(query);

export const requiresAutomationDiagnostics = (query: string): boolean =>
  automationDiagnosticsPattern.test(query);
