using System.Text.Json;
using FluentValidation;
using Muebleria.Application.Categories;
using Muebleria.Application.Catalog;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Tests;

/// <summary>Verifies Category use cases independently of EF Core.</summary>
public sealed class CategoryServiceTests
{
    /// <summary>Create, update, and soft-delete pass through the repository and aggregate.</summary>
    [Fact]
    public async Task Category_lifecycle_uses_repository_and_excludes_deleted_rows()
    {
        var repository = new FakeCategoryRepository();
        var service = CreateService(repository);

        var created = await service.CreateAsync(
            new CreateCategoryRequest("Sofás", null),
            CancellationToken.None);
        var updated = await service.UpdateAsync(
            created.Id,
            new UpdateCategoryRequest("Sofás modulares", "sofas-modulares"),
            CancellationToken.None);
        await service.DeleteAsync(created.Id, CancellationToken.None);

        Assert.Equal("sofas-modulares", updated.Slug);
        Assert.Empty(await service.ListAsync(CancellationToken.None));
        Assert.Null(await service.GetByIdAsync(created.Id, CancellationToken.None));
        Assert.Equal(3, repository.SaveCount);
        Assert.True(Assert.Single(repository.Stored).IsDeleted);
    }

    /// <summary>Attribute create, update, and remove operations preserve aggregate ownership.</summary>
    [Fact]
    public async Task Attribute_lifecycle_is_performed_through_category()
    {
        var repository = new FakeCategoryRepository();
        var service = CreateService(repository);
        var category = await service.CreateAsync(
            new CreateCategoryRequest("Mesas", "mesas"),
            CancellationToken.None);

        var withAttribute = await service.AddAttributeAsync(
            category.Id,
            new CreateAttributeDefinitionRequest("material", "Material", "Text", true),
            CancellationToken.None);
        var updated = await service.UpdateAttributeAsync(
            category.Id,
            "material",
            new UpdateAttributeDefinitionRequest("Peso", "Number", false),
            CancellationToken.None);
        await service.RemoveAttributeAsync(category.Id, "material", CancellationToken.None);

        Assert.Single(withAttribute.Attributes);
        var attribute = Assert.Single(updated.Attributes);
        Assert.Equal("material", attribute.Key);
        Assert.Equal("Number", attribute.DataType);
        Assert.Empty(Assert.Single(repository.Stored).AttributeDefinitions);
    }

    /// <summary>Missing categories and attributes produce the application not-found contract.</summary>
    [Fact]
    public async Task Missing_resources_are_reported()
    {
        var service = CreateService(new FakeCategoryRepository());

        await Assert.ThrowsAsync<CategoryResourceNotFoundException>(() =>
            service.DeleteAsync(Guid.NewGuid(), CancellationToken.None));
    }

    /// <summary>Slugs remain reserved even when their category is soft-deleted.</summary>
    [Fact]
    public async Task Duplicate_slug_is_a_conflict()
    {
        var repository = new FakeCategoryRepository();
        var service = CreateService(repository);
        var existing = await service.CreateAsync(
            new CreateCategoryRequest("Sofás", "sofas"),
            CancellationToken.None);
        await service.DeleteAsync(existing.Id, CancellationToken.None);

        await Assert.ThrowsAsync<CategoryConflictException>(() => service.CreateAsync(
            new CreateCategoryRequest("Otro", "sofas"),
            CancellationToken.None));
    }

    /// <summary>Duplicate attribute keys are surfaced as conflicts.</summary>
    [Fact]
    public async Task Duplicate_attribute_key_is_a_conflict()
    {
        var repository = new FakeCategoryRepository();
        var service = CreateService(repository);
        var category = await service.CreateAsync(
            new CreateCategoryRequest("Mesas", "mesas"),
            CancellationToken.None);
        var request = new CreateAttributeDefinitionRequest("material", "Material", "Text", true);
        await service.AddAttributeAsync(category.Id, request, CancellationToken.None);

        await Assert.ThrowsAsync<CategoryConflictException>(() =>
            service.AddAttributeAsync(category.Id, request, CancellationToken.None));
    }

    /// <summary>FluentValidation rejects invalid API input before persistence.</summary>
    [Fact]
    public async Task Invalid_input_is_rejected_before_repository_use()
    {
        var repository = new FakeCategoryRepository();
        var service = CreateService(repository);

        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(
            new CreateCategoryRequest("", "Not Canonical"),
            CancellationToken.None));
        Assert.Empty(repository.Stored);
    }

    /// <summary>Active product usage blocks removal and type changes but not harmless metadata edits.</summary>
    [Fact]
    public async Task Active_product_usage_guards_attribute_schema()
    {
        var categories = new FakeCategoryRepository();
        var products = new FakeProductRepository { HasActiveUse = true };
        var service = CreateService(categories, products);
        var category = await service.CreateAsync(new CreateCategoryRequest("Mesas", null), CancellationToken.None);
        await service.AddAttributeAsync(category.Id,
            new CreateAttributeDefinitionRequest("material", "Material", "Text", false), CancellationToken.None);
        var savedBefore = categories.SaveCount;

        await Assert.ThrowsAsync<CategoryConflictException>(() => service.UpdateAttributeAsync(category.Id,
            "material", new UpdateAttributeDefinitionRequest("Material", "Number", true), CancellationToken.None));
        await Assert.ThrowsAsync<CategoryConflictException>(() =>
            service.RemoveAttributeAsync(category.Id, "material", CancellationToken.None));
        Assert.Equal(savedBefore, categories.SaveCount);
        Assert.Single(Assert.Single(categories.Stored).AttributeDefinitions);

        var updated = await service.UpdateAttributeAsync(category.Id, "material",
            new UpdateAttributeDefinitionRequest("Material nuevo", "Text", true), CancellationToken.None);
        var attribute = Assert.Single(updated.Attributes);
        Assert.Equal("Material nuevo", attribute.Name);
        Assert.True(attribute.IsFilterable);

        products.HasActiveUse = false;
        await service.UpdateAttributeAsync(category.Id, "material",
            new UpdateAttributeDefinitionRequest("Peso", "Number", false), CancellationToken.None);
        await service.RemoveAttributeAsync(category.Id, "material", CancellationToken.None);
    }

    /// <summary>Deleting a category with an active product is a conflict and leaves both aggregates unchanged.</summary>
    [Fact]
    public async Task Active_product_blocks_category_delete_without_mutation()
    {
        var categories = new FakeCategoryRepository();
        var products = new FakeProductRepository();
        var service = CreateService(categories, products);
        var category = await service.CreateAsync(new CreateCategoryRequest("Mesas", null), CancellationToken.None);
        var product = Product.Create(category.Id, "Mesa", "mesa", "Plain text", EmptyAttributes());
        products.Stored.Add(product);
        var savedBefore = categories.SaveCount;

        var conflict = await Assert.ThrowsAsync<CategoryConflictException>(() =>
            service.DeleteAsync(category.Id, CancellationToken.None));

        Assert.Contains("active products", conflict.Message);
        Assert.Equal(savedBefore, categories.SaveCount);
        Assert.False(Assert.Single(categories.Stored).IsDeleted);
        Assert.Null(Assert.Single(categories.Stored).DeletedAt);
        Assert.False(product.IsDeleted);
        Assert.Equal(category.Id, product.CategoryId);
    }

    /// <summary>Only active products count; an already deleted product cannot prevent category retirement.</summary>
    [Fact]
    public async Task Soft_deleted_product_does_not_block_category_delete()
    {
        var categories = new FakeCategoryRepository();
        var products = new FakeProductRepository();
        var service = CreateService(categories, products);
        var category = await service.CreateAsync(new CreateCategoryRequest("Mesas", null), CancellationToken.None);
        var product = Product.Create(category.Id, "Mesa", "mesa", "Plain text", EmptyAttributes());
        product.SoftDelete(DateTimeOffset.UtcNow);
        products.Stored.Add(product);

        await service.DeleteAsync(category.Id, CancellationToken.None);

        Assert.True(Assert.Single(categories.Stored).IsDeleted);
        Assert.True(product.IsDeleted);
    }

    /// <summary>A category without products keeps its original soft-delete behavior.</summary>
    [Fact]
    public async Task Category_without_products_can_be_deleted()
    {
        var categories = new FakeCategoryRepository();
        var service = CreateService(categories);
        var category = await service.CreateAsync(new CreateCategoryRequest("Mesas", null), CancellationToken.None);

        await service.DeleteAsync(category.Id, CancellationToken.None);

        Assert.True(Assert.Single(categories.Stored).IsDeleted);
        Assert.Equal(2, categories.SaveCount);
    }

    private static JsonElement EmptyAttributes() => JsonDocument.Parse("{}").RootElement.Clone();

    private static CategoryService CreateService(FakeCategoryRepository repository, FakeProductRepository? products = null)
    {
        return new CategoryService(
            repository,
            products ?? new FakeProductRepository(),
            new CreateCategoryRequestValidator(),
            new UpdateCategoryRequestValidator(),
            new CreateAttributeDefinitionRequestValidator(),
            new UpdateAttributeDefinitionRequestValidator(),
            new FixedTimeProvider(new DateTimeOffset(2026, 9, 19, 5, 0, 0, TimeSpan.Zero)));
    }

    private sealed class FakeCategoryRepository : ICategoryRepository
    {
        internal List<Category> Stored { get; } = [];

        internal int SaveCount { get; private set; }

        public Task<IReadOnlyList<Category>> ListAsync(CancellationToken cancellationToken)
        {
            IReadOnlyList<Category> result = Stored.Where(category => !category.IsDeleted).ToArray();
            return Task.FromResult(result);
        }

        public Task<Category?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(Stored.SingleOrDefault(category => category.Id == id && !category.IsDeleted));
        }

        public Task<Category?> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.SingleOrDefault(category => category.Slug == slug && !category.IsDeleted));

        public Task<bool> SlugExistsAsync(
            Guid? excludedId,
            string slug,
            CancellationToken cancellationToken)
        {
            return Task.FromResult(Stored.Any(category =>
                category.Id != excludedId && category.Slug == slug));
        }

        public Task AddAsync(Category category, CancellationToken cancellationToken)
        {
            Stored.Add(category);
            return Task.CompletedTask;
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken)
        {
            SaveCount++;
            return Task.CompletedTask;
        }
    }

    private sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utcNow;
    }

    private sealed class FakeProductRepository : IProductRepository
    {
        public Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        internal bool HasActiveUse { get; set; }

        internal List<Product> Stored { get; } = [];

        public Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Product>>([]);

        public Task<CatalogProductSlice> ListCatalogPageAsync(CatalogProductQuery query, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
            Task.FromResult<Product?>(null);

        public Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken) =>
            Task.FromResult<Product?>(null);

        public Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken) =>
            Task.FromResult<ProductPhoto?>(null);

        public Task<TResult> ExecutePhotoMutationAsync<TResult>(
            Guid productId, Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken) =>
            operation(cancellationToken);

        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            Task.FromResult(false);

        public Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken) =>
            Task.FromResult(HasActiveUse);

        public Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.Any(product => product.CategoryId == categoryId && !product.IsDeleted));

        public Task AddAsync(Product product, CancellationToken cancellationToken) => Task.CompletedTask;

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
