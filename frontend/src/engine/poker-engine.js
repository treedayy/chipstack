/**
 * ChipStack Poker Engine - Client-Side Version
 * Monte Carlo simulation and hand evaluation in JavaScript
 */

export class SimulationEngine {
    constructor() {
      this.ranks = '23456789TJQKA';
      this.suits = 'hdcs';
    }
  
    cardValue(card) {
      return this.ranks.indexOf(card[0]);
    }
  
    createDeck(excludedCards = []) {
      const deck = [];
      for (let r of this.ranks) {
        for (let s of this.suits) {
          const card = r + s;
          if (!excludedCards.includes(card)) {
            deck.push(card);
          }
        }
      }
      return deck;
    }
  
    shuffle(array) {
      const arr = [...array];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
  
    evaluateHand(cards) {
      if (cards.length < 5) {
        return [0, cards.map(c => this.cardValue(c)).sort((a, b) => b - a)];
      }
  
      if (cards.length > 5) {
        let best = [0, []];
        const combos = this.getCombinations(cards, 5);
        for (let combo of combos) {
          const score = this.evaluateHand(combo);
          if (this.compareHands(score, best) > 0) {
            best = score;
          }
        }
        return best;
      }
  
      const ranks = cards.map(c => this.cardValue(c));
      const suits = cards.map(c => c[1]);
      const rankCounts = {};
      ranks.forEach(r => rankCounts[r] = (rankCounts[r] || 0) + 1);
      const sortedRanks = [...ranks].sort((a, b) => b - a);
      
      const isFlush = new Set(suits).size === 1;
      const isStraight = (Math.max(...ranks) - Math.min(...ranks) === 4 && Object.keys(rankCounts).length === 5) ||
                         (sortedRanks[0] === 12 && sortedRanks[1] === 3 && sortedRanks[2] === 2 && sortedRanks[3] === 1 && sortedRanks[4] === 0);
      
      const counts = Object.values(rankCounts).sort((a, b) => b - a);
      
      if (isFlush && isStraight) return [8, [Math.max(...ranks)]];
      
      if (counts[0] === 4) {
        const quad = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 4));
        const kicker = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 1));
        return [7, [quad, kicker]];
      }
      
      if (counts[0] === 3 && counts[1] === 2) {
        const trip = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 3));
        const pair = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 2));
        return [6, [trip, pair]];
      }
      
      if (isFlush) return [5, sortedRanks];
      
      if (isStraight) return [4, [Math.max(...ranks)]];
      
      if (counts[0] === 3) {
        const trip = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 3));
        const kickers = Object.keys(rankCounts).filter(r => rankCounts[r] === 1).map(r => parseInt(r)).sort((a, b) => b - a);
        return [3, [trip, ...kickers]];
      }
      
      if (counts[0] === 2 && counts[1] === 2) {
        const pairs = Object.keys(rankCounts).filter(r => rankCounts[r] === 2).map(r => parseInt(r)).sort((a, b) => b - a);
        const kicker = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 1));
        return [2, [...pairs, kicker]];
      }
      
      if (counts[0] === 2) {
        const pair = parseInt(Object.keys(rankCounts).find(r => rankCounts[r] === 2));
        const kickers = Object.keys(rankCounts).filter(r => rankCounts[r] === 1).map(r => parseInt(r)).sort((a, b) => b - a);
        return [1, [pair, ...kickers]];
      }
      
      return [0, sortedRanks];
    }
  
    getCombinations(arr, size) {
      const result = [];
      const combine = (start, combo) => {
        if (combo.length === size) {
          result.push([...combo]);
          return;
        }
        for (let i = start; i < arr.length; i++) {
          combo.push(arr[i]);
          combine(i + 1, combo);
          combo.pop();
        }
      };
      combine(0, []);
      return result;
    }
  
    compareHands(hand1, hand2) {
      if (hand1[0] !== hand2[0]) return hand1[0] - hand2[0];
      for (let i = 0; i < Math.min(hand1[1].length, hand2[1].length); i++) {
        if (hand1[1][i] !== hand2[1][i]) return hand1[1][i] - hand2[1][i];
      }
      return 0;
    }
  
    simulate(heroCards, boardCards, numOpponents, numSimulations) {
      let wins = 0, losses = 0, ties = 0;
      
      const knownCards = [...boardCards];
      if (heroCards) knownCards.push(...heroCards);
      
      for (let sim = 0; sim < numSimulations; sim++) {
        let deck = this.shuffle(this.createDeck(knownCards));
        
        const board = [...boardCards];
        const cardsNeeded = 5 - boardCards.length;
        board.push(...deck.splice(0, cardsNeeded));
        
        const opponentHands = [];
        for (let i = 0; i < numOpponents; i++) {
          opponentHands.push(deck.splice(0, 2));
        }
        
        let heroHand;
        if (heroCards) {
          heroHand = [...heroCards, ...board];
        } else {
          heroHand = [...deck.splice(0, 2), ...board];
        }
        
        const heroScore = this.evaluateHand(heroHand);
        const opponentScores = opponentHands.map(opp => this.evaluateHand([...opp, ...board]));
        
        let bestOpponent = opponentScores[0];
        for (let score of opponentScores) {
          if (this.compareHands(score, bestOpponent) > 0) {
            bestOpponent = score;
          }
        }
        
        const comparison = this.compareHands(heroScore, bestOpponent);
        if (comparison > 0) wins++;
        else if (comparison < 0) losses++;
        else ties++;
      }
      
      const winRate = (wins + ties * 0.5) / numSimulations;
      
      return {
        wins,
        losses,
        ties,
        totalSimulations: numSimulations,
        winProbability: Math.round(winRate * 100 * 100) / 100
      };
    }
  
    calculatePotOdds(potSize, betToCall) {
      const totalPot = potSize + betToCall;
      return Math.round((betToCall / totalPot) * 100 * 100) / 100;
    }
  
    calculateEV(winProb, potSize, betToCall) {
      const evCall = (winProb / 100) * (potSize + betToCall) - betToCall;
      const evFold = 0;
      return {
        evCall: Math.round(evCall * 100) / 100,
        evFold,
        recommendation: evCall > evFold ? 'CALL' : 'FOLD'
      };
    }
  
    getOptimalAction(winProb, potSize, facingBet, position, numOpponents, street) {
      const potOdds = facingBet > 0 ? this.calculatePotOdds(potSize, facingBet) : 0;
      const equity = winProb;
      
      if (!facingBet || facingBet === 0) {
        return this.shouldBet(equity, potSize, position, numOpponents, street);
      }
      
      return this.shouldCallOrRaise(equity, potOdds, potSize, facingBet, position, numOpponents, street);
    }
  
    shouldBet(equity, potSize, position, numOpponents, street) {
      const advice = {
        action: '',
        reasoning: '',
        betSize: 0,
        confidence: ''
      };
  
      if (equity >= 65) {
        const betSize = potSize * 0.66;
        advice.action = 'BET';
        advice.betSize = Math.round(betSize);
        advice.reasoning = `Strong equity (${equity}%). Bet for value to build the pot and get paid by worse hands.`;
        advice.confidence = 'HIGH';
        return advice;
      }
  
      if (equity >= 55 && equity < 65) {
        const betSize = potSize * 0.5;
        advice.action = 'BET';
        advice.betSize = Math.round(betSize);
        advice.reasoning = `Good equity (${equity}%). Bet for value/protection. A smaller bet gets calls from worse hands.`;
        advice.confidence = 'MEDIUM';
        return advice;
      }
  
      if (equity >= 45 && equity < 55) {
        advice.action = 'CHECK';
        advice.reasoning = `Marginal equity (${equity}%). Checking allows you to see the next card for free and keeps the pot small with a medium-strength hand.`;
        advice.confidence = 'MEDIUM';
        return advice;
      }
  
      if (equity < 45) {
        const bluffScore = (position === 'BTN' || position === 'CO' ? 20 : 0) +
                          (street === 'River' ? 15 : 0) +
                          (numOpponents === 1 ? 15 : -10);
        
        if (bluffScore > 25) {
          const betSize = potSize * 0.75;
          advice.action = 'BET (Bluff)';
          advice.betSize = Math.round(betSize);
          advice.reasoning = `Low equity (${equity}%) but good bluffing spot. You're in position with few opponents. A bluff here can win the pot.`;
          advice.confidence = 'LOW';
          return advice;
        } else {
          advice.action = 'CHECK';
          advice.reasoning = `Weak equity (${equity}%). Not a good bluffing spot - check and give up or see a free card.`;
          advice.confidence = 'HIGH';
          return advice;
        }
      }
  
      advice.action = 'CHECK';
      advice.reasoning = 'Default to checking in this spot.';
      advice.confidence = 'MEDIUM';
      return advice;
    }
  
    shouldCallOrRaise(equity, potOdds, potSize, facingBet, position, numOpponents, street) {
      const advice = {
        action: '',
        reasoning: '',
        raiseSize: 0,
        confidence: ''
      };
  
      const evCall = (equity / 100) * (potSize + facingBet) - facingBet;
  
      if (equity >= 70) {
        const raiseSize = facingBet * 3;
        advice.action = 'RAISE';
        advice.raiseSize = Math.round(raiseSize);
        advice.reasoning = `Excellent equity (${equity}%). Raise to build a huge pot with your strong hand. You're a heavy favorite.`;
        advice.confidence = 'VERY HIGH';
        return advice;
      }
  
      if (equity >= 60 && equity < 70) {
        if (equity > potOdds * 2 || numOpponents > 2) {
          const raiseSize = facingBet * 2.5;
          advice.action = 'RAISE';
          advice.raiseSize = Math.round(raiseSize);
          advice.reasoning = `Strong equity (${equity}%) vs required ${potOdds.toFixed(1)}%. Raise to ${numOpponents > 2 ? 'isolate and reduce the field' : 'build the pot for value'}.`;
          advice.confidence = 'HIGH';
          return advice;
        } else {
          advice.action = 'CALL';
          advice.reasoning = `Strong equity (${equity}%) vs required ${potOdds.toFixed(1)}%. Calling is profitable. Could raise for value too.`;
          advice.confidence = 'HIGH';
          return advice;
        }
      }
  
      if (equity >= potOdds + 5) {
        advice.action = 'CALL';
        advice.reasoning = `Your equity (${equity}%) beats required pot odds (${potOdds.toFixed(1)}%). This is a profitable call with EV of +$${evCall.toFixed(2)}.`;
        advice.confidence = 'HIGH';
        return advice;
      }
  
      if (equity >= potOdds - 5 && equity < potOdds + 5) {
        advice.action = 'CALL (Marginal)';
        advice.reasoning = `Equity (${equity}%) is close to pot odds (${potOdds.toFixed(1)}%). Marginal spot - could call or fold. Position and reads matter here.`;
        advice.confidence = 'LOW';
        return advice;
      }
  
      if (equity < potOdds - 5) {
        const bluffRaiseScore = (position === 'BTN' ? 15 : 0) + (street === 'River' ? 10 : 0);
        
        if (bluffRaiseScore > 20 && equity > 30) {
          const raiseSize = facingBet * 3;
          advice.action = 'RAISE (Bluff/Semi-bluff)';
          advice.raiseSize = Math.round(raiseSize);
          advice.reasoning = `Equity (${equity}%) below pot odds (${potOdds.toFixed(1)}%) but good bluff-raise spot in position. Can win the pot immediately.`;
          advice.confidence = 'LOW';
          return advice;
        } else {
          advice.action = 'FOLD';
          advice.reasoning = `Equity (${equity}%) below required pot odds (${potOdds.toFixed(1)}%). Folding saves $${Math.abs(evCall).toFixed(2)} in the long run.`;
          advice.confidence = 'HIGH';
          return advice;
        }
      }
  
      advice.action = 'FOLD';
      advice.reasoning = 'Default to folding when equity is insufficient.';
      advice.confidence = 'MEDIUM';
      return advice;
    }
  }