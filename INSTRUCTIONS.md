# Глобальные архитектурные правила LPresenter

## 1. Контекст проекта
- Фронтенд базируется на шаблоне Ltemplate (Angular 20, Angular Material MDC, Tailwind CSS 3.4).
- Бэкенд базируется на FastAPI (Python 3.12) с базой данных PostgreSQL.
- Все запущенные проекты изолированы в Docker-контейнерах, именуемых по названию проекта (например, `israel-lpg-finder`).

## 2. Стандарты интеграции Frontend (Ltemplate)
- **Маршрутизация**: Новые модули должны добавляться в массив `children` компонента `AdminLayoutComponent` в файле `src/app/app.routing.ts`.
- **Навигация**: Новые пункты меню должны регистрироваться в `src/app/shared/services/navigation.service.ts` (в массивы `iconMenu` и `plainMenu`).
- **Состояние**: Использовать строго Angular Signals (`signal`, `computed`). Отказаться от RxJS `BehaviorSubject` для хранения UI-состояний.
- **Внедрение зависимостей**: Использовать `inject()` вместо конструкторов.
- **Шаблоны**: Использовать новый Control Flow (`@if`, `@for`).

## 3. Стандарты интеграции Backend (FastAPI)
- Использовать асинхронную алхимию (SQLAlchemy Async Session) для работы с PostgreSQL.
- Использовать Pydantic V2 для схем валидации.