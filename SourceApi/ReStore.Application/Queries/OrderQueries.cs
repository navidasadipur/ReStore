using MediatR;
using ReStore.Application.Common;
using ReStore.Application.DTOs;
using ReStore.Domain.Entities.OrderAggregare;

namespace ReStore.Application.Queries;

public class OrderListQuery : BaseQuery, IRequest<PaginatedResponseListDto<OrderDto>>;

public sealed class AdminOrderQuery : BaseQuery, IRequest<PaginatedResponseListDto<OrderDto>>
{
    public ShippingStatus? ShippingStatus { get; set; }
}

public class OrderDetailQuery : BaseDetailQuery, IRequest<DtoReturnOne<OrderDto>>;
