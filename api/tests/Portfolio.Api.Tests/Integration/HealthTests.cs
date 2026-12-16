using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Portfolio.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class HealthTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Given_the_app_is_running_When_health_is_called_Then_200()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
