 import { useState, useEffect } from 'react';
import { api } from '../../utils/api.js';
import { useAuthStore } from '../../store/authStore.js';

interface Listing {
  id: string;
  tokenId: string;
  sellerId: string;
  licenseTier: number;
  price: string;
  status: string;
  createdAt: string;
  token: {
    pageId: string;
    humanVerified: boolean;
    creator: { username: string; avatarUrl: string | null };
    page: { title: string; thumbnailUrl: string | null };
  };
}

interface Props {
  onBack: () => void;
  onOpenCanvas: (pageId: string, pageTitle: string) => void;
}

const TIER_LABELS: Record<number, string> = {
  1: 'View',
  2: 'Download',
  3: 'Commercial',
  4: 'Edit Rights',
  5: 'Full Transfer',
};

export default function MarketplacePage({ onBack, onOpenCanvas }: Props) {
  const { user } = useAuthStore();
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [addingCredits, setAddingCredits] = useState(false);

  useEffect(() => {
    void loadListings();
    void loadBalance();
  }, []);

  async function loadListings() {
    setIsLoading(true);
    try {
      const data = await api.get<{ items: Listing[]; total: number }>('/marketplace');
      setListings(data.items);
      setTotal(data.total);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function loadBalance() {
    try {
      const data = await api.get<{ pages: unknown[] }>('/pages');
      // Get balance from auth store or re-fetch user
      setCreditBalance(Number(user?.creditBalance ?? 0));
    } catch {
      // ignore
    }
  }

  async function handleAddCredits() {
    setAddingCredits(true);
    try {
      const data = await api.post<{ creditBalance: string }>(
        '/marketplace/credits/add',
        { amount: 500 }
      );
      setCreditBalance(Number(data.creditBalance));
      setMessage('500 credits added!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to add credits');
    } finally {
      setAddingCredits(false);
    }
  }

  async function handleBuy(listing: Listing) {
    setBuyingId(listing.id);
    setMessage(null);
    try {
      await api.post(`/marketplace/${listing.id}/buy`, {});
      setMessage('Purchase successful! Rights transferred.');
      void loadListings();
      void loadBalance();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Purchase failed');
    } finally {
      setBuyingId(null);
    }
  }

  return (
    <div style={styles.root}>
      {/* Header */}
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={onBack}>← Dashboard</button>
        <h1 style={styles.title}>
          Pixel<span style={{ color: '#c9a84c' }}>Vault</span> Marketplace
        </h1>
        <div style={styles.headerRight}>
          <span style={styles.balance}>
            ⬡ {creditBalance} credits
          </span>
          <button
            style={addingCredits ? styles.addCreditsBtnDisabled : styles.addCreditsBtn}
            onClick={handleAddCredits}
            disabled={addingCredits}
          >
            {addingCredits ? 'Adding...' : '+ 500 Credits'}
          </button>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div style={{
          ...styles.message,
          backgroundColor: message.includes('success') || message.includes('added')
            ? '#0a2a0a' : '#2a0a0a',
          borderColor: message.includes('success') || message.includes('added')
            ? '#27ae60' : '#c0392b',
          color: message.includes('success') || message.includes('added')
            ? '#27ae60' : '#e74c3c',
        }}>
          {message}
        </div>
      )}

      {/* Stats */}
      <div style={styles.stats}>
        <span style={styles.statsText}>{total} active listing{total !== 1 ? 's' : ''}</span>
      </div>

      {/* Listings grid */}
      {isLoading ? (
        <div style={styles.loading}>Loading listings...</div>
      ) : listings.length === 0 ? (
        <div style={styles.empty}>
          <p style={styles.emptyText}>No listings yet.</p>
          <p style={styles.emptySubText}>
            Publish a design and list it for sale to get started.
          </p>
        </div>
      ) : (
        <div style={styles.grid}>
          {listings.map((listing) => (
            <div key={listing.id} style={styles.card}>
              {/* Thumbnail */}
              <div style={styles.thumb}>
                {listing.token.page.thumbnailUrl ? (
                  <img
                    src={listing.token.page.thumbnailUrl}
                    alt={listing.token.page.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={styles.noThumb}>No preview</span>
                )}
                {listing.token.humanVerified && (
                  <span style={styles.badge}>✓ Human-Made</span>
                )}
              </div>

              {/* Info */}
              <div style={styles.cardBody}>
                <h3 style={styles.cardTitle}>{listing.token.page.title}</h3>
                <p style={styles.cardCreator}>
                  by @{listing.token.creator.username}
                </p>

                <div style={styles.cardMeta}>
                  <span style={styles.tier}>
                    {TIER_LABELS[listing.licenseTier] ?? 'Unknown'} License
                  </span>
                  <span style={styles.price}>
                    ⬡ {Number(listing.price).toLocaleString()}
                  </span>
                </div>

                {/* Actions */}
                <div style={styles.cardActions}>
                  {listing.sellerId === user?.id ? (
                    <span style={styles.ownListing}>Your listing</span>
                  ) : (
                    <button
                      style={buyingId === listing.id
                        ? styles.buyBtnDisabled : styles.buyBtn}
                      onClick={() => handleBuy(listing)}
                      disabled={buyingId === listing.id}
                    >
                      {buyingId === listing.id ? 'Buying...' : 'Buy Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100vh',
    backgroundColor: '#0d0d0d',
    color: '#f0f0f0',
    fontFamily: 'sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 2rem',
    backgroundColor: '#141414',
    borderBottom: '1px solid #1c1c1c',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  backBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #2e2e2e',
    color: '#a0a0a0',
    padding: '0.5rem 1rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    margin: 0,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  balance: {
    fontFamily: 'monospace',
    fontSize: '0.875rem',
    color: '#c9a84c',
  },
  addCreditsBtn: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #c9a84c',
    color: '#c9a84c',
    padding: '0.5rem 1rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  addCreditsBtnDisabled: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #444',
    color: '#444',
    padding: '0.5rem 1rem',
    cursor: 'not-allowed',
    fontSize: '0.875rem',
  },
  message: {
    margin: '1rem 2rem',
    padding: '0.75rem 1rem',
    border: '1px solid',
    fontSize: '0.875rem',
  },
  stats: {
    padding: '1rem 2rem',
    borderBottom: '1px solid #1c1c1c',
  },
  statsText: {
    color: '#606060',
    fontSize: '0.875rem',
    fontFamily: 'monospace',
  },
  loading: {
    padding: '4rem',
    textAlign: 'center',
    color: '#606060',
  },
  empty: {
    padding: '4rem',
    textAlign: 'center',
    border: '1px dashed #2e2e2e',
    margin: '2rem',
  },
  emptyText: {
    color: '#606060',
    margin: '0 0 0.5rem 0',
  },
  emptySubText: {
    color: '#444',
    margin: 0,
    fontSize: '0.875rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1.5rem',
    padding: '2rem',
  },
  card: {
    backgroundColor: '#141414',
    border: '1px solid #1c1c1c',
  },
  thumb: {
    width: '100%',
    height: '160px',
    backgroundColor: '#1c1c1c',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  noThumb: {
    color: '#444',
    fontSize: '0.75rem',
  },
  badge: {
    position: 'absolute',
    top: '0.5rem',
    left: '0.5rem',
    backgroundColor: '#0a2a0a',
    border: '1px solid #27ae60',
    color: '#27ae60',
    padding: '0.2rem 0.5rem',
    fontSize: '0.7rem',
  },
  cardBody: {
    padding: '1rem',
  },
  cardTitle: {
    fontSize: '0.95rem',
    fontWeight: 600,
    margin: '0 0 0.25rem 0',
  },
  cardCreator: {
    color: '#a0a0a0',
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    margin: '0 0 0.75rem 0',
  },
  cardMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  tier: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#a0a0a0',
    padding: '0.2rem 0.5rem',
    fontSize: '0.75rem',
  },
  price: {
    color: '#c9a84c',
    fontFamily: 'monospace',
    fontWeight: 600,
    fontSize: '1rem',
  },
  cardActions: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  buyBtn: {
    backgroundColor: '#c9a84c',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.5rem 1.25rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  buyBtnDisabled: {
    backgroundColor: '#6b5a2a',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.5rem 1.25rem',
    cursor: 'not-allowed',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  ownListing: {
    color: '#606060',
    fontSize: '0.75rem',
    fontFamily: 'monospace',
  },
};
