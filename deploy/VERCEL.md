# Yoru on Vercel Hobby and Supabase Free

Keep the original Tailscale instance until you have verified the new site. The cloud login page is internet reachable. Only the configured owner can load the reader and synced state. Free quotas apply and inactive projects can pause.

1. Create a dedicated free Supabase project. In Authentication disable new user signups and anonymous access. In Users use Add user → Create new user with auto-confirm enabled, a lowercase email and a unique password of 16–64 ASCII characters. This is separate from the database password. Keep the email provider enabled.
2. Run deploy/cloud.sql once in SQL Editor. It requires exactly one confirmed account. Check that yoru_state has one row and RLS is enabled. Keep the Data API enabled.
3. From Connect or Settings copy the project URL without a trailing slash and the publishable key. Never use a secret or service role key. For optional progress import follow the section below before signing in on Vercel.
4. Push the included files alongside server.mjs on GitHub. Import that repository at https://vercel.com/new using Other, root directory ./ and the default settings from vercel.json. Set only these Production environment variables before deploying, with no surrounding quotes.

| Variable | Value |
| --- | --- |
| SUPABASE_URL | https://PROJECTREF.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | sb_publishable_… |
| YORU_EMAIL | Lowercase owner email |

5. Deploy. In a private browser check that / shows Sign in and /api/state returns HTTP 401 before login. Sign in with the Auth password. Save a favorite and use Insights → Sync now. Verify on iPhone Safari using the new domain, then add it to Home Screen. If the session expires, reload and sign in again. No Tailscale connection is needed on this domain.

## Optional one-time transfer

Use Sync now on the old site first. In Windows PowerShell from the repository root, run these lines after checking the URL belongs to your project. Use the new Auth password at the hidden prompt.

~~~powershell
$env:SUPABASE_URL = Read-Host "Supabase project URL"
$env:SUPABASE_PUBLISHABLE_KEY = Read-Host "Publishable key"
$env:YORU_EMAIL = Read-Host "Owner email"
$cred = Get-Credential -UserName $env:YORU_EMAIL -Message "Supabase Auth owner password"
if ($cred) { $cred.GetNetworkCredential().Password | node deploy/import-progress.mjs }
Remove-Variable cred
~~~

Only synced state is copied into an unused cloud row. The two databases then operate independently. Files, local Komga access and device permissions stay local. New catalog additions refresh on demand per warm instance. Large pages may exceed Vercel response limits and publisher availability varies.

Run npm test for local checks. The cloud test uses simulated responses. The empty static output keeps the reader behind the function. Keep the public folder in the function bundle and never select it as the Vercel output directory. Verify real Supabase and Vercel as described above.
