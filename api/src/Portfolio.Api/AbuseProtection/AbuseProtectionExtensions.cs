using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.Metadata;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;

namespace Portfolio.Api.AbuseProtection;

// Rate limits, forwarded headers, body cap and CORS for the contact endpoint (spec §4.2, §4.3).
public static class AbuseProtectionExtensions
{
    public const string ContactPolicy = "contact";
    public const long MaxBodyBytes = 16 * 1024;

    public static IServiceCollection AddAbuseProtection(this IServiceCollection services)
    {
        // Container Apps ingress appends the caller's IP as the last X-Forwarded-For entry;
        // anything before it came from the client and is ignored. The ingress address isn't fixed, so trust any.
        services.Configure<ForwardedHeadersOptions>(o =>
        {
            o.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
            o.ForwardLimit = 1;
            o.KnownIPNetworks.Clear();
            o.KnownProxies.Clear();
        });

        // One shared global window for the whole app. Max 1 replica keeps in-memory counts exact (spec §4.2).
        var global = new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
        {
            PermitLimit = 50,
            Window = TimeSpan.FromHours(24),
            QueueLimit = 0,
        });

        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            // Per-IP first, then global: a request the per-IP window rejects never spends a global permit.
            // Disposing an idle chained partition leaves the shared global limiter alone.
            o.AddPolicy(ContactPolicy, context => RateLimitPartition.Get(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => RateLimiter.CreateChained(
                    new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromHours(1),
                        QueueLimit = 0,
                    }),
                    global)));
        });

        // Apex only, in every environment: no Development exception, no PR previews (spec §4.3, §4.5).
        services.AddCors(o => o.AddPolicy(ContactPolicy, p => p
            .WithOrigins("https://ammaarzaki.com")
            .WithMethods("POST")
            .WithHeaders("Content-Type")
            .DisallowCredentials()
            .SetPreflightMaxAge(TimeSpan.FromMinutes(10))));

        return services;
    }

    public static WebApplication UseAbuseProtection(this WebApplication app)
    {
        app.UseForwardedHeaders();
        // Before the rate limiter: preflights never spend a permit, and a 429 still carries CORS headers so the form can read it.
        app.UseCors();
        app.UseRateLimiter();
        // Kestrel enforces the endpoint's size limit while the body streams in (chunked included).
        // Rejecting an oversized Content-Length up front also covers servers without that feature (TestServer).
        app.Use(async (context, next) =>
        {
            var limit = context.GetEndpoint()?.Metadata.GetMetadata<IRequestSizeLimitMetadata>()?.MaxRequestBodySize;
            if (limit is not null && context.Request.ContentLength > limit)
            {
                context.Response.StatusCode = StatusCodes.Status413PayloadTooLarge;
                return;
            }

            await next(context);
        });
        return app;
    }

    public static RouteHandlerBuilder WithAbuseProtection(this RouteHandlerBuilder endpoint) =>
        endpoint
            .RequireRateLimiting(ContactPolicy)
            .RequireCors(ContactPolicy)
            .WithMetadata(new RequestSizeLimitAttribute(MaxBodyBytes));
}
