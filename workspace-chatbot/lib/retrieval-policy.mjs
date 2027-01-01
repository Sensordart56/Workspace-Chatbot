/** Keep short follow-ups connected to the previous user question for retrieval. */
export function buildRetrievalQuery(question, previousQuestion) {
  if (!previousQuestion) return question;
  const followUp = /^\s*(?:and\b|what about\b|how about\b)/i.test(question)
    || /\b(?:it|that|those|these|they|them|there)\b/i.test(question);
  return followUp && question.split(/\s+/).length <= 24
    ? question + '\nPrevious question: ' + previousQuestion.slice(0, 1000) : question;
}
export function removeInvalidCitations(answer, count) {
  return answer.replace(/\[(\d+)\]/g, (marker, n) => Number(n) >= 1 && Number(n) <= count ? marker : '');
}
