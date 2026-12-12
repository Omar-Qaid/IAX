using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>
/// The refusal shape every migrated controller now depends on. These pin the three things a
/// caller relies on: the status, that a message is always present, and whether the payload
/// travels bare or inside the envelope.
/// </summary>
public sealed class ServiceOutcomeResultsTests
{
    private sealed class TestController : ControllerBase
    {
    }

    private static readonly TestController Controller = new();

    private static APIResponse<object> FailBody(IActionResult result)
    {
        var objectResult = Assert.IsAssignableFrom<ObjectResult>(result);
        return Assert.IsType<APIResponse<object>>(objectResult.Value);
    }

    [Fact]
    public void Refuse_answers_422_with_the_service_sentence()
    {
        var result = Controller.Refuse("The journal is already posted.");

        Assert.IsType<UnprocessableEntityObjectResult>(result);
        var body = FailBody(result);
        Assert.False(body.Success);
        Assert.Equal("The journal is already posted.", body.Message);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Refuse_falls_back_when_the_service_reported_no_reason(string? error)
    {
        // The point of the fallback: a client never has to invent the sentence a user reads.
        var body = FailBody(Controller.Refuse(error, "Posting failed."));

        Assert.Equal("Posting failed.", body.Message);
    }

    [Fact]
    public void Refuse_without_a_fallback_still_carries_a_sentence()
    {
        var body = FailBody(Controller.Refuse(null));

        Assert.Equal(ServiceOutcomeResults.UnspecifiedRefusal, body.Message);
        Assert.False(string.IsNullOrWhiteSpace(body.Message));
    }

    [Fact]
    public void OkOrRefuse_leaves_a_successful_payload_bare()
    {
        var payload = new { recId = 7 };

        var result = Controller.OkOrRefuse(payload, error: null);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Same(payload, ok.Value);
    }

    private sealed record Payload(long RecId);

    [Fact]
    public void EnvelopeOrRefuse_puts_a_successful_payload_in_the_envelope()
    {
        var payload = new Payload(7);

        var result = Controller.EnvelopeOrRefuse(payload, error: null);

        var ok = Assert.IsType<OkObjectResult>(result);
        // The envelope keeps the payload's own type, so a client's APIResponse<T> deserializes.
        var body = Assert.IsType<APIResponse<Payload>>(ok.Value);
        Assert.True(body.Success);
        Assert.Same(payload, body.Data);
    }

    [Fact]
    public void Both_overloads_refuse_a_missing_result_the_same_way()
    {
        var bare = Controller.OkOrRefuse<object>(null, "Nothing to post.");
        var enveloped = Controller.EnvelopeOrRefuse<object>(null, "Nothing to post.");

        Assert.IsType<UnprocessableEntityObjectResult>(bare);
        Assert.IsType<UnprocessableEntityObjectResult>(enveloped);
        Assert.Equal("Nothing to post.", FailBody(bare).Message);
        Assert.Equal("Nothing to post.", FailBody(enveloped).Message);
    }

    [Fact]
    public void NotFoundOrRefuse_separates_an_absent_record_from_a_refusal()
    {
        // No reason means the key matched nothing; a reason means a rule said no.
        var absent = Controller.NotFoundOrRefuse(null, "Journal not found");
        var refused = Controller.NotFoundOrRefuse("Period is closed.");

        Assert.IsType<NotFoundObjectResult>(absent);
        Assert.IsType<UnprocessableEntityObjectResult>(refused);
        // The 404 carries a sentence too, so a client reads one shape on every refusal.
        Assert.Equal("Journal not found", FailBody(absent).Message);
        Assert.Equal("Period is closed.", FailBody(refused).Message);
    }

    [Fact]
    public void NotFoundOrRefuse_supplies_a_sentence_when_the_caller_names_none()
    {
        Assert.Equal(
            ServiceOutcomeResults.NothingFound,
            FailBody(Controller.NotFoundOrRefuse(null)).Message);
    }

    [Fact]
    public void EnvelopeOrNotFound_envelopes_a_result_and_distinguishes_absence_from_refusal()
    {
        var payload = new Payload(11);

        var found = Controller.EnvelopeOrNotFound(payload, error: null, "Journal not found");
        var ok = Assert.IsType<OkObjectResult>(found);
        Assert.Same(payload, Assert.IsType<APIResponse<Payload>>(ok.Value).Data);

        Assert.IsType<NotFoundObjectResult>(
            Controller.EnvelopeOrNotFound<Payload>(null, error: null, "Journal not found"));
        Assert.IsType<UnprocessableEntityObjectResult>(
            Controller.EnvelopeOrNotFound<Payload>(null, "Period is closed.", "Journal not found"));
    }

    [Theory]
    [InlineData(400, typeof(BadRequestObjectResult))]
    [InlineData(404, typeof(NotFoundObjectResult))]
    [InlineData(422, typeof(UnprocessableEntityObjectResult))]
    public void PresentOutcome_keeps_the_typed_result_for_each_mapped_status(int status, Type expected)
    {
        // The controller tests assert these by type, so a bare StatusCode(status, body) - which
        // produces a plain ObjectResult - would not do.
        var result = Controller.PresentOutcome(status, "Refused.", data: null, fallback: "Failed.");

        Assert.IsType(expected, result);
        Assert.Equal("Refused.", FailBody(result).Message);
    }

    [Fact]
    public void PresentOutcome_passes_an_unmapped_status_through()
    {
        var result = Controller.PresentOutcome(409, message: null, data: null, fallback: "Failed.");

        var objectResult = Assert.IsType<ObjectResult>(result);
        Assert.Equal(409, objectResult.StatusCode);
        Assert.Equal("Failed.", FailBody(result).Message);
    }

    [Fact]
    public void PresentOutcome_envelopes_the_payload_on_200_and_carries_the_message()
    {
        var payload = new { voucher = "GJ-1" };

        var result = Controller.PresentOutcome(200, "Posted.", payload, fallback: "Failed.");

        var ok = Assert.IsType<OkObjectResult>(result);
        var body = Assert.IsType<APIResponse<object>>(ok.Value);
        Assert.True(body.Success);
        Assert.Same(payload, body.Data);
        Assert.Equal("Posted.", body.Message);
    }
}
