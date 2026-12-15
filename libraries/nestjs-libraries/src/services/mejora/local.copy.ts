const STOP = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'your', 'you', 'are',
  'was', 'have', 'has', 'our', 'about', 'into', 'just', 'will', 'can',
]);

export function localHashtags(text: string, limit = 5) {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3 && !STOP.has(word));
  const unique = [...new Set(words)].slice(0, limit);
  if (!unique.length) {
    return ['#mejora', '#social'];
  }
  return unique.map((word) => `#${word}`);
}

export function localCaptions(topic: string) {
  const subject = topic.trim().slice(0, 180) || 'our latest update';
  const tags = localHashtags(subject).join(' ');
  return [
    `${subject}. Here is what we are sharing today.`,
    `A quick note on ${subject}.`,
    `Today: ${subject}.`,
  ].map((post) => ({ post, hashtags: tags }));
}
