using MediatR;
using Microsoft.EntityFrameworkCore;
using ReStore.Application.Commands;
using ReStore.Application.Common;
using ReStore.Application.Controls;
using ReStore.Domain.Interfaces.Common;
using ReStore.Domain.Entities.OrderAggregare;
using ReStore.Infrastructure.Persistence;

namespace ReStore.Infrastructure.Repositories;

public sealed class AdjustStockHandler(StoreContext context) : IRequestHandler<AdjustStockCommand, UpdateReturn>
{
    public async Task<UpdateReturn> Handle(AdjustStockCommand request, CancellationToken cancellationToken)
    {
        const int limit = ProductControls.MaximumStock;
        if (request.Delta is 0 or < -limit or > limit || request.Version < 0)
            return new UpdateReturn("مقدار تغییر موجودی معتبر نیست.");

        // Check the preview version and bounds in the same SQL write, including on retries.
        var candidates = context.Products
            .Where(p => p.ProductId == request.ProductId && !p.IsArchived && p.StockVersion == request.Version
                && p.QuantityInStock >= -request.Delta && p.QuantityInStock <= limit - request.Delta);
        if (request.Delta < 0)
        {
            // Abandoned payment attempts can stay pending, so protect only recent checkouts.
            var cutoff = DateTime.UtcNow.AddMinutes(-30);
            var pendingItems = context.Orders
                .Where(order => order.OrderStatus == OrderStatus.Pending && context.PaymentAttempts.Any(attempt =>
                    attempt.OrderId == order.OrderId && attempt.Status == PaymentAttemptStatus.Pending
                    && attempt.CreatedAtUtc >= cutoff))
                .SelectMany(order => order.OrderItems)
                .Where(item => item.ItemOrdered.ProductId == request.ProductId);
            candidates = candidates.Where(p => p.QuantityInStock + request.Delta >= pendingItems.Sum(item => item.Quantity));
        }

        var affected = await candidates
            .ExecuteUpdateAsync(update => update
                .SetProperty(p => p.QuantityInStock, p => p.QuantityInStock + request.Delta)
                .SetProperty(p => p.StockVersion, p => p.StockVersion + 1), cancellationToken);

        return affected == 1
            ? new UpdateReturn(new DomainResponse())
            : new UpdateReturn("تغییر ثبت نشد. موجودی فعلی یا سفارش‌های در حال پرداخت را بررسی کنید.");
    }
}
