# Admin API access

## Local development account

For local development, create a new admin account interactively from the backend folder with `npm run admin:create`. The command only runs when `NODE_ENV=development`, prompts for an email and display name, masks password input, requires a 12-character minimum and confirmation, and refuses to overwrite an existing account. It stores a bcrypt hash and grants only the `admin` role. Do not use this command with production database credentials.

## Authorization

The admin API is protected by both `JwtAuthGuard` and `RolesGuard` and requires the `admin` role claim. The public registration endpoint and the self-service role editor do not permit assigning `admin`.

## Bootstrap an administrator

There is intentionally no public admin signup or role-grant endpoint. Have an authorized database operator provision an account that has already been created through the normal account process:

1. Confirm the account identity with the administrator through a separate trusted channel.
2. Back up the database and connect using the approved production database access procedure.
3. Run a parameterized update on `app_auth_users` for the verified email, setting `role` to `admin` and `roles` to the JSON array `["admin"]`. Confirm exactly one row was updated before committing.
4. The administrator signs in through the admin app with that account. The login response must include `admin` in its role claims.
5. To revoke access, restore that account's approved non-admin role array. Existing access tokens may remain valid until their short access-token expiry; revoke/rotate sessions through the approved incident procedure if immediate revocation is required.

Do not put database credentials in the frontend, shell history, chat, or this repository. Do not grant admin through public registration, normal account role updates, or client-side state.

## Available read-only routes

- `GET /api/admin/overview` — protected aggregate metrics and seven-day user/listing counts.
- `GET /api/admin/listings?page=1&limit=20&type=shared&search=lekki` — protected, paginated listing summaries. Page size is capped at 100. The response omits contact details, street addresses, images, and verification documents.

These routes are read-only. Moderation, document review/download, wallet adjustments, user management, support inbox, and audit history are not implemented here. Add each only with server-side validation, authorization, privacy controls, and audit logging.
