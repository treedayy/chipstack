import React, { useState } from 'react';
import CardSelector from './components/CardSelector';
import PlayingCard from './components/PlayingCard';
import ResultsPanel from './components/ResultsPanel';
import { SimulationEngine } from './engine/poker-engine';

const App = () => {
  const [heroCards, setHeroCards] = useState([]);
  const [boardCards, setBoardCards] = useState([]);
  const [potSize, setPotSize] = useState('');
  const [numOpponents, setNumOpponents] = useState(1);
  const [position, setPosition] = useState('BTN'); // Position: BTN, CO, MP, UTG, BB, SB
  const [activeOpponents, setActiveOpponents] = useState([]); // Track who's still in
  const [currentOpponentIndex, setCurrentOpponentIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [strategicAdvice, setStrategicAdvice] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [analysisHistory, setAnalysisHistory] = useState([]);
  
  // Betting state
  const [facingBet, setFacingBet] = useState(''); // Amount you need to call
  const [yourAction, setYourAction] = useState(''); // 'call', 'raise', 'fold'
  const [yourRaise, setYourRaise] = useState(''); // Your raise amount
  const [waitingForOpponent, setWaitingForOpponent] = useState(false);
  const [currentOpponentName, setCurrentOpponentName] = useState('');
  const [opponentAction, setOpponentAction] = useState(''); // 'call', 'raise', 'fold'
  const [opponentRaise, setOpponentRaise] = useState(''); // Opponent's raise

  const getPositionName = (pos) => {
    const positions = {
      'BTN': 'Button',
      'CO': 'Cutoff', 
      'MP': 'Middle Position',
      'UTG': 'Under the Gun',
      'BB': 'Big Blind',
      'SB': 'Small Blind'
    };
    return positions[pos] || pos;
  };

  const getCurrentStreet = () => {
    if (boardCards.length === 0) return 'Preflop';
    if (boardCards.length === 3) return 'Flop';
    if (boardCards.length === 4) return 'Turn';
    if (boardCards.length === 5) return 'River';
    return 'Unknown';
  };

  const handleAnalyze = async () => {
    setIsSimulating(true);
    setError(null);
    
    // Initialize active opponents on first analysis
    if (activeOpponents.length === 0) {
      const opponents = [];
      for (let i = 1; i <= numOpponents; i++) {
        opponents.push({ id: i, name: `Opponent ${i}`, active: true });
      }
      setActiveOpponents(opponents);
    }
    
    try {
      setTimeout(() => {
        const engine = new SimulationEngine();
        const activePlayers = activeOpponents.filter(opp => opp.active).length || numOpponents;
        const simResult = engine.simulate(
          heroCards.length > 0 ? heroCards : null,
          boardCards,
          activePlayers,
          10000
        );
        
        const pot = parseFloat(potSize) || 0;
        const bet = parseFloat(facingBet) || 0;
        
        if (pot > 0 && bet > 0) {
          const potOdds = engine.calculatePotOdds(pot, bet);
          const ev = engine.calculateEV(simResult.winProbability, pot, bet);
          simResult.potOdds = potOdds;
          simResult.ev = ev;
        }
        
        // Get strategic advice
        const advice = engine.getOptimalAction(
          simResult.winProbability,
          pot,
          bet,
          position,
          activeOpponents.filter(opp => opp.active).length || numOpponents,
          getCurrentStreet()
        );
        setStrategicAdvice(advice);
        
        // Save to history
        const historyEntry = {
          street: getCurrentStreet(),
          action: 'analysis',
          result: simResult,
          potSize: potSize,
          facingBet: facingBet,
          boardCards: [...boardCards],
          timestamp: Date.now()
        };
        setAnalysisHistory([...analysisHistory, historyEntry]);
        
        setResult(simResult);
        setShowResults(true);
        setIsSimulating(false);
      }, 100);
    } catch (err) {
      setError(err.message);
      setIsSimulating(false);
    }
  };

  const handleYourAction = (action) => {
    setYourAction(action);
    const currentPot = parseFloat(potSize) || 0;
    const currentBet = parseFloat(facingBet) || 0;
    const raise = parseFloat(yourRaise) || 0;
    
    if (action === 'fold') {
      // Hand is over
      alert('You folded. Hand complete.');
      return;
    }
    
    if (action === 'call') {
      // You called, but other opponents might still act
      const activeOpps = activeOpponents.filter(opp => opp.active);
      
      if (activeOpps.length > 0) {
        // Other opponents need to act
        const newPot = currentPot + currentBet;
        setPotSize(newPot.toFixed(2));
        setYourRaise('');
        setShowResults(false);
        setWaitingForOpponent(true);
        setCurrentOpponentIndex(0);
        setCurrentOpponentName(activeOpps[0].name);
        
        setAnalysisHistory([...analysisHistory, {
          street: getCurrentStreet(),
          action: 'You called',
          potAfter: newPot.toFixed(2),
          timestamp: Date.now()
        }]);
      } else {
        // No opponents, move to next street
        if (boardCards.length < 5) {
          const newPot = currentPot + (currentBet * 2);
          setPotSize(newPot.toFixed(2));
          setFacingBet('');
          setYourRaise('');
          setShowResults(false);
          setWaitingForOpponent(false);
          
          setAnalysisHistory([...analysisHistory, {
            street: getCurrentStreet(),
            action: 'You called',
            potAfter: newPot.toFixed(2),
            timestamp: Date.now()
          }]);
        } else {
          alert('You called. Hand complete - time for showdown!');
        }
      }
    }
    
    if (action === 'raise') {
      // You raised, opponents need to respond one by one
      const newPot = currentPot + currentBet + raise;
      setPotSize(newPot.toFixed(2));
      setFacingBet(raise.toString());
      setYourRaise('');
      setShowResults(false);
      setWaitingForOpponent(true);
      setCurrentOpponentIndex(0);
      
      // Set first active opponent
      const activeOpps = activeOpponents.filter(opp => opp.active);
      if (activeOpps.length > 0) {
        setCurrentOpponentName(activeOpps[0].name);
      }
      
      // Add to history
      setAnalysisHistory([...analysisHistory, {
        street: getCurrentStreet(),
        action: `You raised to ${raise}`,
        potAfter: newPot.toFixed(2),
        timestamp: Date.now()
      }]);
    }
  };

  const handleOpponentResponse = () => {
    const currentPot = parseFloat(potSize) || 0;
    const currentBet = parseFloat(facingBet) || 0;
    const oppRaise = parseFloat(opponentRaise) || 0;
    
    const activeOpps = activeOpponents.filter(opp => opp.active);
    const currentOpp = activeOpps[currentOpponentIndex];
    
    if (opponentAction === 'fold') {
      // This opponent folds
      const newActive = activeOpponents.map(opp => 
        opp.id === currentOpp.id ? { ...opp, active: false } : opp
      );
      setActiveOpponents(newActive);
      
      setAnalysisHistory([...analysisHistory, {
        street: getCurrentStreet(),
        action: `${currentOpp.name} folded`,
        potAfter: potSize,
        timestamp: Date.now()
      }]);
      
      // Check if only you remain
      const remainingActive = newActive.filter(opp => opp.active);
      if (remainingActive.length === 0) {
        alert('All opponents folded. You win the pot!');
        return;
      }
      
      // Move to next opponent
      moveToNextOpponent(newActive);
      return;
    }
    
    if (opponentAction === 'call') {
      // Opponent called
      const newPot = currentPot + currentBet;
      setPotSize(newPot.toFixed(2));
      
      setAnalysisHistory([...analysisHistory, {
        street: getCurrentStreet(),
        action: `${currentOpp.name} called`,
        potAfter: newPot.toFixed(2),
        timestamp: Date.now()
      }]);
      
      // Move to next opponent or next street
      moveToNextOpponent(activeOpponents);
      return;
    }
    
    if (opponentAction === 'raise') {
      // Opponent re-raised - everyone else (including you) needs to respond
      const newPot = currentPot + oppRaise;
      setPotSize(newPot.toFixed(2));
      setFacingBet(oppRaise.toString());
      setOpponentRaise('');
      setOpponentAction('');
      setWaitingForOpponent(false);
      setCurrentOpponentIndex(0);
      
      setAnalysisHistory([...analysisHistory, {
        street: getCurrentStreet(),
        action: `${currentOpp.name} raised to ${oppRaise}`,
        potAfter: newPot.toFixed(2),
        timestamp: Date.now()
      }]);
      
      // Back to you to analyze
      setShowResults(false);
    }
  };

  const moveToNextOpponent = (opps) => {
    const activeOpps = opps.filter(opp => opp.active);
    const nextIndex = currentOpponentIndex + 1;
    
    if (nextIndex < activeOpps.length) {
      // More opponents to act
      setCurrentOpponentIndex(nextIndex);
      setCurrentOpponentName(activeOpps[nextIndex].name);
      setOpponentAction('');
      setOpponentRaise('');
    } else {
      // All opponents acted, move to next street
      if (boardCards.length < 5) {
        setFacingBet('');
        setOpponentRaise('');
        setOpponentAction('');
        setWaitingForOpponent(false);
        setShowResults(false);
        setCurrentOpponentIndex(0);
      } else {
        alert('River action complete. Showdown!');
        handleReset();
      }
    }
  };

  const addHeroCard = (card) => {
    if (heroCards.length < 2 && !heroCards.includes(card) && !boardCards.includes(card)) {
      setHeroCards([...heroCards, card]);
    }
  };

  const addBoardCard = (card) => {
    if (boardCards.length < 5 && !boardCards.includes(card) && !heroCards.includes(card)) {
      setBoardCards([...boardCards, card]);
    }
  };

  const removeHeroCard = (card) => {
    setHeroCards(heroCards.filter(c => c !== card));
  };

  const removeBoardCard = (card) => {
    setBoardCards(boardCards.filter(c => c !== card));
  };

  const handleReset = () => {
    setHeroCards([]);
    setBoardCards([]);
    setPotSize('');
    setFacingBet('');
    setYourRaise('');
    setYourAction('');
    setOpponentAction('');
    setOpponentRaise('');
    setWaitingForOpponent(false);
    setCurrentOpponentIndex(0);
    setCurrentOpponentName('');
    setNumOpponents(1);
    setPosition('BTN');
    setActiveOpponents([]);
    setResult(null);
    setStrategicAdvice(null);
    setError(null);
    setShowResults(false);
    setAnalysisHistory([]);
  };

  // Waiting for opponent response page
  if (waitingForOpponent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-8 px-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 mb-2">
              {currentOpponentName || 'Opponent'}'s Turn
            </h1>
            <p className="text-slate-400">
              Waiting for response to your raise • {activeOpponents.filter(o => o.active).length} opponent{activeOpponents.filter(o => o.active).length !== 1 ? 's' : ''} remaining
            </p>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-slate-700/50">
            <div className="mb-6 text-center">
              <div className="text-slate-300 text-lg mb-4">
                {facingBet && parseFloat(facingBet) > 0 ? (
                  <>
                    Facing a <span className="text-cyan-400 font-bold">${facingBet}</span> bet
                  </>
                ) : (
                  <>
                    Action is on <span className="text-cyan-400 font-bold">{currentOpponentName}</span>
                  </>
                )}
              </div>
              <div className="text-slate-400 text-sm">Current pot: ${potSize}</div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Opponent's Action
                </label>
                <select
                  value={opponentAction}
                  onChange={(e) => setOpponentAction(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
                >
                  <option value="">Select action...</option>
                  <option value="fold">Fold</option>
                  {facingBet && parseFloat(facingBet) > 0 && (
                    <option value="call">Call ${facingBet}</option>
                  )}
                  {!facingBet || parseFloat(facingBet) === 0 ? (
                    <option value="check">Check</option>
                  ) : null}
                  <option value="raise">Raise</option>
                </select>
              </div>

              {opponentAction === 'raise' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">
                    Opponent Raises To ($)
                  </label>
                  <input
                    type="number"
                    value={opponentRaise}
                    onChange={(e) => setOpponentRaise(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-orange-600/30 rounded-xl focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-all text-slate-100"
                    placeholder="Enter raise amount"
                    min="0"
                  />
                </div>
              )}

              <button
                onClick={handleOpponentResponse}
                disabled={!opponentAction || (opponentAction === 'raise' && !opponentRaise)}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-bold py-4 rounded-xl transition-all disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <button
              onClick={handleReset}
              className="px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl"
            >
              Reset Hand
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Results Page
  if (showResults && result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-8 px-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="mb-8 flex flex-col items-center">
            <div className="text-center mb-6">
              <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 mb-2">
                {getCurrentStreet()} Analysis
              </h1>
              <p className="text-slate-400 text-base font-light">
                Position: {getPositionName(position)} • Facing ${facingBet} bet • Pot: ${potSize} • {activeOpponents.filter(o => o.active).length} active opponent{activeOpponents.filter(o => o.active).length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Action History */}
          {analysisHistory.length > 1 && (
            <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-6 border border-slate-700/50 mb-6 max-w-4xl mx-auto">
              <h3 className="text-lg font-bold text-slate-100 mb-4 text-center">Action History</h3>
              <div className="space-y-2">
                {analysisHistory.slice(-5).map((entry, idx) => (
                  <div key={entry.timestamp} className="text-sm text-slate-300 bg-slate-800/30 rounded-lg p-3">
                    {entry.action === 'analysis' ? (
                      <span className="text-cyan-400">📊 Analyzed - Win: {entry.result.winProbability}%</span>
                    ) : (
                      <span>{entry.action} → Pot: ${entry.potAfter}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          <div className="max-w-4xl mx-auto mb-6">
            <ResultsPanel result={result} heroCards={heroCards} strategicAdvice={strategicAdvice} />
          </div>

          {/* Your Decision */}
          <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-slate-700/50 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-100 mb-6 text-center">Your Decision</h2>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Your Action
                </label>
                <select
                  value={yourAction}
                  onChange={(e) => setYourAction(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
                >
                  <option value="">Choose action...</option>
                  <option value="fold">Fold</option>
                  <option value="call">Call ${facingBet}</option>
                  <option value="raise">Raise</option>
                </select>
              </div>

              {yourAction === 'raise' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">
                    Raise To ($)
                  </label>
                  <input
                    type="number"
                    value={yourRaise}
                    onChange={(e) => setYourRaise(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-orange-600/30 rounded-xl focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-all text-slate-100"
                    placeholder="Enter your raise"
                    min="0"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => handleYourAction(yourAction)}
                disabled={!yourAction || (yourAction === 'raise' && !yourRaise)}
                className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-bold rounded-xl transition-all disabled:cursor-not-allowed"
              >
                {yourAction === 'fold' ? 'Fold' : yourAction === 'call' ? 'Call' : 'Raise'}
              </button>
              <button
                onClick={handleReset}
                className="px-10 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl"
              >
                New Hand
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Input Page
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-8 px-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400">
            ChipStack
          </h1>
          <p className="text-slate-400 text-lg font-light tracking-wide mt-2">Full Betting Simulation</p>
          <p className="text-slate-500 text-sm mt-1">Analyze → Decide → Opponent Responds → Repeat</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 px-6 py-4 rounded-xl backdrop-blur-sm">
            <strong>Error: </strong>{error}
          </div>
        )}

        <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-slate-700/50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-cyan-500 rounded-full"></div>
            <h2 className="text-xl font-bold text-slate-100">Game State</h2>
            <span className="ml-auto text-sm font-semibold text-cyan-400 uppercase tracking-wider">
              {getCurrentStreet()}
            </span>
          </div>
          
          {/* Hero Cards */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">
              Your Hole Cards <span className="text-slate-500 font-normal normal-case">(optional)</span>
            </label>
            <div className="flex gap-3 mb-4 min-h-[100px] items-center">
              {heroCards.map(card => (
                <PlayingCard key={card} card={card} onClick={() => removeHeroCard(card)} />
              ))}
              {heroCards.length === 0 && (
                <div className="text-slate-500 text-sm flex items-center px-4 py-6 border-2 border-dashed border-slate-700 rounded-xl bg-slate-800/30">
                  <span>Leave empty for range analysis</span>
                </div>
              )}
            </div>
            <CardSelector 
              onSelect={addHeroCard} 
              excludedCards={[...heroCards, ...boardCards]}
              disabled={heroCards.length >= 2}
            />
          </div>

          {/* Board Cards */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">
              Community Cards
            </label>
            <div className="flex gap-3 mb-4 min-h-[100px] items-center">
              {boardCards.map(card => (
                <PlayingCard key={card} card={card} onClick={() => removeBoardCard(card)} />
              ))}
              {boardCards.length === 0 && (
                <div className="text-slate-500 text-sm flex items-center px-4 py-6 border-2 border-dashed border-slate-700 rounded-xl bg-slate-800/30">
                  <span>Add flop, turn, river</span>
                </div>
              )}
            </div>
            <CardSelector 
              onSelect={addBoardCard} 
              excludedCards={[...heroCards, ...boardCards]}
              disabled={boardCards.length >= 5}
            />
          </div>

          {/* Betting Info */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Current Pot ($)
              </label>
              <input
                type="number"
                value={potSize}
                onChange={(e) => setPotSize(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
                placeholder="50"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Facing Bet ($)
              </label>
              <input
                type="number"
                value={facingBet}
                onChange={(e) => setFacingBet(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
                placeholder="10"
                min="0"
              />
            </div>
          </div>

          {/* Opponents */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Number of Opponents
              </label>
              <select
                value={numOpponents}
                onChange={(e) => setNumOpponents(parseInt(e.target.value))}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                  <option key={n} value={n}>{n} opponent{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Your Position
              </label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-100"
              >
                <option value="BTN">Button (BTN)</option>
                <option value="CO">Cutoff (CO)</option>
                <option value="MP">Middle Position (MP)</option>
                <option value="UTG">Under the Gun (UTG)</option>
                <option value="BB">Big Blind (BB)</option>
                <option value="SB">Small Blind (SB)</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isSimulating || boardCards.length === 0}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-bold py-4 rounded-xl transition-all disabled:cursor-not-allowed"
          >
            {isSimulating ? 'Analyzing...' : `Analyze ${getCurrentStreet()}`}
          </button>
        </div>

        <div className="mt-10 text-center text-slate-500 text-sm">
          <p>ChipStack • Full Betting Simulation • For Training Only</p>
        </div>
      </div>
    </div>
  );
};

export default App;