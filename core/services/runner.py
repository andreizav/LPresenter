import os
import re
import json
import shutil
import socket
import asyncio
import logging
import subprocess
from pathlib import Path
from typing import Optional, Tuple, Dict, Any, List

logger = logging.getLogger(__name__)

# Primary projects deployment directory (Development/projects)
PROJECTS_DIR = Path(
    os.getenv("PROJECTS_DIR", str(Path(__file__).resolve().parent.parent.parent.parent))
)
PROJECTS_DIR.mkdir(parents=True, exist_ok=True)

def sanitize_project_name(name: str) -> str:
    cleaned = re.sub(r'[^a-zA-Z0-9_.-]', '_', name.strip())
    return cleaned if cleaned else "unnamed-project"

def get_project_dir(project_id: str, project_name: Optional[str] = None) -> Path:
    """
    Returns the target deployment directory for a project in Development/projects/.
    Prioritizes project_name folder (e.g. Development/projects/ApartEl).
    """
    if project_name:
        return PROJECTS_DIR / sanitize_project_name(project_name)
    return PROJECTS_DIR / project_id

async def clone_project_repo(github_url: str, project_id: str, project_name: str) -> Path:
    repo_dir = get_project_dir(project_id, project_name)
    if not repo_dir.exists():
        logger.info(f"Cloning {github_url} into {repo_dir}...")
        env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
        proc = await asyncio.create_subprocess_exec(
            "git", "clone", "--depth", "1", github_url, str(repo_dir),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env=env
        )
        stdout, stderr = await proc.communicate()
        if proc.returncode != 0:
            if repo_dir.exists():
                shutil.rmtree(repo_dir, ignore_errors=True)
            raise RuntimeError(f"git clone failed: {stderr.decode().strip()}")
        logger.info(f"Successfully cloned {github_url} into {repo_dir}")
    return repo_dir

async def sync_project_repo(project_id: str, project_name: str) -> bool:
    """
    Checks for remote changes and updates the local repo if needed.
    Returns True if updated, False if no changes were found.
    """
    repo_dir = get_project_dir(project_id, project_name)
    if not repo_dir.exists():
        raise RuntimeError("Project directory does not exist")
        
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    
    # Get current branch
    proc = await asyncio.create_subprocess_exec(
        "git", "branch", "--show-current",
        cwd=str(repo_dir),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env
    )
    stdout, _ = await proc.communicate()
    branch = stdout.decode().strip()
    if not branch:
        raise RuntimeError("Could not determine current branch")

    # Fetch remote
    proc = await asyncio.create_subprocess_exec(
        "git", "fetch",
        cwd=str(repo_dir),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env
    )
    await proc.communicate()
    
    # Get local hash
    proc = await asyncio.create_subprocess_exec(
        "git", "rev-parse", "HEAD",
        cwd=str(repo_dir),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env
    )
    stdout, _ = await proc.communicate()
    local_hash = stdout.decode().strip()
    
    # Get remote hash
    proc = await asyncio.create_subprocess_exec(
        "git", "rev-parse", f"origin/{branch}",
        cwd=str(repo_dir),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env
    )
    stdout, _ = await proc.communicate()
    remote_hash = stdout.decode().strip()
    
    if local_hash == remote_hash:
        logger.info(f"Project {project_name} is already up to date.")
        return False
        
    logger.info(f"Project {project_name} has remote changes. Updating...")
    # Reset hard to remote to pull changes
    proc = await asyncio.create_subprocess_exec(
        "git", "reset", "--hard", f"origin/{branch}",
        cwd=str(repo_dir),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=env
    )
    stdout, stderr = await proc.communicate()
    if proc.returncode != 0:
        raise RuntimeError(f"Failed to update repository: {stderr.decode().strip()}")
        
    logger.info(f"Project {project_name} updated successfully.")
    return True


# Shared nginx SPA configuration directory
NGINX_CONF_DIR = Path(__file__).parent.parent / "data" / "nginx_conf"
NGINX_CONF_DIR.mkdir(parents=True, exist_ok=True)

SPA_NGINX_CONF = """server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html index.htm;

    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires 0;
    }
    error_page 405 =200 $uri;

    # Enable gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
"""
(NGINX_CONF_DIR / "spa.conf").write_text(SPA_NGINX_CONF, encoding="utf-8")

# Local Infrastructure & Database Configuration
LOCAL_PG_HOST = os.getenv("LOCAL_PG_HOST", "localhost")
LOCAL_PG_PORT = int(os.getenv("LOCAL_PG_PORT", "5432"))
LOCAL_PG_USER = os.getenv("LOCAL_PG_USER", "postgres")
LOCAL_PG_PASSWORD = os.getenv("LOCAL_PG_PASSWORD", "postgrespassword")

CONTAINER_PG_HOST = os.getenv("CONTAINER_PG_HOST", "host.docker.internal")
CONTAINER_REDIS_URL = os.getenv("CONTAINER_REDIS_URL", "redis://host.docker.internal:6379")
CONTAINER_QDRANT_URL = os.getenv("CONTAINER_QDRANT_URL", "http://host.docker.internal:6333")


async def ensure_postgres_database(db_name: str) -> None:
    """
    Ensures that a database with the given name exists on the local PostgreSQL instance
    and has the pgvector extension enabled.
    """
    import asyncpg
    conn = None
    safe_name = re.sub(r'[^a-zA-Z0-9_]', '_', db_name)
    try:
        conn = await asyncpg.connect(
            host=LOCAL_PG_HOST,
            port=LOCAL_PG_PORT,
            user=LOCAL_PG_USER,
            password=LOCAL_PG_PASSWORD,
            database="postgres"
        )
        exists = await conn.fetchval("SELECT 1 FROM pg_database WHERE datname = $1", safe_name)
        if not exists:
            await conn.execute(f'CREATE DATABASE "{safe_name}";')
            logger.info(f"Created PostgreSQL database: {safe_name}")
        else:
            logger.info(f"PostgreSQL database '{safe_name}' already exists.")
    except Exception as e:
        logger.warning(f"Error checking/creating PostgreSQL database {safe_name}: {e}")
    finally:
        if conn:
            await conn.close()

    conn_db = None
    try:
        conn_db = await asyncpg.connect(
            host=LOCAL_PG_HOST,
            port=LOCAL_PG_PORT,
            user=LOCAL_PG_USER,
            password=LOCAL_PG_PASSWORD,
            database=safe_name
        )
        await conn_db.execute("CREATE EXTENSION IF NOT EXISTS vector;")
        logger.info(f"pgvector extension verified on '{safe_name}'")
    except Exception as e:
        logger.warning(f"Error ensuring pgvector extension on {safe_name}: {e}")
    finally:
        if conn_db:
            await conn_db.close()


async def get_existing_postgres_databases() -> List[str]:
    """Returns a list of all non-template databases on the local PostgreSQL instance."""
    import asyncpg
    conn = None
    try:
        conn = await asyncpg.connect(
            host=LOCAL_PG_HOST,
            port=LOCAL_PG_PORT,
            user=LOCAL_PG_USER,
            password=LOCAL_PG_PASSWORD,
            database="postgres"
        )
        rows = await conn.fetch("SELECT datname FROM pg_database WHERE datistemplate = false;")
        return [r["datname"] for r in rows if r["datname"] not in ["postgres", "template0", "template1"]]
    except Exception as e:
        logger.warning(f"Error fetching postgres databases: {e}")
        return []
    finally:
        if conn:
            await conn.close()


def extract_db_name_from_file_content(content: str) -> Optional[str]:
    """Scans text content for database connection URLs or DB_NAME variables."""
    # 1. Connection string url (postgres://, postgresql://, postgresql+asyncpg://, etc.)
    for match in re.finditer(r'(?:postgres(?:ql)?(?:\+[a-zA-Z0-9_]+)?|mysql(?:\+[a-zA-Z0-9_]+)?)://[^\s\'\"\`]+', content):
        url = match.group(0)
        try:
            clean_url = re.sub(r'^[a-zA-Z0-9_]+\+([a-zA-Z0-9_]+)://', r'\1://', url)
            from urllib.parse import urlparse
            parsed = urlparse(clean_url)
            path = parsed.path.lstrip('/')
            if '?' in path:
                path = path.split('?')[0]
            if path and path.lower() not in ['postgres', 'template0', 'template1']:
                return path
        except Exception:
            pass

    # 2. Key-value environment variables (POSTGRES_DB=xyz, DB_NAME=xyz, etc.)
    for pattern in [
        r'(?:POSTGRES_DB|DB_NAME|DATABASE_NAME|POSTGRES_DATABASE)\s*[:=]\s*[\'\"]?([a-zA-Z0-9_]+)[\'\"]?',
    ]:
        m = re.search(pattern, content, re.IGNORECASE)
        if m and m.group(1).lower() not in ['postgres', '']:
            return m.group(1)

    return None


async def resolve_project_database_name(repo_dir: Path, project_name: str, explicit_db_name: Optional[str] = None) -> Optional[str]:
    """
    Determines the appropriate PostgreSQL database name for a project:
    1. If explicit_db_name is set, use it.
    2. Scans repo files (.env, database.py, etc.) to extract configured database name.
    3. If extracted or matched with an existing database in PostgreSQL, prioritize the existing database!
    4. Matches sanitized project name against existing PostgreSQL databases.
    5. Fallback: generates sanitized {db_slug}_db.
    """
    if explicit_db_name and explicit_db_name.strip():
        return re.sub(r'[^a-zA-Z0-9_]', '_', explicit_db_name.strip())

    existing_dbs = await get_existing_postgres_databases()

    # Step 1: Scan repo configuration files for embedded DB names
    extracted_db = None
    target_files = [
        ".env", ".env.local", ".env.development", ".env.production", ".env.example",
        "backend/database.py", "backend/db.py", "backend/main.py", "backend/seed.py",
        "database.py", "db.py", "prisma/schema.prisma", "schema.prisma",
        "alembic.ini", "ormconfig.json", "drizzle.config.ts"
    ]
    for tf in target_files:
        fpath = repo_dir / tf
        if fpath.is_file():
            try:
                found = extract_db_name_from_file_content(fpath.read_text(encoding="utf-8", errors="ignore"))
                if found:
                    extracted_db = found
                    break
            except Exception:
                pass

    if not extracted_db:
        # Shallow scan of any .py, .ts, .js, .env files in repo
        for p in repo_dir.rglob('*'):
            if any(ign in str(p) for ign in ['node_modules', '.git', '.venv', 'venv', 'dist', '__pycache__', '.angular']):
                continue
            if p.is_file() and p.suffix in ['.py', '.ts', '.js', '.json', '.env', '.env.example', '.ini']:
                try:
                    found = extract_db_name_from_file_content(p.read_text(encoding="utf-8", errors="ignore"))
                    if found:
                        extracted_db = found
                        break
                except Exception:
                    pass

    if extracted_db:
        safe_extracted = re.sub(r'[^a-zA-Z0-9_]', '_', extracted_db)
        if safe_extracted in existing_dbs:
            logger.info(f"Matched extracted DB '{safe_extracted}' from project files with existing PostgreSQL database.")
            return safe_extracted
        return safe_extracted

    # Step 2: Match project_name with existing PostgreSQL databases
    clean_name = re.sub(r'[^a-zA-Z0-9_]', '_', project_name.lower()).strip('_')
    if clean_name in existing_dbs:
        return clean_name
    if f"{clean_name}_db" in existing_dbs:
        return f"{clean_name}_db"
    for edb in existing_dbs:
        if edb in clean_name or clean_name in edb:
            logger.info(f"Fuzzy matched project '{project_name}' with existing database '{edb}'")
            return edb

    # Fallback to default naming
    return f"{clean_name}_db"


def detect_project_database_type(repo_dir: Path) -> Optional[str]:
    """
    Scans the repository to detect if it requires a database.
    Returns the detected database/ORM type or None.
    """
    for p in repo_dir.glob("**/schema.prisma"):
        if "node_modules" not in str(p):
            return "prisma"

    db_indicator_files = [
        "alembic.ini", "drizzle.config.ts", "drizzle.config.js",
        "ormconfig.json", "ormconfig.js", "ormconfig.ts",
        "knexfile.js", "knexfile.ts"
    ]
    for ind in db_indicator_files:
        matches = [m for m in repo_dir.glob(f"**/{ind}") if "node_modules" not in str(m)]
        if matches:
            return "orm"

    for pf in repo_dir.glob("**/package.json"):
        if "node_modules" in str(pf):
            continue
        try:
            data = json.loads(pf.read_text(encoding="utf-8", errors="ignore"))
            deps = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
            db_pkgs = {"@prisma/client", "prisma", "typeorm", "sequelize", "drizzle-orm", "pg", "postgres", "mysql2", "sqlite3", "better-sqlite3", "mongodb", "mongoose"}
            if any(p in deps for p in db_pkgs):
                return "node_db"
            if "@nestjs/core" in deps:
                return "nestjs"
        except Exception:
            pass

    for rf in repo_dir.glob("**/requirements*.txt"):
        if ".venv" in str(rf) or "venv" in str(rf):
            continue
        try:
            content = rf.read_text(encoding="utf-8", errors="ignore").lower()
            if any(k in content for k in ["sqlalchemy", "asyncpg", "psycopg2", "psycopg", "tortoise-orm", "django"]):
                return "python_db"
        except Exception:
            pass

    for ef in repo_dir.glob("**/.env*"):
        if "node_modules" in str(ef):
            continue
        try:
            content = ef.read_text(encoding="utf-8", errors="ignore")
            if any(k in content for k in ["DATABASE_URL", "POSTGRES_", "MYSQL_", "MONGODB_URI"]):
                return "env_db"
        except Exception:
            pass

    return None



def get_free_port(start_port: int = 4100) -> int:
    """
    Find an available port starting from start_port.
    Checks active Docker port mappings and attempts a clean TCP bind on 0.0.0.0.
    """
    used_docker_ports = set()
    try:
        res = subprocess.run(['docker', 'ps', '--format', '{{.Ports}}'], capture_output=True, text=True, timeout=5)
        for line in res.stdout.splitlines():
            for part in line.split(','):
                part = part.strip()
                if '->' in part:
                    host_part = part.split('->')[0]
                    if ':' in host_part:
                        port_str = host_part.split(':')[-1]
                        if port_str.isdigit():
                            used_docker_ports.add(int(port_str))
    except Exception as e:
        logger.warning(f"Error querying docker ports: {e}")

    for port in range(start_port, 4999):
        if port in used_docker_ports:
            continue
        # Test socket binding on 0.0.0.0 without SO_REUSEADDR
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(('0.0.0.0', port))
                return port
            except OSError:
                continue
    return start_port


def get_container_name(project_name: Optional[str], project_id: str) -> str:
    """
    Generate a clean, user-friendly Docker container name based on project_name.
    Matches Docker naming format: [a-zA-Z0-9][a-zA-Z0-9_.-]*
    Example: 'Israel-LPG-Finder' -> 'israel-lpg-finder'
    """
    if project_name:
        clean = re.sub(r"[^a-zA-Z0-9_.-]", "-", project_name.lower().strip())
        clean = re.sub(r"-+", "-", clean).strip("-.")
        if clean:
            return clean
    return f"project-{project_id[:8]}"


async def is_container_running(project_id: str, project_name: Optional[str] = None) -> bool:
    """Check if the Docker container for a given project is currently running."""
    candidate_names = []
    if project_name:
        candidate_names.append(get_container_name(project_name, project_id))
    candidate_names.append(f"servel-proj-{project_id[:8]}")
    candidate_names.append(f"project-{project_id[:8]}")

    for container_name in candidate_names:
        proc = await asyncio.create_subprocess_exec(
            "docker", "inspect", "-f", "{{.State.Running}}", container_name,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, _ = await proc.communicate()
        if proc.returncode == 0 and stdout.decode().strip().lower() == "true":
            return True
    return False


def extract_exposed_port(dockerfile_path: Path) -> int:
    """Extract EXPOSE port from Dockerfile, default to 80 if not specified."""
    try:
        content = dockerfile_path.read_text(encoding="utf-8", errors="ignore")
        match = re.findall(r'^\s*EXPOSE\s+(\d+)', content, re.MULTILINE | re.IGNORECASE)
        if match:
            return int(match[0])
    except Exception:
        pass
    return 80


def find_dist_directory(repo_dir: Path) -> Optional[Path]:
    """Finds the built distribution directory with index.html."""
    for candidate in [
        repo_dir / "dist",
        repo_dir / "dist" / "browser",
        repo_dir / "build",
        repo_dir / "out",
        repo_dir / "public",
    ]:
        if candidate.is_dir() and (candidate / "index.html").exists():
            return candidate

    # Check for single subfolder under dist/ (e.g. dist/project-name/index.html)
    dist_root = repo_dir / "dist"
    if dist_root.is_dir():
        for sub in dist_root.iterdir():
            if sub.is_dir() and (sub / "index.html").exists():
                return sub
            if sub.is_dir() and (sub / "browser" / "index.html").exists():
                return sub / "browser"
    return None


def is_dist_stale(repo_dir: Path, dist_dir: Path) -> bool:
    """Checks whether the dist directory is outdated compared to repo source files."""
    dist_index = dist_dir / "index.html"
    if not dist_index.exists():
        return True
    dist_mtime = dist_index.stat().st_mtime

    pkg_file = repo_dir / "package.json"
    if pkg_file.exists() and pkg_file.stat().st_mtime > dist_mtime:
        return True

    src_dir = repo_dir / "src"
    if src_dir.exists():
        for p in src_dir.rglob("*"):
            if p.is_file() and p.stat().st_mtime > dist_mtime:
                return True
    return False


async def try_build_frontend_project(repo_dir: Path) -> Optional[Path]:
    """
    Attempts to install dependencies and build an unbuilt frontend project.
    Returns the path to dist/ if build succeeds, or None.
    """
    pkg_file = repo_dir / "package.json"
    if not pkg_file.exists():
        return None

    # Handle missing environment.ts in Angular/Firebase apps
    env_ts = repo_dir / "src" / "environments" / "environment.ts"
    if (repo_dir / "src").exists() and not env_ts.exists():
        env_ts.parent.mkdir(parents=True, exist_ok=True)
        env_ts.write_text(
            """export const environment = {
  production: false,
  firebase: {
    apiKey: "AIzaSyDummyKeyForServelLocalPreview123",
    authDomain: "app.firebaseapp.com",
    projectId: "app",
    storageBucket: "app.appspot.com",
    messagingSenderId: "100000000000",
    appId: "1:100000000000:web:dummy"
  }
};
""",
            encoding="utf-8"
        )

    # 1. Install dependencies if node_modules doesn't exist
    node_modules = repo_dir / "node_modules"
    if not node_modules.exists():
        logger.info(f"Running npm install --legacy-peer-deps for {repo_dir.name}...")
        install_proc = await asyncio.create_subprocess_exec(
            "npm", "install", "--legacy-peer-deps",
            cwd=str(repo_dir),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        await install_proc.communicate()

    # 2. Build project
    logger.info(f"Building frontend application in {repo_dir.name}...")
    build_env = {
        **os.environ,
        "NG_CLI_ANALYTICS": "false",
        "CI": "true"
    }

    # Try standard npm run build
    build_proc = await asyncio.create_subprocess_exec(
        "npm", "run", "build",
        cwd=str(repo_dir),
        env=build_env,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE
    )
    b_out, b_err = await build_proc.communicate()

    dist = find_dist_directory(repo_dir)
    if dist:
        logger.info(f"Successfully built frontend! Dist located at {dist}")
        return dist

    logger.warning(f"Build did not produce dist folder. Error: {b_err.decode(errors='ignore')[:300]}")
    return None


def collect_repo_files_data(repo_path: Path) -> Tuple[List[str], Dict[str, str]]:
    """Collect file tree and text contents for client-side interactive code explorer."""
    file_list = []
    file_contents = {}
    ignored_dirs = {'.git', 'node_modules', '.venv', 'venv', '__pycache__', 'dist', 'build', '.angular', '.next', '.servel_preview'}
    binary_extensions = {'.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.tar', '.gz', '.mp4', '.woff', '.woff2', '.ttf', '.eot', '.lock'}

    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in ignored_dirs and not d.startswith('.')]
        rel_root = os.path.relpath(root, repo_path)
        for f in files:
            if f.startswith('.') and f != '.env.example' and f != '.gitignore':
                continue
            rel_path = os.path.join(rel_root, f) if rel_root != '.' else f
            file_list.append(rel_path)
            
            ext = os.path.splitext(f)[1].lower()
            if ext not in binary_extensions and len(file_contents) < 50:
                full_path = Path(root) / f
                try:
                    if full_path.stat().st_size < 150_000:
                        file_contents[rel_path] = full_path.read_text(encoding="utf-8", errors="ignore")
                except Exception:
                    pass

    return sorted(file_list), file_contents


def generate_repo_html(repo_name: str, github_url: str, repo_path: Path, port: int, build_logs: Optional[str] = None) -> str:
    """Generate interactive Servel Workspace preview page."""
    file_list, file_contents = collect_repo_files_data(repo_path)

    readme_content = ""
    for rname in ["README.md", "readme.md", "README", "Readme.md"]:
        rpath = repo_path / rname
        if rpath.exists():
            try:
                readme_content = rpath.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                pass
            break

    pkg_data = {}
    pkg_path = repo_path / "package.json"
    if pkg_path.exists():
        try:
            pkg_data = json.loads(pkg_path.read_text(encoding="utf-8", errors="ignore"))
        except Exception:
            pass

    stack_badges = []
    if (repo_path / "angular.json").exists() or "@angular/core" in pkg_data.get("dependencies", {}):
        stack_badges.append("Angular")
    if "react" in pkg_data.get("dependencies", {}):
        stack_badges.append("React")
    if "vue" in pkg_data.get("dependencies", {}):
        stack_badges.append("Vue")
    if "next" in pkg_data.get("dependencies", {}):
        stack_badges.append("Next.js")
    if "@nestjs/core" in pkg_data.get("dependencies", {}):
        stack_badges.append("NestJS")
    if (repo_path / "Dockerfile").exists():
        stack_badges.append("Docker")
    if (repo_path / "tsconfig.json").exists():
        stack_badges.append("TypeScript")
    if (repo_path / "requirements.txt").exists() or (repo_path / "pyproject.toml").exists():
        stack_badges.append("Python")
    if not stack_badges:
        stack_badges.append("Web Application")

    scripts_html = ""
    if "scripts" in pkg_data:
        scripts_items = "".join(
            f'<div class="flex items-center justify-between bg-slate-900/90 border border-slate-800 px-3 py-2 rounded-lg font-mono text-xs">'
            f'<span class="text-emerald-400 font-semibold">{k}</span>'
            f'<span class="text-slate-400 truncate max-w-[280px]">{v}</span>'
            f'</div>'
            for k, v in pkg_data["scripts"].items()
        )
        scripts_html = f'''
        <div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 mt-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">⚡ NPM Scripts</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2">{scripts_items}</div>
        </div>
        '''

    deps_html = ""
    if "dependencies" in pkg_data or "devDependencies" in pkg_data:
        deps = {**pkg_data.get("dependencies", {}), **pkg_data.get("devDependencies", {})}
        deps_items = "".join(
            f'<span class="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 flex items-center justify-between">'
            f'<span class="text-blue-400 font-medium">{k}</span>'
            f'<span class="text-slate-500 ml-2">{v}</span>'
            f'</span>'
            for k, v in list(deps.items())[:36]
        )
        deps_html = f'''
        <div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 mt-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">📦 Dependencies ({len(deps)})</h3>
            <div class="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">{deps_items}</div>
        </div>
        '''

    badges_html = "".join(
        f'<span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">{badge}</span>'
        for badge in stack_badges
    )

    build_log_section = ""
    if build_logs:
        build_log_section = f'''
        <div class="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mt-4 text-amber-200">
            <div class="flex items-center gap-2 font-semibold text-sm mb-2">
                <span>⚠️</span>
                <span>Build Notice</span>
            </div>
            <pre class="bg-slate-950/80 p-3 rounded-lg text-xs font-mono text-amber-300/90 overflow-x-auto max-h-40">{build_logs}</pre>
        </div>
        '''

    files_json = json.dumps(file_contents).replace('</script>', '<\\/script>')
    file_list_json = json.dumps(file_list).replace('</script>', '<\\/script>')
    readme_json = json.dumps(readme_content or "# " + repo_name + "\nNo README provided in this repository.").replace('</script>', '<\\/script>')

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{repo_name} - LPresenter Workspace</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    body {{
      background-color: #0b0f19;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }}
    .markdown-body {{
      color: #cbd5e1;
      font-size: 14px;
      line-height: 1.6;
    }}
    .markdown-body h1, .markdown-body h2, .markdown-body h3 {{
      color: #ffffff;
      font-weight: 700;
      margin-top: 1.5rem;
      margin-bottom: 0.75rem;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      padding-bottom: 0.3rem;
    }}
    .markdown-body h1 {{ font-size: 1.75rem; }}
    .markdown-body h2 {{ font-size: 1.35rem; }}
    .markdown-body h3 {{ font-size: 1.1rem; }}
    .markdown-body pre {{
      background: #0f172a !important;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 12px;
      overflow-x: auto;
      margin: 12px 0;
    }}
    .markdown-body code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      background: rgba(255,255,255,0.06);
      padding: 2px 6px;
      border-radius: 4px;
      color: #38bdf8;
    }}
    .markdown-body pre code {{
      background: transparent;
      padding: 0;
      color: inherit;
    }}
    .markdown-body a {{ color: #60a5fa; text-decoration: underline; }}
    .markdown-body ul, .markdown-body ol {{ padding-left: 1.5rem; margin: 0.5rem 0; }}
    .markdown-body li {{ margin: 0.25rem 0; }}
    .markdown-body table {{
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0;
    }}
    .markdown-body th, .markdown-body td {{
      border: 1px solid #334155;
      padding: 6px 12px;
    }}
    .markdown-body th {{ background: #1e293b; }}
    ::-webkit-scrollbar {{ width: 6px; height: 6px; }}
    ::-webkit-scrollbar-thumb {{ background: #334155; border-radius: 4px; }}
    ::-webkit-scrollbar-track {{ background: transparent; }}
  </style>
</head>
<body class="min-h-screen flex flex-col antialiased">
  <!-- Top Bar -->
  <header class="bg-slate-900/90 backdrop-blur border-b border-slate-800/80 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30">
    <div class="flex items-center gap-4">
      <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 font-bold text-white text-xs">
        LP
      </div>
      <div>
        <div class="flex items-center gap-2.5">
          <h1 class="text-base font-bold text-white tracking-tight">{repo_name}</h1>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            PORT :{port}
          </span>
          {badges_html}
        </div>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <a href="{github_url}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700/60 transition flex items-center gap-1.5">
        <span>GitHub</span>
        <span class="text-slate-400">↗</span>
      </a>
      <button onclick="copyCloneCmd()" id="cloneBtn" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition flex items-center gap-1.5 shadow-md shadow-blue-600/20">
        <span>Copy Git Clone</span>
      </button>
    </div>
  </header>

  <!-- Navigation Tabs -->
  <div class="bg-slate-900/50 border-b border-slate-800/60 px-6 py-2 flex items-center gap-2 text-xs font-medium">
    <button onclick="switchTab('readme')" id="tab-readme" class="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold flex items-center gap-1.5 transition">
      <span>📖</span> README
    </button>
    <button onclick="switchTab('explorer')" id="tab-explorer" class="px-3.5 py-1.5 rounded-lg bg-transparent text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5">
      <span>💻</span> File Explorer & Code
    </button>
    <button onclick="switchTab('overview')" id="tab-overview" class="px-3.5 py-1.5 rounded-lg bg-transparent text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5">
      <span>📦</span> Stack & Details
    </button>
  </div>

  <!-- Main Content Container -->
  <main class="flex-1 p-6 max-w-7xl w-full mx-auto">
    {build_log_section}

    <!-- TAB 1: README -->
    <div id="view-readme" class="space-y-6">
      <div class="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 md:p-8 shadow-xl">
        <div id="readme-content" class="markdown-body"></div>
      </div>
    </div>

    <!-- TAB 2: FILE EXPLORER & CODE VIEWER -->
    <div id="view-explorer" class="hidden">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-slate-900/70 border border-slate-800/80 rounded-2xl p-4 shadow-xl min-h-[600px]">
        <div class="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 pr-0 lg:pr-4">
          <div class="flex items-center justify-between mb-3 px-2">
            <span class="text-xs font-bold uppercase tracking-wider text-slate-400">Files ({len(file_list)})</span>
            <span class="text-[10px] text-slate-500">Click to view</span>
          </div>
          <div id="file-tree" class="space-y-1 max-h-[550px] overflow-y-auto text-xs font-mono"></div>
        </div>

        <div class="lg:col-span-8 flex flex-col min-h-[400px]">
          <div class="flex items-center justify-between bg-slate-950 px-4 py-2.5 rounded-t-xl border border-slate-800">
            <div class="flex items-center gap-2">
              <span id="active-file-icon" class="text-sm">📄</span>
              <span id="active-file-name" class="font-mono text-xs text-blue-400 font-semibold">Select a file</span>
            </div>
            <button onclick="copyCurrentCode()" class="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 transition">
              Copy Code
            </button>
          </div>
          <div class="flex-1 bg-slate-950 border-x border-b border-slate-800 rounded-b-xl overflow-hidden relative">
            <pre class="h-full p-4 overflow-auto text-xs font-mono m-0" style="background:#0b0f19!important;"><code id="code-display" class="language-plaintext">Select a file from the explorer to preview source code.</code></pre>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 3: OVERVIEW & STACK -->
    <div id="view-overview" class="hidden space-y-6">
      <div class="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl">
        <h2 class="text-lg font-bold text-white mb-2">Project Configuration</h2>
        <p class="text-sm text-slate-400">Environment details and extracted manifest for <strong class="text-slate-200">{repo_name}</strong>.</p>
        {scripts_html}
        {deps_html}
      </div>
    </div>
  </main>

  <script>
    const filesMap = {files_json};
    const filesList = {file_list_json};
    const readmeRaw = {readme_json};
    let currentActiveFile = "";

    document.getElementById("readme-content").innerHTML = marked.parse(readmeRaw);
    document.querySelectorAll('#readme-content pre code').forEach((el) => {{
      hljs.highlightElement(el);
    }});

    const treeContainer = document.getElementById("file-tree");
    filesList.forEach((file) => {{
      const btn = document.createElement("button");
      btn.className = "w-full text-left px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800/80 hover:text-white flex items-center gap-2 transition truncate";
      const icon = file.endsWith('.ts') || file.endsWith('.js') ? '📜' :
                   file.endsWith('.html') ? '🌐' :
                   file.endsWith('.css') || file.endsWith('.scss') ? '🎨' :
                   file.endsWith('.json') ? '⚙️' :
                   file.endsWith('.md') ? '📖' : '📄';
      btn.innerHTML = `<span class="text-xs">${{icon}}</span><span class="truncate">${{file}}</span>`;
      btn.onclick = () => selectFile(file, btn);
      treeContainer.appendChild(btn);
    }});

    function selectFile(filename, btnElement) {{
      currentActiveFile = filename;
      document.querySelectorAll('#file-tree button').forEach(b => {{
        b.classList.remove('bg-blue-600/20', 'text-blue-400', 'border', 'border-blue-500/30');
      }});
      if (btnElement) {{
        btnElement.classList.add('bg-blue-600/20', 'text-blue-400', 'border', 'border-blue-500/30');
      }}
      document.getElementById('active-file-name').innerText = filename;
      const codeBlock = document.getElementById('code-display');
      const content = filesMap[filename] || "(File content exceeds preview limit or is binary)";
      codeBlock.textContent = content;
      codeBlock.className = "";
      hljs.highlightElement(codeBlock);
    }}

    if (filesList.length > 0) {{
      const firstBtn = treeContainer.querySelector('button');
      selectFile(filesList[0], firstBtn);
    }}

    function switchTab(tab) {{
      const tabs = ['readme', 'explorer', 'overview'];
      tabs.forEach(t => {{
        const btn = document.getElementById('tab-' + t);
        const view = document.getElementById('view-' + t);
        if (t === tab) {{
          btn.className = "px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold flex items-center gap-1.5 transition";
          view.classList.remove('hidden');
        }} else {{
          btn.className = "px-3.5 py-1.5 rounded-lg bg-transparent text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5";
          view.classList.add('hidden');
        }}
      }});
    }}

    function copyCloneCmd() {{
      navigator.clipboard.writeText("git clone {github_url}");
      const btn = document.getElementById('cloneBtn');
      btn.innerHTML = "<span>Copied! ✓</span>";
      setTimeout(() => {{
        btn.innerHTML = "<span>Copy Git Clone</span>";
      }}, 2000);
    }}

    function copyCurrentCode() {{
      const code = document.getElementById('code-display').textContent;
      navigator.clipboard.writeText(code);
      alert('Code copied to clipboard!');
    }}
  </script>
</body>
</html>
"""
    return html


async def launch_project_container(project_id: str, github_url: str, project_name: str, db_name: Optional[str] = None) -> Tuple[int, str, Optional[str]]:
    """
    Clones/pulls repo if needed, automatically builds the web app / docker container,
    and runs a container serving the live working application.
    Returns (assigned_port, preview_url, resolved_db_name).
    """
    repo_dir = await clone_project_repo(github_url, project_id, project_name)
    container_name = get_container_name(project_name, project_id)
    port = get_free_port()
    spa_conf_path = NGINX_CONF_DIR / "spa.conf"

    # Ensure previous containers (both new name and legacy servel-proj-* names) are removed
    for old_name in set([container_name, f"servel-proj-{project_id[:8]}", f"project-{project_id[:8]}"]):
        cleanup_proc = await asyncio.create_subprocess_exec(
            "docker", "rm", "-f", old_name,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        await cleanup_proc.communicate()

    has_dockerfile = (repo_dir / "Dockerfile").exists()
    db_type = detect_project_database_type(repo_dir)

    resolved_db_name = None
    db_run_args = []
    if db_type or db_name:
        resolved_db_name = await resolve_project_database_name(repo_dir, project_name, db_name)
        if resolved_db_name:
            logger.info(f"Project {project_name} configured with database '{resolved_db_name}' ({db_type or 'custom'}). Provisioning on local PostgreSQL...")
            await ensure_postgres_database(resolved_db_name)
            db_run_args = [
                "--network", "docker_default",
                "--add-host", f"{CONTAINER_PG_HOST}:host-gateway",
                "-e", f"DATABASE_URL=postgresql://{LOCAL_PG_USER}:{LOCAL_PG_PASSWORD}@{CONTAINER_PG_HOST}:{LOCAL_PG_PORT}/{resolved_db_name}",
                "-e", f"POSTGRES_HOST={CONTAINER_PG_HOST}",
                "-e", f"POSTGRES_PORT={LOCAL_PG_PORT}",
                "-e", f"POSTGRES_USER={LOCAL_PG_USER}",
                "-e", f"POSTGRES_PASSWORD={LOCAL_PG_PASSWORD}",
                "-e", f"POSTGRES_DB={resolved_db_name}",
                "-e", f"DB_HOST={CONTAINER_PG_HOST}",
                "-e", f"DB_PORT={LOCAL_PG_PORT}",
                "-e", f"DB_USER={LOCAL_PG_USER}",
                "-e", f"DB_PASSWORD={LOCAL_PG_PASSWORD}",
                "-e", f"DB_NAME={resolved_db_name}",
                "-e", f"REDIS_URL={CONTAINER_REDIS_URL}",
                "-e", f"QDRANT_URL={CONTAINER_QDRANT_URL}",
                "-e", "JWT_SECRET=dev-secret-change-in-production",
                "-e", "NODE_ENV=production",
            ]

    # Priority 1: Full-stack Dockerfile container
    if has_dockerfile:
        logger.info(f"Building Dockerfile for {project_name} (container: {container_name})...")
        exposed_port = extract_exposed_port(repo_dir / "Dockerfile")
        build_proc = await asyncio.create_subprocess_exec(
            "docker", "build", "-t", container_name, ".",
            cwd=str(repo_dir),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await build_proc.communicate()

        if build_proc.returncode == 0:
            logger.info(f"Running built container '{container_name}' on host port {port} -> {exposed_port} with DB env...")
            run_proc = await asyncio.create_subprocess_exec(
                "docker", "run", "-d", "--name", container_name,
                *db_run_args,
                "-p", f"{port}:{exposed_port}",
                container_name,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            r_out, r_err = await run_proc.communicate()
            if run_proc.returncode != 0:
                logger.warning(f"docker run failed for {project_name}: {r_err.decode()}")
        else:
            build_err = stderr.decode(errors="ignore")[:500]
            logger.warning(f"docker build failed for {project_name}: {build_err}")
            preview_dir = repo_dir / ".servel_preview"
            preview_dir.mkdir(exist_ok=True)
            (preview_dir / "index.html").write_text(
                generate_repo_html(project_name, github_url, repo_dir, port, build_logs=build_err),
                encoding="utf-8"
            )
            await asyncio.create_subprocess_exec(
                "docker", "run", "-d", "--name", container_name,
                "-p", f"{port}:80",
                "-v", f"{preview_dir}:/usr/share/nginx/html:ro",
                "-v", f"{spa_conf_path}:/etc/nginx/conf.d/default.conf:ro",
                "nginx:alpine"
            )
    else:
        # Step 1: Check if already built or buildable frontend project
        dist_dir = find_dist_directory(repo_dir)
        if (repo_dir / "package.json").exists():
            if not dist_dir or is_dist_stale(repo_dir, dist_dir):
                logger.info(f"Dist is missing or stale for {project_name}. Building frontend...")
                built_dist = await try_build_frontend_project(repo_dir)
                if built_dist:
                    dist_dir = built_dist

        # Step 2: Check if pure static site (index.html exists AND no package.json/tsconfig.json)
        is_pure_static = (
            (repo_dir / "index.html").exists() and
            not (repo_dir / "package.json").exists() and
            not (repo_dir / "tsconfig.json").exists()
        )

        if dist_dir:
            # Serve compiled frontend application via Nginx with SPA routing
            logger.info(f"Serving compiled application for {project_name} (container: {container_name}) from {dist_dir} on port {port}...")
            run_proc = await asyncio.create_subprocess_exec(
                "docker", "run", "-d", "--name", container_name,
                *db_run_args,
                "-p", f"{port}:80",
                "-v", f"{dist_dir}:/usr/share/nginx/html:ro",
                "-v", f"{spa_conf_path}:/etc/nginx/conf.d/default.conf:ro",
                "nginx:alpine",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            await run_proc.communicate()
        elif is_pure_static:
            # Serve pure static web application
            logger.info(f"Serving static web app via nginx for {project_name} (container: {container_name}) on port {port}...")
            run_proc = await asyncio.create_subprocess_exec(
                "docker", "run", "-d", "--name", container_name,
                "-p", f"{port}:80",
                "-v", f"{repo_dir}:/usr/share/nginx/html:ro",
                "-v", f"{spa_conf_path}:/etc/nginx/conf.d/default.conf:ro",
                "nginx:alpine",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            await run_proc.communicate()
        else:
            # Fallback to interactive workspace preview
            preview_dir = repo_dir / ".servel_preview"
            preview_dir.mkdir(exist_ok=True)
            (preview_dir / "index.html").write_text(
                generate_repo_html(project_name, github_url, repo_dir, port),
                encoding="utf-8"
            )
            logger.info(f"Running Servel Workspace preview container for {project_name} (container: {container_name}) on port {port}...")
            run_proc = await asyncio.create_subprocess_exec(
                "docker", "run", "-d", "--name", container_name,
                "-p", f"{port}:80",
                "-v", f"{preview_dir}:/usr/share/nginx/html:ro",
                "-v", f"{spa_conf_path}:/etc/nginx/conf.d/default.conf:ro",
                "nginx:alpine",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            await run_proc.communicate()

    # Wait 800ms for container socket binding
    await asyncio.sleep(0.8)
    preview_url = f"http://localhost:{port}"
    return port, preview_url, resolved_db_name


async def stop_project_container(project_id: str, project_name: Optional[str] = None) -> None:
    """Stops and removes the project Docker container."""
    names_to_stop = []
    if project_name:
        names_to_stop.append(get_container_name(project_name, project_id))
    names_to_stop.extend([f"servel-proj-{project_id[:8]}", f"project-{project_id[:8]}"])

    for container_name in set(names_to_stop):
        proc = await asyncio.create_subprocess_exec(
            "docker", "rm", "-f", container_name,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        await proc.communicate()


async def delete_project_resources(project_id: str, project_name: Optional[str] = None) -> None:
    """Stops container and removes cloned repo files from Development/projects/."""
    await stop_project_container(project_id, project_name)
    repo_dir = get_project_dir(project_id, project_name)
    if repo_dir.exists():
        shutil.rmtree(repo_dir, ignore_errors=True)
