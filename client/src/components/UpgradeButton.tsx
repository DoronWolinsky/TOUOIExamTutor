import { useEffect, useState } from 'react';
import { initializePaddle, type Paddle } from '@paddle/paddle-js';
import { useAuth } from '../context/AuthContext';

interface Props {
  label?: string;
  className?: string;
}

const PADDLE_CLIENT_TOKEN = 'live_7d458ac85ead8e54c9d36d4b275';
const PADDLE_PRICE_ID = 'pri_01kv8rk1kz0g3rmst63d34gg0r';

export default function UpgradeButton({ label = 'Upgrade to Pro', className = 'btn-primary' }: Props) {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [paddle, setPaddle] = useState<Paddle>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    initializePaddle({ environment: 'production', token: PADDLE_CLIENT_TOKEN })
      .then(p => { if (p) setPaddle(p); })
      .catch(console.error);
  }, []);

  const handleUpgrade = async () => {
    if (!paddle || !firebaseUser || !profile) return;
    setLoading(true);
    try {
      await paddle.Checkout.open({
        items: [{ priceId: PADDLE_PRICE_ID, quantity: 1 }],
        customer: { email: profile.email },
        customData: { userId: firebaseUser.uid },
        settings: {
          successUrl: `${window.location.origin}/dashboard?upgraded=true`,
          theme: 'light',
        },
      });
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleUpgrade} disabled={loading || !paddle} className={className}>
      {loading ? 'Opening checkout…' : label}
    </button>
  );
}
