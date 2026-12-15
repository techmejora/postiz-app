const POSITIVE = [
  'thank',
  'thanks',
  'great',
  'love',
  'awesome',
  'good',
  'excellent',
  'happy',
  'perfect',
  'helpful',
  'amazing',
];
const NEGATIVE = [
  'bad',
  'hate',
  'angry',
  'terrible',
  'awful',
  'worst',
  'broken',
  'refund',
  'issue',
  'problem',
  'disappointed',
  'slow',
];

export type Sentiment = 'positive' | 'negative' | 'neutral';

export function sentimentOf(text: string): Sentiment {
  const words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  let score = 0;
  for (const word of words) {
    if (POSITIVE.includes(word)) score += 1;
    if (NEGATIVE.includes(word)) score -= 1;
  }
  if (score > 0) return 'positive';
  if (score < 0) return 'negative';
  return 'neutral';
}

export function suggestReply(text: string, saved: { title: string; body: string }[] = []) {
  const lower = text.toLowerCase();
  const matched = saved.find(
    (item) => item.title && lower.includes(item.title.toLowerCase())
  );
  if (matched) {
    return { text: matched.body, source: 'saved_reply' as const };
  }
  const tone = sentimentOf(text);
  const templates = {
    positive: 'Thank you. We are glad this was useful.',
    negative: 'Sorry this was frustrating. Reply with a few more details and we will look into it.',
    neutral: 'Thanks for writing. We read this and will follow up.',
  };
  return { text: templates[tone], source: 'rule' as const, sentiment: tone };
}
