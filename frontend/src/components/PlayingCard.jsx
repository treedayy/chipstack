import React from 'react';

const PlayingCard = ({ card, onClick }) => {
  const rank = card[0];
  const suit = card[1];
  const suitSymbol = { h: '♥', d: '♦', c: '♣', s: '♠' }[suit];
  const isRed = suit === 'h' || suit === 'd';
  
  return (
    <div 
      onClick={onClick}
      className={`w-20 h-28 bg-white border-4 ${
        isRed ? 'border-red-200' : 'border-gray-200'
      } rounded-xl flex flex-col items-center justify-center cursor-pointer hover:shadow-2xl hover:scale-110 hover:-rotate-2 transition-all shadow-lg ${
        isRed ? 'text-red-600' : 'text-gray-900'
      } relative group`}
    >
      <div className="absolute top-1 left-2 text-xs font-bold opacity-60">{rank}</div>
      <div className="text-3xl font-bold">{rank}</div>
      <div className="text-4xl -mt-1">{suitSymbol}</div>
      <div className="absolute bottom-1 right-2 text-xs font-bold opacity-60 rotate-180">{rank}</div>
      
      {/* Click hint */}
      <div className="absolute inset-0 bg-black/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <span className="text-xs font-bold text-gray-700 bg-white/80 px-2 py-1 rounded">Remove</span>
      </div>
    </div>
  );
};

export default PlayingCard;