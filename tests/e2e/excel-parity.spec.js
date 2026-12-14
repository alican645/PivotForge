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

const headRows = page => page.locator(scratch("thead tr")).evaluateAll(rows => rows.map(row =>
  [...row.cells].map(cell => ({
    text: cell.textContent.replace(/[↕▲▼]/g, "").trim(),
    colSpan: cell.colSpan,
    rowSpan: cell.rowSpan,
    className: cell.className
  }))));

test("Excel's head: the value's caption in the corner, Column Labels over the values, Row Labels beside them", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact", headerLayout: "excel" } });
  const rows = await headRows(page);

  expect(rows).toHaveLength(2);
  expect(rows[0][0].text).toBe("Tutar");
  expect(rows[0][1].text).toBe("Column Labels");
  // One button stretched over every value column and the grand total.
  const bodyWidth = await page.locator(scratch("tbody tr")).first().evaluate(row =>
    [...row.cells].reduce((sum, cell) => sum + cell.colSpan, 0));
  expect(rows[0][0].colSpan + rows[0][1].colSpan).toBe(bodyWidth);

  expect(rows[1][0].text).toBe("Row Labels");
  expect(rows[1].at(-1).text).toBe("Grand Total");
  expect(page.errors).toEqual([]);
});

test("Excel's head in the tabular form names each column field and each row field in its own cell", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular", headerLayout: "excel" } }, [
    ...FIELDS.slice(0, 3),
    { dataField: "Quarter", caption: "Çeyrek", area: "column" },
    FIELDS[3]
  ]);
  const rows = await headRows(page);

  // The field row, then a row per column level; the last names the row fields.
  expect(rows).toHaveLength(3);
  expect(rows[0].map(cell => cell.text)).toEqual(["Tutar", "Yıl", "Çeyrek"]);
  expect(rows[0][0].colSpan).toBe(2);
  expect(rows[1][0].text).toBe("");
  expect(rows[2].slice(0, 2).map(cell => cell.text)).toEqual(["Bölge", "Kategori"]);
  expect(page.errors).toEqual([]);
});

test("a column field button in Excel's head sorts and filters its field", async ({ page }) => {
  const requests = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.url().includes("/pivotforge/pivot")) {
      requests.push(request.postDataJSON());
    }
  });
  await build(page, { allowSorting: true, allowFiltering: true, rendererOptions: { layoutMode: "tabular", headerLayout: "excel" } });

  const yearButton = page.locator(scratch(".pivot-table__field-header"));
  await expect(yearButton).toHaveCount(1);
  await yearButton.locator(".pivot-table__sort-button").click();
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  await expect(yearButton.locator(".pivot-table__filter-button")).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test("appearance excel dresses the grid in Excel's default style", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular", headerLayout: "excel", appearance: "excel" } });
  await expect(page.locator(scratch(".pivot-table__table"))).toHaveClass(/is-excel-style/);

  const style = await page.evaluate(() => {
    const read = selector => {
      const cell = document.querySelector(`#scratchPivot ${selector}`);
      const computed = getComputedStyle(cell);
      return { bg: computed.backgroundColor, weight: computed.fontWeight, align: computed.textAlign, shadow: computed.boxShadow };
    };
    return {
      columnHeader: read(".pivot-table__column-header"),
      grandTotalLabel: read(".pivot-table__row-total-label"),
      rowTotal: read(".pivot-table__detail-row .pivot-table__row-total"),
      subtotal: read(".pivot-table__subtotal-row td")
    };
  });

  expect(style.columnHeader.bg).toBe("rgb(221, 235, 247)");
  expect(style.columnHeader.align).toBe("start");
  expect(style.grandTotalLabel.bg).toBe("rgb(221, 235, 247)");
  expect(Number(style.grandTotalLabel.weight)).toBe(700);
  expect(Number(style.rowTotal.weight)).toBe(400);
  expect(style.subtotal.shadow).toContain("rgb(155, 194, 230)");
  expect(page.errors).toEqual([]);
});

test("in Excel's appearance a selected cell keeps its fill and gets the green frame, its row untinted", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular", appearance: "excel" } });
  const cell = page.locator(scratch("tbody tr")).nth(1).locator("td").nth(1);
  await cell.click();
  await expect(cell).toHaveClass(/is-cell-selected/);

  const look = await cell.evaluate(cell => {
    const neighbour = cell.previousElementSibling;
    return {
      shadow: getComputedStyle(cell).boxShadow,
      fill: getComputedStyle(cell).backgroundColor,
      neighbour: getComputedStyle(neighbour).backgroundColor
    };
  });
  expect(look.shadow).toContain("rgb(33, 115, 70)");
  expect(look.fill).toBe("rgb(255, 255, 255)");
  expect(look.neighbour).toBe("rgb(255, 255, 255)");
  expect(page.errors).toEqual([]);
});

test("blankRows inserts Excel's blank line after each item of an outer field and before the grand total", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular", blankRows: true } });
  const shape = await page.locator(scratch("tbody tr")).evaluateAll(rows => rows.map(row =>
    row.classList.contains("pivot-table__blank-row") ? "blank"
      : row.classList.contains("pivot-table__subtotal-row") ? "total"
        : row.querySelector(".pivot-table__row-total-label") ? "grand" : "detail"));

  // Every group total is followed by a blank line, the last one before the grand total.
  shape.forEach((kind, index) => {
    if (kind === "total") {
      expect(shape[index + 1]).toBe("blank");
    }
  });
  expect(shape.at(-1)).toBe("grand");
  expect(shape.at(-2)).toBe("blank");
  expect(shape.filter(kind => kind === "blank").length).toBe(shape.filter(kind => kind === "total").length);

  expect(page.errors).toEqual([]);
});

test("an export of a grid in Excel's appearance wears its colours: light blue head and grand total, white group totals", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular", headerLayout: "excel", appearance: "excel" } });
  const model = await page.evaluate(() => window.scratchWidget.renderer.getExcelExportModel({}));

  const header = model.rows[0].cells[0];
  expect(header.fillColor).toBe("#DDEBF7");
  const grand = model.rows.at(-1).cells;
  expect(grand.every(cell => cell.fillColor === "#DDEBF7")).toBe(true);
  const subtotal = model.rows.find(row => row.cells.some(cell => cell.role === "Subtotal"));
  expect(subtotal.cells.filter(cell => cell.role === "Subtotal").every(cell => cell.fillColor === "#FFFFFF")).toBe(true);
  expect(page.errors).toEqual([]);
});

test("an export of a grid in the package's own look carries no appearance fills", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "tabular" } });
  const model = await page.evaluate(() => window.scratchWidget.renderer.getExcelExportModel({}));
  expect(model.rows.flatMap(row => row.cells).every(cell => cell.fillColor === null)).toBe(true);
  expect(page.errors).toEqual([]);
});

test("with several values Excel's head names each total column for its value, down to the last head row", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact", headerLayout: "excel" } }, [
    ...FIELDS,
    { dataField: "Quantity", caption: "Miktar", area: "data", aggregation: "sum" }
  ]);
  const rows = await headRows(page);
  const lastRow = rows.length - 1;

  const totals = rows[1].filter(cell => /^Total /.test(cell.text));
  expect(totals.map(cell => cell.text)).toEqual(["Total Tutar", "Total Miktar"]);
  totals.forEach(cell => expect(cell.rowSpan).toBe(lastRow));
  // The last head row holds the value captions of the year columns only.
  expect(rows[lastRow].some(cell => /Total/.test(cell.text))).toBe(false);
  expect(page.errors).toEqual([]);
});

test("Excel's style rules only the outermost field's groups", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact", appearance: "excel" } }, [
    FIELDS[0], FIELDS[1],
    { dataField: "SalesPerson", caption: "Satıcı", area: "row" },
    FIELDS[2], FIELDS[3]
  ]);
  const shadows = await page.locator(scratch(".pivot-table__subtotal-row")).evaluateAll(rows => rows.map(row => ({
    level: row.dataset.groupLevel,
    shadow: getComputedStyle(row.querySelector("td")).boxShadow
  })));
  const outer = shadows.filter(row => row.level === "0");
  const inner = shadows.filter(row => row.level === "1");
  expect(outer.length).toBeGreaterThan(0);
  expect(inner.length).toBeGreaterThan(0);
  outer.forEach(row => expect(row.shadow).toContain("rgb(155, 194, 230)"));
  inner.forEach(row => expect(row.shadow).toBe("none"));
  expect(page.errors).toEqual([]);
});

test("Excel's head lists the report filters above the table: (All), the one value kept, or (Multiple Items)", async ({ page }) => {
  const fields = [...FIELDS, { dataField: "SalesPerson", caption: "Satıcı", area: "filter" }];
  await build(page, { allowFiltering: true, rendererOptions: { layoutMode: "tabular", headerLayout: "excel" } }, fields);

  const pageRow = page.locator(scratch(".pivot-table__page-field-row"));
  await expect(pageRow).toHaveCount(1);
  await expect(pageRow.locator(".pivot-table__page-field-label")).toHaveText("Satıcı");
  await expect(pageRow.locator(".pivot-table__page-field-value")).toContainText("(All)");
  await expect(pageRow.locator(".pivot-table__filter-button")).toHaveCount(1);
  await expect(page.locator(scratch(".pivot-table__page-field-gap"))).toHaveCount(1);

  await page.evaluate(() => window.scratchWidget.setFilter("SalesPerson", ["Ece"]));
  await expect(pageRow.locator(".pivot-table__page-field-value")).toContainText("Ece");

  await page.evaluate(() => window.scratchWidget.setFilter("SalesPerson", ["Ece", "Mert"]));
  await expect(pageRow.locator(".pivot-table__page-field-value")).toContainText("(Multiple Items)");
  expect(page.errors).toEqual([]);
});

test("double-clicking a group's label folds and opens it, as Excel does", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact" } });
  const before = await page.locator(scratch("tbody tr")).count();
  const header = page.locator(scratch(".pivot-table__subtotal-header")).first();

  await header.dblclick({ position: { x: 60, y: 8 } });
  await expect(page.locator(scratch(".pivot-table__toggle")).first()).toHaveAttribute("aria-expanded", "false");
  expect(await page.locator(scratch("tbody tr")).count()).toBeLessThan(before);

  await page.locator(scratch(".pivot-table__subtotal-header")).first().dblclick({ position: { x: 60, y: 8 } });
  await expect(page.locator(scratch(".pivot-table__toggle")).first()).toHaveAttribute("aria-expanded", "true");
  expect(await page.locator(scratch("tbody tr")).count()).toBe(before);
  expect(page.errors).toEqual([]);
});

test("in Excel's compact form a child's label starts under its parent's label", async ({ page }) => {
  await build(page, { rendererOptions: { layoutMode: "compact", appearance: "excel" } });
  const starts = await page.evaluate(() => {
    const textStart = cell => {
      const range = document.createRange();
      const text = [...cell.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      range.selectNodeContents(text);
      return range.getBoundingClientRect().left;
    };
    return {
      parent: textStart(document.querySelector("#scratchPivot .pivot-table__subtotal-header")),
      child: textStart(document.querySelector("#scratchPivot .pivot-table__row-header.is-compact"))
    };
  });
  expect(Math.abs(starts.child - starts.parent)).toBeLessThan(2);
  expect(page.errors).toEqual([]);
});
