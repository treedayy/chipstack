import React, { useState } from 'react';

const CardSelector = ({ onSelect, excludedCards, disabled }) => {
  const [showSelector, setShowSelector] = useState(false);
  const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
  const suits = [
    { suit: 'h', symbol: '♥', color: 'text-red-600', bgHover: 'hover:bg-red-50', border: 'border-red-200' },
    { suit: 'd', symbol: '♦', color: 'text-red-600', bgHover: 'hover:bg-red-50', border: 'border-red-200' },
    { suit: 'c', symbol: '♣', color: 'text-gray-800', bgHover: 'hover:bg-gray-50', border: 'border-gray-200' },
    { suit: 's', symbol: '♠', color: 'text-gray-800', bgHover: 'hover:bg-gray-50', border: 'border-gray-200' }
  ];

  const handleSelect = (rank, suit) => {
    const card = rank + suit;
    if (!excludedCards.includes(card)) {
      onSelect(card);
      setShowSelector(false);
    }
  };

  if (!showSelector) {
    return (
      <button
        onClick={() => setShowSelector(true)}
        disabled={disabled}
        className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:transform-none"
      >
        + Add Card
      </button>
    );
  }

  return (
    <div className="border-2 border-blue-200 rounded-xl p-4 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Select Card</span>
        <button
          onClick={() => setShowSelector(false)}
          className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 w-8 h-8 rounded-lg transition-all flex items-center justify-center font-bold text-xl"
        >
          ×
        </button>
      </div>
      <div className="space-y-3 max-h-72 overflow-y-auto pr-2 custom-scrollbar">
        {ranks.map(rank => (
          <div key={rank} className="bg-white rounded-lg p-3 shadow-sm">
            <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">{rank === 'T' ? '10' : rank}</div>
            <div className="flex gap-2">
              {suits.map(({ suit, symbol, color, bgHover, border }) => {
                const card = rank + suit;
                const isExcluded = excludedCards.includes(card);
                return (
                  <button
                    key={card}
                    onClick={() => handleSelect(rank, suit)}
                    disabled={isExcluded}
                    className={`flex-1 h-14 border-2 rounded-lg ${color} ${
                      isExcluded 
                        ? 'bg-gray-100 cursor-not-allowed opacity-40 border-gray-300' 
                        : `bg-white ${bgHover} cursor-pointer hover:scale-110 shadow-sm hover:shadow-md ${border}`
                    } flex items-center justify-center text-2xl font-bold transition-all`}
                  >
                    {symbol}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CardSelector;