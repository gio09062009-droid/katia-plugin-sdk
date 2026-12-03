# Katia Plugin SDK

SDK inicial para describir y validar manifiestos de plugins de Katia. Esta versión define un contrato de metadatos; no instala, carga ni ejecuta plugins.

## Estado

**Misión 007 — contrato de manifiesto v1.** Incluye un validador puro, sin dependencias externas, y pruebas automatizadas.

## Manifiesto mínimo

```json
{
  "apiVersion": "katia.plugin/v1",
  "id": "example.plugin",
  "version": "1.0.0",
  "name": "Example Plugin",
  "description": "A sample plugin manifest.",
  "permissions": ["profile.read", "chat.reply"],
  "actions": [
    {
      "id": "profile.lookup",
      "name": "Look up profile",
      "description": "Reads an approved profile field.",
      "requiredPermissions": ["profile.read"]
    }
  ]
}
```

## Uso

Requiere Node.js 22 o superior.

```js
import { validatePluginManifest } from "@katia/plugin-sdk";

const result = validatePluginManifest(manifest);
if (!result.valid) {
  console.error(result.errors);
}
```

## Límites de seguridad

- La validación comprueba forma y consistencia del manifiesto, no la identidad del autor.
- No verifica firmas ni hashes de paquetes.
- No concede permisos ni reemplaza la autorización del Runtime.
- No descarga, importa ni ejecuta código.
- Los permisos efectivos deben concederse por separado y comprobarse en cada acción.
- El manifiesto no debe contener secretos ni datos personales.

El Worker, Runtime y Store todavía necesitan adaptadores autenticados e integración probada antes de cualquier uso real.

## Robustez del validador

El validador acepta objetos planos con forma JSON y rechaza propiedades heredadas, getters/setters, símbolos, arrays dispersos y estructuras exóticas. Cada lista de permisos admite como máximo 100 elementos y el manifiesto admite hasta 50 acciones.

Esta validación comprueba metadatos y consistencia estructural; no autentica al publicador, no verifica firmas ni hashes de paquetes y no convierte el plugin en seguro para ejecutarlo.
