// Run with URL=http://127.0.0.1:4173 node tests/webkitRepeat.mjs
import { webkit } from "playwright";
import { weekRevision } from "./weekRevision.mjs";
const browser = await webkit.launch();
try {
  for (let i = 1; i <= 10; i++) {
    const context = await browser.newContext({
      viewport: { width: 320, height: 568 },
    });
    await context.tracing.start({
      screenshots: true,
      snapshots: true,
      sources: true,
    });
    try {
      await weekRevision(
        context,
        process.env.URL || "http://localhost:5173",
        true,
      );
      console.log("WebKit", i, "of 10");
      await context.tracing.stop();
    } catch (error) {
      await context.tracing.stop({ path: "week-failure-" + i + ".zip" });
      throw error;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
