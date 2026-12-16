using Microsoft.AspNetCore.Http.HttpResults;

namespace Portfolio.Api.Contact;

public static class ContactEndpoints
{
    // Validation runs before this via AddValidation(); invalid bodies never get here.
    public static async Task<Results<Ok, ProblemHttpResult>> Send(
        ContactRequest request, IContactService service, CancellationToken cancellationToken)
    {
        try
        {
            await service.SendAsync(request, cancellationToken);
        }
        catch (EmailSendFailedException)
        {
            // A generic 502: no message content and no provider detail (spec §4.1).
            return TypedResults.Problem(statusCode: StatusCodes.Status502BadGateway, title: "The message could not be sent.");
        }

        return TypedResults.Ok();
    }
}
