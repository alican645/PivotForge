namespace PivotForge.AspNetCore.Rendering;

/// <summary>How row headers are arranged.</summary>
public enum PivotGridLayoutMode
{
    /// <summary>
    /// Excel's tabular form: each row field occupies its own column, a group's name sits on the row
    /// of its first child, and its total closes it.
    /// </summary>
    Tabular,

    /// <summary>Row fields share a single indented column.</summary>
    Compact,

    /// <summary>
    /// The compact column drawn as a tree, as DevExtreme's <c>rowHeaderLayout: "tree"</c>: each group
    /// row is the parent node, named for its group, with guide lines down to its children.
    /// </summary>
    Tree,

    /// <summary>
    /// Excel's outline form: each row field occupies its own column, and each group is a row of its
    /// own above its children.
    /// </summary>
    Outline
}
