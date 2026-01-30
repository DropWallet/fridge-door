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

7. **Create the image bucket** (required for “+ Image” cards) (required for “+ Image” cards; otherwise you’ll get “bucket not found”):
   - In the sidebar click **Storage**.
   - Click **New bucket**.
   - **Name:** `card-images` (exactly).
   - Turn **Public bucket** **ON** (so image URLs work).
   - Click **Create bucket**.
   - Open the `card-images` bucket → **Policies** → **New policy**.  
     Allow **Authenticated** (and/or **anon**) to **INSERT** and **SELECT**, or use a template like “Allow all” for this bucket so the app can upload and read images.

---

8. **(Drawing tool)** To allow path/drawing cards, run `supabase/add-path-card-type.sql` in the SQL Editor (adds `'path'` to the cards type check).

If cards don’t persist or don’t sync across tabs, check the browser console for Supabase errors and confirm steps 2–4 are done.  
If image upload fails with “bucket not found”, complete step 7 and ensure the bucket name is exactly `card-images`.
