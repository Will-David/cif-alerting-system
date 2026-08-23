/**
 * Schemas Zod -- CIF Alerting System.
 *
 * Schemas de validation pour tous les endpoints.
 * Chaque schema correspond a un request body ou query param.
 *
 * Utilisation :
 *   const { validate } = require('./validate');
 *   const { clientCreateSchema } = require('./schemas');
 *   router.post('/clients', validate(clientCreateSchema), controller.create);
 */

const { z } = require('zod');

// ===============================================================
// Clients
// ===============================================================

/**
 * Schema pour la creation d'un client (POST /api/clients).
 * first_name et last_name sont obligatoires.
 */
const clientCreateSchema = z.object({
  first_name: z.string().min(1, 'Le prenom est requis'),
  last_name: z.string().min(1, 'Le nom est requis'),
  date_of_birth: z.string().optional().nullable(),
  national_id: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  is_pep: z.boolean().optional().default(false),
  pep_function: z.string().optional().nullable(),
});

/**
 * Schema pour la mise a jour d'un client (PUT /api/clients/:id).
 * Tous les champs sont optionnels.
 */
const clientUpdateSchema = z.object({
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  date_of_birth: z.string().optional().nullable(),
  national_id: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  is_pep: z.boolean().optional(),
  pep_function: z.string().optional().nullable(),
});

// ===============================================================
// Transactions
// ===============================================================

/**
 * Schema pour la creation d'une transaction (POST /api/transactions).
 * client_id, account_number, type et amount sont obligatoires.
 */
const transactionCreateSchema = z.object({
  client_id: z.string().min(1, 'Le client_id est requis'),
  account_number: z.string().min(1, 'Le numero de compte est requis'),
  type: z.enum(['deposit', 'withdrawal', 'transfer'], {
    errorMap: () => ({ message: 'Le type doit etre deposit, withdrawal ou transfer' }),
  }),
  amount: z.number().int().positive('Le montant doit etre superieur a 0'),
  currency: z.string().optional().default('FCFA'),
  date: z.string().optional().nullable(),
  branch: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

// ===============================================================
// Alerts
// ===============================================================

/**
 * Schema pour la validation d'une alerte (PUT /api/alerts/:id/validate).
 */
const alertValidateSchema = z.object({
  notes: z.string().optional().nullable(),
});

/**
 * Schema pour le rejet d'une alerte (PUT /api/alerts/:id/reject).
 * reason est obligatoire.
 */
const alertRejectSchema = z.object({
  reason: z.string().min(1, 'Le motif de rejet est requis'),
});

// ===============================================================
// Declarations
// ===============================================================

/**
 * Schema pour la mise a jour d'une declaration (PUT /api/declarations/:id).
 */
const declarationUpdateSchema = z.object({
  content: z.string().min(1, 'Le contenu est requis'),
  notes: z.string().optional().nullable(),
});

module.exports = {
  clientCreateSchema,
  clientUpdateSchema,
  transactionCreateSchema,
  alertValidateSchema,
  alertRejectSchema,
  declarationUpdateSchema,
};
