import { FormEvent, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './App.css';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

function MessageBody({
  message,
  isThinking,
}: {
  message: Message;
  isThinking: boolean;
}) {
  if (message.role === 'user') {
    return <p>{message.content}</p>;
  }

  if (isThinking) {
    return <p className="thinking">Thinking...</p>;
  }

  return (
    <div className="markdown">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ children }) => (
            <div className="table-wrapper">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {message.content}
      </Markdown>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const message = input.trim();
    if (!message || loading) {
      return;
    }

    setInput('');
    setError(null);
    setMessages((current) => [...current, { role: 'user', content: message }]);
    setLoading(true);

    const assistantIndex = messages.length + 1;
    setMessages((current) => [...current, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, sessionId }),
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventBlock of events) {
          const lines = eventBlock.split('\n');
          const eventLine = lines.find((line) => line.startsWith('event: '));
          const dataLine = lines.find((line) => line.startsWith('data: '));

          if (!eventLine || !dataLine) {
            continue;
          }

          const eventType = eventLine.slice('event: '.length);
          const data = JSON.parse(dataLine.slice('data: '.length)) as Record<
            string,
            string
          >;

          if (eventType === 'session' && data.sessionId) {
            setSessionId(data.sessionId);
          }

          if (eventType === 'token' && data.token) {
            setMessages((current) =>
              current.map((entry, index) =>
                index === assistantIndex
                  ? { ...entry, content: entry.content + data.token }
                  : entry,
              ),
            );
          }

          if (eventType === 'error') {
            throw new Error(data.message ?? 'Stream failed');
          }
        }
      }
    } catch (err) {
      setMessages((current) => current.filter((_, index) => index !== assistantIndex));
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      <h1>Personal Finance Assistant</h1>

      <section className="messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="empty">
            Ask about your spending, subscriptions, or monthly totals.
          </p>
        )}

        {messages.map((message, index) => {
          const isThinking =
            loading &&
            index === messages.length - 1 &&
            message.role === 'assistant' &&
            message.content === '';

          return (
            <div key={index} className={`message ${message.role}`}>
              <strong>{message.role === 'user' ? 'You' : 'Assistant'}</strong>
              <MessageBody message={message} isThinking={isThinking} />
            </div>
          );
        })}

        {error && <p className="error">{error}</p>}
      </section>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="How much did I spend on restaurants last month?"
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </main>
  );
}
