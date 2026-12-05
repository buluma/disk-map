import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => vi.unstubAllGlobals());

it("starts with a sidebar disclosure open and names its toggle", () => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  const html = renderToStaticMarkup(<App />);

  expect(html).toMatch(/<details class="sidebar-disclosure" open=""><summary[^>]*aria-label="Disk Map sidebar"/);
  expect(html).toContain("Scan history");
});
