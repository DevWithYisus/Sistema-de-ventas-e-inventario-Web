namespace Core.Application.Abstractions;

/// <summary>Negocio (tenant) de la petición actual. Lo implementa la API leyendo el token.</summary>
public interface ITenantContext
{
    /// <summary>Guid.Empty significa "sin tenant" (ej. migraciones o tareas de sistema).</summary>
    Guid TenantId { get; }
}

/// <summary>Usuario autenticado de la petición actual.</summary>
public interface ICurrentUser
{
    Guid? UserId { get; }

    /// <summary>Nombre para mostrar (cajero en la tirilla, quién abrió la caja). Null fuera de una petición.</summary>
    string? Nombre => null;

    /// <summary>Para reglas que dependen del contenido de la petición (el resto lo exige cada endpoint).</summary>
    bool TienePermiso(string permiso) => false;
}
