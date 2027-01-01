# Authentication

## Account lifecycle

Email and password authentication uses Supabase Auth. When confirmation is required, signup displays a message and waits for the email link. The callback exchanges the code or verifies the token and accepts only the application’s workspace or password-reset destination.

The server verifies the user before provisioning a default workspace. A private provisioning record makes this operation idempotent. Existing users are marked provisioned during the migration, so deliberately deleted workspaces are never recreated on login.

## Sessions

The Next.js proxy refreshes Supabase session cookies. Protected pages verify the session, while API handlers independently verify identity and return JSON errors. Every workspace operation checks ownership before using the service role.

Password recovery uses the same callback with a fixed reset destination. Invalid and expired links return to sign-in with a clear message. Session verification failures show a retry state.

## Deployment settings

Set the Supabase Site URL to the deployed origin. Allow the exact callback URLs for the deployed origin and local development. Configure email delivery and templates for confirmation and recovery. Preview origins need explicit allowlist entries if they are used for authentication tests.

Review the [deployment guide](deployment.md) and test with a dedicated account. Email delivery and provider configuration must be verified in the target project.

## Verified session flow

A production HTTP smoke test used two newly created, pre-confirmed test accounts. Password sign-in, protected access, workspace management, upload, duplicate detection, cross-account denial and cleanup passed. Confirmation and recovery email delivery still require an authorised mailbox. The [evaluation guide](evaluation.md#signed-in-production-smoke) describes the check.
