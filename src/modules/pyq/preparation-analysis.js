export function summarizeQuestionEvidence(questions) {
  const topicMap = new Map();
  const examMap = new Map();
  for (const question of questions) {
    if (question.topic) {
      const current = topicMap.get(question.topic) || { topic: question.topic, questionCount: 0, papers: new Set() };
      current.questionCount += 1;
      current.papers.add(question.documentId);
      topicMap.set(question.topic, current);
    }
    if (question.document?.examType || question.document?.examDate) {
      const key = `${question.document.examType || 'Unspecified'}|${question.document.examDate?.toISOString().slice(0, 4) || 'Unknown year'}`;
      examMap.set(key, (examMap.get(key) || 0) + 1);
    }
  }
  const topics = [...topicMap.values()].map(item => ({
    topic: item.topic,
    questionCount: item.questionCount,
    papersWithTopic: item.papers.size
  })).sort((a, b) => b.questionCount - a.questionCount || a.topic.localeCompare(b.topic));
  const examYearDistribution = [...examMap].map(([key, questionCount]) => {
    const [examType, year] = key.split('|');
    return { examType, year, questionCount };
  }).sort((a, b) => a.year.localeCompare(b.year) || a.examType.localeCompare(b.examType));
  return {
    topicCounts: topics,
    examYearDistribution,
    recommendedTopics: topics.filter(topic => topic.questionCount > 1 || topic.papersWithTopic > 1)
      .slice(0, 5).map(topic => ({ ...topic, reason: 'Repeated in the extracted question set' }))
  };
}
