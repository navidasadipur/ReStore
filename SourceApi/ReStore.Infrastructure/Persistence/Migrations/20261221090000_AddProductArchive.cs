using Microsoft.EntityFrameworkCore.Migrations;

namespace ReStore.Infrastructure.Persistence.Migrations;

public partial class AddProductArchive : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
        => migrationBuilder.AddColumn<bool>("IsArchived", "Products", type: "boolean", nullable: false, defaultValue: false);

    protected override void Down(MigrationBuilder migrationBuilder)
        => migrationBuilder.DropColumn("IsArchived", "Products");
}
