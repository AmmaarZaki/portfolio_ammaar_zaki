using Portfolio.Api.AbuseProtection;
using Portfolio.Api.Contact;

var builder = WebApplication.CreateBuilder(args);

// ILogger writes to the console only; no telemetry (spec §4.1).
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

// App-up only: no ACS check, no rate limit, no CORS (spec §4.3).
builder.Services.AddHealthChecks();

// Validates ContactRequest's data annotations before the endpoint runs; failure -> 400 (spec §4.1).
builder.Services.AddValidation();
builder.Services.AddScoped<IContactService, ContactService>();
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddSingleton<IEmailSender, FakeEmailSender>();
}

builder.Services.AddAbuseProtection();

var app = builder.Build();

app.UseAbuseProtection();

app.MapHealthChecks("/health");
app.MapPost("/api/contact", ContactEndpoints.Send).WithAbuseProtection();

app.Run();
