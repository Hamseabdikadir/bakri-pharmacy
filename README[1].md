# Bakri Pharmacy starter website

## Setup
1. Open `app.js`.
2. Replace `PASTE_YOUR_PROJECT_URL_HERE` with your Supabase Project URL (for example `https://xxxx.supabase.co`, without `/rest/v1/`).
3. Replace `PASTE_YOUR_PUBLISHABLE_KEY_HERE` with your Supabase publishable key.
4. Upload `index.html`, `styles.css`, and `app.js` to your GitHub repository.
5. Enable Supabase Authentication email/password sign-in and create a user account in Supabase Authentication.
6. Deploy the GitHub repository with Vercel.

## Important limitations
This is a starter build, not a fully production-hardened pharmacy system. The current SQL policies are broad for authenticated users and do not yet enforce separate Admin/Staff permissions. The sale workflow uses multiple client requests and should be replaced with a database transaction/RPC before production. CSV export opens in Excel; it is not a full database backup. Configure automated server-side backups and test restore procedures.
Never place a Supabase Secret/service_role key in browser code.
