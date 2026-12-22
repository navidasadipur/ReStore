using Microsoft.EntityFrameworkCore.Migrations;

namespace ReStore.Infrastructure.Persistence.Migrations;

public partial class AddStockVersion : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
        => migrationBuilder.AddColumn<long>("StockVersion", "Products", type: "bigint", nullable: false, defaultValue: 0L);

    protected override void Down(MigrationBuilder migrationBuilder)
        => migrationBuilder.DropColumn("StockVersion", "Products");
}
