export interface GithubProject {
  id: string;
  name: string;
  github_url: string;
  status: string;
  port?: number | null;
  preview_url?: string | null;
  db_name?: string | null;
  created_at: string;
}

export interface GithubProjectCreate {
  github_url: string;
  name?: string | null;
  db_name?: string | null;
}
