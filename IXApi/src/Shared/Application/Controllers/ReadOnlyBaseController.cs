using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Infrastructure.Persistence.Services;
using Mapster;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Api.Controllers
{
    /// <summary>
    /// The read half of the CRUD surface: list, paged list and single read, with the default
    /// navigations every read shares. Inherit this directly for a resource the API only reads, so
    /// "read-only" is declared by the base class instead of implied by a row of [NonAction]
    /// overrides that hide the writes. <see cref="BaseController{TEntity, TDto}"/> adds the writes.
    /// </summary>
    [ApiController]
    [Authorize]
    public abstract class ReadOnlyBaseController<TEntity, TDto> : ControllerBase
        where TEntity : class
        where TDto : class
    {
        protected readonly IBaseService<TEntity> _service;
        protected readonly ILogger _logger;
        protected readonly string _entityName;

        protected ReadOnlyBaseController(IBaseService<TEntity> service, ILogger logger)
        {
            _service = service;
            _logger = logger;
            _entityName = typeof(TEntity).Name;
        }

        /// <summary>
        /// Gets all entities.
        /// </summary>
        [HttpGet]
        public virtual async Task<ActionResult<APIResponse<IEnumerable<TDto>>>> GetAll(CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Fetching all records", _entityName);

            // Eager-load the same default navigations as the paged endpoint so DTO flattening
            // (e.g. DepartmentName <- Department.Name over non-nullable navs) doesn't dereference null.
            var defaults = GetDefaultIncludes();
            var entities = defaults is { Length: > 0 }
                ? await _service.GetAllAsync(defaults, cancellationToken)
                : await _service.GetAllAsync(cancellationToken: cancellationToken);

            // Materialize the mapping (Mapster's Adapt to IEnumerable is deferred): keeps any mapping
            // error inside the action (handled -> clean 500) instead of crashing mid-serialization.
            var dtos = entities.Adapt<List<TDto>>();
            return Ok(APIResponse<IEnumerable<TDto>>.Ok(dtos));
        }

        /// <summary>
        /// Gets paged entities based on filter parameters.
        /// </summary>
        [HttpGet("paged")]
        public virtual async Task<ActionResult<APIResponse<IEnumerable<TDto>>>> GetPaged([FromQuery] QueryFilterDto paginationParams, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Fetching paged records", _entityName);

            // Apply default includes if none provided
            if (paginationParams.Includes == null || !paginationParams.Includes.Any())
            {
                var defaults = GetDefaultIncludes();
                if (defaults != null) paginationParams.Includes = defaults.ToList();
            }

            var pagedEntities = await _service.GetPagedAsync(paginationParams, cancellationToken: cancellationToken);
            var dtos = pagedEntities.Items.Adapt<List<TDto>>();

            var response = APIResponse<IEnumerable<TDto>>.Ok(dtos);
            response.Pagination = new PaginationMetadata(pagedEntities.PageNumber, pagedEntities.PageSize, pagedEntities.TotalCount);

            return Ok(response);
        }

        [HttpGet("{id}")]
        public virtual async Task<ActionResult<APIResponse<TDto>>> GetById(string id, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Fetching record with ID: {Id}", _entityName, id);

            // Load the same default navigations as the list endpoints, so one record carries the
            // related data its row carries. With no defaults declared, pass null to the lambda
            // overload instead: that is the signature a service override hooks (WfProcessService),
            // and the includes overload would bypass it.
            var defaults = GetDefaultIncludes();
            var entity = defaults is { Length: > 0 }
                ? await _service.GetByIdAsync(id, defaults, cancellationToken: cancellationToken)
                : await _service.GetByIdAsync(id, include: null!, cancellationToken: cancellationToken);

            if (entity == null)
            {
                _logger.LogWarning("[{EntityName}] - Record with ID: {Id} not found", _entityName, id);
                return NotFound(APIResponse<TDto>.Fail(NotFoundMessage));
            }

            var dto = entity.Adapt<TDto>();
            await OnAfterGetAsync(dto);
            return Ok(APIResponse<TDto>.Ok(dto));
        }

        protected virtual Task OnAfterGetAsync(TDto dto) => Task.CompletedTask;

        /// <summary>
        /// The sentence a read answers with when the record is absent. Override it where the
        /// entity's type name is a D365 table name (VendTable, CustTable) rather than a word the
        /// reader would recognise.
        /// </summary>
        protected virtual string NotFoundMessage => $"{_entityName} not found";

        /// <summary>
        /// Override to specify default includes for the read operations. The write endpoints in
        /// <see cref="BaseController{TEntity, TDto}"/> re-load through the same list.
        /// </summary>
        protected virtual string[]? GetDefaultIncludes() => null;

        /// <summary>
        /// Re-loads an entity with the same default navigations the read endpoints use, so a freshly
        /// created/updated entity (whose navigations the write path didn't eager-load) maps to a
        /// complete DTO without dereferencing a null navigation during flattening. Returns null when
        /// there are no default includes (callers fall back to the entity they already hold).
        /// </summary>
        protected async Task<TEntity?> ReloadWithDefaultsAsync(object? id, CancellationToken cancellationToken)
        {
            var defaults = GetDefaultIncludes();
            if (id is null || defaults is not { Length: > 0 })
                return null;
            return await _service.GetByIdAsync(id, defaults, cancellationToken: cancellationToken);
        }
    }
}
