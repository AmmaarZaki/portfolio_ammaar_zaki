using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Integration;

// Spec §4.2 (rate limits and proxies). Each test builds its own server, so the in-memory counts start at zero.
[Trait("Category", "Integration")]
public class AbuseProtectionTests : IClassFixture<WebApplicationFactory<Program>>
{
    private sealed class NoopEmailSender : IEmailSender
    {
        public Task SendAsync(EmailMessage message, CancellationToken cancellationToken) => Task.CompletedTask;
    }

    private readonly HttpClient _client;

    public AbuseProtectionTests(WebApplicationFactory<Program> factory)
    {
        _client = factory
            .WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IEmailSender>(new NoopEmailSender())))
            .CreateClient();
    }

    private static readonly object ValidBody = new { name = "Ada", email = "ada@example.com", message = "Hello" };

    private Task<HttpResponseMessage> PostFrom(string forwardedFor, object? body = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/contact")
        {
            // Serialised up front so the request carries a Content-Length, as browsers send it.
            Content = new StringContent(JsonSerializer.Serialize(body ?? ValidBody), Encoding.UTF8, "application/json"),
        };
        request.Headers.Add("X-Forwarded-For", forwardedFor);
        return _client.SendAsync(request);
    }

    private async Task PostOkTimes(int times, string forwardedFor)
    {
        for (var i = 0; i < times; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await PostFrom(forwardedFor)).StatusCode);
        }
    }

    [Fact]
    public async Task Given_five_posts_from_one_ip_When_a_sixth_is_posted_Then_429()
    {
        await PostOkTimes(5, "203.0.113.1");

        var response = await PostFrom("203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Given_one_ip_is_limited_When_another_ip_posts_Then_200()
    {
        await PostOkTimes(5, "203.0.113.1");

        var response = await PostFrom("203.0.113.2");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Given_a_client_fakes_an_earlier_forwarded_entry_When_it_varies_Then_the_ingress_ip_is_still_limited()
    {
        for (var i = 1; i <= 5; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await PostFrom($"198.51.100.{i}, 203.0.113.1")).StatusCode);
        }

        var response = await PostFrom("198.51.100.99, 203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Given_fifty_posts_across_many_ips_When_a_fresh_ip_posts_Then_429()
    {
        for (var ip = 1; ip <= 10; ip++)
        {
            await PostOkTimes(5, $"203.0.113.{ip}");
        }

        var response = await PostFrom("203.0.113.200");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Given_a_body_over_16_kb_When_posted_Then_413()
    {
        // Valid fields plus an unknown padding property, so only the size can reject it.
        var body = new { name = "Ada", email = "ada@example.com", message = "Hello", padding = new string('p', 16 * 1024) };

        var response = await PostFrom("203.0.113.1", body);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
    }

    [Fact]
    public async Task Given_a_body_just_under_16_kb_When_posted_Then_200()
    {
        var body = new { name = "Ada", email = "ada@example.com", message = "Hello", padding = new string('p', 16 * 1024 - 100) };

        var response = await PostFrom("203.0.113.1", body);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Given_many_health_calls_from_one_ip_When_called_again_Then_200()
    {
        for (var i = 0; i < 60; i++)
        {
            var request = new HttpRequestMessage(HttpMethod.Get, "/health");
            request.Headers.Add("X-Forwarded-For", "203.0.113.1");
            Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(request)).StatusCode);
        }
    }

    [Fact]
    public async Task Given_one_ip_is_rejected_repeatedly_When_others_post_Then_the_rejections_do_not_use_up_the_global_cap()
    {
        await PostOkTimes(5, "203.0.113.1");
        for (var i = 0; i < 50; i++)
        {
            Assert.Equal(HttpStatusCode.TooManyRequests, (await PostFrom("203.0.113.1")).StatusCode);
        }

        var response = await PostFrom("203.0.113.2");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // Spec §4.3: CORS on /api/contact only, apex origin only, in every environment (tests run as Development).
    private Task<HttpResponseMessage> Preflight(string path, string origin)
    {
        var request = new HttpRequestMessage(HttpMethod.Options, path);
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", "content-type");
        return _client.SendAsync(request);
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) ? string.Join(",", values) : null;

    [Fact]
    public async Task Given_the_apex_origin_When_it_preflights_contact_Then_post_and_content_type_are_allowed_for_ten_minutes()
    {
        var response = await Preflight("/api/contact", "https://ammaarzaki.com");

        Assert.Equal("https://ammaarzaki.com", Header(response, "Access-Control-Allow-Origin"));
        Assert.Equal("POST", Header(response, "Access-Control-Allow-Methods"));
        Assert.Equal("content-type", Header(response, "Access-Control-Allow-Headers")?.ToLowerInvariant());
        Assert.Equal("600", Header(response, "Access-Control-Max-Age"));
        Assert.Null(Header(response, "Access-Control-Allow-Credentials"));
    }

    [Theory]
    [InlineData("https://www.ammaarzaki.com")]
    [InlineData("http://ammaarzaki.com")]
    [InlineData("https://preview-12.azurestaticapps.net")]
    [InlineData("http://localhost:4200")]
    public async Task Given_another_origin_When_it_preflights_contact_Then_no_origin_is_allowed(string origin)
    {
        var response = await Preflight("/api/contact", origin);

        Assert.Null(Header(response, "Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Given_the_apex_origin_When_it_posts_contact_Then_the_response_allows_it()
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/contact")
        {
            Content = new StringContent(JsonSerializer.Serialize(ValidBody), Encoding.UTF8, "application/json"),
        };
        request.Headers.Add("Origin", "https://ammaarzaki.com");

        var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("https://ammaarzaki.com", Header(response, "Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Given_the_apex_origin_When_it_calls_health_Then_no_cors_headers()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/health");
        request.Headers.Add("Origin", "https://ammaarzaki.com");

        var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Null(Header(response, "Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Given_the_apex_origin_is_rate_limited_When_it_posts_Then_the_429_is_readable_by_the_site()
    {
        await PostOkTimes(5, "203.0.113.1");
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/contact")
        {
            Content = new StringContent(JsonSerializer.Serialize(ValidBody), Encoding.UTF8, "application/json"),
        };
        request.Headers.Add("Origin", "https://ammaarzaki.com");
        request.Headers.Add("X-Forwarded-For", "203.0.113.1");

        var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        Assert.Equal("https://ammaarzaki.com", Header(response, "Access-Control-Allow-Origin"));
    }
}
