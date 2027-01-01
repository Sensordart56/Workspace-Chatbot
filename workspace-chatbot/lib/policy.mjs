/** User-controlled text is the only source of action intent. */
export function hasExplicitTaskRequest(question) {
  return /^\s*(?:(?:please|kindly)\s+|(?:can|could|would|will)\s+you\s+(?:please\s+)?)?(?:create|save|add|make)\s+(?:(?:a|an|the|new)\s+){0,2}(?:task|todo|to-do)\b/i.test(question);
}
export function hasExplicitSummaryRequest(question) {
  return /^\s*(?:(?:please|kindly)\s+|(?:can|could|would|will)\s+you\s+(?:please\s+)?)?(?:send|post|prepare|preview|draft)\s+(?:(?:a|an|the|this|the\s+workspace)\s+){0,2}(?:discord\s+)?summary\b/i.test(question);
}
/** @param {string} summary @param {string} workspaceName */
export function sanitizeForDiscord(summary, workspaceName) {
  const clean = (/** @type {string} */ value) => value.replace(/@everyone|@here|<@!?\d+>|<@&\d+>|<#\d+>/gi, '[mention]');
  const prefix = '[' + clean(workspaceName).slice(0, 100) + '] ';
  return prefix + clean(summary).slice(0, 500 - prefix.length);
}
