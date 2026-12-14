const { test, expect } = require("@playwright/test");

// The grid's cells against Excel's PivotTable: what each row and header is
// called, and where it sits. Built into a scratch container so the demo's own
// specs keep the layout they assert on.
const PAGE = "/Home/TagHelpers";

const FIELDS = [
  { dataField: "Region", caption: "Bölge", area: "row" },
  { dataField: "Category", caption: "Kategori", area: "row" },
  { dataField: "Year", caption: "Yıl", area: "column" },
  { dataField: "Amount", caption: "Tutar", area: "data", aggregation: "sum" }
];

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.errors = errors;
  await page.goto(PAGE);
  await page.waitForSelector(".pivot-table__table td");
});

async function build(page, options = {}, fields = FIELDS) {
  await page.evaluate(async ({ fields, options }) => {
    window.scratchWidget?.dispose();
    document.querySelector("#scratchPivot")?.remove();
    const host = document.createElement("div");
    host.id = "scratchPivot";
    document.body.appendChild(host);

    window.scratchWidget = PivotForge.create(host, { fields, autoLoad: false, ...options });
    await window.scratchWidget.refresh();
  }, { fields, options });

  await page.waitForSelector("#scratchPivot .pivot-table__table td");
}

const scratch = selector => `#scratchPivot ${selector}`;

// A header's text without the toggle's glyph.
const labelOf = locator => locator.evaluate(cell =>
  [...cell.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim());

const labelsOf = locator => locator.evaluateAll(cells => cells.map(cell =>
  [...cell.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim()));

test("the grand total is Excel's Grand Total, apart from a group's Total", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact", totalsPosition: "after" } });

  await expect(page.locator(scratch(".pivot-table__row-total-label")).first()).toContainText("Grand Total");
  await expect(page.locator(scratch(".pivot-table__measure-header")).first()).toContainText("Grand Total");

  // The group's own row opens it under its name; the row closing it is its total.
  const labels = await labelsOf(page.locator(scratch(".pivot-table__subtotal-header")));
  expect(labels[0]).not.toMatch(/Total$/);
  expect(labels).toContain(`${labels[0]} Total`);
  expect(page.errors).toEqual([]);
});

test("a total above its rows carries the group's name alone", async ({ page }) => {
  for (const layoutMode of ["compact", "outline"]) {
    await build(page, { rendererOptions: { layoutMode } });
    const labels = await labelsOf(page.locator(scratch(".pivot-table__subtotal-header")));
    const named = labels.filter(Boolean);
    expect(named.length).toBeGreaterThan(0);
    for (const label of named) {
      expect(label).not.toMatch(/Total$/);
    }
  }
  expect(page.errors).toEqual([]);
});

test("grandTotalText names the grand total, and a page's own totalText still names both when it is alone", async ({ page }) => {
  await build(page, { rendererOptions: { totalText: "Sum", grandTotalText: "All" } });
  await expect(page.locator(scratch(".pivot-table__row-total-label")).first()).toContainText("All");

  await build(page, { rendererOptions: { totalText: "Genel Toplam" } });
  await expect(page.locator(scratch(".pivot-table__row-total-label")).first()).toContainText("Genel Toplam");

  await build(page, { locale: "tr" });
  await expect(page.locator(scratch(".pivot-table__row-total-label")).first()).toContainText("Genel Toplam");
  expect(page.errors).toEqual([]);
});

test("the tabular form puts a group's name on its first child's row and closes it with its total", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular" } });
  await expect(page.locator(scratch(".pivot-table__table"))).toHaveClass(/is-tabular/);

  const rows = await page.locator(scratch("tbody tr")).evaluateAll(rows => rows.map(row =>
    [...row.querySelectorAll("th")].map(cell =>
      [...cell.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim())));

  // No row of its own: the group's name and the first category share a row.
  const first = rows[0];
  expect(first[0].length).toBeGreaterThan(0);
  expect(first[1].length).toBeGreaterThan(0);
  await expect(page.locator(scratch("tbody tr")).first().locator("th").first().locator(".pivot-table__toggle")).toHaveCount(1);

  // The rows below it leave the group's cell empty, and its total closes it.
  expect(rows[1][0]).toBe("");
  const totalIndex = rows.findIndex(cells => cells[0] === `${first[0]} Total`);
  expect(totalIndex).toBeGreaterThan(1);
  expect(rows[totalIndex + 1][0].length).toBeGreaterThan(0);
  await expect(page.locator(scratch("tbody tr")).last().locator("th").first()).toContainText("Grand Total");
  expect(page.errors).toEqual([]);
});

test("a folded group in the tabular form is one row under its name, holding its totals", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular" } });
  const before = await page.locator(scratch("tbody tr")).count();
  const name = await labelOf(page.locator(scratch("tbody tr")).first().locator("th").first());

  await page.locator(scratch("tbody tr")).first().locator(".pivot-table__toggle").click();

  const first = page.locator(scratch("tbody tr")).first();
  await expect(first.locator("th").first()).toContainText(name);
  await expect(first.locator(".pivot-table__toggle")).toHaveAttribute("aria-expanded", "false");
  expect(await labelOf(first.locator("th").first())).toBe(name);
  expect(await page.locator(scratch("tbody tr")).count()).toBeLessThan(before);
  // Its values are the group's: the second row is the next group.
  const second = await labelOf(page.locator(scratch("tbody tr")).nth(1).locator("th").first());
  expect(second).not.toBe("");
  expect(page.errors).toEqual([]);
});

test("the outline form keeps each group on a row of its own above its children", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "outline" } });
  await expect(page.locator(scratch(".pivot-table__table"))).toHaveClass(/is-outline/);
  const first = page.locator(scratch("tbody tr")).first();
  await expect(first).toHaveClass(/pivot-table__subtotal-row/);
  expect(await labelOf(first.locator("th").nth(1))).toBe("");
  expect(page.errors).toEqual([]);
});

test("the toggle is Excel's box, a minus while open and a plus once folded, and adds no text to the cell", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact" } });
  const toggle = page.locator(scratch(".pivot-table__toggle")).first();
  await expect(toggle).toHaveText("");

  const shape = () => toggle.evaluate(button => ({
    width: button.getBoundingClientRect().width,
    height: button.getBoundingClientRect().height,
    border: getComputedStyle(button).borderTopStyle,
    minus: getComputedStyle(button, "::before").content,
    upright: getComputedStyle(button, "::after").content
  }));

  const open = await shape();
  expect(open.width).toBe(open.height);
  expect(open.border).toBe("solid");
  expect(open.minus).toBe('""');
  expect(open.upright).toBe("none");

  await toggle.click();
  const folded = await shape();
  expect(folded.upright).toBe('""');
  expect(page.errors).toEqual([]);
});
