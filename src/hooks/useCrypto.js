import { useState, useEffect, useCallback } from 'react';

// Direct CoinGecko API calls (no backend needed for price data)
const COINGECKO_API = 'https://api.coingecko.com/api/v3';

export const useCrypto = (onPricesUpdate) => {
  const [prices, setPrices] = useState({});
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPrices = useCallback(async (coinIds = ['bitcoin', 'ethereum', 'cardano', 'solana', 'polkadot']) => {
    try {
      const response = await fetch(`${COINGECKO_API}/simple/price?ids=${coinIds.join(',')}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`);
      if (!response.ok) throw new Error('Failed to fetch prices');
      const data = await response.json();
      setPrices(data);
      
      // Call the callback if provided (for alert checking)
      if (onPricesUpdate && typeof onPricesUpdate === 'function') {
        onPricesUpdate(data);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [onPricesUpdate]);

  const fetchTrending = async () => {
    try {
      const response = await fetch(`${COINGECKO_API}/search/trending`);
      if (!response.ok) throw new Error('Failed to fetch trending');
      const data = await response.json();
      const trendingCoins = data.coins.map(coin => ({
        id: coin.item.id,
        name: coin.item.name,
        symbol: coin.item.symbol,
        thumb: coin.item.thumb,
      }));
      setTrending(trendingCoins);
    } catch (err) {
      setError(err.message);
    }
  };

  const searchCoins = async (query) => {
    try {
      const response = await fetch(`${COINGECKO_API}/search?query=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Failed to search coins');
      const data = await response.json();
      return data.coins.slice(0, 10).map(coin => ({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol.toUpperCase(),
        thumb: coin.thumb,
      }));
    } catch (err) {
      console.error('Search error:', err);
      return [];
    }
  };

  const getPriceForCoin = useCallback((coinId) => {
    return prices[coinId]?.usd || 0;
  }, [prices]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchPrices(), fetchTrending()]);
      setLoading(false);
    };

    loadData();

    // Set up real-time updates every 30 seconds
    const interval = setInterval(() => {
      fetchPrices();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchPrices]);

  return {
    prices,
    trending,
    loading,
    error,
    searchCoins,
    getPriceForCoin,
    refreshPrices: fetchPrices,
  };
};