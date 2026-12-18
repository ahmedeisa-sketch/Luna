

## Verification Evidence
The corrected development server restarted successfully on port 3000. `pnpm build` completed successfully, the preview returned HTTP 200, and a raw `vite-hmr` WebSocket handshake returned `HTTP/1.1 101 Switching Protocols` on port 3000. `pnpm check` remains blocked only by the unrelated existing `server/_core/storageProxy.ts:6` type error.
