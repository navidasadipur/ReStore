using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Refit;
using ReStore.Api.Services;

namespace ReStore.Api.Controllers;

public class AiAssistantController(IMcpChatClient client) : BaseApiController
{
    [HttpPost("chat")]
    [HttpPost("/aiAssistant/chat")]
    public async Task<ActionResult<AssistantReply>> Chat([FromBody] AiAssistantMessage request, CancellationToken cancellationToken)
    {
        try
        {
            var reply = await client.ChatAsync(request, cancellationToken);
            if (reply?.ToolCall is { } call && call.Name == "show_catalog" && !string.IsNullOrWhiteSpace(call.CallId)
                && request.FrontendTools?.Contains(call.Name) == true)
                return new AssistantReply(null, call, reply.ConversationId);
            if (string.IsNullOrWhiteSpace(reply?.Answer)) return StatusCode(StatusCodes.Status502BadGateway);
            return new AssistantReply(reply.Answer, ConversationId: reply.ConversationId);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return StatusCode(StatusCodes.Status504GatewayTimeout);
        }
        catch (ApiException error)
        {
            return StatusCode(error.StatusCode == System.Net.HttpStatusCode.GatewayTimeout
                ? StatusCodes.Status504GatewayTimeout : StatusCodes.Status502BadGateway);
        }
        catch (HttpRequestException)
        {
            return StatusCode(StatusCodes.Status502BadGateway);
        }
    }

    [HttpPost("/aiAssistant/pingChat")]
    public async Task<ActionResult<AiAssistantMessage>> PingChat([FromBody] AiAssistantMessage request, CancellationToken cancellationToken)
    {
            return new AiAssistantMessage($"This message is from ping chat. this was sent: {request.Message}");
    }
}


public sealed record AiAssistantMessage([Required] string Message, string[]? FrontendTools = null,
    string? CatalogSearch = null, AssistantToolResult? ToolResult = null, string? ConversationId = null);
public sealed record AssistantToolResult(string CallId, bool Success, string Detail);
public sealed record AssistantToolCall(string CallId, string Name, System.Text.Json.JsonElement Arguments);
public sealed record AssistantReply(string? Message, AssistantToolCall? ToolCall = null, string? ConversationId = null);
