/** Development tools (reach overlay, FPS meter, `?perf=`) exist only in development and in builds made with VITE_DEV_TOOLS=on (the e2e build). */
export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'on';
