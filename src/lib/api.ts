// API client for connecting to your Express.js backend
// Uses VITE_API_URL for production (e.g., EC2), falls back to localhost for local dev
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
console.log('API_BASE_URL configured as:', API_BASE_URL);

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string;
}

async function apiCall<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));

    // If it's a validation error with an errors array, pick the first descriptive message
    if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
      throw new Error(error.errors[0].message || error.message || 'Validation error');
    }

    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Content types matching your backend
export const contentTypes = ["image", "video", "article", "audio", "product", "youtube", "social", "link", "portfolio"] as const;
export type ContentType = typeof contentTypes[number];

export interface Tag {
  tagId: string;
  title: string;
}

export interface Content {
  contentId: string;
  link: string;
  type: ContentType;
  title: string;
  tags: Tag[];
  createdAt: string;
  extractedMetadata?: ExtractedMetadata;
  userId?: {
    username: string;
  };
}

export interface SearchResult {
  contentId: string;
  title: string;
  type: ContentType;
  link: string;
  tags: Tag[];
  score?: number;
  extractedMetadata?: ExtractedMetadata;
}

export interface ExtractPayload {
  url?: string;
  raw_content?: string;
  user_tags?: string[];
  user_notes?: string;
  base64_image?: string;
  image_mime_type?: string;
}

export interface EntityItem {
  name: string;
  type: string;
}

export interface ExtractedMetadata {
  title: string;
  source_type: string;
  platform: string;
  author: string | null;
  published_date: string | null;
  language: string;
  summary: string;
  main_topic: string;
  key_points: string[];
  content_snippet: string;
  tags: string[];
  categories: string[];
  topics: string[];
  entities: EntityItem[];
  keywords: string[];
  intent: string;
  sentiment: string;
  source_specific: Record<string, unknown>;
  embedding_text: string;
  preview_image?: string | null;
  _editable: Record<string, boolean>;
}

// Auth API
export const authApi = {
  register: (username: string, password: string) =>
    apiCall<{ message: string }>('/v1/user/register', {
      method: 'POST',
      body: { username, password },
    }),

  login: (username: string, password: string) =>
    apiCall<{ message: string; token: string }>('/v1/user/login', {
      method: 'POST',
      body: { username, password },
    }),

  // Sync Supabase user with Express backend
  supabaseAuth: (email: string, supabaseId: string) =>
    apiCall<{ token: string }>('/v1/user/supabase-auth', {
      method: 'POST',
      body: { email, supabaseId },
    }),
};

// Content API
export const contentApi = {
  getAll: (token: string) =>
    apiCall<{ allContent: Content[] }>('/v1/content', { token }),

  create: (content: Omit<Content, 'userId'>, token: string) =>
    apiCall<{ content: Content }>('/v1/content', {
      method: 'POST',
      body: content,
      token,
    }),

  update: (content: Content, token: string) =>
    apiCall<{ message: string; updatedContent: Content }>('/v1/content', {
      method: 'PUT',
      body: content,
      token,
    }),

  delete: (contentId: string, token: string) =>
    apiCall<{ message: string }>('/v1/content', {
      method: 'DELETE',
      body: { contentId },
      token,
    }),

  search: (query: string, token: string) =>
    apiCall<{ search: SearchResult[] }>('/v1/content/search', {
      method: 'POST',
      body: { search: query },
      token,
    }),

  reorder: (positions: { contentId: string; position: number }[], token: string) =>
    apiCall<{ message: string }>('/v1/content/reorder', {
      method: 'PUT',
      body: { positions },
      token,
    }),
};

// Brain/Share API
export const brainApi = {
  toggleShare: (share: boolean, token: string) =>
    apiCall<{ message: string; link?: string }>('/v1/brain/share', {
      method: 'POST',
      body: { share },
      token,
    }),

  getShared: (shareLink: string) =>
    apiCall<{ content: Content[]; shareLink: string }>(`/v1/brain/${shareLink}`),
};

// Metadata Extraction API
export const extractApi = {
  extract: (payload: ExtractPayload, token: string) =>
    apiCall<{ success: boolean; metadata: ExtractedMetadata }>('/v1/extract', {
      method: 'POST',
      body: payload,
      token,
    }),
};

export { apiCall };
