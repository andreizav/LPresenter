from datetime import datetime
from uuid import UUID
from typing import Optional
from pydantic import BaseModel, ConfigDict, HttpUrl, field_validator

class ProjectCreate(BaseModel):
    github_url: str
    name: Optional[str] = None
    db_name: Optional[str] = None

    @field_validator("github_url")
    @classmethod
    def validate_github_url(cls, v: str) -> str:
        v = v.strip()
        if not v.startswith("https://github.com/") and not v.startswith("http://github.com/"):
            raise ValueError("URL must be a valid GitHub repository link (e.g. https://github.com/owner/repo)")
        return v

class ProjectResponse(BaseModel):
    id: UUID
    name: str
    github_url: str
    status: str
    port: Optional[int] = None
    preview_url: Optional[str] = None
    db_name: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
