---
name: SSE streaming + chat scroll
description: How SSE streaming is implemented and the ScrollArea ref pitfall in chat UI
---

## SSE Pattern
- Endpoint: `GET /api/chat/stream?content=...&session_id=...`
- Server uses `res.write()` with `data: {...}\n\n` SSE format
- Three event types: `{"type":"session"}`, `{"type":"token","text":"..."}`, `{"type":"done",...}`
- Message is stored to DB after full response, then streamed word-by-word with 15ms delay

## Client Pattern
- Use `fetch()` + `res.body.getReader()` + `ReadableStream` — NOT `EventSource`
- `EventSource` doesn't support POST and has limited control over abort
- Use an `AbortController` ref (`abortRef`) to cancel mid-stream

## ScrollArea ref pitfall
- `ScrollArea` from shadcn/ui does NOT forward refs to the inner scrollable div
- Attaching `ref={scrollRef}` to `<ScrollArea>` gives you the wrapper, not the scroll container
- Result: `scrollRef.current.scrollTop = scrollRef.current.scrollHeight` does nothing
- **Fix**: Replace `<ScrollArea>` with `<div className="flex-1 overflow-y-auto ...">` — plain div IS the scroll container and responds correctly to ref-based auto-scroll

**Why:** shadcn ScrollArea uses a Radix UI primitive that wraps the viewport in a nested div; the ref lands on the outer wrapper, not the scrollable viewport.

**How to apply:** Any time you need programmatic scroll control in a chat or feed UI, use a plain div with overflow-y-auto rather than shadcn ScrollArea.
