namespace PivotForge.AspNetCore.Rendering;

/// <summary>How the grid is dressed.</summary>
public enum PivotGridAppearance
{
    /// <summary>The package's own look.</summary>
    Default,

    /// <summary>
    /// Excel's default PivotTable style, PivotStyleLight16: a light blue head and grand total row, a
    /// blue rule over every group total, and labels aligned to the start like a spreadsheet's text.
    /// </summary>
    Excel
}
