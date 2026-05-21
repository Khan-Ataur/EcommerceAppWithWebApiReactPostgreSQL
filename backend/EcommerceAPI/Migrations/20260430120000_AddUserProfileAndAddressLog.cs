using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EcommerceAPI.Migrations
{
    public partial class AddUserProfileAndAddressLog : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(name: "Phone", table: "Users", type: "text", nullable: true);
            migrationBuilder.AddColumn<string>(name: "Address", table: "Users", type: "text", nullable: true);

            migrationBuilder.CreateTable(
                name: "AddressChangeLogs",
                columns: table => new
                {
                    Id = table.Column<int>(nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(nullable: false),
                    OldAddress = table.Column<string>(type: "text", nullable: true),
                    NewAddress = table.Column<string>(type: "text", nullable: true),
                    OldPhone = table.Column<string>(type: "text", nullable: true),
                    NewPhone = table.Column<string>(type: "text", nullable: true),
                    ChangeType = table.Column<string>(type: "text", nullable: false, defaultValue: "AddressUpdate"),
                    ChangedByIp = table.Column<string>(type: "text", nullable: true),
                    ChangedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AddressChangeLogs", x => x.Id);
                    table.ForeignKey("FK_AddressChangeLogs_Users_UserId", x => x.UserId, "Users", "Id", onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                "IX_AddressChangeLogs_UserId_ChangedAt",
                "AddressChangeLogs",
                new[] { "UserId", "ChangedAt" });
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "AddressChangeLogs");
            migrationBuilder.DropColumn(name: "Phone", table: "Users");
            migrationBuilder.DropColumn(name: "Address", table: "Users");
        }
    }
}
