import uuid
from sqlalchemy import Column, String, DateTime, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String(255), nullable=False)
    github_url = Column(String(512), unique=True, index=True, nullable=False)
    status = Column(String(50), nullable=False, default="stopped")
    port = Column(Integer, nullable=True)
    preview_url = Column(String(512), nullable=True)
    db_name = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
