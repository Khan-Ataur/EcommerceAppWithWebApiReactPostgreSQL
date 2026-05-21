using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EcommerceAPI.Migrations
{
    public partial class AddCostsAndPayments : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "CostPrice", table: "Products",
                type: "numeric(18,2)", nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "UnitCost", table: "OrderItems",
                type: "numeric(18,2)", nullable: true);

            migrationBuilder.CreateTable(
                name: "Payments",
                columns: table => new
                {
                    Id = table.Column<int>(nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    OrderId = table.Column<int>(nullable: false),
                    Method = table.Column<string>(type: "text", nullable: false, defaultValue: "COD"),
                    Status = table.Column<string>(type: "text", nullable: false, defaultValue: "Pending"),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", nullable: false),
                    TransactionId = table.Column<string>(type: "text", nullable: true),
                    PayerReference = table.Column<string>(type: "text", nullable: true),
                    GatewayResponse = table.Column<string>(type: "text", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Payments", x => x.Id);
                    table.ForeignKey("FK_Payments_Orders_OrderId", x => x.OrderId, "Orders", "Id", onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex("IX_Payments_OrderId", "Payments", "OrderId", unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "Payments");
            migrationBuilder.DropColumn(name: "UnitCost", table: "OrderItems");
            migrationBuilder.DropColumn(name: "CostPrice", table: "Products");
        }
    }
}
