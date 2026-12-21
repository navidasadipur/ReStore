export interface ChatToolContext {
  conversationId?: string;
  frontendTools: string[];
  catalogSearch?: string;
  toolResult?: { callId: string; success: boolean; detail: string };
}

export interface ChatReply {
  conversationId?: string;
  message?: string;
  toolCall?: { callId: string; name: string; arguments: unknown };
}

export function catalogToolHref(args: unknown, currentSearch?: string) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Expected catalog filters');
  const search = new URLSearchParams(currentSearch);
  search.delete('page');
  for (const [key, value] of Object.entries(args)) {
    if (key === 'brand' || key === 'type') {
      if (!Array.isArray(value) || !value.every(item => typeof item === 'string' && item.trim()))
        throw new Error('Expected an array of filter values');
      search.delete(key);
      value.forEach(item => search.append(key, item.trim()));
    } else if (key === 'q' && typeof value === 'string') {
      if (value.trim()) search.set(key, value.trim());
      else search.delete(key);
    } else if (key === 'sort' && ['name', 'price', 'priceDesc'].includes(value)) {
      search.set(key, value);
    } else {
      throw new Error('Unsupported catalog filter');
    }
  }
  return search.toString() ? `/catalog?${search}` : '/catalog';
}
