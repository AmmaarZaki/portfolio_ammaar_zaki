using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Unit;

[Trait("Category", "Unit")]
public class EmailAddressRuleTests
{
    [Theory]
    [InlineData("ada@example.com")]
    [InlineData("ada.lovelace+portfolio@mail.example.co.uk")]
    public void Given_an_ordinary_address_When_checked_Then_it_is_valid(string email)
    {
        Assert.True(EmailAddressRule.IsValid(email));
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("ada@")]
    [InlineData("@example.com")]
    [InlineData("ada@localhost")]
    [InlineData("ada@example.")]
    [InlineData("ada@.com")]
    [InlineData("Ada <ada@example.com>")]
    [InlineData("ada@example.com\r\nBcc: eve@example.com")]
    [InlineData("ada @example.com")]
    [InlineData(" ada@example.com")]
    [InlineData("")]
    public void Given_a_malformed_address_When_checked_Then_it_is_invalid(string email)
    {
        Assert.False(EmailAddressRule.IsValid(email));
    }
}
