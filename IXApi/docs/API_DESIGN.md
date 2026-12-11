# API Design & Communication

This manual outlines the API endpoint structures, response formats, validation mechanisms, and real-time communication details.

---

## 1. Controller Architecture & Base Elements

To ensure uniformity across all endpoints, the system uses two generic base controllers. Inherit
the narrower one when the resource is read-only, so the read-only guarantee is declared by the
base class rather than implied by a row of `[NonAction]` overrides hiding the writes:

```csharp
public abstract class ReadOnlyBaseController<TEntity, TDto> : ControllerBase
public abstract class BaseController<TEntity, TDto> : ReadOnlyBaseController<TEntity, TDto>
```

### Supported Base Operations
`ReadOnlyBaseController` contributes the reads:

*   `GET api/v1/[controller]`: Lists all records.
*   `GET api/v1/[controller]/paged`: Lists paged, filtered, and sorted records.
*   `GET api/v1/[controller]/{id}`: Retrieves a single record by primary key.

`BaseController` adds the writes:

*   `POST api/v1/[controller]`: Creates a new record.
*   `PUT api/v1/[controller]/{id}`: Updates an existing record.
*   `DELETE api/v1/[controller]/{id}`: Soft-deletes a record.
*   `GET api/v1/[controller]/number-sequence`: Reports number-sequence behavior without consuming a number.

`CreateRange`, `UpdateRange` and `DeleteRange` exist for in-process callers and are `[NonAction]`
on the base, so they are never routed; a derived controller does not need to suppress them again.

### Default includes

Override `GetDefaultIncludes()` to name the navigations a resource's reads eager-load. All three
reads apply it, so a single record carries the same related data as its row in the list, and the
write endpoints re-load through the same list before mapping their response. Override
`NotFoundMessage` where the entity's type name is a D365 table name (`VendTable`) rather than a
word the reader would recognise.

---

## 2. API Response & Exception Structures

### Successful Payload Envelope (`APIResponse<T>`)
Every successful API action wraps the returned resource in a consistent standard container:

```json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "data": {
    "id": 123,
    "name": "General Ledger Account"
  },
  "pagination": {
    "currentPage": 1,
    "pageSize": 20,
    "totalCount": 100,
    "totalPages": 5
  }
}
```

### Which refusal shape to use

Two different failures need two different shapes, and the choice is by kind, not by module:

| Failure | Shape | Status |
|---|---|---|
| The request is malformed — a field is missing or invalid | `ValidationProblemDetails`, `errors` keyed by field | 422 |
| A business rule refused an otherwise well-formed request | `APIResponse<T>.Fail(message)`, one sentence | 422 |
| Unhandled exception | `ProblemDetails` from the global handler | 500 |

A malformed request has to say *which field* is wrong, so a form can highlight it; a business
refusal has to say *why* in one sentence a user can read. Do not hand-roll either one. For a
business refusal use the `ControllerBase` extensions in `ServiceOutcomeResults` — `Refuse`,
`OkOrRefuse`, `NotFoundOrRefuse` — which keep the shape and the status consistent and always
carry a message, so the client never has to supply the wording. Anonymous payloads such as
`new { error = ... }` are not a refusal shape: a client then has to recognise three different
bodies for the same kind of outcome.

### Error Payload Envelope (RFC 7807 Problem Details)
In compliance with RFC 7807, unhandled exceptions and validation errors return a `problem+json` payload handled globally:

#### Standard Validation Failure (HTTP 422)
```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.1",
  "title": "One or more validation errors occurred.",
  "status": 422,
  "traceId": "00-5cfa28d904c0a1a0db6192db87d3a0c5-e2fba3d1c920f01a-00",
  "errors": {
    "Email": [
      "The Email field is not a valid e-mail address."
    ]
  }
}
```

#### Resource Not Found (HTTP 404)
```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.4",
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource key 'org-entity-99' was not found.",
  "traceId": "00-5cfa28d904c0a1a0db6192db87d3a0c5-e2fba3d1c920f01a-00"
}
```

---

## 3. Data Transfer & Mapping (Mapster)

Entities and DTOs are mapped automatically using **Mapster** configs.
*   **Inbound DTO Mapping**: Ignores identity-generated values, auditing columns, or foreign keys that should only be set by the server.
*   **Outbound DTO Mapping**: Includes navigation properties and lookup lists for rendering in client dashboards.

---

## 4. Real-time Communication (SignalR)

The system supports real-time communication channels using SignalR Hubs located in the `Infrastructure/Realtime/` folder:

*   **`SysNotificationHub`**: Dispatches instant notifications, workflow assignment alerts, and system broadcast messages to active users.
*   **`SysChatHub`**: Handles real-time messaging, chatroom history, and peer-to-peer communication within the Organization.
