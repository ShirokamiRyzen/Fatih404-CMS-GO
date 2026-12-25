export type Role = 'admin' | 'writer';

export interface User {
    id: number;
    username: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    bio: string | null;
    role: Role;
    created_at: string;
    updated_at: string;
    posts_count?: number;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    posts_count?: number;
}

export interface Tag {
    id: number;
    name: string;
    slug: string;
    posts_count?: number;
}

export interface Comment {
    id: number;
    post_id: number;
    parent_id: number | null;
    user_id: number | null;
    author_name: string;
    body: string;
    link_color: string;
    created_at: string;
    updated_at: string;
    user?: User | null;
    post?: Post | null;
}

export interface Post {
    id: number;
    user_id: number;
    category_id: number | null;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    cover_image: string | null;
    meta_title: string | null;
    meta_description: string | null;
    og_image: string | null;
    status: 'draft' | 'published';
    views: number;
    reading_time: number;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    user?: User | null;
    category?: Category | null;
    tags?: Tag[];
    comments?: Comment[];
    comments_count?: number;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    page: number | null;
    active: boolean;
}

export interface Paginator<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}

export interface APIToken {
    id: number;
    user_id: number;
    name: string;
    token_prefix: string;
    last_used_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface SharedProps {
    [key: string]: unknown;
    name: string;
    status?: string;
    new_token?: string;
    auth: {
        user: User | null;
    };
}
