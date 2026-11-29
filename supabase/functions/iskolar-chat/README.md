# iskolar-chat (chatbot backend)

Supabase Edge Function. The app sends the conversation here; the function reads courses, colleges,
programs, scholarships and the student's profile from Supabase, asks Gemini to answer **only from that
data**, checks every recommended id against the database, and returns the reply plus tappable cards.

## Deploy (once)

```bash
# Run the CLI with npx (global npm installs of the Supabase CLI are not supported)
npx supabase login
npx supabase link --project-ref <your-project-ref>

# The Gemini key is a SERVER secret. Never put it in .env or an EXPO_PUBLIC_ variable:
# anything EXPO_PUBLIC_ is bundled into the app and can be extracted.
npx supabase secrets set GEMINI_API_KEY=<your key from Google AI Studio>

# Optional. Defaults to gemini-3.8-flash. Google retires models often, so check
# https://ai.google.dev/gemini-api/docs/models and change this without redeploying code:
npx supabase secrets set GEMINI_MODEL=gemini-3.8-flash

npx supabase functions deploy iskolar-chat
```

Redeploy (`npx supabase functions deploy iskolar-chat`) after editing `index.ts`. Secret changes apply
without a redeploy. Logs: Supabase Dashboard -> Edge Functions -> iskolar-chat -> Logs.

## Requirements already met by your app
The function reads as the signed-in student, so row-level security applies. Signed-in users must be able to
SELECT `courses`, `colleges`, `college_programs`, `scholarships`, `scholarship_courses`, and their own row
in `profiles`. The app already reads all of these.

## How "everything comes from Supabase" is enforced
1. The prompt gives Gemini only the database rows and forbids outside facts. No web search / grounding tool is enabled.
2. Recommendations are ids. The server drops any id that is not a real row of that type, any duplicate,
   and any scholarship whose deadline has passed.
3. Card title, subtitle, match % and the page it opens come from the database row, not from Gemini's text.

The chat text itself is written by Gemini under rule 1. That is strong but not mathematically airtight,
so keep the rule in the system prompt and spot-check answers after you edit the data model.

## Notes
- The whole catalog is sent with each message. Fine for hundreds of rows; if it grows to thousands,
  pre-filter in `catalogText()` (for example by the student's strongest RIASEC types).
- No per-user rate limit yet. Add one before a public launch to cap Gemini cost.
