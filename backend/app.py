"""
ChipStack FastAPI Backend
RESTful API for poker analysis and simulation
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
from poker_engine import PokerEngine

app = FastAPI(
    title="ChipStack API",
    description="Real-time poker coaching and analysis API",
    version="1.0.0"
)

# CORS middleware for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize poker engine
engine = PokerEngine()

# Request/Response Models
class AnalysisRequest(BaseModel):
    hero_cards: Optional[List[str]] = Field(
        None, 
        description="Hero's hole cards (e.g., ['As', 'Kh']). Leave empty for range analysis",
        example=["As", "Kh"]
    )
    board_cards: List[str] = Field(
        ..., 
        description="Community cards (0-5 cards)",
        example=["Ks", "Jd", "7c"]
    )
    num_opponents: int = Field(
        1, 
        ge=1, 
        le=9, 
        description="Number of opponents (1-9)"
    )
    num_simulations: int = Field(
        10000, 
        ge=1000, 
        le=100000, 
        description="Number of Monte Carlo simulations"
    )
    pot_size: Optional[float] = Field(
        None, 
        ge=0, 
        description="Current pot size"
    )
    bet_to_call: Optional[float] = Field(
        None, 
        ge=0, 
        description="Amount needed to call"
    )

class AnalysisResponse(BaseModel):
    wins: int
    losses: int
    ties: int
    total_simulations: int
    win_probability: float
    pot_odds: Optional[float] = None
    ev_call: Optional[float] = None
    ev_fold: Optional[float] = None
    recommendation: Optional[str] = None
    explanation: Optional[str] = None

class HealthResponse(BaseModel):
    status: str
    version: str

# API Endpoints
@app.get("/", response_model=HealthResponse)
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "version": "1.0.0"
    }

@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_hand(request: AnalysisRequest):
    """
    Analyze a poker hand and return win probability and recommendations
    
    - **hero_cards**: Optional list of 2 cards (e.g., ["As", "Kh"])
    - **board_cards**: List of 0-5 community cards
    - **num_opponents**: Number of opponents (1-9)
    - **num_simulations**: Number of simulations to run (1000-100000)
    - **pot_size**: Optional pot size for EV calculation
    - **bet_to_call**: Optional bet amount for EV calculation
    """
    try:
        # Validate card format
        all_cards = (request.hero_cards or []) + request.board_cards
        for card in all_cards:
            if len(card) != 2 or card[0] not in engine.RANKS or card[1] not in engine.SUITS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid card format: {card}. Use format like 'As', 'Kh', etc."
                )
        
        # Check for duplicate cards
        if len(all_cards) != len(set(all_cards)):
            raise HTTPException(
                status_code=400,
                detail="Duplicate cards detected"
            )
        
        # Validate hero cards count
        if request.hero_cards and len(request.hero_cards) != 2:
            raise HTTPException(
                status_code=400,
                detail="Hero must have exactly 2 cards or None"
            )
        
        # Validate board cards count
        if len(request.board_cards) > 5:
            raise HTTPException(
                status_code=400,
                detail="Board cannot have more than 5 cards"
            )
        
        # Run simulation
        result = engine.monte_carlo_simulation(
            hero_cards=request.hero_cards,
            board_cards=request.board_cards,
            num_opponents=request.num_opponents,
            num_simulations=request.num_simulations
        )
        
        # Calculate EV if pot info provided
        if request.pot_size is not None and request.bet_to_call is not None:
            pot_odds = engine.calculate_pot_odds(request.pot_size, request.bet_to_call)
            ev = engine.calculate_ev(
                result['win_probability'],
                request.pot_size,
                request.bet_to_call
            )
            
            result['pot_odds'] = pot_odds
            result['ev_call'] = ev['ev_call']
            result['ev_fold'] = ev['ev_fold']
            result['recommendation'] = ev['recommendation']
            result['explanation'] = ev['explanation']
        
        return result
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/pot-odds")
async def calculate_pot_odds(pot_size: float, bet_to_call: float):
    """Calculate pot odds percentage"""
    try:
        if pot_size < 0 or bet_to_call < 0:
            raise HTTPException(status_code=400, detail="Pot size and bet must be non-negative")
        
        pot_odds = engine.calculate_pot_odds(pot_size, bet_to_call)
        return {
            "pot_size": pot_size,
            "bet_to_call": bet_to_call,
            "pot_odds": pot_odds
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/deck")
async def get_deck():
    """Get a list of all cards in a standard deck"""
    return {
        "deck": engine.create_deck(),
        "total_cards": 52,
        "ranks": list(engine.RANKS),
        "suits": list(engine.SUITS)
    }

# Run with: uvicorn app:app --reload
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)