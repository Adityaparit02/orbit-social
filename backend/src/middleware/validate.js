import { HttpError } from '../utils/httpError.js';

/**
 * Checks req.body, req.query or req.params against a zod schema and stores the
 * cleaned values in req.valid. This also blocks NoSQL injection, because an
 * object such as {"$gt": ""} is not a string and is rejected here.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path[0] ?? 'form'] ??= issue.message;
    throw new HttpError(400, Object.values(fields)[0], fields);
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};
