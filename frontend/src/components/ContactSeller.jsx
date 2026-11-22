import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getListingConversation, sendMessage } from '../api/messages';

// Drop-in component for Frontend 1's Listing Detail page:
// <ContactSeller listing={listing} sellerName={listing.seller?.name} />
export default function ContactSeller({ listing, sellerName }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Hide contact button on your own listing
  const isOwner = user && listing && user.id === listing.sellerId;

  useEffect(() => {
    if (!open || !user || !listing || isOwner) return;
    getListingConversation({ listingId: listing.id, currentUserId: user.id })
      .then(setThread)
      .catch(() => setError('Could not load conversation.'));
  }, [open, user, listing, isOwner]);

  if (!listing || isOwner) return null;

  function handleOpenClick() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setOpen((prev) => !prev);
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setError('');
    setSending(true);
    try {
      const updated = await sendMessage({
        threadId: thread?.id,
        listing,
        sellerName,
        sender: user,
        text,
      });
      setThread(updated);
      setText('');
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ display: 'inline-block' }}>
      <button type="button" onClick={handleOpenClick}>
        {open ? 'Close Chat' : 'Contact Seller'}
      </button>

      {open && (
        <aside
          aria-label="Seller chat window"
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            width: 320,
            maxWidth: 'calc(100vw - 40px)',
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: 'var(--shadow)',
            textAlign: 'left',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <strong>{sellerName || `Seller #${listing.sellerId}`}</strong>
              <div style={{ fontSize: 13 }}>
                {listing.title} · {listing.price === 0 ? 'Free' : `$${listing.price}`}
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
              ✕
            </button>
          </div>

          <div style={{ padding: 12, height: 220, overflowY: 'auto', fontSize: 14 }}>
            {!thread || thread.messages.length === 0 ? (
              <p style={{ opacity: 0.75 }}>
                Send a message to ask about condition or arrange a campus pickup.
              </p>
            ) : (
              thread.messages.map((m) => {
                const mine = m.senderId === user.id;
                return (
                  <div
                    key={m.id}
                    style={{
                      marginBottom: 8,
                      textAlign: mine ? 'right' : 'left',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-block',
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: mine ? 'var(--accent-bg)' : 'var(--code-bg)',
                        maxWidth: '85%',
                      }}
                    >
                      <div style={{ fontSize: 11, opacity: 0.75 }}>{m.senderName}</div>
                      <div>{m.text}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {error && <div role="alert" style={{ color: 'crimson', padding: '0 12px 6px', fontSize: 13 }}>{error}</div>}

          <form
            onSubmit={handleSend}
            style={{ display: 'flex', gap: 6, padding: 10, borderTop: '1px solid var(--border)' }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message…"
              style={{ flex: 1 }}
            />
            <button type="submit" disabled={sending || !text.trim()}>
              Send
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}