import { TagItem, TodoItem } from "../models/todo.model";

export class Todo {
  static todoList: TodoItem[] = [
    {
      id: 1,
      title: "Optimize GraphQL query resolvers",
      note: "Review N+1 query patterns in data analytics resolvers and implement DataLoader batching.",
      important: true,
      starred: true,
      done: false,
      read: false,
      selected: false,
      startDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      tag: [1, 2]
    },
    {
      id: 2,
      title: "Mobile responsive layout audit",
      note: "Verify navigation drawer gestures and table horizontal scrolling across iOS Safari and Android Chrome.",
      important: false,
      starred: false,
      done: true,
      read: true,
      selected: false,
      startDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      tag: [1, 5]
    },
    {
      id: 3,
      title: "Implement silent token refresh",
      note: "Ensure seamless background JWT token rotation before expiration to prevent user session disconnects.",
      important: false,
      starred: false,
      done: true,
      read: false,
      selected: false,
      startDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      tag: [2, 3]
    },
    {
      id: 4,
      title: "Configure Prometheus alerting rules",
      note: "Set up alerting rules for Redis connection saturation, container restart loops, and elevated 5xx error rates.",
      important: false,
      starred: true,
      done: false,
      read: true,
      selected: false,
      startDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      tag: [2, 4]
    }
  ];
  read: any;
}

// ============================================
export class TodoTag {
  static tag: TagItem[] = [
    {
      id: 1,
      name: "frontend"
    },
    {
      id: 2,
      name: "backend"
    },
    {
      id: 3,
      name: "API"
    },
    {
      id: 4,
      name: "issue"
    },
    {
      id: 5,
      name: "mobile"
    }
  ];
}
