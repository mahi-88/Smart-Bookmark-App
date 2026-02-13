# Smart Bookmark App

A modern, production-ready bookmark management application built with Next.js, TypeScript, Supabase, and Tailwind CSS. Features real-time synchronization across multiple browser tabs using Supabase Realtime.

## 🎯 Features

- **Google OAuth Authentication** - Secure authentication using Supabase Auth
- **Bookmark Management** - Add, view, and delete bookmarks
- **Real-Time Updates** - Changes sync instantly across all open browser tabs
- **User Isolation** - Row Level Security ensures users only see their own bookmarks
- **Modern UI** - Dark, professional SaaS-style interface
- **Production Ready** - Fully deployable on Vercel

## 🏗️ Architecture

### Tech Stack

- **Next.js 14** (App Router) - React framework with server-side rendering
- **TypeScript** - Type-safe development
- **Supabase** - Backend as a Service
  - Authentication (Google OAuth)
  - PostgreSQL Database
  - Realtime subscriptions
- **Tailwind CSS** - Utility-first CSS framework

### Project Structure

```
/app
  /login          # Login page with Google OAuth
  /dashboard      # Main dashboard with bookmark management
  layout.tsx      # Root layout
  page.tsx        # Home page (redirects to login/dashboard)
  globals.css     # Global styles
/lib
  supabaseClient.ts    # Supabase client configuration
  database.types.ts    # TypeScript types for database
/components
  BookmarkForm.tsx     # Form component for adding bookmarks
  BookmarkList.tsx     # List component with real-time updates
```

### Key Components

1. **Authentication Flow**
   - Login page handles Google OAuth via Supabase
   - Session persistence across page refreshes
   - Protected routes redirect unauthenticated users

2. **Bookmark Management**
   - Form validation (URL format, required fields)
   - Optimistic UI updates with loading states
   - Error handling with user-friendly messages

3. **Real-Time Synchronization**
   - Uses Supabase Realtime subscriptions
   - Filters by `user_id` to ensure privacy
   - Proper cleanup on component unmount
   - Handles INSERT, UPDATE, and DELETE events

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)
- A Google Cloud project for OAuth

### 1. Clone and Install

```bash
# Install dependencies
npm install
```

### 2. Supabase Setup

#### Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be fully provisioned

#### Create the Database Table

1. Go to the SQL Editor in your Supabase dashboard
2. Run the following SQL:

```sql
-- Create bookmarks table
create table bookmarks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  url text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table bookmarks enable row level security;

-- Policy: Users can view own bookmarks
create policy "Users can view own bookmarks"
on bookmarks for select
using (auth.uid() = user_id);

-- Policy: Users can insert own bookmarks
create policy "Users can insert own bookmarks"
on bookmarks for insert
with check (auth.uid() = user_id);

-- Policy: Users can delete own bookmarks
create policy "Users can delete own bookmarks"
on bookmarks for delete
using (auth.uid() = user_id);
```

#### Enable Realtime

1. Go to Database → Replication in your Supabase dashboard
2. Enable replication for the `bookmarks` table
3. This allows real-time subscriptions to work

### 3. Google OAuth Setup

#### Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth client ID"
5. Choose "Web application"
6. Add authorized redirect URIs:
   - For development: `http://localhost:3000`
   - For production: `https://your-domain.vercel.app`
   - Supabase callback: `https://[your-project-ref].supabase.co/auth/v1/callback`
7. Copy the Client ID and Client Secret

#### Configure Supabase Auth

1. In Supabase dashboard, go to Authentication → Providers
2. Enable Google provider
3. Enter your Google OAuth Client ID and Client Secret
4. Save the configuration

### 4. Environment Variables

1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://[your-project-ref].supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```

   You can find these in your Supabase dashboard under Settings → API.

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔒 Security Considerations

### Row Level Security (RLS)

The application uses Supabase Row Level Security to ensure data privacy:

- **Select Policy**: Users can only query bookmarks where `user_id` matches their authenticated user ID
- **Insert Policy**: Users can only insert bookmarks with their own `user_id`
- **Delete Policy**: Users can only delete bookmarks they own

This means even if a user tries to manipulate API calls, they cannot access other users' data.

### Authentication

- Uses Supabase Auth with secure session management
- JWT tokens are stored securely in HTTP-only cookies (handled by Supabase)
- OAuth redirects are validated by Supabase

### URL Validation

- Client-side validation ensures URLs start with `http://` or `https://`
- Prevents XSS attacks through malicious URLs
- Server-side validation via RLS policies provides additional security

## 🔄 Real-Time Implementation

### How It Works

1. **Subscription Setup**: When `BookmarkList` component mounts, it:
   - Fetches initial bookmarks
   - Creates a Supabase Realtime channel
   - Subscribes to `postgres_changes` events filtered by `user_id`

2. **Event Handling**:
   - **INSERT**: New bookmark appears in all open tabs instantly
   - **DELETE**: Deleted bookmark disappears from all tabs
   - **UPDATE**: Modified bookmark updates across all tabs

3. **Cleanup**: On component unmount or user logout:
   - Unsubscribes from auth state changes
   - Removes the Realtime channel
   - Prevents memory leaks

### Filtering

The realtime subscription uses a filter:
```typescript
filter: `user_id=eq.${user.id}`
```

This ensures users only receive updates for their own bookmarks, maintaining privacy even in the real-time layer.

## 🚢 Deployment to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and import your GitHub repository
2. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy

### 3. Update OAuth Redirect URIs

1. In Google Cloud Console, add your Vercel domain to authorized redirect URIs
2. In Supabase dashboard, the callback URL should already be configured correctly

### 4. Verify Deployment

- Test authentication flow
- Test bookmark CRUD operations
- Test real-time updates by opening multiple tabs

## 🐛 Troubleshooting

### Real-Time Not Working

1. **Check Realtime is enabled**: Go to Database → Replication in Supabase
2. **Check browser console**: Look for subscription errors
3. **Verify RLS policies**: Ensure policies allow the user to select their own bookmarks
4. **Check network**: Ensure WebSocket connections aren't blocked

### Authentication Issues

1. **Redirect URI mismatch**: Ensure Google OAuth redirect URIs match exactly
2. **Supabase callback**: Verify the Supabase callback URL is in Google's authorized list
3. **Environment variables**: Double-check `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Build Errors

1. **TypeScript errors**: Run `npm run build` locally to catch type errors
2. **Missing dependencies**: Ensure all packages in `package.json` are installed
3. **Environment variables**: Vercel needs environment variables set in the dashboard

## 📝 Code Quality

- **TypeScript**: Full type safety with proper interfaces
- **Error Handling**: Try-catch blocks with user-friendly error messages
- **Loading States**: Proper loading indicators for async operations
- **Cleanup**: Proper subscription cleanup to prevent memory leaks
- **Validation**: Client-side validation with server-side enforcement via RLS

## 🎨 Design System

The application uses a custom dark theme:

- **Background**: `#0F172A` (slate-900)
- **Card Background**: `#1E293B` (slate-800)
- **Primary**: `#6366F1` (indigo-500)
- **Primary Hover**: `#4F46E5` (indigo-600)
- **Text Primary**: `#F8FAFC` (slate-50)
- **Text Secondary**: `#94A3B8` (slate-400)
- **Delete**: `#EF4444` (red-500)

## 📄 License

This project is open source and available for personal and commercial use.

## 🤝 Contributing

This is a production implementation. For improvements:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

Built with ❤️ using Next.js, Supabase, and TypeScript
