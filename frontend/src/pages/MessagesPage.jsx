import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { errorSummary } from '../api/client';
import { listConversations, sendMessage } from '../api/messages';
import ContactSeller from '../components/ContactSeller';

const DEMO_LISTINGS = [
  { id: 2, title: 'Mini fridge', price: 40, sellerId: 1, sellerName: 'Alice Student' },
  { id: 3, title: 'Intro to Algorithms (CLRS)', price: 0, sellerId: 2, sellerName: 'Bob Student' },
];

export default function MessagesPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function refreshThreads() {
    if (!user) return;
    setError('');
    try {
      const data = await listConversations();
      setThreads(data);
      setSelectedId((prev) => (prev && data.some((t) => t.id === prev) ? prev : data[0]?.id ?? null));
    } catch (err) {
      setError(errorSummary(err));
    }
  }

  useEffect(() => {
    if (user) {
      refreshThreads();
    }
  }, [user]);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  async function handleReply(e) {
    e.preventDefault();
    if (!activeThread || !reply.trim()) return;
    setError('');
    setSending(true);
    try {
      const updated = await sendMessage({
        threadId: activeThread.id,
        listing: {
          id: activeThread.listingId,
          title: activeThread.listingTitle,
          price: activeThread.listingPrice,
          sellerId: activeThread.sellerId,
        },
        text: reply,
      });
      setReply('');
      setThreads((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(errorSummary(err));
    } finally {
      setSending(false);
    }
  }

  const demoListing = DEMO_LISTINGS.find((l) => l.sellerId !== user?.id) ?? DEMO_LISTINGS[0];

  return (
    <main style={{ maxWidth: 900, margin: '24px auto', textAlign: 'left', padding: '0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 32 }}>Messages</h1>
        <button type="button" onClick={refreshThreads}>Refresh</button>
      </div>

      {error && <div role="alert" style={{ color: 'crimson', marginBottom: 12 }}>{error}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: 16,
          border: '1px solid var(--border)',
          borderRadius: 8,
          minHeight: 360,
        }}
      >
        {/* conversation list */}
        <div style={{ borderRight: '1px solid var(--border)', padding: 12 }}>
          <h2 style={{ fontSize: 16 }}>Conversations</h2>
          {threads.length === 0 ? (
            <p style={{ fontSize: 14 }}>No messages yet.</p>
          ) : (
            threads.map((t) => {
              const otherName = t.sellerId === user.id ? t.buyerName : t.sellerName;
              const lastMsg = t.messages[t.messages.length - 1];
              const isSelected = t.id === selectedId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: 10,
                    marginBottom: 8,
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    background: isSelected ? 'var(--accent-bg)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div><strong>{otherName}</strong></div>
                  <div style={{ fontSize: 13 }}>
                    {t.listingTitle} ({t.listingPrice === 0 ? 'Free' : `$${t.listingPrice}`})
                  </div>
                  {lastMsg && (
                    <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
                      {lastMsg.text.slice(0, 40)}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* active chat */}
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column' }}>
          {!activeThread ? (
            <p>Select a conversation to view messages.</p>
          ) : (
            <>
              <div style={{ paddingBottom: 10, borderBottom: '1px solid var(--border)', marginBottom: 12 }}>
                <strong>{activeThread.listingTitle}</strong> ·{' '}
                {activeThread.listingPrice === 0 ? 'Free' : `$${activeThread.listingPrice}`} · with{' '}
                {activeThread.sellerId === user.id ? activeThread.buyerName : activeThread.sellerName}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', marginBottom: 12 }}>
                {activeThread.messages.map((m) => {
                  const mine = m.senderId === user.id;
                  return (
                    <div key={m.id} style={{ marginBottom: 10, textAlign: mine ? 'right' : 'left' }}>
                      <div
                        style={{
                          display: 'inline-block',
                          padding: '8px 12px',
                          borderRadius: 6,
                          background: mine ? 'var(--accent-bg)' : 'var(--code-bg)',
                          maxWidth: '75%',
                        }}
                      >
                        <div style={{ fontSize: 11, opacity: 0.75 }}>{m.senderName}</div>
                        <div>{m.text}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleReply} style={{ display: 'flex', gap: 8 }}>
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type a reply…"
                  style={{ flex: 1 }}
                />
                <button type="submit" disabled={sending || !reply.trim()}>
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* prototype of ContactSeller component */}
      <section style={{ marginTop: 24, padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
        <div style={{ fontSize: 14, marginBottom: 8 }}>
          <strong>Demo: Test reusable Contact Seller chat popup</strong> (sample item: {demoListing.title} by {demoListing.sellerName})
        </div>
        <ContactSeller
          listing={demoListing}
          sellerName={demoListing.sellerName}
          onMessageSent={refreshThreads}
        />
      </section>
    </main>
  );
}