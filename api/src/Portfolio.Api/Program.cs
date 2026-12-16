var builder = WebApplication.CreateBuilder(args);

// ILogger writes to the console only; no telemetry (spec §4.1).
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

// App-up only: no ACS check, no rate limit, no CORS (spec §4.3).
builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");

app.Run();
