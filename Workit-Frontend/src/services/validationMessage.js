export function validationMessage(error, fallback) {
  const data = error?.response?.data;
  if (Array.isArray(data?.details)) {
    const messages = data.details.filter((item) => typeof item === 'string' && item.trim());
    if (messages.length) return messages.join(' · ');
  }
  return data?.error || data?.message || fallback;
}
