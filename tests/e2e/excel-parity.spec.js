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
  for (const layoutMode of ["compact", "tabular"]) {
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
