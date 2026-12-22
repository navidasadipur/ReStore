using MediatR;
using Microsoft.EntityFrameworkCore;
using ReStore.Application.Commands;
using ReStore.Application.Common;
using ReStore.Domain.Entities.OrderAggregare;
using ReStore.Domain.Interfaces.Common;
using ReStore.Infrastructure.Persistence;

namespace ReStore.Infrastructure.Repositories;

public sealed class SetShippingHandler(StoreContext context) : IRequestHandler<SetShippingCommand, UpdateReturn>
{
    public async Task<UpdateReturn> Handle(SetShippingCommand request, CancellationToken cancellationToken)
    {
        if (request.Target is not (ShippingStatus.Preparing or ShippingStatus.Shipped))
            return new UpdateReturn("وضعیت ارسال معتبر نیست.");

        var previous = request.Target == ShippingStatus.Shipped
            ? ShippingStatus.Preparing : ShippingStatus.AwaitingPreparation;
        var changed = await context.Orders
            .Where(o => o.OrderId == request.OrderId && o.OrderStatus == OrderStatus.PaymentReceived
                && o.ShippingStatus == previous)
            .ExecuteUpdateAsync(update => update.SetProperty(o => o.ShippingStatus, request.Target), cancellationToken);
        return changed == 1 ? new UpdateReturn(new DomainResponse())
            : new UpdateReturn("وضعیت سفارش یا پرداخت اجازه این تغییر را نمی‌دهد.");
    }
}
