"""Składanie odpowiedzi API z wyników silnika, bez HTTP i bez bazy.
Routery robią tylko to, co wymaga bazy lub sieci (kto pyta, wczytanie profilu i założeń), a „weź dane, policz, ułóż odpowiedź” jest tutaj,
dzięki czemu ten fragment sprawdzają zwykłe testy (tests/test_responses.py).
"""

from collections.abc import Sequence
from datetime import datetime

from ..errors import ApiError
from ..schemas import (
    MarketAssumptions,
    Plan,
    ProfileLimits,
    ProfileResponse,
    ProfileScoring,
    ProposalsResponse,
    RiskAssessmentRequest,
    RiskAssessmentResponse,
    SavedPlan,
)
from ..selection import validate_selection
from .assessment import AssessmentInput, assess_portfolio
from .dates import add_days, iso_z
from .engine import check_limits, group_totals, portfolio_metrics
from .profiles import profile_by_level
from .proposals import find_proposal, proposal_views
from .risk_model import RiskModel

# tyle dni propozycje są uznawane za aktualne (pole validUntil)
VALID_DAYS = 7


def profile_response(
    scoring: ProfileScoring, plan: Plan, *, profile_id: str, created_at: datetime
) -> ProfileResponse:
    """Odpowiedź na wysłanie formularza: wynik punktacji, nazwa i granice profilu, plan z przedziałów"""
    profile = profile_by_level(scoring.level)
    return ProfileResponse(
        **scoring.model_dump(),
        profile_id=profile_id,
        name=profile.name,
        limits=ProfileLimits(
            volatility=profile.volatility,
            max_drawdown=profile.max_drawdown,
            max_equity=profile.max_equity,
            max_position=profile.max_position,
        ),
        plan=plan,
        created_at=iso_z(created_at),
    )


def proposals_response(
    *, profile_id: str, stored_level: int, stored_plan: dict, level: int, assumptions: MarketAssumptions
) -> ProposalsResponse:
    """Trzy propozycje dla poziomu `level`, poziom można przesunąć najwyżej o jeden względem wyniku formularza"""
    if abs(level - stored_level) > 1:
        raise ApiError(422, "validation_error", "Niepoprawny poziom profilu.", ["level"])
    plan = Plan.model_validate(stored_plan)
    return ProposalsResponse(
        profile_id=profile_id,
        level=level,
        plan=plan,
        as_of=assumptions.as_of,
        valid_until=add_days(assumptions.as_of, VALID_DAYS),
        proposals=proposal_views(level, plan, assumptions),
    )


def risk_assessment_response(
    *,
    stored_level: int,
    stored_plan: dict,
    body: RiskAssessmentRequest,
    assumptions: MarketAssumptions,
    model: RiskModel,
) -> RiskAssessmentResponse:
    """Ocena ryzyka wyboru użytkownika (propozycja i jego korekty suwakami), błędny wybór daje ApiError 422"""
    proposal = validate_selection(
        stored_level=stored_level, level=body.level, proposal_id=body.proposal_id, weights=body.weights
    )
    plan = Plan.model_validate(stored_plan)
    assessment = assess_portfolio(
        AssessmentInput(
            weights=body.weights,
            base_weights=proposal.weights,
            base_name=proposal.name,
            plan=plan,
            profile=profile_by_level(body.level),
        ),
        assumptions,
        model,
    )
    return RiskAssessmentResponse(
        profile_id=body.profile_id,
        proposal_id=proposal.id,
        base_name=proposal.name,
        weights=body.weights,
        plan=plan,
        as_of=assumptions.as_of,
        valid_until=add_days(assumptions.as_of, VALID_DAYS),
        assessment=assessment,
    )


def saved_plan_response(
    *,
    choice_id: str,
    profile_id: str,
    saved_at: datetime,
    goal: str,
    level: int,
    proposal_id: str,
    weights: Sequence[float],
    stored_plan: dict,
    assumptions: MarketAssumptions,
) -> SavedPlan:
    """Zapisany wybór z liczbami policzonymi tak samo jak karty propozycji, ale dla udziałów użytkownika"""
    plan = Plan.model_validate(stored_plan)
    profile = profile_by_level(level)
    shares = [float(w) for w in weights]
    metrics = portfolio_metrics(shares, plan, assumptions)
    proposal = find_proposal(proposal_id)
    return SavedPlan(
        id=choice_id,
        profile_id=profile_id,
        saved_at=iso_z(saved_at),
        goal=goal,
        level=level,
        profile_name=profile.name,
        plan=plan,
        proposal_id=proposal_id,
        proposal_name=proposal.name if proposal else proposal_id,
        weights=shares,
        group_totals=group_totals(shares),
        customized=proposal is not None and shares != [float(w) for w in proposal.weights],
        sri=metrics.sri,
        sri_word=metrics.sri_word,
        median_pln=metrics.median,
        p10_pln=metrics.p10,
        p90_pln=metrics.p90,
        worst_year=metrics.worst_year,
        goal_probability=metrics.goal_probability,
        annual_cost=metrics.annual_cost,
        within_limits=check_limits(metrics, profile).ok,
        as_of=assumptions.as_of,
    )
