"""Zapisane wybory: POST, GET i DELETE pod /api/choices.
Lista i podgląd (GET) oddają wybór razem z profilem i liczbami na aktualnych założeniach rynkowych, żeby ekran „Moje plany” nie liczył niczego po stronie przeglądarki.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Response

from .. import repository
from ..config import Settings, get_settings
from ..db.models import Choice, Profile
from ..deps import CurrentUser, Db
from ..schemas import MarketAssumptions, SaveChoiceRequest, SavedChoice, SavedPlan, SavedPlansResponse
from ..selection import validate_selection
from ..services.dates import iso_z
from ..services.responses import saved_plan_response

router = APIRouter(tags=["wybory"])

SettingsDep = Annotated[Settings, Depends(get_settings)]


def _plan_of(choice: Choice, profile: Profile, assumptions: MarketAssumptions) -> SavedPlan:
    return saved_plan_response(
        choice_id=choice.id,
        profile_id=choice.profile_id,
        saved_at=choice.saved_at,
        goal=profile.answers.get("goal", ""),
        level=choice.level,
        proposal_id=choice.proposal_id,
        weights=choice.weights,
        stored_plan=profile.plan,
        assumptions=assumptions,
    )


@router.post("/choices", response_model=SavedChoice, status_code=201)
def save_choice(body: SaveChoiceRequest, user: CurrentUser, db: Db) -> SavedChoice:
    stored = repository.get_profile_of(db, body.profile_id, user)
    proposal = validate_selection(
        stored_level=stored.level, level=body.level, proposal_id=body.proposal_id, weights=body.weights
    )
    row = Choice(
        user_id=user.id,
        profile_id=stored.id,
        level=body.level,
        proposal_id=proposal.id,
        weights=list(body.weights),
    )
    db.add(row)
    db.commit()
    return SavedChoice(
        id=row.id,
        profile_id=row.profile_id,
        level=row.level,
        proposal_id=row.proposal_id,
        weights=row.weights,
        saved_at=iso_z(row.saved_at),
    )


@router.get("/choices", response_model=SavedPlansResponse)
def list_choices(user: CurrentUser, db: Db, settings: SettingsDep) -> SavedPlansResponse:
    rows = repository.list_choices_of(db, user)
    if not rows:
        return SavedPlansResponse(plans=[])
    assumptions = repository.get_assumptions(db, settings)
    return SavedPlansResponse(plans=[_plan_of(choice, profile, assumptions) for choice, profile in rows])


@router.get("/choices/{choice_id}", response_model=SavedPlan)
def get_choice(choice_id: str, user: CurrentUser, db: Db, settings: SettingsDep) -> SavedPlan:
    choice = repository.get_choice_of(db, choice_id, user)
    profile = repository.get_profile_of(db, choice.profile_id, user)
    return _plan_of(choice, profile, repository.get_assumptions(db, settings))


@router.delete("/choices/{choice_id}", status_code=204, response_class=Response)
def delete_choice(choice_id: str, user: CurrentUser, db: Db) -> Response:
    # cudzy wybór wygląda tak samo jak nieistniejący
    db.delete(repository.get_choice_of(db, choice_id, user))
    db.commit()
    return Response(status_code=204)
