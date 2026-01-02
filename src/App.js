import React, { useState, useEffect, useCallback } from 'react';

// Initial stock symbols to track - expanded list
const STOCK_SYMBOLS = [
  'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 
  'META', 'NVDA', 'AMD', 'NFLX', 'DIS',
  'PYPL', 'INTC', 'CSCO', 'ADBE', 'CRM',
  'ORCL', 'IBM', 'QCOM', 'TXN', 'AVGO'
];

// Simulated historical data generator
const generateHistoricalData = (basePrice, days = 30) => {
  const data = [];
  let price = basePrice * 0.9;
  for (let i = days; i >= 0; i--) {
    price = price + (Math.random() - 0.48) * (basePrice * 0.02);
    price = Math.max(price, basePrice * 0.7);
    data.push({
      date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toLocaleDateString(),
      price: parseFloat(price.toFixed(2))
    });
  }
  return data;
};

// Simple Line Chart Component
const LineChart = ({ data, color, height = 100, showLabels = false }) => {
  if (!data || data.length === 0) return null;
  
  const prices = data.map(d => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((d.price - min) / range) * 100;
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,100 ${points} 100,100`}
          fill={`url(#gradient-${color})`}
        />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {showLabels && (
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>${min.toFixed(2)}</span>
          <span>${max.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

// Add Position Form Component
const AddPositionForm = ({ stocks, onAddPosition, apiKey }) => {
  const [symbol, setSymbol] = useState('');
  const [shares, setShares] = useState('');
  const [avgCost, setAvgCost] = useState('');
  const [dateBought, setDateBought] = useState('');
  const [historicalPrice, setHistoricalPrice] = useState(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [error, setError] = useState('');
  
  const availableSymbols = stocks.map(s => s.symbol);
  
  // Fetch historical price when date and symbol change
  const fetchHistoricalPrice = async () => {
    if (!symbol || !dateBought || !apiKey) return;
    
    setLoadingPrice(true);
    setError('');
    
    try {
      const fromDate = new Date(dateBought);
      const toDate = new Date(dateBought);
      toDate.setDate(toDate.getDate() + 1);
      
      const fromTimestamp = Math.floor(fromDate.getTime() / 1000);
      const toTimestamp = Math.floor(toDate.getTime() / 1000);
      
      const response = await fetch(
        `https://finnhub.io/api/v1/stock/candle?symbol=${symbol}&resolution=D&from=${fromTimestamp}&to=${toTimestamp}&token=${apiKey}`
      );
      const data = await response.json();
      
      if (data.c && data.c.length > 0) {
        setHistoricalPrice(data.c[0]);
        setAvgCost(data.c[0].toFixed(2));
      } else {
        setError('No price data available for this date');
        setHistoricalPrice(null);
      }
    } catch (err) {
      setError('Could not fetch historical price');
      setHistoricalPrice(null);
    }
    
    setLoadingPrice(false);
  };
  
  useEffect(() => {
    if (symbol && dateBought) {
      fetchHistoricalPrice();
    }
  }, [symbol, dateBought]);
  
  const handleSubmit = () => {
    if (!symbol || !shares || !avgCost || !dateBought) {
      setError('Please fill in all fields');
      return;
    }
    
    onAddPosition({
      symbol: symbol.toUpperCase(),
      shares: parseFloat(shares),
      avgCost: parseFloat(avgCost),
      dateBought: dateBought,
      addedAt: new Date().toISOString()
    });
    
    // Reset form
    setSymbol('');
    setShares('');
    setAvgCost('');
    setDateBought('');
    setHistoricalPrice(null);
  };
  
  const currentStock = stocks.find(s => s.symbol === symbol.toUpperCase());
  const currentPrice = currentStock?.price;
  const potentialGain = currentPrice && avgCost && shares 
    ? (currentPrice - parseFloat(avgCost)) * parseFloat(shares)
    : null;
  const potentialGainPercent = avgCost && currentPrice
    ? ((currentPrice - parseFloat(avgCost)) / parseFloat(avgCost)) * 100
    : null;
  
  return (
    <div className="space-y-4">
      {/* Symbol Selection */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>Stock Symbol</label>
        <select
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        >
          <option value="">Select a stock...</option>
          {availableSymbols.map(sym => (
            <option key={sym} value={sym}>{sym}</option>
          ))}
        </select>
        {currentStock && (
          <div className="mt-2 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
            <span className="text-sm" style={{ color: '#D4B8E0' }}>
              Current price: <span className="font-bold text-white">${currentPrice?.toFixed(2)}</span>
            </span>
          </div>
        )}
      </div>
      
      {/* Date Bought */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>Date Purchased</label>
        <input
          type="date"
          value={dateBought}
          onChange={(e) => setDateBought(e.target.value)}
          max={new Date().toISOString().split('T')[0]}
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
        {loadingPrice && (
          <p className="mt-2 text-sm" style={{ color: '#D4B8E0' }}>Fetching historical price...</p>
        )}
        {historicalPrice && (
          <p className="mt-2 text-sm" style={{ color: '#D4B8E0' }}>
            Price on {new Date(dateBought).toLocaleDateString()}: <span className="font-bold text-white">${historicalPrice.toFixed(2)}</span>
          </p>
        )}
      </div>
      
      {/* Number of Shares */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>Number of Shares</label>
        <input
          type="number"
          step="0.0001"
          min="0"
          value={shares}
          onChange={(e) => setShares(e.target.value)}
          placeholder="0.00"
          className="w-full p-3 rounded-xl text-white font-bold focus:outline-none text-xl"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
      </div>
      
      {/* Average Cost */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>Average Cost per Share</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white font-bold">$</span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={avgCost}
            onChange={(e) => setAvgCost(e.target.value)}
            placeholder="0.00"
            className="w-full p-3 pl-8 rounded-xl text-white font-bold focus:outline-none text-xl"
            style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
          />
        </div>
        {historicalPrice && avgCost !== historicalPrice.toFixed(2) && (
          <button
            onClick={() => setAvgCost(historicalPrice.toFixed(2))}
            className="mt-2 text-xs font-medium"
            style={{ color: '#B487C3' }}
          >
            Use historical price (${historicalPrice.toFixed(2)})
          </button>
        )}
      </div>
      
      {/* Preview */}
      {symbol && shares && avgCost && currentPrice && (
        <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
          <h3 className="font-bold text-white mb-3">Position Preview</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Total Cost</span>
              <span className="font-bold text-white">${(parseFloat(avgCost) * parseFloat(shares)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Current Value</span>
              <span className="font-bold text-white">${(currentPrice * parseFloat(shares)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Gain/Loss</span>
              <span className="font-bold" style={{ color: potentialGain >= 0 ? '#22C55E' : '#EF4444' }}>
                {potentialGain >= 0 ? '▲' : '▼'} ${Math.abs(potentialGain).toFixed(2)} ({potentialGain >= 0 ? '+' : ''}{potentialGainPercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>
      )}
      
      {error && (
        <div className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'rgba(255, 107, 157, 0.2)', borderColor: '#FF6B9D', borderWidth: '1px', color: '#FF6B9D' }}>
          {error}
        </div>
      )}
      
      <button
        onClick={handleSubmit}
        disabled={!symbol || !shares || !avgCost || !dateBought}
        className="w-full py-4 rounded-full font-bold text-white transition-all disabled:opacity-50"
        style={{ backgroundColor: '#B487C3', boxShadow: '0 0 20px rgba(180, 135, 195, 0.4)' }}
      >
        Add Position
      </button>
    </div>
  );
};

// What If Calculator Component
const WhatIfCalculator = ({ stocks, apiKey, onSavePosition }) => {
  const [symbol, setSymbol] = useState('');
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [dateBought, setDateBought] = useState('');
  const [historicalPrice, setHistoricalPrice] = useState(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  
  const availableSymbols = stocks.map(s => s.symbol);
  
  // Fetch historical price
  const fetchHistoricalPrice = async () => {
    if (!symbol || !dateBought || !apiKey) return;
    
    setLoadingPrice(true);
    setError('');
    setResult(null);
    
    try {
      const fromDate = new Date(dateBought);
      const toDate = new Date(dateBought);
      toDate.setDate(toDate.getDate() + 5); // Get a few days to ensure we get data
      
      const fromTimestamp = Math.floor(fromDate.getTime() / 1000);
      const toTimestamp = Math.floor(toDate.getTime() / 1000);
      
      const response = await fetch(
        `https://finnhub.io/api/v1/stock/candle?symbol=${symbol}&resolution=D&from=${fromTimestamp}&to=${toTimestamp}&token=${apiKey}`
      );
      const data = await response.json();
      
      if (data.c && data.c.length > 0) {
        setHistoricalPrice(data.c[0]);
      } else {
        setError('No price data available for this date. Try a different date.');
        setHistoricalPrice(null);
      }
    } catch (err) {
      setError('Could not fetch historical price. Check your API key.');
      setHistoricalPrice(null);
    }
    
    setLoadingPrice(false);
  };
  
  useEffect(() => {
    if (symbol && dateBought) {
      fetchHistoricalPrice();
    }
  }, [symbol, dateBought]);
  
  // Calculate results when we have all data
  useEffect(() => {
    if (historicalPrice && investmentAmount && symbol) {
      const currentStock = stocks.find(s => s.symbol === symbol.toUpperCase());
      if (currentStock) {
        const sharesBought = parseFloat(investmentAmount) / historicalPrice;
        const currentValue = sharesBought * currentStock.price;
        const gain = currentValue - parseFloat(investmentAmount);
        const gainPercent = (gain / parseFloat(investmentAmount)) * 100;
        
        const daysBetween = Math.floor((new Date() - new Date(dateBought)) / (1000 * 60 * 60 * 24));
        const annualizedReturn = daysBetween > 0 ? (Math.pow(currentValue / parseFloat(investmentAmount), 365 / daysBetween) - 1) * 100 : 0;
        
        setResult({
          sharesBought,
          historicalPrice,
          currentPrice: currentStock.price,
          investmentAmount: parseFloat(investmentAmount),
          currentValue,
          gain,
          gainPercent,
          daysBetween,
          annualizedReturn
        });
      }
    }
  }, [historicalPrice, investmentAmount, symbol, stocks]);
  
  const currentStock = stocks.find(s => s.symbol === symbol.toUpperCase());
  
  return (
    <div className="space-y-4">
      {/* Stock Selection */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          <span className="flex items-center gap-2">
            📈 What stock?
          </span>
        </label>
        <select
          value={symbol}
          onChange={(e) => { setSymbol(e.target.value); setResult(null); }}
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        >
          <option value="">Select a stock...</option>
          {availableSymbols.map(sym => (
            <option key={sym} value={sym}>{sym} - {stocks.find(s => s.symbol === sym)?.name}</option>
          ))}
        </select>
        {currentStock && (
          <div className="mt-2 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
            <span className="text-sm" style={{ color: '#D4B8E0' }}>
              Current: <span className="font-bold text-white">${currentStock.price?.toFixed(2)}</span>
            </span>
          </div>
        )}
      </div>
      
      {/* Date Selection */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          <span className="flex items-center gap-2">
            📅 If I bought on...
          </span>
        </label>
        <input
          type="date"
          value={dateBought}
          onChange={(e) => { setDateBought(e.target.value); setResult(null); }}
          max={new Date().toISOString().split('T')[0]}
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
        {loadingPrice && (
          <div className="mt-2 flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-purple-300 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm" style={{ color: '#D4B8E0' }}>Looking up price...</span>
          </div>
        )}
        {historicalPrice && (
          <p className="mt-2 text-sm" style={{ color: '#D4B8E0' }}>
            Price was: <span className="font-bold text-white">${historicalPrice.toFixed(2)}</span>
          </p>
        )}
      </div>
      
      {/* Investment Amount */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          <span className="flex items-center gap-2">
            💰 How much would I invest?
          </span>
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white font-bold text-xl">$</span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={investmentAmount}
            onChange={(e) => setInvestmentAmount(e.target.value)}
            placeholder="1,000"
            className="w-full p-3 pl-10 rounded-xl text-white font-bold focus:outline-none text-2xl"
            style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
          />
        </div>
        <div className="flex gap-2 mt-3">
          {[100, 500, 1000, 5000, 10000].map(amount => (
            <button
              key={amount}
              onClick={() => setInvestmentAmount(amount.toString())}
              className="flex-1 py-2 rounded-lg text-xs font-bold text-white transition-all"
              style={{ backgroundColor: investmentAmount === amount.toString() ? '#B487C3' : '#9163A8' }}
            >
              ${amount >= 1000 ? `${amount/1000}k` : amount}
            </button>
          ))}
        </div>
      </div>
      
      {/* Error Message */}
      {error && (
        <div className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'rgba(255, 107, 157, 0.2)', borderColor: '#FF6B9D', borderWidth: '1px', color: '#FF6B9D' }}>
          {error}
        </div>
      )}
      
      {/* Results */}
      {result && (
        <div className="rounded-2xl p-5 shadow-lg" style={{ backgroundColor: result.gain >= 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderColor: result.gain >= 0 ? '#22C55E' : '#EF4444', borderWidth: '2px' }}>
          <h3 className="font-black text-white text-lg mb-4 flex items-center gap-2">
            {result.gain >= 0 ? '🎉' : '😢'} Your Results
          </h3>
          
          <div className="text-center mb-4">
            <p className="text-sm" style={{ color: '#D4B8E0' }}>Today it would be worth</p>
            <p className="text-4xl font-black text-white">${result.currentValue.toFixed(2)}</p>
            <p className="text-xl font-bold mt-1" style={{ color: result.gain >= 0 ? '#22C55E' : '#EF4444' }}>
              {result.gain >= 0 ? '▲' : '▼'} ${Math.abs(result.gain).toFixed(2)} ({result.gain >= 0 ? '+' : ''}{result.gainPercent.toFixed(2)}%)
            </p>
          </div>
          
          <div className="space-y-2 text-sm mb-4" style={{ borderTopWidth: '1px', borderColor: '#9163A8', paddingTop: '1rem' }}>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Shares you'd own</span>
              <span className="font-bold text-white">{result.sharesBought.toFixed(4)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Buy price</span>
              <span className="font-bold text-white">${result.historicalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Current price</span>
              <span className="font-bold text-white">${result.currentPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Days held</span>
              <span className="font-bold text-white">{result.daysBetween}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Annualized return</span>
              <span className="font-bold" style={{ color: result.annualizedReturn >= 0 ? '#22C55E' : '#EF4444' }}>
                {result.annualizedReturn >= 0 ? '+' : ''}{result.annualizedReturn.toFixed(2)}%
              </span>
            </div>
          </div>
          
          <button
            onClick={() => onSavePosition({
              symbol: symbol.toUpperCase(),
              shares: result.sharesBought,
              avgCost: result.historicalPrice,
              dateBought: dateBought,
              addedAt: new Date().toISOString()
            })}
            className="w-full py-3 rounded-full font-bold text-white transition-all"
            style={{ backgroundColor: '#B487C3', boxShadow: '0 0 15px rgba(180, 135, 195, 0.4)' }}
          >
            Save to My Positions
          </button>
        </div>
      )}
    </div>
  );
};

// Stock Card Component
const StockCard = ({ stock, onToggleWatchlist, isWatched, onClick }) => {
  const priceChange = stock.history.length > 1 
    ? stock.price - stock.history[stock.history.length - 2].price 
    : 0;
  const percentChange = stock.history.length > 1 
    ? ((priceChange / stock.history[stock.history.length - 2].price) * 100) 
    : 0;
  const isUp = priceChange >= 0;
  const color = isUp ? '#22C55E' : '#EF4444';
  
  return (
    <div 
      className="rounded-xl p-4 mb-3 shadow-lg cursor-pointer hover:scale-[1.02] transition-all"
      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
      onClick={() => onClick(stock)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-11 h-11 rounded-full flex items-center justify-center font-black text-sm text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, #9163A8, #6B4D8A)' }}
          >
            {stock.symbol.slice(0, 2)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base">{stock.symbol}</h3>
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
            </div>
            <p className="text-xs" style={{ color: '#D4B8E0' }}>{stock.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-16 h-8">
            <LineChart data={stock.history.slice(-10)} color={color} height={32} />
          </div>
          <div className="text-right min-w-[70px]">
            <p className="font-bold text-white text-base">${stock.price.toFixed(2)}</p>
            <p className={`text-xs font-semibold`} style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
              {isUp ? '▲' : '▼'} {Math.abs(percentChange).toFixed(2)}%
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(stock.symbol);
            }}
            className="p-2 rounded-full transition-all"
            style={{ 
              color: isWatched ? '#F4E4FA' : '#9163A8',
              filter: isWatched ? 'drop-shadow(0 0 6px rgba(244, 228, 250, 0.6))' : 'none'
            }}
          >
            <svg className="w-5 h-5" fill={isWatched ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

// Trade Modal Component
const TradeModal = ({ stock, onClose, portfolio, setPortfolio, cash, setCash, apiKey }) => {
  const [action, setAction] = useState('buy');
  const [shares, setShares] = useState('');
  const [orderType, setOrderType] = useState('market');
  const [companyProfile, setCompanyProfile] = useState(null);
  
  useEffect(() => {
    if (stock && apiKey) {
      fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${stock.symbol}&token=${apiKey}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.name) {
            setCompanyProfile(data);
          }
        })
        .catch(() => {});
    }
  }, [stock, apiKey]);
  
  if (!stock) return null;
  
  const shareCount = parseFloat(shares) || 0;
  const totalCost = shareCount * stock.price;
  const currentHolding = portfolio.find(p => p.symbol === stock.symbol);
  const maxSellShares = currentHolding?.shares || 0;
  
  const handleTrade = () => {
    if (action === 'buy') {
      if (totalCost > cash) {
        alert('Insufficient funds!');
        return;
      }
      if (shareCount <= 0) return;
      
      setCash(prev => prev - totalCost);
      setPortfolio(prev => {
        const existing = prev.find(p => p.symbol === stock.symbol);
        if (existing) {
          return prev.map(p => 
            p.symbol === stock.symbol 
              ? { ...p, shares: p.shares + shareCount, avgCost: ((p.avgCost * p.shares) + totalCost) / (p.shares + shareCount) }
              : p
          );
        }
        return [...prev, { symbol: stock.symbol, shares: shareCount, avgCost: stock.price }];
      });
    } else {
      if (shareCount > maxSellShares) {
        alert('Insufficient shares!');
        return;
      }
      if (shareCount <= 0) return;
      
      setCash(prev => prev + totalCost);
      setPortfolio(prev => {
        return prev.map(p => 
          p.symbol === stock.symbol 
            ? { ...p, shares: p.shares - shareCount }
            : p
        ).filter(p => p.shares > 0);
      });
    }
    onClose();
  };
  
  const priceChange = stock.history.length > 1 
    ? stock.price - stock.history[0].price 
    : 0;
  const isUp = priceChange >= 0;
  const color = isUp ? '#22C55E' : '#EF4444';
  
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50" onClick={onClose}>
      <div 
        className="w-full max-w-md rounded-t-3xl p-6 animate-slide-up max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: '#2D1B4E' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            {companyProfile?.logo && (
              <img 
                src={companyProfile.logo} 
                alt={stock.symbol}
                className="w-12 h-12 rounded-xl bg-white p-1"
                onError={(e) => e.target.style.display = 'none'}
              />
            )}
            <div>
              <h2 className="text-2xl font-black text-white">{stock.symbol}</h2>
              <p className="font-medium" style={{ color: '#D4B8E0' }}>{companyProfile?.name || stock.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full" style={{ color: '#B487C3', backgroundColor: 'rgba(180, 135, 195, 0.2)' }}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="mb-4">
          <p className="text-3xl font-black text-white">${stock.price.toFixed(2)}</p>
          <p className="font-semibold" style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
            {isUp ? '▲' : '▼'} ${Math.abs(priceChange).toFixed(2)} ({Math.abs((priceChange / (stock.price - priceChange)) * 100).toFixed(2)}%) today
          </p>
        </div>
        
        <div className="h-32 mb-4">
          {/* Real-time indicator */}
          <div className="flex justify-between items-center mb-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
              <span className="text-xs font-bold text-white">LIVE</span>
            </div>
            <span className="text-xs font-bold" style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
              {isUp ? '+' : '-'}{Math.abs((priceChange / (stock.price - priceChange)) * 100).toFixed(2)}%
            </span>
          </div>
          <LineChart data={stock.history} color={color} height={100} />
        </div>
        
        {/* Company Info */}
        {companyProfile && (
          <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {companyProfile.finnhubIndustry && (
                <div>
                  <p className="text-xs" style={{ color: '#D4B8E0' }}>Industry</p>
                  <p className="text-white font-semibold">{companyProfile.finnhubIndustry}</p>
                </div>
              )}
              {companyProfile.marketCapitalization && (
                <div>
                  <p className="text-xs" style={{ color: '#D4B8E0' }}>Market Cap</p>
                  <p className="text-white font-semibold">${(companyProfile.marketCapitalization / 1000).toFixed(1)}B</p>
                </div>
              )}
              {companyProfile.exchange && (
                <div>
                  <p className="text-xs" style={{ color: '#D4B8E0' }}>Exchange</p>
                  <p className="text-white font-semibold">{companyProfile.exchange}</p>
                </div>
              )}
              {companyProfile.ipo && (
                <div>
                  <p className="text-xs" style={{ color: '#D4B8E0' }}>IPO Date</p>
                  <p className="text-white font-semibold">{companyProfile.ipo}</p>
                </div>
              )}
            </div>
          </div>
        )}
        
        {currentHolding && (
          <div className="rounded-xl p-4 mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
            <p className="text-sm font-medium" style={{ color: '#D4B8E0' }}>Your Position</p>
            <p className="font-bold text-white">{currentHolding.shares.toFixed(4)} shares</p>
            <p className="text-sm" style={{ color: '#D4B8E0' }}>
              Market Value: ${(currentHolding.shares * stock.price).toFixed(2)}
            </p>
          </div>
        )}
        
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setAction('buy')}
            className="flex-1 py-3 rounded-full font-semibold transition-all"
            style={{ 
              backgroundColor: action === 'buy' ? '#B487C3' : '#6B4D8A',
              color: 'white',
              boxShadow: action === 'buy' ? '0 0 15px rgba(180, 135, 195, 0.5)' : 'none'
            }}
          >
            Buy
          </button>
          <button
            onClick={() => setAction('sell')}
            className="flex-1 py-3 rounded-full font-semibold transition-all"
            style={{ 
              backgroundColor: action === 'sell' ? '#FF6B9D' : '#6B4D8A',
              color: 'white',
              boxShadow: action === 'sell' ? '0 0 15px rgba(255, 107, 157, 0.5)' : 'none'
            }}
          >
            Sell
          </button>
        </div>
        
        <div className="mb-4">
          <label className="text-sm mb-1 block" style={{ color: '#D4B8E0' }}>Order Type</label>
          <select 
            value={orderType}
            onChange={(e) => setOrderType(e.target.value)}
            className="w-full p-3 rounded-xl text-white"
            style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
          >
            <option value="market">Market Order</option>
            <option value="limit">Limit Order</option>
          </select>
        </div>
        
        <div className="mb-4">
          <label className="text-sm mb-1 block" style={{ color: '#D4B8E0' }}>Shares</label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            placeholder="0"
            className="w-full p-3 rounded-xl text-2xl font-semibold text-center text-white"
            style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
          />
        </div>
        
        <div className="flex justify-between text-sm mb-4" style={{ color: '#D4B8E0' }}>
          <span>Estimated {action === 'buy' ? 'Cost' : 'Credit'}</span>
          <span className="font-semibold text-white">${totalCost.toFixed(2)}</span>
        </div>
        
        <div className="flex justify-between text-sm mb-6" style={{ color: '#D4B8E0' }}>
          <span>{action === 'buy' ? 'Buying Power' : 'Shares Available'}</span>
          <span className="font-semibold text-white">
            {action === 'buy' ? `$${cash.toFixed(2)}` : `${maxSellShares.toFixed(4)}`}
          </span>
        </div>
        
        <button
          onClick={handleTrade}
          disabled={shareCount <= 0 || (action === 'buy' && totalCost > cash) || (action === 'sell' && shareCount > maxSellShares)}
          className="w-full py-4 rounded-full font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ 
            backgroundColor: action === 'buy' ? '#B487C3' : '#FF6B9D',
            boxShadow: `0 0 20px ${action === 'buy' ? 'rgba(180, 135, 195, 0.5)' : 'rgba(255, 107, 157, 0.5)'}`
          }}
        >
          {action === 'buy' ? 'Buy' : 'Sell'} {stock.symbol}
        </button>
      </div>
    </div>
  );
};

// Main App Component
export default function BobbHood() {
  const [activeTab, setActiveTab] = useState('home');
  const [stocks, setStocks] = useState([]);
  const [watchlist, setWatchlist] = useState(['AAPL', 'TSLA', 'NVDA']);
  const [portfolio, setPortfolio] = useState([
    { symbol: 'AAPL', shares: 5.5, avgCost: 175.50 },
    { symbol: 'TSLA', shares: 2.25, avgCost: 245.00 },
  ]);
  const [cash, setCash] = useState(1250.75);
  const [selectedStock, setSelectedStock] = useState(null);
  const [portfolioHistory, setPortfolioHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);
  const [showSimulate, setShowSimulate] = useState(false);
  const [marketNews, setMarketNews] = useState([]);
  const [customPositions, setCustomPositions] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Simulation settings
  const [apiKey, setApiKey] = useState('d5aakg9r01qn2tat1mb0d5aakg9r01qn2tat1mbg');
  const [useApi, setUseApi] = useState(true);
  const [simulationSpeed, setSimulationSpeed] = useState(5000);
  const [volatility, setVolatility] = useState(1);
  const [trendBias, setTrendBias] = useState(0.48);

  // Fetch market news from Finnhub
  const fetchMarketNews = useCallback(async () => {
    if (!apiKey.trim()) return;
    
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/news?category=general&token=${apiKey.trim()}`
      );
      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        setMarketNews(data.slice(0, 5)); // Get top 5 news items
      }
    } catch (error) {
      console.log('News fetch error:', error);
    }
  }, [apiKey]);

  // Fetch stock data from Finnhub
  const fetchStockData = useCallback(async () => {
    // Only use API if enabled and key is provided
    if (useApi && apiKey.trim()) {
      try {
        const stocksData = await Promise.all(
          STOCK_SYMBOLS.map(async (symbol) => {
            try {
              const response = await fetch(
                `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey.trim()}`
              );
              const data = await response.json();
              
              if (data.c) {
                return {
                  symbol,
                  name: getCompanyName(symbol),
                  price: data.c,
                  previousClose: data.pc,
                  high: data.h,
                  low: data.l,
                  open: data.o,
                };
              }
              return null;
            } catch {
              return null;
            }
          })
        );
        
        const validStocks = stocksData.filter(s => s !== null);
        
        if (validStocks.length > 0) {
          setStocks(prev => {
            return validStocks.map(stock => {
              const existing = prev.find(p => p.symbol === stock.symbol);
              const history = existing?.history || generateHistoricalData(stock.price);
              // Add current price to history
              const updatedHistory = [...history.slice(-29), { date: new Date().toLocaleDateString(), price: stock.price }];
              return { ...stock, history: updatedHistory };
            });
          });
          setApiError(false);
          setLoading(false);
          return;
        } else {
          throw new Error('No valid stock data');
        }
      } catch (error) {
        console.log('API error, using simulated data:', error);
        setApiError(true);
      }
    }
    
    // Fallback to simulated data
    if (stocks.length === 0) {
      initializeSimulatedData();
    } else {
      // Simulate price updates with adjustable volatility and trend
      setStocks(prev => prev.map(stock => {
        const change = (Math.random() - trendBias) * stock.price * 0.01 * volatility;
        const newPrice = Math.max(stock.price + change, 1);
        const updatedHistory = [...stock.history.slice(-29), { date: new Date().toLocaleDateString(), price: newPrice }];
        return { ...stock, price: newPrice, history: updatedHistory };
      }));
    }
    setLoading(false);
  }, [apiKey, useApi, volatility, trendBias, stocks.length]);

  const getCompanyName = (symbol) => {
    const names = {
      AAPL: 'Apple Inc.',
      GOOGL: 'Alphabet Inc.',
      MSFT: 'Microsoft Corp.',
      AMZN: 'Amazon.com Inc.',
      TSLA: 'Tesla Inc.',
      META: 'Meta Platforms',
      NVDA: 'NVIDIA Corp.',
      AMD: 'Advanced Micro',
      NFLX: 'Netflix Inc.',
      DIS: 'Walt Disney Co.',
      PYPL: 'PayPal Holdings',
      INTC: 'Intel Corp.',
      CSCO: 'Cisco Systems',
      ADBE: 'Adobe Inc.',
      CRM: 'Salesforce Inc.',
      ORCL: 'Oracle Corp.',
      IBM: 'IBM Corp.',
      QCOM: 'Qualcomm Inc.',
      TXN: 'Texas Instruments',
      AVGO: 'Broadcom Inc.'
    };
    return names[symbol] || symbol;
  };

  const initializeSimulatedData = () => {
    const simulatedPrices = {
      AAPL: 178.50, GOOGL: 141.25, MSFT: 378.90, AMZN: 178.75, TSLA: 248.50,
      META: 505.25, NVDA: 875.50, AMD: 156.75, NFLX: 628.50, DIS: 112.25,
      PYPL: 62.40, INTC: 43.80, CSCO: 48.25, ADBE: 485.60, CRM: 265.30,
      ORCL: 125.40, IBM: 168.75, QCOM: 145.20, TXN: 172.80, AVGO: 925.50
    };
    
    const initialStocks = STOCK_SYMBOLS.map(symbol => ({
      symbol,
      name: getCompanyName(symbol),
      price: simulatedPrices[symbol],
      history: generateHistoricalData(simulatedPrices[symbol])
    }));
    
    setStocks(initialStocks);
  };

  // Initialize and set up polling
  useEffect(() => {
    fetchStockData();
    fetchMarketNews();
    const interval = setInterval(fetchStockData, simulationSpeed);
    const newsInterval = setInterval(fetchMarketNews, 60000); // Update news every minute
    const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000); // Update time every second
    return () => {
      clearInterval(interval);
      clearInterval(newsInterval);
      clearInterval(timeInterval);
    };
  }, [fetchStockData, fetchMarketNews, simulationSpeed]);

  // Update portfolio history when stocks or portfolio change
  useEffect(() => {
    if (stocks.length === 0) return;
    
    const portfolioValue = portfolio.reduce((total, holding) => {
      const stock = stocks.find(s => s.symbol === holding.symbol);
      return total + (stock ? stock.price * holding.shares : 0);
    }, 0) + cash;
    
    setPortfolioHistory(prev => {
      const newHistory = [...prev, { date: new Date().toLocaleTimeString(), price: portfolioValue }];
      return newHistory.slice(-50);
    });
  }, [stocks, portfolio, cash]);

  const toggleWatchlist = (symbol) => {
    setWatchlist(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    );
  };

  const totalPortfolioValue = portfolio.reduce((total, holding) => {
    const stock = stocks.find(s => s.symbol === holding.symbol);
    return total + (stock ? stock.price * holding.shares : 0);
  }, 0) + cash;

  const portfolioChange = portfolioHistory.length > 1 
    ? totalPortfolioValue - portfolioHistory[0].price 
    : 0;
  const portfolioChangePercent = portfolioHistory.length > 1 
    ? (portfolioChange / portfolioHistory[0].price) * 100 
    : 0;
  const isPortfolioUp = portfolioChange >= 0;

  const filteredStocks = stocks.filter(stock => 
    stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const watchlistStocks = stocks.filter(stock => watchlist.includes(stock.symbol));

  // Render different tabs
  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="pb-24">
            {/* Header */}
            <div className="p-4 pt-6">
              <div className="flex justify-between items-center mb-1">
                <p className="text-sm font-medium uppercase tracking-wider" style={{ color: '#B487C3' }}>Investing</p>
                <p className="text-xs font-medium" style={{ color: '#9163A8' }}>
                  {currentTime.toLocaleDateString()} • {currentTime.toLocaleTimeString()}
                </p>
              </div>
              <h1 className="text-4xl font-black text-white drop-shadow-lg">${totalPortfolioValue.toFixed(2)}</h1>
              <p className="text-sm font-semibold" style={{ color: isPortfolioUp ? '#22C55E' : '#EF4444' }}>
                {isPortfolioUp ? '▲' : '▼'} ${Math.abs(portfolioChange).toFixed(2)} ({Math.abs(portfolioChangePercent).toFixed(2)}%) today
              </p>
            </div>
            
            {/* Portfolio Chart */}
            <div className="px-4 mb-6">
              <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
                {/* Real-time indicator */}
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
                    <span className="text-xs font-bold text-white">LIVE</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold" style={{ color: isPortfolioUp ? '#22C55E' : '#EF4444' }}>
                      {isPortfolioUp ? '+' : '-'}${Math.abs(portfolioChange).toFixed(2)} ({isPortfolioUp ? '+' : '-'}{Math.abs(portfolioChangePercent).toFixed(2)}%)
                    </span>
                  </div>
                </div>
                <LineChart 
                  data={portfolioHistory.length > 1 ? portfolioHistory : [{ date: 'now', price: totalPortfolioValue }]} 
                  color={isPortfolioUp ? '#22C55E' : '#EF4444'} 
                  height={150} 
                />
                <div className="flex justify-between mt-3 text-xs font-semibold">
                  {['1D', '1W', '1M', '3M', 'YTD', 'ALL'].map((period, i) => (
                    <span key={period} style={{ color: i === 0 ? '#F4E4FA' : '#9163A8' }} className="hover:opacity-80 cursor-pointer">{period}</span>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Buying Power */}
            <div className="px-4 mb-6">
              <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#D4B8E0' }}>Buying Power</p>
                    <p className="text-2xl font-black text-white">${cash.toFixed(2)}</p>
                  </div>
                  <button 
                    className="text-white px-5 py-2.5 rounded-full font-bold text-sm transition-all"
                    style={{ backgroundColor: '#B487C3', boxShadow: '0 0 20px rgba(180, 135, 195, 0.4)' }}
                  >
                    Deposit
                  </button>
                </div>
              </div>
            </div>
            
            {/* API Status Indicator */}
            {apiError && (
              <div className="px-4 mb-4">
                <div className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'rgba(180, 135, 195, 0.2)', borderColor: '#B487C3', borderWidth: '1px', color: '#D4B8E0' }}>
                  ⚠️ Using simulated data (API unavailable)
                </div>
              </div>
            )}
            
            {/* My Positions (from What If Calculator) */}
            {customPositions.length > 0 && (
              <div className="px-4 mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h2 className="text-lg font-black text-white tracking-wide">MY POSITIONS</h2>
                  <span className="text-xs px-2 py-1 rounded-full font-bold" style={{ backgroundColor: '#9163A8', color: '#F4E4FA' }}>
                    {customPositions.length} {customPositions.length === 1 ? 'position' : 'positions'}
                  </span>
                </div>
                {customPositions.map((position, index) => {
                  const stock = stocks.find(s => s.symbol === position.symbol);
                  const currentPrice = stock?.price || position.avgCost;
                  const totalValue = currentPrice * position.shares;
                  const totalCost = position.avgCost * position.shares;
                  const gain = totalValue - totalCost;
                  const gainPercent = (gain / totalCost) * 100;
                  const isGain = gain >= 0;
                  
                  return (
                    <div 
                      key={index}
                      className="rounded-xl p-4 mb-3 shadow-lg"
                      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-bold text-white text-lg">{position.symbol}</h3>
                          <p className="text-xs" style={{ color: '#D4B8E0' }}>{position.shares} shares @ ${position.avgCost.toFixed(2)}</p>
                          <p className="text-xs" style={{ color: '#9163A8' }}>Bought: {new Date(position.dateBought).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-white text-lg">${totalValue.toFixed(2)}</p>
                          <p className="text-sm font-bold" style={{ color: isGain ? '#22C55E' : '#EF4444' }}>
                            {isGain ? '▲' : '▼'} ${Math.abs(gain).toFixed(2)} ({isGain ? '+' : ''}{gainPercent.toFixed(2)}%)
                          </p>
                        </div>
                      </div>
                      {stock && (
                        <div className="mt-2 pt-2" style={{ borderTopWidth: '1px', borderColor: '#9163A8' }}>
                          <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
                              <span className="text-xs" style={{ color: '#D4B8E0' }}>Current: ${currentPrice.toFixed(2)}</span>
                            </div>
                            <span className="text-xs font-bold" style={{ color: isGain ? '#22C55E' : '#EF4444' }}>
                              {isGain ? '+' : ''}{gainPercent.toFixed(2)}%
                            </span>
                          </div>
                          <LineChart data={stock.history.slice(-15)} color={isGain ? '#22C55E' : '#EF4444'} height={40} />
                        </div>
                      )}
                      <button
                        onClick={() => setCustomPositions(prev => prev.filter((_, i) => i !== index))}
                        className="mt-2 text-xs font-medium"
                        style={{ color: '#FF6B9D' }}
                      >
                        Remove Position
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Your Positions */}
            {portfolio.length > 0 && (
              <div className="px-4 mb-6">
                <h2 className="text-lg font-black mb-3 text-white tracking-wide">YOUR POSITIONS</h2>
                {portfolio.map(holding => {
                  const stock = stocks.find(s => s.symbol === holding.symbol);
                  if (!stock) return null;
                  const value = stock.price * holding.shares;
                  const gain = value - (holding.avgCost * holding.shares);
                  const gainPercent = (gain / (holding.avgCost * holding.shares)) * 100;
                  const isGain = gain >= 0;
                  
                  return (
                    <div 
                      key={holding.symbol}
                      className="rounded-xl p-4 mb-3 shadow-lg cursor-pointer hover:scale-[1.02] transition-all"
                      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
                      onClick={() => setSelectedStock(stock)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-bold text-white text-base">{holding.symbol}</h3>
                          <p className="text-xs" style={{ color: '#D4B8E0' }}>{holding.shares.toFixed(4)} shares</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-white text-base">${value.toFixed(2)}</p>
                          <p className="text-xs font-semibold" style={{ color: isGain ? '#22C55E' : '#EF4444' }}>
                            {isGain ? '▲' : '▼'} ${Math.abs(gain).toFixed(2)} ({Math.abs(gainPercent).toFixed(2)}%)
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {/* Watchlist */}
            <div className="px-4 mb-6">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-lg font-black text-white tracking-wide">MY WATCHLIST</h2>
                <button className="text-sm font-bold" style={{ color: '#B487C3' }}>Edit</button>
              </div>
              {watchlistStocks.length === 0 ? (
                <div className="rounded-xl p-6 text-center" style={{ backgroundColor: '#6B4D8A' }}>
                  <p style={{ color: '#D4B8E0' }}>Add stocks to your watchlist</p>
                </div>
              ) : (
                watchlistStocks.map(stock => (
                  <StockCard
                    key={stock.symbol}
                    stock={stock}
                    onToggleWatchlist={toggleWatchlist}
                    isWatched={true}
                    onClick={setSelectedStock}
                  />
                ))
              )}
            </div>
            
            {/* All Stocks */}
            <div className="px-4">
              <h2 className="text-lg font-black mb-3 text-white tracking-wide">STOCKS</h2>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: '#B487C3' }}></div>
                </div>
              ) : (
                stocks.map(stock => (
                  <StockCard
                    key={stock.symbol}
                    stock={stock}
                    onToggleWatchlist={toggleWatchlist}
                    isWatched={watchlist.includes(stock.symbol)}
                    onClick={setSelectedStock}
                  />
                ))
              )}
            </div>
            
            {/* Market News */}
            {marketNews.length > 0 && (
              <div className="px-4 mt-6">
                <h2 className="text-lg font-black mb-3 text-white tracking-wide">MARKET NEWS</h2>
                <div className="space-y-3">
                  {marketNews.map((news, index) => (
                    <a 
                      key={index}
                      href={news.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl p-4 shadow-lg transition-all hover:scale-[1.02]"
                      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
                    >
                      <div className="flex gap-3">
                        {news.image && (
                          <img 
                            src={news.image} 
                            alt="" 
                            className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                            onError={(e) => e.target.style.display = 'none'}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-white text-sm line-clamp-2 mb-1">{news.headline}</h3>
                          <p className="text-xs line-clamp-2" style={{ color: '#D4B8E0' }}>{news.summary}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs font-bold" style={{ color: '#B487C3' }}>{news.source}</span>
                            <span className="text-xs" style={{ color: '#9163A8' }}>
                              {new Date(news.datetime * 1000).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
        
      case 'search':
        return (
          <div className="pb-20 pt-8 px-4">
            <h1 className="text-2xl font-black mb-4 text-white tracking-wide">SEARCH</h1>
            <div className="relative mb-6">
              <input
                type="text"
                placeholder="Search stocks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-4 pl-12 rounded-xl text-white font-medium focus:outline-none"
                style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px', color: 'white' }}
              />
              <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#B487C3' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            {searchQuery ? (
              filteredStocks.length > 0 ? (
                filteredStocks.map(stock => (
                  <StockCard
                    key={stock.symbol}
                    stock={stock}
                    onToggleWatchlist={toggleWatchlist}
                    isWatched={watchlist.includes(stock.symbol)}
                    onClick={setSelectedStock}
                  />
                ))
              ) : (
                <div className="text-center py-8 font-medium" style={{ color: '#D4B8E0' }}>
                  No stocks found
                </div>
              )
            ) : (
              <div>
                <h2 className="text-lg font-black mb-3 text-white tracking-wide">POPULAR</h2>
                {stocks.slice(0, 5).map(stock => (
                  <StockCard
                    key={stock.symbol}
                    stock={stock}
                    onToggleWatchlist={toggleWatchlist}
                    isWatched={watchlist.includes(stock.symbol)}
                    onClick={setSelectedStock}
                  />
                ))}
              </div>
            )}
          </div>
        );
        
      case 'cash':
        return (
          <div className="pb-20 pt-8 px-4">
            <h1 className="text-2xl font-black mb-2 text-white tracking-wide">CASH</h1>
            <p className="text-4xl font-black mb-6 text-white drop-shadow-lg">${cash.toFixed(2)}</p>
            
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button 
                className="text-white py-4 rounded-xl font-bold transition-all"
                style={{ backgroundColor: '#B487C3', boxShadow: '0 0 20px rgba(180, 135, 195, 0.4)' }}
              >
                Add Cash
              </button>
              <button 
                className="text-white py-4 rounded-xl font-bold transition-all"
                style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
              >
                Withdraw
              </button>
            </div>
            
            <div className="rounded-2xl p-4 shadow-lg mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-2 text-white">Individual</h3>
              <p className="text-2xl font-black text-white">${cash.toFixed(2)}</p>
              <p className="text-sm font-medium" style={{ color: '#D4B8E0' }}>Available to invest</p>
            </div>
            
            <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white">Recent Activity</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2" style={{ borderBottomWidth: '1px', borderColor: '#9163A8' }}>
                  <div>
                    <p className="font-semibold text-white">Deposit</p>
                    <p className="text-xs" style={{ color: '#D4B8E0' }}>Dec 28, 2024</p>
                  </div>
                  <p className="font-bold" style={{ color: '#B487C3' }}>+$500.00</p>
                </div>
                <div className="flex justify-between items-center py-2" style={{ borderBottomWidth: '1px', borderColor: '#9163A8' }}>
                  <div>
                    <p className="font-semibold text-white">AAPL Purchase</p>
                    <p className="text-xs" style={{ color: '#D4B8E0' }}>Dec 27, 2024</p>
                  </div>
                  <p className="font-bold" style={{ color: '#FF6B9D' }}>-$352.75</p>
                </div>
                <div className="flex justify-between items-center py-2">
                  <div>
                    <p className="font-semibold text-white">Initial Deposit</p>
                    <p className="text-xs" style={{ color: '#D4B8E0' }}>Dec 25, 2024</p>
                  </div>
                  <p className="font-bold" style={{ color: '#B487C3' }}>+$1,000.00</p>
                </div>
              </div>
            </div>
          </div>
        );
        
      case 'account':
        return (
          <div className="pb-20 pt-8 px-4">
            <div className="flex items-center gap-4 mb-6">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-black shadow-lg"
                style={{ background: 'linear-gradient(135deg, #B487C3, #6B4D8A)', boxShadow: '0 0 20px rgba(180, 135, 195, 0.5)' }}
              >
                B
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">Bobby Hood</h1>
                <p className="font-medium" style={{ color: '#D4B8E0' }}>@bobbyhood</p>
              </div>
            </div>
            
            <div className="rounded-2xl p-4 shadow-lg mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white">Account Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="font-medium" style={{ color: '#D4B8E0' }}>Total Value</span>
                  <span className="font-bold text-white">${totalPortfolioValue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium" style={{ color: '#D4B8E0' }}>Cash</span>
                  <span className="font-bold text-white">${cash.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium" style={{ color: '#D4B8E0' }}>Investments</span>
                  <span className="font-bold text-white">${(totalPortfolioValue - cash).toFixed(2)}</span>
                </div>
              </div>
            </div>
            
            <div className="rounded-2xl shadow-lg overflow-hidden" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              {['Investing', 'Transfers', 'History', 'Documents', 'Settings', 'Help', 'Log Out'].map((item, i) => (
                <button 
                  key={item}
                  className="w-full p-4 text-left flex justify-between items-center transition-all hover:opacity-80"
                  style={{ 
                    borderBottomWidth: i < 6 ? '1px' : '0',
                    borderColor: '#9163A8',
                    color: item === 'Log Out' ? '#FF6B9D' : 'white'
                  }}
                >
                  <span className="font-medium">{item}</span>
                  <svg className="w-5 h-5" style={{ color: '#9163A8' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        );
        
      case 'add-position':
        return (
          <div className="pb-24 pt-6 px-4">
            <h1 className="text-2xl font-black mb-2 text-white tracking-wide">ADD POSITION</h1>
            <p className="mb-6 font-medium" style={{ color: '#D4B8E0' }}>Track a stock position with historical data</p>
            
            <AddPositionForm 
              stocks={stocks} 
              onAddPosition={(position) => {
                setCustomPositions(prev => [...prev, position]);
                setActiveTab('home');
              }}
              apiKey={apiKey}
            />
          </div>
        );
        
      case 'simulate':
        return (
          <div className="pb-24 pt-6 px-4">
            <h1 className="text-2xl font-black mb-2 text-white tracking-wide">WHAT IF CALCULATOR</h1>
            <p className="mb-6 font-medium" style={{ color: '#D4B8E0' }}>See what your investment would be worth today</p>
            
            <WhatIfCalculator 
              stocks={stocks}
              apiKey={apiKey}
              onSavePosition={(position) => {
                setCustomPositions(prev => [...prev, { ...position, isWhatIf: true }]);
                setActiveTab('home');
              }}
            />
            
            {/* API Sources Info */}
            <div className="mt-6 rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white flex items-center gap-2">
                <svg className="w-5 h-5" style={{ color: '#F4E4FA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Free Stock Data APIs
              </h3>
              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-lg" style={{ backgroundColor: '#9163A8' }}>
                  <p className="font-bold text-white">Finnhub (Current)</p>
                  <p style={{ color: '#D4B8E0' }}>60 calls/min free • Real-time quotes • Historical data</p>
                  <p className="text-xs mt-1" style={{ color: '#B487C3' }}>finnhub.io</p>
                </div>
                <div className="p-3 rounded-lg" style={{ backgroundColor: '#9163A8' }}>
                  <p className="font-bold text-white">Alpha Vantage</p>
                  <p style={{ color: '#D4B8E0' }}>5 calls/min, 500/day • Historical & intraday</p>
                  <p className="text-xs mt-1" style={{ color: '#B487C3' }}>alphavantage.co</p>
                </div>
                <div className="p-3 rounded-lg" style={{ backgroundColor: '#9163A8' }}>
                  <p className="font-bold text-white">Polygon.io</p>
                  <p style={{ color: '#D4B8E0' }}>5 calls/min free • Stocks, options, crypto</p>
                  <p className="text-xs mt-1" style={{ color: '#B487C3' }}>polygon.io</p>
                </div>
                <div className="p-3 rounded-lg" style={{ backgroundColor: '#9163A8' }}>
                  <p className="font-bold text-white">Yahoo Finance (via RapidAPI)</p>
                  <p style={{ color: '#D4B8E0' }}>500 calls/month free • Comprehensive data</p>
                  <p className="text-xs mt-1" style={{ color: '#B487C3' }}>rapidapi.com/yahoofinance</p>
                </div>
                <div className="p-3 rounded-lg" style={{ backgroundColor: '#9163A8' }}>
                  <p className="font-bold text-white">Twelve Data</p>
                  <p style={{ color: '#D4B8E0' }}>800 calls/day free • Stocks, forex, crypto</p>
                  <p className="text-xs mt-1" style={{ color: '#B487C3' }}>twelvedata.com</p>
                </div>
              </div>
            </div>
            
            {/* API Key Settings */}
            <div className="mt-4 rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white">API Settings</h3>
              <div className="mb-3">
                <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>Finnhub API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
                  style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white font-medium text-sm">Use Live Data</span>
                <button
                  onClick={() => setUseApi(!useApi)}
                  className="w-12 h-6 rounded-full transition-all relative"
                  style={{ backgroundColor: useApi ? '#22C55E' : '#9163A8' }}
                >
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow-md ${useApi ? 'right-0.5' : 'left-0.5'}`}></div>
                </button>
              </div>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto relative" style={{ backgroundColor: '#2D1B4E' }}>
      {/* App Header - adjusted for iPhone notch */}
      <div className="px-4 pt-12 pb-3 flex justify-between items-center border-b sticky top-0 z-40" style={{ backgroundColor: '#1E1036', borderColor: '#6B4D8A' }}>
        <div className="flex items-center gap-2">
          {(activeTab === 'simulate' || activeTab === 'add-position') && (
            <button 
              onClick={() => setActiveTab('home')}
              className="p-2 rounded-full text-white mr-1"
              style={{ backgroundColor: 'rgba(180, 135, 195, 0.2)' }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <h1 className="text-2xl font-black tracking-tight relative">
            <span 
              className="relative px-3 py-1 rounded-lg"
              style={{ 
                color: '#F4E4FA',
                textShadow: '0 0 20px #B487C3, 0 0 40px #B487C3, 0 0 60px #9163A8, 0 0 80px #9163A8',
                border: '2px solid #1E1036',
                backgroundColor: 'rgba(30, 16, 54, 0.5)'
              }}
            >
              Bobbin'Hood
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('simulate')}
            className={`p-2 rounded-full transition-all ${activeTab === 'simulate' ? 'text-white' : 'text-purple-300'}`}
            style={{ 
              backgroundColor: activeTab === 'simulate' ? '#B487C3' : 'transparent',
              boxShadow: activeTab === 'simulate' ? '0 0 15px rgba(180, 135, 195, 0.6)' : 'none'
            }}
            title="What If Calculator"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          <button className="p-2 rounded-full text-purple-300 hover:text-white transition-all" style={{ backgroundColor: 'rgba(180, 135, 195, 0.1)' }}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
          <button className="p-2 rounded-full text-purple-300 hover:text-white transition-all" style={{ backgroundColor: 'rgba(180, 135, 195, 0.1)' }}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="overflow-y-auto">
        {renderContent()}
      </div>
      
      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto border-t pb-6" style={{ backgroundColor: '#1E1036', borderColor: '#6B4D8A' }}>
        <div className="flex justify-around py-2">
          {[
            { id: 'home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'Home' },
            { id: 'search', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z', label: 'Search' },
            { id: 'add-position', icon: 'M12 4v16m8-8H4', label: 'Add' },
            { id: 'simulate', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', label: 'What If' },
            { id: 'account', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', label: 'Account' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center p-2 transition-all ${
                activeTab === tab.id 
                  ? 'scale-110' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: activeTab === tab.id ? '#F4E4FA' : '#9163A8' }}
            >
              <div style={{ 
                filter: activeTab === tab.id ? 'drop-shadow(0 0 8px rgba(180, 135, 195, 0.8))' : 'none'
              }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={activeTab === tab.id ? 2.5 : 2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
                </svg>
              </div>
              <span className={`text-xs mt-1 font-medium ${activeTab === tab.id ? 'font-bold' : ''}`}>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
      
      {/* Trade Modal */}
      <TradeModal
        stock={selectedStock}
        onClose={() => setSelectedStock(null)}
        portfolio={portfolio}
        setPortfolio={setPortfolio}
        cash={cash}
        setCash={setCash}
        apiKey={apiKey}
      />
      
      <style>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
