/** Keep short follow-ups connected to the previous user question for retrieval. */
export function buildRetrievalQuery(question, previousQuestion) {
  if (!previousQuestion) return question;
  const followUp = /^\s*(?:and\b|what about\b|how about\b)/i.test(question)
    || /\b(?:it|that|those|these|they|them|there)\b/i.test(question);
  return followUp && question.split(/\s+/).length <= 24
    ? question + '\nPrevious question: ' + previousQuestion.slice(0, 1000) : question;
}
export function removeInvalidCitations(answer, count) {
  return answer.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, numbers) => {
    const valid = [...new Set(numbers.split(',').map(n => Number(n.trim())))]
      .filter(n => Number.isSafeInteger(n) && n >= 1 && n <= count);
    return valid.map(n => '[' + n + ']').join(' ');
  });
}
