namespace PivotForge.AspNetCore.Rendering;

/// <summary>How the head names the fields.</summary>
public enum PivotGridHeaderLayout
{
    /// <summary>The column fields are named down the corner, one per column level.</summary>
    Classic,

    /// <summary>
    /// Excel's head: a row above the column values with the value's caption in the corner and a
    /// button per column field, and the row fields named on the last head row.
    /// </summary>
    Excel
}
