from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class StarterActionRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str = Field(min_length=1, max_length=200)
    goal: str = Field(min_length=1, max_length=500)
    preferred_time: Optional[str] = Field(default=None, alias="preferredTime")
    category: Optional[str] = Field(default=None, max_length=120)


class StarterActionResult(BaseModel):
    starter_action: str = Field(min_length=1)
    duration_minutes: int = Field(default=2, ge=1, le=5)
    explanation: str = Field(min_length=1)
    next_step: str = Field(min_length=1)
    source: str = "TEMPLATE"


class WeeklyNudgeRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    stats: dict[str, Any] = Field(default_factory=dict)


class WeeklyNudgeResult(BaseModel):
    highlights: list[str]
    friction_points: list[str]
    next_week_actions: list[str]
    source: str = "FALLBACK"


class CoachChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class CoachChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[CoachChatMessage] = Field(default_factory=list, max_length=10)
    context: dict[str, Any] = Field(default_factory=dict)


class CoachChatResult(BaseModel):
    reply: str = Field(min_length=1, max_length=4000)
    source: Literal["AI", "FALLBACK"]
