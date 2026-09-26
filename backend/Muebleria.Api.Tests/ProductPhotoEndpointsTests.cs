using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Api.Tests;

public sealed class ProductPhotoEndpointsTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Admin_photo_flow_uses_signed_contract_and_soft_delete()
    {
        var fake = new Storage();
        using var app = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IImageStorage>();
            services.AddSingleton<IImageStorage>(fake);
        }));
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var email = $"photo-{Guid.NewGuid():N}@example.test";
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
        Assert.True((await manager.CreateAsync(user, "Integration!2026")).Succeeded);
        Assert.True((await manager.AddToRoleAsync(user, IdentityRoles.Admin)).Succeeded);
        var category = Category.Create("Photo test", $"photo-test-{Guid.NewGuid():N}");
        using var json = JsonDocument.Parse("{}");
        var product = Product.Create(category.Id, "Mesa", $"mesa-{Guid.NewGuid():N}", "", json.RootElement);
        db.Categories.Add(category);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        try
        {
            var path = $"/api/v1/admin/products/{product.Id}/photos";
            using var anonymous = app.CreateClient();
            Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(path)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,
                (await anonymous.PostAsJsonAsync($"{path}/upload-signature",
                    new { contentType = "image/jpeg", sizeBytes = 100 })).StatusCode);

            using var client = app.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/v1/auth/login",
                new { email, password = "Integration!2026" })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest,
                (await client.PostAsJsonAsync($"{path}/upload-signature",
                    new { contentType = "image/svg+xml", sizeBytes = 100 })).StatusCode);
            var signature = await client.PostAsJsonAsync($"{path}/upload-signature",
                new { contentType = "image/jpeg", sizeBytes = 100, fileName = "mesa.jpg" });
            Assert.Equal(HttpStatusCode.OK, signature.StatusCode);
            var serialized = await signature.Content.ReadAsStringAsync();
            Assert.DoesNotContain("apiSecret", serialized, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("private-secret", serialized, StringComparison.Ordinal);

            var request = new
            {
                publicId = "verified-photo",
                secureUrl = Storage.Url,
                version = 1,
                signature = "signed",
                partLabel = "Pata",
                sortOrder = 2,
            };
            var created = await client.PostAsJsonAsync(path, request);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var photo = await created.Content.ReadFromJsonAsync<ProductPhotoDto>();
            Assert.NotNull(photo);
            Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(path, request)).StatusCode);
            var listed = await client.GetFromJsonAsync<ProductPhotoDto[]>(path);
            Assert.Single(listed!);
            Assert.Equal(photo.Id, listed![0].Id);
            Assert.Equal(HttpStatusCode.NotFound,
                (await client.DeleteAsync($"{path}/{Guid.NewGuid()}")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,
                (await client.DeleteAsync($"{path}/{photo.Id}")).StatusCode);
            Assert.Empty((await client.GetFromJsonAsync<ProductPhotoDto[]>(path))!);
            Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsJsonAsync(path, request)).StatusCode);
            Assert.Equal(0, fake.DestroyCalls);

            db.ChangeTracker.Clear();
            var stored = await db.ProductPhotos.IgnoreQueryFilters().SingleAsync(item => item.Id == photo.Id);
            Assert.True(stored.IsDeleted);
            Assert.NotNull(stored.DeletedAt);
        }
        finally
        {
            db.ChangeTracker.Clear();
            var stored = await db.Products.SingleAsync(item => item.Id == product.Id);
            db.Products.Remove(stored);
            db.Categories.Remove(await db.Categories.SingleAsync(item => item.Id == category.Id));
            // The FK intentionally blocks physical parent deletion while a child exists.
            db.ProductPhotos.Remove(await db.ProductPhotos.IgnoreQueryFilters()
                .SingleAsync(item => item.ProductId == product.Id));
            await db.SaveChangesAsync();
            await manager.DeleteAsync(user);
        }
    }

    [Fact]
    public async Task PostgreSql_photo_schema_has_restrictive_fk_and_global_public_id_uniqueness()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        Assert.Empty(await db.Database.GetPendingMigrationsAsync());
        var connection = db.Database.GetDbConnection();
        await connection.OpenAsync();
        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = """
                SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'ProductPhotos';
                """;
            var indexes = new Dictionary<string, string>();
            await using (var reader = await command.ExecuteReaderAsync())
            {
                while (await reader.ReadAsync())
                {
                    indexes.Add(reader.GetString(0), reader.GetString(1));
                }
            }

            Assert.Contains("UNIQUE", indexes["IX_ProductPhotos_PublicId"]);
            Assert.DoesNotContain("WHERE", indexes["IX_ProductPhotos_PublicId"]);
            Assert.Contains("ProductId", indexes["IX_ProductPhotos_ProductId_SortOrder_Id"]);
            command.CommandText = """
                SELECT pg_get_constraintdef(oid) FROM pg_constraint
                WHERE conname = 'FK_ProductPhotos_Products_ProductId';
                """;
            Assert.Contains("ON DELETE RESTRICT", (string?)await command.ExecuteScalarAsync());
        }
        finally
        {
            await connection.CloseAsync();
        }
    }

    [Fact]
    public async Task Concurrent_registrations_cannot_exceed_eight_active_photos()
    {
        var fake = new Storage();
        using var app = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IImageStorage>();
            services.AddSingleton<IImageStorage>(fake);
        }));
        using var setupScope = app.Services.CreateScope();
        var db = setupScope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var category = Category.Create("Concurrent photo test", $"photo-test-{Guid.NewGuid():N}");
        using var json = JsonDocument.Parse("{}");
        var product = Product.Create(category.Id, "Mesa", $"mesa-{Guid.NewGuid():N}", "", json.RootElement);
        for (var index = 0; index < 7; index++)
        {
            product.AddPhoto(Storage.Url, $"existing-{Guid.NewGuid():N}", null, index);
        }

        db.Categories.Add(category);
        db.Products.Add(product);
        await db.SaveChangesAsync();
        try
        {
            async Task<string> RegisterAsync(string publicId)
            {
                using var scope = app.Services.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<IProductPhotoService>();
                try
                {
                    await service.RegisterAsync(product.Id,
                        new RegisterProductPhotoRequest(publicId, Storage.Url, 1, "signed", null, 7), default);
                    return "created";
                }
                catch (ProductConflictException)
                {
                    return "conflict";
                }
            }

            var outcomes = await Task.WhenAll(
                Task.Run(() => RegisterAsync($"new-{Guid.NewGuid():N}")),
                Task.Run(() => RegisterAsync($"new-{Guid.NewGuid():N}")));
            Assert.Equal(1, outcomes.Count(outcome => outcome == "created"));
            Assert.Equal(1, outcomes.Count(outcome => outcome == "conflict"));
            db.ChangeTracker.Clear();
            Assert.Equal(8, await db.ProductPhotos.CountAsync(photo => photo.ProductId == product.Id));
        }
        finally
        {
            db.ChangeTracker.Clear();
            var photos = await db.ProductPhotos.IgnoreQueryFilters()
                .Where(photo => photo.ProductId == product.Id).ToListAsync();
            db.ProductPhotos.RemoveRange(photos);
            db.Products.Remove(await db.Products.SingleAsync(item => item.Id == product.Id));
            db.Categories.Remove(await db.Categories.SingleAsync(item => item.Id == category.Id));
            await db.SaveChangesAsync();
        }
    }

    private sealed class Storage : IImageStorage
    {
        internal const string Url = "https://res.cloudinary.com/demo/image/upload/photo.jpg";
        internal int DestroyCalls => 0;

        public UploadAuthorization CreateUploadAuthorization(Guid productId) =>
            new("demo", "public-key", 1, "verified-photo", "false", "signed",
                "https://api.cloudinary.com/v1_1/demo/image/upload");

        public Task<VerifiedImage> VerifyUploadAsync(Guid productId, string publicId, string secureUrl,
            long version, string signature, CancellationToken cancellationToken) =>
            Task.FromResult(new VerifiedImage(publicId, Url, "jpg", 100));
    }
}
