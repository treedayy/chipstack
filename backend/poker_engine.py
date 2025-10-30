"""
ChipStack - Poker Hand Evaluator and Monte Carlo Simulator
Core engine for computing win probabilities and equity
"""

import random
from itertools import combinations
from collections import Counter
from typing import List, Optional, Dict, Tuple

class PokerEngine:
    """Core poker simulation and evaluation engine"""
    
    RANKS = '23456789TJQKA'
    SUITS = 'hdcs'  # hearts, diamonds, clubs, spades
    
    def __init__(self):
        pass
    
    def card_value(self, card: str) -> int:
        """Convert card to numeric value for comparison"""
        return self.RANKS.index(card[0])
    
    def create_deck(self, excluded_cards: Optional[List[str]] = None) -> List[str]:
        """Create a standard 52-card deck, excluding specified cards"""
        deck = [r + s for r in self.RANKS for s in self.SUITS]
        if excluded_cards:
            deck = [c for c in deck if c not in excluded_cards]
        return deck
    
    def evaluate_hand(self, cards: List[str]) -> Tuple[int, List[int]]:
        """
        Evaluate 5-7 cards and return (rank, tiebreakers)
        Rank: 8=Straight Flush, 7=Quads, 6=Full House, 5=Flush, 
              4=Straight, 3=Trips, 2=Two Pair, 1=Pair, 0=High Card
        """
        if len(cards) < 5:
            return (0, sorted([self.card_value(c) for c in cards], reverse=True))
        
        # For 6-7 cards, evaluate all 5-card combinations and take best
        if len(cards) > 5:
            best = (0, [])
            for combo in combinations(cards, 5):
                score = self.evaluate_hand(list(combo))
                if self._compare_hands(score, best) > 0:
                    best = score
            return best
        
        # Evaluate exactly 5 cards
        ranks = [self.card_value(c) for c in cards]
        suits = [c[1] for c in cards]
        rank_counts = Counter(ranks)
        sorted_ranks = sorted(ranks, reverse=True)
        
        is_flush = len(set(suits)) == 1
        is_straight = (max(ranks) - min(ranks) == 4 and len(rank_counts) == 5) or \
                      (sorted_ranks == [12, 3, 2, 1, 0])  # Ace-low straight
        
        # Adjust for ace-low straight
        if sorted_ranks == [12, 3, 2, 1, 0]:
            sorted_ranks = [3, 2, 1, 0, -1]  # Ace becomes low
        
        counts = sorted(rank_counts.values(), reverse=True)
        
        # Straight Flush
        if is_flush and is_straight:
            return (8, [max(ranks)])
        
        # Four of a Kind
        if counts == [4, 1]:
            quad = [r for r, c in rank_counts.items() if c == 4][0]
            kicker = [r for r, c in rank_counts.items() if c == 1][0]
            return (7, [quad, kicker])
        
        # Full House
        if counts == [3, 2]:
            trip = [r for r, c in rank_counts.items() if c == 3][0]
            pair = [r for r, c in rank_counts.items() if c == 2][0]
            return (6, [trip, pair])
        
        # Flush
        if is_flush:
            return (5, sorted_ranks)
        
        # Straight
        if is_straight:
            return (4, [max(ranks)])
        
        # Three of a Kind
        if counts == [3, 1, 1]:
            trip = [r for r, c in rank_counts.items() if c == 3][0]
            kickers = sorted([r for r, c in rank_counts.items() if c == 1], reverse=True)
            return (3, [trip] + kickers)
        
        # Two Pair
        if counts == [2, 2, 1]:
            pairs = sorted([r for r, c in rank_counts.items() if c == 2], reverse=True)
            kicker = [r for r, c in rank_counts.items() if c == 1][0]
            return (2, pairs + [kicker])
        
        # One Pair
        if counts == [2, 1, 1, 1]:
            pair = [r for r, c in rank_counts.items() if c == 2][0]
            kickers = sorted([r for r, c in rank_counts.items() if c == 1], reverse=True)
            return (1, [pair] + kickers)
        
        # High Card
        return (0, sorted_ranks)
    
    def _compare_hands(self, hand1: Tuple[int, List[int]], hand2: Tuple[int, List[int]]) -> int:
        """Compare two hands. Returns 1 if hand1 wins, -1 if hand2 wins, 0 if tie"""
        if hand1[0] != hand2[0]:
            return 1 if hand1[0] > hand2[0] else -1
        
        for i in range(min(len(hand1[1]), len(hand2[1]))):
            if hand1[1][i] != hand2[1][i]:
                return 1 if hand1[1][i] > hand2[1][i] else -1
        
        return 0
    
    def monte_carlo_simulation(
        self,
        hero_cards: Optional[List[str]],
        board_cards: List[str],
        num_opponents: int = 1,
        num_simulations: int = 10000
    ) -> Dict:
        """
        Run Monte Carlo simulation to estimate win probability
        
        Args:
            hero_cards: List of hero's hole cards or None for range
            board_cards: List of community cards (0-5 cards)
            num_opponents: Number of opponents
            num_simulations: Number of random simulations to run
        
        Returns:
            dict with wins, losses, ties, win_probability
        """
        wins = 0
        losses = 0
        ties = 0
        
        known_cards = board_cards.copy()
        if hero_cards:
            known_cards.extend(hero_cards)
        
        for _ in range(num_simulations):
            deck = self.create_deck(known_cards)
            random.shuffle(deck)
            
            # Deal remaining board cards
            board_complete = board_cards.copy()
            cards_needed = 5 - len(board_cards)
            board_complete.extend(deck[:cards_needed])
            deck = deck[cards_needed:]
            
            # Deal opponent hands
            opponent_hands = []
            for _ in range(num_opponents):
                opponent_hands.append(deck[:2])
                deck = deck[2:]
            
            # Evaluate hero hand (or random hand if hero_cards is None)
            if hero_cards:
                hero_hand = hero_cards + board_complete
            else:
                hero_hand = deck[:2] + board_complete
                deck = deck[2:]
            
            hero_score = self.evaluate_hand(hero_hand)
            
            # Evaluate opponent hands
            opponent_scores = [self.evaluate_hand(opp + board_complete) for opp in opponent_hands]
            
            # Determine winner
            best_opponent = max(opponent_scores, key=lambda x: (x[0], x[1]))
            comparison = self._compare_hands(hero_score, best_opponent)
            
            if comparison > 0:
                wins += 1
            elif comparison < 0:
                losses += 1
            else:
                ties += 1
        
        win_rate = (wins + ties * 0.5) / num_simulations
        
        return {
            'wins': wins,
            'losses': losses,
            'ties': ties,
            'total_simulations': num_simulations,
            'win_probability': round(win_rate * 100, 2)
        }
    
    def calculate_pot_odds(self, pot_size: float, bet_to_call: float) -> float:
        """Calculate pot odds percentage"""
        total_pot = pot_size + bet_to_call
        pot_odds = (bet_to_call / total_pot) * 100
        return round(pot_odds, 2)
    
    def calculate_ev(self, win_prob: float, pot_size: float, bet_to_call: float) -> Dict:
        """Calculate Expected Value of calling"""
        ev_call = (win_prob / 100) * (pot_size + bet_to_call) - bet_to_call
        ev_fold = 0
        
        return {
            'ev_call': round(ev_call, 2),
            'ev_fold': ev_fold,
            'recommendation': 'CALL' if ev_call > ev_fold else 'FOLD',
            'explanation': self._generate_explanation(win_prob, pot_size, bet_to_call, ev_call)
        }
    
    def _generate_explanation(self, win_prob: float, pot_size: float, bet_to_call: float, ev_call: float) -> str:
        """Generate natural language explanation"""
        pot_odds = self.calculate_pot_odds(pot_size, bet_to_call)
        
        if ev_call > 0:
            return f"Your equity ({win_prob}%) exceeds the pot odds required ({pot_odds}%). This is a profitable call with positive expected value of ${ev_call:.2f}."
        else:
            return f"Your equity ({win_prob}%) is below the pot odds required ({pot_odds}%). Folding saves ${abs(ev_call):.2f} in the long run."


# Example usage and testing
if __name__ == "__main__":
    print("=== ChipStack Engine Test ===\n")
    
    engine = PokerEngine()
    
    # Test 1: Known hero cards
    print("Test 1: Hero has As Kh")
    hero = ['As', 'Kh']
    board = ['Ks', 'Jd', '7c']
    result = engine.monte_carlo_simulation(hero, board, num_opponents=1, num_simulations=5000)
    print(f"Board: {' '.join(board)}")
    print(f"Hero: {' '.join(hero)}")
    print(f"Win Probability: {result['win_probability']}%")
    print(f"Wins: {result['wins']}, Losses: {result['losses']}, Ties: {result['ties']}\n")
    
    # Test 2: EV calculation
    pot_size = 50
    bet_to_call = 10
    pot_odds = engine.calculate_pot_odds(pot_size, bet_to_call)
    ev = engine.calculate_ev(result['win_probability'], pot_size, bet_to_call)
    print(f"Pot: ${pot_size}, Bet to call: ${bet_to_call}")
    print(f"Pot Odds: {pot_odds}%")
    print(f"EV(Call): ${ev['ev_call']}, EV(Fold): ${ev['ev_fold']}")
    print(f"Recommendation: {ev['recommendation']}")
    print(f"Explanation: {ev['explanation']}\n")
    
    # Test 3: Unknown hero cards (range analysis)
    print("Test 2: Unknown hero cards (random range)")
    result2 = engine.monte_carlo_simulation(None, board, num_opponents=1, num_simulations=5000)
    print(f"Board: {' '.join(board)}")
    print(f"Hero: Random hand from remaining deck")
    print(f"Average Win Probability: {result2['win_probability']}%")