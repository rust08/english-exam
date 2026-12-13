// For a full-page capture, place the fixed mobile bar at the bottom of the document.
export async function snapshot(page, path) {
  const viewport = page.viewportSize();
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  const resize =
    viewport.width <= 760 &&
    height > viewport.height &&
    (await page.locator("nav").isVisible());
  if (resize) await page.setViewportSize({ ...viewport, height });
  await page.screenshot({ path, fullPage: true });
  if (resize) await page.setViewportSize(viewport);
}
