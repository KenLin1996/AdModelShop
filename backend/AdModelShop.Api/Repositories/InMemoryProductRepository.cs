using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public sealed class InMemoryProductRepository : IProductRepository
{
    private readonly IReadOnlyList<Product> _products;
    private readonly Dictionary<string, Product> _productsByCode;

    public InMemoryProductRepository(IEnumerable<Product> products)
    {
        _products = products.ToList();
        _productsByCode = _products.ToDictionary(p => p.Code, StringComparer.OrdinalIgnoreCase);
    }

    public Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult(_products);

    public Task<Product?> FindByCodeAsync(string code, CancellationToken cancellationToken = default) =>
        Task.FromResult(_productsByCode.GetValueOrDefault(code));
}
