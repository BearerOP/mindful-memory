

# Connect Frontend to Local Express.js Backend

## Overview
Connect the Lovable frontend to your local Express.js backend running on `localhost:3000`. The main challenge is bridging Supabase Auth (Google/Magic Link) with your Express JWT-based authentication.

## Current Situation

**Your Express Backend:**
- Uses JWT with username/password auth (`/v1/user/login`, `/v1/user/register`)
- MongoDB for storage, Qdrant for vector search, Cohere for embeddings
- Expects `Authorization: Bearer <JWT>` header

**Lovable Frontend:**
- Uses Supabase Auth (Google OAuth + Magic Link)
- Returns Supabase JWT tokens via `session.access_token`
- API client already points to `http://localhost:3000` by default

## Authentication Bridge Strategy

Since your backend uses its own JWT auth system, we have two options:

### Option A: Modify Express Backend (Recommended)
Add a new endpoint to your Express backend that accepts Supabase JWT tokens and creates/returns your internal JWT.

**New endpoint needed in your Express backend:**
```javascript
// POST /v1/user/supabase-auth
// Accepts Supabase user info, creates user if needed, returns your JWT
UserRouter.post("/supabase-auth", async (req, res) => {
  const { email, supabaseId } = req.body;
  // Find or create user, return your JWT token
});
```

### Option B: Add Username/Password UI (Fallback)
Add traditional login/register forms to the frontend that work with your existing Express auth.

---

## Implementation Plan

### Step 1: CORS Configuration Check
Ensure your Express backend allows requests from the Lovable preview URL:
```javascript
// In your Express index.ts
app.use(cors({
  origin: [
    'https://secondbrain-fe.vercel.app', 
    'http://localhost:5173',
    'https://id-preview--fac48524-3e2f-4c80-94c6-2f03bdf252c4.lovable.app'  // Add Lovable preview
  ]
}))
```

### Step 2: Bridge Supabase Auth to Express JWT
Update `AuthContext.tsx` to sync Supabase users with your Express backend on sign-in:
- When user signs in via Supabase (Google/Magic Link)
- Call your Express backend to create/get user and retrieve JWT
- Store the Express JWT for API calls

### Step 3: Wire Up AddResourceModal
Connect the `handleSave()` function in `AddResourceModal.tsx` to actually call your Express API:
- Use `contentApi.create()` with proper token
- Invalidate React Query cache to refresh content grid

### Step 4: Wire Up Content Grid
Remove mock data fallback and use real API:
- Update `useContent.ts` to always call your Express backend
- Handle loading and error states

### Step 5: Add Edit/Delete Functionality
Connect the dropdown menu actions in `ContentCard.tsx` to your Express API.

---

## Technical Details

### Files to Modify

| File | Changes |
|------|---------|
| `src/contexts/AuthContext.tsx` | Add Express backend sync, store Express JWT |
| `src/lib/api.ts` | Add Supabase auth sync endpoint |
| `src/components/brain/AddResourceModal.tsx` | Connect to real API |
| `src/hooks/useContent.ts` | Remove mock data, use real API |
| `src/components/brain/ContentCard.tsx` | Add edit/delete handlers |
| `src/pages/Brain.tsx` | Pass refetch to modal for cache invalidation |

### New Auth Flow

```text
User clicks "Sign in with Google"
        │
        ▼
Supabase handles OAuth
        │
        ▼
User signed in (Supabase JWT)
        │
        ▼
Frontend calls POST /v1/user/supabase-auth
with { email, supabaseId }
        │
        ▼
Express creates/finds user, returns Express JWT
        │
        ▼
Store Express JWT in AuthContext
        │
        ▼
Use Express JWT for all /v1/content API calls
```

### Backend Changes Needed (on your side)
Add to your `UserRouter.ts`:
```typescript
UserRouter.post("/supabase-auth", async (req, res) => {
  try {
    const { email, supabaseId } = req.body;
    
    let user = await UsersModel.findOne({ username: email });
    
    if (!user) {
      // Auto-create user from Supabase auth
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashPass = await bcrypt.hash(randomPassword, 10);
      user = await UsersModel.create({
        username: email,
        password: hashPass,
        supabaseId: supabaseId // optional field to track
      });
    }
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET!);
    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: "Auth sync failed" });
  }
});
```

---

## Prerequisites Before Implementation

1. **Start your Express backend locally** on port 3000
2. **Add the Lovable preview URL to your CORS origins** in Express
3. **Add the `/v1/user/supabase-auth` endpoint** to your backend (or let me know if you prefer Option B with username/password forms)

Would you like me to proceed with Option A (Supabase-to-Express bridge) or Option B (add traditional login forms)?

