

# Second Brain - Personal Knowledge Management App

## Overview
A beautiful "Second Brain" application where users can save various resources (articles, videos, links, images, products, etc.) and retrieve them later using AI-powered semantic search. The app will feature a dreamy purple/lavender aesthetic with polished micro-interactions.

---

## Design System

### Visual Theme (Purple/Lavender Aesthetic)
- **Primary palette**: Soft lavender (#E8D5F0), pale purple gradients, warm peach accents
- **Background**: Subtle gradient from lavender to soft peach/cream
- **Cards**: Glassmorphism effect with frosted glass backgrounds and soft shadows
- **Typography**: Clean, elegant fonts with good contrast
- **Accent elements**: Floating bubbles, soft glow effects, rounded corners

### Micro-Interactions (Framer Motion)
- Smooth page transitions with fade and slide animations
- Cards animate on hover with subtle lift and glow
- Staggered animation when loading content grid
- Spring physics for button interactions
- Skeleton shimmer effects during loading
- Blur-in effect for images as they load

---

## Core Features

### 1. Authentication (Supabase Auth)
- **Landing page** with app value proposition
- **Google Sign-in** button (one-click OAuth)
- **Magic Link** option (email-based passwordless login)
- Sync Supabase user ID with your Express backend on first login
- Smooth transition animations into the app

### 2. Content Dashboard (Main View)
- **Masonry/Bento grid layout** displaying all saved resources
- **Infinite scroll** with React Query for pagination
- Each card shows:
  - Resource thumbnail/preview (auto-generated or user-provided)
  - Type icon (video, article, product, etc.)
  - Title and optional description
  - Tags as small pills
  - Timestamp
- **Filter bar** at top: filter by type, tags, or search
- Floating "Add Resource" button

### 3. Add Resource Flow
- **Single URL input** - paste any link
- **AI-powered analysis** (via your backend + Lovable AI):
  - Auto-detect resource type (YouTube, article, product, image, etc.)
  - Extract title, description, thumbnail
  - Suggest relevant tags
- User can edit/confirm before saving
- Support for manual text notes (not just links)
- Smooth modal with animated transitions

### 4. Semantic Search (Qdrant Integration)
- **Natural language search bar** at the top
- User types queries like "that productivity video I saved" or "blue jacket from last month"
- Query sent to your backend → Qdrant semantic search
- Results displayed with relevance scoring
- Highlighted matches in results

### 5. Resource Types Supported
| Type | Auto-Detection |
|------|---------------|
| YouTube video | youtube.com URL parsing |
| Article/Blog | OpenGraph/metadata extraction |
| Image | Direct image URLs, Instagram |
| Video | Vimeo, TikTok, other platforms |
| Product | E-commerce sites (Amazon, etc.) |
| Social Post | Twitter/X, LinkedIn, etc. |
| Link | Generic fallback for any URL |
| Text Note | User-written content |

### 6. Resource Detail & Edit
- Full detail view for each resource
- Edit title, tags, type
- Delete with confirmation
- "Open original" link
- View AI-generated summary (optional)

### 7. Tags Management
- Auto-suggested tags from AI analysis
- User can add/remove custom tags
- Tag filtering in dashboard
- Popular tags sidebar

### 8. Share Brain
- Generate shareable link to your collection
- Toggle public/private sharing
- View shared collections (read-only)

---

## Technical Architecture

### Frontend (React + Lovable)
- **React Query** for caching and data fetching
- **Framer Motion** for all animations
- **Masonry grid** using CSS Grid or react-masonry-css
- **Intersection Observer** for infinite scroll
- **Supabase Auth** client for authentication
- **API layer** connecting to your Express backend

### Backend Integration
Your existing Express.js backend handles:
- Content CRUD operations
- Qdrant vector search
- Tag processing
- Share link generation

The frontend will call your backend endpoints:
- `POST /v1/content` - Add content
- `GET /v1/content` - Get all content (paginated)
- `PUT /v1/content` - Update content
- `DELETE /v1/content` - Delete content
- `POST /v1/content/search` - Semantic search
- `POST /v1/brain/share` - Toggle sharing
- `GET /v1/brain/:shareLink` - View shared brain

### Authentication Bridge
1. User signs in via Supabase Auth (Google/Magic Link)
2. On first login, create user in your MongoDB via Express API
3. Use Supabase JWT token for API calls to your backend
4. Your Express middleware validates the Supabase token

---

## Page Structure

1. **Landing Page** (`/`) - Hero, features, CTA to sign in
2. **Auth Pages** (`/login`) - Google + Magic Link options
3. **Dashboard** (`/brain`) - Main masonry grid with all content
4. **Add Resource** (modal) - URL input + AI analysis
5. **Search Results** (`/brain?search=...`) - Semantic search results
6. **Shared Brain** (`/shared/:hash`) - Public read-only view
7. **Settings** (`/settings`) - Account, preferences

---

## Implementation Phases

**Phase 1: Foundation**
- Set up design system with purple/lavender theme
- Implement Supabase Auth (Google + Magic Link)
- Create landing page with hero section
- Build responsive layout structure

**Phase 2: Core Features**
- Dashboard with masonry grid
- Connect to Express backend API
- Add resource flow with AI analysis
- Infinite scroll with React Query caching

**Phase 3: Search & Polish**
- Semantic search integration
- Skeleton loading animations
- Blur-in image loading
- All micro-interactions with Framer Motion

**Phase 4: Sharing & Extras**
- Share brain functionality
- Tags sidebar and filtering
- Settings page
- Final polish and responsive fixes

