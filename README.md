# Temporal AI Agent (TypeScript)

This is a full TypeScript rewrite of the Temporal AI Agent project using Next.js and Temporal's TS SDK.

## Requirements

1. Node.js (v18+)
2. Bun (for faster package management)
3. Temporal Server running locally (or pointing to Temporal Cloud)

## Setup

1. Install dependencies
```bash
bun install
```

2. Configure environment variables (`.env`):
```bash
LLM_MODEL=gpt-4o
OPENAI_API_KEY=your_key_here
```

3. Run Temporal local server (in a separate terminal)
```bash
temporal server start-dev
```

4. Run the Temporal Worker
```bash
bun run worker
```

5. Run the Next.js web app
```bash
bun run dev
```

The app will be available at http://localhost:3000
