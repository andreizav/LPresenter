import re
import logging
from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from database import get_db
from models import Project
from schemas import ProjectCreate, ProjectResponse
from services.runner import (
    launch_project_container,
    stop_project_container,
    delete_project_resources,
    is_container_running,
    clone_project_repo,
    sync_project_repo,
    resolve_project_database_name,
    get_project_dir,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/projects", tags=["projects"])

def extract_repo_name(github_url: str) -> str:
    cleaned = github_url.rstrip("/").removesuffix(".git")
    parts = cleaned.split("/")
    if len(parts) >= 1 and parts[-1]:
        return parts[-1]
    return "unnamed-project"

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(payload: ProjectCreate, db: AsyncSession = Depends(get_db)):
    # Check if project already exists
    stmt = select(Project).where(Project.github_url == payload.github_url)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project with this GitHub repository URL already exists"
        )

    # Determine project name
    project_name = payload.name.strip() if payload.name and payload.name.strip() else extract_repo_name(payload.github_url)
    explicit_db = payload.db_name.strip() if payload.db_name and payload.db_name.strip() else None

    new_project = Project(
        name=project_name,
        github_url=payload.github_url,
        db_name=explicit_db,
        status="stopped"
    )

    db.add(new_project)
    await db.commit()
    await db.refresh(new_project)

    # Immediately deploy/clone repo into Development/projects/<project_name>
    try:
        repo_dir = await clone_project_repo(new_project.github_url, str(new_project.id), new_project.name)
        if not new_project.db_name:
            resolved_db = await resolve_project_database_name(repo_dir, new_project.name)
            if resolved_db:
                new_project.db_name = resolved_db
                await db.commit()
                await db.refresh(new_project)
    except Exception as e:
        logger.warning(f"Initial clone for {new_project.name} had error: {e}")

    return new_project

@router.get("", response_model=List[ProjectResponse])
async def list_projects(db: AsyncSession = Depends(get_db)):
    stmt = select(Project).order_by(Project.created_at.desc())
    result = await db.execute(stmt)
    projects = result.scalars().all()

    # Reconcile container running state with DB records
    needs_commit = False
    for p in projects:
        running = await is_container_running(str(p.id), p.name)
        if p.status == "running" and not running:
            p.status = "stopped"
            p.port = None
            p.preview_url = None
            needs_commit = True
        elif p.status != "running" and running:
            p.status = "running"
            needs_commit = True

        # Lazy resolve db_name if not populated
        if not p.db_name:
            repo_dir = get_project_dir(str(p.id), p.name)
            if repo_dir.exists():
                try:
                    resolved = await resolve_project_database_name(repo_dir, p.name)
                    if resolved:
                        p.db_name = resolved
                        needs_commit = True
                except Exception:
                    pass

    if needs_commit:
        await db.commit()

    return projects

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Project).where(Project.id == project_id)
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Sync repo automatically on load
    try:
        await sync_project_repo(str(project.id), project.name)
    except Exception as e:
        logger.warning(f"Auto-sync failed for {project.name}: {e}")

    # Reconcile status & db_name
    needs_commit = False
    running = await is_container_running(str(project.id), project.name)
    if project.status == "running" and not running:
        project.status = "stopped"
        project.port = None
        project.preview_url = None
        needs_commit = True
    elif project.status != "running" and running:
        project.status = "running"
        needs_commit = True

    if not project.db_name:
        repo_dir = get_project_dir(str(project.id), project.name)
        if repo_dir.exists():
            try:
                resolved = await resolve_project_database_name(repo_dir, project.name)
                if resolved:
                    project.db_name = resolved
                    needs_commit = True
            except Exception:
                pass

    if needs_commit:
        await db.commit()

    return project

@router.post("/{project_id}/start", response_model=ProjectResponse)
async def start_project(project_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Project).where(Project.id == project_id)
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    running = await is_container_running(str(project.id), project.name)
    if project.status == "running" and running:
        return project

    try:
        port, preview_url, resolved_db = await launch_project_container(
            str(project.id), project.github_url, project.name, db_name=project.db_name
        )
        final_db = resolved_db or project.db_name
        stmt_update = (
            update(Project)
            .where(Project.id == project_id)
            .values(status="running", port=port, preview_url=preview_url, db_name=final_db)
        )
        await db.execute(stmt_update)
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to start project {project_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to start project: {str(e)}")

    # Re-fetch updated project
    result2 = await db.execute(select(Project).where(Project.id == project_id))
    return result2.scalar_one()

@router.post("/{project_id}/stop", response_model=ProjectResponse)
async def stop_project(project_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Project).where(Project.id == project_id)
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        await stop_project_container(str(project.id), project.name)
        stmt_update = (
            update(Project)
            .where(Project.id == project_id)
            .values(status="stopped", port=None, preview_url=None)
        )
        await db.execute(stmt_update)
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to stop project {project_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to stop project: {str(e)}")

    # Re-fetch updated project
    result2 = await db.execute(select(Project).where(Project.id == project_id))
    return result2.scalar_one()

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Project).where(Project.id == project_id)
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        await delete_project_resources(str(project.id), project_name=project.name)
    except Exception as e:
        logger.warning(f"Error cleaning up resources for {project_id}: {e}")

    await db.delete(project)
    await db.commit()

