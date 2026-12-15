# Modelo entidad-relación de TripSplit

El diagrama corresponde a las tablas y columnas definidas en `server/database/schema.sql`.

```mermaid
erDiagram
    usuarios {
        int id PK
        varchar nombre
        varchar correo UK
        varchar contrasena_hash
        timestamp creado_en
    }

    viajes {
        int id PK
        varchar nombre
        varchar destino
        date fecha_inicio
        date fecha_fin
        decimal presupuesto_total
        int organizador_id FK
        char codigo_invitacion UK
        timestamp creado_en
    }

    participantes_viaje {
        int id PK
        int viaje_id FK
        int usuario_id FK
        enum rol
        timestamp unido_en
    }

    solicitudes_union {
        int id PK
        int viaje_id FK
        int usuario_id FK
        timestamp solicitada_en
    }

    actividades {
        int id PK
        int viaje_id FK
        varchar titulo
        varchar descripcion
        varchar lugar
        varchar categoria
        date fecha
        time hora
        time hora_fin
        decimal costo_estimado
        int responsable_id FK
        int creado_por FK
    }

    gastos {
        int id PK
        int viaje_id FK
        varchar descripcion
        decimal monto
        enum categoria
        date fecha
        int pagado_por FK
        timestamp creado_en
    }

    gasto_participantes {
        int id PK
        int gasto_id FK
        int usuario_id FK
        decimal monto_asignado
    }

    pagos {
        int id PK
        int viaje_id FK
        int de_usuario_id FK
        int a_usuario_id FK
        decimal monto
        date fecha
    }

    items_equipaje {
        int id PK
        int viaje_id FK
        varchar nombre
        boolean listo
        varchar tipo
        varchar categoria
        enum prioridad
        int asignado_a FK
        int creado_por FK
    }

    usuarios ||--o{ viajes : organiza
    usuarios ||--o{ participantes_viaje : participa
    viajes ||--o{ participantes_viaje : incluye
    usuarios ||--o{ solicitudes_union : solicita
    viajes ||--o{ solicitudes_union : recibe
    viajes ||--o{ actividades : contiene
    usuarios ||--o{ actividades : crea
    usuarios o|--o{ actividades : responsable
    viajes ||--o{ gastos : registra
    usuarios ||--o{ gastos : paga
    gastos ||--o{ gasto_participantes : reparte
    usuarios ||--o{ gasto_participantes : participa
    viajes ||--o{ pagos : registra
    usuarios ||--o{ pagos : envia
    usuarios ||--o{ pagos : recibe
    viajes ||--o{ items_equipaje : contiene
    usuarios o|--o{ items_equipaje : asignado
    usuarios ||--o{ items_equipaje : crea
```

`PK`, `FK` y `UK` indican claves primarias, foráneas y únicas. `responsable_id` y `asignado_a` son opcionales. La tabla `solicitudes_union` representa solicitudes pendientes; su estado no se almacena como una columna.
