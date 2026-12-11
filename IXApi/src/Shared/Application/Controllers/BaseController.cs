using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Infrastructure.Persistence.Services;
using Mapster;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Logging;
using IAX.IXApi.Shared.Application.NumberSequences;
using Microsoft.Extensions.DependencyInjection;
using IAX.IXApi.Infrastructure.Persistence.Repositories;

namespace IAX.IXApi.Api.Controllers
{
    [ApiController]
    [Authorize]
    public abstract class BaseController<TEntity, TDto> : ReadOnlyBaseController<TEntity, TDto>
        where TEntity : class
        where TDto : class
    {
        protected BaseController(IBaseService<TEntity> service, ILogger<BaseController<TEntity, TDto>> logger)
            : base(service, logger)
        {
        }


        /// <summary>
        /// Creates a new entity.
        /// </summary>
        [HttpPost]
        public virtual async Task<ActionResult<APIResponse<TDto>>> Create([FromBody] TDto dto, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Creating new record", _entityName);
            
            var entity = dto.Adapt<TEntity>();
            await OnBeforeCreateAsync(entity);
            var sequenceRuntime = HttpContext.RequestServices.GetService<INumberSequenceRuntime>();
            var unitOfWork = HttpContext.RequestServices.GetService<IUnitOfWork>();
            TEntity createdEntity;
            if (sequenceRuntime != null && unitOfWork != null)
            {
                var strategy = unitOfWork.Context.Database.CreateExecutionStrategy();
                createdEntity = await strategy.ExecuteAsync(async () =>
                {
                    await unitOfWork.BeginTransactionAsync(cancellationToken);
                    try
                    {
                        await sequenceRuntime.PrepareCreateAsync(entity, cancellationToken);
                        var persisted = await _service.AddAsync(entity, cancellationToken);
                        await unitOfWork.CommitTransactionAsync(cancellationToken);
                        return persisted;
                    }
                    catch
                    {
                        await unitOfWork.RollbackTransactionAsync(cancellationToken);
                        throw;
                    }
                });
            }
            else
            {
                if (sequenceRuntime != null)
                    await sequenceRuntime.PrepareCreateAsync(entity, cancellationToken);
                createdEntity = await _service.AddAsync(entity, cancellationToken);
            }
            // Re-load with default includes so the returned DTO is fully populated and flattening
            // (e.g. DepartmentName <- Department.Name) doesn't dereference an un-loaded navigation.
            var createdId = typeof(TEntity).GetProperty("RecId")?.GetValue(createdEntity)
                ?? typeof(TEntity).GetProperty("Id")?.GetValue(createdEntity);
            var resultDto = (await ReloadWithDefaultsAsync(createdId, cancellationToken) ?? createdEntity).Adapt<TDto>();

            await OnAfterCreateAsync(resultDto);
            return Ok(APIResponse<TDto>.Ok(resultDto, "Created successfully"));
        }

        /// <summary>
        /// Returns runtime number-sequence behavior using this feature controller's
        /// existing authorization policy. Previewing never consumes a number.
        /// </summary>
        [HttpGet("number-sequence")]
        public virtual async Task<ActionResult<APIResponse<NumberSequenceMetadataDto>>> GetNumberSequence(
            CancellationToken cancellationToken = default)
        {
            var runtime = HttpContext.RequestServices.GetService<INumberSequenceRuntime>();
            if (runtime == null)
                return NotFound(APIResponse<NumberSequenceMetadataDto>.Fail("Number-sequence runtime is unavailable."));

            var metadata = await runtime.GetMetadataAsync(typeof(TEntity), cancellationToken: cancellationToken);
            return metadata == null
                ? NotFound(APIResponse<NumberSequenceMetadataDto>.Fail($"No number sequence is configured for '{_entityName}'."))
                : Ok(APIResponse<NumberSequenceMetadataDto>.Ok(metadata));
        }

        /// <summary>
        /// Updates an existing entity.
        /// </summary>
        [HttpPut("{id}")]
        public virtual async Task<ActionResult<APIResponse<TDto>>> Update(string id, [FromBody] TDto dto, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Updating record with ID: {Id}", _entityName, id);
            
            var existingEntity = await _service.GetByIdAsync(id, cancellationToken: cancellationToken);
            if (existingEntity == null)
            {
                return NotFound(APIResponse<TDto>.Fail($"{_entityName} not found"));
            }

            dto.Adapt(existingEntity);
            await OnBeforeUpdateAsync(existingEntity);
            
            var updatedEntity = await _service.UpdateAsync(existingEntity, cancellationToken);
            // Re-load with default includes so the returned DTO is fully populated and flattening
            // (e.g. DepartmentName <- Department.Name) doesn't dereference an un-loaded navigation.
            var resultDto = (await ReloadWithDefaultsAsync(id, cancellationToken) ?? updatedEntity).Adapt<TDto>();

            await OnAfterUpdateAsync(resultDto);
            return Ok(APIResponse<TDto>.Ok(resultDto, "Updated successfully"));
        }

        /// <summary>
        /// Deletes an entity.
        /// </summary>
        [HttpDelete("{id}")]
        public virtual async Task<ActionResult<APIResponse<bool>>> Delete(string id, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Deleting record with ID: {Id}", _entityName, id);
            
            var entity = await _service.GetByIdAsync(id, cancellationToken: cancellationToken);
            if (entity == null)
            {
                return NotFound(APIResponse<bool>.Fail($"{_entityName} not found"));
            }

            await OnBeforeDeleteAsync(entity);
            await _service.RemoveAsync(entity, cancellationToken);
            await OnAfterDeleteAsync(id);
            
            return Ok(APIResponse<bool>.Ok(true, "Deleted successfully"));
        }

        /// <summary>
        /// Creates a range of entities.
        /// </summary>
        [NonAction]
        public virtual async Task<ActionResult<APIResponse<IEnumerable<TDto>>>> CreateRange([FromBody] IEnumerable<TDto> dtos, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Creating range of records", _entityName);
            
            var entities = dtos.Adapt<IEnumerable<TEntity>>();
            foreach (var entity in entities)
            {
                await OnBeforeCreateAsync(entity);
            }
            
            var createdEntities = await _service.AddRangeAsync(entities, cancellationToken);
            var resultDtos = createdEntities.Adapt<List<TDto>>();
            
            foreach (var resultDto in resultDtos)
            {
                await OnAfterCreateAsync(resultDto);
            }

            return Ok(APIResponse<IEnumerable<TDto>>.Ok(resultDtos, "Created successfully"));
        }

        /// <summary>
        /// Updates a range of entities.
        /// </summary>
        [NonAction]
        public virtual async Task<ActionResult<APIResponse<IEnumerable<TDto>>>> UpdateRange([FromBody] IEnumerable<TDto> dtos, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Updating range of records", _entityName);
            
            var entities = dtos.Adapt<IEnumerable<TEntity>>().ToList();
            var dtosList = dtos.ToList();
            
            var dtoIdProp = typeof(TDto).GetProperty("Id");
            var entityIdProp = typeof(TEntity).GetProperty("Id");
            
            if (dtoIdProp != null && entityIdProp != null)
            {
                for (int i = 0; i < dtosList.Count; i++)
                {
                    var idValue = dtoIdProp.GetValue(dtosList[i]);
                    entityIdProp.SetValue(entities[i], idValue);
                }
            }

            foreach (var entity in entities)
            {
                await OnBeforeUpdateAsync(entity);
            }
            
            var updatedEntities = await _service.UpdateRangeAsync(entities, cancellationToken);
            var resultDtos = updatedEntities.Adapt<List<TDto>>();
            
            foreach (var resultDto in resultDtos)
            {
                await OnAfterUpdateAsync(resultDto);
            }

            return Ok(APIResponse<IEnumerable<TDto>>.Ok(resultDtos, "Updated successfully"));
        }

        /// <summary>
        /// Deletes a range of entities by ids.
        /// </summary>
        [NonAction]
        public virtual async Task<ActionResult<APIResponse<bool>>> DeleteRange([FromBody] IEnumerable<string> ids, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation("[{EntityName}] - Deleting range of records", _entityName);
            
            var entities = new List<TEntity>();
            foreach (var id in ids)
            {
                var entity = await _service.GetByIdAsync(id, cancellationToken: cancellationToken);
                if (entity != null)
                {
                    await OnBeforeDeleteAsync(entity);
                    entities.Add(entity);
                }
            }

            if (entities.Any())
            {
                await _service.RemoveRangeAsync(entities, cancellationToken);
                foreach (var id in ids)
                {
                    await OnAfterDeleteAsync(id);
                }
            }
            
            return Ok(APIResponse<bool>.Ok(true, "Deleted successfully"));
        }

        #region Hooks

        protected virtual Task OnBeforeCreateAsync(TEntity entity) => Task.CompletedTask;
        protected virtual Task OnAfterCreateAsync(TDto dto) => Task.CompletedTask;
        protected virtual Task OnBeforeUpdateAsync(TEntity entity) => Task.CompletedTask;
        protected virtual Task OnAfterUpdateAsync(TDto dto) => Task.CompletedTask;
        protected virtual Task OnBeforeDeleteAsync(TEntity entity) => Task.CompletedTask;
        protected virtual Task OnAfterDeleteAsync(string id) => Task.CompletedTask;

        #endregion
    }
}
