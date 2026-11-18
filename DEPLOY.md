# Deployment

Branch: `main`. Commit scoped changes and fast-forward the writable `origin/main` after tests pass.

Where: not set. The repository documents local development, and no Fume project or connected repository was found in the checked Vercel team or Launchpad registry. Do not create a production project implicitly.

Check: `node --test scripts/sign-out-plan.test.mjs` for the sign-out cleanup; verify `origin/main` equals the committed HEAD after pushing. No deployed endpoint check is established.
