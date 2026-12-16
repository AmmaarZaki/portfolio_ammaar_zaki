using Microsoft.AspNetCore.Http.HttpResults;

namespace Portfolio.Api.Contact;

public static class ContactEndpoints
{
    // Validation runs before this via AddValidation(); invalid bodies never get here.
    public static async Task<Ok> Send(ContactRequest request, IContactService service, CancellationToken cancellationToken)
    {
        await service.SendAsync(request, cancellationToken);
        return TypedResults.Ok();
    }
}
