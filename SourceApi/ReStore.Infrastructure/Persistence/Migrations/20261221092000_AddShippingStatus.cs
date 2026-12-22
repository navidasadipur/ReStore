using Microsoft.EntityFrameworkCore.Migrations;

namespace ReStore.Infrastructure.Persistence.Migrations;

public partial class AddShippingStatus : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
        => migrationBuilder.AddColumn<int>("ShippingStatus", "Orders", type: "integer", nullable: false, defaultValue: 0);

    protected override void Down(MigrationBuilder migrationBuilder)
        => migrationBuilder.DropColumn("ShippingStatus", "Orders");
}
