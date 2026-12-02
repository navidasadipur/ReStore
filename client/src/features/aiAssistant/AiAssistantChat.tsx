import { useLocation, useNavigate } from 'react-router-dom';
import { catalogToolHref } from './catalogTool';
import { useEffect, useRef, useState } from 'react';
import agent from '../../app/api/agent';
import AiAssistantChatView, { ChatExchange } from './AiAssistantChatView';

export default function AiAssistantChat() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [exchange, setExchange] = useState<ChatExchange>();
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const conversation = useRef<string>();
  const pending = useRef<AbortController>();

  useEffect(() => () => pending.current?.abort(), []);

  function close() {
    pending.current?.abort();
    pending.current = undefined;
    conversation.current = undefined;
    setOpen(false);
    setDraft('');
    setExchange(undefined);
    setSending(false);
    setSendFailed(false);
  }

  async function send() {
    if (pending.current || !draft.trim()) return;

    const request = new AbortController();
    pending.current = request;
    setSending(true);
    setSendFailed(false);

    try {
      const catalogSearch = location.pathname === '/catalog' ? location.search : undefined;
      let reply = await agent.AiAssistant.chat(draft, request.signal, { frontendTools: ['show_catalog'], conversationId: conversation.current, catalogSearch });
      if (request.signal.aborted) return;
      conversation.current = reply.conversationId ?? conversation.current;
      if (reply.toolCall) {
        const { callId, name, arguments: args } = reply.toolCall;
        if (!callId || name !== 'show_catalog') throw new Error('Unexpected tool call');
        let result;
        try {
          const href = catalogToolHref(args, catalogSearch);
          navigate(href);
          result = { callId, success: true, detail: href };
        } catch {
          result = { callId, success: false, detail: 'Invalid catalog navigation request' };
        }
        reply = await agent.AiAssistant.chat(draft, request.signal, { frontendTools: [], conversationId: conversation.current, toolResult: result });
      }
      const message = reply.message;
      if (!message) throw new Error('Missing chat reply');
      if (request.signal.aborted) return;
      setExchange({ message: draft, reply: message });
      setDraft('');
    } catch {
      if (!request.signal.aborted) setSendFailed(true);
    } finally {
      if (!request.signal.aborted) {
        pending.current = undefined;
        setSending(false);
      }
    }
  }

  return (
    <AiAssistantChatView
      open={open}
      draft={draft}
      exchange={exchange}
      sending={sending}
      sendFailed={sendFailed}
      onOpen={() => setOpen(true)}
      onClose={close}
      onDraftChange={setDraft}
      onSend={send}
    />
  );
}
