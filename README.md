# 13th Floor — starter project

A mobile-first 2D mystery quest game prototype for Telegram Mini App, built with React, TypeScript, Vite and Supabase.

## Included
- Vertical 9:16-friendly responsive interface
- RU / EN language switch
- First-floor story scene and quest checklist
- Choice-driven dialogue prototype
- Supabase client setup via environment variables
- Initial PostgreSQL schema and Row Level Security policies
- Telegram WebApp SDK bootstrap (optional)

## Run locally
1. Install Node.js 20+
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill in Supabase values
4. `npm run dev`

## Supabase setup
Open Supabase SQL Editor and run `supabase/migrations/0001_initial_schema.sql`.

For local preview without Supabase credentials, the game uses demo mode and stores prototype progress in localStorage. Do not treat demo-mode data as secure or persistent across devices.

## Telegram Mini App
Set the Telegram bot's Mini App URL to your deployed HTTPS URL. Configure the bot through BotFather. The app reads Telegram WebApp init data for UI integration, but production authentication must verify `initData` server-side (for example with a Supabase Edge Function) before trusting Telegram identity.

## Security notes
- Never put a Supabase service-role key in frontend environment variables.
- Keep RLS enabled.
- Validate quest completion and floor unlocking on a trusted server/Edge Function in production.
- Account linking between Telegram, Google and Apple must be designed explicitly to avoid duplicate player profiles.

## Planned next steps
1. Configure Supabase project and secrets.
2. Implement server-side Telegram identity verification.
3. Move quest completion and branch state transitions into Edge Functions / RPC.
4. Add authored scenes, character portraits, sound and original artwork.
5. Build the remaining twelve floors and endings.
6. Wrap the web game for iOS/Android and configure native Sign in with Apple / Google flows.
