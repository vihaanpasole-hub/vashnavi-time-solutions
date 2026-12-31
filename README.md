# Vaishnavi Time Solutions for Vercel

This version serves public pages and uses Node.js functions for the admin API. Supabase contains the products, categories, brands, enquiries and admin allowlist.

## Deploy
1. Extract this folder and put its contents at the root of a GitHub repository.
2. Import the repository in Vercel. Choose Other as the framework preset. The included vercel.json sets public as the output directory. No build command or dependencies are required.
3. Deploy, then visit /admin.html and sign in with your existing administrator email and password.

The included Supabase URL and publishable key are public client settings. They are already configured for your database. Never substitute a service role key. Optional server overrides are SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. If moving to a different database, also update public/config.js.

Admin sessions use HTTP-only, SameSite=Strict cookies with Secure enabled on Vercel. Each admin API request verifies the Supabase user and checks public.vts_admins. Database row-level security remains enforced using that user's token. Sessions expire after 15 minutes without requests and may also require sign-in when the underlying Supabase token expires. Logout clears the cookie and requests Supabase session revocation.

## Local use
Use Node.js 22 or newer. Run npm start or node server.js. Open http://127.0.0.1:3000. Run npm test for the server access checks.

## Included checks
The API tests cover missing authentication, denied admin membership, cookie attributes, invalid origins, disallowed writes and logout. Node API tests use a simulated Supabase response. A successful password login on Vercel has not been tested. The current ChatGPT Site continues to use its existing direct Supabase admin login.

The supplied JPG is used unchanged for the logo and favicon. Public product and brand data is readable by design. Enquiries and admin membership remain restricted by database policies.

Reference documentation
- https://vercel.com/docs/functions/runtimes/node-js
- https://vercel.com/docs/project-configuration
- https://supabase.com/docs/guides/database/postgres/row-level-security

## Software downloads
Open Software in the admin panel to add, edit or delete download entries. Supply a public HTTPS link to the software file or its download page, plus optional version, platform and description. The software installers remain at that URL. Only their metadata and links are stored in Supabase. The public page is /downloads.html.
migration-software.sql has already been applied to the current Supabase project.

## Live website
Public website https://vaishnavi-time-solutions.vercel.app/
Downloads https://vaishnavi-time-solutions.vercel.app/downloads.html
Admin https://vaishnavi-time-solutions.vercel.app/admin.html

The Vercel project is connected to vihaanpasole-hub/vashnavi-time-solutions, production branch main. The software installers are not uploaded to GitHub. Download entries use the links entered by an administrator.
