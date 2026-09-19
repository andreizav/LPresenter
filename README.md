# LPresenter — Enterprise GitHub Project Presentation & Container Orchestration Platform

[![Angular](https://img.shields.io/badge/Angular-20.0.0-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16_(pgvector)-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Containers-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.17-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)

**LPresenter** — современная enterprise-платформа для автоматизированного развертывания, оркестрации, управления и интерактивного предпросмотра веб-приложений из GitHub в изолированных контейнерах Docker.

Платформа позволяет подключать любые GitHub-репозитории, клонировать их в локальную среду разработки, автоматически определять стек (Docker, Angular, React, Vue, NestJS, FastAPI и др.), компилировать фронтенды, обнаруживать и привязывать существующие базы данных PostgreSQL с `pgvector`, запускать изолированные контейнеры на динамических портах и предоставлять полноэкранный просмотрщик с двусторонним управлением жизненным циклом приложений.

---

## 📑 Содержание

- [Ключевые возможности](#-ключевые-возможности)
- [Технологический стек платформы](#-технологический-стек-платформы)
- [Архитектурная диаграмма системы (Mermaid)](#-архитектурная-диаграмма-системы-mermaid)
- [Локальная инфраструктура и окружение (OrbStack)](#-локальная-инфраструктура-и-окружение-orbstack)
- [Быстрый старт и запуск платформы](#-быстрый-старт-и-запуск-платформы)
- [Архитектура бэкенда (`core/`)](#-архитектура-бэкенда-core)
  - [Модели данных и Схема БД](#модели-данных-и-схема-бд)
  - [API Эндпоинты (FastAPI)](#api-эндпоинты-fastapi)
  - [Сервис оркестрации и раннер (`runner.py`)](#сервис-оркестрации-и-раннер-runnerpy)
  - [Интеллектуальное сопоставление баз данных](#интеллектуальное-сопоставление-баз-данных)
- [Архитектура фронтенда (`src/app/`)](#-архитектура-фронтенда-srcapp)
  - [Управление состоянием (Angular Signals)](#управление-состоянием-angular-signals)
  - [Компоненты управления проектами](#компоненты-управления-проектами)
- [Жизненный цикл проекта в LPresenter](#-жизненный-цикл-проекта-в-lpresenter)
- [Дерево файлов проекта](#-дерево-файлов-проекта)
- [Лицензия](#-лицензия)

---

## 🚀 Ключевые возможности

- **Мгновенное подключение из GitHub**:
  - Ввод URL публичного или приватного репозитория GitHub.
  - Автоматическое клонирование в выделенную директорию `Development/projects/<ProjectName>`.
  - Автоматическая синхронизация с удаленной веткой (`git fetch`, `git reset --hard`) при каждом открытии карточки проекта.
- **Интеллектуальная оркестрация контейнеров Docker**:
  - Приоритет 1: Обнаружение и сборка собственного `Dockerfile` проекта.
  - Приоритет 2: Автоматическая компиляция SPA-фронтенда (`npm run build`) с проверкой свежести исходников (`is_dist_stale`) и запуск через высокопроизводительный Nginx-контейнер с заголовками `no-cache`.
  - Автоматический поиск свободных TCP-портов в диапазоне `4100–4999`.
- **Единая база данных для платформы и локального запуска**:
  - Интеллектуальный парсер конфигураций репозиториев (`.env`, `database.py`, `prisma/schema.prisma`, `alembic.ini`).
  - Автоматическое сопоставление имени базы данных с существующими БД в PostgreSQL (например, `israel_lpg`), исключающее создание пустых дубликатов.
  - Возможность явного переопределения имени базы данных при создании проекта.
  - Автоматическое включение расширения `pgvector` (`CREATE EXTENSION IF NOT EXISTS vector`).
  - Проброс переменных окружения (`DATABASE_URL`, `POSTGRES_DB`, `DB_NAME`, `REDIS_URL`, `QDRANT_URL`) прямо в контейнер проекта.
- **Интерактивный Project Viewer**:
  - Встроенный безопасный песочный `iframe` для полноценного взаимодействия с запущенным веб-приложением.
  - Управление контейнером прямо из шапки: Start, Stop, Reload, открытие в отдельной вкладке, быстрый переход в GitHub.
  - Отображение подключенного порта и имени базы данных.
- **Современный UI на Angular 20**:
  - Signals-first архитектура реактивного состояния (`signal`, `computed`).
  - Компоненты Angular Material MDC с поддержкой темной и светлой тем.
  - Адаптивная Tailwind CSS верстка карточек и инструментов.

---

## 🛠 Технологический стек платформы

| Компонент | Технология | Версия | Описание |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Angular Core / Common / CLI | `20.0.0` | Реактивный фронтенд на базе Signals |
| **UI Components** | Angular Material MDC | `20.0.0` | Модальные окна, кнопки, карточки, чипы, прогресс-бары |
| **Styling** | Tailwind CSS & SCSS | `3.4.17` | Адаптивная верстка, дизайн-токены |
| **Backend Framework** | FastAPI / Uvicorn | `0.115+` | Асинхронный REST API сервер платформы (порт 8000) |
| **Database ORM** | SQLAlchemy 2.0 & AsyncPG | `2.0+` | Асинхронная работа с PostgreSQL |
| **Data Validation** | Pydantic V2 | `2.0+` | Строгая типизация запросов и ответов API |
| **Container Engine** | Docker Engine (OrbStack) | `Latest` | Изоляция и выполнение приложений |
| **Primary Database** | PostgreSQL 16 (pgvector) | `16.x` | Хранение проектов и прикладных данных |
| **Cache & Key-Value** | Redis | `7.x` | Кэширование и очереди |
| **Vector Engine** | Qdrant | `1.11+` | Векторная база данных для семантического поиска |
| **Reverse Proxy** | Nginx Alpine | `1.31.6` | Раздача SPA-приложений и предотвращение кэширования |

---

## 🗺 Архитектурная диаграмма системы (Mermaid)

```mermaid
graph TD
    User["Пользователь / Браузер"] --> Frontend["LPresenter Frontend (Angular 20) :4200"]
    Frontend -->|"REST API (/api/projects)"| Backend["LPresenter Backend (FastAPI) :8000"]
    
    subgraph Storage["Инфраструктура данных (OrbStack)"]
        Backend -->|"SQLAlchemy 2.0 Async"| MainDB[("PostgreSQL: lpresenter_db")]
        Backend -->|"asyncpg"| TargetDB[("PostgreSQL: israel_lpg, apartel_db...")]
        Backend -->|"Discovery & Health"| Redis["Redis :6379"]
        Backend -->|"Vector Storage"| Qdrant["Qdrant :6333"]
    end

    subgraph Orchestration["Сервис оркестрации (runner.py)"]
        Backend -->|"Git Clone / Sync"| ProjectDir["Development/projects/<ProjectName>"]
        Backend -->|"Port Allocator"| PortCheck["Динамический порт :4100-4999"]
        Backend -->|"Docker CLI Async"| DockerEngine["Docker Engine"]
    end

    subgraph Containers["Запущенные контейнеры проектов"]
        DockerEngine -->|"Full-Stack / Dockerfile"| AppContainer["servel-proj-<id> :4100"]
        DockerEngine -->|"SPA + Nginx no-cache"| NginxContainer["nginx:alpine :4101"]
        AppContainer -->|"DATABASE_URL host.docker.internal:5432"| TargetDB
    end

    Frontend -->|"Project Viewer Iframe"| AppContainer
    Frontend -->|"Project Viewer Iframe"| NginxContainer
```

---

## 💻 Локальная инфраструктура и окружение (OrbStack)

Платформа разработана для бесшовной интеграции с локальной инфраструктурой разработки через **OrbStack**:

* **PostgreSQL (с включенным pgvector)**:
  - URL: `postgresql://postgres:postgrespassword@localhost:5432/<db_name>`
  - Хост из Docker-контейнеров: `host.docker.internal:5432`
  - База данных платформы: `lpresenter_db`
* **Redis**:
  - URL: `redis://localhost:6379`
  - Хост из Docker-контейнеров: `redis://host.docker.internal:6379`
* **Qdrant Vector Search**:
  - URL: `http://localhost:6333`
  - Хост из Docker-контейнеров: `http://host.docker.internal:6333`
* **Директория размещения проектов**:
  - `Development/projects/`

---

## ⚡️ Быстрый старт и запуск платформы

### 1. Требования к окружению
- **Node.js**: `>= 20.0.0`
- **Python**: `>= 3.12` (виртуальное окружение `core/.venv`)
- **Docker / OrbStack**: запущен и готов к выполнению команд

### 2. Установка зависимостей

```bash
# Клонируйте репозиторий
git clone git@github.com:andreizav/LPresenter.git
cd LPresenter

# Установите зависимости фронтенда
npm install

# Установите зависимости бэкенда
cd core
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

### 3. Запуск платформы

Платформа запускается в двух процессах (бэкенд API и фронтенд UI):

```bash
# Терминал 1: Запуск бэкенда FastAPI
core/.venv/bin/python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload --app-dir core

# Терминал 2: Запуск фронтенда Angular
npm start
```

* Фронтенд доступен по адресу: **`http://localhost:4200/`** (или через Nginx gateway).
* Документация Swagger/OpenAPI бэкенда: **`http://localhost:8000/docs`**.

---

## ⚙️ Архитектура бэкенда (`core/`)

### Модели данных и Схема БД

Файл: [`core/models.py`](file:///Users/andrey/Development/projects/LPresenter/core/models.py)

```python
class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String(255), nullable=False)
    github_url = Column(String(512), unique=True, index=True, nullable=False)
    status = Column(String(50), nullable=False, default="stopped")  # "running" | "stopped"
    port = Column(Integer, nullable=True)                          # Например, 4100
    preview_url = Column(String(512), nullable=True)               # http://localhost:4100
    db_name = Column(String(255), nullable=True)                   # Например, "israel_lpg"
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
```

Автоматическая миграция схемы выполняется при старте сервера в [`core/database.py`](file:///Users/andrey/Development/projects/LPresenter/core/database.py):
```sql
ALTER TABLE projects ADD COLUMN IF NOT EXISTS port INTEGER;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS preview_url VARCHAR(512);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS db_name VARCHAR(255);
```

---

### API Эндпоинты (FastAPI)

Файл: [`core/routers/projects.py`](file:///Users/andrey/Development/projects/LPresenter/core/routers/projects.py)

| Метод | Путь | Описание |
| :--- | :--- | :--- |
| `POST` | `/api/projects` | Добавление репозитория, автоматическое клонирование в `Development/projects/`, автоопределение БД |
| `GET` | `/api/projects` | Получение списка всех проектов с автоматической сверкой статуса контейнеров Docker |
| `GET` | `/api/projects/{id}` | Детали проекта с автоматическим запуском `git fetch & reset` (auto-sync) |
| `POST` | `/api/projects/{id}/start` | Запуск контейнера проекта, сборка фронтенда/Docker, привязка БД и назначение порта |
| `POST` | `/api/projects/{id}/stop` | Остановка и удаление запущенного контейнера Docker |
| `DELETE` | `/api/projects/{id}` | Полное удаление проекта из БД, остановка контейнера и очистка локальной папки |

---

### Сервис оркестрации и раннер (`runner.py`)

Файл: [`core/services/runner.py`](file:///Users/andrey/Development/projects/LPresenter/core/services/runner.py)

Ключевые функции раннера:
1. **`resolve_project_database_name(repo_dir, project_name, explicit_db_name)`**:
   - Сканирует репозиторий проекта на наличие конфигураций баз данных (`.env`, `database.py`, `prisma/schema.prisma`, `alembic.ini`).
   - Сопоставляет полученное имя с реальными базами на сервере PostgreSQL.
   - Если совпадение найдено (например, `israel_lpg`), использует существующую рабочую базу данных.
2. **`is_dist_stale(repo_dir, dist_dir)`**:
   - Сравнивает время модификации файлов в `src/` и `package.json` со временем сборки `dist/index.html`.
   - Если код изменился, автоматически запускает `try_build_frontend_project`, гарантируя актуальность скриптов.
3. **`get_free_port(start_port=4100)`**:
   - Опрашивает Docker на занятые порты и выполняет тестовое связывание TCP-сокета на `0.0.0.0`.
4. **`launch_project_container(...)`**:
   - Формирует аргументы подключения к БД (`DATABASE_URL`, `POSTGRES_DB`, `DB_NAME`, `REDIS_URL`, `QDRANT_URL`).
   - Если есть `Dockerfile` — собирает и запускает образ.
   - Если проект фронтенд — монтирует `dist/` в `nginx:alpine` со специальной конфигурацией `spa.conf` и заголовками `Cache-Control: no-cache, no-store, must-revalidate`.

---

### Интеллектуальное сопоставление баз данных

Благодаря алгоритму в `runner.py`:
- При запуске проекта **локально из терминала** (например, `Israel-LPG-Finder/backend/main.py`) он подключается к `israel_lpg`.
- При запуске **через платформу LPresenter** раннер находит `israel_lpg` в файлах проекта, сверяет с PostgreSQL и передает в Docker-контейнер строку подключения к этой же базе данных:
  ```bash
  -e DATABASE_URL=postgresql://postgres:postgrespassword@host.docker.internal:5432/israel_lpg
  -e POSTGRES_DB=israel_lpg
  -e DB_NAME=israel_lpg
  ```
- **Дубликаты баз данных больше не создаются.**

---

## 🎨 Архитектура фронтенда (`src/app/`)

### Управление состоянием (Angular Signals)

Файл: [`src/app/views/projects/project.service.ts`](file:///Users/andrey/Development/projects/LPresenter/src/app/views/projects/project.service.ts)

```typescript
@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  readonly apiUrl = 'http://api.localhost/api/projects';

  // Реактивные сигналы состояния
  projects = signal<GithubProject[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  loadProjects(): Observable<GithubProject[]> { ... }
  addProject(payload: GithubProjectCreate): Observable<GithubProject> { ... }
  startProject(id: string): Observable<GithubProject> { ... }
  stopProject(id: string): Observable<GithubProject> { ... }
  deleteProject(id: string): Observable<void> { ... }
}
```

### Компоненты управления проектами

1. **`ProjectsListComponent`** ([`projects-list.component.html`](file:///Users/andrey/Development/projects/LPresenter/src/app/views/projects/projects-list/projects-list.component.html)):
   - Адаптивная Tailwind-сетка карточек.
   - Бейджи статуса: `RUNNING` (зеленый пульсирующий) и `STOPPED`.
   - Бейджи выделенного порта (`:4100`) и подключенной базы данных (`storage israel_lpg`).
   - Кнопки быстрого старта/остановки и перехода в просмотрщик.
2. **`AddProjectDialogComponent`** ([`add-project-dialog.component.html`](file:///Users/andrey/Development/projects/LPresenter/src/app/views/projects/add-project-dialog/add-project-dialog.component.html)):
   - Строгая валидация URL репозитория GitHub.
   - Опциональное имя проекта (автопарсинг из URL).
   - Опциональное поле **Database Name** (с подсказкой об автоопределении).
3. **`ProjectViewerComponent`** ([`project-viewer.component.html`](file:///Users/andrey/Development/projects/LPresenter/src/app/views/projects/project-viewer/project-viewer.component.html)):
   - Полноэкранный просмотрщик запущенного приложения в `iframe`.
   - Верхняя панель управления: кнопка возврата, статус, порт, бейдж БД, перезагрузка превью, открытие во внешней вкладке, кнопка Stop/Start.

---

## 🔄 Жизненный цикл проекта в LPresenter

1. **Добавление**:
   - Пользователь вводит ссылку на GitHub в диалоговом окне.
   - Бэкенд клонирует репозиторий в `Development/projects/<ProjectName>`.
   - Сканируются конфигурации, определяется стек и имя базы данных.
2. **Синхронизация**:
   - При каждом переходе к проекту выполняется автоматическая проверка удалённых изменений (`git fetch`).
   - Если в удаленной ветке есть новые коммиты, локальная рабочая копия сбрасывается на `origin/<branch>` без необходимости нажимать кнопку вручную.
3. **Сборка и Запуск**:
   - Проверяется актуальность сборки (`is_dist_stale`). При необходимости запускается пересборка.
   - Подбирается свободный порт (например, `4100`).
   - Запускается изолированный Docker-контейнер с пробросом сетевого доступа к хосту (`host.docker.internal`) и переменных БД.
4. **Просмотр**:
   - В интерфейсе открывается `ProjectViewerComponent`. Приложение готово к тестированию и демонстрации.

---

## 🌲 Дерево файлов проекта

```text
LPresenter/
├── core/                                  # Бэкенд на FastAPI
│   ├── routers/
│   │   └── projects.py                    # CRUD эндпоинты управления проектами
│   ├── services/
│   │   └── runner.py                      # Оркестратор Docker, Git и баз данных
│   ├── database.py                        # Подключение к PostgreSQL и миграции
│   ├── main.py                            # Инициализация FastAPI приложения
│   ├── models.py                          # SQLAlchemy модели (Project)
│   ├── schemas.py                         # Pydantic V2 схемы данных
│   └── requirements.txt                   # Зависимости Python
├── src/
│   ├── app/
│   │   ├── shared/
│   │   │   ├── models/project.model.ts    # Интерфейсы GithubProject, GithubProjectCreate
│   │   │   └── services/                  # Системные сервисы (Theme, Layout, Auth)
│   │   └── views/
│   │       └── projects/                  # Модуль проектов LPresenter
│   │           ├── add-project-dialog/    # Диалог добавления проекта
│   │           ├── projects-list/         # Список проектов и карточки
│   │           ├── project-viewer/        # Iframe-просмотрщик запущенных приложений
│   │           ├── project.service.ts     # Signals-first сервис состояния проектов
│   │           ├── projects.module.ts     # Модуль проектов
│   │           └── projects.routes.ts     # Маршруты модуля проектов
│   ├── assets/                            # Стили SCSS, дизайн-токены, иконки
│   ├── environments/                      # Конфигурация окружений
│   ├── index.html                         # Главная страница
│   └── main.ts                            # Точка входа Angular
├── AI_INSTRUCTIONS.md                     # Инструкции и стандарты разработки
├── LTEMPLATE_REFERENCE.md                 # Полная документация шаблона UI
├── angular.json                           # Конфигурация Angular CLI
├── package.json                           # Скрипты и зависимости фронтенда
├── tailwind.config.js                     # Конфигурация Tailwind CSS
├── tsconfig.json                          # Настройки компилятора TypeScript
└── README.md                              # Документация проекта LPresenter
```

---

## 📄 Лицензия

Проект распространяется под лицензией MIT. Все права защищены.
