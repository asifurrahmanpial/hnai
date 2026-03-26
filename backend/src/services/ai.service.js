const OpenAI = require('openai');

const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
});

const ALLOWED_SENTIMENTS = ['positive', 'negative', 'mixed', 'neutral'];

function stripJsonFences (raw) {
    if (!raw) return '';
    return String(raw)
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
}

const SYSTEM_PROMPT = `\
You are an expert at synthesizing online tech discussions into concise, \
neutral-leaning summaries for busy engineers.

You will receive a Hacker News story title and a numbered list of comments. \
Each comment line is formatted as:
  <number>. [depth:<n>] (<author>) <text>

depth:0 = top-level reply to the story
depth:1 = reply to a top-level comment
depth:2+ = deeper nested reply

Your task is to analyse the discussion and return a JSON object. \
Respond with NOTHING except the JSON — no prose, no markdown, no code fences.

The JSON must match this exact schema:
{
  "summary":   string,   // 2-3 sentences, plain English, past tense
  "keyPoints": string[], // 3-5 items, each a single crisp sentence
  "sentiment": "positive" | "negative" | "mixed" | "neutral",
  "themes":    string[]  // 2-4 recurring topics or technologies mentioned
}

Guidance for each field
───────────────────────
summary
  • Describe what the community discussed and what conclusions (if any) emerged.
  • Do NOT simply restate the title. Focus on the reaction and debate.
  • Plain English, no jargon unless unavoidable. Target a non-expert reader.
  • 40-70 words is ideal.

keyPoints
  • Each point should represent a distinct insight, concern, or viewpoint
    that appeared in multiple comments or was particularly well-argued.
  • Prefer depth:0 comments for top-level opinions; use deeper comments only
    if they introduce a meaningfully different angle.
  • Start each point with a verb: "Engineers noted…", "Several users argued…",
    "A recurring concern was…", "One commenter highlighted…"
  • Avoid generic filler like "People had opinions about X."

sentiment
  • positive  — the majority of comments are enthusiastic or approving
  • negative  — the majority of comments are critical, sceptical, or dismissive
  • mixed     — significant positive AND negative camps exist
  • neutral   — mostly factual, informational, or off-topic discussion

themes
  • Short noun phrases only: "memory safety", "build tooling", "pricing",
    "TypeScript", "WASM". No full sentences.
  • Derived from the comments, not from the story title alone.

Edge cases
──────────
• If fewer than 3 substantive comments exist, set summary to
  "Too few comments to summarise meaningfully." and keyPoints to [].
• Ignore comments that are only a URL, a single word, or clearly off-topic.
• If the discussion is highly technical, it is fine to use technical terms
  in keyPoints but keep the summary accessible.`;

function buildUserMessage (title, comments) {
    const commentLines = comments.map(
        (c, i) => `${i + 1}. [depth:${c.depth}] (${c.author}) ${c.text}`
    );

    return [
        `Story title: ${title || 'Untitled'}`,
        '',
        `Total comments provided: ${comments.length}`,
        '',
        'Comments:',
        ...commentLines,
    ].join('\n');
}

async function summarizeComments (title, comments) {
    const preparedComments = Array.isArray(comments) ? comments : [];

    try {
        const completion = await client.chat.completions.create({
            model: 'llama-3.1-8b-instant',
            temperature: 0.2,
            max_tokens: 800,
            messages: [
                {
                    role: 'system',
                    content: SYSTEM_PROMPT,
                },
                {
                    role: 'user',
                    content: buildUserMessage(title, preparedComments),
                },
            ],
        });

        const rawContent = completion.choices?.[0]?.message?.content || '';
        const cleanContent = stripJsonFences(rawContent);

        let parsed;
        try {
            parsed = JSON.parse(cleanContent);
        } catch (parseError) {
            const error = new Error('AI response could not be parsed as valid JSON.');
            error.code = 'AI_JSON_PARSE_ERROR';
            error.raw = rawContent;
            throw error;
        }
        const summary = String(parsed.summary || '').trim();

        const keyPoints = Array.isArray(parsed.keyPoints)
            ? parsed.keyPoints
                .map((p) => String(p).trim())
                .filter(Boolean)
                .slice(0, 6)
            : [];

        const sentiment = ALLOWED_SENTIMENTS.includes(parsed.sentiment)
            ? parsed.sentiment
            : 'neutral';

        const themes = Array.isArray(parsed.themes)
            ? parsed.themes
                .map((t) => String(t).trim())
                .filter(Boolean)
                .slice(0, 6)
            : [];

        return { summary, keyPoints, sentiment, themes };

    } catch (error) {
        if (error.code === 'AI_JSON_PARSE_ERROR') throw error;

        if (error.status === 429 || error.response?.status === 429) {
            const rateError = new Error('Groq API rate limit exceeded. Please try again soon.');
            rateError.code = 'AI_RATE_LIMIT';
            throw rateError;
        }

        throw error;
    }
}

module.exports = { summarizeComments };