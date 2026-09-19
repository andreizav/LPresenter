import os
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base

DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql+asyncpg://postgres:postgrespassword@localhost:5432/lpresenter_db"
)

engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    future=True
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

async def ensure_database_exists():
    try:
        import re
        import asyncpg
        from urllib.parse import urlparse
        clean_url = DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
        parsed = urlparse(clean_url)
        db_name = parsed.path.lstrip("/")
        if not db_name:
            return
        safe_db_name = re.sub(r'[^a-zA-Z0-9_]', '_', db_name)
        host = parsed.hostname or "localhost"
        port = parsed.port or 5432
        user = parsed.username or "postgres"
        password = parsed.password or "postgrespassword"

        conn = await asyncpg.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            database="postgres"
        )
        try:
            exists = await conn.fetchval("SELECT 1 FROM pg_database WHERE datname = $1", safe_db_name)
            if not exists:
                await conn.execute(f'CREATE DATABASE "{safe_db_name}";')
        finally:
            await conn.close()
    except Exception:
        pass

async def init_db():
    await ensure_database_exists()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        from sqlalchemy import text
        await conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS port INTEGER;"))
        await conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS preview_url VARCHAR(512);"))
        await conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS db_name VARCHAR(255);"))

    # Seed default users if they don't exist
    try:
        from models import User
        from routers.auth import hash_password
        from sqlalchemy import select

        async with AsyncSessionLocal() as session:
            stmt = select(User).where(User.email.in_(["admin@lpresenter.io", "demo@lpresenter.io"]))
            res = await session.execute(stmt)
            existing_emails = {u.email for u in res.scalars().all()}

            if "admin@lpresenter.io" not in existing_emails:
                admin_user = User(
                    email="admin@lpresenter.io",
                    display_name="LPresenter Admin",
                    hashed_password=hash_password("admin123"),
                    role="admin",
                    avatar_url="assets/images/face-7.jpg"
                )
                session.add(admin_user)

            if "demo@lpresenter.io" not in existing_emails:
                demo_user = User(
                    email="demo@lpresenter.io",
                    display_name="Demo User",
                    hashed_password=hash_password("demo123"),
                    role="user",
                    avatar_url="assets/images/face-7.jpg"
                )
                session.add(demo_user)

            await session.commit()
    except Exception as e:
        import logging
        logging.getLogger("uvicorn.error").warning(f"Error seeding default users: {e}")

