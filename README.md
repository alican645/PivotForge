# PivotForge

[![CI](https://github.com/alican645/PivotForge/actions/workflows/ci.yml/badge.svg)](https://github.com/alican645/PivotForge/actions/workflows/ci.yml)
[![PivotForge.Core](https://img.shields.io/nuget/v/PivotForge.Core.svg?label=PivotForge.Core)](https://www.nuget.org/packages/PivotForge.Core)
[![PivotForge.AspNetCore](https://img.shields.io/nuget/v/PivotForge.AspNetCore.svg?label=PivotForge.AspNetCore)](https://www.nuget.org/packages/PivotForge.AspNetCore)

![PivotForge icon](assets/brand/pivotforge-icon.png)

Interactive pivot tables forged for .NET.

PivotForge is a dependency-light pivot engine and ASP.NET Core integration for operational reporting applications. It supports grouping, date grouping into year, quarter, month, day and weekday levels, filtering, sorting, multiple aggregations, calculated fields, show-as calculations, drill-down, paging, cancellation, Excel and CSV export, saved views, selection, conditional formatting, state persistence, and large-data workflows. The rendered grid is operable with a mouse, a touch screen or the keyboard alone, declares `role="grid"` for screen readers, formats in the reader's own culture unless a page pins one, and speaks English by default — a locale pack, chosen from the request's UI culture, switches every string it shows.

> The current release is `1.0.0`, the first stable version: from here on an incompatible public API change requires a new major version.

## Packages

| Package | Purpose | Target |
| --- | --- | --- |
| `PivotForge.Core` | Pivot calculation, record readers, drill-down, paging, cancellation, and Excel export | `net8.0`, `net10.0` |
| `PivotForge.AspNetCore` | Razor Class Library assets, DI registration, endpoints, and large-result caching | `net8.0`, `net10.0` |

Both packages can be consumed by .NET 8, .NET 9, and .NET 10 applications.

## Installation

From NuGet:

```bash
dotnet add package PivotForge.Core --version 1.0.0
dotnet add package PivotForge.AspNetCore --version 1.0.0
```

Installing `PivotForge.AspNetCore` brings `PivotForge.Core` transitively.

## Core Quick Start

```csharp
using PivotForge.Core;

var sales = new[]
{
    new { Region = "North", Year = 2025, Amount = 120m },
    new { Region = "North", Year = 2026, Amount = 180m },
    new { Region = "South", Year = 2026, Amount = 90m }
};

var request = new PivotRequest
{
    Rows = ["Region"],
    Columns = ["Year"],
    Values = [PivotValueDefinition.Sum("Amount")]
};

var result = new PivotEngine().Execute(sales, request);
```

See the [Core guide](docs/core-guide.md) for filters, sorting, show-as calculations, drill-down, pagination, cancellation, JSON/CSV input, and Excel export.

## ASP.NET Core Quick Start

Register a typed data provider:

```csharp
using PivotForge.AspNetCore.DependencyInjection;
using PivotForge.AspNetCore.Endpoints;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddPivotForge<Sale>(
    (request, cancellationToken) =>
        ValueTask.FromResult<IReadOnlyList<Sale>>(
            LoadSales(request.SourceRowCount)),
    // Optional, and worth declaring once the record type carries more than the
    // report needs: the endpoints then refuse any other field and drill-down
    // returns only these. Left empty, every field on the record is readable.
    options => options.AllowedFields.UnionWith(
        ["Region", "Category", "OrderDate", "Amount"]));

var app = builder.Build();

app.UseStaticFiles();
app.MapPivotForgeEndpoints();
app.Run();
```

Reference the Razor Class Library assets. Load them in `<head>`, not at the end of `<body>`: the Razor helper used below emits its `PivotForge.create` call inline in the page markup, so the scripts must already be loaded by the time that markup runs. `pivot-table.js` must load before `pivot-widget.js`.

```html
<link rel="stylesheet" href="/_content/PivotForge.AspNetCore/css/pivotforge.css">
<script src="/_content/PivotForge.AspNetCore/js/pivot-table.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-request-builder.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-widget.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-layout-state.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-field-designer.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-filter-picker.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-conditional-panel.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-view-storage.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-drill-down.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-drill-down-modal.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-virtual-data-source.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-chart.js"></script>

<!-- Optional: a grid loading from a DevExtreme.AspNet.Data backend (RemoteStore). -->
<script src="/_content/PivotForge.AspNetCore/js/pivot-result-assembler.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-remote-store.js"></script>

<!-- Optional: a grid reading an OLAP cube over XMLA (XmlaStore). -->
<script src="/_content/PivotForge.AspNetCore/js/pivot-result-assembler.js"></script>
<script src="/_content/PivotForge.AspNetCore/js/pivot-xmla-store.js"></script>

<!-- Optional: the language every component shows. English needs nothing. -->
<script src="/_content/PivotForge.AspNetCore/js/pivot-locale-tr.js"></script>
```

Browser APIs are exposed under `window.PivotForge`. The default server route prefix is `/pivotforge`.

See the [ASP.NET Core integration guide](docs/aspnetcore-integration.md) for endpoint contracts, options, security considerations, and custom route prefixes.

### Declarative Quick Start

With the fields declared in the view, no manual JavaScript wiring is needed:

```cshtml
@(Html.PivotForge().PivotGrid()
    .Id("pivotGrid")
    .AllowSorting(true)
    .AllowFiltering(true)
    .Fields(fields =>
    {
        fields.Add().Caption("Bölge").DataField("Region").Area(PivotArea.Row);
        fields.Add().Caption("Kategori").DataField("Category").Area(PivotArea.Row);
        fields.Add().Caption("Yıl").DataField("Year").Area(PivotArea.Column);
        fields.Add().Caption("Tutar").DataField("Amount")
            .Aggregation(PivotAggregation.Sum).Area(PivotArea.Data);
    }))
```

The same grid is also available as tag helpers. Register them once in
`_ViewImports.cshtml`:

```cshtml
@addTagHelper *, PivotForge.AspNetCore
```

Then declare the grid as markup:

```cshtml
<pivot-grid id="pivotGrid" allow-sorting="true" allow-filtering="true">
    <pivot-field field="Region"   caption="Bölge"    area="Row" />
    <pivot-field field="Category" caption="Kategori" area="Row" />
    <pivot-field field="Year"     caption="Yıl"      area="Column" />
    <pivot-field field="Amount"   caption="Tutar"    area="Data" aggregation="Sum" />
</pivot-grid>
```

Both forms render identical markup — the tag helpers delegate to the same
builder. `area`, `aggregation`, and `show-as` are enum-typed, so a misspelled
value is a compile error rather than a runtime surprise.

The same configuration is available directly from JavaScript:

```js
PivotForge.create("#pivotGrid", {
  fields: [
    { caption: "Bölge", dataField: "Region", area: "row" },
    { caption: "Kategori", dataField: "Category", area: "row" },
    { caption: "Yıl", dataField: "Year", area: "column" },
    { caption: "Tutar", dataField: "Amount", area: "data", aggregation: "sum" }
  ]
});
```

Data always comes from the provider registered with `AddPivotForge<TRecord>`; the grid computes nothing in the browser.

To capture the created widget instance (for example, to call `sortBy`, `setFilter`, or `exportToExcel` from page code), register a capture-phase listener on `document` for the `pivotforge:ready` event *before* the helper's markup runs — a listener attached to the container element afterward can never fire, because the event is dispatched synchronously during `PivotForge.create`:

```html
<script>
  document.addEventListener(
    "pivotforge:ready",
    event => { window.pivotGridWidget = event.detail.widget; },
    true);
</script>
@(Html.PivotForge().PivotGrid().Id("pivotGrid") /* ... */)
```

The declarative API covers field configuration, sorting, filtering, value formats, drill-down (including a packaged detail modal, opened by double-clicking a cell), conditional formatting (rules declared in markup, plus a packaged panel a reader opens from the cell menu), and Excel export. Saved views and selection/clipboard behavior are lower-level features and still use the manual `PivotTableRenderer` API described in the [ASP.NET Core integration guide](docs/aspnetcore-integration.md).

### Field Designer

Name a host element and get a drag-and-drop panel — a searchable available-field list plus filters/columns/rows/values drop zones — that builds the layout at runtime:

```cshtml
<div id="designerHost"></div>

<pivot-grid id="pivotGrid" field-designer="#designerHost">
    <pivot-field field="Region"   caption="Bölge"  area="Row" />
    <pivot-field field="Year"     caption="Yıl"    area="Column" />
    <pivot-field field="Amount"   caption="Tutar"  area="Data" aggregation="Sum" />
    <pivot-field field="Quantity" caption="Miktar" area="Available" role="Measure" />
</pivot-grid>
```

A field placed in `Available` needs an explicit `role` (`Dimension` or `Measure`), because there is no area to infer it from; role rules then govern where it can be dropped — a measure only into the data area, a dimension into row/column/filter. Chips are moved with a mouse, a finger or a pen (a touch drag starts from the chip's grip), or entirely from the keyboard: `Space` picks a field up, the arrow keys move it between zones and slots, `Space` drops it and `Escape` cancels. A filter chip's `▼` opens a packaged value picker, and so does the `▼` on every row field's header in the table itself — a filter belongs to the field, so a row field can be filtered where it stands without moving it into the Filters zone. Still missing: a show-as menu is in the per-field settings modal but a sort panel is not. See [Field designer](docs/aspnetcore-integration.md#field-designer) in the integration guide for the full reference.

### Excel Look

Four options make the grid read cell for cell like an Excel PivotTable:

```cshtml
<pivot-grid id="pivotGrid"
            layout-mode="Compact"
            header-layout="Excel"
            appearance="Excel"
            total-text="Toplam"
            grand-total-text="Genel Toplam">
    ...
</pivot-grid>
```

- `layout-mode` picks Excel's report form. `Compact` is Excel's default: one indented row label
  column under "Row Labels", each group's row named for the group and carrying its totals.
  `Outline` gives each row field its own column with each group on a row of its own; `Tabular`
  puts a group's name on its first child's row and closes the group with its total row
  ("Ege Toplam"). `repeat-row-labels` and `blank-rows` are Excel's "Repeat All Item Labels" and
  "Insert Blank Line after Each Item".
- `header-layout="Excel"` draws Excel's head: the value's caption in the corner, a sortable,
  filterable button per column field above the column values ("Column Labels" in compact form),
  and the row fields named beside the innermost column values.
- `appearance="Excel"` dresses the grid in Excel's default style, PivotStyleLight16, and leaves
  empty cells blank and names an item with no value "(blank)". An Excel export of the grid keeps
  the colours.
- A group's toggle is Excel's ⊟/⊞ box in every look; `grand-total-text` names the grand total apart
  from a group's total, as Excel's "Grand Total" and "North Total".

From JavaScript the same options are `rendererOptions`:

```js
PivotForge.create("#pivotGrid", {
  fields,
  rendererOptions: { layoutMode: "compact", headerLayout: "excel", appearance: "excel" }
});
```

## Run the Demo

```bash
dotnet run --project samples/PivotForge.MvcDemo/PivotForge.MvcDemo.csproj
```

The MVC demo exercises the packaged RCL asset paths and endpoint extensions. See the [demo README](samples/PivotForge.MvcDemo/README.md) for details.

## Build and Test

```bash
dotnet build PivotForge.slnx -c Release
dotnet test tests/PivotForge.Core.Tests/PivotForge.Core.Tests.csproj -c Release
dotnet test tests/PivotForge.AspNetCore.Tests/PivotForge.AspNetCore.Tests.csproj -c Release
node --test tests/*.test.js
```

The test projects target `net8.0` and `net10.0`, so each command runs twice —
once against each assembly the packages ship. Running the `net8.0` pass needs
the ASP.NET Core 8 runtime installed; on a machine that only has a newer one,
`DOTNET_ROLL_FORWARD=LatestMajor` runs the same assembly on the runtime that is
there.

Create local packages:

```bash
dotnet pack src/PivotForge.Core/PivotForge.Core.csproj -c Release -o artifacts/packages
dotnet pack src/PivotForge.AspNetCore/PivotForge.AspNetCore.csproj -c Release -o artifacts/packages
```

## Documentation

- [Core guide](docs/core-guide.md)
- [ASP.NET Core integration](docs/aspnetcore-integration.md)
- [Migration from source copies](docs/migration-from-source.md)
- [Public API surface](docs/public-api.md)
- [Product identity and package metadata](docs/pivotforge-product-identity.md)
- [Changelog](CHANGELOG.md)

## License

PivotForge is available under the [MIT License](LICENSE).
