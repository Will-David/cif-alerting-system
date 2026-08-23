# Middleware

## validate.js

Middleware de validation Zod pour les request bodies, params et query parameters.

**Utilisation :**
```javascript
const { validate } = require('./middleware/validate');
const { z } = require('zod');

const clientSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  is_pep: z.boolean().optional().default(false),
});

router.post('/clients', validate(clientSchema), controller.create);
```

**Format d'erreur 400 :**
```json
{
  "error": "Validation error",
  "details": [
    { "field": "first_name", "message": "Le prenom est requis" }
  ]
}
```

**Parametres :**
- `schema` : Schema Zod a valider
- `source` : `'body'` (defaut), `'params'` ou `'query'`

## errorHandler.js

Middleware global de gestion des erreurs. Attrape les erreurs non gerees et retourne un JSON standardise.

**Export :**
- `errorHandler` : middleware Express (4 params)
- `notFound(message)` : helper pour creer des erreurs 404

**Utilisation :**
```javascript
const { notFound } = require('./middleware/errorHandler');

// Dans un controller :
const client = Client.findById(id);
if (!client) throw notFound('Client non trouve');
```

**Gestion automatique :**
- `ZodError` -> 400 avec details
- `UNIQUE constraint failed` -> 409
- `CHECK constraint failed` -> 400
- `statusCode === 404` -> 404
- Autres -> 500
