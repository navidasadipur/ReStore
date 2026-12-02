using ReStore.Api.Extensions;
using ReStore.Application.IoC;
using ReStore.Application.Interfaces;
using ReStore.Infrastructure.IoC;
using ReStore.Infrastructure.Payments;

var builder = WebApplication.CreateBuilder(args);
if (string.IsNullOrEmpty(builder.Configuration["urls"]))
{
    var profile = builder.Configuration["ListenProfile"] ?? "Default";
    var urls = builder.Configuration[$"ListenUrls:{profile}"]
        ?? throw new InvalidOperationException($"Missing ListenUrls:{profile}.");
    builder.WebHost.UseUrls(urls.Split(';', StringSplitOptions.RemoveEmptyEntries));
}
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApiServices(builder.Configuration);
builder.Services.AddHttpClient<IZarinpalPaymentService, ZarinpalPaymentService>(client =>
    client.Timeout = TimeSpan.FromSeconds(10))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

var app = builder.Build();
app.Logger.LogInformation("ZarinPal configuration mode: {Mode}",
    app.Services.GetRequiredService<ZarinpalSettings>().Mode);
await app.InitializeDatabaseAsync();
app.UseApi();
await app.RunAsync();
