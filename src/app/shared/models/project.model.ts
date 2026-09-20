export interface ProjectBase {
  github_url: string;
  name?: string | null;
  db_name?: string | null;
}

export interface ProjectCreate extends ProjectBase {}
export interface GithubProjectCreate extends ProjectCreate {}

export interface ProjectResponse extends ProjectBase {
  id: string;
  status: string;
  port?: number | null;
  preview_url?: string | null;
  created_at: string;
}
export interface GithubProject extends ProjectResponse {}
