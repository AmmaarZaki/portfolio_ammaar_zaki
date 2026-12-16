using Microsoft.AspNetCore.Http.HttpResults;
using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Unit;

[Trait("Category", "Unit")]
public class ContactEndpointsTests
{
    private sealed class FakeContactService : IContactService
    {
        public List<ContactRequest> Received { get; } = [];

        public Task SendAsync(ContactRequest request, CancellationToken cancellationToken)
        {
            Received.Add(request);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task Given_a_valid_request_When_Send_is_called_Then_the_service_gets_it_and_the_result_is_Ok()
    {
        var service = new FakeContactService();
        var request = new ContactRequest { Name = "Ada", Email = "ada@example.com", Message = "Hello" };

        var result = await ContactEndpoints.Send(request, service, CancellationToken.None);

        Assert.IsType<Ok>(result.Result);
        Assert.Same(request, Assert.Single(service.Received));
    }
}
