namespace LinkWin.CodeGen.Schema;

public class TableInfo
{
    public string DatabaseName { get; set; } = "";    // LwBase
    public string TableName { get; set; } = "";        // tb_Auth_User
    public string ControllerModule { get; init; } = ""; // 表名中的模块，决定 API 目录及路由
    // 既有费用实体、DTO、仓储和服务仍在 Base，避免生成第二套业务类型。
    public string Module => TableName is "tb_Finis_FeeItem" or "tb_Finis_FeeItemX" or "tb_Finis_FeeUnit"
        ? "Base" : ControllerModule;
    public string EntityName { get; set; } = "";       // User
    public List<ColumnInfo> Columns { get; set; } = new();
}
