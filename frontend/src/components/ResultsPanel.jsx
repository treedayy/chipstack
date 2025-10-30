import React from 'react';

const ResultsPanel = ({ result, heroCards, strategicAdvice }) => {
  if (!result) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-slate-700/50">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-1 h-5 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
          <h2 className="text-lg font-bold text-slate-100">
            Analysis
          </h2>
        </div>
        <div className="text-center text-slate-500 py-20">
          <div className="text-6xl mb-4 opacity-50">⚡</div>
          <p className="text-base font-medium text-slate-400">Ready to analyze</p>
          <p className="text-sm mt-2 text-slate-500">Enter game state and click Analyze</p>
        </div>
      </div>
    );
  }

  const getConfidenceColor = (confidence) => {
    switch(confidence) {
      case 'VERY HIGH': 
        return 'text-green-400';
      case 'HIGH': 
        return 'text-green-400';
      case 'MEDIUM': 
        return 'text-yellow-400';
      case 'LOW': 
        return 'text-orange-400';
      default: 
        return 'text-slate-400';
    }
  };

  const getActionColor = (action) => {
    if (action.includes('RAISE')) return 'from-orange-500 to-red-600';
    if (action.includes('BET')) return 'from-orange-500 to-red-600';
    if (action.includes('CALL')) return 'from-blue-500 to-cyan-600';
    if (action.includes('CHECK')) return 'from-slate-500 to-slate-600';
    if (action.includes('FOLD')) return 'from-red-500 to-rose-600';
    return 'from-slate-500 to-slate-600';
  };

  const getActionBorderColor = (action) => {
    if (action.includes('RAISE') || action.includes('BET')) return '249, 115, 22';
    if (action.includes('CALL')) return '59, 130, 246';
    if (action.includes('FOLD')) return '239, 68, 68';
    return '100, 116, 139';
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-slate-700/50">
      <div className="flex items-center justify-center gap-2 mb-6">
        <div className="w-1 h-5 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
        <h2 className="text-lg font-bold text-slate-100">
          Analysis Results
        </h2>
      </div>
      
      <div className="space-y-6">
        {/* Strategy Advice */}
        {strategicAdvice && (
          <div 
            className={`relative rounded-2xl p-6 border-2 overflow-hidden bg-gradient-to-br ${getActionColor(strategicAdvice.action)}/20`}
            style={{ borderColor: `rgb(${getActionBorderColor(strategicAdvice.action)})` }}
          >
            <div className="absolute top-3 right-3">
              <span className={`text-xs font-bold px-2 py-1 rounded-full bg-slate-900/50 ${getConfidenceColor(strategicAdvice.confidence)}`}>
                {strategicAdvice.confidence} CONFIDENCE
              </span>
            </div>
            
            <div className="text-center mb-4">
              <div className="text-xs text-slate-300 uppercase tracking-wider mb-2">Optimal Action</div>
              <div className={`text-4xl font-black mb-2 bg-gradient-to-r ${getActionColor(strategicAdvice.action)} bg-clip-text text-transparent`}>
                {strategicAdvice.action}
              </div>
              {(strategicAdvice.betSize > 0 || strategicAdvice.raiseSize > 0) && (
                <div className="text-2xl font-bold text-cyan-400">
                  ${strategicAdvice.betSize || strategicAdvice.raiseSize}
                </div>
              )}
            </div>
            
            <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700/30">
              <p className="text-sm text-slate-200 leading-relaxed">
                💡 {strategicAdvice.reasoning}
              </p>
            </div>
          </div>
        )}

        {/* Win Probability */}
        <div className="relative bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-6 border border-slate-700/50 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-500/5"></div>
          
          <div className="relative text-center">
            <div className="text-xs font-bold text-cyan-400 mb-2 uppercase tracking-widest">
              Win Probability
            </div>
            <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 mb-4 drop-shadow-lg">
              {result.winProbability}%
            </div>
            <div className="w-full max-w-md mx-auto bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner border border-slate-700">
              <div 
                className="h-3 rounded-full transition-all duration-1000 ease-out bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 relative overflow-hidden"
                style={{ width: `${result.winProbability}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-black text-green-400">
              {result.wins}
            </div>
            <div className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wide">Wins</div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-black text-red-400">
              {result.losses}
            </div>
            <div className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wide">Losses</div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-black text-yellow-400">
              {result.ties}
            </div>
            <div className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wide">Ties</div>
          </div>
        </div>

        {/* EV Analysis */}
        {result.ev && (
          <div className="border-t border-slate-700/50 pt-6 max-w-2xl mx-auto">
            <h3 className="font-bold text-base text-slate-200 mb-4 flex items-center justify-center gap-2">
              <span className="text-yellow-400">⚡</span>
              Expected Value
            </h3>
            
            <div className="bg-slate-800/50 rounded-xl p-5 mb-5 space-y-3 border border-slate-700/50 backdrop-blur-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm font-semibold">Pot Odds Required</span>
                <span className="font-bold text-lg text-cyan-400">{result.potOdds}%</span>
              </div>
              <div className="h-px bg-slate-700"></div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm font-semibold">EV (Call)</span>
                <span className={`font-black text-xl ${result.ev.evCall >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {result.ev.evCall >= 0 ? '+' : ''}${result.ev.evCall.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm font-semibold">EV (Fold)</span>
                <span className="font-bold text-lg text-slate-500">
                  ${result.ev.evFold.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-4 p-4 bg-blue-500/10 rounded-xl border border-blue-500/30 backdrop-blur-sm">
              <p className="text-sm text-slate-300 leading-relaxed text-center">
                {result.ev.recommendation === 'CALL' 
                  ? `Your equity (${result.winProbability}%) exceeds the required pot odds (${result.potOdds}%). Calling is +EV.`
                  : `Your equity (${result.winProbability}%) is below required pot odds (${result.potOdds}%). Folding is optimal.`
                }
              </p>
            </div>
          </div>
        )}

        {/* Range Note */}
        {heroCards.length === 0 && (
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm max-w-md mx-auto">
            <div className="flex gap-3 items-start">
              <span className="text-xl">ℹ️</span>
              <div>
                <p className="text-sm text-purple-300 font-semibold">
                  Range Analysis Mode
                </p>
                <p className="text-xs text-purple-400/70 mt-1">
                  Average equity across random hands
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Simulation Info */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-full text-xs text-slate-400 font-semibold border border-slate-700/50 backdrop-blur-sm">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
            {result.totalSimulations?.toLocaleString()} Monte Carlo simulations
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultsPanel;