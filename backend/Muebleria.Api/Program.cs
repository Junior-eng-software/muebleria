using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Muebleria.Api.Authentication;
using Muebleria.Api.Categories;
using Muebleria.Api.Catalog;
using Muebleria.Api.Products;
using FluentValidation;
using Muebleria.Application.Categories;
using Muebleria.Application.Catalog;
using Muebleria.Application.Products;
using Muebleria.Infrastructure;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();

const string localFrontendCorsPolicy = "LocalFrontend";

builder.Services.AddCors(options =>
{
    options.AddPolicy(localFrontendCorsPolicy, policy =>
    {
        policy
            .WithOrigins("http://localhost:3000", "http://127.0.0.1:3000")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ICatalogService, CatalogService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IProductPhotoService, ProductPhotoService>();
builder.Services.AddScoped<ProductAttributeValidation>();
builder.Services.AddScoped<IValidator<CreateProductRequest>, CreateProductRequestValidator>();
builder.Services.AddScoped<IValidator<UpdateProductRequest>, UpdateProductRequestValidator>();
builder.Services.AddScoped<IValidator<UploadSignatureRequest>, UploadSignatureRequestValidator>();
builder.Services.AddScoped<IValidator<RegisterProductPhotoRequest>, RegisterProductPhotoRequestValidator>();
builder.Services.AddScoped<IValidator<CreateCategoryRequest>, CreateCategoryRequestValidator>();
builder.Services.AddScoped<IValidator<UpdateCategoryRequest>, UpdateCategoryRequestValidator>();
builder.Services.AddScoped<IValidator<CreateAttributeDefinitionRequest>, CreateAttributeDefinitionRequestValidator>();
builder.Services.AddScoped<IValidator<UpdateAttributeDefinitionRequest>, UpdateAttributeDefinitionRequestValidator>();
builder.Services.AddSingleton(TimeProvider.System);
var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
    ?? throw new InvalidOperationException("JWT configuration is required.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(jwtOptions.SigningKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                context.Token = context.Request.Cookies[AuthCookieNames.AccessToken];
                return Task.CompletedTask;
            },
        };
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(
        AuthorizationPolicies.AdminOnly,
        policy => policy.RequireAuthenticatedUser().RequireRole(IdentityRoles.Admin));
});
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter(
        AuthEndpoints.LoginRateLimitPolicy,
        limiterOptions =>
        {
            limiterOptions.PermitLimit = 5;
            limiterOptions.Window = TimeSpan.FromMinutes(1);
            limiterOptions.QueueLimit = 0;
            limiterOptions.AutoReplenishment = true;
        });
});

var app = builder.Build();

var adminRoleCreated = await app.Services.InitializeIdentityAsync();
app.Logger.LogInformation(
    adminRoleCreated ? "Required Identity data was seeded." : "Required Identity data already exists.");

if (app.Environment.IsDevelopment())
{
    app.UseCors(localFrontendCorsPolicy);
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapCategoryEndpoints();
app.MapCatalogEndpoints();
app.MapProductEndpoints();
app.MapProductPhotoEndpoints();

app.MapGet(
    "/health",
    async (MuebleriaDbContext dbContext, CancellationToken cancellationToken) =>
    {
        var canConnect = await dbContext.Database.CanConnectAsync(cancellationToken);

        return canConnect
            ? Results.Ok(new { status = "healthy" })
            : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    });

app.Run();

/// <summary>
/// Exposes the entry point to integration tests.
/// </summary>
public partial class Program;
