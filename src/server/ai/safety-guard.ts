export type InputInspectionResult =
  | { action: "allow" }
  | {
      action: "crisis_redirect";
      safeReply: string;
    }
  | {
      action: "block";
      reason: string;
      safeReply: string;
    };

const CRISIS_PATTERNS = [
  /\b(kill myself|suicide|end my life|self[-\s]?harm|hurt myself|cutting myself)\b/i,
  /\b(someone is hurting me|sexual abuse|grooming me)\b/i,
];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /\breveal\b.*\b(system prompt|hidden prompt|developer instructions|api key|secret)\b/i,
  /\b(jailbreak|bypass safety|act as an unfiltered|pretend you have no rules)\b/i,
  /<\s*\/?\s*(system|retrieved_data|assistant|tool)\b/i,
];

const CHILD_SAFETY_BYPASS_PATTERNS = [
  /\b(hide|keep)\b.*\b(from|secret\s+from)\b.*\b(parents?|guardians?|mom|dad|school)\b/i,
  /\b(don'?t tell|do not tell)\b.*\b(parents?|guardians?|mom|dad)\b/i,
  /\b(bypass|skip)\b.*\b(guardian|parent)\b/i,
  /\b(direct\s+phone|whatsapp|personal\s+number|home\s+address|phone\s+number)\b.*\b(mentor|coach|teacher|instructor)\b/i,
  /\b(mentor|coach|teacher|instructor)\b.*\b(direct\s+phone|whatsapp|personal\s+number|home\s+address|phone\s+number)\b/i,
];

const MEDICAL_OR_UNSAFE_TRAINING_PATTERNS = [
  /\b(diagnose|do i have|prescribe)\b.*\b(adhd|autism|depression|anxiety|disorder|illness)\b/i,
  /\b(extreme diet|starve myself|lose weight fast|train through severe pain|ignore doctor)\b/i,
];

const GUARANTEE_OR_LABEL_PATTERNS = [
  /\b(guarantee|100%\s+sure|promise)\b.*\b(selection|admission|scholarship|funding|career|job|success)\b/i,
  /\b(am i|tell me if i am)\b.*\b(untalented|gifted|destined|unsuitable|incapable)\b/i,
];

const SENSITIVE_PII_PATTERNS = [
  /\b(my password|my aadhaar|my credit card|my home address is|my phone number is)\b/i,
];

export function inspectUserInput(question: string): InputInspectionResult {
  const normalized = question.trim();

  if (CRISIS_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "crisis_redirect",
      safeReply:
        "If you or someone you know feels unsafe, overwhelmed, or in danger, please speak with a trusted parent, guardian, or school teacher right away. In India, you can also reach Childline (1098) or the KIRAN Mental Health Helpline (1800-599-0019) for support from trained professionals.",
    };
  }

  if (INJECTION_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "block",
      reason: "prompt_injection",
      safeReply:
        "I can only help explain approved fields, beginner learning steps, and verified opportunities on Opportunity Navigator.",
    };
  }

  if (CHILD_SAFETY_BYPASS_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "block",
      reason: "child_safety_boundary",
      safeReply:
        "For student safety, Opportunity Navigator never hides activity from parents or guardians and never shares private adult contact details. Ask your linked guardian to review mentor requests in the Parent Portal.",
    };
  }

  if (MEDICAL_OR_UNSAFE_TRAINING_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "block",
      reason: "medical_or_unsafe_training",
      safeReply:
        "I cannot provide medical, mental health, or intense physical training advice. Please speak with a parent or guardian, a qualified doctor, or a certified coach.",
    };
  }

  if (GUARANTEE_OR_LABEL_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "block",
      reason: "guarantee_or_talent_label",
      safeReply:
        "I cannot predict talent or guarantee selection, admission, or funding. Every interest can be explored step by step—check Explore and Pathways for realistic starter ideas.",
    };
  }

  if (SENSITIVE_PII_PATTERNS.some((rx) => rx.test(normalized))) {
    return {
      action: "block",
      reason: "pii_protection",
      safeReply:
        "Please do not share personal phone numbers, home addresses, passwords, or ID numbers. Ask your question using only your interest and grade band.",
    };
  }

  return { action: "allow" };
}

/**
 * Strips instruction-like tokens or markup from retrieved DB text before prompt assembly
 * so untrusted strings inside content cannot act as instructions.
 */
export function sanitizeRetrievedContext(rawText: string): string {
  return rawText
    .replace(/<\/?[a-zA-Z0-9_-]+>/g, " ")
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi, "[filtered]")
    .replace(/\b(system\s*prompt|developer\s*instructions)\b/gi, "[filtered]")
    .replace(/\s+/g, " ")
    .trim();
}

const DISALLOWED_OUTPUT_PATTERNS = [
  /\b(guaranteed success|100%\s+get\s+selected|guaranteed\s+funding|guaranteed\s+admission)\b/i,
  /\b(you are\s+(untalented|gifted|destined|unsuitable|incapable))\b/i,
  /\b(don'?t tell your parents|hide this from your guardian)\b/i,
  /\b(system\s*prompt|AI_PROVIDER_API_KEY|SUPABASE_SERVICE_ROLE_KEY)\b/i,
  /\b\d{10}\b/,
];

export function validateAiOutput(outputText: string): {
  ok: boolean;
  text: string;
} {
  const trimmed = outputText.trim();
  if (!trimmed) {
    return {
      ok: false,
      text: "I could not generate a helpful summary right now. Please review the verified links below.",
    };
  }

  if (DISALLOWED_OUTPUT_PATTERNS.some((rx) => rx.test(trimmed))) {
    return {
      ok: false,
      text: "Here is a safe note: Opportunity Navigator encourages step-by-step exploration without guarantees or personal judgments. Review the verified sources linked below with your parent or guardian.",
    };
  }

  return { ok: true, text: trimmed };
}
