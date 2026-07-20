export type ContainerStatus =
  | 'CREATING'
  | 'RUNNING'
  | 'STOPPING'
  | 'STOPPED'
  | 'RESTARTING'
  | 'DESTROYING'
  | 'ERROR';

export interface User {
  id: string;
  email: string;
  username: string;
  avatar: string | null;
  provider: string;
  createdAt: string;
}

export interface Container {
  id: string;
  name: string;
  image: string;
  status: ContainerStatus;
  port: number | null;
  vncPort: number | null;
  cpu: number;
  memory: number;
  disk: number;
  userId: string;
  dockerContainerId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContainerStats {
  cpuPercent: number;
  memoryUsage: number;
  memoryLimit: number;
  networkRx: number;
  networkTx: number;
  diskRead: number;
  diskWrite: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}

export interface CreateContainerRequest {
  name: string;
  image: string;
  cpu: number;
  memory: number;
  disk: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ApiError {
  status: string;
  message: string;
}
