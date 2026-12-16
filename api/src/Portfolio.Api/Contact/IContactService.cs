namespace Portfolio.Api.Contact;

public interface IContactService
{
    Task SendAsync(ContactRequest request, CancellationToken cancellationToken);
}
