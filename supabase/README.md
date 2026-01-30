# Supabase setup

**You must run SQL in Supabase** for boards, cards, and auth to work. Without it, create/join board and all card writes will fail (errors will appear in the browser console).

## Steps

1. **Create a project** at [supabase.com](https://supabase.com) and open the Dashboard.

2. **Enable Anonymous Auth**  
   **Authentication** → **Providers** → find **Anonymous Sign-Ins** → turn it **ON** and save.  
   (Required so the app can sign in anonymously and use RLS.)

3. **Run the schema SQL**  
   - Open **SQL Editor** in the sidebar.  
   - Click **New query**.  
   - Copy the **entire** contents of this repo’s `supabase/schema.sql`.  
   - Paste into the editor and click **Run** (or Cmd/Ctrl+Enter).  
   - You should see “Success. No rows returned.”  
   This creates `boards`, `board_members`, `cards`, RLS policies, and the `create_board` / `join_board` functions.

4. **Enable Realtime for cards**  
   **Database** → **Replication** (in the left menu).  
   Find the **`cards`** table and turn **Realtime** **ON**.  
   (Required for cross-tab / multi-device live updates.)

5. **Add env vars**  
   **Project Settings** → **API**: copy **Project URL** and the **anon public** key (not the secret key).  
   In the repo root, copy `.env.example` to `.env` and set:
   - `VITE_SUPABASE_URL=<Project URL>`
   - `VITE_SUPABASE_ANON_KEY=<anon public key>`

6. Restart the dev server (`npm run dev`) so it picks up `.env`.

7. (Optional, for image cards later) **Storage** → create a public bucket named `card-images`.

---

If cards don’t persist or don’t sync across tabs, check the browser console for Supabase errors and confirm steps 2–4 are done.
