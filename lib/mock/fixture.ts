import type { StudyNote } from "@/lib/ast/types";

// ─── Full fixture: JWT Authentication (exercises every block type) ─────────────

export const FIXTURE_AST: StudyNote = {
  type: "study_note",
  title: "JWT Authentication",
  subject: "Web Security",
  level: "intermediate",
  summary: [
    { type: "text", value: "How JSON Web Tokens enable stateless auth — and why refresh tokens, Redis blacklists, and token rotation matter for production systems." },
  ],
  sections: [
    // ── Section 1: Core Concepts ──────────────────────────────────────────────
    {
      type: "section",
      id: "core-concepts",
      title: "Core Concepts",
      intro: [
        { type: "text", value: "JWT is a compact, self-contained format for securely transmitting claims as a signed JSON object." },
      ],
      blocks: [
        {
          type: "concept",
          importance: "high",
          title: "JSON Web Token (JWT)",
          summary: [
            { type: "text", value: "A signed token consisting of three Base64URL-encoded parts: " },
            { type: "bold", children: [{ type: "text", value: "header" }] },
            { type: "text", value: ", " },
            { type: "bold", children: [{ type: "text", value: "payload" }] },
            { type: "text", value: ", and " },
            { type: "bold", children: [{ type: "text", value: "signature" }] },
            { type: "text", value: ". The server verifies the signature without consulting a database." },
          ],
          keyPoints: [
            [{ type: "text", value: "Stateless — no server-side session storage needed" }],
            [
              { type: "text", value: "Payload is " },
              { type: "bold", children: [{ type: "text", value: "encoded, not encrypted" }] },
              { type: "text", value: " — never store secrets inside" },
            ],
            [{ type: "text", value: "Self-contained — contains all info needed to verify the token" }],
          ],
          examples: [
            [{ type: "inline_code", value: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyXzEyMyJ9.SflKxwRJ..." }],
          ],
        },
        {
          type: "definition",
          term: "Claims",
          meaning: [
            { type: "text", value: "Statements about an entity (typically the user) encoded in the JWT payload. Standard claims include " },
            { type: "inline_code", value: "sub" },
            { type: "text", value: " (subject), " },
            { type: "inline_code", value: "exp" },
            { type: "text", value: " (expiry), and " },
            { type: "inline_code", value: "jti" },
            { type: "text", value: " (unique token ID)." },
          ],
          aka: ["assertions", "attributes"],
        },
        {
          type: "definition",
          term: "Refresh Token",
          meaning: [
            { type: "text", value: "A long-lived credential used " },
            { type: "italic", children: [{ type: "text", value: "only" }] },
            { type: "text", value: " to obtain a new access token without re-authentication. Stored in an httpOnly cookie to prevent XSS access." },
          ],
          aka: ["sliding session token"],
        },
        {
          type: "callout",
          variant: "warning",
          title: "Never store JWTs in localStorage",
          body: [
            { type: "text", value: "localStorage is accessible to any script on the page. A single " },
            { type: "inline_code", value: "XSS" },
            { type: "text", value: " vulnerability can exfiltrate every stored token silently." },
          ],
        },
      ],
    },

    // ── Section 2: Token Lifecycle ────────────────────────────────────────────
    {
      type: "section",
      id: "token-lifecycle",
      title: "Token Lifecycle",
      blocks: [
        {
          type: "process_steps",
          title: "Auth Flow",
          steps: [
            {
              title: "Login",
              detail: [
                { type: "text", value: "User submits credentials. Server validates and issues both a short-lived " },
                { type: "bold", children: [{ type: "text", value: "access token" }] },
                { type: "text", value: " (~15 min) and a long-lived " },
                { type: "bold", children: [{ type: "text", value: "refresh token" }] },
                { type: "text", value: " (days–weeks)." },
              ],
            },
            {
              title: "Authenticated request",
              detail: [
                { type: "text", value: "Client attaches the access token via " },
                { type: "inline_code", value: "Authorization: Bearer <token>" },
                { type: "text", value: ". The server verifies the signature — no DB lookup." },
              ],
            },
            {
              title: "Token expiry → silent refresh",
              detail: [
                { type: "text", value: "Client sends the refresh token to " },
                { type: "inline_code", value: "/auth/refresh" },
                { type: "text", value: ". Server issues a new access token and optionally rotates the refresh token." },
              ],
            },
            {
              title: "Logout / explicit revocation",
              detail: [
                { type: "text", value: "Refresh token's " },
                { type: "inline_code", value: "jti" },
                { type: "text", value: " is added to a Redis denylist. All future refresh attempts with that token are rejected." },
              ],
            },
          ],
        },
        {
          type: "comparison",
          title: "Access Token vs Refresh Token",
          left:  { label: "Access Token" },
          right: { label: "Refresh Token" },
          rows: [
            {
              attribute: "Lifetime",
              left:  [{ type: "text", value: "~15 minutes" }],
              right: [{ type: "text", value: "days – weeks" }],
              winner: "left",
            },
            {
              attribute: "Sent on",
              left:  [{ type: "text", value: "every API call" }],
              right: [{ type: "text", value: "only /auth/refresh" }],
              winner: "right",
            },
            {
              attribute: "Storage",
              left:  [{ type: "text", value: "memory / JS var" }],
              right: [{ type: "text", value: "httpOnly cookie" }],
              winner: "right",
            },
            {
              attribute: "Revocable",
              left:  [{ type: "text", value: "only by expiry" }],
              right: [{ type: "text", value: "yes, via denylist" }],
              winner: "right",
            },
          ],
        },
        {
          type: "table",
          title: "Token Storage Options",
          columns: [
            { label: "Location",     align: "left" },
            { label: "XSS risk",     align: "center" },
            { label: "CSRF risk",    align: "center" },
            { label: "Recommended", align: "center" },
          ],
          rows: [
            [
              [{ type: "inline_code", value: "localStorage" }],
              [{ type: "text", value: "High" }],
              [{ type: "text", value: "None" }],
              [{ type: "text", value: "✗" }],
            ],
            [
              [{ type: "inline_code", value: "sessionStorage" }],
              [{ type: "text", value: "High" }],
              [{ type: "text", value: "None" }],
              [{ type: "text", value: "✗" }],
            ],
            [
              [{ type: "text", value: "httpOnly cookie" }],
              [{ type: "text", value: "None" }],
              [{ type: "text", value: "Medium" }],
              [{ type: "text", value: "✓ (+ SameSite)" }],
            ],
            [
              [{ type: "text", value: "Memory only" }],
              [{ type: "text", value: "Low" }],
              [{ type: "text", value: "None" }],
              [{ type: "text", value: "✓ for access token" }],
            ],
          ],
        },
      ],
    },

    // ── Section 3: Redis Blacklist ────────────────────────────────────────────
    {
      type: "section",
      id: "redis-blacklist",
      title: "Redis Blacklist",
      blocks: [
        {
          type: "concept",
          importance: "normal",
          title: "Token Blacklisting with Redis",
          summary: [
            { type: "text", value: "Store revoked token IDs (" },
            { type: "inline_code", value: "jti" },
            { type: "text", value: ") in Redis with a TTL equal to the token's remaining validity. On each request, check Redis before trusting the token." },
          ],
          keyPoints: [
            [
              { type: "inline_code", value: "SET jti:<id> 1 EX <ttl>" },
              { type: "text", value: " — O(1) write at logout time" },
            ],
            [
              { type: "inline_code", value: "EXISTS jti:<id>" },
              { type: "text", value: " — O(1) read on every protected request" },
            ],
            [{ type: "text", value: "Entries auto-expire — zero manual cleanup" }],
          ],
        },
        {
          type: "code",
          language: "typescript",
          caption: "JWT blacklist middleware (Express)",
          lineNumbers: true,
          source: `import { redis } from "./redis";
import { verifyToken } from "./auth";

export async function jwtBlacklistMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Missing token" });

  const payload = verifyToken(token);
  const isBlacklisted = await redis.exists(\`jti:\${payload.jti}\`);

  if (isBlacklisted) {
    return res.status(401).json({ error: "Token revoked" });
  }

  req.user = payload;
  next();
}`,
        },
        {
          type: "key_points",
          title: "Trade-offs to consider",
          variant: "numbered",
          items: [
            [{ type: "text", value: "Adds one Redis round-trip per request — co-locate Redis on the same network" }],
            [{ type: "text", value: "Redis down = auth down — decide failopen vs failclosed per your risk model" }],
            [{ type: "text", value: "Short-lived tokens only (no blacklist) is simpler, but logout propagates slowly" }],
          ],
        },
        {
          type: "callout",
          variant: "tip",
          title: "Single-use rotation",
          body: [
            { type: "text", value: "On every refresh, issue a new refresh token and blacklist the old one. If the old token is used again (replay attack), immediately revoke the entire token family." },
          ],
        },
      ],
    },

    // ── Section 4: Self-check ─────────────────────────────────────────────────
    {
      type: "section",
      id: "self-check",
      title: "Self-Check",
      intro: [
        { type: "text", value: "Test your understanding before moving on." },
      ],
      blocks: [
        {
          type: "quiz",
          question: [
            { type: "text", value: "Why should you store the " },
            { type: "inline_code", value: "jti" },
            { type: "text", value: " in Redis with a TTL instead of a permanent entry?" },
          ],
          answer: [
            { type: "text", value: "Because once the token's natural expiry passes, the " },
            { type: "inline_code", value: "jti" },
            { type: "text", value: " entry is useless — the token is already invalid. Setting TTL = remaining validity means Redis automatically purges the entry, saving memory and avoiding unbounded growth of the denylist." },
          ],
          hint: "Think about what happens to a blacklisted token after its expiry.",
        },
        {
          type: "quiz",
          question: [
            { type: "text", value: "A user logs out. An attacker who stole their access token tries to use it 10 minutes later (within the 15 min lifetime). Will the blacklist stop them?" },
          ],
          answer: [
            { type: "text", value: "No — the blacklist only tracks refresh tokens, not access tokens. Access tokens are validated by signature alone. This is why short access-token lifetimes (15 min or less) are critical: they limit the window of misuse after logout." },
          ],
        },
        {
          type: "example",
          caption: "Token rotation replay attack",
          body: [
            { type: "text", value: "Attacker captures refresh token RT₁. User refreshes legitimately: RT₁ → RT₂. Attacker tries RT₁ again → server detects reuse of a revoked token → entire token family revoked → user must re-login. Attacker gains nothing." },
          ],
        },
        {
          type: "summary",
          title: "Key Takeaways",
          points: [
            [
              { type: "text", value: "Keep access tokens " },
              { type: "bold", children: [{ type: "text", value: "short-lived" }] },
              { type: "text", value: " (≤15 min) and refresh tokens " },
              { type: "bold", children: [{ type: "text", value: "revocable via Redis" }] },
            ],
            [
              { type: "text", value: "Store access tokens in memory; store refresh tokens in " },
              { type: "inline_code", value: "httpOnly" },
              { type: "text", value: " cookies" },
            ],
            [
              { type: "text", value: "Use " },
              { type: "bold", children: [{ type: "text", value: "single-use token rotation" }] },
              { type: "text", value: " — reuse of a revoked refresh token should kill the entire family" },
            ],
            [
              { type: "text", value: "The blacklist TTL should equal the token's remaining validity — not forever, not fixed" },
            ],
          ],
          takeaway: [
            { type: "text", value: "JWT statelessness is a performance win, but you still need a thin revocation layer for security-sensitive operations." },
          ],
        },
      ],
    },
  ],
};

// ─── Markdown fixture (server-emitted equivalent) ─────────────────────────────

export const FIXTURE_MARKDOWN = `# JWT Authentication
_Web Security · Intermediate_

How JSON Web Tokens enable stateless auth — and why refresh tokens, Redis blacklists, and token rotation matter for production systems.

## Core Concepts

JWT is a compact, self-contained format for securely transmitting claims as a signed JSON object.

### JSON Web Token (JWT)

A signed token consisting of three Base64URL-encoded parts: **header**, **payload**, and **signature**. The server verifies the signature without consulting a database.

- Stateless — no server-side session storage needed
- Payload is **encoded, not encrypted** — never store secrets inside
- Self-contained — contains all info needed to verify the token

**Claims** — Statements about an entity encoded in the JWT payload. Standard claims include \`sub\`, \`exp\`, and \`jti\`.

**Refresh Token** — A long-lived credential used *only* to obtain a new access token without re-authentication.

> **Warning: Never store JWTs in localStorage**
> A single \`XSS\` vulnerability can exfiltrate every stored token silently.

## Token Lifecycle

**Auth Flow**

1. **Login** — Server validates credentials and issues a short-lived access token and long-lived refresh token.
2. **Authenticated request** — Client sends \`Authorization: Bearer <token>\`. No DB lookup needed.
3. **Token expiry → silent refresh** — Client calls \`/auth/refresh\` to get a new access token.
4. **Logout / explicit revocation** — Refresh token's \`jti\` is added to Redis denylist.

| Attribute | Access Token | Refresh Token |
|---|---|---|
| Lifetime | ~15 minutes | days – weeks |
| Sent on | every API call | only /auth/refresh |
| Storage | memory / JS var | httpOnly cookie |
| Revocable | only by expiry | yes, via denylist |

## Redis Blacklist

### Token Blacklisting with Redis

Store revoked token IDs (\`jti\`) in Redis with a TTL equal to the token's remaining validity.

- \`SET jti:<id> 1 EX <ttl>\` — O(1) write at logout time
- \`EXISTS jti:<id>\` — O(1) read on every protected request
- Entries auto-expire — zero manual cleanup

\`\`\`typescript
const isBlacklisted = await redis.exists(\`jti:\${payload.jti}\`);
if (isBlacklisted) return res.status(401).json({ error: "Token revoked" });
\`\`\`

## Self-Check

**Q:** Why store \`jti\` in Redis with a TTL?
**A:** Once the token's natural expiry passes, the \`jti\` is useless. TTL = remaining validity means Redis auto-purges the entry.

**Q:** Does the blacklist stop a stolen access token after logout?
**A:** No — access tokens are validated by signature alone. Short lifetimes (≤15 min) limit the window of misuse.

### Key Takeaways

1. Keep access tokens **short-lived** (≤15 min) and refresh tokens **revocable via Redis**
2. Store access tokens in memory; store refresh tokens in \`httpOnly\` cookies
3. Use **single-use token rotation** — reuse of a revoked refresh token kills the entire family
4. Blacklist TTL should equal the token's remaining validity

_JWT statelessness is a performance win, but you still need a thin revocation layer for security-sensitive operations._
`;
